'use client';

import type { DecisionSummary } from '../lib/decision.ts';
import { UI_TEXT, type Lang } from '../lib/i18n.ts';
import type { TrafficLight } from '../types/status.ts';

interface DecisionCardProps {
  decision: DecisionSummary;
  updatedAt: string | null;
  loading: boolean;
  lang: Lang;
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

function formatUpdatedLabel(updatedAt: string | null, lang: Lang): string {
  const t = UI_TEXT[lang];
  if (!updatedAt) return t.loading;
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(updatedAt).getTime()) / 1000));
  if (diffSec < 30) return t.justUpdated;
  if (diffSec < 60) return t.secAgo(diffSec);
  const mins = Math.floor(diffSec / 60);
  return t.minAgo(mins);
}

export function DecisionCard({ decision, updatedAt, loading, lang, onRefresh }: DecisionCardProps) {
  const rec = decision.recommended;
  const t = UI_TEXT[lang];
  const backup = decision.alternative;
  const headline =
    lang === 'en' && rec
      ? `Top pick: ${rec.shortName} (${t.lights[rec.light]} · ${t.loadPrefix} ${rec.congestionScore}%)${
          backup ? ` — Backup: ${backup.shortName}` : ''
        }.`
      : decision.headline;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              {t.decisionTitle}
            </span>
            {rec && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${lightBadgeClass(rec.light)}`}
              >
                <span className={`h-2 w-2 rounded-full ${lightDotClass(rec.light)}`} />
                {rec.shortName} · {t.lights[rec.light]} · {t.loadPrefix} {rec.congestionScore}%
              </span>
            )}
          </div>
          <p className="text-base font-medium leading-relaxed text-slate-900 sm:text-lg">
            {headline}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 self-start">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
            {t.autoRefresh}
          </span>
          <span className="text-xs text-slate-500">{formatUpdatedLabel(updatedAt, lang)}</span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
          >
            {loading ? t.refreshing : t.refresh}
          </button>
        </div>
      </div>
    </section>
  );
}
