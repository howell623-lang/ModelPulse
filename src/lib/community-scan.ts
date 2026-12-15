const COMMUNITY_CACHE_TTL_MS = 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 3000;

interface CommunityScanCache {
  fetchedAtMs: number;
  hitsByModel: Record<string, number>;
}

const globalForCommunity = globalThis as unknown as {
  __modelPulseCommunityScan?: CommunityScanCache;
  __modelPulseCommunityInFlight?: Promise<Record<string, number>>;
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
  'lobotomized',
  'worse today',
  '降智',
  '变傻',
  '变蠢',
];

async function runCommunityScan(): Promise<Record<string, number>> {
  const hitsByModel: Record<string, number> = {};
  try {
    const url =
      'https://www.reddit.com/search.json?q=%22dumbed+down%22+OR+%22lazy%22+OR+%22degraded%22+OR+%E9%99%8D%E6%99%BA&sort=new&t=day&limit=25';
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ModelPulse/0.2 (community-status-aggregator)' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!res.ok) return hitsByModel;
    const json = (await res.json()) as {
      data?: { children?: Array<{ data?: { title?: string; selftext?: string } }> };
    };
    const posts = json.data?.children ?? [];
    for (const post of posts) {
      const text = `${post.data?.title ?? ''} ${post.data?.selftext ?? ''}`.toLowerCase();
      if (!text.trim()) continue;
      const hasDegradeKeyword = DEGRADATION_KEYWORDS.some((kw) => text.includes(kw));
      if (!hasDegradeKeyword) continue;

      for (const [modelId, aliases] of Object.entries(MODEL_ALIASES)) {
        if (aliases.some((alias) => text.includes(alias))) {
          hitsByModel[modelId] = (hitsByModel[modelId] ?? 0) + 1;
        }
      }
    }
  } catch {
    // Silent skip on timeout/network/rate-limit
  }
  return hitsByModel;
}

export async function getCommunityDegradationHits(): Promise<Record<string, number>> {
  const now = Date.now();
  const cached = globalForCommunity.__modelPulseCommunityScan;
  if (cached && now - cached.fetchedAtMs < COMMUNITY_CACHE_TTL_MS) {
    return cached.hitsByModel;
  }

  if (!globalForCommunity.__modelPulseCommunityInFlight) {
    globalForCommunity.__modelPulseCommunityInFlight = runCommunityScan()
      .then((hits) => {
        globalForCommunity.__modelPulseCommunityScan = {
          fetchedAtMs: Date.now(),
          hitsByModel: hits,
        };
        return hits;
      })
      .finally(() => {
        globalForCommunity.__modelPulseCommunityInFlight = undefined;
      });
  }

  try {
    return await globalForCommunity.__modelPulseCommunityInFlight;
  } catch {
    return cached?.hitsByModel ?? {};
  }
}
