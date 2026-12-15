# ModelPulse

**Real-time traffic monitor & switching assistant for your AI subscriptions.**

[English](README.md) | [简体中文](README_CN.md)

---

## Why ModelPulse?

When you subscribe to multiple AI tools (Claude, GPT, Gemini, DeepSeek, Kimi, etc.), official status pages often stay green even when peak-hour latency spikes.

ModelPulse is a **minimal, login-free traffic board**:
- **Zero account/API key required**: Never asks for your cookies, tokens, or credentials.
- **No API proxying or heartbeat spam**: Never sends fake prompts or burns your quota.
- **Decisions scoped to your pool**: Pick the models you actually pay for (`localStorage`), switch scenarios (`General` / `Writing` / `Coding` with weighted ranking), and immediately see who is green (`0-35%`), orange (`36-70%`), or red (`71-100%`).
- **Active switch alerts & zero-cost degradation monitoring**: Mark the model you are currently using to get notified when it degrades or recovers, tap `Slow` or `Degraded` to calibrate congestion & degradation risk (0 LLM API cost), and expand details on demand.

---

## Supported Models (10 Built-in)

| Region | Models |
| :--- | :--- |
| **Global** | `Gemini`, `GPT`, `Claude`, `Grok` |
| **CN** | `DeepSeek`, `MiniMax`, `Qwen (通义千问)`, `Kimi`, `Doubao (豆包)`, `GLM (智谱)` |

---

## Quick Start (3 Steps)

```bash
git clone https://github.com/howell623-lang/ModelPulse.git
cd ModelPulse
pnpm install && pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional: copy `.env.example` to `.env.local` if you want to configure the bottom sponsor bar.

---

## One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fhowell623-lang%2FModelPulse)

ModelPulse is a standard Next.js App Router app with zero database dependencies and deploys out-of-the-box to Vercel.

---

## macOS Menu Bar App (`v0.2.0`)

Download `ModelPulse-macOS.zip` from [GitHub Releases](https://github.com/howell623-lang/ModelPulse/releases/latest), unzip, and drag `ModelPulse.app` into `/Applications`.

- **Free Tier**: Live menu bar status dot, up to 3 subscribed models, 5-minute auto-refresh, crowdsourced `Slow` / `Degraded` reporting, and one-click Mac ↔ Web URL sync (`modelpulse://`).
- **Pro Tier (License Key)**: Always-on menu bar `dot + load %`, unlimited subscriptions, 1-minute refresh, two-way native notifications (degradation + recovery), collapsible 12-hour dual-timezone off-peak forecast, cloud config sync (`/api/sync` with 7-day offline grace), no sponsor bar, and **One-Click Agent Switching** (local JSON / CLI / web fallback).
- **Lightweight Update Check**: Checks GitHub `releases/latest` every 24h and shows a dismissible banner when a newer version is available.
- **Launch at Login**: Native macOS 13+ `SMAppService` toggle in Settings.
- **First-launch note (unnotarized app)**: Right-click `ModelPulse.app` → **Open**, or run:
  ```bash
  xattr -cr /Applications/ModelPulse.app
  ```

---

## How to Add a Model (PR Guide)

All models are registered in a single config file: [`src/config/models.config.ts`](src/config/models.config.ts).

1. Add a new `ModelConfig` object to `MODELS_CONFIG` (choose `region: 'global' | 'cn'`, set `scenarioAffinity`, `tidalProfile`, `telemetry.openRouterSlugs`, and `officialStatus`).
2. Run the source verification script to confirm connectivity:
   ```bash
   pnpm verify:sources
   ```
3. Run `pnpm exec tsc --noEmit` and `pnpm build`, then open a PR!

---

## Roadmap

- **Phase 1 (Web MVP — Completed)**: Data source verification (`M0`), multi-signal scoring & API (`M1`), minimal dashboard & alerts (`M2`), open-source release (`M3`).
- **Phase 2 (macOS Menu Bar & Commercialization — Completed `v0.2.0`)**:
  - `M4–M6`: SwiftUI `MenuBarExtra` client, `SMAppService` launch at login, one-click Agent switch templates, and GitHub Releases packaging.
  - `M7–M8`: Free/Pro permission boundaries, two-way notifications, 12-hour off-peak tidal forecast, Lemon Squeezy License verification (`/api/license/verify`), dual-layer Mac ↔ Web sync (`/api/sync` & `modelpulse://`), lightweight GitHub update check, and zero-cost degradation risk monitoring.

---

## License

[MIT](LICENSE)
