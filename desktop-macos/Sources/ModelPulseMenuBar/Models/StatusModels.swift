import Foundation

enum Scenario: String, CaseIterable, Codable, Identifiable {
    case general
    case writing
    case coding

    var id: String { rawValue }

    var label: String {
        switch self {
        case .general: return "日常"
        case .writing: return "写作"
        case .coding: return "代码"
        }
    }
}

enum TrafficLight: String, Codable {
    case green
    case yellow
    case red

    var label: String {
        switch self {
        case .green: return "畅通"
        case .yellow: return "偏挤"
        case .red: return "拥堵"
        }
    }
}

enum SpeedFeel: String, Codable {
    case fast
    case medium
    case slow

    var label: String {
        switch self {
        case .fast: return "快"
        case .medium: return "中"
        case .slow: return "慢"
        }
    }
}

struct SponsorInfo: Codable, Equatable {
    let enabled: Bool
    let text: String?
    let url: String?
}

struct ModelStatusItem: Codable, Identifiable, Equatable {
    let id: String
    let name: String
    let shortName: String
    let region: String
    let light: TrafficLight
    let congestionScore: Int
    let speedFeel: SpeedFeel
    let advice: String
    let scenarioScores: [String: Int]
}

struct StatusApiResponse: Codable {
    let updatedAt: String
    let ttlSeconds: Int
    let scenario: String
    let sponsor: SponsorInfo?
    let models: [ModelStatusItem]
}

struct SwitchActionConfig: Codable, Equatable {
    var shellCommand: String
    var fallbackURL: String
}

enum DefaultModelURLs {
    static let byModelId: [String: String] = [
        "gemini": "https://gemini.google.com",
        "gpt": "https://chatgpt.com",
        "claude": "https://claude.ai",
        "grok": "https://grok.com",
        "deepseek": "https://chat.deepseek.com",
        "minimax": "https://hailuoai.com",
        "qwen": "https://tongyi.aliyun.com",
        "kimi": "https://kimi.moonshot.cn",
        "doubao": "https://www.doubao.com",
        "glm": "https://chatglm.cn"
    ]

    static let defaultSubscribed: Set<String> = [
        "gemini", "gpt", "claude", "deepseek", "qwen", "kimi"
    ]
}
