import Capacitor
import CryptoKit
import Foundation
import UIKit

/// 저절로 업데이트: 새 화면 파일을 받아 두었다가 갈아 끼운다. 위치 추적 같은 네이티브 부분은 바뀌지 않는다.
/// 새 화면이 20초 안에 '잘 열렸다'(liveOk)고 하지 않으면 앱에 들어 있던 화면으로 돌아가고, 그 버전은 다시 받지 않는다.
final class Live {
    static let api = 1 // 화면이 부르는 네이티브 기능이 늘면 올린다. live.json 의 native 가 이보다 크면 받지 않는다
    private static let base = "https://linkdole.github.io/kkiri/" // 이 주소 말고는 받지 않는다
    private let box = UserDefaults.standard
    private var timer: Timer?
    private var busy = false
    private weak var page: CAPBridgeViewController?

    private var trial: String? {
        get { box.string(forKey: "kkiri.live.trial") }
        set { box.set(newValue, forKey: "kkiri.live.trial") }
    }
    var bad: [String] { box.stringArray(forKey: "kkiri.live.bad") ?? [] }

    /// Capacitor 가 다시 켤 때 찾는 자리와 같아야 한다
    private var root: URL {
        FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask)[0].appendingPathComponent("NoCloud/ionic_built_snapshots", isDirectory: true)
    }
    private func folder(_ v: String) -> URL { root.appendingPathComponent("live-\(v)", isDirectory: true) }
    private var inApp: URL { Bundle.main.url(forResource: "public", withExtension: nil)! }

    func start(_ page: CAPBridgeViewController?) {
        self.page = page
        let info = Bundle.main.infoDictionary
        let bin = "\(info?["CFBundleShortVersionString"] ?? "")-\(info?["CFBundleVersion"] ?? "")"
        if box.string(forKey: "kkiri.live.bin") != bin { // 스토어·TestFlight 로 새로 받았다. Capacitor 도 앱 속 화면으로 돌아간다
            box.set(bin, forKey: "kkiri.live.bin")
            box.removeObject(forKey: "kkiri.live.bad")
            trial = nil
            prune(keep: nil)
        }
        #if DEBUG
        if let v = ProcessInfo.processInfo.environment["KKIRI_LIVE_TRIAL"] { trial = v }
        #endif
        watch()
    }

    private func watch() {
        timer?.invalidate()
        guard trial != nil else { return }
        var seconds = 0
        timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] t in
            guard let self, self.trial != nil else { return t.invalidate() }
            if UIApplication.shared.applicationState == .active { seconds += 1 }
            if seconds >= 20 { t.invalidate(); self.back() }
        }
    }

    private func back() {
        guard let v = trial else { return }
        NSLog("[kkiri] 새 화면 \(v) 이 열리지 않아 되돌린다")
        box.set((bad + [v]).suffix(20).map { $0 }, forKey: "kkiri.live.bad")
        trial = nil
        KeyValueStore.standard["serverBasePath"] = nil as String?
        page?.setServerBasePath(path: inApp.path)
        prune(keep: nil)
    }

    private func prune(keep: String?) {
        let list = (try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil)) ?? []
        for f in list where f.lastPathComponent.hasPrefix("live-") && f.lastPathComponent != keep.map({ "live-\($0)" }) { try? FileManager.default.removeItem(at: f) }
    }

    func ok(_ v: String) {
        guard trial == v else { return }
        NSLog("[kkiri] 새 화면 \(v) 확인")
        trial = nil
        timer?.invalidate()
        prune(keep: v)
    }

    func use(_ v: String) -> Bool {
        guard Self.fine(v), FileManager.default.fileExists(atPath: folder(v).appendingPathComponent("index.html").path) else { return false }
        page?.setServerBasePath(path: folder(v).path)
        watch()
        return true
    }

    private static func fine(_ v: String) -> Bool { v.range(of: "^[0-9]{1,4}(\\.[0-9]{1,4}){1,2}$", options: .regularExpression) != nil }
    private static func hash(_ d: Data) -> String { String(SHA256.hash(data: d).map { String(format: "%02x", $0) }.joined().prefix(32)) }

    /// files: "해시 경로" 줄들. 지금 가진 것과 같으면 베끼고, 다른 것만 내려받는다
    func fetch(_ v: String, _ files: [String]) async throws -> Int {
        guard Self.fine(v), !busy, !files.isEmpty, files.count < 5000 else { throw URLError(.badURL) }
        busy = true
        defer { busy = false }
        let fm = FileManager.default
        let part = root.appendingPathComponent("live-\(v).part", isDirectory: true)
        try? fm.removeItem(at: part)
        try fm.createDirectory(at: part, withIntermediateDirectories: true)
        let old = ((try? fm.contentsOfDirectory(at: root, includingPropertiesForKeys: nil)) ?? []).filter { $0.lastPathComponent.hasPrefix("live-") && !$0.lastPathComponent.hasSuffix(".part") } + [inApp]
        var got = 0
        for line in files {
            let cut = line.split(separator: " ", maxSplits: 1).map(String.init)
            guard cut.count == 2, !cut[1].hasPrefix("/"), !cut[1].split(separator: "/").contains("..") else { throw URLError(.badURL) }
            let (want, path) = (cut[0], cut[1])
            var data = old.lazy.compactMap { try? Data(contentsOf: $0.appendingPathComponent(path)) }.first { Self.hash($0) == want }
            if data == nil {
                guard let name = path.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed), let url = URL(string: "\(Self.base)\(name)?\(want)") else { throw URLError(.badURL) }
                let (d, r) = try await URLSession.shared.data(from: url)
                guard (r as? HTTPURLResponse)?.statusCode == 200, Self.hash(d) == want else { throw URLError(.cannotDecodeContentData) }
                data = d
                got += 1
            }
            let to = part.appendingPathComponent(path)
            try fm.createDirectory(at: to.deletingLastPathComponent(), withIntermediateDirectories: true)
            try data!.write(to: to)
        }
        guard fm.fileExists(atPath: part.appendingPathComponent("index.html").path) else { throw URLError(.fileDoesNotExist) }
        var dest = folder(v)
        try? fm.removeItem(at: dest)
        try fm.moveItem(at: part, to: dest)
        var no = URLResourceValues()
        no.isExcludedFromBackup = true
        try? dest.setResourceValues(no)
        // 다음에 앱을 새로 켜면 이 화면으로 시작한다
        trial = v
        KeyValueStore.standard["serverBasePath"] = dest.path
        NSLog("[kkiri] 새 화면 \(v) 받음 (\(got)개 내려받음)")
        return got
    }
}
