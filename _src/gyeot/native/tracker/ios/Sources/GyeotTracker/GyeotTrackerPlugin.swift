import Capacitor
import Foundation
import UIKit

/// 앱 화면(자바스크립트)과 TrackerCore 를 잇는다
@objc(GyeotTrackerPlugin)
public class GyeotTrackerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GyeotTrackerPlugin"
    public let jsName = "GyeotTracker"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "configure", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ask", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getCurrent", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "forget", returnType: CAPPluginReturnPromise)
    ]

    override public func load() {
        DispatchQueue.main.async {
            TrackerCore.resume()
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
