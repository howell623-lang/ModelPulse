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

  const sorted = [...candidates].sort((a, b) => {
    // Prefer green models first, then higher scenario score, then lower congestion
    const lightRank = (l: TrafficLight) => (l === 'green' ? 0 : l === 'yellow' ? 1 : 2);
    const diffLight = lightRank(a.light) - lightRank(b.light);
    if (diffLight !== 0) return diffLight;
    return b.scenarioScores[scenario] - a.scenarioScores[scenario];
  });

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
      headline: `你正在使用的 ${activeDegraded.shortName} 当前${activeLight}（${activeDegraded.congestionScore}分），${scenarioLabel}建议立即切换至 ${recommended.shortName}（${recLight} · ${recommended.congestionScore}分）。`,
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
      headline: `${scenarioLabel}首选 ${recommended.shortName}（${recLight} · ${recommended.congestionScore}分）—— ${busyNames} 当前负载偏高，建议优先使用 ${recommended.shortName}${backupText}。`,
    };
  }

  const backupText = alternative ? `，备选 ${alternative.shortName}` : '';
  return {
    recommended,
    alternative,
    activeDegraded: null,
    headline: `${scenarioLabel}首选 ${recommended.shortName}（${recLight} · ${recommended.congestionScore}分）—— 你的订阅池整体畅通稳定${backupText}。`,
  };
}
