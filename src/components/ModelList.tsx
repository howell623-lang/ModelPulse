'use client';

import { useState } from 'react';
import { LIGHT_LABELS } from '../lib/decision.ts';
import type { ModelStatusItem, SpeedFeel, TrafficLight } from '../types/status.ts';

interface ModelListProps {
  models: ModelStatusItem[];
  subscribedIds: string[];
  activeModelId: string | null;
  reportFeedback: Record<string, string>;
  reportingId: string | null;
  onSelectActive: (id: string) => void;
  onReportSlow: (id: string) => void;
  onReportDegraded: (id: string) => void;
}

const SPEED_LABELS: Record<SpeedFeel, string> = {
  fast: '快',
  medium: '中',
  slow: '慢',
};

function dotColor(light: TrafficLight): string {
  switch (light) {
    case 'green':
      return 'bg-emerald-500';
    case 'yellow':
      return 'bg-amber-500';
    case 'red':
      return 'bg-rose-500';
  }
}

function scoreBadgeColor(light: TrafficLight): string {
  switch (light) {
    case 'green':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'yellow':
      return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'red':
      return 'text-rose-700 bg-rose-50 border-rose-200';
  }
}

export function ModelList({
  models,
  subscribedIds,
  activeModelId,
  reportFeedback,
  reportingId,
  onSelectActive,
  onReportSlow,
  onReportDegraded,
}: ModelListProps) {
  const [expandedRiskId, setExpandedRiskId] = useState<string | null>(null);

  if (models.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        当前筛选条件下暂无模型。
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {models.map((m) => {
        const isSubscribed = subscribedIds.includes(m.id);
        const isActive = activeModelId === m.id;
        const feedback = reportFeedback[m.id];

        return (
          <div
            key={m.id}
            className={`flex flex-col gap-3 px-4 py-3.5 transition sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
              isActive ? 'bg-sky-50/60' : 'hover:bg-slate-50/70'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotColor(m.light)}`} />
                <span className="font-semibold text-slate-900">{m.name}</span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {m.region === 'global' ? '海外' : '国内'}
                </span>
                {isSubscribed && (
                  <span className="rounded-md bg-slate-900/5 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                    已订阅
                  </span>
                )}
                <span
                  className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${scoreBadgeColor(m.light)}`}
                >
                  {LIGHT_LABELS[m.light]} · 负载 {m.congestionScore}% · 体感{SPEED_LABELS[m.speedFeel]}
                </span>
                {m.degradationRisk === 'suspected' && (
                  <button
                    type="button"
                    onClick={() => setExpandedRiskId((prev) => (prev === m.id ? null : m.id))}
                    title={m.degradationReason || '基于负载与社区体感估算'}
                    className="rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    ⚠️ 疑似降智 {expandedRiskId === m.id ? '▴' : '▾'}
                  </button>
                )}
                {m.degradationRisk === 'watch' && (
                  <button
                    type="button"
                    onClick={() => setExpandedRiskId((prev) => (prev === m.id ? null : m.id))}
                    title={m.degradationReason || '基于负载与社区体感估算'}
                    className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 transition hover:bg-amber-100"
                  >
                    ⚠️ 降智风险 {expandedRiskId === m.id ? '▴' : '▾'}
                  </button>
                )}
              </div>
              <p className="truncate text-xs text-slate-600">{m.advice}</p>
              {expandedRiskId === m.id &&
                (m.degradationRisk === 'suspected' || m.degradationRisk === 'watch') && (
                  <p
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed ${
                      m.degradationRisk === 'suspected'
                        ? 'bg-rose-50 text-rose-800'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {m.degradationReason || '基于近期负载与社区体感估算，建议优先切备选。'}
                  </p>
                )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {feedback && <span className="text-[11px] text-slate-500">{feedback}</span>}
              <button
                type="button"
                onClick={() => onSelectActive(m.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isActive
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isActive ? '正在使用 ✓' : '我正在用'}
              </button>
              <button
                type="button"
                disabled={reportingId === m.id}
                onClick={() => onReportSlow(m.id)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
              >
                {reportingId === m.id ? '上报中' : '很卡'}
              </button>
              <button
                type="button"
                disabled={reportingId === m.id}
                onClick={() => onReportDegraded(m.id)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
              >
                变傻
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
