import Foundation

/// 위치 판단 결과를 Firestore 로 보낸다. 인터넷이 끊기면 모아 두었다가 이어서 보낸다. 메인 스레드에서만 부른다.
final class Uploader {
    var apiKey = ""
    var projectId = ""
    /// 알림 서버. 비어 있으면 부르지 않는다
    var server = ""
    /// 그룹에서 빠져 더는 쓸 수 없을 때
    var onRefused: ((String) -> Void)?
    /// 로그인이 무효가 됐을 때
    var onSignedOut: (() -> Void)?
    private(set) var lastOkAt: Double = 0
    private(set) var lastError = "" {
        didSet { if !lastError.isEmpty, lastError != oldValue { NSLog("[kkiri] %@", lastError) } }
    }

    private var queue: [[String: Any]] = (Vault.read("queue.json") as? [[String: Any]]) ?? []
    private var nextId = Int(Date().timeIntervalSince1970 * 1000)
    private var idToken: String?
    private var idTokenUntil = Date.distantPast
    private var busy = false
    private var waiting: [() -> Void] = []
    private let session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 20
        return URLSession(configuration: c)
    }()

    func add(_ commits: [[String: Any]]) {
        for var c in commits {
            // 위치는 마지막 것만 보내면 된다
            if c["kind"] as? String == "location" {
                let head = busy ? queue.first?["id"] as? Int : nil
                queue.removeAll { $0["kind"] as? String == "location" && $0["gid"] as? String == c["gid"] as? String && $0["id"] as? Int != head }
            }
            nextId += 1
            c["id"] = nextId
            queue.append(c)
        }
        if queue.count > 400 { queue.removeFirst(queue.count - 400) }
        save()
    }

    /// 인터넷이 끊겨 못 보낸 것이 있고, 다시 해 볼 때가 됐는지
    var shouldRetry: Bool { !queue.isEmpty && !busy && lastTry.timeIntervalSinceNow < -20 }
    private var lastTry = Date.distantPast

    func keepOnly(_ gids: Set<String>) {
        queue.removeAll { !gids.contains($0["gid"] as? String ?? "") }
        save()
    }

    func signedInAgain() {
        idToken = nil
    }

    /// 모아 둔 것을 차례로 보낸다. 다 보내거나 더 못 보내게 되면 done
    func flush(_ done: @escaping () -> Void = {}) {
        waiting.append(done)
        guard !busy else { return }
        busy = true
        lastTry = Date()
        step(retried: false)
    }

    private func finish() {
        busy = false
        save()
        let list = waiting
        waiting = []
        list.forEach { $0() }
    }

    private func save() {
        Vault.write("queue.json", queue.isEmpty ? nil : queue)
    }

    private func step(retried: Bool) {
        guard let job = queue.first, let id = job["id"] as? Int else { return finish() }
        withToken { [weak self] token in
            guard let self else { return }
            guard let token,
                  let url = URL(string: "https://firestore.googleapis.com/v1/projects/\(self.projectId)/databases/(default)/documents:commit"),
                  let body = try? JSONSerialization.data(withJSONObject: ["writes": job["writes"] ?? []]) else { return self.finish() }
            var req = URLRequest(url: url)
            req.httpMethod = "POST"
            req.httpBody = body
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            self.send(req) { code, _ in
                switch code {
                case 200:
                    self.lastOkAt = Date().timeIntervalSince1970 * 1000
                    self.lastError = ""
                case 401 where !retried:
                    self.idToken = nil
                    return self.step(retried: true)
                case 400, 403, 404, 409:
                    self.lastError = "commit \(code)"
                    if code == 403, job["kind"] as? String == "location", let gid = job["gid"] as? String { self.onRefused?(gid) }
                default:
                    self.lastError = "commit \(code)"
                    return self.finish()
                }
                self.queue.removeAll { $0["id"] as? Int == id }
                // 도착 같은 기록은 남긴 뒤 바로 알림 서버에 알린다 (앱을 닫아 둔 가족 아이폰이 울리게)
                if code == 200, job["kind"] as? String == "event", let call = self.notifyRequest(job, token) {
                    self.send(call) { _, _ in self.step(retried: false) }
                } else {
                    self.step(retried: false)
                }
            }
        }
    }

    /// 그룹의 장소 목록 (Firestore 답 그대로). 못 읽으면 nil
    func places(_ gid: String, _ done: @escaping ([String: Any]?) -> Void) {
        withToken { [weak self] token in
            let mask = ["name", "lat", "lng", "radius", "notify", "createdAt"].map { "&mask.fieldPaths=\($0)" }.joined()
            guard let self, let token,
                  let url = URL(string: "https://firestore.googleapis.com/v1/projects/\(self.projectId)/databases/(default)/documents/groups/\(gid)/places?pageSize=300\(mask)") else { return done(nil) }
            var req = URLRequest(url: url)
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            self.send(req) { code, json in
                if code == 401 { self.idToken = nil }
                done(code == 200 ? json : nil)
            }
        }
    }

    private func notifyRequest(_ job: [String: Any], _ token: String) -> URLRequest? {
        guard !server.isEmpty, let url = URL(string: server + "/notify"), let gid = job["gid"] as? String,
              let write = (job["writes"] as? [[String: Any]])?.first, let name = (write["update"] as? [String: Any])?["name"] as? String,
              let id = name.split(separator: "/").last else { return nil }
        var req = URLRequest(url: url, timeoutInterval: 10)
        req.httpMethod = "POST"
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["gid": gid, "id": String(id)])
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        return req
    }

    private func withToken(_ done: @escaping (String?) -> Void) {
        if let idToken, idTokenUntil > Date() { return done(idToken) }
        guard let refresh = Vault.refreshToken, let url = URL(string: "https://securetoken.googleapis.com/v1/token?key=\(apiKey)") else {
            lastError = "no refresh token"
            return done(nil)
        }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["grant_type": "refresh_token", "refresh_token": refresh])
        send(req) { [weak self] code, json in
            guard let self else { return }
            guard code == 200, let token = json?["id_token"] as? String else {
                self.lastError = "token \(code)"
                if code == 400 { self.onSignedOut?() }
                return done(nil)
            }
            if let next = json?["refresh_token"] as? String, next != refresh { Vault.refreshToken = next }
            self.idToken = token
            self.idTokenUntil = Date().addingTimeInterval((Double(json?["expires_in"] as? String ?? "") ?? 3600) - 300)
            done(token)
        }
    }

    private func send(_ req: URLRequest, _ done: @escaping (Int, [String: Any]?) -> Void) {
        session.dataTask(with: req) { data, res, _ in
            let json = data.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
            DispatchQueue.main.async { done((res as? HTTPURLResponse)?.statusCode ?? 0, json) }
        }.resume()
    }
}
