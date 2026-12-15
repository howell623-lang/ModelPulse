import assert from 'node:assert/strict';
import { estimateDegradationRisk } from '../src/lib/aggregator.ts';
import { getDegradedCount30m, recordCrowdReport } from '../src/lib/crowd-store.ts';
import { computeDecision } from '../src/lib/decision.ts';
import type { ModelStatusItem } from '../src/types/status.ts';

function makeMockModel(
  id: string,
  shortName: string,
  congestionScore: number,
  degradationRisk: 'none' | 'watch' | 'suspected' = 'none',
): ModelStatusItem {
  return {
    id,
    name: shortName,
    shortName,
    region: 'global',
    light: congestionScore <= 35 ? 'green' : congestionScore <= 70 ? 'yellow' : 'red',
    congestionScore,
    speedFeel: congestionScore <= 35 ? 'fast' : congestionScore <= 70 ? 'medium' : 'slow',
    advice: 'mock',
    degradationRisk,
    degradationReason: degradationRisk === 'none' ? undefined : 'mock reason',
    scenarioScores: { general: 80, writing: 80, coding: 80 },
    signals: {
      hasLiveTelemetry: true,
      hasOfficialStatus: true,
      officialIndicator: 'none',
      uptime30m: 99.9,
      healthyEndpoints: 1,
      totalEndpoints: 1,
      ttftMs: 500,
      tps: 60,
      crowdReports15m: 0,
      sourceMode: 'live',
    },
  };
}

async function main() {
  console.log('=== ModelPulse Degradation Risk Verification ===\n');

  const t0 = 1_800_000_000_000;

  // 1. Degraded report rate-limiting & independent cooldown from slow
  const r1 = recordCrowdReport('claude', 'client-a', 'degraded', t0);
  assert.equal(r1.accepted, true);
  assert.equal(r1.degradedCount30m, 1);

  const rDup = recordCrowdReport('claude', 'client-a', 'degraded', t0 + 60_000);
  assert.equal(rDup.accepted, false);
  assert.ok(rDup.retryAfterSec > 0);

  const rSlowSameClient = recordCrowdReport('claude', 'client-a', 'slow', t0 + 60_000);
  assert.equal(rSlowSameClient.accepted, true);

  const r2 = recordCrowdReport('claude', 'client-b', 'degraded', t0 + 120_000);
  const r3 = recordCrowdReport('claude', 'client-c', 'degraded', t0 + 180_000);
  assert.equal(r2.accepted, true);
  assert.equal(r3.accepted, true);
  assert.equal(getDegradedCount30m('claude', t0 + 180_000), 3);
  console.log('PASS | Crowd Degraded Report & Cooldown | 30m count=3, 10m anti-spam works independently from slow');

  // 2. Risk estimation rules (none / watch / suspected / high-load >= 70%)
  const noneRisk = estimateDegradationRisk(12, 0, 0);
  assert.equal(noneRisk.degradationRisk, 'none');

  const watchCrowd = estimateDegradationRisk(12, 1, 0);
  assert.equal(watchCrowd.degradationRisk, 'watch');
  assert.ok(watchCrowd.degradationReason?.includes('1 人反馈变傻'));

  const watchLoad = estimateDegradationRisk(75, 0, 0);
  assert.equal(watchLoad.degradationRisk, 'watch');
  assert.ok(watchLoad.degradationReason?.includes('75%'));

  const suspectedRisk = estimateDegradationRisk(15, 3, 0);
  assert.equal(suspectedRisk.degradationRisk, 'suspected');
  assert.ok(suspectedRisk.degradationReason?.includes('3 人反馈变傻'));
  console.log('PASS | Risk Estimation Rules | none / watch(crowd) / watch(load>=70%) / suspected verified');

  // 3. Decision demotion when Claude is suspected degraded in coding scenario
  const claudeSuspected = makeMockModel('claude', 'Claude', 10, 'suspected');
  const gptClean = makeMockModel('gpt', 'GPT', 12, 'none');
  const decision = computeDecision([claudeSuspected, gptClean], ['claude', 'gpt'], 'coding', null);
  assert.equal(decision.recommended?.id, 'gpt');
  assert.ok(decision.headline.includes('Claude') && decision.headline.includes('降智风险'));
  console.log(`PASS | Decision Demotion | coding recommended=${decision.recommended?.shortName}, headline mentions Claude risk`);

  // 4. Live production /api/status field check
  const res = await fetch('https://model-pulse-plum.vercel.app/api/status?scenario=coding&region=all');
  assert.equal(res.status, 200);
  const json = (await res.json()) as { models: Array<{ id: string; degradationRisk?: string }> };
  assert.ok(json.models.length > 0);
  assert.ok(['none', 'watch', 'suspected'].includes(json.models[0].degradationRisk ?? ''));
  console.log(`PASS | Live /api/status Degradation Field | models=${json.models.length}, top.risk=${json.models[0].degradationRisk}`);
}

main().catch((err) => {
  console.error('FAIL |', err);
  process.exit(1);
});
