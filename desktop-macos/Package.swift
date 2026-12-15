// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "ModelPulseMenuBar",
    platforms: [
        .macOS(.v13)
    ],
    products: [
        .executable(
            name: "ModelPulseMenuBar",
            targets: ["ModelPulseMenuBar"]
        )
    ],
    targets: [
        .executableTarget(
            name: "ModelPulseMenuBar",
            path: "Sources/ModelPulseMenuBar"
        )
    ]
)
