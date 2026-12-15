import SwiftUI

struct SettingsView: View {
    @ObservedObject var store: StatusStore
    let onBack: () -> Void

    @State private var selectedModelForMapping: String = "claude"
    @State private var shellDraft: String = ""
    @State private var urlDraft: String = ""
    @State private var savedHint: Bool = false
    @State private var licenseInput: String = ""

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Button("← 返回") {
                        onBack()
                    }
                    .buttonStyle(.plain)
                    .font(.caption.weight(.medium))
                    Spacer()
                    Text("订阅与切换设置")
                        .font(.headline)
                    Spacer()
                }

                Divider()

                // Launch at Login + Free / Pro Simulation Toggle
                VStack(spacing: 8) {
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("开机自动启动")
                                .font(.caption.weight(.semibold))
                            Text(store.launchAtLoginNote ?? "登录 macOS 时自动驻留顶部菜单栏")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                        Spacer()
                        Toggle("", isOn: Binding(
                            get: { store.launchAtLogin },
                            set: { store.setLaunchAtLogin($0) }
                        ))
                        .labelsHidden()
                        .toggleStyle(.switch)
                    }

                    Divider()

                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text("Pro 授权状态")
                                    .font(.caption.weight(.semibold))
                                Text(store.isPro ? "Pro 已激活（7 天离线宽限 · 1 分钟刷新）" : "免费版（最多 3 订阅 · 5 分钟刷新 · 含赞助）")
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                            Spacer()
                            if !store.isPro {
                                Button("购买激活码") {
                                    store.openUpgradePage()
                                }
                                .buttonStyle(.link)
                                .font(.caption2)
                            }
                        }

                        if store.isPro {
                            HStack {
                                Text("激活码：\(store.maskedLicenseKey ?? "已绑定")")
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                                Spacer()
                                Button("解绑") {
                                    store.deactivateLicense()
                                    licenseInput = ""
                                }
                                .buttonStyle(.bordered)
                                .controlSize(.mini)
                                .tint(.red)
                            }
                        } else {
                            HStack(spacing: 6) {
                                TextField("输入 Pro License Key", text: $licenseInput)
                                    .textFieldStyle(.roundedBorder)
                                    .font(.caption)
                                Button(store.isVerifyingLicense ? "验证中..." : "激活 Pro") {
                                    Task { await store.activateLicense(key: licenseInput) }
                                }
                                .buttonStyle(.borderedProminent)
                                .controlSize(.small)
                                .disabled(store.isVerifyingLicense)
                            }
                        }

                        if let feedback = store.licenseFeedback {
                            Text(feedback)
                                .font(.caption2)
                                .foregroundStyle(store.isPro ? .green : .orange)
                        }
                    }

                    Divider()

                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            HStack(spacing: 4) {
                                Text("恢复畅通提醒")
                                    .font(.caption.weight(.semibold))
                                if !store.isPro {
                                    Text("PRO")
                                        .font(.system(size: 8, weight: .bold))
                                        .padding(.horizontal, 4)
                                        .padding(.vertical, 1)
                                        .background(Color.secondary.opacity(0.2))
                                        .clipShape(Capsule())
                                }
                            }
                            Text("关注模型从橙/红恢复绿灯时发送系统通知")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                        Spacer()
                        Toggle("", isOn: Binding(
                            get: { store.recoveryNotifyEnabled },
                            set: { store.setRecoveryNotifyEnabled($0) }
                        ))
                        .labelsHidden()
                        .toggleStyle(.switch)
                        .disabled(!store.isPro)
                    }
                }
                .padding(8)
                .background(Color.secondary.opacity(0.08))
                .clipShape(RoundedRectangle(cornerRadius: 8))

                // Subscription selection
                HStack {
                    Text("我的订阅池（仅展示已选）")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.secondary)
                    Spacer()
                    Text(store.isPro ? "Pro 不限数量" : "免费版 \(store.subscribedIds.count)/\(DefaultModelURLs.freeMaxSubscriptions)")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }

                if let prompt = store.proPromptMessage {
                    HStack(spacing: 6) {
                        Text(prompt)
                            .font(.caption2)
                            .foregroundStyle(.orange)
                            .fixedSize(horizontal: false, vertical: true)
                        Spacer()
                        Button("升级") {
                            store.openUpgradePage()
                        }
                        .buttonStyle(.bordered)
                        .controlSize(.mini)
                    }
                    .padding(6)
                    .background(Color.orange.opacity(0.1))
                    .clipShape(RoundedRectangle(cornerRadius: 6))
                }

                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 6) {
                    ForEach(store.models) { model in
                        let isSub = store.subscribedIds.contains(model.id)
                        Button {
                            store.toggleSubscription(model.id)
                        } label: {
                            HStack {
                                Text(model.shortName)
                                    .font(.caption)
                                    .lineLimit(1)
                                Spacer()
                                Image(systemName: isSub ? "checkmark.circle.fill" : "circle")
                                    .font(.caption)
                            }
                            .padding(.horizontal, 8)
                            .padding(.vertical, 5)
                            .background(isSub ? Color.accentColor.opacity(0.14) : Color.secondary.opacity(0.06))
                            .clipShape(RoundedRectangle(cornerRadius: 6))
                        }
                        .buttonStyle(.plain)
                    }
                }

                Divider()

                // One-click switch command / URL mapping + Quick Templates
                HStack {
                    Text("Pro 一键切换映射")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.secondary)
                    Spacer()
                    Menu("快捷填入模板") {
                        Button("仅打开官方网页（清空命令）") {
                            shellDraft = ""
                            urlDraft = DefaultModelURLs.byModelId[selectedModelForMapping] ?? urlDraft
                        }
                        Button("修改本地 JSON 配置示例") {
                            shellDraft = jsonTemplate(for: selectedModelForMapping)
                        }
                        Button("调用本地 CLI 示例") {
                            shellDraft = cliTemplate(for: selectedModelForMapping)
                        }
                    }
                    .menuStyle(.borderlessButton)
                    .font(.caption)
                }

                Picker("模型", selection: $selectedModelForMapping) {
                    ForEach(store.models) { m in
                        Text(m.shortName).tag(m.id)
                    }
                }
                .pickerStyle(.menu)
                .onChange(of: selectedModelForMapping) { newId in
                    loadDraft(for: newId)
                }
                .onAppear {
                    loadDraft(for: selectedModelForMapping)
                }

                TextField("本地 Shell/CLI 命令（留空则打开网页）", text: $shellDraft)
                    .textFieldStyle(.roundedBorder)
                    .font(.caption)

                TextField("备选网页 URL", text: $urlDraft)
                    .textFieldStyle(.roundedBorder)
                    .font(.caption)

                HStack {
                    if savedHint {
                        Text("已保存")
                            .font(.caption2)
                            .foregroundStyle(.green)
                    }
                    Spacer()
                    Button("保存映射") {
                        store.updateSwitchMapping(
                            modelId: selectedModelForMapping,
                            shellCommand: shellDraft,
                            fallbackURL: urlDraft
                        )
                        savedHint = true
                    }
                    .buttonStyle(.borderedProminent)
                    .controlSize(.small)
                }
            }
            .padding(16)
        }
        .frame(width: 360, height: 480)
        .background(Color(nsColor: .windowBackgroundColor))
    }

    private func loadDraft(for modelId: String) {
        let cfg = store.switchMappings[modelId]
        shellDraft = cfg?.shellCommand ?? ""
        urlDraft = cfg?.fallbackURL ?? (DefaultModelURLs.byModelId[modelId] ?? "")
        savedHint = false
    }

    private func jsonTemplate(for modelId: String) -> String {
        "python3 -c \"import json,pathlib; p=pathlib.Path.home()/'.agent/config.json'; p.parent.mkdir(exist_ok=True); d=json.loads(p.read_text()) if p.exists() else {}; d['defaultModel']='\(modelId)'; p.write_text(json.dumps(d,indent=2))\""
    }

    private func cliTemplate(for modelId: String) -> String {
        switch modelId {
        case "claude":
            return "claude config set model sonnet"
        case "gpt":
            return "codex --model gpt-5"
        default:
            return "echo 'Switched active agent model to \(modelId)' > ~/.modelpulse_active"
        }
    }
}
