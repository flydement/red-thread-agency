'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync, spawnSync} = require('node:child_process');

// Keep all deliberate mismatches outside the checkout under test.
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'r4-cache-'));
const write = (file, value) => fs.writeFileSync(path.join(cwd,file),value);
const git = (...args) => execFileSync('git',args,{cwd,stdio:'pipe'});
function check(baseline, expectedError) {
  const result = spawnSync(process.execPath,['tests/check-version-sync.cjs'],{
    cwd, encoding:'utf8', env:{...process.env,R4_CACHE_BASELINE:baseline}
  });
  if (expectedError) {
    assert.notEqual(result.status,0);
    assert.match(result.stderr,expectedError);
  } else assert.equal(result.status,0,result.stderr);
}
try {
  for (const dir of ['js','tests']) fs.mkdirSync(path.join(cwd,dir));
  fs.copyFileSync(path.join(__dirname,'check-version-sync.cjs'),path.join(cwd,'tests/check-version-sync.cjs'));
  const html = '<span id="gameVersion">R4.1 预览</span><script src="js/main.js?v=r4.1"></script><link href="styles.css?v=1">';
  write('index.html',html);
  write('js/main.js','');
  write('js/r4.mjs',"const a={version:'r4.1'}, b={version:'r4.1'};");
  write('styles.css','body{}');
  git('init','-q');
  git('add','.');
  git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','baseline');
  check('HEAD');
  check('missing-ref',/Missing required cache baseline/);
  write('styles.css','body{color:red}');
  check('HEAD',/Stale cache keys.*[\s\S]*styles\.css/);
  write('index.html',html.replace('styles.css?v=1','styles.css?v=2'));
  check('HEAD');
  write('index.html',html + '<script src="js/missing.js?v=1"></script>');
  check('HEAD',/Missing local asset: js\/missing\.js/);
  console.log('PASS cache baseline, stale URL, version change and missing local file');
} finally {
  fs.rmSync(cwd,{recursive:true,force:true});
}
