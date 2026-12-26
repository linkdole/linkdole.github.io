import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea()
                .onOpenURL { url in
                    // 초대장 주소는 화면이 준비된 뒤 가져가도록 적어 둔다 (KkiriTrackerPlugin.takeLink)
                    if url.scheme == "kkiri" {
                        UserDefaults.standard.set(url.absoluteString, forKey: "kkiri.link")
                        NotificationCenter.default.post(name: Notification.Name("kkiri.link"), object: nil)
                    }
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}
