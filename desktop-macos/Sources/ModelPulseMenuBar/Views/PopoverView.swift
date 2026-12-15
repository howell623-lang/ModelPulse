import SwiftUI

struct PopoverView: View {
    @ObservedObject var store: StatusStore
    @State private var showingSettings = false

    var body: some View {
        if showingSettings {
            SettingsView(store: store) {
                showingSettings = false
            }
        } else {
            mainView
        }
    }

    private var mainView: some View {
        VStack(alignment: .leading, spacing: 10) {
            // Top: Title + Scenario Picker + Refresh
            HStack(spacing: 6) {
                Text("ModelPulse")
                    .font(.headline)
                if store.isPro {
                    Text("PRO")
                        .font(.system(size: 9, weight: .bold))
                        .padding(.horizontal, 5)
                        .padding(.vertical, 2)
                        .background(Color.primary)
                        .foregroundStyle(Color(nsColor: .windowBackgroundColor))
                        .clipShape(Capsule())
                }
                Spacer()
                if store.isOfflineFallback {
                    Text("离线缓存")
                        .font(.caption2)
                        .foregroundStyle(.orange)
                }
                Button {
                    Task { await store.refresh() }
                } label: {
                    Image(systemName: store.isLoading ? "arrow.triangle.2.circlepath.circle.fill" : "arrow.clockwise")
                        .font(.caption)
                }
                .buttonStyle(.plain)
                .help("立即刷新")
            }

            // Decision Headline
            Text(store.decisionHeadline)
                .font(.caption.weight(.medium))
                .foregroundStyle(.primary)
                .fixedSize(horizontal: false, vertical: true)
                .padding(8)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color.secondary.opacity(0.08))
                .clipShape(RoundedRectangle(cornerRadius: 8))

            // Scenario 3-way switch
            Picker("场景", selection: Binding(
                get: { store.scenario },
                set: { store.setScenario($0) }
            )) {
                ForEach(Scenario.allCases) { item in
                    Text(item.label).tag(item)
                }
            }
            .pickerStyle(.segmented)

            // Subscribed Models List
            ScrollView {
                VStack(spacing: 6) {
                    ForEach(store.subscribedModels) { model in
                        modelRow(model)
                    }
                }
            }
            .frame(maxHeight: 240)

            if let feedback = store.actionFeedback {
                Text(feedback)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }

            Divider()

            // Bottom Sponsor (hidden in Pro) + Settings / Upgrade Pro
            VStack(alignment: .leading, spacing: 6) {
                if !store.isPro, let sponsor = store.sponsor, sponsor.enabled, let text = sponsor.text {
                    Button {
                        if let urlStr = sponsor.url, let url = URL(string: urlStr) {
                            NSWorkspace.shared.open(url)
                        }
                    } label: {
                        Text("赞助 · \(text)")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                    .buttonStyle(.plain)
                }

                HStack {
                    Button("设置") {
                        showingSettings = true
                    }
                    .buttonStyle(.plain)
                    .font(.caption)
                    .foregroundStyle(.secondary)

                    Spacer()

                    Button(store.isPro ? "Pro 已激活" : "升级 Pro") {
                        store.setPro(!store.isPro)
                    }
                    .buttonStyle(.bordered)
                    .controlSize(.mini)

                    Button("退出") {
                        NSApplication.shared.terminate(nil)
                    }
                    .buttonStyle(.plain)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                }
            }
        }
        .padding(12)
        .frame(width: 320)
    }

    private func modelRow(_ model: ModelStatusItem) -> some View {
        let isActive = store.activeModelId == model.id
        return HStack(spacing: 8) {
            Circle()
                .fill(colorForLight(model.light))
                .frame(width: 8, height: 8)

            VStack(alignment: .leading, spacing: 1) {
                HStack(spacing: 4) {
                    Text(model.shortName)
                        .font(.caption.weight(.semibold))
                    Text("\(model.congestionScore)分 · \(model.speedFeel.label)")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }

            Spacer()

            Button(isActive ? "在用✓" : "我正在用") {
                store.toggleActive(model.id)
            }
            .buttonStyle(.bordered)
            .controlSize(.mini)
            .tint(isActive ? .blue : .gray)

            Button("切换") {
                store.triggerOneClickSwitch(to: model)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.mini)
            .disabled(model.light == .red && !store.isPro)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 6)
        .background(isActive ? Color.accentColor.opacity(0.08) : Color.secondary.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    private func colorForLight(_ light: TrafficLight) -> Color {
        if store.isOfflineFallback { return .gray }
        switch light {
        case .green: return .green
        case .yellow: return .orange
        case .red: return .red
        }
    }
}
