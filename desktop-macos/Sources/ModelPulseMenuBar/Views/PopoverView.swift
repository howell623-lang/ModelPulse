import SwiftUI

struct PopoverView: View {
    @ObservedObject var store: StatusStore
    @State private var showingSettings = false
    @State private var showTidalForecast = false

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

            // Top: Update Banner (if newer GitHub release exists)
            if let update = store.availableUpdate {
                HStack(spacing: 6) {
                    Image(systemName: "arrow.down.circle.fill")
                        .font(.caption)
                        .foregroundStyle(.blue)
                    Button {
                        if let url = URL(string: update.downloadURL) {
                            NSWorkspace.shared.open(url)
                        }
                    } label: {
                        Text("发现新版本 v\(update.version) · 前往下载")
                            .font(.caption2.weight(.medium))
                            .foregroundStyle(.blue)
                            .lineLimit(1)
                    }
                    .buttonStyle(.plain)
                    Spacer()
                    Button {
                        store.dismissUpdateBanner()
                    } label: {
                        Image(systemName: "xmark")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(.secondary)
                    }
                    .buttonStyle(.plain)
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 5)
                .background(Color.blue.opacity(0.08))
                .clipShape(RoundedRectangle(cornerRadius: 6))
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
            .frame(maxHeight: 220)

            // Collapsible 12h Tidal Forecast (Pro only, default collapsed)
            tidalForecastSection

            if let prompt = store.proPromptMessage {
                proUpgradeBanner(prompt)
            }

            if let feedback = store.actionFeedback {
                Text(feedback)
                    .font(.caption2)
                    .foregroundStyle(.primary)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 5)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.accentColor.opacity(0.12))
                    .clipShape(RoundedRectangle(cornerRadius: 6))
            }

            Divider()

            // Bottom Sponsor (hidden in Pro) + Settings / Upgrade Pro
            VStack(alignment: .leading, spacing: 6) {
                if !store.isPro, let sponsor = store.sponsor, sponsor.enabled, let text = sponsor.text {
                    HStack(spacing: 6) {
                        Button {
                            if let urlStr = sponsor.url, let url = URL(string: urlStr) {
                                NSWorkspace.shared.open(url)
                            }
                        } label: {
                            Text("赞助 · \(text)")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                                .truncationMode(.tail)
                        }
                        .buttonStyle(.plain)

                        Spacer()

                        Button("去广告") {
                            store.openUpgradePage()
                        }
                        .buttonStyle(.plain)
                        .font(.caption2.weight(.medium))
                        .foregroundStyle(.orange)
                    }
                }

                HStack {
                    Button("设置") {
                        showingSettings = true
                    }
                    .buttonStyle(.plain)
                    .font(.caption)
                    .foregroundStyle(.secondary)

                    Spacer()

                    Button(store.isPro ? "Pro 已激活" : "激活 Pro") {
                        showingSettings = true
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
        .onChange(of: store.isPro) { isPro in
            if !isPro {
                showTidalForecast = false
            }
        }
    }

    private func modelRow(_ model: ModelStatusItem) -> some View {
        let isActive = store.activeModelId == model.id
        let isReporting = store.reportingModelId == model.id
        return HStack(spacing: 6) {
            Circle()
                .fill(colorForLight(model.light))
                .frame(width: 8, height: 8)

            VStack(alignment: .leading, spacing: 1) {
                Text(model.shortName)
                    .font(.caption.weight(.semibold))
                    .lineLimit(1)
                Text("\(model.congestionScore)分 · \(model.speedFeel.label)")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }

            Spacer(minLength: 2)

            Button(isReporting ? "..." : "很卡") {
                Task { await store.reportCongestion(for: model) }
            }
            .buttonStyle(.bordered)
            .controlSize(.mini)
            .tint(.orange)
            .disabled(store.reportingModelId != nil)
            .help("上报「\(model.shortName)」当前很卡")

            Button(isActive ? "在用✓" : "在用") {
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
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 6)
        .background(isActive ? Color.accentColor.opacity(0.08) : Color.secondary.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    @ViewBuilder
    private var tidalForecastSection: some View {
        VStack(alignment: .leading, spacing: 6) {
            Button {
                if store.isPro {
                    withAnimation(.easeInOut(duration: 0.15)) {
                        showTidalForecast.toggle()
                    }
                } else {
                    store.requestProFeaturePrompt("24 小时错峰参考为 Pro 专属功能，升级 Pro 即可查看未来空闲/高峰时段")
                }
            } label: {
                HStack(spacing: 4) {
                    Image(systemName: showTidalForecast && store.isPro ? "chevron.down" : "chevron.right")
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(.secondary)
                    Text("错峰参考 · 未来12h")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(.secondary)
                    if let target = store.primaryModel {
                        Text("(\(target.shortName))")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    if !store.isPro {
                        Text("PRO")
                            .font(.system(size: 8, weight: .bold))
                            .padding(.horizontal, 4)
                            .padding(.vertical, 1)
                            .background(Color.secondary.opacity(0.18))
                            .clipShape(Capsule())
                    }
                }
            }
            .buttonStyle(.plain)

            if store.isPro && showTidalForecast, let target = store.primaryModel {
                let slots = TidalCalculator.forecastNext12Hours(for: target)
                let bestSlot = slots.min(by: { $0.score < $1.score })

                VStack(alignment: .leading, spacing: 4) {
                    HStack(spacing: 3) {
                        ForEach(slots) { slot in
                            RoundedRectangle(cornerRadius: 2)
                                .fill(tidalColor(slot.level))
                                .frame(height: 10)
                                .help("\(slot.hourLabel)：预计潮汐分 \(slot.score)")
                        }
                    }

                    HStack {
                        Text("现在")
                        Spacer()
                        Text("+3h")
                        Spacer()
                        Text("+6h")
                        Spacer()
                        Text("+9h")
                        Spacer()
                        Text("+11h")
                    }
                    .font(.system(size: 9))
                    .foregroundStyle(.secondary)

                    HStack {
                        if let best = bestSlot {
                            Text("建议错峰：\(best.hourLabel) 左右相对空闲")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                        Spacer()
                        Text("绿闲 · 橙挤 · 红忙")
                            .font(.system(size: 9))
                            .foregroundStyle(.secondary)
                    }
                }
                .padding(8)
                .background(Color.secondary.opacity(0.06))
                .clipShape(RoundedRectangle(cornerRadius: 6))
            }
        }
    }

    private func proUpgradeBanner(_ message: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .top, spacing: 6) {
                Image(systemName: "sparkles")
                    .font(.caption)
                    .foregroundStyle(.orange)
                Text(message)
                    .font(.caption2)
                    .foregroundStyle(.primary)
                    .fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 4)
                Button {
                    store.dismissProPrompt()
                } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundStyle(.secondary)
                }
                .buttonStyle(.plain)
            }
            HStack(spacing: 8) {
                Spacer()
                Button("输入激活码") {
                    store.dismissProPrompt()
                    showingSettings = true
                }
                .buttonStyle(.bordered)
                .controlSize(.mini)
                Button("去升级") {
                    store.openUpgradePage()
                }
                .buttonStyle(.borderedProminent)
                .controlSize(.mini)
            }
        }
        .padding(8)
        .background(Color.orange.opacity(0.1))
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    private func tidalColor(_ level: TrafficLight) -> Color {
        switch level {
        case .green: return .green.opacity(0.85)
        case .yellow: return .orange.opacity(0.85)
        case .red: return .red.opacity(0.85)
        }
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
