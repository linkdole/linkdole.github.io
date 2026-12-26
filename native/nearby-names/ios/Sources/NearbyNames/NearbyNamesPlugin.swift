import Capacitor
import CoreBluetooth
import Foundation

/// 주변 블루투스 기기의 이름과 신호 세기만 읽는다. 연결하거나 저장하지 않는다.
/// 애플은 주변 Wi-Fi 목록을 앱에 주지 않으므로 Wi-Fi는 다루지 않는다.
@objc(NearbyNamesPlugin)
public class NearbyNamesPlugin: CAPPlugin, CAPBridgedPlugin, CBCentralManagerDelegate {
    public let identifier = "NearbyNamesPlugin"
    public let jsName = "NearbyNames"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "bluetooth", returnType: CAPPluginReturnPromise)
    ]

    private static let scanSeconds = 6.0
    // 아래 값은 모두 메인 스레드에서만 다룬다
    private var central: CBCentralManager?
    private var waiting: [CAPPluginCall] = []
    private var found: [String: Int] = [:]
    private var scanning = false

    @objc func bluetooth(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.waiting.append(call)
            if let central = self.central {
                self.centralManagerDidUpdateState(central)
            } else {
                // 이때 블루투스 권한 창이 처음 뜬다
                self.central = CBCentralManager(delegate: self, queue: .main, options: [CBCentralManagerOptionShowPowerAlertKey: false])
            }
        }
    }

    public func centralManagerDidUpdateState(_ central: CBCentralManager) {
        switch central.state {
        case .poweredOn:
            guard !waiting.isEmpty, !scanning else { return }
            scanning = true
            found = [:]
            central.scanForPeripherals(withServices: nil, options: [CBCentralManagerScanOptionAllowDuplicatesKey: true])
            DispatchQueue.main.asyncAfter(deadline: .now() + Self.scanSeconds) { [weak self] in self?.finish() }
        case .unauthorized:
            fail("DENIED")
        case .poweredOff:
            fail("BLUETOOTH_OFF")
        case .unsupported:
            fail("FAILED")
        default:
            break // 준비 중이면 상태가 정해질 때 다시 불린다
        }
    }

    public func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral, advertisementData: [String: Any], rssi: NSNumber) {
        let name = (advertisementData[CBAdvertisementDataLocalNameKey] as? String) ?? peripheral.name ?? ""
        let signal = rssi.intValue
        // 127은 세기를 읽지 못했다는 뜻이다
        guard !name.isEmpty, signal != 127 else { return }
        found[name] = max(found[name] ?? -999, signal)
    }

    private func finish() {
        guard scanning else { return }
        scanning = false
        central?.stopScan()
        let items: [JSObject] = found.map { ["name": $0.key, "signal": $0.value] }
        waiting.forEach { $0.resolve(["items": items]) }
        waiting = []
    }

    private func fail(_ code: String) {
        scanning = false
        waiting.forEach { $0.reject(code, code) }
        waiting = []
    }
}
