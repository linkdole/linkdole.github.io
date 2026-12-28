import Capacitor
import Foundation

/// 앱스토어 판에는 화면을 내려받아 바꾸는 기능이 없다
final class Live {
    static let api = 0
    var bad: [String] { [] }
    func start(_ page: CAPBridgeViewController?) {}
    func ok(_ v: String) {}
    func use(_ v: String) -> Bool { false }
    func fetch(_ v: String, _ files: [String]) async throws -> Int { throw URLError(.unsupportedURL) }
}
