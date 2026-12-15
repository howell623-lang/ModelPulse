import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ModelPulse — AI 订阅实时路况与切换助手',
  description: '极简实时的 AI 订阅路况看板：看清谁畅通、谁拥堵，在你的订阅池内一键决策该用谁。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
