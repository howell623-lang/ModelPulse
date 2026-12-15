import AppKit
import SwiftUI

final class AppDelegate: NSObject, NSApplicationDelegate {
    var onOpenURL: ((URL) -> Void)?

    func application(_ application: NSApplication, open urls: [URL]) {
        for url in urls {
            onOpenURL?(url)
        }
    }
}

@main
struct ModelPulseMenuBarApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
    @StateObject private var store = StatusStore()

    var body: some Scene {
        MenuBarExtra {
            PopoverView(store: store)
                .onOpenURL { url in
                    store.handleIncomingURL(url)
                }
        } label: {
            menuBarLabel
                .onAppear {
                    appDelegate.onOpenURL = { url in
                        Task { @MainActor in
                            store.handleIncomingURL(url)
                        }
                    }
                }
        }
        .menuBarExtraStyle(.window)
    }

    private var menuBarLabel: some View {
        let dotColor: NSColor
        let scoreText: String

        if store.isOfflineFallback {
            dotColor = .systemGray
            scoreText = store.primaryModel.map { "\($0.congestionScore)%" } ?? "--"
        } else if let primary = store.primaryModel {
            switch primary.light {
            case .green: dotColor = .systemGreen
            case .yellow: dotColor = .systemOrange
            case .red: dotColor = .systemRed
            }
            scoreText = "\(primary.congestionScore)%"
        } else {
            dotColor = .systemGray
            scoreText = "--"
        }

        return HStack(spacing: 4) {
            Image(nsImage: Self.statusDotImage(color: dotColor))
            if store.isPro {
                Text(scoreText)
                    .font(.system(size: 12, weight: .medium, design: .rounded))
            }
        }
    }

    private static func statusDotImage(color: NSColor) -> NSImage {
        let size = NSSize(width: 10, height: 10)
        let image = NSImage(size: size, flipped: false) { rect in
            color.setFill()
            NSBezierPath(ovalIn: rect.insetBy(dx: 0.5, dy: 0.5)).fill()
            return true
        }
        image.isTemplate = false
        return image
    }
}
