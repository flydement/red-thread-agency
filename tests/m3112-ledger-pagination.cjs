'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
 const p=await b.newPage();
 await p.setContent('<style>.m3112-ledger-hidden{display:none!important}</style><div id="deskBody"></div>');
 await p.evaluate(()=>{window.GameUI={activeTab:'manage',manageSubTab:'friends'};window.GameEngine={state:{}};window.role='';window.N2={selectedId:()=>window.role};});
 await p.addScriptTag({path:path.join(__dirname,'../js/m3112LedgerPages.js')});
 for(const [tab,tag,wrap] of [
  ['friends','<article data-friend-card>记录</article>',''],['dating','<article data-dating-card>记录</article>',''],
  ['married','<article class="dating-card"><span data-mar-profile>记录</span></article>',''],
  ['neighbors','<article data-neighbor-affair-thread>记录</article>','<div id="neighborAffairResults">'],
  ['private-companion','<article data-pc-thread-row>记录</article>','<div class="pc-thread-list">'],
  ['monastic','<article data-monastic-row>记录</article>','<div class="monastic-records">'],
  ['outside','<article class="relationship-case">记录</article>','<div id="officeResults"><section class="relationship-group">'],
  ['anonymous','<button data-anonymous-completed-friend>记录</button>','<div id="anonymousCompletedFriends">'],
  ['inbox','<article class="task-list-row">记录</article>','<section id="county-inbox"><div class="county-grid">']]){
   await p.evaluate(([tab,tag,wrap])=>{GameUI.manageSubTab=tab;document.getElementById('deskBody').innerHTML=wrap+tag.repeat(12);},[tab,tag,wrap]);
   await p.locator('.m3112-ledger-pager').waitFor();
   assert.equal(await p.locator('.m3112-ledger-hidden').count(),7);
   await p.locator('[data-ledger-step="1"]').click();
   await p.locator('[data-ledger-step="1"]').click();
   assert.equal(await p.locator('.m3112-ledger-hidden').count(),10);
   assert.match(await p.locator('.m3112-ledger-pager').innerText(),/共 12 条/);
  }
 await p.evaluate(()=>{role='person';document.getElementById('deskBody').append(document.createElement('i'));});
 assert.equal(await p.locator('.m3112-ledger-pager').count(),0);
 assert.equal(await p.locator('.m3112-ledger-hidden').count(),0);
 console.log('PASS: office ledgers paginate and personal views stay separate');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
