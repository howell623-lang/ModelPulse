'use client';

import type { DecisionSummary } from '../lib/decision.ts';
import { LIGHT_LABELS } from '../lib/decision.ts';
import type { TrafficLight } from '../types/status.ts';

interface DecisionCardProps {
  decision: DecisionSummary;
  updatedAt: string | null;
  loading: boolean;
  onRefresh: () => void;
}

function lightBadgeClass(light: TrafficLight): string {
  switch (light) {
    case 'green':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'yellow':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'red':
      return 'bg-rose-50 text-rose-700 border-rose-200';
  }
}

function lightDotClass(light: TrafficLight): string {
  switch (light) {
    case 'green':
      return 'bg-emerald-500';
    case 'yellow':
      return 'bg-amber-500';
    case 'red':
      return 'bg-rose-500';
  }
}

function formatUpdatedLabel(updatedAt: string | null): string {
  if (!updatedAt) return '加载中...';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(updatedAt).getTime()) / 1000));
  if (diffSec < 30) return '刚刚更新';
  if (diffSec < 60) return `${diffSec} 秒前更新`;
  const mins = Math.floor(diffSec / 60);
  return `${mins} 分钟前更新`;
}

export function DecisionCard({ decision, updatedAt, loading, onRefresh }: DecisionCardProps) {
  const rec = decision.recommended;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              当前实时决策
            </span>
            {rec && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${lightBadgeClass(rec.light)}`}
              >
                <span className={`h-2 w-2 rounded-full ${lightDotClass(rec.light)}`} />
                {rec.shortName} · {LIGHT_LABELS[rec.light]} · 拥堵 {rec.congestionScore}/100
              </span>
            )}
          </div>
          <p className="text-base font-medium leading-relaxed text-slate-900 sm:text-lg">
            {decision.headline}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 self-start">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
            每 60s 自动刷新
          </span>
          <span className="text-xs text-slate-500">{formatUpdatedLabel(updatedAt)}</span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
          >
            {loading ? '刷新中...' : '刷新'}
          </button>
        </div>
      </div>
    </section>
  );
}
