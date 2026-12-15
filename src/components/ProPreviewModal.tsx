'use client';

import { useState } from 'react';

interface ProPreviewModalProps {
  open: boolean;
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

  const handleActivate = async () => {
    const trimmed = licenseInput.trim();
    if (!trimmed) {
      setVerifyMsg('请输入有效的 Pro 激活码');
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
        setVerifyMsg('已激活，正在与桌面端云端同步');
        onLicenseActivated(trimmed);
      } else {
        setVerifyMsg(json.message || '激活码无效或已过期');
      }
    } catch {
      setVerifyMsg('网络异常，请稍后重试');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="桌面端与 Pro 版下载"
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex shrink-0 items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              macOS 13+ · v0.2.0
            </span>
            <h2 className="mt-1.5 text-base font-semibold text-slate-900">
              ModelPulse 桌面菜单栏版（Free / Pro）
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

        <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1 text-xs leading-relaxed text-slate-600">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="font-semibold text-slate-900">桌面免费版（Free）</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>顶部菜单栏实时状态圆点 + 弹出卡片查看拥堵评分</li>
              <li>最多订阅 3 个常用模型，5 分钟自动刷新，支持众包“很卡”上报</li>
              <li>底部展示单行原生赞助位</li>
            </ul>
          </div>
          <div className="rounded-xl border border-slate-900/15 bg-slate-900 p-3 text-slate-200">
            <div className="font-semibold text-white">桌面 Pro 版（License 激活）</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>顶部菜单栏常驻「圆点 + 拥堵数字」，1 分钟高频刷新，不限订阅模型数</li>
              <li>双向 macOS 原生通知（拥堵提醒切走 + 恢复绿灯提醒切回）</li>
              <li>12 小时双时区潮汐错峰参考 + 自动隐藏底部赞助条</li>
              <li>
                <strong className="text-white">一键切换 Agent 模型</strong>：执行本地 CLI / JSON 脚本或直达网页
              </li>
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">Pro 激活码云端同步</span>
              {proLicenseKey && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  已激活 · {maskKey(proLicenseKey)}
                </span>
              )}
            </div>
            {proLicenseKey ? (
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600">
                  订阅池、场景与“我正在用”已开启云端自动同步
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onLicenseDeactivated();
                    setVerifyMsg('已退出 Pro 同步');
                  }}
                  className="shrink-0 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-50"
                >
                  退出激活
                </button>
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  value={licenseInput}
                  onChange={(e) => setLicenseInput(e.target.value)}
                  placeholder="输入 Pro License Key"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => void handleActivate()}
                  className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {verifying ? '验证中...' : '激活同步'}
                </button>
              </div>
            )}
            {verifyMsg && (
              <p className="mt-1.5 text-[11px] text-slate-600">{verifyMsg}</p>
            )}
          </div>

          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            首次打开提示未公证时：右键点击 <code className="font-mono">ModelPulse.app</code> 选择“打开”，或执行{' '}
            <code className="font-mono">xattr -cr /Applications/ModelPulse.app</code>。
          </p>
          {checkoutHint && (
            <p className="rounded-lg bg-slate-100 px-3 py-2 text-[11px] text-slate-700">
              即将开放购买，敬请期待（支持内测激活码提前在桌面端设置页激活体验）。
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
            下载 macOS 免费版 →
          </a>
          {CHECKOUT_URL ? (
            <a
              href={CHECKOUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              购买 Pro 激活码 →
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setCheckoutHint(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              购买 Pro 激活码
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
