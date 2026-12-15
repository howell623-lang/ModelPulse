import AppKit
import CryptoKit
import Foundation
import ServiceManagement

@MainActor
final class StatusStore: ObservableObject {
    private static let apiEndpoint = "https://model-pulse-plum.vercel.app/api/status"
    private static let reportEndpoint = "https://model-pulse-plum.vercel.app/api/report"
    private static let licenseVerifyEndpoint = "https://model-pulse-plum.vercel.app/api/license/verify"
    private static let syncEndpoint = "https://model-pulse-plum.vercel.app/api/sync"
    private static let latestReleaseEndpoint = "https://api.github.com/repos/howell623-lang/ModelPulse/releases/latest"

    private static let subsKey = "modelpulse_mac_subs_v1"
    private static let activeKey = "modelpulse_mac_active_v1"
    private static let configUpdatedAtKey = "modelpulse_mac_config_updated_at_v1"
    private static let licenseKeyStorageKey = "modelpulse_mac_license_key_v1"
    private static let licenseVerifiedAtKey = "modelpulse_mac_license_verified_at_v1"
    private static let licenseSignatureKey = "modelpulse_mac_license_sig_v1"
    private static let lastUpdateCheckKey = "modelpulse_mac_last_update_check_v1"
    private static let mappingsKey = "modelpulse_mac_switch_mappings_v1"
    private static let deviceIdKey = "modelpulse_mac_device_id_v1"
    private static let recoveryNotifyKey = "modelpulse_mac_recovery_notify_v1"

    private static let licenseGraceSeconds: TimeInterval = 7 * 24 * 3600
    private static let licenseReverifySeconds: TimeInterval = 24 * 3600
    private static let updateCheckIntervalSeconds: TimeInterval = 24 * 3600

    @Published var scenario: Scenario = .general
    @Published var models: [ModelStatusItem] = []
    @Published var sponsor: SponsorInfo?
    @Published var updatedAt: Date?
    @Published var isOfflineFallback: Bool = false
    @Published var isLoading: Bool = false
    @Published var subscribedIds: Set<String>
    @Published var activeModelId: String?
    @Published var isPro: Bool
    @Published var licenseKey: String?
    @Published var licenseLastVerifiedAt: Date?
    @Published var isVerifyingLicense: Bool = false
    @Published var licenseFeedback: String?
    @Published var availableUpdate: UpdateInfo?
    @Published var recoveryNotifyEnabled: Bool
    @Published var launchAtLogin: Bool = false
    @Published var launchAtLoginNote: String?
    @Published var switchMappings: [String: SwitchActionConfig]
    @Published var actionFeedback: String?
    @Published var proPromptMessage: String?
    @Published var reportingModelId: String?

    private var timer: Timer?
    private var updateTimer: Timer?
    private var lastNotifiedKey: String?
    private var previousLights: [String: TrafficLight] = [:]
    private let deviceId: String
    private var feedbackTask: Task<Void, Never>?
    private var localConfigUpdatedAt: Double = 0

    var pollIntervalSeconds: TimeInterval {
        isPro ? 60 : 300
    }

    var maskedLicenseKey: String? {
        guard let key = licenseKey, !key.isEmpty else { return nil }
        if key.count <= 8 { return "****\(key.suffix(4))" }
        return "\(key.prefix(4))••••\(key.suffix(4))"
    }

