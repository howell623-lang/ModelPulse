import Foundation

enum AppLocale {
    static var isChinese: Bool {
        let lang = Locale.preferredLanguages.first?.lowercased() ?? ""
        return lang.hasPrefix("zh")
    }

    static func t(_ zh: String, _ en: String) -> String {
        isChinese ? zh : en
    }
}

enum Scenario: String, CaseIterable, Codable, Identifiable {
    case general
    case writing
    case coding

    var id: String { rawValue }

    var label: String {
        switch self {
        case .general: return AppLocale.t("日常", "General")
        case .writing: return AppLocale.t("写作", "Writing")
        case .coding: return AppLocale.t("代码", "Coding")
        }
    }
}

enum TrafficLight: String, Codable {
    case green
    case yellow
    case red

    var label: String {
        switch self {
        case .green: return AppLocale.t("畅通", "Smooth")
        case .yellow: return AppLocale.t("偏挤", "Busy")
        case .red: return AppLocale.t("拥堵", "Congested")
        }
    }
}

enum SpeedFeel: String, Codable {
    case fast
    case medium
    case slow

    var label: String {
        switch self {
        case .fast: return AppLocale.t("快", "Fast")
        case .medium: return AppLocale.t("中", "Med")
        case .slow: return AppLocale.t("慢", "Slow")
        }
    }
}

enum DegradationRisk: String, Codable {
    case none
    case watch
    case suspected
}

struct DegradationEvidenceItem: Codable, Equatable {
    let source: String
    let label: String
    let title: String
    let url: String?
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
    let degradationRisk: DegradationRisk?
    let degradationReason: String?
    let degradationEvidence: [DegradationEvidenceItem]?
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

    static let freeDefaultSubscribed: Set<String> = [
        "gemini", "gpt", "claude"
    ]

    static let freeMaxSubscriptions = 3
    static let upgradeURL = "https://model-pulse-plum.vercel.app"
}

enum TidalProfile: String {
    case us_eu
    case cn
    case global_mixed

    static func forModel(id: String, region: String) -> TidalProfile {
        switch id {
        case "gemini": return .global_mixed
        case "gpt", "claude", "grok": return .us_eu
        case "deepseek", "minimax", "qwen", "kimi", "doubao", "glm": return .cn
        default: return region == "cn" ? .cn : .us_eu
        }
    }
}

struct TidalSlot: Identifiable {
    let id: Int
    let hourLabel: String
    let score: Int
    let level: TrafficLight
}

enum TidalCalculator {
    private static func smoothWave(hourUtc: Double, peakHourUtc: Double, widthHours: Double) -> Double {
        let absDiff = abs(hourUtc - peakHourUtc)
        let diff = min(absDiff, 24.0 - absDiff)
        return exp(-(diff * diff) / (2.0 * widthHours * widthHours))
    }

    static func baselineScore(profile: TidalProfile, date: Date) -> Int {
        var utcCal = Calendar(identifier: .gregorian)
        utcCal.timeZone = TimeZone(secondsFromGMT: 0)!
        let hour = Double(utcCal.component(.hour, from: date))
        let minute = Double(utcCal.component(.minute, from: date))
        let hourUtc = hour + minute / 60.0

        let usEuWave =
            0.75 * smoothWave(hourUtc: hourUtc, peakHourUtc: 16.5, widthHours: 4.0) +
            0.25 * smoothWave(hourUtc: hourUtc, peakHourUtc: 21.0, widthHours: 2.5)

        let cnWave =
            0.7 * smoothWave(hourUtc: hourUtc, peakHourUtc: 6.0, widthHours: 3.8) +
            0.55 * smoothWave(hourUtc: hourUtc, peakHourUtc: 13.0, widthHours: 2.2)

        let intensity: Double
        switch profile {
        case .us_eu:
            intensity = min(1.0, usEuWave)
        case .cn:
            intensity = min(1.0, cnWave)
        case .global_mixed:
            intensity = min(1.0, 0.55 * usEuWave + 0.45 * cnWave)
        }
        return Int((6.0 + intensity * 28.0).rounded())
    }

    static func forecastNext12Hours(for model: ModelStatusItem, from now: Date = Date()) -> [TidalSlot] {
        let profile = TidalProfile.forModel(id: model.id, region: model.region)
        let localFormatter = DateFormatter()
        localFormatter.dateFormat = "HH"

        return (0..<12).map { offset in
            let target = now.addingTimeInterval(Double(offset) * 3600.0)
            let score = baselineScore(profile: profile, date: target)
            let level: TrafficLight
            if score <= 16 {
                level = .green
            } else if score <= 25 {
                level = .yellow
            } else {
                level = .red
            }
            let hourText = offset == 0 ? "现在" : "\(localFormatter.string(from: target))h"
            return TidalSlot(id: offset, hourLabel: hourText, score: score, level: level)
        }
    }
}

struct ReportApiResponse: Codable {
    let ok: Bool
    let modelId: String?
    let count15m: Int?
    let error: String?
    let retryAfterSec: Int?
}

struct LicenseVerifyResponse: Codable {
    let valid: Bool
    let status: String
    let message: String?
}

struct GitHubReleaseResponse: Codable {
    let tagName: String
    let htmlUrl: String

    enum CodingKeys: String, CodingKey {
        case tagName = "tag_name"
        case htmlUrl = "html_url"
    }
}

struct UpdateInfo: Equatable {
    let version: String
    let downloadURL: String
}

struct SyncPayload: Codable {
    let subscriptions: [String]
    let scene: String
    let activeModelId: String?
    let updatedAt: Double
}

struct SyncApiResponse: Codable {
    let ok: Bool
    let storageMode: String?
    let data: SyncPayload?
}

enum AppVersion {
    static var current: String {
        (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "0.2.0"
    }

    static func isNewerVersion(_ remoteRaw: String, than localRaw: String) -> Bool {
        let parse: (String) -> [Int] = { ver in
            let cleaned = ver.trimmingCharacters(in: .whitespacesAndNewlines)
                .replacingOccurrences(of: "v", with: "", options: [.anchored, .caseInsensitive])
            return cleaned.split(separator: ".").map { Int($0) ?? 0 }
        }
        let r = parse(remoteRaw)
        let l = parse(localRaw)
        let count = max(r.count, l.count)
        for i in 0..<count {
            let rv = i < r.count ? r[i] : 0
            let lv = i < l.count ? l[i] : 0
            if rv != lv {
                return rv > lv
            }
        }
        return false
    }
}
