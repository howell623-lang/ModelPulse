import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { verifyLicenseKey } from '../src/lib/license.ts';

const ROOT = process.cwd();

async function main() {
  console.log('=== ModelPulse M8 Commercialization & Release Verification ===\n');

  // 1. Local license verification test with test keys
  process.env.MODELPULSE_PRO_TEST_KEYS = 'MP-TEST-2026,MP-FOUNDER-001';

  const validRes = await verifyLicenseKey('MP-TEST-2026', 'TestMac');
  assert.equal(validRes.statusCode, 200);
  assert.equal(validRes.body.valid, true);
  assert.equal(validRes.body.status, 'active');
  console.log('PASS | Local /api/license/verify (test key) | valid=true, status=active');

  const invalidRes = await verifyLicenseKey('INVALID-KEY-999', 'TestMac');
  assert.equal(invalidRes.statusCode, 200);
  assert.equal(invalidRes.body.valid, false);
  assert.equal(invalidRes.body.status, 'invalid');
  console.log('PASS | Local /api/license/verify (invalid key) | valid=false, status=invalid');

  const emptyRes = await verifyLicenseKey('');
  assert.equal(emptyRes.statusCode, 400);
  console.log('PASS | Local /api/license/verify (empty key) | HTTP 400 rejected');

  // 2. Web ProPreviewModal & .env.example check
  const modalContent = fs.readFileSync(path.join(ROOT, 'src/components/ProPreviewModal.tsx'), 'utf8');
  assert.ok(modalContent.includes('NEXT_PUBLIC_PRO_CHECKOUT_URL'));
  assert.ok(modalContent.includes('v0.2.0'));
  const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  assert.ok(envExample.includes('LEMONSQUEEZY_API_KEY'));
  assert.ok(envExample.includes('MODELPULSE_PRO_TEST_KEYS'));
  console.log('PASS | Web Upgrade Modal & .env.example | Free/Pro & License env vars present');

  // 3. macOS v0.2.0 bundle & zip check
  const plistPath = path.join(ROOT, 'desktop-macos/dist/ModelPulse.app/Contents/Info.plist');
  assert.ok(fs.existsSync(plistPath), 'Missing Info.plist');
  const plist = fs.readFileSync(plistPath, 'utf8');
  assert.ok(plist.includes('<string>0.2.0</string>'), 'Info.plist version is not 0.2.0');
  const zipPath = path.join(ROOT, 'desktop-macos/dist/ModelPulse-macOS.zip');
  assert.ok(fs.existsSync(zipPath), 'Missing ModelPulse-macOS.zip');
  console.log('PASS | macOS v0.2.0 Bundle & Zip | Info.plist=0.2.0 & ModelPulse-macOS.zip present');

  // 4. Live Vercel /api/license/verify check
  const prodRes = await fetch('https://model-pulse-plum.vercel.app/api/license/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ licenseKey: 'INVALID-PROD-CHECK', instanceName: 'VerifyM8' }),
  });
  assert.equal(prodRes.status, 200);
  const prodJson = (await prodRes.json()) as { valid: boolean; status: string };
  assert.equal(prodJson.valid, false);
  assert.equal(prodJson.status, 'invalid');
  console.log('PASS | Live Vercel /api/license/verify | HTTP 200, invalid key rejected');
}

main().catch((err) => {
  console.error('FAIL |', err);
  process.exit(1);
});
