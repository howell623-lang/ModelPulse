import { MODELS_CONFIG } from '../config/models.config.ts';
import type {
  DegradationRisk,
  ModelStatusItem,
  Region,
  Scenario,
  SponsorInfo,
  StatusApiResponse,
} from '../types/status.ts';
import { getCommunityDegradationHits } from './community-scan.ts';
import { getCrowdCount15m, getDegradedCount30m } from './crowd-store.ts';
import {
  fetchOfficialStatus,
  fetchOpenRouterCatalogIds,
  fetchOpenRouterTelemetry,
  type OfficialStatusResult,
  type OpenRouterTelemetry,
} from './fetchers.ts';
import { scoreModel } from './scoring.ts';
import { computeTidalCongestion } from './tidal.ts';

const CACHE_TTL_SECONDS = 60;

interface CachedSnapshot {
  fetchedAtMs: number;
  rawByModel: Map<string, { telemetry: OpenRouterTelemetry | null; official: OfficialStatusResult }>;
}

const globalForCache = globalThis as unknown as {
  __modelPulseCache?: CachedSnapshot;
  __modelPulseInFlight?: Promise<CachedSnapshot>;
};

function getSponsorConfig(): SponsorInfo {
  const enabled = process.env.MODELPULSE_SPONSOR_ENABLED === 'true';
  return {
    enabled,
    text: process.env.MODELPULSE_SPONSOR_TEXT || '赞助位虚位以待 · 支持 ModelPulse 开源项目',
    url: process.env.MODELPULSE_SPONSOR_URL || 'https://github.com',
  };
}

async function refreshSnapshot(): Promise<CachedSnapshot> {
  const catalogIds = await fetchOpenRouterCatalogIds().catch(() => null);
  const rawByModel = new Map<string, { telemetry: OpenRouterTelemetry | null; official: OfficialStatusResult }>();

  const settled = await Promise.allSettled(
    MODELS_CONFIG.map(async (model) => {
      const [telemetry, official] = await Promise.all([
        fetchOpenRouterTelemetry(model, catalogIds).catch(() => null),
        fetchOfficialStatus(model).catch((): OfficialStatusResult => ({ ok: false, indicator: 'unknown' })),
      ]);
      return { id: model.id, telemetry, official };
    }),
  );

  for (let i = 0; i < MODELS_CONFIG.length; i += 1) {
    const model = MODELS_CONFIG[i];
    const item = settled[i];
    if (item.status === 'fulfilled') {
      rawByModel.set(model.id, {
        telemetry: item.value.telemetry,
        official: item.value.official,
      });
    } else {
      rawByModel.set(model.id, {
        telemetry: null,
        official: { ok: false, indicator: 'unknown' },
      });
    }
  }

  return { fetchedAtMs: Date.now(), rawByModel };
}

async function getSnapshot(): Promise<CachedSnapshot> {
  const now = Date.now();
  const cached = globalForCache.__modelPulseCache;
  if (cached && now - cached.fetchedAtMs < CACHE_TTL_SECONDS * 1000) {
    return cached;
  }

  if (!globalForCache.__modelPulseInFlight) {
    globalForCache.__modelPulseInFlight = refreshSnapshot()
      .then((snap) => {
        globalForCache.__modelPulseCache = snap;
        return snap;
      })
      .finally(() => {
        globalForCache.__modelPulseInFlight = undefined;
      });
  }

  try {
    return await globalForCache.__modelPulseInFlight;
  } catch {
    if (cached) return cached;
    return { fetchedAtMs: now, rawByModel: new Map() };
  }
}

export function estimateDegradationRisk(
  congestionScore: number,
  degradedCount30m: number,
  communityHits: number,
): { degradationRisk: DegradationRisk; degradationReason?: string } {
  const details: string[] = [];
  if (degradedCount30m > 0) details.push(`近 30 分钟 ${degradedCount30m} 人反馈变傻`);
  if (congestionScore >= 70) details.push(`当前负载 ${congestionScore}%（高负载红灯期）`);
  if (communityHits > 0) details.push(`社区关键词命中 ${communityHits} 次`);
  const detailSuffix = details.length > 0 ? `（${details.join(' · ')}，基于负载与社区体感估算）` : '';

  if (degradedCount30m >= 3 || (degradedCount30m >= 2 && communityHits >= 2)) {
    return {
      degradationRisk: 'suspected',
      degradationReason: `疑似降智，建议优先切备选${detailSuffix}`,
    };
  }
  if (degradedCount30m >= 1 || communityHits >= 2) {
    return {
      degradationRisk: 'watch',
      degradationReason: `存在降智风险，注意输出质量${detailSuffix}`,
    };
  }
  if (congestionScore >= 70) {
    return {
      degradationRisk: 'watch',
      degradationReason: `算力紧绷存在降智风险${detailSuffix}`,
    };
  }
  return { degradationRisk: 'none' };
}

export async function getAggregatedStatus(
  scenario: Scenario = 'general',
  regionFilter: Region | 'all' = 'all',
): Promise<StatusApiResponse> {
  const [snapshot, communityHits] = await Promise.all([
    getSnapshot(),
    getCommunityDegradationHits().catch(() => ({} as Record<string, number>)),
  ]);
  const now = new Date();
  const nowMs = now.getTime();

  const models: ModelStatusItem[] = MODELS_CONFIG
    .filter((m) => regionFilter === 'all' || m.region === regionFilter)
    .map((model) => {
      const raw = snapshot.rawByModel.get(model.id) ?? {
        telemetry: null,
        official: { ok: false, indicator: 'unknown' as const },
      };
      const tidalScore = computeTidalCongestion(model.tidalProfile, now);
      const crowdCount15m = getCrowdCount15m(model.id, nowMs);
      const degradedCount30m = getDegradedCount30m(model.id, nowMs);
      const baseItem = scoreModel(model, raw.telemetry, raw.official, crowdCount15m, tidalScore);
      const communityHitCount = communityHits[model.id] ?? 0;
      const risk = estimateDegradationRisk(
        baseItem.congestionScore,
        degradedCount30m,
        communityHitCount,
      );
      return {
        ...baseItem,
        signals: {
          ...baseItem.signals,
          degradedReports30m: degradedCount30m,
          communityDegradeHits: communityHitCount,
        },
        ...risk,
      };
    })
    .sort((a, b) => b.scenarioScores[scenario] - a.scenarioScores[scenario]);

  return {
    updatedAt: new Date(snapshot.fetchedAtMs).toISOString(),
    ttlSeconds: CACHE_TTL_SECONDS,
    scenario,
    sponsor: getSponsorConfig(),
    models,
  };
}
