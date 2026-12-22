'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const r4mjs = fs.readFileSync(path.join(root, 'js/r4.mjs'), 'utf8');

const badgeMatch = html.match(/id="gameVersion"[^>]*>([^<]+)</);
assert(badgeMatch, 'Missing #gameVersion in index.html');
const badgeText = badgeMatch[1].trim();

const mainSrcMatch = html.match(/<script\s+src="js\/main\.js\?v=([^"]+)"><\/script>/);
assert(mainSrcMatch, 'Missing main.js cache version in index.html');
const mainVer = mainSrcMatch[1].trim();

const r4Versions = [...r4mjs.matchAll(/version:\s*'([^']+)'|get version\(\)\s*\{\s*return\s*'([^']+)'/g)]
  .map(m => m[1] || m[2]);
assert(r4Versions.length >= 2, 'Expected both getR4() and R4.version in js/r4.mjs');
for (const v of r4Versions) {
  assert.equal(v, mainVer, `js/r4.mjs version (${v}) does not match main.js?v=${mainVer}`);
}

const expectedBadge = `${mainVer.toUpperCase()} 预览`;
assert.equal(badgeText, expectedBadge, `#gameVersion (${badgeText}) does not match expected (${expectedBadge})`);

const dirs = ['index.html', 'js', 'tests'];
const markerRe = /^(<{7}|={7}|>{7})(\s|$)/m;
function scan(p) {
  const full = path.join(root, p);
  const stat = fs.statSync(full);
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(full)) scan(path.join(p, entry));
    return;
  }
  if (!/\.(html|js|mjs|cjs|css|sh)$/.test(p)) return;
  const content = fs.readFileSync(full, 'utf8');
  assert(!markerRe.test(content), `Conflict marker found in ${p}`);
}
for (const target of dirs) scan(target);

// For CI and explicit comparisons, never silently skip a missing baseline.
// Asset diff check: any local JS/CSS modified since baseline must change its ?v= parameter.
function parseAssets(source) {
  const map = new Map();
  for (const m of source.matchAll(/(?:src|href)="((?:js|styles)[^"?#]+)(?:\?v=([^"#]+))?"/g)) {
    map.set(m[1], m[2] || '');
  }
  return map;
}

const cliBaseline = process.argv.find(a => a.startsWith('--baseline='))?.slice('--baseline='.length);
const baseline = cliBaseline || process.env.R4_CACHE_BASELINE || 'cb4c6a2';
let baselineAvailable = false;
try {
  execFileSync('git', ['cat-file', '-e', `${baseline}^{commit}`], { cwd: root, stdio: 'ignore' });
  baselineAvailable = true;
} catch {
  if (cliBaseline || process.env.R4_CACHE_BASELINE || process.env.GITHUB_ACTIONS === 'true') {
    throw new Error(`Missing required cache baseline ${baseline}. Fetch the comparison commit before testing.`);
  }
  console.log(`NOTE cache baseline (${baseline}) not present in this clone; skipping asset diff check`);
}

if (baselineAvailable) {
  const oldHtml = execFileSync('git', ['show', `${baseline}:index.html`], { cwd: root, encoding: 'utf8' });
  const oldAssets = parseAssets(oldHtml);
  const newAssets = parseAssets(html);
  const stale = [];
  for (const [asset, newVer] of newAssets.entries()) {
    const oldVer = oldAssets.get(asset);
    const full = path.join(root, asset);
    assert(fs.existsSync(full), `Missing local asset: ${asset}`);
    if (!oldAssets.has(asset)) continue;
    const oldBlob = execFileSync('git', ['rev-parse', `${baseline}:${asset}`], { cwd: root, encoding: 'utf8' }).trim();
    const curBlob = execFileSync('git', ['hash-object', asset], { cwd: root, encoding: 'utf8' }).trim();
    if (oldBlob !== curBlob && oldVer === newVer) {
      stale.push(`${asset} (stuck at ?v=${newVer})`);
    }
  }
  assert.equal(stale.length, 0, `Stale cache keys for modified assets vs ${baseline}:\n  ${stale.join('\n  ')}`);
}

console.log(`PASS version sync (${badgeText} / ${mainVer}), conflict markers${baselineAvailable ? `, and cache keys vs ${baseline}` : ''}`);
