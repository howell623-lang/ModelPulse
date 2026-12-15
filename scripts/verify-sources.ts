import { MODELS_CONFIG } from '../src/config/models.config.ts';
import type { ModelConfig } from '../src/types/status.ts';

const TIMEOUT_MS = 10_000;

interface ProbeResult {
  id: string;
  name: string;
  region: string;
  openRouterModelMatch: string | null;
  openRouterEndpointStats: {
    ok: boolean;
    uptime30m: number | null;
    latencyMs: number | null;
    tps: number | null;
    status: string;
  };
  officialStatus: {
    ok: boolean;
    type: string;
    indicator: string;
    detail: string;
  };
  recommendedMode: 'live_telemetry+status' | 'live_telemetry_only' | 'status+tidal+crowd' | 'tidal+crowd_fallback';
}

async function fetchWithTimeout(url: string): Promise<{ ok: boolean; status: number; data: unknown; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ModelPulse-Verifier/0.1',
        Accept: 'application/json, application/xml, text/xml;q=0.9, text/html;q=0.8, */*;q=0.7',
      },
    });
    const text = await res.text();
    let data: unknown = text;
    try {
      data = JSON.parse(text);
    } catch {
      // keep raw text for XML/RSS or HTML pages
    }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function probeOpenRouterCatalog(): Promise<Map<string, Record<string, unknown>>> {
  const map = new Map<string, Record<string, unknown>>();
  const res = await fetchWithTimeout('https://openrouter.ai/api/v1/models');
  if (!res.ok || typeof res.data !== 'object' || res.data === null) {
    console.error(`[OpenRouter Catalog] FAIL (HTTP ${res.status}): ${res.error ?? 'unexpected payload'}`);
    return map;
  }
  const payload = res.data as { data?: Array<Record<string, unknown>> };
  for (const item of payload.data ?? []) {
    if (typeof item.id === 'string') {
      map.set(item.id, item);
    }
  }
  console.log(`[OpenRouter Catalog] PASS — loaded ${map.size} public models`);
  return map;
}

function extractNumericMetric(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const candidate = obj.p50 ?? obj.median ?? obj.mean;
    if (typeof candidate === 'number' && Number.isFinite(candidate)) return candidate;
  }
  return null;
}

async function probeOpenRouterEndpointStats(
  slug: string,
): Promise<{ ok: boolean; uptime30m: number | null; latencyMs: number | null; tps: number | null; status: string }> {
  const url = `https://openrouter.ai/api/v1/models/${slug}/endpoints`;
  const res = await fetchWithTimeout(url);
  if (!res.ok || typeof res.data !== 'object' || res.data === null) {
    return {
      ok: false,
      uptime30m: null,
      latencyMs: null,
      tps: null,
      status: `HTTP ${res.status}${res.error ? ` (${res.error})` : ''}`,
    };
  }
  const payload = res.data as {
    data?: {
      endpoints?: Array<Record<string, unknown>>;
    };
  };
  const endpoints = payload.data?.endpoints ?? [];
  if (endpoints.length === 0) {
    return { ok: false, uptime30m: null, latencyMs: null, tps: null, status: 'no endpoints returned' };
  }

  let bestUptime: number | null = null;
  let latencyMs: number | null = null;
  let tps: number | null = null;
  let healthyCount = 0;

  for (const ep of endpoints) {
    if (ep.status === 0) healthyCount += 1;
    if (typeof ep.uptime_last_30m === 'number') {
      bestUptime = bestUptime === null ? ep.uptime_last_30m : Math.max(bestUptime, ep.uptime_last_30m);
    }
    if (latencyMs === null) {
      const rawLat = extractNumericMetric(ep.latency_last_30m);
      if (rawLat !== null) latencyMs = rawLat < 100 ? Math.round(rawLat * 1000) : Math.round(rawLat);
    }
    if (tps === null) {
      const rawTps = extractNumericMetric(ep.throughput_last_30m);
      if (rawTps !== null) tps = Math.round(rawTps * 10) / 10;
    }
  }

  return {
    ok: true,
    uptime30m: bestUptime !== null ? Math.round(bestUptime * 10) / 10 : null,
    latencyMs,
    tps,
    status: `${healthyCount}/${endpoints.length} endpoints healthy`,
  };
}

