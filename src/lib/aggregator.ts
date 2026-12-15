import { MODELS_CONFIG } from '../config/models.config.ts';
import type {
  DegradationEvidenceItem,
  DegradationRisk,
  ModelStatusItem,
  OfficialIndicator,
  Region,
  Scenario,
  SponsorInfo,
  StatusApiResponse,
} from '../types/status.ts';
import { getCommunityDegradationScan } from './community-scan.ts';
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
  communityEvidence: DegradationEvidenceItem[] = [],
  officialIndicator: OfficialIndicator = 'unknown',
  officialPageUrl?: string,
): {
  degradationRisk: DegradationRisk;
  degradationReason: string;
  degradationEvidence: DegradationEvidenceItem[];
} {
  const details: string[] = [];
  const evidence: DegradationEvidenceItem[] = [];

  if (degradedCount30m > 0) {
    details.push(`近 30 分钟 ${degradedCount30m} 人反馈变傻`);
    evidence.push({
      source: 'crowd',
      label: '众包体感',
      title: `近 30 分钟内收到 ${degradedCount30m} 次用户「变傻」上报`,
    });
  }

  if (officialIndicator === 'minor' || officialIndicator === 'major' || officialIndicator === 'critical') {
    const levelLabel =
      officialIndicator === 'critical'
        ? '严重故障'
        : officialIndicator === 'major'
          ? '重大异常'
          : '部分服务降级';
    details.push(`官方状态页提示${levelLabel}`);
    evidence.push({
      source: 'official',
      label: '官方状态',
      title: `官方状态页当前处于「${levelLabel}」状态，可能影响回复稳定性`,
      url: officialPageUrl,
    });
  }

  if (congestionScore >= 70) {
    details.push(`当前负载 ${congestionScore}%（高负载红灯期）`);
    evidence.push({
      source: 'load',
      label: '高负载联动',
      title: `实时负载达 ${congestionScore}%，算力紧绷期容易出现截断或偷懒`,
    });
  }

  if (communityHits > 0) {
    details.push(`公开新闻/社区提及 ${communityHits} 次`);
    for (const item of communityEvidence.slice(0, 3)) {
      evidence.push(item);
    }
    if (communityEvidence.length === 0) {
      evidence.push({
        source: 'community',
        label: '社区监测',
        title: `近 24–48 小时公开社区命中 ${communityHits} 次降智相关讨论`,
      });
    }
  }

  const detailSuffix = details.length > 0 ? `（${details.join(' · ')}）` : '';

  if (
    degradedCount30m >= 3 ||
    (degradedCount30m >= 2 && communityHits >= 2) ||
    officialIndicator === 'major' ||
    officialIndicator === 'critical'
  ) {
    return {
      degradationRisk: 'suspected',
      degradationReason: `疑似降智，建议优先切备选${detailSuffix}`,
      degradationEvidence: evidence,
    };
  }

  if (
    degradedCount30m >= 1 ||
    communityHits >= 2 ||
    congestionScore >= 70 ||
    officialIndicator === 'minor'
  ) {
    return {
      degradationRisk: 'watch',
      degradationReason: `存在降智风险，建议留意回复表现${detailSuffix}`,
      degradationEvidence: evidence,
    };
  }

  const normalEvidence: DegradationEvidenceItem[] = [
    {
      source: 'crowd',
      label: '众包体感',
      title: '近 30 分钟无用户「变傻」集中上报',
    },
    {
      source: 'news',
      label: '新闻与社区',
      title:
        communityHits === 1
          ? '近 48 小时公开社区仅有 1 条零星提及，未形成普遍反馈'
          : '近 48 小时 HN / Reddit 等公开社区无集中降智新闻或讨论',
    },
    {
      source: 'load',
      label: '算力负载',
      title: `当前负载 ${congestionScore}%，未进入高负载红灯期`,
    },
  ];
  if (communityHits === 1 && communityEvidence[0]) {
    normalEvidence.push(communityEvidence[0]);
  }

  return {
    degradationRisk: 'none',
    degradationReason: '智力正常 · 近 30 分钟无异常上报，公开新闻与社区无集中降智讨论',
    degradationEvidence: normalEvidence,
  };
}

export async function getAggregatedStatus(
  scenario: Scenario = 'general',
  regionFilter: Region | 'all' = 'all',
): Promise<StatusApiResponse> {
  const [snapshot, communityScan] = await Promise.all([
    getSnapshot(),
    getCommunityDegradationScan().catch(() => ({
      hitsByModel: {} as Record<string, number>,
      evidenceByModel: {} as Record<string, DegradationEvidenceItem[]>,
    })),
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
      const communityHitCount = communityScan.hitsByModel[model.id] ?? 0;
      const communityEvidence = communityScan.evidenceByModel[model.id] ?? [];
      const risk = estimateDegradationRisk(
        baseItem.congestionScore,
        degradedCount30m,
        communityHitCount,
        communityEvidence,
        raw.official.indicator,
        model.officialStatus.pageUrl,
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
