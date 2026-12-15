# ModelPulse

**Real-time traffic monitor & switching assistant for your AI subscriptions.**

[English](README.md) | [简体中文](README_CN.md)

---

## Why ModelPulse?

When you subscribe to multiple AI tools (Claude, GPT, Gemini, DeepSeek, Kimi, etc.), official status pages often stay green even when peak-hour latency spikes.

ModelPulse is a **minimal, login-free traffic board**:
- **Zero account/API key required**: Never asks for your cookies, tokens, or credentials.
- **No API proxying or heartbeat spam**: Never sends fake prompts or burns your quota.
- **Decisions scoped to your pool**: Pick the models you actually pay for (`localStorage`), switch scenarios (`General` / `Writing` / `Coding`), and immediately see who is green (`0-35`), orange (`36-70`), or red (`71-100`).
- **Active switch alerts & crowd calibration**: Mark the model you are currently using to get notified when it degrades, or tap `Slow` to help calibrate soft congestion.

---

## Supported Models (10 Built-in)

| Region | Models |
| :--- | :--- |
| **Global** | `Gemini`, `GPT`, `Claude`, `Grok` |
| **CN** | `DeepSeek`, `MiniMax`, `Qwen (通义千问)`, `Kimi`, `Doubao (豆包)`, `GLM (智谱)` |

---

## Quick Start (3 Steps)

```bash
git clone https://github.com/your-org/model-pulse.git
cd model-pulse
pnpm install && pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional: copy `.env.example` to `.env.local` if you want to configure the bottom sponsor bar.

---

## One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fyour-org%2Fmodel-pulse)

ModelPulse is a standard Next.js App Router app with zero database dependencies and deploys out-of-the-box to Vercel.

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
- **Phase 2 (Desktop Menu Bar — Planned `M4`)**:
  - **Free**: Menu bar status icon + popover congestion score (`0-35` / `36-70` / `71-100`).
  - **Pro**: Always-on menu bar score, proactive switch popups, and **One-Click Agent Model Switching** (via local config rewrite / CLI / webhook hook).

---

## License

[MIT](LICENSE)
