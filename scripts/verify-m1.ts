import assert from 'node:assert/strict';
import { MODELS_CONFIG } from '../src/config/models.config.ts';
import { getAggregatedStatus } from '../src/lib/aggregator.ts';
import { getCrowdCount15m, recordCrowdReport } from '../src/lib/crowd-store.ts';
import { classifyTrafficLight, scoreModel } from '../src/lib/scoring.ts';
import { computeTidalCongestion } from '../src/lib/tidal.ts';

interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

const results: CheckResult[] = [];

function check(name: string, fn: () => string) {
  try {
    const detail = fn();
    results.push({ name, pass: true, detail });
  } catch (err) {
    results.push({
      name,
      pass: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

async function main() {
  console.log('=== ModelPulse M1 Backend Verification ===\n');

  // 1. Tidal curve bounds
  check('Tidal Curve (us_eu / cn / global_mixed)', () => {
    const sample = new Date('2026-12-15T16:30:00Z');
    const us = computeTidalCongestion('us_eu', sample);
    const cn = computeTidalCongestion('cn', sample);
    const gl = computeTidalCongestion('global_mixed', sample);
    assert.ok(us >= 0 && us <= 40, `us_eu out of range: ${us}`);
    assert.ok(cn >= 0 && cn <= 40, `cn out of range: ${cn}`);
    assert.ok(gl >= 0 && gl <= 40, `global_mixed out of range: ${gl}`);
    return `16:30 UTC -> us_eu=${us}, cn=${cn}, global=${gl}`;
  });

  // 2. Traffic light thresholds & fallback scoring
  check('Scoring & Traffic Light Thresholds (0-35/36-70/71-100)', () => {
    assert.equal(classifyTrafficLight(0), 'green');
    assert.equal(classifyTrafficLight(35), 'green');
    assert.equal(classifyTrafficLight(36), 'yellow');
    assert.equal(classifyTrafficLight(70), 'yellow');
    assert.equal(classifyTrafficLight(71), 'red');
    assert.equal(classifyTrafficLight(100), 'red');

    const claude = MODELS_CONFIG.find((m) => m.id === 'claude')!;
    const greenCase = scoreModel(claude, null, { ok: false, indicator: 'unknown' }, 0, 12);
    assert.equal(greenCase.light, 'green');
    assert.equal(greenCase.signals.sourceMode, 'tidal_crowd');

    const redCase = scoreModel(claude, null, { ok: true, indicator: 'critical' }, 2, 20);
    assert.equal(redCase.light, 'red');
    assert.ok(redCase.congestionScore >= 71);
    return `fallback=${greenCase.congestionScore}(${greenCase.light}), critical=${redCase.congestionScore}(${redCase.light})`;
  });

  // 3. Crowd report anti-spam (10m rate limit + 15m sliding window)
  check('Crowd Report Anti-Spam (10m limit, 15m window)', () => {
    const t0 = 1_700_000_000_000;
    const first = recordCrowdReport('doubao', 'test-ip-1', t0);
    assert.equal(first.accepted, true);
    assert.equal(first.count15m, 1);

    const dup = recordCrowdReport('doubao', 'test-ip-1', t0 + 60_000);
    assert.equal(dup.accepted, false);
    assert.ok(dup.retryAfterSec > 0);

    const other = recordCrowdReport('doubao', 'test-ip-2', t0 + 60_000);
    assert.equal(other.accepted, true);
    assert.equal(other.count15m, 2);

    const after16m = getCrowdCount15m('doubao', t0 + 16 * 60_000);
    assert.equal(after16m, 1);
    return `1st=ok, dup=429(retry ${dup.retryAfterSec}s), 2nd_client=ok, after16m=${after16m}`;
  });

  // 4. Live aggregation & sponsor schema
  const liveGeneral = await getAggregatedStatus('general', 'all');
  const liveCoding = await getAggregatedStatus('coding', 'cn');

  check('Live /api/status Aggregation (10 models + sponsor)', () => {
    assert.equal(liveGeneral.models.length, 10, `expected 10 models, got ${liveGeneral.models.length}`);
    assert.ok(liveGeneral.sponsor !== undefined, 'missing sponsor field');
    assert.equal(typeof liveGeneral.sponsor?.enabled, 'boolean');
    for (const m of liveGeneral.models) {
      assert.ok(m.congestionScore >= 0 && m.congestionScore <= 100);
      assert.ok(['green', 'yellow', 'red'].includes(m.light));
      assert.ok(m.advice.length > 0);
    }
    assert.equal(liveCoding.models.length, 6, `expected 6 cn models, got ${liveCoding.models.length}`);
    assert.equal(liveCoding.scenario, 'coding');
    return `all=${liveGeneral.models.length}, cn=${liveCoding.models.length}, top_general=${liveGeneral.models[0].id}(${liveGeneral.models[0].congestionScore})`;
  });

  console.log('--- M1 Verification Summary ---');
  let allPass = true;
  for (const r of results) {
    if (!r.pass) allPass = false;
    console.log(`${r.pass ? 'PASS' : 'FAIL'} | ${r.name} | ${r.detail}`);
  }

  if (!allPass) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
