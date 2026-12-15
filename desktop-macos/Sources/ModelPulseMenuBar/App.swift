import SwiftUI

@main
struct ModelPulseMenuBarApp: App {
    @StateObject private var store = StatusStore()

    var body: some Scene {
        MenuBarExtra {
            PopoverView(store: store)
        } label: {
            menuBarLabel
        }
        .menuBarExtraStyle(.window)
    }

    private var menuBarLabel: some View {
        let scoreText: String
        let dotSymbol: String

        if store.isOfflineFallback {
            dotSymbol = "⚪"
            scoreText = store.primaryModel.map { "\($0.congestionScore)" } ?? "--"
        } else if let primary = store.primaryModel {
            switch primary.light {
            case .green: dotSymbol = "🟢"
            case .yellow: dotSymbol = "🟠"
            case .red: dotSymbol = "🔴"
            }
            scoreText = "\(primary.congestionScore)"
        } else {
            dotSymbol = "⚪"
            scoreText = "--"
        }

        let labelText = store.isPro ? "\(dotSymbol) \(scoreText)" : dotSymbol
        return Text(labelText)
            .font(.system(size: 12, weight: .medium, design: .rounded))
    }
}
