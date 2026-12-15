import { NextRequest, NextResponse } from 'next/server';
import { MODELS_CONFIG } from '../../../config/models.config.ts';
import { recordCrowdReport } from '../../../lib/crowd-store.ts';
import type { CrowdReportType } from '../../../types/status.ts';

const VALID_MODEL_IDS = new Set(MODELS_CONFIG.map((m) => m.id));

function resolveClientKey(request: NextRequest, deviceId?: string): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  const ip = forwarded || realIp || 'unknown-ip';
  const dev = typeof deviceId === 'string' && deviceId.trim().length > 0 ? deviceId.trim() : 'anon';
  return `${ip}:${dev}`;
}

export async function POST(request: NextRequest) {
  let body: { modelId?: string; deviceId?: string; type?: string } = {};
  try {
    body = (await request.json()) as { modelId?: string; deviceId?: string; type?: string };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const modelId = typeof body.modelId === 'string' ? body.modelId.trim() : '';
  if (!VALID_MODEL_IDS.has(modelId)) {
    return NextResponse.json({ ok: false, error: 'Unknown modelId' }, { status: 400 });
  }

  const reportType: CrowdReportType = body.type === 'degraded' ? 'degraded' : 'slow';
  const clientKey = resolveClientKey(request, body.deviceId);
  const result = recordCrowdReport(modelId, clientKey, reportType);

  if (!result.accepted) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Rate limited: max 1 report per 10 minutes per model',
        retryAfterSec: result.retryAfterSec,
        count15m: result.count15m,
        degradedCount30m: result.degradedCount30m,
      },
      { status: 429 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      modelId,
      type: reportType,
      count15m: result.count15m,
      degradedCount30m: result.degradedCount30m,
    },
    { status: 200 },
  );
}
