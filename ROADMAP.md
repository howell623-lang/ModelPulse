# ModelPulse Roadmap

> 当前焦点：**M6：开源发布与分发闭环**

## Phase 1: 开源免费版 Web MVP（M0–M3）

### M0: 数据源验证与配置定稿
- [x] ~~确定项目目录结构、`models.config.ts` 数据结构与 `/api/status` 精简 JSON Schema~~
- [x] ~~编写独立验证脚本 `scripts/verify-sources.ts`~~
- [x] ~~实测 10 家模型（海外 4 + 国内 6）公开状态页与 OpenRouter 遥测接口，输出 PASS/FAIL 报告~~

### M1: 后端聚合与估算引擎
- [x] ~~初始化 Next.js (App Router) + TypeScript + Tailwind CSS 工程~~
- [x] ~~实现多源定时抓取、内存缓存与单源失败平滑降级兜底~~
- [x] ~~实现双时区潮汐权重、众包防刷上报与 3 场景拥堵打分算法（0-35 绿 / 36-70 橙 / 71-100 红）~~
- [x] ~~暴露 `/api/status`（顶层预留可选 `sponsor` 字段）与 `/api/report` 接口并附带验收脚本~~

### M2: 极简前端看板与筛选提醒
- [x] ~~实现区域切换（全部 / 海外 / 国内）与“我的订阅”本地配置抽屉~~
- [x] ~~实现顶部一句话决策、3 场景切换开关与实时路况卡片列表~~
- [x] ~~实现“我正在用”状态追踪、浏览器轻量通知及众包“很卡”上报按钮~~
- [x] ~~消费 `/api/status` 的 `sponsor` 字段渲染底部极简原生赞助位与桌面版/Pro 预告~~

### M3: 开源发布准备与上线
- [x] ~~编写中英双语 `README.md` 与 `README_CN.md`（含 PR 新增模型指南）~~
- [x] ~~添加 MIT `LICENSE`、Vercel 一键部署配置、`vercel.json` 与 `.env.example`~~
- [x] ~~60 秒自动刷新优化（后端 60s TTL、前端 60s 轮询、可见状态提示与 `visibilitychange` 节能控制）~~
- [x] ~~Vercel 生产部署上线（`/` 与 `/api/status` 线上实测 HTTP 200）~~

---

## Phase 2: 桌面端商业化演进（M4 规划）

### M4: 桌面菜单栏与 Agent 联动切换
- [x] ~~设计 `desktop-macos/` 目录结构与本地切换映射 Schema（模型 -> 本地 Shell/CLI 命令或网页 URL）~~
- [x] ~~搭建 SwiftUI (`MenuBarExtra`) 菜单栏状态图标（颜色点 + 拥堵数字）与 60 秒自动拉取/离线兜底~~
- [x] ~~实现 320px 极简弹出卡片：一句话决策、3 场景切换、订阅池筛选、`我正在用` 与 macOS 原生通知提醒~~
- [x] ~~实现 Pro 核心“一键切换”动作（执行预设本地 CLI/脚本或打开网页）、底部 `sponsor` 联动与 Free/Pro 本地模拟开关~~
- [x] ~~完成 `swift build` 编译验证与 M4 验收脚本检查~~

### M5: 桌面端独立打包与日常可用化
- [x] ~~编写 `desktop-macos/scripts/package-app.sh`：Release 编译、生成 `AppIcon.icns`、`Info.plist`（`LSUIElement = true`）并打包 `ModelPulse.app`~~
- [x] ~~在 `SettingsView` 接入 `SMAppService.mainApp` 开机自动启动开关~~
- [x] ~~在 `SettingsView` 增加 Agent 一键切换快捷填入模板（修改本地 JSON / 调用本地 CLI / 仅打开网页）~~
- [x] ~~运行打包脚本并验收 `ModelPulse.app` 产物结构与可启动性~~

### M6: 开源发布与分发闭环（当前阶段）
- [x] ~~更新 `package-app.sh` 自动打包 `ModelPulse-macOS.zip` 并输出 SHA256~~
- [x] ~~更新 `README.md`、`README_CN.md` 与 `ProPreviewModal.tsx` 打通 GitHub Releases 下载引导~~
- [x] ~~推送源码至 GitHub 公开仓库并发布 v0.1.0 Release（附 ModelPulse-macOS.zip）~~
- [x] ~~重新部署 Vercel 生产环境并完成线上验证~~
