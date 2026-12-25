import Foundation
import Security

/// 폰 안에만 두는 보관함. 로그인 열쇠는 키체인에, 나머지는 앱 전용 폴더에 둔다.
/// 폰을 껐다 켠 뒤 한 번만 잠금을 풀면 화면이 잠겨 있어도 읽을 수 있다.
enum Vault {
    private static let folder: URL = {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        var url = base.appendingPathComponent("kkiri", isDirectory: true)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? url.setResourceValues(values)
        return url
    }()

    static func read(_ name: String) -> Any? {
        guard let data = try? Data(contentsOf: folder.appendingPathComponent(name)) else { return nil }
        return try? JSONSerialization.jsonObject(with: data)
    }

    static func write(_ name: String, _ value: Any?) {
        let url = folder.appendingPathComponent(name)
        guard let value, let data = try? JSONSerialization.data(withJSONObject: value) else {
            try? FileManager.default.removeItem(at: url)
            return
        }
        try? data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    private static let item: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "kkiri",
        kSecAttrAccount as String: "refresh"
    ]

    static var refreshToken: String? {
        get {
            var query = item
            query[kSecReturnData as String] = true
            var out: CFTypeRef?
            guard SecItemCopyMatching(query as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return nil }
            return String(data: data, encoding: .utf8)
        }
        set {
            SecItemDelete(item as CFDictionary)
            guard let newValue else { return }
            var add = item
            add[kSecValueData as String] = Data(newValue.utf8)
            add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            let code = SecItemAdd(add as CFDictionary, nil)
            if code != errSecSuccess { NSLog("[kkiri] keychain %d", code) }
        }
    }
}
