'use client';

import { UI_TEXT, type Lang } from '../lib/i18n.ts';

interface ProPreviewModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
}

const REPO_URL =
  process.env.NEXT_PUBLIC_GITHUB_REPO_URL || 'https://github.com/howell623-lang/ModelPulse';
const RELEASES_URL = `${REPO_URL.replace(/\/$/, '')}/releases/latest`;

export function ProPreviewModal({ open, lang, onClose }: ProPreviewModalProps) {
  if (!open) return null;
  const p = UI_TEXT[lang].proModal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={p.title}
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex shrink-0 items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              macOS 13+ · v0.2.0 · 100% Free
            </span>
            <h2 className="mt-1.5 text-base font-semibold text-slate-900">{p.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            {p.close}
          </button>
        </div>

        <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1 text-xs leading-relaxed text-slate-600">
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 text-slate-700">
            <div className="font-semibold text-emerald-900">{p.freeTitle}</div>
            <ul className="mt-2 list-disc space-y-1.5 pl-4">
              {p.proItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            {p.unnotarizedTip}
          </p>
        </div>

        <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition hover:bg-slate-50"
          >
            GitHub ↗
          </a>
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
          >
            {p.downloadFree}
          </a>
        </div>
      </div>
    </div>
  );
}
