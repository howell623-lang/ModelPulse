import type {
  ModelConfig,
  ModelStatusItem,
  OfficialIndicator,
  Scenario,
  SpeedFeel,
  TrafficLight,
} from '../types/status.ts';
import type { OfficialStatusResult, OpenRouterTelemetry } from './fetchers.ts';

function indicatorPenalty(indicator: OfficialIndicator): number {
  switch (indicator) {
    case 'minor':
      return 28;
    case 'major':
      return 55;
    case 'critical':
      return 78;
    default:
      return 0;
  }
}

export function classifyTrafficLight(score: number): TrafficLight {
  if (score <= 35) return 'green';
  if (score <= 70) return 'yellow';
  return 'red';
}

function classifySpeedFeel(light: TrafficLight): SpeedFeel {
  if (light === 'green') return 'fast';
  if (light === 'yellow') return 'medium';
  return 'slow';
}

function buildAdvice(
  model: ModelConfig,
  light: TrafficLight,
  official: OfficialStatusResult,
  crowdReports15m: number,
  sourceMode: 'live' | 'status_only' | 'tidal_crowd',
): string {
  if (official.indicator === 'critical' || official.indicator === 'major') {
    return `${model.shortName} 官方状态异常，建议立即切换其他可用模型`;
  }
  if (official.indicator === 'minor') {
    return `${model.shortName} 官方提示部分服务降级，建议优先备选`;
  }
  if (crowdReports15m >= 3 && light !== 'green') {
    return `近期多名用户反馈 ${model.shortName} 偏卡，建议留意响应速度`;
  }
  if (light === 'red') {
    return `当前高峰负载较高，建议临时切换至绿灯模型`;
  }
  if (light === 'yellow') {
    return sourceMode === 'tidal_crowd'
      ? `当前处于使用高峰时段，体感可能略慢`
      : `当前负载中等，日常可用但复杂任务建议备选`;
  }
  return `当前通道畅通，响应稳定，可放心使用`;
}

export function scoreModel(
  model: ModelConfig,
  telemetry: OpenRouterTelemetry | null,
  official: OfficialStatusResult,
  crowdReports15m: number,
  tidalScore: number,
): ModelStatusItem {
  const hasLiveTelemetry = telemetry !== null;
  const hasOfficialStatus = official.ok;
  const sourceMode: 'live' | 'status_only' | 'tidal_crowd' = hasLiveTelemetry
    ? 'live'
    : hasOfficialStatus
      ? 'status_only'
      : 'tidal_crowd';

  let score = tidalScore;

  // Official status impact
  score += indicatorPenalty(official.indicator);

  // OpenRouter live endpoint health & uptime impact
  if (telemetry) {
    if (telemetry.uptime30m !== null && telemetry.uptime30m < 100) {
      score += Math.min(40, (100 - telemetry.uptime30m) * 1.5);
    }
    if (telemetry.totalEndpoints > 0 && telemetry.healthyEndpoints < telemetry.totalEndpoints) {
      const unhealthyRatio = (telemetry.totalEndpoints - telemetry.healthyEndpoints) / telemetry.totalEndpoints;
      score += Math.round(unhealthyRatio * 45);
    }
    if (telemetry.ttftMs !== null && telemetry.ttftMs > 3000) {
      score += Math.min(20, Math.round((telemetry.ttftMs - 3000) / 250));
    }
  }

  // Crowd-sourced calibration
  const crowdWeight = sourceMode === 'tidal_crowd' ? 8 : 6;
  score += Math.min(35, crowdReports15m * crowdWeight);

  const congestionScore = Math.max(0, Math.min(100, Math.round(score)));
  const light = classifyTrafficLight(congestionScore);
  const speedFeel = classifySpeedFeel(light);

  const scenarioScores: Record<Scenario, number> = {
    general: Math.max(0, Math.round(model.scenarioAffinity.general - congestionScore * 0.65)),
    writing: Math.max(0, Math.round(model.scenarioAffinity.writing - congestionScore * 0.65)),
    coding: Math.max(0, Math.round(model.scenarioAffinity.coding - congestionScore * 0.65)),
  };

  return {
    id: model.id,
    name: model.name,
    shortName: model.shortName,
    region: model.region,
    light,
    congestionScore,
    speedFeel,
    advice: buildAdvice(model, light, official, crowdReports15m, sourceMode),
    scenarioScores,
    signals: {
      hasLiveTelemetry,
      hasOfficialStatus,
      officialIndicator: official.indicator,
      uptime30m: telemetry?.uptime30m ?? null,
      healthyEndpoints: telemetry?.healthyEndpoints ?? null,
      totalEndpoints: telemetry?.totalEndpoints ?? null,
      ttftMs: telemetry?.ttftMs ?? null,
      tps: telemetry?.tps ?? null,
      crowdReports15m,
      sourceMode,
    },
  };
}
