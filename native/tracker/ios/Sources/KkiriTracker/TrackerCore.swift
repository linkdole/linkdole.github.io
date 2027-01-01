import CoreLocation
import JavaScriptCore
import UIKit

/// 앱 화면과 상관없이 도는 위치 추적기.
/// - 움직이는 동안: GPS 를 켜고 위치를 올린다.
/// - 3분 넘게 제자리면: GPS 를 끄고, 그 자리를 100m 벗어나거나 크게 움직이면 iOS 가 깨워 준다.
///   앱이 완전히 닫혀 있어도 iOS 가 뒤에서 다시 켜 준다('항상 허용' 필요).
/// 도착·출발 같은 판단은 안드로이드와 함께 쓰는 kkiri-brain.js 가 한다.
@objc(KkiriTrackerCore)
public final class TrackerCore: NSObject, CLLocationManagerDelegate {
    public static let shared = TrackerCore()

    /// AppDelegate 가 앱이 켜질 때(위치 때문에 뒤에서 켜질 때 포함) 부른다
    @objc public static func resume() {
        shared.begin()
        #if DEBUG
        // 가상 아이폰 자동 시험용: 화면 대신 시험 설정을 넣는다. 가족에게 나가는 앱에는 들어가지 않는다
        if let text = ProcessInfo.processInfo.environment["GYEOT_TEST"], let json = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any] {
            shared.configure(json)
            Vault.write("testing.json", ["on": true])
        }
        shared.testing = Vault.read("testing.json") != nil
        #endif
    }

    private var testing = false

    var onStatus: (() -> Void)?
    /// 화면을 보고 있는 동안 GPS 가 주는 대로(1초마다) 화면에 넘긴다. 내 얼굴이 끊기지 않고 움직이게
    var onFix: (([String: Any]) -> Void)?

    private let manager = CLLocationManager()
    private let oneShot = CLLocationManager()
    private var oneShotWaiting: [(CLLocation?) -> Void] = []
    private let uploader = Uploader()
    private var config: [String: Any]?
    private var state: Any?
    private var mode = "" // "" 꺼짐, active, rest
    private var foreground = false
    private var timer: Timer?
    private var lastLocation: CLLocation?
    private var lastProcessed = Date.distantPast
    private var begun = false
    private var applied = "" // 같은 설정을 거듭 걸지 않기 위해
    private let restRegion = "kkiri.rest"

    private var placesAt = Date.distantPast
    private var placesFrom: JSValue?
    private lazy var brain: JSValue? = {
        guard let url = Bundle.module.url(forResource: "kkiri-brain", withExtension: "js"),
              let code = try? String(contentsOf: url, encoding: .utf8), let ctx = JSContext() else { return nil }
        ctx.exceptionHandler = { _, e in NSLog("[kkiri] brain %@", e?.toString() ?? "") }
        ctx.evaluateScript(code)
        placesFrom = ctx.objectForKeyedSubscript("kkiriPlaces")
        return ctx.objectForKeyedSubscript("kkiriBrain")
    }()

    private func begin() {
        guard !begun else { return }
        begun = true
        manager.delegate = self
        oneShot.delegate = self
        manager.pausesLocationUpdatesAutomatically = false
        manager.activityType = .other
        UIDevice.current.isBatteryMonitoringEnabled = true
        foreground = UIApplication.shared.applicationState == .active
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(cameFront), name: UIApplication.didBecomeActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(wentBack), name: UIApplication.didEnterBackgroundNotification, object: nil)
        uploader.onRefused = { [weak self] gid in self?.dropRoom(gid) }
        uploader.onSignedOut = { [weak self] in self?.stop() }
        if let saved = Vault.read("config.json") as? [String: Any] {
            state = Vault.read("state.json")
            use(saved)
            // iOS 가 깨운 것이면 걸어 둔 감시를 그대로 둔다 (다시 걸면 '벗어남' 신호를 놓칠 수 있다)
            if wasResting, manager.monitoredRegions.contains(where: { $0.identifier == restRegion }) { mode = "rest" }
            run()
        }
    }

    // MARK: 앱 화면에서 부르는 것

    func configure(_ next: [String: Any]) {
        guard !testing else { return }
        begin()
        if let token = next["refreshToken"] as? String, token != Vault.refreshToken {
            Vault.refreshToken = token
            uploader.signedInAgain()
        }
        var kept = next
        kept.removeValue(forKey: "refreshToken")
        let rooms = kept["rooms"] as? [[String: Any]] ?? []
        guard !rooms.isEmpty else { return stop() }
        if kept["uid"] as? String != config?["uid"] as? String {
            state = nil
        }
        Vault.write("config.json", kept)
        use(kept)
        uploader.keepOnly(Set(rooms.compactMap { $0["gid"] as? String }))
        let fresh = mode.isEmpty
        run()
        if !fresh { process(nil) }
    }

    func forget(_ gid: String) {
        guard var s = state as? [String: Any], var rooms = s["rooms"] as? [String: Any], var room = rooms[gid] as? [String: Any] else { return }
        room["cells"] = [String]()
        rooms[gid] = room
        s["rooms"] = rooms
        s["lastPoint"] = NSNull()
        state = s
        Vault.write("state.json", s)
    }

    func ask() {
        begin()
        switch manager.authorizationStatus {
        case .notDetermined: manager.requestWhenInUseAuthorization()
        case .authorizedWhenInUse: manager.requestAlwaysAuthorization()
        default: break
        }
    }

    func status() -> [String: Any] {
        begin()
        let permission: String
        switch manager.authorizationStatus {
        case .authorizedAlways: permission = "always"
        case .authorizedWhenInUse: permission = "whenInUse"
        case .notDetermined: permission = "ask"
        default: permission = "denied"
        }
        return ["permission": permission, "precise": manager.accuracyAuthorization == .fullAccuracy, "mode": mode,
                "lastOkAt": uploader.lastOkAt, "lastError": uploader.lastError]
    }

    func current(_ done: @escaping (CLLocation?) -> Void) {
        begin()
        if let l = lastLocation, -l.timestamp.timeIntervalSinceNow < 15 { return done(l) }
        oneShotWaiting.append(done)
        if manager.authorizationStatus == .notDetermined { manager.requestWhenInUseAuthorization() } else { oneShot.requestLocation() }
    }

    // MARK: 켜고 끄기

    private func use(_ c: [String: Any]) {
        config = c
        uploader.apiKey = c["apiKey"] as? String ?? ""
        uploader.projectId = c["projectId"] as? String ?? ""
        uploader.server = c["server"] as? String ?? ""
    }

    private func dropRoom(_ gid: String) {
        guard var c = config, let rooms = c["rooms"] as? [[String: Any]] else { return }
        let left = rooms.filter { $0["gid"] as? String != gid }
        guard !left.isEmpty else { return stop() }
        c["rooms"] = left
        config = c
        Vault.write("config.json", c)
    }

    private func stop() {
        config = nil
        state = nil
        mode = ""
        applied = ""
        timer?.invalidate()
        timer = nil
        manager.stopUpdatingLocation()
        manager.stopMonitoringSignificantLocationChanges()
        manager.stopMonitoringVisits()
        for r in manager.monitoredRegions { manager.stopMonitoring(for: r) }
        uploader.keepOnly([])
        ["config.json", "state.json"].forEach { Vault.write($0, nil) }
    }

    private var allowed: Bool {
        manager.authorizationStatus == .authorizedAlways || manager.authorizationStatus == .authorizedWhenInUse
    }

    private func run() {
        guard config != nil, allowed else { return }
        manager.allowsBackgroundLocationUpdates = true
        manager.showsBackgroundLocationIndicator = false
        if manager.authorizationStatus == .authorizedAlways {
            manager.startMonitoringSignificantLocationChanges()
            manager.startMonitoringVisits()
        }
        // 뒤에서 다시 켜졌고 아까 쉬던 중이었다면 쉬는 상태로 시작한다. 깨운 이유는 곧 따라온다
        applied = ""
        apply(wasResting && !foreground ? "rest" : "active")
    }

    private var wasResting: Bool {
        ((state as? [String: Any])?["sent"] as? [String: Any])?["rest"] as? Bool ?? false
    }

    private func apply(_ next: String) {
        guard config != nil, allowed else { return }
        let rest = next == "rest"
        let always = manager.authorizationStatus == .authorizedAlways
        let status = ((state as? [String: Any])?["current"] as? [String: Any])?["status"] as? String ?? ""
        let key = "\(next) \(foreground) \(always) \(status)"
        guard key != applied else { return }
        applied = key
        if rest && always {
            manager.stopUpdatingLocation()
            if mode != "rest" { watchHere() }
        } else {
            // '사용하는 동안'만 허용한 폰은 끄면 뒤에서 다시 켤 수 없어, 약하게 계속 켜 둔다
            manager.desiredAccuracy = rest ? kCLLocationAccuracyHundredMeters : foreground || status != "still" ? kCLLocationAccuracyBest : kCLLocationAccuracyNearestTenMeters
            // 차로 가는 중이면 iOS 가 위치를 도로에 맞춰 준다
            manager.activityType = status == "vehicle" ? .automotiveNavigation : .other
            // 거리로 거르면 iOS 16.4 부터 제자리일 때 앱이 재워져 '쉬는 중' 판단을 못 한다. 대신 아래에서 시간으로 거른다
            manager.distanceFilter = kCLDistanceFilterNone
            manager.startUpdatingLocation()
        }
        mode = next
        let every: TimeInterval = foreground ? 15 : 30
        if rest {
            timer?.invalidate()
            timer = nil
        } else if timer == nil || timer?.timeInterval != every {
            timer?.invalidate()
            timer = Timer.scheduledTimer(withTimeInterval: every, repeats: true) { [weak self] _ in self?.process(nil) }
        }
    }

    /// 지금 자리에서 100m 벗어나면 깨워 달라고 iOS 에 맡긴다
    private func watchHere() {
        guard let c = (state as? [String: Any])?["current"] as? [String: Any], let lat = c["lat"] as? Double, let lng = c["lng"] as? Double else { return }
        let region = CLCircularRegion(center: CLLocationCoordinate2D(latitude: lat, longitude: lng), radius: 100, identifier: restRegion)
        region.notifyOnEntry = false
        region.notifyOnExit = true
        manager.startMonitoring(for: region)
    }

    @objc private func cameFront() {
        foreground = true
        guard config != nil else { return }
        run()
        process(nil)
        onStatus?()
    }

    @objc private func wentBack() {
        foreground = false
        guard config != nil else { return }
        apply("active")
    }

    // MARK: 판단하고 올리기

    private func process(_ location: CLLocation?, wake: Bool = false) {
        guard let config, let brain else { return }
        lastProcessed = Date()
        let device = UIDevice.current
        var input: [String: Any] = [
            "config": config, "state": state ?? NSNull(), "now": floor(Date().timeIntervalSince1970 * 1000), "foreground": foreground, "wake": wake,
            "battery": device.batteryLevel < 0 ? NSNull() : Int((device.batteryLevel * 100).rounded()) as Any,
            "charging": device.batteryState == .unknown ? NSNull() : (device.batteryState != .unplugged) as Any
        ]
        input["fix"] = location.map(Self.fix) ?? NSNull()
        guard let data = try? JSONSerialization.data(withJSONObject: input), let text = String(data: data, encoding: .utf8),
              let result = brain.call(withArguments: [text]), result.isString, let outData = result.toString().data(using: .utf8),
              let out = try? JSONSerialization.jsonObject(with: outData) as? [String: Any] else { return }
        if (out["mode"] as? String) != mode { NSLog("[kkiri] %@ → %@", mode, out["mode"] as? String ?? "") }
        state = out["state"]
        Vault.write("state.json", state)
        let commits = out["commits"] as? [[String: Any]] ?? []
        // GPS 를 끄기 전에, 뒤에서 마저 보낼 시간을 받아 둔다
        if !commits.isEmpty || uploader.shouldRetry {
            uploader.add(commits)
            var task = UIBackgroundTaskIdentifier.invalid
            let end = {
                if task != .invalid { UIApplication.shared.endBackgroundTask(task) }
                task = .invalid
            }
            task = UIApplication.shared.beginBackgroundTask(withName: "kkiri.upload", expirationHandler: end)
            uploader.flush(end)
        }
        apply(out["mode"] as? String ?? "active")
        if wake || mode == "active" { refreshPlaces(after: wake ? 120 : 600) }
    }

    /// 앱을 닫아 둔 동안 다른 가족이 넣거나 고친 장소를 받아 온다. 화면이 열려 있으면 화면이 넘겨준다
    private func refreshPlaces(after seconds: TimeInterval) {
        guard !foreground, -placesAt.timeIntervalSinceNow > seconds, let rooms = config?["rooms"] as? [[String: Any]] else { return }
        placesAt = Date()
        var task = UIBackgroundTaskIdentifier.invalid
        let end = {
            if task != .invalid { UIApplication.shared.endBackgroundTask(task) }
            task = .invalid
        }
        task = UIApplication.shared.beginBackgroundTask(withName: "kkiri.places", expirationHandler: end)
        var left = rooms.count
        for gid in rooms.compactMap({ $0["gid"] as? String }) {
            uploader.places(gid) { [weak self] reply in
                if let self {
                    if let reply { self.usePlaces(gid, reply) } else { self.placesAt = Date().addingTimeInterval(-480) } // 못 읽었으면 2분 뒤에 다시
                }
                left -= 1
                if left <= 0 { end() }
            }
        }
    }

    private func usePlaces(_ gid: String, _ reply: [String: Any]) {
        guard !foreground, var c = config, var rooms = c["rooms"] as? [[String: Any]], let i = rooms.firstIndex(where: { $0["gid"] as? String == gid }),
              let data = try? JSONSerialization.data(withJSONObject: reply), let text = String(data: data, encoding: .utf8),
              let result = placesFrom?.call(withArguments: [text]), result.isString, let listData = result.toString().data(using: .utf8),
              let list = try? JSONSerialization.jsonObject(with: listData) as? [[String: Any]] else { return }
        if let old = rooms[i]["places"] as? [[String: Any]], (old as NSArray).isEqual(to: list) { return }
        rooms[i]["places"] = list
        c["rooms"] = rooms
        config = c
        Vault.write("config.json", c)
        NSLog("[kkiri] 장소 %d곳으로 새로 받음", list.count)
    }

    static func fix(_ l: CLLocation) -> [String: Any] {
        ["lat": l.coordinate.latitude, "lng": l.coordinate.longitude, "accuracy": l.horizontalAccuracy,
         "speed": l.speed >= 0 ? l.speed : NSNull() as Any, "heading": l.course >= 0 ? l.course : NSNull() as Any,
         "time": floor(l.timestamp.timeIntervalSince1970 * 1000)]
    }

    // MARK: iOS 가 알려 오는 것

    public func locationManager(_ m: CLLocationManager, didUpdateLocations list: [CLLocation]) {
        guard let l = list.last, l.horizontalAccuracy >= 0 else { return }
        if m === oneShot {
            lastLocation = l
            answer(l)
            return
        }
        guard -l.timestamp.timeIntervalSinceNow < 60 else { return }
        lastLocation = l
        if !oneShotWaiting.isEmpty { answer(l) }
        if foreground { onFix?(Self.fix(l)) }
        // GPS 는 1초마다 오지만 판단은 몇 초에 한 번이면 된다
        if mode != "rest", -lastProcessed.timeIntervalSinceNow < (foreground ? 1.9 : 6) { return }
        var wake = false
        if mode == "rest", let c = (state as? [String: Any])?["current"] as? [String: Any], let lat = c["lat"] as? Double, let lng = c["lng"] as? Double {
            wake = l.distance(from: CLLocation(latitude: lat, longitude: lng)) > max(120, l.horizontalAccuracy)
        }
        // '사용하는 동안'만 허용한 폰은 쉴 때도 위치가 1초마다 온다. 그대로인데 거듭 계산하지 않는다
        if mode == "rest", !wake, -lastProcessed.timeIntervalSinceNow < 20 { return }
        process(l, wake: wake)
    }

    public func locationManager(_ m: CLLocationManager, didExitRegion region: CLRegion) {
        guard region.identifier == restRegion else { return }
        process(nil, wake: true)
    }

    public func locationManager(_ m: CLLocationManager, didVisit visit: CLVisit) {
        if visit.departureDate != .distantFuture, mode == "rest" { process(nil, wake: true) }
    }

    public func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {
        if m === oneShot { answer(nil) }
    }

    public func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        guard m === manager else { return }
        if !allowed {
            timer?.invalidate()
            timer = nil
            mode = ""
            applied = ""
        } else {
            if !oneShotWaiting.isEmpty { oneShot.requestLocation() }
            run()
        }
        onStatus?()
    }

    private func answer(_ l: CLLocation?) {
        let list = oneShotWaiting
        oneShotWaiting = []
        list.forEach { $0(l) }
    }
}