async function probeOfficialStatus(model: ModelConfig): Promise<{
  ok: boolean;
  type: string;
  indicator: string;
  detail: string;
}> {
  const { officialStatus } = model;
  if (officialStatus.type === 'none' || !officialStatus.url) {
    return {
      ok: false,
      type: 'none',
      indicator: 'n/a',
      detail: 'No public JSON/RSS status endpoint',
    };
  }

  const res = await fetchWithTimeout(officialStatus.url);
  if (!res.ok) {
    return {
      ok: false,
      type: officialStatus.type,
      indicator: 'unknown',
      detail: `HTTP ${res.status}${res.error ? ` (${res.error})` : ''}`,
    };
  }

  if (officialStatus.type === 'statuspage_v2') {
    const payload = res.data as { status?: { indicator?: string; description?: string } };
    const indicator = payload?.status?.indicator;
    const description = payload?.status?.description;
    if (typeof indicator === 'string') {
      return {
        ok: true,
        type: 'statuspage_v2',
        indicator,
        detail: description ?? indicator,
      };
    }
    return {
      ok: false,
      type: 'statuspage_v2',
      indicator: 'unknown',
      detail: 'Unexpected statuspage_v2 JSON format',
    };
  }

  if (officialStatus.type === 'gcp_incidents') {
    if (!Array.isArray(res.data)) {
      return {
        ok: false,
        type: 'gcp_incidents',
        indicator: 'unknown',
        detail: 'Expected JSON array',
      };
    }
    const keywords = (officialStatus.componentKeywords ?? []).map((k) => k.toLowerCase());
    const active = res.data.filter((inc: Record<string, unknown>) => {
      if (inc.end) return false;
      const text = `${String(inc.external_desc ?? '')} ${JSON.stringify(inc.services ?? '')}`.toLowerCase();
      return keywords.some((k) => text.includes(k));
    });
    return {
      ok: true,
      type: 'gcp_incidents',
      indicator: active.length > 0 ? 'minor' : 'none',
      detail: active.length > 0 ? `${active.length} active incident(s)` : `0 active Gemini/Vertex incidents`,
    };
  }

  if (officialStatus.type === 'rss') {
    const text = typeof res.data === 'string' ? res.data : '';
    const looksLikeXml = text.includes('<rss') || text.includes('<feed');
    return {
      ok: looksLikeXml,
      type: 'rss',
      indicator: looksLikeXml ? 'none' : 'unknown',
      detail: looksLikeXml ? 'Valid XML/RSS feed' : 'Not a valid RSS/Atom feed',
    };
  }

  if (officialStatus.type === 'html_check') {
    const text = typeof res.data === 'string' ? res.data : '';
    const reachable = text.length > 200;
    return {
      ok: reachable,
      type: 'html_check',
      indicator: reachable ? 'none' : 'unknown',
      detail: reachable ? 'SSR HTML page reachable (no JSON API)' : 'Empty HTML response',
    };
  }

  return {
    ok: false,
    type: officialStatus.type,
    indicator: 'unknown',
    detail: 'Unsupported status type',
  };
}

function pickMatchedSlug(model: ModelConfig, catalog: Map<string, Record<string, unknown>>): string | null {
  for (const slug of model.telemetry.openRouterSlugs) {
    if (catalog.has(slug)) return slug;
  }
  for (const prefix of model.telemetry.openRouterPrefixes ?? []) {
    for (const key of catalog.keys()) {
      if (key.startsWith(prefix) && !key.endsWith(':batch')) return key;
    }
  }
  return null;
}

function determineMode(
  hasTelemetry: boolean,
  hasOfficial: boolean,
): ProbeResult['recommendedMode'] {
  if (hasTelemetry && hasOfficial) return 'live_telemetry+status';
  if (hasTelemetry) return 'live_telemetry_only';
  if (hasOfficial) return 'status+tidal+crowd';
  return 'tidal+crowd_fallback';
}

async function main() {
  console.log('=== ModelPulse M0 Data Source Verification ===\n');
  const catalog = await probeOpenRouterCatalog();
  console.log('');

  const results: ProbeResult[] = [];

  for (const model of MODELS_CONFIG) {
    const matchedSlug = pickMatchedSlug(model, catalog);
    const endpointStats = matchedSlug
      ? await probeOpenRouterEndpointStats(matchedSlug)
      : { ok: false, uptime30m: null, latencyMs: null, tps: null, status: 'no slug configured/matched' };

    const official = await probeOfficialStatus(model);
    const hasTelemetry = endpointStats.ok;
    const mode = determineMode(hasTelemetry, official.ok);

    results.push({
      id: model.id,
      name: model.name,
      region: model.region,
      openRouterModelMatch: matchedSlug,
      openRouterEndpointStats: endpointStats,
      officialStatus: official,
      recommendedMode: mode,
    });
  }

  console.log('--- Verification Summary Table ---');
  for (const r of results) {
    const orPass = r.openRouterEndpointStats.ok ? 'PASS' : 'FAIL';
    const stPass = r.officialStatus.ok ? 'PASS' : 'FAIL';
    const telemetryDetail = r.openRouterEndpointStats.ok
      ? `slug=${r.openRouterModelMatch}, uptime30m=${r.openRouterEndpointStats.uptime30m ?? 'n/a'}%, ${r.openRouterEndpointStats.status}`
      : r.openRouterEndpointStats.status;
    console.log(
      `[${r.region.toUpperCase()}] ${r.name} (${r.id}) | OpenRouter: ${orPass} (${telemetryDetail}) | Official: ${stPass} (${r.officialStatus.type}: ${r.officialStatus.detail}) | Strategy: ${r.recommendedMode}`,
    );
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
