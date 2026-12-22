'use strict';
// Automatically bump cache keys for local JS/CSS modified relative to a git baseline
// and sync #gameVersion, main.js?v=, js/r4.mjs, and version assertions in tests.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const target = process.argv.find(a => !a.startsWith('--') && a !== process.argv[0] && a !== process.argv[1]);
const baseline = process.argv.find(a => a.startsWith('--baseline='))?.slice('--baseline='.length) || 'cb4c6a2';

if (!target || !/^(r|a)\d+(?:\.\d+)*$/i.test(target)) {
  console.error('Usage: node scripts/bump-assets.cjs <r4.XX|a5.XX> [--baseline=cb4c6a2]');
  process.exit(1);
}
const ver = target.toLowerCase();
const badge = `${ver.toUpperCase()} 预览`;

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const oldHtml = execFileSync('git', ['show', `${baseline}:index.html`], { cwd: root, encoding: 'utf8' });

const parseAssets = src => {
  const map = new Map();
  for (const m of src.matchAll(/(?:src|href)="((?:js|styles)[^"?#]+)(?:\?v=([^"#]+))?"/g)) {
    map.set(m[1], m[2] || '');
  }
  return map;
};

const oldAssets = parseAssets(oldHtml);
const curAssets = parseAssets(html);
const bumped = [];
for (const [asset, curVer] of curAssets.entries()) {
  if (!oldAssets.has(asset)) continue;
  const full = path.join(root, asset);
  if (!fs.existsSync(full)) continue;
  const oldBlob = execFileSync('git', ['rev-parse', `${baseline}:${asset}`], { cwd: root, encoding: 'utf8' }).trim();
  const curBlob = execFileSync('git', ['hash-object', asset], { cwd: root, encoding: 'utf8' }).trim();
  if (oldBlob !== curBlob && oldAssets.get(asset) === curVer) {
    const escaped = asset.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`((?:src|href)="${escaped}\\?v=)[^"#]+(")`);
    if (re.test(html)) {
      html = html.replace(re, `$1${ver}$2`);
      bumped.push(asset);
    }
  }
}

html = html.replace(/(id="gameVersion"[^>]*>)[^<]+(<)/, `$1${badge}$2`);
html = html.replace(/(src="js\/main\.js\?v=)[^"#]+(")/, `$1${ver}$2`);
fs.writeFileSync(path.join(root, 'index.html'), html);

const r4Path = path.join(root, 'js/r4.mjs');
let r4mjs = fs.readFileSync(r4Path, 'utf8');
r4mjs = r4mjs.replace(/version:\s*'[^']+'/g, `version: '${ver}'`).replace(/get version\(\)\s*\{\s*return\s*'[^']+'/g, `get version() { return '${ver}'`);
fs.writeFileSync(r4Path, r4mjs);

for (const rel of ['tests/r4-phase10.cjs', 'tests/r4-cross.cjs']) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, 'utf8').replace(/(version\s*===\s*')(?:r|a)\d+(?:\.\d+)*(')/g, `$1${ver}$2`);
  fs.writeFileSync(p, src);
}

console.log(`Bumped version to ${badge} (${ver}); auto-bumped ${bumped.length} stale asset(s)${bumped.length ? ': ' + bumped.join(', ') : ''}`);
