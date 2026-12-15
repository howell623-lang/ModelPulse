'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DecisionCard } from '../components/DecisionCard.tsx';
import { ModelList } from '../components/ModelList.tsx';
import { ProPreviewModal } from '../components/ProPreviewModal.tsx';
import { SubscriptionModal } from '../components/SubscriptionModal.tsx';
import { MODELS_CONFIG } from '../config/models.config.ts';
import { compareModelsByScenario, computeDecision, LIGHT_LABELS } from '../lib/decision.ts';
import { detectInitialLang, STORAGE_LANG_KEY, UI_TEXT, type Lang } from '../lib/i18n.ts';
import type { Region, Scenario, StatusApiResponse } from '../types/status.ts';

const STORAGE_SUBS_KEY = 'modelpulse_subscriptions_v1';
const STORAGE_ACTIVE_KEY = 'modelpulse_active_model_v1';
const STORAGE_DEVICE_KEY = 'modelpulse_device_id_v1';
const STORAGE_PRO_KEY = 'modelpulse_pro_license_key_v1';
const STORAGE_UPDATED_AT_KEY = 'modelpulse_config_updated_at_v1';
const POLL_INTERVAL_MS = 60_000;

const VALID_MODEL_ID_SET = new Set(MODELS_CONFIG.map((m) => m.id));
const VALID_SCENES = new Set<Scenario>(['general', 'writing', 'coding']);
const DEFAULT_SUBSCRIBED_IDS = MODELS_CONFIG.filter((m) => m.defaultSelected).map((m) => m.id);

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_DEVICE_KEY);
    if (existing) return existing;
    const created = `web-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(STORAGE_DEVICE_KEY, created);
    return created;
  } catch {
    return 'web-anon';
  }
}

export default function HomePage() {
  const [scenario, setScenario] = useState<Scenario>('general');
  const [region, setRegion] = useState<Region | 'all'>('all');
  const [subscribedIds, setSubscribedIds] = useState<string[]>(DEFAULT_SUBSCRIBED_IDS);
  const [activeModelId, setActiveModelId] = useState<string | null>(null);
  const [statusData, setStatusData] = useState<StatusApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [subsModalOpen, setSubsModalOpen] = useState<boolean>(false);
  const [proModalOpen, setProModalOpen] = useState<boolean>(false);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportFeedback, setReportFeedback] = useState<Record<string, string>>({});
  const [proLicenseKey, setProLicenseKey] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>('zh');
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>('default');
  const lastNotifiedRef = useRef<string | null>(null);
  const lastFetchTimeRef = useRef<number>(0);
  const localUpdatedAtRef = useRef<number>(0);

  useEffect(() => {
    setLang(detectInitialLang());
  }, []);

  const toggleLang = () => {
    const next: Lang = lang === 'zh' ? 'en' : 'zh';
    setLang(next);
    try {
      localStorage.setItem(STORAGE_LANG_KEY, next);
    } catch {
      // ignore
    }
  };

  const t = UI_TEXT[lang];

  const applyConfigLocally = useCallback(
    (nextSubs: string[], nextScene: Scenario, nextActive: string | null, updatedAtMs: number) => {
      setSubscribedIds(nextSubs);
      setScenario(nextScene);
      setActiveModelId(nextActive);
      localUpdatedAtRef.current = updatedAtMs;
      try {
        localStorage.setItem(STORAGE_SUBS_KEY, JSON.stringify(nextSubs));
        if (nextActive) {
          localStorage.setItem(STORAGE_ACTIVE_KEY, nextActive);
        } else {
          localStorage.removeItem(STORAGE_ACTIVE_KEY);
        }
        localStorage.setItem(STORAGE_UPDATED_AT_KEY, String(updatedAtMs));
      } catch {
        // ignore storage errors
      }
    },
    [],
  );

  const pushCloudSync = useCallback(
    async (
      key: string,
      subs: string[],
      sceneVal: Scenario,
      activeId: string | null,
      updatedAtMs: number,
    ) => {
      try {
        await fetch('/api/sync', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-license-key': key,
          },
          body: JSON.stringify({
            subscriptions: subs,
            scene: sceneVal,
            activeModelId: activeId,
            updatedAt: updatedAtMs,
          }),
        });
      } catch {
        // ignore transient sync error
      }
    },
    [],
  );

  const pullCloudSync = useCallback(
    async (
      key: string,
      fallbackSubs: string[],
      fallbackScene: Scenario,
      fallbackActive: string | null,
    ) => {
      try {
        const res = await fetch('/api/sync', {
          headers: { 'x-license-key': key },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          data?: {
            subscriptions: string[];
            scene: Scenario;
            activeModelId: string | null;
            updatedAt: number;
          } | null;
        };
        const remote = json.data;
        if (remote && remote.updatedAt > localUpdatedAtRef.current) {
          const validSubs = remote.subscriptions.filter((id) => VALID_MODEL_ID_SET.has(id));
          if (validSubs.length > 0) {
            const validScene = VALID_SCENES.has(remote.scene) ? remote.scene : 'general';
            const validActive =
              remote.activeModelId && VALID_MODEL_ID_SET.has(remote.activeModelId)
                ? remote.activeModelId
                : null;
            applyConfigLocally(validSubs, validScene, validActive, remote.updatedAt);
          }
        } else if (!remote || localUpdatedAtRef.current > remote.updatedAt) {
          const ts = localUpdatedAtRef.current || Date.now();
          localUpdatedAtRef.current = ts;
          await pushCloudSync(key, fallbackSubs, fallbackScene, fallbackActive, ts);
        }
      } catch {
        // ignore transient sync error
      }
    },
    [applyConfigLocally, pushCloudSync],
  );

  // Hydrate URL params, localStorage preferences, and Pro sync on mount
  useEffect(() => {
    let initialSubs = DEFAULT_SUBSCRIBED_IDS;
    let initialScene: Scenario = 'general';
    let initialActive: string | null = null;
    let initialUpdatedAt = 0;
    let savedProKey: string | null = null;

    try {
      const savedSubs = localStorage.getItem(STORAGE_SUBS_KEY);
      if (savedSubs) {
        const parsed = JSON.parse(savedSubs) as unknown;
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((x): x is string => typeof x === 'string' && VALID_MODEL_ID_SET.has(x));
          if (valid.length > 0) initialSubs = valid;
        }
      }
      const savedActive = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (savedActive && VALID_MODEL_ID_SET.has(savedActive)) {
        initialActive = savedActive;
      }
      const savedTs = Number(localStorage.getItem(STORAGE_UPDATED_AT_KEY) || '0');
      if (Number.isFinite(savedTs) && savedTs > 0) {
        initialUpdatedAt = savedTs;
      }
      savedProKey = localStorage.getItem(STORAGE_PRO_KEY);
    } catch {
      // ignore storage errors
    }

    // URL linkage from macOS (?subs=...&scene=...&active=...)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const hasSyncParams = params.has('subs') || params.has('scene') || params.has('active');
      if (hasSyncParams) {
        const rawSubs = params.get('subs');
        if (rawSubs) {
          const parsedSubs = rawSubs
            .split(',')
            .map((s) => s.trim())
            .filter((s) => VALID_MODEL_ID_SET.has(s));
          if (parsedSubs.length > 0) initialSubs = parsedSubs;
        }
        const rawScene = params.get('scene');
        if (rawScene && VALID_SCENES.has(rawScene as Scenario)) {
          initialScene = rawScene as Scenario;
        }
        if (params.has('active')) {
          const rawActive = (params.get('active') || '').trim();
          initialActive = rawActive && VALID_MODEL_ID_SET.has(rawActive) ? rawActive : null;
        }
        initialUpdatedAt = Date.now();
        window.history.replaceState({}, '', window.location.pathname);
      }
    }

    applyConfigLocally(initialSubs, initialScene, initialActive, initialUpdatedAt);
    if (savedProKey) {
      setProLicenseKey(savedProKey);
      void pullCloudSync(savedProKey, initialSubs, initialScene, initialActive);
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPerm(Notification.permission);
    } else {
      setNotifPerm('unsupported');
    }
  }, [applyConfigLocally, pullCloudSync]);

  const fetchStatus = useCallback(async (targetScenario: Scenario) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/status?scenario=${targetScenario}&region=all`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as StatusApiResponse;
      lastFetchTimeRef.current = Date.now();
      setStatusData(json);
    } catch {
      setErrorMsg('暂时无法获取最新路况，请点击刷新重试。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus(scenario);
    let timer: ReturnType<typeof setInterval> | null = null;

    const startPolling = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => {
        if (document.visibilityState === 'visible') {
          void fetchStatus(scenario);
        }
      }, POLL_INTERVAL_MS);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
        return;
      }
      if (Date.now() - lastFetchTimeRef.current >= POLL_INTERVAL_MS) {
        void fetchStatus(scenario);
      }
      if (proLicenseKey) {
        void pullCloudSync(proLicenseKey, subscribedIds, scenario, activeModelId);
      }
      startPolling();
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchStatus, scenario, proLicenseKey, pullCloudSync, subscribedIds, activeModelId]);

  const allModels = statusData?.models ?? [];

  const decision = useMemo(
    () => computeDecision(allModels, subscribedIds, scenario, activeModelId),
    [allModels, subscribedIds, scenario, activeModelId],
  );

  // Trigger browser notification when active model degrades
  useEffect(() => {
    const degraded = decision.activeDegraded;
    const rec = decision.recommended;
    if (!degraded || !rec) {
      lastNotifiedRef.current = null;
      return;
    }
    const notifyKey = `${degraded.id}:${degraded.light}->${rec.id}`;
    if (lastNotifiedRef.current === notifyKey) return;
    lastNotifiedRef.current = notifyKey;

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(`ModelPulse 切换提醒：${degraded.shortName} 当前${LIGHT_LABELS[degraded.light]}`, {
        body: `建议切换至 ${rec.shortName}（${LIGHT_LABELS[rec.light]} · 负载 ${rec.congestionScore}%）`,
      });
    }
  }, [decision]);

  const visibleModels = useMemo(() => {
    const filtered = allModels.filter((m) => region === 'all' || m.region === region);
    return [...filtered].sort((a, b) => {
      const aSub = subscribedIds.includes(a.id) ? 0 : 1;
      const bSub = subscribedIds.includes(b.id) ? 0 : 1;
      if (aSub !== bSub) return aSub - bSub;
      return compareModelsByScenario(a, b, scenario);
    });
  }, [allModels, region, subscribedIds, scenario]);

  const recordLocalChange = (nextSubs: string[], nextScene: Scenario, nextActive: string | null) => {
    const ts = Date.now();
    localUpdatedAtRef.current = ts;
    try {
      localStorage.setItem(STORAGE_UPDATED_AT_KEY, String(ts));
    } catch {
      // ignore
    }
    if (proLicenseKey) {
      void pushCloudSync(proLicenseKey, nextSubs, nextScene, nextActive, ts);
    }
  };

  const handleSelectScenario = (nextScene: Scenario) => {
    setScenario(nextScene);
    recordLocalChange(subscribedIds, nextScene, activeModelId);
  };

  const handleToggleSubscription = (id: string) => {
    setSubscribedIds((prev) => {
      const exists = prev.includes(id);
      if (exists && prev.length <= 1) return prev; // keep at least 1 model
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(STORAGE_SUBS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      recordLocalChange(next, scenario, activeModelId);
      return next;
    });
  };

  const handleResetSubscriptions = () => {
    setSubscribedIds(DEFAULT_SUBSCRIBED_IDS);
    try {
      localStorage.setItem(STORAGE_SUBS_KEY, JSON.stringify(DEFAULT_SUBSCRIBED_IDS));
    } catch {
      // ignore
    }
    recordLocalChange(DEFAULT_SUBSCRIBED_IDS, scenario, activeModelId);
  };

  const handleSelectActive = (id: string) => {
    const next = activeModelId === id ? null : id;
    setActiveModelId(next);
    try {
      if (next) {
        localStorage.setItem(STORAGE_ACTIVE_KEY, next);
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_KEY);
      }
    } catch {
      // ignore
    }
    recordLocalChange(subscribedIds, scenario, next);

    if (next && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission().then((perm) => setNotifPerm(perm));
    }
  };

  const handleSyncToDesktop = () => {
    const params = new URLSearchParams({
      subs: subscribedIds.join(','),
      scene: scenario,
      active: activeModelId || '',
    });
    window.location.href = `modelpulse://sync?${params.toString()}`;
  };

  const handleLicenseActivated = (key: string) => {
    setProLicenseKey(key);
    try {
      localStorage.setItem(STORAGE_PRO_KEY, key);
    } catch {
      // ignore
    }
    void pullCloudSync(key, subscribedIds, scenario, activeModelId);
  };

  const handleLicenseDeactivated = () => {
    setProLicenseKey(null);
    try {
      localStorage.removeItem(STORAGE_PRO_KEY);
    } catch {
      // ignore
    }
  };

  const handleReportSlow = async (id: string, type: 'slow' | 'degraded' = 'slow') => {
    setReportingId(id);
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId: id, deviceId: getOrCreateDeviceId(), type }),
      });
      if (res.status === 429) {
        setReportFeedback((prev) => ({ ...prev, [id]: t.cooldown10m }));
        return;
      }
      if (!res.ok) {
        setReportFeedback((prev) => ({ ...prev, [id]: t.reportFailed }));
        return;
      }
      setReportFeedback((prev) => ({
        ...prev,
        [id]: type === 'degraded' ? t.reportedDegraded : t.reportedSlow,
      }));
      void fetchStatus(scenario);
    } catch {
      setReportFeedback((prev) => ({ ...prev, [id]: t.networkError }));
    } finally {
      setReportingId(null);
    }
  };

  const sponsor = statusData?.sponsor;

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            ModelPulse
          </h1>
          <p className="text-xs text-slate-500">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={t.manifestoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            {t.manifesto} ↗
          </a>
          <button
            type="button"
            onClick={toggleLang}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            {lang === 'zh' ? 'EN' : '中文'}
          </button>
          {activeModelId && notifPerm === 'default' && (
            <button
              type="button"
              onClick={() => {
                if ('Notification' in window) {
                  void Notification.requestPermission().then((p) => setNotifPerm(p));
                }
              }}
              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              {t.enableNotif}
            </button>
          )}
          <button
            type="button"
            onClick={() => setProModalOpen(true)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium shadow-2xs transition ${
              proLicenseKey
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {proLicenseKey ? t.proSynced : t.desktopPro}
          </button>
        </div>
      </header>

      {/* Active Model Degradation Banner */}
      {decision.activeDegraded && decision.recommended && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center"
        >
          <div>
            <strong>{t.switchAlertTitle}</strong>
            {lang === 'en' ? (
              <>
                Your active model <strong>{decision.activeDegraded.shortName}</strong> is currently{' '}
                {t.lights[decision.activeDegraded.light]} ({t.loadPrefix}{' '}
                {decision.activeDegraded.congestionScore}%). Consider switching to{' '}
                <strong>{decision.recommended.shortName}</strong> ({t.lights[decision.recommended.light]} ·{' '}
                {t.loadPrefix} {decision.recommended.congestionScore}%).
              </>
            ) : (
              <>
                你正在使用的 <strong>{decision.activeDegraded.shortName}</strong> 当前
                {t.lights[decision.activeDegraded.light]}（负载 {decision.activeDegraded.congestionScore}%），
                建议切换至 <strong>{decision.recommended.shortName}</strong>（
                {t.lights[decision.recommended.light]} · 负载 {decision.recommended.congestionScore}%）。
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleSelectActive(decision.recommended!.id)}
            className="shrink-0 self-start rounded-lg bg-amber-900 px-3 py-1 text-xs font-medium text-white hover:bg-amber-800 sm:self-auto"
          >
            {t.switchTo} {decision.recommended.shortName}
          </button>
        </div>
      )}

      {/* Top One-Sentence Decision Card */}
      <DecisionCard
        decision={decision}
        updatedAt={statusData?.updatedAt ?? null}
        loading={loading}
        lang={lang}
        onRefresh={() => void fetchStatus(scenario)}
      />

      {/* Lightweight Control Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Scenario 3-way switch */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            {(['general', 'writing', 'coding'] as Scenario[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleSelectScenario(item)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                  scenario === item
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.scenarios[item]}
              </button>
            ))}
          </div>

          {/* Region filter */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            {([
              { key: 'all', label: t.regionAll },
              { key: 'global', label: t.regionGlobal },
              { key: 'cn', label: t.regionCn },
            ] as const).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setRegion(item.key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  region === item.key
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!proLicenseKey && (
            <button
              type="button"
              onClick={handleSyncToDesktop}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              {t.syncToDesktop}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSubsModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                clipRule="evenodd"
              />
            </svg>
            {t.mySubs(subscribedIds.length)}
          </button>
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Real-time Model List */}
      <section className="flex-1">
        {loading && !statusData ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {t.loadingList}
          </div>
        ) : (
          <ModelList
            models={visibleModels}
            subscribedIds={subscribedIds}
            activeModelId={activeModelId}
            reportFeedback={reportFeedback}
            reportingId={reportingId}
            lang={lang}
            onSelectActive={handleSelectActive}
            onReportSlow={(id) => void handleReportSlow(id, 'slow')}
            onReportDegraded={(id) => void handleReportSlow(id, 'degraded')}
          />
        )}
      </section>

      {/* Bottom Native Sponsor / Pro Preview Bar */}
      <footer className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs text-slate-500">
        {sponsor?.enabled && sponsor.text ? (
          <a
            href={sponsor.url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-slate-700 hover:text-slate-900 hover:underline"
          >
            {lang === 'en' ? 'Sponsor' : '赞助'} · {sponsor.text}
          </a>
        ) : (
          <span>{t.footerDefault}</span>
        )}
        <button
          type="button"
          onClick={() => setProModalOpen(true)}
          className="font-medium text-slate-700 hover:text-slate-900 hover:underline"
        >
          {t.footerAction}
        </button>
      </footer>

      <SubscriptionModal
        open={subsModalOpen}
        subscribedIds={subscribedIds}
        onToggle={handleToggleSubscription}
        onResetDefaults={handleResetSubscriptions}
        onClose={() => setSubsModalOpen(false)}
      />

      <ProPreviewModal
        open={proModalOpen}
        onClose={() => setProModalOpen(false)}
        proLicenseKey={proLicenseKey}
        onLicenseActivated={handleLicenseActivated}
        onLicenseDeactivated={handleLicenseDeactivated}
      />
    </main>
  );
}
