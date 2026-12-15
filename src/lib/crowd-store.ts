import type { CrowdReportType } from '../types/status.ts';

const WINDOW_15M_MS = 15 * 60 * 1000;
const WINDOW_30M_MS = 30 * 60 * 1000;
const RATE_LIMIT_10M_MS = 10 * 60 * 1000;

interface CrowdState {
  slowReportsByModel: Map<string, number[]>;
  degradedReportsByModel: Map<string, number[]>;
  lastReportByClientModel: Map<string, number>;
}

const globalForCrowd = globalThis as unknown as { __modelPulseCrowd?: CrowdState };

function getStore(): CrowdState {
  if (!globalForCrowd.__modelPulseCrowd) {
    globalForCrowd.__modelPulseCrowd = {
      slowReportsByModel: new Map(),
      degradedReportsByModel: new Map(),
      lastReportByClientModel: new Map(),
    };
  }
  // Backward-compatible guard if hot-reloaded from older shape
  if (!globalForCrowd.__modelPulseCrowd.slowReportsByModel) {
    globalForCrowd.__modelPulseCrowd.slowReportsByModel = new Map();
  }
  if (!globalForCrowd.__modelPulseCrowd.degradedReportsByModel) {
    globalForCrowd.__modelPulseCrowd.degradedReportsByModel = new Map();
  }
  return globalForCrowd.__modelPulseCrowd;
}

function pruneTimestamps(timestamps: number[], windowMs: number, nowMs: number): number[] {
  const cutoff = nowMs - windowMs;
  return timestamps.filter((ts) => ts >= cutoff);
}

export function getCrowdCount15m(modelId: string, nowMs: number = Date.now()): number {
  const store = getStore();
  const list = store.slowReportsByModel.get(modelId);
  if (!list || list.length === 0) return 0;
  const pruned = pruneTimestamps(list, WINDOW_15M_MS, nowMs);
  store.slowReportsByModel.set(modelId, pruned);
  return pruned.length;
}

export function getDegradedCount30m(modelId: string, nowMs: number = Date.now()): number {
  const store = getStore();
  const list = store.degradedReportsByModel.get(modelId);
  if (!list || list.length === 0) return 0;
  const pruned = pruneTimestamps(list, WINDOW_30M_MS, nowMs);
  store.degradedReportsByModel.set(modelId, pruned);
  return pruned.length;
}

export interface CrowdReportResult {
  accepted: boolean;
  retryAfterSec: number;
  count15m: number;
  degradedCount30m: number;
}

export function recordCrowdReport(
  modelId: string,
  clientKey: string,
  typeOrNowMs: CrowdReportType | number = 'slow',
  maybeNowMs: number = Date.now(),
): CrowdReportResult {
  const type: CrowdReportType = typeof typeOrNowMs === 'number' ? 'slow' : typeOrNowMs;
  const nowMs: number = typeof typeOrNowMs === 'number' ? typeOrNowMs : maybeNowMs;
  const store = getStore();
  const rateKey = `${clientKey}::${modelId}::${type}`;
  const lastTs = store.lastReportByClientModel.get(rateKey);

  if (lastTs !== undefined && nowMs - lastTs < RATE_LIMIT_10M_MS) {
    const retryAfterSec = Math.ceil((RATE_LIMIT_10M_MS - (nowMs - lastTs)) / 1000);
    return {
      accepted: false,
      retryAfterSec,
      count15m: getCrowdCount15m(modelId, nowMs),
      degradedCount30m: getDegradedCount30m(modelId, nowMs),
    };
  }

  store.lastReportByClientModel.set(rateKey, nowMs);
  if (type === 'degraded') {
    const existing = pruneTimestamps(
      store.degradedReportsByModel.get(modelId) ?? [],
      WINDOW_30M_MS,
      nowMs,
    );
    existing.push(nowMs);
    store.degradedReportsByModel.set(modelId, existing);
  } else {
    const existing = pruneTimestamps(
      store.slowReportsByModel.get(modelId) ?? [],
      WINDOW_15M_MS,
      nowMs,
    );
    existing.push(nowMs);
    store.slowReportsByModel.set(modelId, existing);
  }

  return {
    accepted: true,
    retryAfterSec: 0,
    count15m: getCrowdCount15m(modelId, nowMs),
    degradedCount30m: getDegradedCount30m(modelId, nowMs),
  };
}
