import Foundation
import ServiceManagement

@MainActor
final class StatusStore: ObservableObject {
    private static let apiEndpoint = "https://model-pulse-plum.vercel.app/api/status"
    private static let subsKey = "modelpulse_mac_subs_v1"
    private static let activeKey = "modelpulse_mac_active_v1"
    private static let proKey = "modelpulse_mac_is_pro_v1"
    private static let mappingsKey = "modelpulse_mac_switch_mappings_v1"

    @Published var scenario: Scenario = .general
    @Published var models: [ModelStatusItem] = []
    @Published var sponsor: SponsorInfo?
    @Published var updatedAt: Date?
    @Published var isOfflineFallback: Bool = false
    @Published var isLoading: Bool = false
    @Published var subscribedIds: Set<String>
    @Published var activeModelId: String?
    @Published var isPro: Bool
    @Published var launchAtLogin: Bool = false
    @Published var launchAtLoginNote: String?
    @Published var switchMappings: [String: SwitchActionConfig]
    @Published var actionFeedback: String?

    private var timer: Timer?
    private var lastNotifiedKey: String?

    init() {
        let defaults = UserDefaults.standard
        if let savedSubs = defaults.stringArray(forKey: Self.subsKey), !savedSubs.isEmpty {
            self.subscribedIds = Set(savedSubs)
        } else {
            self.subscribedIds = DefaultModelURLs.defaultSubscribed
        }

        self.activeModelId = defaults.string(forKey: Self.activeKey)
        self.isPro = defaults.bool(forKey: Self.proKey)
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

        startPolling()
    }

    var subscribedModels: [ModelStatusItem] {
        let filtered = models.filter { subscribedIds.contains($0.id) }
        let list = filtered.isEmpty ? models : filtered
        return list.sorted { a, b in
            let rank: (TrafficLight) -> Int = { $0 == .green ? 0 : ($0 == .yellow ? 1 : 2) }
            if rank(a.light) != rank(b.light) {
                return rank(a.light) < rank(b.light)
            }
            let sa = a.scenarioScores[scenario.rawValue] ?? 0
            let sb = b.scenarioScores[scenario.rawValue] ?? 0
            return sa > sb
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
            return "\(active.shortName) 当前\(active.light.label)(\(active.congestionScore))，\(scenario.label)建议切到 \(rec.shortName)(\(rec.congestionScore))"
        }
        return "\(scenario.label)首选 \(rec.shortName)（\(rec.light.label) · \(rec.congestionScore)分）"
    }

    func startPolling() {
        Task { await refresh() }
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 60, repeats: true) { [weak self] _ in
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
            self.models = decoded.models
            self.sponsor = decoded.sponsor
            self.updatedAt = Date()
            self.isOfflineFallback = false
            checkActiveDegradation()
        } catch {
            // Smooth fallback: keep previous models & mark offline
            self.isOfflineFallback = true
        }
    }

    func setScenario(_ newScenario: Scenario) {
        scenario = newScenario
        Task { await refresh() }
    }

    func toggleSubscription(_ id: String) {
        if subscribedIds.contains(id) {
            if subscribedIds.count <= 1 { return }
            subscribedIds.remove(id)
        } else {
            subscribedIds.insert(id)
        }
        UserDefaults.standard.set(Array(subscribedIds), forKey: Self.subsKey)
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
    }

    func setPro(_ enabled: Bool) {
        isPro = enabled
        UserDefaults.standard.set(enabled, forKey: Self.proKey)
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
            actionFeedback = "一键切换为 Pro 功能，请在右下角开启 Pro 模拟体验"
            return
        }
        let config = switchMappings[model.id] ?? SwitchActionConfig(
            shellCommand: "",
            fallbackURL: DefaultModelURLs.byModelId[model.id] ?? "https://model-pulse-plum.vercel.app"
        )
        let result = SwitchExecutor.execute(config: config)
        switch result {
        case .executedCommand(let msg):
            actionFeedback = "\(model.shortName): \(msg)"
            activeModelId = model.id
            UserDefaults.standard.set(model.id, forKey: Self.activeKey)
        case .openedURL(let msg):
            actionFeedback = "\(model.shortName): \(msg)"
            activeModelId = model.id
            UserDefaults.standard.set(model.id, forKey: Self.activeKey)
        case .failed(let err):
            actionFeedback = "切换失败: \(err)"
        }
    }

    private func checkActiveDegradation() {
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
            body: "建议一键切换至 \(rec.shortName)（\(rec.light.label) · \(rec.congestionScore)分）"
        )
    }
}
