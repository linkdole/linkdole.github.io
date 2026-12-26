// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "NearbyNames",
    platforms: [.iOS(.v16)],
    products: [.library(name: "NearbyNames", targets: ["NearbyNames"])],
    dependencies: [.package(name: "capacitor-ios", path: "../../ios/App/CapApp-SPM/symlinks/capacitor-ios")],
    targets: [
        .target(name: "NearbyNames",
                dependencies: [.product(name: "Capacitor", package: "capacitor-ios")],
                path: "ios/Sources/NearbyNames")
    ]
)
