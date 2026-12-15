import AppKit
import Foundation

enum SwitchResult {
    case executedCommand(String)
    case openedURL(String)
    case failed(String)
}

enum SwitchExecutor {
    static func execute(config: SwitchActionConfig) -> SwitchResult {
        let cmd = config.shellCommand.trimmingCharacters(in: .whitespacesAndNewlines)
        if !cmd.isEmpty {
            let process = Process()
            process.executableURL = URL(fileURLWithPath: "/bin/zsh")
            process.arguments = ["-lc", cmd]
            let errPipe = Pipe()
            process.standardError = errPipe

            do {
                try process.run()
                process.waitUntilExit()
                if process.terminationStatus == 0 {
                    return .executedCommand("已执行本地切换命令")
                }
                let errData = errPipe.fileHandleForReading.readDataToEndOfFile()
                let errStr = String(data: errData, encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines)
                return .failed(errStr?.isEmpty == false ? errStr! : "命令退出码 \(process.terminationStatus)")
            } catch {
                return .failed(error.localizedDescription)
            }
        }

        let urlStr = config.fallbackURL.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let url = URL(string: urlStr), NSWorkspace.shared.open(url) else {
            return .failed("无法打开链接: \(urlStr)")
        }
        return .openedURL("已打开网页")
    }
}