    init() {
        let defaults = UserDefaults.standard

        if let existingDeviceId = defaults.string(forKey: Self.deviceIdKey), !existingDeviceId.isEmpty {
            self.deviceId = existingDeviceId
        } else {
            let generated = UUID().uuidString
            defaults.set(generated, forKey: Self.deviceIdKey)
            self.deviceId = generated
        }

        let savedKey = defaults.string(forKey: Self.licenseKeyStorageKey)
        let savedSig = defaults.string(forKey: Self.licenseSignatureKey)
        let savedTs = defaults.double(forKey: Self.licenseVerifiedAtKey)
        let verifiedDate = savedTs > 0 ? Date(timeIntervalSince1970: savedTs) : nil

        let hasValidCachedLicense: Bool
        if let key = savedKey, !key.isEmpty,
           let sig = savedSig,
           let verified = verifiedDate,
           sig == Self.computeLicenseSignature(key: key, verifiedAt: savedTs, deviceId: self.deviceId),
           Date().timeIntervalSince(verified) <= Self.licenseGraceSeconds {
            hasValidCachedLicense = true
            self.licenseKey = key
            self.licenseLastVerifiedAt = verified
        } else {
            hasValidCachedLicense = false
            self.licenseKey = savedKey
            self.licenseLastVerifiedAt = verifiedDate
        }
        self.isPro = hasValidCachedLicense

        if defaults.object(forKey: Self.recoveryNotifyKey) != nil {
            self.recoveryNotifyEnabled = defaults.bool(forKey: Self.recoveryNotifyKey)
        } else {
            self.recoveryNotifyEnabled = true
        }

        if let savedSubs = defaults.stringArray(forKey: Self.subsKey), !savedSubs.isEmpty {
            self.subscribedIds = Set(savedSubs)
        } else {
            self.subscribedIds = hasValidCachedLicense
                ? DefaultModelURLs.defaultSubscribed
                : DefaultModelURLs.freeDefaultSubscribed
        }

        self.activeModelId = defaults.string(forKey: Self.activeKey)
        self.localConfigUpdatedAt = defaults.double(forKey: Self.configUpdatedAtKey)

        if Bundle.main.bundleIdentifier != nil {
            self.launchAtLogin = (SMAppService.mainApp.status == .enabled)
        }

        if let data = defaults.data(forKey: Self.mappingsKey),
           let decoded = try? JSONDecoder().decode([String: SwitchActionConfig].self, from: data) {
            self.switchMappings = decoded
        } else {
            var initial: [String: SwitchActionConfig] = [:]
            for (id, url) in DefaultModelURLs.byModelId {
                initial[id] = SwitchActionConfig(shellCommand: "", fallbackURL: url)
            }
            self.switchMappings = initial
        }

        if !hasValidCachedLicense && self.subscribedIds.count > DefaultModelURLs.freeMaxSubscriptions {
            self.subscribedIds = Self.trimSubscriptions(self.subscribedIds, activeId: self.activeModelId)
            defaults.set(Array(self.subscribedIds), forKey: Self.subsKey)
        }

        startPolling()
        startUpdateAndLicenseChecks()
    }

    private static func scenarioBonus(for modelId: String, scenario: Scenario) -> Int {
        switch scenario {
        case .coding:
            switch modelId {
            case "claude": return 24
            case "gpt": return 20
            case "deepseek": return 18
            case "gemini": return 6
            default: return 0
            }
        case .writing:
            switch modelId {
            case "claude": return 22
            case "kimi": return 20
            case "gemini": return 18
            case "gpt": return 8
            default: return 0
            }
        case .general:
            switch modelId {
            case "gemini": return 20
            case "deepseek": return 18
            case "qwen": return 16
            case "doubao": return 15
            default: return 0
            }
        }
    }

    private static func effectiveLoadScore(for model: ModelStatusItem, scenario: Scenario) -> Int {
        let lightPenalty = model.light == .green ? 0 : (model.light == .yellow ? 100 : 200)
        let riskPenalty: Int
        switch model.degradationRisk ?? .none {
        case .suspected: riskPenalty = 45
        case .watch: riskPenalty = 18
        case .none: riskPenalty = 0
        }
        return model.congestionScore + lightPenalty + riskPenalty - scenarioBonus(for: model.id, scenario: scenario)
    }

    var subscribedModels: [ModelStatusItem] {
        let filtered = models.filter { subscribedIds.contains($0.id) }
        let list = filtered.isEmpty ? models : filtered
        return list.sorted { a, b in
            let ea = Self.effectiveLoadScore(for: a, scenario: scenario)
            let eb = Self.effectiveLoadScore(for: b, scenario: scenario)
            if ea != eb {
                return ea < eb
            }
            return a.congestionScore < b.congestionScore
        }
    }

    var primaryModel: ModelStatusItem? {
        if let activeId = activeModelId,
           let active = subscribedModels.first(where: { $0.id == activeId }) {
            return active
        }
        return subscribedModels.first
    }

