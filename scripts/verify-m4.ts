import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

async function main() {
  console.log('=== ModelPulse M4 macOS Menu Bar Verification ===\n');

  const requiredFiles = [
    'desktop-macos/Package.swift',
    'desktop-macos/Sources/ModelPulseMenuBar/App.swift',
    'desktop-macos/Sources/ModelPulseMenuBar/Models/StatusModels.swift',
    'desktop-macos/Sources/ModelPulseMenuBar/Services/StatusStore.swift',
    'desktop-macos/Sources/ModelPulseMenuBar/Services/SwitchExecutor.swift',
    'desktop-macos/Sources/ModelPulseMenuBar/Services/Notifier.swift',
    'desktop-macos/Sources/ModelPulseMenuBar/Views/PopoverView.swift',
    'desktop-macos/Sources/ModelPulseMenuBar/Views/SettingsView.swift',
  ];

  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing file: ${rel}`);
  }
  console.log(`PASS | SwiftUI Project Files | ${requiredFiles.length} files present`);

  const binPath = path.join(ROOT, 'desktop-macos/.build/debug/ModelPulseMenuBar');
  assert.ok(fs.existsSync(binPath), 'Missing compiled binary: desktop-macos/.build/debug/ModelPulseMenuBar');
  console.log('PASS | Compiled Binary | desktop-macos/.build/debug/ModelPulseMenuBar exists');

  const res = await fetch('https://model-pulse-plum.vercel.app/api/status?scenario=general&region=all');
  assert.equal(res.status, 200);
  const data = (await res.json()) as {
    updatedAt: string;
    ttlSeconds: number;
    scenario: string;
    sponsor?: { enabled: boolean };
    models: Array<{
      id: string;
      shortName: string;
      light: string;
      congestionScore: number;
      speedFeel: string;
      scenarioScores: Record<string, number>;
    }>;
  };
  assert.equal(data.models.length, 10);
  assert.ok(data.sponsor !== undefined);
  assert.ok(['green', 'yellow', 'red'].includes(data.models[0].light));
  console.log(`PASS | Live Production API Contract | 10 models, top=${data.models[0].shortName}(${data.models[0].congestionScore})`);
}

main().catch((err) => {
  console.error('FAIL |', err);
  process.exit(1);
});
