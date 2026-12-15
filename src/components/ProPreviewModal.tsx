'use client';

interface ProPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

const REPO_URL =
  process.env.NEXT_PUBLIC_GITHUB_REPO_URL || 'https://github.com/howell623-lang/ModelPulse';
const RELEASES_URL = `${REPO_URL.replace(/\/$/, '')}/releases/latest`;

export function ProPreviewModal({ open, onClose }: ProPreviewModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="桌面端与 Pro 版下载"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              macOS 13+ · 已发布
            </span>
            <h2 className="mt-1.5 text-base font-semibold text-slate-900">
              ModelPulse 桌面菜单栏版（macOS）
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
              顶部菜单栏状态色点 + 实时拥堵数字（0-35 绿 / 36-70 橙 / 71-100 红），支持开机自启与原生降级通知。
            </p>
          </div>
          <div className="rounded-xl border border-slate-900/15 bg-slate-900 p-3 text-slate-200">
            <div className="font-semibold text-white">桌面 Pro 能力（可本地体验）</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>无赞助位 + 解锁全量订阅模型</li>
              <li>
                <strong className="text-white">一键切换 Agent 模型</strong>：内置本地 JSON / CLI 快捷模板，点击绿灯模型自动切换或直达网页。
              </li>
            </ul>
          </div>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            首次打开提示未公证时：右键点击 <code className="font-mono">ModelPulse.app</code> 选择“打开”，或执行{' '}
            <code className="font-mono">xattr -cr /Applications/ModelPulse.app</code>。
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
          >
            下载 macOS 菜单栏版 (GitHub Releases) →
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
