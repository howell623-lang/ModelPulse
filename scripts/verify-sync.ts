import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { verifyLicenseKey } from '../src/lib/license.ts';
import { hashLicenseKey, readSyncConfig, writeSyncConfig } from '../src/lib/sync-store.ts';

const ROOT = process.cwd();

async function main() {
  console.log('=== ModelPulse Sync Verification ===\n');

  // 1. Local License + Sync Store roundtrip
  process.env.MODELPULSE_PRO_TEST_KEYS = 'MP-SYNC-TEST-001';
  const authOk = await verifyLicenseKey('MP-SYNC-TEST-001', 'VerifySync');
  assert.equal(authOk.body.valid, true);

  const authBad = await verifyLicenseKey('INVALID-SYNC-KEY', 'VerifySync');
  assert.equal(authBad.body.valid, false);

  const keyHash = hashLicenseKey('MP-SYNC-TEST-001');
  assert.ok(keyHash.startsWith('mp:sync:'));

  const payload = {
    subscriptions: ['claude', 'gpt', 'deepseek'],
    scene: 'coding' as const,
    activeModelId: 'claude',
    updatedAt: Date.now(),
  };
  const putRes = await writeSyncConfig(keyHash, payload);
  assert.equal(putRes.data.scene, 'coding');
  assert.deepEqual(putRes.data.subscriptions, ['claude', 'gpt', 'deepseek']);

  const getRes = await readSyncConfig(keyHash);
  assert.equal(getRes.data?.activeModelId, 'claude');
  assert.equal(getRes.data?.updatedAt, payload.updatedAt);
  console.log(`PASS | Local Sync Roundtrip | storageMode=${getRes.storageMode}, active=claude`);

  // 2. macOS Info.plist URL scheme check
  const plistPath = path.join(ROOT, 'desktop-macos/dist/ModelPulse.app/Contents/Info.plist');
  const plist = fs.readFileSync(plistPath, 'utf8');
  assert.ok(plist.includes('<string>modelpulse</string>'), 'Missing modelpulse URL scheme in Info.plist');
  console.log('PASS | macOS URL Scheme | modelpulse:// registered in Info.plist');

  // 3. Live Vercel /api/sync 401 guard check
  const liveGetBad = await fetch('https://model-pulse-plum.vercel.app/api/sync', {
    headers: { 'x-license-key': 'INVALID-SYNC-KEY' },
  });
  assert.equal(liveGetBad.status, 401);

  const livePutBad = await fetch('https://model-pulse-plum.vercel.app/api/sync', {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      'x-license-key': 'INVALID-SYNC-KEY',
    },
    body: JSON.stringify(payload),
  });
  assert.equal(livePutBad.status, 401);
  console.log('PASS | Live /api/sync 401 Guard | GET & PUT reject invalid license key with 401');
}

main().catch((err) => {
  console.error('FAIL |', err);
  process.exit(1);
});
