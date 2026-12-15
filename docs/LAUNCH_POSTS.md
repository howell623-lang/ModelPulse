# ModelPulse Cold-Start Launch Posts

> 配图建议：
> - 海外平台（HN / Reddit / X）使用：`docs/screenshots/dashboard-en.png`
> - 中文平台（小红书 / V2EX / 即刻）使用：`docs/screenshots/dashboard-zh.png`
> - 在线体验链接：`https://model-pulse-plum.vercel.app`
> - GitHub 仓库：`https://github.com/howell623-lang/ModelPulse`

---

## 1. Hacker News (Show HN)

**Title:**
`Show HN: ModelPulse – Live AI load & intelligence monitor (no login, no API key)`

**Text:**
AI intelligence has quietly become a basic utility—just like water, electricity, and air.

Water, power, and air all have independent monitoring, public alerts, and clear standards. Yet when it comes to the AI subscriptions and APIs we pay for every day, there is almost no external oversight. Compute is physical, finite, and continuously depreciating: when global demand exceeds a provider's fixed capacity, latency spikes or quality quietly degrades—even while official status pages stay green.

I built **ModelPulse** (open-source Web dashboard + macOS menu bar app) to make both **speed (load %)** and **intelligence (degradation risk)** visible at a glance:

- **Zero login, zero API keys, zero prompt proxying**: Never touches your credentials or burns your quota.
- **Dual traffic lights**: Every model shows live load (`0-35%` green / `36-70%` amber / `71-100%` red) alongside intelligence status (`Normal IQ` / `IQ Risk` / `Suspected Drop`).
- **Transparent evidence (0 LLM cost)**: Click any intelligence badge to see why—combining public telemetry, official status pages, HN/Reddit community signals, and crowdsourced "Slow / Dumbed" reports.
- **Scoped to your pool**: Pick only the models you actually pay for and switch between General / Writing / Coding scenarios.

Live dashboard: https://model-pulse-plum.vercel.app
GitHub & 6-language Manifesto: https://github.com/howell623-lang/ModelPulse

A public standard for AI speed and intelligence doesn't exist yet—and because models evolve every few weeks, it has to be open and fast-evolving. Would love feedback on what signals or benchmarks we should add next.

---

## 2. Reddit (`r/ClaudeAI` / `r/ChatGPT` / `r/LocalLLaMA` / `r/SideProject`)

**Title:**
`We have AQI for air and outage alerts for power—why is there no independent monitor for AI throttling & "nerfing"? I built an open-source one.`

**Body:**
Anyone else tired of official AI status pages showing "All Systems Operational" while models clearly get slower or noticeably dumber during peak hours?

Compute is physical and finite. When demand spikes beyond a provider's existing hardware capacity, something has to give—throttling, routing, or quiet quality drops.

So I built **ModelPulse** — a login-free, zero-API-key dashboard (Web + macOS menu bar app) that treats **Speed (Load %)** and **Intelligence (Degradation Risk)** as equal first-class signals:

- **No login / No API keys / No quota burned**
- **10 models tracked** (Claude, GPT, Gemini, Grok, DeepSeek, Qwen, Kimi, GLM, Doubao, MiniMax)
- **Click any intelligence badge** to see the actual evidence (official status incidents, live load spikes, HN/Reddit mentions, and 30m crowdsourced "Slow / Dumbed" reports)
- **Scenario switching** (General / Writing / Coding) scoped only to the subscriptions you pay for

Live demo: https://model-pulse-plum.vercel.app
Open-source repo + macOS app: https://github.com/howell623-lang/ModelPulse

Curious what other zero-cost signals you'd trust most for spotting silent degradation?

---

## 3. X / Twitter（单条爆款贴 + 评论区补链）

**主推文（配 `dashboard-en.png`）：**
```text
Water, electricity, and air all have public monitors and alerts.

AI intelligence has become a basic utility too—yet when your $20–$200/mo subscription slows down or silently gets "dumbed down", status pages stay green.

I built ModelPulse: a login-free, zero-API-key monitor showing both Speed (Load %) and Intelligence (Normal / Risk / Suspected) side by side, with real evidence on every alert.

Open-source Web + macOS Menu Bar app 👇
```

