# ModelPulse

**AI 订阅版“高德路况”——极简、免登录的实时拥堵监测与切换助手。**

[English](README.md) | [简体中文](README_CN.md)

**产品宣言（6 国语言）：** [English](MANIFESTO.md) · [简体中文](docs/manifesto/MANIFESTO.zh-CN.md) · [日本語](docs/manifesto/MANIFESTO.ja.md) · [한국어](docs/manifesto/MANIFESTO.ko.md) · [Español](docs/manifesto/MANIFESTO.es.md) · [Français](docs/manifesto/MANIFESTO.fr.md)

**在线体验：** [https://model-pulse-plum.vercel.app](https://model-pulse-plum.vercel.app)

![ModelPulse 实时路况与智力看板](docs/screenshots/dashboard-zh.png)

---

## 为什么做 ModelPulse？

> **AI 算力带来的“智力”，已经像水、电、空气一样成为基础公共设施。**
> 水、电、空气都有公开的监测、预警和质量标准；唯独各大厂商的订阅与 API 智力处于缺乏外部监督的黑盒中——既有算力设施是固定且持续折旧的，一旦超出容量就会限速或降智，而官方状态页依然一片绿灯。
> ModelPulse 希望把**速度（负载）**与**智力（是否降智）**放到同一层级公开监测，并推动建立一套开放、快速迭代的公共标准。阅读完整版 [**《AI 智力基础设施宣言》**](docs/manifesto/MANIFESTO.zh-CN.md)。

ModelPulse 坚持三条红线：
- **零账号、零 API Key**：绝不要求输入任何 Cookie、Token 或登录凭证。
- **不做 API 转发、不发心跳探测**：不消耗用户额度，不触发风控。
- **只在你的订阅池内做决策**：勾选你已订阅的模型（仅存本地 `localStorage`），切换「日常问答 / 深度写作 / 写代码」场景（实时负载 + 场景擅长加权排序），一屏看清谁是绿灯（负载 0-35%）、橙灯（36-70%）或红灯（71-100%）。
- **负载 + 智力双三色灯与公开依据**：每个模型行并列展示负载与智力状态（绿 `智力正常` / 黄 `降智风险` / 红 `疑似降智`），点击标签即可展开判断依据（众包体感、官方状态页、高负载联动及 HN / Reddit 公开新闻与讨论，0 LLM API 消耗）。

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

## macOS 顶部菜单栏客户端（`v0.2.0`）

前往 [GitHub Releases](https://github.com/howell623-lang/ModelPulse/releases/latest) 下载 `ModelPulse-macOS.zip`，解压后将 `ModelPulse.app` 拖入 `/Applications`（应用程序）即可使用。

- **免费版（Free）**：顶部菜单栏实时状态圆点、最多订阅 3 个模型、5 分钟自动刷新、支持“很卡 / 变傻”众包上报，以及免登录 Mac ↔ Web 双向联动（`modelpulse://`）。
- **专业版（Pro · License 激活）**：顶部栏常驻「圆点 + 负载 %」、不限订阅模型数、1 分钟高频刷新、双向原生通知（拥堵切走 + 恢复畅通切回）、默认折叠的未来 12 小时双时区潮汐错峰参考、云端自动同步（`/api/sync` + 7 天离线宽限）、去赞助条，以及 **一键切换 Agent**（本地 JSON / CLI / 网页模板）。
- **轻量更新检测**：每 24 小时静默检测 GitHub `releases/latest`，发现新版本时在卡片顶部展示可关闭的下载提示条。
- **开机自启**：设置内接入 macOS 13+ 原生 `SMAppService` 开机自启开关。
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
- **Phase 2（macOS 桌面客户端与商业化闭环 — `v0.2.0` 已完成）**：
  - `M4–M6`：SwiftUI `MenuBarExtra` 菜单栏客户端、开机自启、一键切换 Agent 模板与 GitHub Releases 打包。
  - `M7–M8`：Free / Pro 权限边界、双向系统通知、12 小时错峰参考、Lemon Squeezy License 校验（`/api/license/verify`）、Mac ↔ Web 双层同步（`/api/sync` 与 `modelpulse://`）、轻量版本更新检测与零成本“疑似降智”监控。

---

## 开源协议

[MIT](LICENSE)
