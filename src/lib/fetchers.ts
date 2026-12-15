import type { ModelConfig, OfficialIndicator } from '../types/status.ts';

const FETCH_TIMEOUT_MS = 5_000;

export interface OpenRouterTelemetry {
  matchedSlug: string;
  uptime30m: number | null;
  healthyEndpoints: number;
  totalEndpoints: number;
  ttftMs: number | null;
  tps: number | null;
}

export interface OfficialStatusResult {
  ok: boolean;
  indicator: OfficialIndicator;
}

async function fetchWithTimeout(url: string): Promise<{ ok: boolean; data: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'User-Agent': 'ModelPulse/0.1',
        Accept: 'application/json, application/xml, text/xml;q=0.9, text/html;q=0.8, */*;q=0.7',
      },
    });
    if (!res.ok) return { ok: false, data: null };
    const text = await res.text();
    try {
      return { ok: true, data: JSON.parse(text) };
    } catch {
      return { ok: true, data: text };
    }
  } catch {
    return { ok: false, data: null };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchOpenRouterCatalogIds(): Promise<Set<string> | null> {
  const res = await fetchWithTimeout('https://openrouter.ai/api/v1/models');
  if (!res.ok || typeof res.data !== 'object' || res.data === null) {
    return null;
  }
  const payload = res.data as { data?: Array<{ id?: string }> };
  const ids = new Set<string>();
  for (const item of payload.data ?? []) {
    if (typeof item.id === 'string') ids.add(item.id);
  }
  return ids;
}

function resolveSlug(model: ModelConfig, catalogIds: Set<string> | null): string | null {
  if (model.telemetry.openRouterSlugs.length === 0 && !model.telemetry.openRouterPrefixes?.length) {
    return null;
  }
  if (!catalogIds) {
    return model.telemetry.openRouterSlugs[0] ?? null;
  }
  for (const slug of model.telemetry.openRouterSlugs) {
    if (catalogIds.has(slug)) return slug;
  }
  for (const prefix of model.telemetry.openRouterPrefixes ?? []) {
    for (const id of catalogIds) {
      if (id.startsWith(prefix) && !id.endsWith(':batch')) return id;
    }
  }
  return null;
}

function extractMetric(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const candidate = obj.p50 ?? obj.median ?? obj.mean;
    if (typeof candidate === 'number' && Number.isFinite(candidate)) return candidate;
  }
  return null;
}

export async function fetchOpenRouterTelemetry(
  model: ModelConfig,
  catalogIds: Set<string> | null,
): Promise<OpenRouterTelemetry | null> {
  const slug = resolveSlug(model, catalogIds);
  if (!slug) return null;

  const res = await fetchWithTimeout(`https://openrouter.ai/api/v1/models/${slug}/endpoints`);
  if (!res.ok || typeof res.data !== 'object' || res.data === null) {
    return null;
  }

  const payload = res.data as { data?: { endpoints?: Array<Record<string, unknown>> } };
  const endpoints = payload.data?.endpoints ?? [];
  if (endpoints.length === 0) return null;

  let bestUptime: number | null = null;
  let healthyEndpoints = 0;
  let ttftMs: number | null = null;
  let tps: number | null = null;

  for (const ep of endpoints) {
    if (ep.status === 0) healthyEndpoints += 1;
    if (typeof ep.uptime_last_30m === 'number') {
      bestUptime = bestUptime === null ? ep.uptime_last_30m : Math.max(bestUptime, ep.uptime_last_30m);
    }
    if (ttftMs === null) {
      const lat = extractMetric(ep.latency_last_30m);
      if (lat !== null) ttftMs = lat < 100 ? Math.round(lat * 1000) : Math.round(lat);
    }
    if (tps === null) {
      const rawTps = extractMetric(ep.throughput_last_30m);
      if (rawTps !== null) tps = Math.round(rawTps * 10) / 10;
    }
  }

  return {
    matchedSlug: slug,
    uptime30m: bestUptime !== null ? Math.round(bestUptime * 10) / 10 : null,
    healthyEndpoints,
    totalEndpoints: endpoints.length,
    ttftMs,
    tps,
  };
}

export async function fetchOfficialStatus(model: ModelConfig): Promise<OfficialStatusResult> {
  const { officialStatus } = model;
  if (officialStatus.type === 'none' || !officialStatus.url) {
    return { ok: false, indicator: 'unknown' };
  }

  const res = await fetchWithTimeout(officialStatus.url);
  if (!res.ok) {
    return { ok: false, indicator: 'unknown' };
  }

  if (officialStatus.type === 'statuspage_v2') {
    const payload = res.data as { status?: { indicator?: string } };
    const ind = payload?.status?.indicator;
    if (ind === 'none' || ind === 'minor' || ind === 'major' || ind === 'critical') {
      return { ok: true, indicator: ind };
    }
    return { ok: false, indicator: 'unknown' };
  }

  if (officialStatus.type === 'gcp_incidents') {
    if (!Array.isArray(res.data)) return { ok: false, indicator: 'unknown' };
    const keywords = (officialStatus.componentKeywords ?? []).map((k) => k.toLowerCase());
    const activeCount = res.data.filter((inc: Record<string, unknown>) => {
      if (inc.end) return false;
      const text = `${String(inc.external_desc ?? '')} ${JSON.stringify(inc.services ?? '')}`.toLowerCase();
      return keywords.some((k) => text.includes(k));
    }).length;
    return { ok: true, indicator: activeCount > 0 ? 'minor' : 'none' };
  }

  if (officialStatus.type === 'rss') {
    const text = typeof res.data === 'string' ? res.data : '';
    const valid = text.includes('<rss') || text.includes('<feed');
    return { ok: valid, indicator: valid ? 'none' : 'unknown' };
  }

  if (officialStatus.type === 'html_check') {
    const text = typeof res.data === 'string' ? res.data : '';
    const reachable = text.length > 200;
    return { ok: reachable, indicator: reachable ? 'none' : 'unknown' };
  }

  return { ok: false, indicator: 'unknown' };
}
