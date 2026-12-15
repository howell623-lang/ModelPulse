import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://model-pulse-plum.vercel.app'),
  title: 'ModelPulse — Live AI Speed & Intelligence Monitor',
  description:
    'Login-free, zero-API-key real-time AI traffic & intelligence board. See which model is smooth, throttled, or degraded at a glance.',
  openGraph: {
    title: 'ModelPulse — Live AI Speed & Intelligence Monitor',
    description:
      'Real-time load & intelligence monitoring for Claude, GPT, Gemini, DeepSeek, Kimi, and more. No login, no API key.',
    url: 'https://model-pulse-plum.vercel.app',
    siteName: 'ModelPulse',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ModelPulse — Live AI Speed & Intelligence Monitor',
    description:
      'Intelligence is now a utility like water & electricity. Monitor AI load and degradation risk in real time.',
  },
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