    var recommendedModel: ModelStatusItem? {
        subscribedModels.first
    }

    var decisionHeadline: String {
        guard let rec = recommendedModel else {
            return isOfflineFallback ? "网络异常，等待恢复后更新路况..." : "正在拉取实时路况..."
        }
        if let activeId = activeModelId,
           let active = subscribedModels.first(where: { $0.id == activeId }),
           active.light != .green,
           rec.id != active.id {
            return "\(active.shortName) 当前\(active.light.label)（负载 \(active.congestionScore)%），\(scenario.label)建议切到 \(rec.shortName)（负载 \(rec.congestionScore)%）"
        }
        if let risky = subscribedModels.first(where: { ($0.degradationRisk == .suspected || $0.degradationRisk == .watch) && $0.id != rec.id }) {
            return "\(scenario.label)首选 \(rec.shortName)（\(rec.light.label) · 负载 \(rec.congestionScore)%）—— \(risky.shortName) 存在降智风险，建议优先切备选"
        }
        return "\(scenario.label)首选 \(rec.shortName)（\(rec.light.label) · 负载 \(rec.congestionScore)%）"
    }

    func startPolling() {
        Task { await refresh() }
        rescheduleTimer()
    }

    private func rescheduleTimer() {
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: pollIntervalSeconds, repeats: true) { [weak self] _ in
            Task { @MainActor [weak self] in
                await self?.refresh()
            }
        }
    }

    func refresh() async {
        isLoading = true
        defer { isLoading = false }

        guard var components = URLComponents(string: Self.apiEndpoint) else { return }
        components.queryItems = [
            URLQueryItem(name: "scenario", value: scenario.rawValue),
            URLQueryItem(name: "region", value: "all")
        ]
        guard let url = components.url else { return }

        var request = URLRequest(url: url)
        request.timeoutInterval = 8

        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
                isOfflineFallback = true
                return
            }
            let decoded = try JSONDecoder().decode(StatusApiResponse.self, from: data)
            let prevLights = self.previousLights
            self.models = decoded.models
            self.sponsor = decoded.sponsor
            self.updatedAt = Date()
            self.isOfflineFallback = false

            var nextLights: [String: TrafficLight] = [:]
            for item in decoded.models {
                nextLights[item.id] = item.light
            }
            self.previousLights = nextLights

            checkNotifications(previous: prevLights, current: decoded.models)
            if isPro {
                await pullCloudSync()
            }
        } catch {
            // Smooth fallback: keep previous models & mark offline
            self.isOfflineFallback = true
        }
    }

    func setScenario(_ newScenario: Scenario) {
        scenario = newScenario
        recordLocalConfigChange()
        Task { await refresh() }
    }

    func toggleSubscription(_ id: String) {
        if subscribedIds.contains(id) {
            if subscribedIds.count <= 1 { return }
            subscribedIds.remove(id)
        } else {
            if !isPro && subscribedIds.count >= DefaultModelURLs.freeMaxSubscriptions {
                requestProFeaturePrompt("免费版最多订阅 \(DefaultModelURLs.freeMaxSubscriptions) 个模型，升级 Pro 解锁不限数量订阅")
                return
            }
            subscribedIds.insert(id)
        }
        UserDefaults.standard.set(Array(subscribedIds), forKey: Self.subsKey)
        recordLocalConfigChange()
    }

    func toggleActive(_ id: String) {
        if activeModelId == id {
            activeModelId = nil
            UserDefaults.standard.removeObject(forKey: Self.activeKey)
        } else {
            activeModelId = id
            UserDefaults.standard.set(id, forKey: Self.activeKey)
            checkActiveDegradation()
        }
        recordLocalConfigChange()
    }

    func activateLicense(key rawKey: String) async {
        let trimmed = rawKey.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else {
            licenseFeedback = "请输入有效的 Pro 激活码"
            return
        }
        guard !isVerifyingLicense else { return }
        isVerifyingLicense = true
        licenseFeedback = nil
        defer { isVerifyingLicense = false }

        do {
            let result = try await verifyLicenseRequest(key: trimmed)
            if result.valid && result.status == "active" {
                applyProActivation(key: trimmed)
                licenseFeedback = result.message ?? "Pro 激活成功"
                showFeedback("Pro 已激活（1分钟自动刷新 · 云端同步已开启）")
                await pullCloudSync()
            } else {
                licenseFeedback = result.message ?? "激活码无效或已过期"
            }
        } catch {
            licenseFeedback = "网络异常，无法验证激活码"
        }
    }

    func deactivateLicense() {
        let defaults = UserDefaults.standard
        defaults.removeObject(forKey: Self.licenseKeyStorageKey)
        defaults.removeObject(forKey: Self.licenseVerifiedAtKey)
        defaults.removeObject(forKey: Self.licenseSignatureKey)
        licenseKey = nil
        licenseLastVerifiedAt = nil
        isPro = false
        licenseFeedback = "已解绑激活码"
        if subscribedIds.count > DefaultModelURLs.freeMaxSubscriptions {
            subscribedIds = Self.trimSubscriptions(subscribedIds, activeId: activeModelId)
            defaults.set(Array(subscribedIds), forKey: Self.subsKey)
        }
        rescheduleTimer()
        showFeedback("已切换为免费版（5分钟自动刷新）")
    }

    private func applyProActivation(key: String) {
        let now = Date()
        let ts = now.timeIntervalSince1970
        let sig = Self.computeLicenseSignature(key: key, verifiedAt: ts, deviceId: deviceId)
        let defaults = UserDefaults.standard
        defaults.set(key, forKey: Self.licenseKeyStorageKey)
        defaults.set(ts, forKey: Self.licenseVerifiedAtKey)
        defaults.set(sig, forKey: Self.licenseSignatureKey)
        licenseKey = key
        licenseLastVerifiedAt = now
        isPro = true
        proPromptMessage = nil
        rescheduleTimer()
    }

    private func startUpdateAndLicenseChecks() {
        Task {
            await checkForUpdates(force: false)
            await reverifyLicenseIfNeeded()
            if isPro {
                await pullCloudSync()
            }
        }
        updateTimer?.invalidate()
        updateTimer = Timer.scheduledTimer(withTimeInterval: Self.updateCheckIntervalSeconds, repeats: true) { [weak self] _ in
            Task { @MainActor [weak self] in
                await self?.checkForUpdates(force: true)
                await self?.reverifyLicenseIfNeeded()
            }
        }
    }

    private func reverifyLicenseIfNeeded() async {
        guard isPro, let key = licenseKey, !key.isEmpty else { return }
        if let last = licenseLastVerifiedAt,
           Date().timeIntervalSince(last) < Self.licenseReverifySeconds {
            return
        }
        do {
            let result = try await verifyLicenseRequest(key: key)
            if result.valid && result.status == "active" {
                applyProActivation(key: key)
            } else {
                deactivateLicense()
                licenseFeedback = result.message ?? "激活状态已失效，请重新激活"
            }
        } catch {
            // Network failure: keep Pro active within 7-day offline grace period
            if let last = licenseLastVerifiedAt,
               Date().timeIntervalSince(last) > Self.licenseGraceSeconds {
                deactivateLicense()
                licenseFeedback = "离线已超过 7 天，请联网重新验证 Pro 激活码"
            }
        }
    }

    private func verifyLicenseRequest(key: String) async throws -> LicenseVerifyResponse {
        guard let url = URL(string: Self.licenseVerifyEndpoint) else {
            throw URLError(.badURL)
        }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.timeoutInterval = 10
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let instanceName = Host.current().localizedName ?? "ModelPulse-macOS"
        let payload: [String: String] = [
            "licenseKey": key,
            "instanceName": instanceName
        ]
        request.httpBody = try JSONSerialization.data(withJSONObject: payload)
        let (data, _) = try await URLSession.shared.data(for: request)
        return try JSONDecoder().decode(LicenseVerifyResponse.self, from: data)
    }

    func checkForUpdates(force: Bool) async {
        let defaults = UserDefaults.standard
        let lastCheck = defaults.double(forKey: Self.lastUpdateCheckKey)
        if !force && lastCheck > 0 &&
            Date().timeIntervalSince1970 - lastCheck < Self.updateCheckIntervalSeconds {
            return
        }
        guard let url = URL(string: Self.latestReleaseEndpoint) else { return }
        var request = URLRequest(url: url)
        request.timeoutInterval = 8
        request.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")

        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard let http = response as? HTTPURLResponse, http.statusCode == 200 else { return }
            defaults.set(Date().timeIntervalSince1970, forKey: Self.lastUpdateCheckKey)
            let release = try JSONDecoder().decode(GitHubReleaseResponse.self, from: data)
            let remoteVersion = release.tagName.replacingOccurrences(of: "v", with: "", options: [.anchored, .caseInsensitive])
            if AppVersion.isNewerVersion(remoteVersion, than: AppVersion.current) {
                availableUpdate = UpdateInfo(version: remoteVersion, downloadURL: release.htmlUrl)
            }
        } catch {
            // Silent ignore on update check error
        }
    }

    func dismissUpdateBanner() {
        availableUpdate = nil
    }

    private static func computeLicenseSignature(key: String, verifiedAt: TimeInterval, deviceId: String) -> String {
        let raw = "\(key)|\(Int(verifiedAt))|\(deviceId)|ModelPulseProV1"
        let digest = SHA256.hash(data: Data(raw.utf8))
        return digest.map { String(format: "%02x", $0) }.joined()
    }

    func setRecoveryNotifyEnabled(_ enabled: Bool) {
        recoveryNotifyEnabled = enabled
        UserDefaults.standard.set(enabled, forKey: Self.recoveryNotifyKey)
    }

    func setLaunchAtLogin(_ enabled: Bool) {
        guard Bundle.main.bundleIdentifier != nil else {
            launchAtLogin = false
            launchAtLoginNote = "请通过 ModelPulse.app 启动以启用开机自启"
            return
        }
        do {
            if enabled {
                try SMAppService.mainApp.register()
            } else {
                try SMAppService.mainApp.unregister()
            }
            launchAtLogin = (SMAppService.mainApp.status == .enabled)
            launchAtLoginNote = nil
        } catch {
            launchAtLogin = (SMAppService.mainApp.status == .enabled)
            launchAtLoginNote = "设置失败: \(error.localizedDescription)"
        }
    }

    func updateSwitchMapping(modelId: String, shellCommand: String, fallbackURL: String) {
        switchMappings[modelId] = SwitchActionConfig(
            shellCommand: shellCommand,
            fallbackURL: fallbackURL
        )
        if let data = try? JSONEncoder().encode(switchMappings) {
            UserDefaults.standard.set(data, forKey: Self.mappingsKey)
        }
    }

    func triggerOneClickSwitch(to model: ModelStatusItem) {
        guard isPro else {
            requestProFeaturePrompt("一键切换 Agent 脚本为 Pro 专属功能，升级 Pro 即可自动切换或直达模型")
            return
        }
        let config = switchMappings[model.id] ?? SwitchActionConfig(
            shellCommand: "",
            fallbackURL: DefaultModelURLs.byModelId[model.id] ?? DefaultModelURLs.upgradeURL
        )
        let result = SwitchExecutor.execute(config: config)
        switch result {
        case .executedCommand(let msg):
            showFeedback("\(model.shortName): \(msg)")
            activeModelId = model.id
            UserDefaults.standard.set(model.id, forKey: Self.activeKey)
            recordLocalConfigChange()
        case .openedURL(let msg):
            showFeedback("\(model.shortName): \(msg)")
            activeModelId = model.id
            UserDefaults.standard.set(model.id, forKey: Self.activeKey)
            recordLocalConfigChange()
        case .failed(let err):
            showFeedback("切换失败: \(err)")
        }
    }

    func reportCongestion(for model: ModelStatusItem, type: String = "slow") async {
        guard reportingModelId == nil else { return }
        reportingModelId = model.id
        defer { reportingModelId = nil }

        guard let url = URL(string: Self.reportEndpoint) else { return }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.timeoutInterval = 8
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let payload: [String: String] = [
            "modelId": model.id,
            "deviceId": deviceId,
            "type": type
        ]
        request.httpBody = try? JSONSerialization.data(withJSONObject: payload)

        let actionLabel = type == "degraded" ? "变傻" : "很卡"
        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard let http = response as? HTTPURLResponse else {
                showFeedback("上报失败，请检查网络连接")
                return
            }
            let decoded = try? JSONDecoder().decode(ReportApiResponse.self, from: data)
            if http.statusCode == 200 {
                showFeedback("已上报「\(model.shortName)」\(actionLabel)，感谢反馈")
            } else if http.statusCode == 429 {
                let sec = decoded?.retryAfterSec ?? 600
                let mins = max(1, Int(ceil(Double(sec) / 60.0)))
                showFeedback("「\(model.shortName)」\(actionLabel)上报冷却中，请 \(mins) 分钟后再试")
            } else {
                showFeedback(decoded?.error ?? "上报失败（HTTP \(http.statusCode)）")
            }
        } catch {
            showFeedback("上报失败，请稍后重试")
        }
    }

    func requestProFeaturePrompt(_ reason: String) {
        proPromptMessage = reason
    }

    func dismissProPrompt() {
        proPromptMessage = nil
    }

    func openUpgradePage() {
        if let url = URL(string: DefaultModelURLs.upgradeURL) {
            NSWorkspace.shared.open(url)
        }
    }

    func openWebDashboard() {
        guard var components = URLComponents(string: DefaultModelURLs.upgradeURL) else { return }
        components.queryItems = [
            URLQueryItem(name: "subs", value: subscribedIds.sorted().joined(separator: ",")),
            URLQueryItem(name: "scene", value: scenario.rawValue),
            URLQueryItem(name: "active", value: activeModelId ?? "")
        ]
        if let url = components.url {
            NSWorkspace.shared.open(url)
        }
    }

    func handleIncomingURL(_ url: URL) {
        guard url.scheme?.lowercased() == "modelpulse",
              url.host?.lowercased() == "sync",
              let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
              let items = components.queryItems else {
            return
        }

        let map = Dictionary(items.compactMap { item -> (String, String)? in
            guard let val = item.value else { return nil }
            return (item.name, val)
        }, uniquingKeysWith: { _, latest in latest })

        var changed = false
        if let rawSubs = map["subs"] {
            let validIds = Set(DefaultModelURLs.byModelId.keys)
            let parsed = Set(rawSubs.split(separator: ",").map { String($0).trimmingCharacters(in: .whitespacesAndNewlines) }.filter { validIds.contains($0) })
            if !parsed.isEmpty {
                subscribedIds = isPro ? parsed : Self.trimSubscriptions(parsed, activeId: activeModelId)
                UserDefaults.standard.set(Array(subscribedIds), forKey: Self.subsKey)
                changed = true
            }
        }
        if let rawScene = map["scene"], let nextScene = Scenario(rawValue: rawScene) {
            scenario = nextScene
            changed = true
        }
        if let rawActive = map["active"] {
            let trimmed = rawActive.trimmingCharacters(in: .whitespacesAndNewlines)
            if trimmed.isEmpty {
                activeModelId = nil
                UserDefaults.standard.removeObject(forKey: Self.activeKey)
            } else if DefaultModelURLs.byModelId[trimmed] != nil {
                activeModelId = trimmed
                UserDefaults.standard.set(trimmed, forKey: Self.activeKey)
            }
            changed = true
        }

        if changed {
            recordLocalConfigChange()
            showFeedback("已从网页端同步配置")
            Task { await refresh() }
        }
    }

    private func recordLocalConfigChange() {
        let nowMs = Date().timeIntervalSince1970 * 1000.0
        localConfigUpdatedAt = nowMs
        UserDefaults.standard.set(nowMs, forKey: Self.configUpdatedAtKey)
        if isPro {
            Task { await pushCloudSync() }
        }
    }

    private func pullCloudSync() async {
        guard isPro, let key = licenseKey, !key.isEmpty,
              let url = URL(string: Self.syncEndpoint) else { return }

        var request = URLRequest(url: url)
        request.timeoutInterval = 8
        request.setValue(key, forHTTPHeaderField: "x-license-key")

        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard let http = response as? HTTPURLResponse, http.statusCode == 200 else { return }
            let decoded = try JSONDecoder().decode(SyncApiResponse.self, from: data)
            if let remote = decoded.data, remote.updatedAt > localConfigUpdatedAt {
                let validIds = Set(DefaultModelURLs.byModelId.keys)
                let remoteSubs = Set(remote.subscriptions.filter { validIds.contains($0) })
                if !remoteSubs.isEmpty {
                    subscribedIds = remoteSubs
                    UserDefaults.standard.set(Array(subscribedIds), forKey: Self.subsKey)
                }
                if let remoteScene = Scenario(rawValue: remote.scene) {
                    scenario = remoteScene
                }
                if let remoteActive = remote.activeModelId, validIds.contains(remoteActive) {
                    activeModelId = remoteActive
                    UserDefaults.standard.set(remoteActive, forKey: Self.activeKey)
                } else {
                    activeModelId = nil
                    UserDefaults.standard.removeObject(forKey: Self.activeKey)
                }
                localConfigUpdatedAt = remote.updatedAt
                UserDefaults.standard.set(remote.updatedAt, forKey: Self.configUpdatedAtKey)
            } else if decoded.data == nil || localConfigUpdatedAt > (decoded.data?.updatedAt ?? 0) {
                await pushCloudSync()
            }
        } catch {
            // Silent ignore on sync network error
        }
    }

    private func pushCloudSync() async {
        guard isPro, let key = licenseKey, !key.isEmpty,
              let url = URL(string: Self.syncEndpoint) else { return }

        let ts = localConfigUpdatedAt > 0 ? localConfigUpdatedAt : (Date().timeIntervalSince1970 * 1000.0)
        var request = URLRequest(url: url)
        request.httpMethod = "PUT"
        request.timeoutInterval = 8
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(key, forHTTPHeaderField: "x-license-key")

        let payload = SyncPayload(
            subscriptions: subscribedIds.sorted(),
            scene: scenario.rawValue,
            activeModelId: activeModelId,
            updatedAt: ts
        )
        request.httpBody = try? JSONEncoder().encode(payload)
        _ = try? await URLSession.shared.data(for: request)
    }

    private func showFeedback(_ message: String) {
        actionFeedback = message
        feedbackTask?.cancel()
        feedbackTask = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 4_000_000_000)
            guard !Task.isCancelled else { return }
            self?.actionFeedback = nil
        }
    }

    private func checkNotifications(previous: [String: TrafficLight], current: [ModelStatusItem]) {
        guard isPro else {
            lastNotifiedKey = nil
            return
        }
        checkActiveDegradation()

        guard recoveryNotifyEnabled, !previous.isEmpty else { return }
        for model in current where subscribedIds.contains(model.id) {
            guard let prev = previous[model.id],
                  (prev == .yellow || prev == .red),
                  model.light == .green,
                  model.congestionScore <= 35 else {
                continue
            }
            Notifier.send(
                title: "ModelPulse 恢复畅通：\(model.shortName)",
                body: "\(model.shortName) 已恢复畅通（负载 \(model.congestionScore)%），可切回使用"
            )
        }
    }

    private func checkActiveDegradation() {
        guard isPro else {
            lastNotifiedKey = nil
            return
        }
        guard let activeId = activeModelId,
              let active = subscribedModels.first(where: { $0.id == activeId }),
              active.light != .green,
              let rec = recommendedModel,
              rec.id != active.id else {
            lastNotifiedKey = nil
            return
        }
        let key = "\(active.id):\(active.light.rawValue)->\(rec.id)"
        guard lastNotifiedKey != key else { return }
        lastNotifiedKey = key
        Notifier.send(
            title: "ModelPulse 切换提醒：\(active.shortName) \(active.light.label)",
            body: "建议一键切换至 \(rec.shortName)（\(rec.light.label) · 负载 \(rec.congestionScore)%）"
        )
    }

    private static func trimSubscriptions(_ subs: Set<String>, activeId: String?) -> Set<String> {
        var result: [String] = []
        if let activeId, subs.contains(activeId) {
            result.append(activeId)
        }
        for id in subs.sorted() where !result.contains(id) {
            if result.count >= DefaultModelURLs.freeMaxSubscriptions { break }
            result.append(id)
        }
        return Set(result)
    }
}
