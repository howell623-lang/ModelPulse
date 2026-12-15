'use client';

import { useState } from 'react';
import { UI_TEXT, type Lang } from '../lib/i18n.ts';

interface ProPreviewModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  proLicenseKey: string | null;
  onLicenseActivated: (key: string) => void;
  onLicenseDeactivated: () => void;
}

const REPO_URL =
  process.env.NEXT_PUBLIC_GITHUB_REPO_URL || 'https://github.com/howell623-lang/ModelPulse';
const RELEASES_URL = `${REPO_URL.replace(/\/$/, '')}/releases/latest`;
const CHECKOUT_URL = (process.env.NEXT_PUBLIC_PRO_CHECKOUT_URL || '').trim();

function maskKey(key: string): string {
  if (key.length <= 8) return `****${key.slice(-4)}`;
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

export function ProPreviewModal({
  open,
  lang,
  onClose,
  proLicenseKey,
  onLicenseActivated,
  onLicenseDeactivated,
}: ProPreviewModalProps) {
  const [checkoutHint, setCheckoutHint] = useState(false);
  const [licenseInput, setLicenseInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  if (!open) return null;
  const p = UI_TEXT[lang].proModal;

  const handleActivate = async () => {
    const trimmed = licenseInput.trim();
    if (!trimmed) {
      setVerifyMsg(p.enterKeyMsg);
      return;
    }
    setVerifying(true);
    setVerifyMsg(null);
    try {
      const res = await fetch('/api/license/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: trimmed, instanceName: 'ModelPulse-Web' }),
      });
      const json = (await res.json()) as { valid?: boolean; status?: string; message?: string };
      if (json.valid && json.status === 'active') {
        setLicenseInput('');
        setVerifyMsg(p.activatedMsg);
        onLicenseActivated(trimmed);
      } else {
        setVerifyMsg(lang === 'zh' ? json.message || p.invalidKeyMsg : p.invalidKeyMsg);
      }
    } catch {
      setVerifyMsg(UI_TEXT[lang].networkError);
    } finally {
      setVerifying(false);
    }
  };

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
              macOS 13+ · v0.2.0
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
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="font-semibold text-slate-900">{p.freeTitle}</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              {p.freeItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-900/15 bg-slate-900 p-3 text-slate-200">
            <div className="font-semibold text-white">{p.proTitle}</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              {p.proItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">{p.syncTitle}</span>
              {proLicenseKey && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  {p.activated} · {maskKey(proLicenseKey)}
                </span>
              )}
            </div>
            {proLicenseKey ? (
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600">{p.syncedDesc}</span>
                <button
                  type="button"
                  onClick={() => {
                    onLicenseDeactivated();
                    setVerifyMsg(p.deactivatedMsg);
                  }}
                  className="shrink-0 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-50"
                >
                  {p.deactivate}
                </button>
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  value={licenseInput}
                  onChange={(e) => setLicenseInput(e.target.value)}
                  placeholder={p.placeholder}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => void handleActivate()}
                  className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {verifying ? p.verifying : p.activateBtn}
                </button>
              </div>
            )}
            {verifyMsg && (
              <p className="mt-1.5 text-[11px] text-slate-600">{verifyMsg}</p>
            )}
          </div>

          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            {p.unnotarizedTip}
          </p>
          {checkoutHint && (
            <p className="rounded-lg bg-slate-100 px-3 py-2 text-[11px] text-slate-700">
              {p.comingSoonHint}
            </p>
          )}
        </div>

        <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition hover:bg-slate-50"
          >
            {p.downloadFree}
          </a>
          {CHECKOUT_URL ? (
            <a
              href={CHECKOUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              {p.buyPro} →
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setCheckoutHint(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              {p.buyPro}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
