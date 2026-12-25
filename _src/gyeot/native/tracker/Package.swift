// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "GyeotTracker",
    platforms: [.iOS(.v16)],
    products: [.library(name: "GyeotTracker", targets: ["GyeotTracker"])],
    dependencies: [.package(name: "capacitor-ios", path: "../../ios/App/CapApp-SPM/symlinks/capacitor-ios")],
    targets: [
        .target(name: "GyeotTracker",
                dependencies: [.product(name: "Capacitor", package: "capacitor-ios")],
                path: "ios/Sources/GyeotTracker",
                resources: [.process("Resources")])
    ]
)
