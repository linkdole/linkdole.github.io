// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "KkiriTracker",
    platforms: [.iOS(.v16)],
    products: [.library(name: "KkiriTracker", targets: ["KkiriTracker"])],
    dependencies: [.package(name: "capacitor-ios", path: "../../ios/App/CapApp-SPM/symlinks/capacitor-ios")],
    targets: [
        .target(name: "KkiriTracker",
                dependencies: [.product(name: "Capacitor", package: "capacitor-ios")],
                path: "ios/Sources/KkiriTracker",
                resources: [.process("Resources")])
    ]
)
