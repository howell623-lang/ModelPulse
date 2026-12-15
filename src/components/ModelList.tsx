'use client';

import { useState } from 'react';
import { localizeAdvice, localizeDegradation, UI_TEXT, type Lang } from '../lib/i18n.ts';
import type {
  DegradationRisk,
  ModelStatusItem,
  TrafficLight,
} from '../types/status.ts';

interface ModelListProps {
  models: ModelStatusItem[];
  subscribedIds: string[];
  activeModelId: string | null;
  reportFeedback: Record<string, string>;
  reportingId: string | null;
  lang: Lang;
  onSelectActive: (id: string) => void;
  onReportSlow: (id: string) => void;
  onReportDegraded: (id: string) => void;
}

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

function qualityBadgeMeta(risk: DegradationRisk | undefined, lang: Lang): {
  label: string;
  dot: string;
  badge: string;
  panel: string;
} {
  const qLabels = UI_TEXT[lang].qualityLabels;
  switch (risk) {
    case 'suspected':
      return {
        label: qLabels.suspected,
        dot: 'bg-rose-500',
        badge: 'text-rose-700 bg-rose-50 border-rose-200 hover:bg-rose-100',
        panel: 'border-rose-200/80 bg-rose-50/70 text-rose-900',
      };
    case 'watch':
      return {
        label: qLabels.watch,
        dot: 'bg-amber-500',
        badge: 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100',
        panel: 'border-amber-200/80 bg-amber-50/70 text-amber-900',
      };
    default:
      return {
        label: qLabels.none,
        dot: 'bg-emerald-500',
        badge: 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100',
        panel: 'border-emerald-200/80 bg-emerald-50/60 text-emerald-950',
      };
  }
}

export function ModelList({
  models,
  subscribedIds,
  activeModelId,
  reportFeedback,
  reportingId,
  lang,
  onSelectActive,
  onReportSlow,
  onReportDegraded,
}: ModelListProps) {
  const [expandedRiskId, setExpandedRiskId] = useState<string | null>(null);
  const t = UI_TEXT[lang];

  if (models.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        {t.emptyList}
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
                <span className="font-semibold text-slate-900">
                  {lang === 'zh' ? m.name : m.shortName}
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {m.region === 'global' ? t.globalTag : t.cnTag}
                </span>
                {isSubscribed && (
                  <span className="rounded-md bg-slate-900/5 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                    {t.subscribedTag}
                  </span>
                )}
                <span
                  className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${scoreBadgeColor(m.light)}`}
                >
                  {t.lights[m.light]} · {t.loadPrefix} {m.congestionScore}% · {t.speedPrefix}
                  {lang === 'zh' ? t.speeds[m.speedFeel] : ` ${t.speeds[m.speedFeel]}`}
                </span>
                {(() => {
                  const q = qualityBadgeMeta(m.degradationRisk, lang);
                  const localized = localizeDegradation(m, lang);
                  return (
                    <button
                      type="button"
                      onClick={() => setExpandedRiskId((prev) => (prev === m.id ? null : m.id))}
                      title={localized.reason}
                      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold transition ${q.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${q.dot}`} />
                      {q.label} {expandedRiskId === m.id ? '▴' : '▾'}
                    </button>
                  );
                })()}
              </div>
              <p className="truncate text-xs text-slate-600">{localizeAdvice(m, lang)}</p>
              {expandedRiskId === m.id && (() => {
                const q = qualityBadgeMeta(m.degradationRisk, lang);
                const localized = localizeDegradation(m, lang);
                const evidence = localized.evidence;
                return (
                  <div className={`space-y-1.5 rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${q.panel}`}>
                    <div className="font-medium">{localized.reason}</div>
                    {evidence.length > 0 && (
                      <ul className="space-y-1 text-[11px] opacity-90">
                        {evidence.map((ev, idx) => (
                          <li key={`${ev.source}-${idx}`} className="flex items-start gap-1.5">
                            <span className="shrink-0 rounded bg-white/70 px-1 py-0.2 text-[10px] font-semibold">
                              {ev.label}
                            </span>
                            {ev.url ? (
                              <a
                                href={ev.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline decoration-current/40 underline-offset-2 hover:decoration-current"
                              >
                                {ev.title} ↗
                              </a>
                            ) : (
                              <span>{ev.title}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })()}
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
                {isActive ? t.using : t.imUsing}
              </button>
              <button
                type="button"
                disabled={reportingId === m.id}
                onClick={() => onReportSlow(m.id)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
              >
                {reportingId === m.id ? t.reporting : t.slowBtn}
              </button>
              <button
                type="button"
                disabled={reportingId === m.id}
                onClick={() => onReportDegraded(m.id)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
              >
                {t.degradedBtn}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
