import Capacitor
import Foundation
import Photos

/// 사진 앱에 "추가"만 한다. 사진첩을 읽는 권한은 요청하지 않는다.
@objc(PhotoSaverPlugin)
public class PhotoSaverPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PhotoSaverPlugin"
    public let jsName = "PhotoSaver"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise)
    ]

    @objc func save(_ call: CAPPluginCall) {
        guard let text = call.getString("data"), let data = Data(base64Encoded: text) else {
            call.reject("no data", "BAD_DATA")
            return
        }
        let name = call.getString("name") ?? "photo.jpg"
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else {
                call.reject("denied", "DENIED")
                return
            }
            PHPhotoLibrary.shared().performChanges({
                let options = PHAssetResourceCreationOptions()
                options.originalFilename = name
                PHAssetCreationRequest.forAsset().addResource(with: .photo, data: data, options: options)
            }, completionHandler: { done, error in
                if done { call.resolve() } else { call.reject(error?.localizedDescription ?? "failed", "FAILED") }
            })
        }
    }
}
