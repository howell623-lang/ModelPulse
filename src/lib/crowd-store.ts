const WINDOW_15M_MS = 15 * 60 * 1000;
const RATE_LIMIT_10M_MS = 10 * 60 * 1000;

interface CrowdState {
  reportsByModel: Map<string, number[]>;
  lastReportByClientModel: Map<string, number>;
}

const globalForCrowd = globalThis as unknown as { __modelPulseCrowd?: CrowdState };

function getStore(): CrowdState {
  if (!globalForCrowd.__modelPulseCrowd) {
    globalForCrowd.__modelPulseCrowd = {
      reportsByModel: new Map(),
      lastReportByClientModel: new Map(),
    };
  }
  return globalForCrowd.__modelPulseCrowd;
}

function pruneOldTimestamps(timestamps: number[], nowMs: number): number[] {
  const cutoff = nowMs - WINDOW_15M_MS;
  return timestamps.filter((ts) => ts >= cutoff);
}

export function getCrowdCount15m(modelId: string, nowMs: number = Date.now()): number {
  const store = getStore();
  const list = store.reportsByModel.get(modelId);
  if (!list || list.length === 0) return 0;
  const pruned = pruneOldTimestamps(list, nowMs);
  store.reportsByModel.set(modelId, pruned);
  return pruned.length;
}

export interface CrowdReportResult {
  accepted: boolean;
  retryAfterSec: number;
  count15m: number;
}

export function recordCrowdReport(
  modelId: string,
  clientKey: string,
  nowMs: number = Date.now(),
): CrowdReportResult {
  const store = getStore();
  const rateKey = `${clientKey}::${modelId}`;
  const lastTs = store.lastReportByClientModel.get(rateKey);

  if (lastTs !== undefined && nowMs - lastTs < RATE_LIMIT_10M_MS) {
    const retryAfterSec = Math.ceil((RATE_LIMIT_10M_MS - (nowMs - lastTs)) / 1000);
    return {
      accepted: false,
      retryAfterSec,
      count15m: getCrowdCount15m(modelId, nowMs),
    };
  }

  store.lastReportByClientModel.set(rateKey, nowMs);
  const existing = pruneOldTimestamps(store.reportsByModel.get(modelId) ?? [], nowMs);
  existing.push(nowMs);
  store.reportsByModel.set(modelId, existing);

  return {
    accepted: true,
    retryAfterSec: 0,
    count15m: existing.length,
  };
}
