'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('js/r4Health.js','utf8'),ctx);
const pair=(a,b,extras={})=>({male:{id:a},female:{id:b},...extras});
const state={members:[{id:'a'},{id:'b'}],friends:[pair('a','b'),pair('b','a'),pair('x','a'),pair('a','a'),pair('a','b',{archived:true})],dating:[pair('a','b')],marriages:[]};
const before=JSON.stringify(state),r=JSON.parse(JSON.stringify(ctx.window.R4Health.ledgerAudit(state)));
assert.deepEqual(r[0],{key:'friends',active:4,archived:1,invalid:1,duplicate:1,unregistered:1});
assert.equal(r[1].duplicate,0);assert.equal(JSON.stringify(state),before);
console.log('PASS ledger audit is read-only; cross-ledger and archive preserved');
