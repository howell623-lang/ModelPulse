# ModelPulse

**AI 订阅版“高德路况”——极简、免登录的实时拥堵监测与切换助手。**

[English](README.md) | [简体中文](README_CN.md)

---

## 为什么做 ModelPulse？

同时订阅了多个大模型（Claude、GPT、Gemini、DeepSeek、Kimi 等）时，官方状态页常常一片绿灯，但实际高峰期已经开始“软拥堵”。

ModelPulse 坚持三条红线：
- **零账号、零 API Key**：绝不要求输入任何 Cookie、Token 或登录凭证。
- **不做 API 转发、不发心跳探测**：不消耗用户额度，不触发风控。
- **只在你的订阅池内做决策**：勾选你已订阅的模型（仅存本地 `localStorage`），切换「日常问答 / 深度写作 / 写代码」场景，一屏看清谁是绿灯（0-35）、橙灯（36-70）或红灯（71-100）。
- **主动切换提醒 + 众包校准**：标记“我正在用”的模型，状态恶化时自动推荐池内绿灯备选；点击“很卡”即可参与众包校准，弥补官方状态页盲区。

---

## 已内置模型（10 家）

| 区域 | 模型 |
| :--- | :--- |
| **海外 (Global)** | `Gemini`、`GPT`、`Claude`、`Grok` |
| **国内 (CN)** | `DeepSeek`、`MiniMax`、`Qwen（通义千问）`、`Kimi`、`豆包（Doubao）`、`智谱（GLM）` |

---

## 3 步本地启动

```bash
git clone https://github.com/howell623-lang/ModelPulse.git
cd ModelPulse
pnpm install && pnpm dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000) 即可使用。

如需配置底部原生赞助位，可复制 `.env.example` 为 `.env.local` 并按需修改。

---

## 一键部署到 Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fhowell623-lang%2FModelPulse)

项目基于 Next.js App Router 构建，无外部数据库依赖，可直接零配置部署到 Vercel。

---

## macOS 顶部菜单栏客户端（Phase 2）

> *【菜单栏弹窗截图占位】*

前往 [GitHub Releases](https://github.com/howell623-lang/ModelPulse/releases/latest) 下载 `ModelPulse-macOS.zip`，解压后将 `ModelPulse.app` 拖入 `/Applications`（应用程序）即可使用。

- **菜单栏常驻**：顶部栏实时显示红/橙/绿状态点与拥堵数字，每 60 秒自动更新。
- **开机自启**：设置内接入 macOS 13+ 原生 `SMAppService` 开机自启开关。
- **一键切换 Agent**：内置本地 JSON 修改 / CLI 命令 / 网页打开快捷模板。
- **首次打开说明（未公证签名）**：如系统提示无法验证开发者，请右键点击 `ModelPulse.app` 选择“打开”，或在终端执行：
  ```bash
  xattr -cr /Applications/ModelPulse.app
  ```

---

## 如何提交 PR 新增模型

所有模型均通过 [`src/config/models.config.ts`](src/config/models.config.ts) 统一管理，零代码侵入扩展：

1. 在 `MODELS_CONFIG` 数组中添加一条 `ModelConfig` 配置（填写 `region`、`scenarioAffinity`、`tidalProfile`、`telemetry.openRouterSlugs` 与 `officialStatus`）。
2. 运行数据源实测脚本确认新数据源可用性：
   ```bash
   pnpm verify:sources
   ```
3. 运行 `pnpm exec tsc --noEmit` 与 `pnpm build` 通过后即可提交 PR。

---

## 演进路线图

- **Phase 1（开源免费版 Web MVP — 已完成）**：数据源验证（`M0`）、后端聚合与三档评分引擎（`M1`）、极简前端看板与提醒（`M2`）、开源发布准备（`M3`）。
- **Phase 2（桌面菜单栏客户端 — M4 规划中）**：
  - **免费版**：顶部菜单栏状态色点 + 弹出卡片实时拥堵分 + 底部原生赞助位。
  - **Pro 版**：顶部栏常驻拥堵数字、主动切换弹窗提醒，以及核心能力——**一键切换 Agent 模型**（通过本地配置改写 / CLI 脚本 / Webhook 钩子自动切换，无钩子时一键直达网页或客户端）。

---

## 开源协议

[MIT](LICENSE)
