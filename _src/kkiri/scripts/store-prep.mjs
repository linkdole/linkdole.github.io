// 앱스토어에 내는 판을 만든다: 이 폴더의 '복사본'에서만 돌린다. 화면을 내려받아 바꾸는 코드를 통째로 뺀다.
import { readFileSync, writeFileSync } from 'node:fs';
writeFileSync('.env.production', 'VITE_STORE=1\n');
const at = 'native/tracker/ios/Sources/KkiriTracker/Live.swift';
if (!readFileSync(at, 'utf8').includes('final class Live')) throw new Error('Live.swift 가 바뀌었다');
writeFileSync(at, `import Capacitor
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
`);
