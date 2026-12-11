// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "UISwift",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [
        .library(name: "UISwift", targets: ["UISwift"]),
    ],
    targets: [
        .target(name: "UISwift"),
        .testTarget(name: "UISwiftTests", dependencies: ["UISwift"]),
    ]
)
