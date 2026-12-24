// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "PhotoSaver",
    platforms: [.iOS(.v16)],
    products: [.library(name: "PhotoSaver", targets: ["PhotoSaver"])],
    dependencies: [.package(name: "capacitor-ios", path: "../ios/App/CapApp-SPM/symlinks/capacitor-ios")],
    targets: [
        .target(name: "PhotoSaver",
                dependencies: [.product(name: "Capacitor", package: "capacitor-ios")],
                path: "ios/Sources/PhotoSaver")
    ]
)
