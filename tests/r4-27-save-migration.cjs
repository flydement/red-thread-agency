'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8768/';
const executablePath = process.env.CHROME_BIN || undefined;

(async () => {
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(`${baseUrl}?save=practice`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.GameEngine?.savePayload && window.R4Save?.preflight));

    const res = await page.evaluate(() => {
      const S = window.R4Save;
      const base = window.GameEngine.savePayload();

      // 1. Legacy v0 save migrated twice must be identical (idempotent) and preserve unknown fields & huge BigInt strings
      const big = '987654321098765432109876543210';
      const legacy = JSON.parse(JSON.stringify(base));
      delete legacy.saveSchemaVersion;
      legacy.customUnknownField = { keep: true };
      legacy.m36Experience = { 'p:test_big': { actual335: big, details386: { groups: '2', largeSessions: '2' } } };
      const m1 = S.migrate(legacy);
      const m2 = S.migrate(m1.data);

      // Exercise migration with an isolated slot and simulated storage faults.
      const key = 'test-r445-slot', backupKey = 'red_thread_agency_a5_premigrate_v1:practice';
      const raw = JSON.stringify(base);
      let applied = 0;
      const target = {
        saveSlot:'practice', currentSaveKey:()=>key, isSandbox:()=>true,
        applyCheckedSave(){ applied++; return {ok:true}; }
      };
      const {getItem,setItem} = Storage.prototype;
      function fault(mode) {
        localStorage.setItem(key,raw);
        localStorage.removeItem(backupKey);
        let reads = 0;
        try {
          Storage.prototype.getItem = function(k) {
            if(k===key && mode==='read') throw new Error('read blocked');
            if(k===key && mode==='race' && ++reads===2) setItem.call(this,key,'newer');
            return getItem.call(this,k);
          };
          Storage.prototype.setItem = function(k,v) {
            if(k===backupKey && mode==='quota') throw new DOMException('full','QuotaExceededError');
            if(k===backupKey && mode==='drop') return;
            setItem.call(this,k,v);
          };
          const result = S.importSave(target,legacy);
          return result.code===(mode==='race'?'slot_changed':'backup_failed') &&
            getItem.call(localStorage,key)===(mode==='race'?'newer':raw) && applied===0;
        } finally {
          Object.assign(Storage.prototype,{getItem,setItem});
        }
      }
      const protectedSlot = ['read','quota','drop','race'].every(fault);

      // 2. Corrupted JSON rejected
      const corrupt = S.preflight('{not-json');

      // 3. Negative counter rejected
      const neg = JSON.parse(JSON.stringify(base));
      neg.m36Experience = { 'p:test_neg': { actual335: '-5' } };
      const negCheck = S.preflight(neg);

      // 4. Valid huge BigInt string accepted without precision loss
      const bigCheck = S.preflight(m1.data);

      // 5. Future version rejected read-only
      const future = { ...base, saveSchemaVersion: S.SCHEMA_VERSION + 5 };
      const futCheck = S.preflight(future);

      // 6. Legacy largeSessions NOT split into fabricated 4/5-9/10+ buckets
      const det = m1.data.m36Experience['p:test_big'].details386;

      return {
        protectedSlot,
        idempotent: m1.ok && m2.ok && m1.raw === m2.raw,
        preservedUnknown: m1.data.customUnknownField?.keep === true,
        preservedBig: m1.data.m36Experience['p:test_big'].actual335 === big,
        noFabricatedSplit: det.fourSessions === undefined && det.mediumSessions === undefined && det.tenPlusSessions === undefined && det.largeSessions === '2',
        corruptRejected: corrupt.ok === false && corrupt.code === 'decode_error',
        negRejected: negCheck.ok === false && negCheck.code === 'invalid_counter',
        bigAccepted: bigCheck.ok === true,
        futureReadonly: futCheck.ok === false && futCheck.readonly === true && futCheck.code === 'future_version'
      };
    });

    assert.equal(errors.length, 0, errors.join('; '));
    for (const [k, v] of Object.entries(res)) assert.equal(v, true, `Failed assertion: ${k}`);
    console.log('PASS r4-27-save-migration: idempotent v0->v2, huge BigInt, unknown fields, negative/corrupt/future guards');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
