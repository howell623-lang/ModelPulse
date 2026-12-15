import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { computeDecision } from '../src/lib/decision.ts';
import type { ModelStatusItem } from '../src/types/status.ts';

function makeMockModel(
  id: string,
  shortName: string,
  light: 'green' | 'yellow' | 'red',
  congestionScore: number,
  codingScore: number,
): ModelStatusItem {
  return {
    id,
    name: shortName,
    shortName,
    region: 'global',
    light,
    congestionScore,
    speedFeel: light === 'green' ? 'fast' : light === 'yellow' ? 'medium' : 'slow',
    advice: 'mock',
    scenarioScores: {
      general: 80,
      writing: 80,
      coding: codingScore,
    },
    signals: {
      hasLiveTelemetry: true,
      hasOfficialStatus: true,
      officialIndicator: 'none',
      uptime30m: 100,
      healthyEndpoints: 1,
      totalEndpoints: 1,
      ttftMs: null,
      tps: null,
      crowdReports15m: 0,
      sourceMode: 'live',
    },
  };
}

async function waitForServer(url: string, timeoutMs = 15_000): Promise<Response> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  console.log('=== ModelPulse M2 Frontend Verification ===\n');

  // 1. Decision computation strictly scoped to subscribedIds
  const mockModels: ModelStatusItem[] = [
    makeMockModel('grok', 'Grok', 'green', 5, 99), // unsubscribed
    makeMockModel('claude', 'Claude', 'yellow', 48, 92), // subscribed & degraded
    makeMockModel('gemini', 'Gemini', 'green', 12, 85), // subscribed & green
  ];

  const dec = computeDecision(mockModels, ['claude', 'gemini'], 'coding', 'claude');
  assert.equal(dec.recommended?.id, 'gemini', 'must pick best green model inside subscribed pool');
  assert.equal(dec.activeDegraded?.id, 'claude', 'must flag active degraded model');
  assert.ok(dec.headline.includes('Claude') && dec.headline.includes('Gemini'));
  console.log('PASS | Decision Engine | scoped to user pool & active degradation alert');

  // 2. Start production Next.js server and verify SSR HTML + API
  const port = 3199;
  const proc = spawn('pnpm', ['exec', 'next', 'start', '-p', String(port)], {
    stdio: 'ignore',
    detached: false,
  });

  try {
    const homeRes = await waitForServer(`http://127.0.0.1:${port}/`);
    const html = await homeRes.text();
    assert.equal(homeRes.status, 200);
    for (const marker of ['ModelPulse', '日常问答', '深度写作', '写代码', '我的订阅', '桌面版 / Pro']) {
      assert.ok(html.includes(marker), `Missing UI marker: ${marker}`);
    }
    console.log('PASS | Home Page SSR (/) | HTTP 200 with all core UI sections');

    const apiRes = await fetch(`http://127.0.0.1:${port}/api/status?scenario=coding&region=all`);
    assert.equal(apiRes.status, 200);
    const json = (await apiRes.json()) as { models: unknown[]; sponsor?: { enabled: boolean } };
    assert.equal(json.models.length, 10);
    assert.ok(json.sponsor !== undefined);
    console.log('PASS | Live /api/status via Next server | HTTP 200, 10 models, sponsor field present');
  } finally {
    proc.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('FAIL |', err);
  process.exit(1);
});
