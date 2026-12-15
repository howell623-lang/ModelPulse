import { NextRequest, NextResponse } from 'next/server';
import { MODELS_CONFIG } from '../../../config/models.config.ts';
import { verifyLicenseKey } from '../../../lib/license.ts';
import {
  hashLicenseKey,
  readSyncConfig,
  writeSyncConfig,
  type SyncPayload,
} from '../../../lib/sync-store.ts';
import type { Scenario } from '../../../types/status.ts';

const VALID_MODEL_IDS = new Set(MODELS_CONFIG.map((m) => m.id));
const VALID_SCENES = new Set<Scenario>(['general', 'writing', 'coding']);

async function authenticateSync(request: NextRequest): Promise<
  | { ok: true; storageKey: string }
  | { ok: false; response: NextResponse }
> {
  const licenseKey = (request.headers.get('x-license-key') || '').trim();
  if (!licenseKey) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Missing x-license-key header' },
        { status: 401 },
      ),
    };
  }

  const verification = await verifyLicenseKey(licenseKey, 'ModelPulse-Sync');
  if (!verification.body.valid || verification.body.status !== 'active') {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: verification.body.message || 'Invalid license key' },
        { status: 401 },
      ),
    };
  }

  return { ok: true, storageKey: hashLicenseKey(licenseKey) };
}

export async function GET(request: NextRequest) {
  const auth = await authenticateSync(request);
  if (!auth.ok) return auth.response;

  const { storageMode, data } = await readSyncConfig(auth.storageKey);
  return NextResponse.json(
    { ok: true, storageMode, data },
    {
      status: 200,
      headers: { 'X-Sync-Storage': storageMode },
    },
  );
}

export async function PUT(request: NextRequest) {
  const auth = await authenticateSync(request);
  if (!auth.ok) return auth.response;

  let body: Partial<SyncPayload> = {};
  try {
    body = (await request.json()) as Partial<SyncPayload>;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const subscriptions = Array.isArray(body.subscriptions)
    ? body.subscriptions.filter((id): id is string => typeof id === 'string' && VALID_MODEL_IDS.has(id))
    : [];
  if (subscriptions.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'subscriptions must contain at least 1 valid modelId' },
      { status: 400 },
    );
  }

  const scene: Scenario =
    typeof body.scene === 'string' && VALID_SCENES.has(body.scene as Scenario)
      ? (body.scene as Scenario)
      : 'general';

  const activeModelId =
    typeof body.activeModelId === 'string' && VALID_MODEL_IDS.has(body.activeModelId)
      ? body.activeModelId
      : null;

  const updatedAt =
    typeof body.updatedAt === 'number' && Number.isFinite(body.updatedAt) && body.updatedAt > 0
      ? body.updatedAt
      : Date.now();

  const { storageMode, data } = await writeSyncConfig(auth.storageKey, {
    subscriptions,
    scene,
    activeModelId,
    updatedAt,
  });

  return NextResponse.json(
    { ok: true, storageMode, data },
    {
      status: 200,
      headers: { 'X-Sync-Storage': storageMode },
    },
  );
}
