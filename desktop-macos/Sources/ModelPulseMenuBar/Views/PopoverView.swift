import SwiftUI

struct PopoverView: View {
    @ObservedObject var store: StatusStore
    @State private var showingSettings = false
    @State private var showTidalForecast = false
    @State private var expandedRiskModelId: String?

    var body: some View {
        Group {
            if showingSettings {
                SettingsView(store: store) {
                    showingSettings = false
                }
            } else {
                mainView
            }
        }
        .background(Color(nsColor: .windowBackgroundColor))
    }

    private var mainView: some View {
        VStack(alignment: .leading, spacing: 12) {
            // Top: Title + Web Panel + Refresh
            HStack(spacing: 8) {
                Text("ModelPulse")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(.primary)
                if store.isPro {
                    Text("PRO")
                        .font(.system(size: 10, weight: .bold))
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(Color.primary)
                        .foregroundStyle(Color(nsColor: .windowBackgroundColor))
                        .clipShape(Capsule())
                }
                Spacer()
                if store.isOfflineFallback {
                    Text(AppLocale.t("离线缓存", "Offline"))
                        .font(.system(size: 12))
                        .foregroundStyle(.orange)
                }
                Button {
                    store.openWebDashboard()
                } label: {
                    HStack(spacing: 4) {
                        Text(AppLocale.t("网页版", "Web"))
                        Image(systemName: "arrow.up.right.square")
                    }
                    .font(.system(size: 12.5, weight: .medium))
                    .foregroundStyle(.secondary)
                }
                .buttonStyle(.plain)
                .help(AppLocale.t("打开 Web 面板", "Open Web Dashboard"))

                Button {
                    Task { await store.refresh() }
                } label: {
                    Image(systemName: store.isLoading ? "arrow.triangle.2.circlepath.circle.fill" : "arrow.clockwise")
                        .font(.system(size: 13))
                        .foregroundStyle(.secondary)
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
                        Text(AppLocale.t("发现新版本 v\(update.version) · 前往下载", "New version v\(update.version) · Download"))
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
                .padding(.vertical, 2)
            }

            // Decision Headline (flat, no nested box)
            Text(store.decisionHeadline)
                .font(.system(size: 14, weight: .medium))
                .foregroundStyle(.primary)
                .fixedSize(horizontal: false, vertical: true)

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

            // Subscribed Models List: show 3-5 models without ScrollView clipping; scroll only when > 5
            if store.subscribedModels.count > 5 {
                ScrollView {
                    modelListStack
                }
                .frame(height: 260)
            } else {
                modelListStack
            }

            // Collapsible 12h Tidal Forecast (Pro only, default collapsed)
            tidalForecastSection

            if let prompt = store.proPromptMessage {
                proUpgradeBanner(prompt)
            }

            if let feedback = store.actionFeedback {
                Text(feedback)
                    .font(.system(size: 12.5))
                    .foregroundStyle(.primary)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 6)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.accentColor.opacity(0.12))
                    .clipShape(RoundedRectangle(cornerRadius: 6))
            }

            Divider()

            // Bottom Sponsor (hidden in Pro) + Settings / Upgrade Pro
            VStack(alignment: .leading, spacing: 8) {
                if !store.isPro, let sponsor = store.sponsor, sponsor.enabled, let text = sponsor.text {
                    HStack(spacing: 6) {
                        Button {
                            if let urlStr = sponsor.url, let url = URL(string: urlStr) {
                                NSWorkspace.shared.open(url)
                            }
                        } label: {
                            Text("赞助 · \(text)")
                                .font(.system(size: 12))
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                                .truncationMode(.tail)
                        }
                        .buttonStyle(.plain)

                        Spacer()

                        Button(AppLocale.t("去广告", "Remove Ads")) {
                            store.openUpgradePage()
                        }
                        .buttonStyle(.plain)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(.orange)
                    }
                }

                HStack(spacing: 10) {
                    Button(AppLocale.t("设置", "Settings")) {
                        showingSettings = true
                    }
                    .buttonStyle(.plain)
                    .font(.system(size: 12.5, weight: .medium))
                    .foregroundStyle(.secondary)

                    Spacer()

                    Button(store.isPro ? "Pro 已激活" : "激活 Pro") {
                        showingSettings = true
                    }
                    .buttonStyle(.bordered)
                    .controlSize(.small)
                    .font(.system(size: 12.5))

                    Button("退出") {
                        NSApplication.shared.terminate(nil)
                    }
                    .buttonStyle(.plain)
                    .font(.system(size: 12.5, weight: .medium))
                    .foregroundStyle(.secondary)
                }
            }
        }
        .padding(16)
        .frame(width: 360)
        .fixedSize(horizontal: false, vertical: true)
        .onChange(of: store.isPro) { isPro in
            if !isPro {
                showTidalForecast = false
            }
        }
    }

    private var modelListStack: some View {
        VStack(spacing: 6) {
            ForEach(store.subscribedModels) { model in
                modelRow(model)
            }
        }
    }

    private func modelRow(_ model: ModelStatusItem) -> some View {
        let isActive = store.activeModelId == model.id
        let isReporting = store.reportingModelId == model.id
        let risk = model.degradationRisk ?? .none
        let isRiskExpanded = expandedRiskModelId == model.id
        let riskColor: Color = risk == .suspected ? .red : (risk == .watch ? .orange : .green)
        let riskLabel: String = risk == .suspected
            ? AppLocale.t("疑似降智", "Suspected Drop")
            : (risk == .watch ? AppLocale.t("降智风险", "IQ Risk") : AppLocale.t("智力正常", "Normal IQ"))
        return VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Circle()
                    .fill(colorForLight(model.light))
                    .frame(width: 9, height: 9)

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) {
                        Text(model.shortName)
                            .font(.system(size: 14, weight: .semibold))
                            .foregroundStyle(.primary)
                            .lineLimit(1)
                        Button {
                            expandedRiskModelId = (expandedRiskModelId == model.id) ? nil : model.id
                        } label: {
                            HStack(spacing: 3) {
                                Circle()
                                    .fill(riskColor)
                                    .frame(width: 6, height: 6)
                                Text(riskLabel)
                                    .font(.system(size: 10.5, weight: .semibold))
                                    .foregroundStyle(riskColor)
                            }
                            .padding(.horizontal, 5)
                            .padding(.vertical, 1.5)
                            .background(riskColor.opacity(0.12))
                            .clipShape(Capsule())
                        }
                        .buttonStyle(.plain)
                        .help(model.degradationReason ?? "点击查看降智判断依据")
                    }
                    Text(AppLocale.t("负载 \(model.congestionScore)% · \(model.speedFeel.label)", "Load \(model.congestionScore)% · \(model.speedFeel.label)"))
                        .font(.system(size: 12.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }

                Spacer(minLength: 4)

                Button(isReporting ? "..." : AppLocale.t("很卡", "Slow")) {
                    Task { await store.reportCongestion(for: model, type: "slow") }
                }
                .buttonStyle(.bordered)
                .controlSize(.small)
                .font(.system(size: 12))
                .tint(.orange)
                .disabled(store.reportingModelId != nil)
                .help(AppLocale.t("上报「\(model.shortName)」当前很卡", "Report \(model.shortName) as slow"))

                Button(AppLocale.t("变傻", "Dumbed")) {
                    Task { await store.reportCongestion(for: model, type: "degraded") }
                }
                .buttonStyle(.bordered)
                .controlSize(.small)
                .font(.system(size: 12))
                .tint(.purple)
                .disabled(store.reportingModelId != nil)
                .help(AppLocale.t("上报「\(model.shortName)」疑似降智/变傻", "Report \(model.shortName) intelligence drop"))

                Button(isActive ? AppLocale.t("在用✓", "Using✓") : AppLocale.t("在用", "Use")) {
                    store.toggleActive(model.id)
                }
                .buttonStyle(.bordered)
                .controlSize(.small)
                .font(.system(size: 12))
                .tint(isActive ? .blue : .gray)

                Button(AppLocale.t("切换", "Switch")) {
                    store.triggerOneClickSwitch(to: model)
                }
                .buttonStyle(.borderedProminent)
                .controlSize(.small)
                .font(.system(size: 12, weight: .medium))
            }

            if isRiskExpanded {
                VStack(alignment: .leading, spacing: 3) {
                    Text(model.degradationReason ?? "基于近期负载、官方状态与公开社区信号估算")
                        .font(.system(size: 11.5, weight: .medium))
                        .foregroundStyle(risk == .none ? .secondary : riskColor)
                        .fixedSize(horizontal: false, vertical: true)
                    if let evidence = model.degradationEvidence, !evidence.isEmpty {
                        ForEach(Array(evidence.enumerated()), id: \.offset) { _, item in
                            HStack(alignment: .top, spacing: 4) {
                                Text("[\(item.label)]")
                                    .font(.system(size: 10.5, weight: .semibold))
                                    .foregroundStyle(.secondary)
                                if let urlStr = item.url, let url = URL(string: urlStr) {
                                    Button {
                                        NSWorkspace.shared.open(url)
                                    } label: {
                                        Text("\(item.title) ↗")
                                            .font(.system(size: 10.5))
                                            .foregroundStyle(.blue)
                                            .multilineTextAlignment(.leading)
                                    }
                                    .buttonStyle(.plain)
                                } else {
                                    Text(item.title)
                                        .font(.system(size: 10.5))
                                        .foregroundStyle(.secondary)
                                        .fixedSize(horizontal: false, vertical: true)
                                }
                            }
                        }
                    }
                }
                .padding(.leading, 17)
                .padding(.top, 2)
            }
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 7)
        .background(isActive ? Color.accentColor.opacity(0.1) : Color.clear)
        .clipShape(RoundedRectangle(cornerRadius: 6))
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
                    Text(AppLocale.t("错峰参考 · 未来12h", "Off-Peak Forecast · 12h"))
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
                Button(AppLocale.t("输入激活码", "License Key")) {
                    store.dismissProPrompt()
                    showingSettings = true
                }
                .buttonStyle(.bordered)
                .controlSize(.mini)
                Button(AppLocale.t("去升级", "Upgrade")) {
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
