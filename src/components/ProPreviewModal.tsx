'use client';

interface ProPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProPreviewModal({ open, onClose }: ProPreviewModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="桌面端与 Pro 版预告"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
              Phase 2 · 即将上线
            </span>
            <h2 className="mt-1.5 text-base font-semibold text-slate-900">
              ModelPulse 桌面菜单栏版（macOS / Windows）
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            关闭
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="font-semibold text-slate-900">桌面免费版</div>
            <p className="mt-1">
              顶部菜单栏状态色点 + 点击弹出实时拥堵分卡片（0-35 绿 / 36-70 橙 / 71-100 红），无需切浏览器。
            </p>
          </div>
          <div className="rounded-xl border border-slate-900/15 bg-slate-900 p-3 text-slate-200">
            <div className="font-semibold text-white">桌面 Pro 版（核心能力）</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>顶部栏常驻拥堵数字 + 当前模型拥堵主动弹窗提醒</li>
              <li>不限订阅数、高频刷新、无赞助位</li>
              <li>
                <strong className="text-white">一键切换 Agent 模型</strong>：点击绿灯模型即可通过本地配置改写 / CLI 脚本 / Webhook 自动切换本地 Agent 模型；无钩子时一键直达网页或客户端。
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  );
}
