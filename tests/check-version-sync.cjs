'use strict';
const assert = require('node:assert/strict');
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

console.log(`PASS version sync (${badgeText} / ${mainVer}) and conflict marker check`);
