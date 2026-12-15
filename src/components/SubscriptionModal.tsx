'use client';

import { MODELS_CONFIG } from '../config/models.config.ts';

interface SubscriptionModalProps {
  open: boolean;
  subscribedIds: string[];
  onToggle: (id: string) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

export function SubscriptionModal({
  open,
  subscribedIds,
  onToggle,
  onResetDefaults,
  onClose,
}: SubscriptionModalProps) {
  if (!open) return null;

  const globalModels = MODELS_CONFIG.filter((m) => m.region === 'global');
  const cnModels = MODELS_CONFIG.filter((m) => m.region === 'cn');

  const renderGroup = (title: string, items: typeof MODELS_CONFIG) => (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{title}</h3>
      <div className="grid grid-cols-2 gap-2">
        {items.map((m) => {
          const checked = subscribedIds.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onToggle(m.id)}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition ${
                checked
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="truncate font-medium">{m.shortName}</span>
              <span className="ml-2 text-xs opacity-80">{checked ? '✓' : '+'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="管理我的订阅"
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex shrink-0 items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">我的订阅池</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              配置仅保存在本地浏览器，顶部推荐与切换提醒严格只在已选池内计算。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            关闭
          </button>
        </div>

        <div className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1">
          {renderGroup('海外主流 (Global)', globalModels)}
          {renderGroup('国内主流 (CN)', cnModels)}
        </div>

        <div className="mt-4 flex shrink-0 items-center justify-between border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onResetDefaults}
            className="text-xs text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
          >
            恢复默认主流组合
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            完成 ({subscribedIds.length})
          </button>
        </div>
      </div>
    </div>
  );
}
