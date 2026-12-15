import type { DegradationEvidenceItem } from '../types/status.ts';

const COMMUNITY_CACHE_TTL_MS = 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 3000;
const MAX_EVIDENCE_PER_MODEL = 3;

export interface CommunityScanResult {
  hitsByModel: Record<string, number>;
  evidenceByModel: Record<string, DegradationEvidenceItem[]>;
}

interface CommunityScanCache {
  fetchedAtMs: number;
  result: CommunityScanResult;
}

const globalForCommunity = globalThis as unknown as {
  __modelPulseCommunityScan?: CommunityScanCache;
  __modelPulseCommunityInFlight?: Promise<CommunityScanResult>;
};

const MODEL_ALIASES: Record<string, string[]> = {
  claude: ['claude', 'sonnet', 'opus', 'anthropic'],
  gpt: ['chatgpt', 'gpt-4', 'gpt-5', 'gpt4', 'gpt5', 'openai'],
  gemini: ['gemini', 'google ai'],
  grok: ['grok', 'xai'],
  deepseek: ['deepseek'],
  qwen: ['qwen'],
  kimi: ['kimi', 'moonshot'],
  minimax: ['minimax'],
  doubao: ['doubao', '豆包'],
  glm: ['glm', 'chatglm', '智谱'],
};

const DEGRADATION_KEYWORDS = [
  'dumbed down',
  'lazy',
  'degraded',
  'degradation',
  'lobotomized',
  'worse today',
  'quality drop',
  'nerfed',
  '降智',
  '降质',
  '变傻',
  '变蠢',
];

function matchTextToModels(
  title: string,
  body: string,
  url: string | undefined,
  source: 'news' | 'community',
  label: string,
  hitsByModel: Record<string, number>,
  evidenceByModel: Record<string, DegradationEvidenceItem[]>,
): void {
  const combined = `${title} ${body}`.toLowerCase();
  if (!combined.trim()) return;
  const hasDegradeKeyword = DEGRADATION_KEYWORDS.some((kw) => combined.includes(kw));
  if (!hasDegradeKeyword) return;

  const cleanTitle = title.trim().slice(0, 110);
  for (const [modelId, aliases] of Object.entries(MODEL_ALIASES)) {
    if (!aliases.some((alias) => combined.includes(alias))) continue;
    hitsByModel[modelId] = (hitsByModel[modelId] ?? 0) + 1;
    const list = evidenceByModel[modelId] ?? [];
    if (
      cleanTitle &&
      list.length < MAX_EVIDENCE_PER_MODEL &&
      !list.some((item) => item.title === cleanTitle)
    ) {
      list.push({ source, label, title: cleanTitle, url });
      evidenceByModel[modelId] = list;
    }
  }
}

async function scanHackerNews(
  hitsByModel: Record<string, number>,
  evidenceByModel: Record<string, DegradationEvidenceItem[]>,
): Promise<void> {
  try {
    const sinceSec = Math.floor((Date.now() - 48 * 60 * 60 * 1000) / 1000);
    const url = `https://hn.algolia.com/api/v1/search_by_date?tags=(story,comment)&query=degraded%20OR%20%22dumbed%20down%22%20OR%20lazy%20OR%20nerfed&numericFilters=created_at_i>${sinceSec}&hitsPerPage=30`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ModelPulse/0.2 (community-status-aggregator)' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!res.ok) return;
    const json = (await res.json()) as {
      hits?: Array<{
        objectID?: string;
        title?: string | null;
        story_title?: string | null;
        comment_text?: string | null;
        url?: string | null;
        story_url?: string | null;
      }>;
    };
    for (const hit of json.hits ?? []) {
      const title = hit.title || hit.story_title || '';
      const body = hit.comment_text || '';
      const itemUrl =
        hit.url ||
        hit.story_url ||
        (hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : undefined);
      matchTextToModels(
        title || body.replace(/<[^>]+>/g, ' ').slice(0, 90),
        body,
        itemUrl,
        'news',
        'HN 社区',
        hitsByModel,
        evidenceByModel,
      );
    }
  } catch {
    // Silent skip on timeout/network error
  }
}

async function scanReddit(
  hitsByModel: Record<string, number>,
  evidenceByModel: Record<string, DegradationEvidenceItem[]>,
): Promise<void> {
  try {
    const url =
      'https://www.reddit.com/search.json?q=%22dumbed+down%22+OR+%22lazy%22+OR+%22degraded%22+OR+%E9%99%8D%E6%99%BA&sort=new&t=day&limit=25';
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ModelPulse/0.2 (community-status-aggregator)' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!res.ok) return;
    const json = (await res.json()) as {
      data?: {
        children?: Array<{
          data?: { title?: string; selftext?: string; permalink?: string };
        }>;
      };
    };
    for (const post of json.data?.children ?? []) {
      const title = post.data?.title ?? '';
      const body = post.data?.selftext ?? '';
      const permalink = post.data?.permalink
        ? `https://www.reddit.com${post.data.permalink}`
        : undefined;
      matchTextToModels(
        title,
        body,
        permalink,
        'community',
        'Reddit',
        hitsByModel,
        evidenceByModel,
      );
    }
  } catch {
    // Silent skip on timeout/network/rate-limit
  }
}

async function runCommunityScan(): Promise<CommunityScanResult> {
  const hitsByModel: Record<string, number> = {};
  const evidenceByModel: Record<string, DegradationEvidenceItem[]> = {};
  await Promise.all([
    scanHackerNews(hitsByModel, evidenceByModel),
    scanReddit(hitsByModel, evidenceByModel),
  ]);
  return { hitsByModel, evidenceByModel };
}

export async function getCommunityDegradationScan(): Promise<CommunityScanResult> {
  const now = Date.now();
  const cached = globalForCommunity.__modelPulseCommunityScan;
  if (cached && now - cached.fetchedAtMs < COMMUNITY_CACHE_TTL_MS) {
    return cached.result;
  }

  if (!globalForCommunity.__modelPulseCommunityInFlight) {
    globalForCommunity.__modelPulseCommunityInFlight = runCommunityScan()
      .then((result) => {
        globalForCommunity.__modelPulseCommunityScan = {
          fetchedAtMs: Date.now(),
          result,
        };
        return result;
      })
      .finally(() => {
        globalForCommunity.__modelPulseCommunityInFlight = undefined;
      });
  }

  try {
    return await globalForCommunity.__modelPulseCommunityInFlight;
  } catch {
    return cached?.result ?? { hitsByModel: {}, evidenceByModel: {} };
  }
}

export async function getCommunityDegradationHits(): Promise<Record<string, number>> {
  const scan = await getCommunityDegradationScan();
  return scan.hitsByModel;
}
