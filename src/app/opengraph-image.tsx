import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'ModelPulse — Live AI Subscription Speed & Intelligence Monitor';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #0f172a 100%)',
          color: '#f8fafc',
          padding: '64px 72px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '9999px',
                background: '#10b981',
                boxShadow: '0 0 24px rgba(16, 185, 129, 0.7)',
              }}
            />
            <span style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '-0.02em' }}>
              ModelPulse
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '20px',
              color: '#94a3b8',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              borderRadius: '9999px',
              padding: '8px 20px',
            }}
          >
            No Login · No API Key · Open Source
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ fontSize: '60px', fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.03em' }}>
            Real-Time AI Speed & Intelligence Monitor
          </div>
          <div style={{ fontSize: '28px', color: '#cbd5e1', lineHeight: 1.4 }}>
            Intelligence is now a utility like water, power, and air. Know which AI model is smooth,
            throttled, or silently degraded—at a glance.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: 'rgba(16, 185, 129, 0.16)',
              border: '1px solid rgba(16, 185, 129, 0.45)',
              color: '#6ee7b7',
              borderRadius: '14px',
              padding: '12px 22px',
              fontSize: '22px',
              fontWeight: 700,
            }}
          >
            ● Smooth · Load 8% · Normal IQ
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: 'rgba(245, 158, 11, 0.16)',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              color: '#fcd34d',
              borderRadius: '14px',
              padding: '12px 22px',
              fontSize: '22px',
              fontWeight: 700,
            }}
          >
            ● Busy · IQ Risk
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: 'rgba(244, 63, 94, 0.16)',
              border: '1px solid rgba(244, 63, 94, 0.45)',
              color: '#fda4af',
              borderRadius: '14px',
              padding: '12px 22px',
              fontSize: '22px',
              fontWeight: 700,
            }}
          >
            ● Congested · Suspected Drop
          </div>
        </div>
      </div>
    ),
    size,
  );
}