**评论区第一条：**
```text
Live dashboard: https://model-pulse-plum.vercel.app
GitHub & 6-language Manifesto: https://github.com/howell623-lang/ModelPulse

No login, no API keys, no prompt proxying. If intelligence is a utility now, it deserves public monitoring.
```

---

## 4. V2EX（发到「分享创造」节点）

**标题：**
`水电空气都有监测预警，唯独每天离不开的 AI 智力没有——我开源了一个免登录的 AI 实时路况与降智看板`

**正文：**
现在大家写代码、写文章几乎已经离不开大模型了，AI 算力带来的“智力”其实已经像水、电、空气一样成了基础设施。

但有个很明显的空白：空气差了有 AQI，水电停了有预警，唯独我们花钱订阅的 Claude / GPT / Gemini / DeepSeek / Kimi，高峰期悄悄限速甚至“变傻”时，官方状态页往往还是一片绿灯。毕竟厂商的物理算力在当下是固定且折旧的，超出容量就只能限速或降智。

所以我开源做了 **ModelPulse**（Web 看板 + macOS 顶部菜单栏客户端），坚持三条红线：
1. **零账号、零 API Key、不做转发**：不碰任何 Cookie/Token，也不发假请求烧额度。
2. **负载（速度）与智力（是否降智）双三色灯**：每一行同时看「负载 %（绿/橙/红）」和「智力（绿正常 / 黄降智风险 / 红疑似降智）」。
3. **每次预警有据可查**：点击标签直接展开依据（官方状态页异常直链、近 30 分钟用户「很卡 / 变傻」众包、高负载联动、HN / Reddit 公开社区讨论，0 LLM 成本）。
4. **只在你付费的订阅池里做决策**：按「日常问答 / 深度写作 / 写代码」实时告诉你现在该切哪个模型。

在线体验：https://model-pulse-plum.vercel.app
GitHub（含 6 国语言宣言 & macOS 客户端下载）：https://github.com/howell623-lang/ModelPulse

AI 智力的公共标准今天还不存在，但值得一起推动。欢迎 V 友拍砖、提 PR 加模型，或者聊聊你平时怎么判断模型今天“变傻”了。

---

## 5. 小红书（图文笔记，首图用 `dashboard-zh.png`）

**标题（选一个）：**
- `水电空气都有预警，AI 降智凭什么没有？我做了个免费看板`
- `Claude/GPT 到底卡不卡、变傻没？一屏看清 10 大模型实时路况`

**正文：**
每天写代码、写方案都离不开 AI，其实 AI 算力早就跟水、电、空气一样是刚需基础设施了。
但空气差有预警、停水停电有通知，唯独每个月花几百块订阅的大模型，高峰期卡成 PPT 甚至突然“变傻”，官方状态页还一片绿灯🙃

因为厂商的机房算力在当下是固定的，人一多超出容量，就只能悄悄限速或者降智。

所以我做了一个**完全免登录、不用填 API Key** 的开源工具 **ModelPulse**，像高德路况一样看 AI：
🟢 **速度（负载 %）**：0-35% 绿灯畅通 / 36-70% 橙灯偏挤 / 71%+ 红灯拥堵
🧠 **智力（降智监控）**：绿灯智力正常 / 黄灯降智风险 / 红灯疑似降智，点一下标签还能直接看官方状态页和社区依据！
⚡ **只看你订阅的**：勾上你买的 Claude、GPT、Gemini、DeepSeek、Kimi、豆包、通义千问等，切「日常 / 写作 / 写代码」直接告诉你现在该用谁。
🍎 还顺手做了 **macOS 顶部菜单栏小工具**，卡了自动提醒切备选！

网页版直接开源免费用，GitHub 搜 `howell623-lang/ModelPulse` 就能找到（也写了 6 国语言的《AI 智力基础设施宣言》）。
大家平时觉得哪个模型最容易在高峰期突然变傻？评论区聊聊👇

`#AI工具 #独立开发 #Claude #ChatGPT #DeepSeek #效率神器 #开源项目 #程序员日常`
