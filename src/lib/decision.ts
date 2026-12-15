import type { ModelStatusItem, Scenario, TrafficLight } from '../types/status.ts';

export const SCENARIO_LABELS: Record<Scenario, string> = {
  general: '日常问答',
  writing: '深度写作',
  coding: '写代码',
};

export const LIGHT_LABELS: Record<TrafficLight, string> = {
  green: '畅通',
  yellow: '偏挤',
  red: '拥堵',
};

export interface DecisionSummary {
  recommended: ModelStatusItem | null;
  alternative: ModelStatusItem | null;
  activeDegraded: ModelStatusItem | null;
  headline: string;
}

const SCENARIO_BONUSES: Record<Scenario, Record<string, number>> = {
  coding: {
    claude: 24,
    gpt: 20,
    deepseek: 18,
    gemini: 6,
  },
  writing: {
    claude: 22,
    kimi: 20,
    gemini: 18,
    gpt: 8,
  },
  general: {
    gemini: 20,
    deepseek: 18,
    qwen: 16,
    doubao: 15,
  },
};

export function effectiveLoadScore(model: ModelStatusItem, scenario: Scenario): number {
  const lightPenalty = model.light === 'green' ? 0 : model.light === 'yellow' ? 100 : 200;
  const riskPenalty =
    model.degradationRisk === 'suspected' ? 45 : model.degradationRisk === 'watch' ? 18 : 0;
  const bonus = SCENARIO_BONUSES[scenario][model.id] ?? 0;
  return model.congestionScore + lightPenalty + riskPenalty - bonus;
}

export function compareModelsByScenario(
  a: ModelStatusItem,
  b: ModelStatusItem,
  scenario: Scenario,
): number {
  const diff = effectiveLoadScore(a, scenario) - effectiveLoadScore(b, scenario);
  if (diff !== 0) return diff;
  return a.congestionScore - b.congestionScore;
}

export function computeDecision(
  allModels: ModelStatusItem[],
  subscribedIds: string[],
  scenario: Scenario,
  activeModelId: string | null,
): DecisionSummary {
  const pool = allModels.filter((m) => subscribedIds.includes(m.id));
  const candidates = pool.length > 0 ? pool : allModels;

  if (candidates.length === 0) {
    return {
      recommended: null,
      alternative: null,
      activeDegraded: null,
      headline: '暂无可用模型数据，请稍后刷新重试。',
    };
  }

  const sorted = [...candidates].sort((a, b) => compareModelsByScenario(a, b, scenario));

  const recommended = sorted[0];
  const alternative = sorted.find((m) => m.id !== recommended.id) ?? null;
  const activeModel = activeModelId ? candidates.find((m) => m.id === activeModelId) ?? null : null;
  const activeDegraded =
    activeModel && activeModel.light !== 'green' && recommended.id !== activeModel.id
      ? activeModel
      : null;

  const scenarioLabel = SCENARIO_LABELS[scenario];
  const recLight = LIGHT_LABELS[recommended.light];

  if (activeDegraded) {
    const activeLight = LIGHT_LABELS[activeDegraded.light];
    return {
      recommended,
      alternative,
      activeDegraded,
      headline: `你正在使用的 ${activeDegraded.shortName} 当前${activeLight}（负载 ${activeDegraded.congestionScore}%），${scenarioLabel}建议立即切换至 ${recommended.shortName}（${recLight} · 负载 ${recommended.congestionScore}%）。`,
    };
  }

  const riskyInPool = candidates.filter(
    (m) => (m.degradationRisk === 'suspected' || m.degradationRisk === 'watch') && m.id !== recommended.id,
  );
  if (riskyInPool.length > 0) {
    const riskyName = riskyInPool[0].shortName;
    const backupText = alternative ? `，备选 ${alternative.shortName}` : '';
    return {
      recommended,
      alternative,
      activeDegraded: null,
      headline: `${scenarioLabel}首选 ${recommended.shortName}（${recLight} · 负载 ${recommended.congestionScore}%）—— ${riskyName} 存在降智风险，建议优先切备选 ${recommended.shortName}${backupText}。`,
    };
  }
  const busyInPool = candidates.filter((m) => m.light !== 'green' && m.id !== recommended.id);
  if (busyInPool.length > 0) {
    const busyNames = busyInPool.slice(0, 2).map((m) => m.shortName).join('、');
    const backupText = alternative ? `，备选 ${alternative.shortName}` : '';
    return {
      recommended,
      alternative,
      activeDegraded: null,
      headline: `${scenarioLabel}首选 ${recommended.shortName}（${recLight} · 负载 ${recommended.congestionScore}%）—— ${busyNames} 当前负载偏高，建议优先使用 ${recommended.shortName}${backupText}。`,
    };
  }

  const backupText = alternative ? `，备选 ${alternative.shortName}` : '';
  return {
    recommended,
    alternative,
    activeDegraded: null,
    headline: `${scenarioLabel}首选 ${recommended.shortName}（${recLight} · 负载 ${recommended.congestionScore}%）—— 你的订阅池整体畅通稳定${backupText}。`,
  };
}
