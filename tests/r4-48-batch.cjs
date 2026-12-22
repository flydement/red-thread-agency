'use strict';
const assert = require('node:assert/strict');
global.window = {};
require('../js/r4Tx.js');
const tx = window.R4Tx;
for (const mode of ['missing','false','undefined','object','throw','notify','ok']) {
  const p = {balance:100};
  let disk=100, restores=0, writes=0;
  const out=tx.runBatch('sample',{
    snapshotTargets:[[p,['balance','used']]],
    apply(){p.balance-=10; p.used=true; return {ok:true};},
    save:mode==='missing'?undefined:()=>{
      writes++;
      if(mode==='throw') throw Error('quota');
      if(mode==='object') return {ok:false};
      if(mode==='undefined') return;
      if(mode==='false') return false;
      disk=p.balance;
      return true;
    },
    onRollback(){restores++;},
    onCommit(){if(mode==='notify') throw Error('render');}
  });
  const committed=['notify','ok'].includes(mode);
  assert.equal(out.ok,committed,mode);
  assert.equal(p.balance,disk);
  assert.equal(disk,committed?90:100);
  assert.equal(Object.hasOwn(p,'used'),committed);
  assert.equal(restores,committed||mode==='missing'?0:1);
  assert.equal(writes,mode==='missing'?0:1);
  assert.equal(tx.isLocked('batch:sample'),false);
  if(mode==='notify') assert.equal(out.code,'post_commit_error');
}
console.log('PASS synchronous save contract, failed writes and post-commit errors');
