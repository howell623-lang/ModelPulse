import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function readText(relPath: string): string {
  const full = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(full), `Missing required file: ${relPath}`);
  const content = fs.readFileSync(full, 'utf8');
  assert.ok(content.trim().length > 0, `Empty required file: ${relPath}`);
  return content;
}

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', '.git', '.build', 'dist', '.vercel'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function main() {
  console.log('=== ModelPulse M3 Open-Source Release Verification ===\n');

  const readmeEn = readText('README.md');
  assert.ok(readmeEn.includes('README_CN.md'), 'README.md missing link to README_CN.md');
  assert.ok(readmeEn.includes('src/config/models.config.ts'), 'README.md missing PR guide for models.config.ts');
  assert.ok(readmeEn.includes('vercel.com/new/clone'), 'README.md missing Vercel deploy button');
  console.log('PASS | README.md | bilingual link, PR guide, Vercel deploy button verified');

  const readmeCn = readText('README_CN.md');
  assert.ok(readmeCn.includes('README.md'), 'README_CN.md missing link to README.md');
  assert.ok(readmeCn.includes('src/config/models.config.ts'), 'README_CN.md missing PR guide for models.config.ts');
  assert.ok(readmeCn.includes('vercel.com/new/clone'), 'README_CN.md missing Vercel deploy button');
  console.log('PASS | README_CN.md | bilingual link, PR guide, Vercel deploy button verified');

  const license = readText('LICENSE');
  assert.ok(license.includes('MIT License'), 'LICENSE must be MIT');
  console.log('PASS | LICENSE | MIT License verified');

  const envExample = readText('.env.example');
  assert.ok(envExample.includes('MODELPULSE_SPONSOR_ENABLED'), '.env.example missing MODELPULSE_SPONSOR_ENABLED');
  console.log('PASS | .env.example | sponsor environment variables documented');

  const gitignore = readText('.gitignore');
  for (const rule of ['node_modules/', '.next/', '.env', '.env.local']) {
    assert.ok(gitignore.includes(rule), `.gitignore missing ${rule}`);
  }
  console.log('PASS | .gitignore | ignores node_modules, .next, .env, .env.local');

  const vercelJson = JSON.parse(readText('vercel.json')) as { framework?: string };
  assert.equal(vercelJson.framework, 'nextjs');
  readText('next.config.ts');
  readText('package.json');
  console.log('PASS | Deployment Config | vercel.json, next.config.ts, package.json verified');

  // Scan repo files for accidental secret tokens
  const secretPatterns = [/\bsk-[A-Za-z0-9]{20,}\b/, /\bAIza[0-9A-Za-z_-]{30,}\b/, /\bghp_[A-Za-z0-9]{20,}\b/];
  const files = walkFiles(ROOT);
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pat of secretPatterns) {
      assert.ok(!pat.test(content), `Potential secret detected in ${path.relative(ROOT, file)}`);
    }
  }
  console.log(`PASS | Secret Scan | scanned ${files.length} files, 0 secrets found`);
}

main();
