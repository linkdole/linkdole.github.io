import Capacitor
import Foundation
import UIKit
import UserNotifications

/// 앱 화면(자바스크립트)과 TrackerCore 를 잇는다
@objc(KkiriTrackerPlugin)
public class KkiriTrackerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "KkiriTrackerPlugin"
    public let jsName = "KkiriTracker"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "configure", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ask", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "push", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeLink", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getCurrent", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "forget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "live", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveFetch", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveUse", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveOk", returnType: CAPPluginReturnPromise)
    ]
    private let live = Live()

    /// 화면을 저절로 새것으로 (Live.swift)
    @objc func live(_ call: CAPPluginCall) { call.resolve(["api": Live.api, "bad": live.bad]) }
    @objc func liveFetch(_ call: CAPPluginCall) {
        let version = call.getString("version") ?? ""
        let files = (call.getString("files") ?? "").split(separator: "\n").map(String.init)
        Task.detached(priority: .utility) { [live] in
            do { call.resolve(["got": try await live.fetch(version, files)]) } catch { call.reject(error.localizedDescription) }
        }
    }
    @objc func liveUse(_ call: CAPPluginCall) {
        let version = call.getString("version") ?? ""
        DispatchQueue.main.async { [live] in live.use(version) ? call.resolve() : call.reject("없는 버전") }
    }
    @objc func liveOk(_ call: CAPPluginCall) {
        let version = call.getString("version") ?? ""
        DispatchQueue.main.async { [live] in live.ok(version); call.resolve() }
    }

    override public func load() {
        NotificationCenter.default.addObserver(forName: Notification.Name("kkiri.link"), object: nil, queue: .main) { [weak self] _ in self?.notifyListeners("link", data: [:]) }
        DispatchQueue.main.async { [weak self] in
            self?.live.start(self?.bridge?.viewController as? CAPBridgeViewController)
            TrackerCore.resume()
            TrackerCore.shared.onFix = { [weak self] fix in self?.notifyListeners("fix", data: fix) }
            TrackerCore.shared.onStatus = { [weak self] in self?.notifyListeners("status", data: TrackerCore.shared.status()) }
        }
    }

    @objc func configure(_ call: CAPPluginCall) {
        guard let text = call.getString("json"), let data = text.data(using: .utf8),
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return call.reject("bad json") }
        DispatchQueue.main.async {
            TrackerCore.shared.configure(json)
            call.resolve(TrackerCore.shared.status())
        }
    }

    @objc func status(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(TrackerCore.shared.status()) }
    }

    @objc func ask(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            TrackerCore.shared.ask()
            call.resolve(TrackerCore.shared.status())
        }
    }

    /// 알림을 허용받고 이 폰의 알림 주소를 돌려준다. 주소는 AppDelegate 가 애플에게 받아 넘겨준다
    @objc func push(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            guard granted else { return call.resolve(["granted": false]) }
            Self.installSound()
            DispatchQueue.main.async {
                let center = NotificationCenter.default
                var watchers: [NSObjectProtocol] = []
                var answered = false
                let answer: (() -> Void) -> Void = { reply in
                    guard !answered else { return }
                    answered = true
                    watchers.forEach(center.removeObserver)
                    reply()
                }
                watchers.append(center.addObserver(forName: .capacitorDidRegisterForRemoteNotifications, object: nil, queue: .main) { note in
                    guard let data = note.object as? Data else { return }
                    answer { call.resolve(["granted": true, "token": data.map { String(format: "%02x", $0) }.joined()]) }
                })
                watchers.append(center.addObserver(forName: .capacitorDidFailToRegisterForRemoteNotifications, object: nil, queue: .main) { note in
                    answer { call.reject((note.object as? Error)?.localizedDescription ?? "push failed") }
                })
                UIApplication.shared.registerForRemoteNotifications()
                DispatchQueue.main.asyncAfter(deadline: .now() + 20) { answer { call.reject("push timeout") } }
            }
        }
    }

    /// SOS 는 사이렌 소리로. iOS 는 앱의 Library/Sounds 에 있는 소리를 쓴다
    private static func installSound() {
        guard let from = Bundle.module.url(forResource: "kkiri-sos", withExtension: "wav"),
              let library = FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask).first else { return }
        let folder = library.appendingPathComponent("Sounds", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let to = folder.appendingPathComponent("kkiri-sos.wav")
        if !FileManager.default.fileExists(atPath: to.path) { try? FileManager.default.copyItem(at: from, to: to) }
    }

    /// 초대장으로 열렸으면 그 주소를 한 번만 돌려준다
    @objc func takeLink(_ call: CAPPluginCall) {
        let url = UserDefaults.standard.string(forKey: "kkiri.link") ?? ""
        UserDefaults.standard.removeObject(forKey: "kkiri.link")
        call.resolve(["url": url])
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
            call.resolve()
        }
    }

    @objc func getCurrent(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            TrackerCore.shared.current { l in
                guard let l else { return call.reject("unavailable") }
                call.resolve(TrackerCore.fix(l))
            }
        }
    }

    @objc func forget(_ call: CAPPluginCall) {
        let gid = call.getString("gid") ?? ""
        DispatchQueue.main.async {
            TrackerCore.shared.forget(gid)
            call.resolve()
        }
    }
}
