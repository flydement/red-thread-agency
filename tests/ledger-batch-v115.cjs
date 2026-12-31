'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   let dismiss=false;
   p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',d=>dismiss?d.dismiss():d.accept());
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9151',{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const person=(name,gender,extras={})=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),{
      name,gender,age:30,status:'single',orientation:'hetero',needsParentConfirm:false,willingness:85,favorsCrossBorderMarriage:false,
      exes:[],job:'教师',isUnmarriedPregnant:false,...extras
    });
    const pair=(id,extra={})=>({id,male:person(id+'甲','M'),female:person(id+'乙','F'),compatibility:80,...extra});
    e.state.members=[];e.state.marriages=[];
    const conflict=pair('职业冲突',{familiarity:95});conflict.male.job='刑警';conflict.female.job='社团大哥';
      if(!e.isWeddingConflict(conflict.male,conflict.female))throw Error('test job fixture must conflict');
    e.state.friends=[pair('熟悉一',{familiarity:85}),pair('熟悉二',{familiarity:90}),pair('待升温',{familiarity:55}),conflict];
    e.state.dating=[pair('感情足',{affection:85,dates:0}),pair('约会足',{affection:66,dates:2}),
      pair('待变化',{affection:88,dates:1}),pair('感情低',{affection:40,dates:0})];
    e.state.money=500;
    e.saveGame();
    GameUI.manageSubTab='friends';GameUI.setTab('manage');
   });
   const data=()=>p.evaluate(()=>{const s=GameEngine.state;return {
      friends:s.friends.map(f=>[f.id,f.familiarity]),dating:s.dating.map(d=>[d.id,d.affection,d.dates]),
      m:s.marriages.map(r=>[r.male.name,r.forced]),money:s.money,arrests:(s.arrestedList||[]).length
   };});
   const button=p.locator('#ledgerBatchApply'), status=p.locator('#ledgerBatchStatus'), options=p.locator('#ledgerBatchAction');
   const row=name=>p.locator('.ledger-batch-row').filter({hasText:name});
   const before=await data();
   await p.locator('#btnLedgerBatchMarriage').click();
   assert.deepEqual(await data(),before);
   assert.equal(await row('职业冲突').locator('input').isDisabled(),true);
   assert.match(await row('待升温').innerText(),/熟悉度需达到 72/);
   assert.equal(await p.locator('#ledgerBatchRows input:checked').count(),2);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   // R4.40 (1b41a23): only 结束 actions ask for confirmation (in-page dialog); promoting to marriage applies at once.
   await button.click();
   assert.match(await status.innerText(),/完成 2 对，未办理 0 对/);
   assert.equal(await button.isDisabled(),true);
   assert.equal(await p.getByRole('heading',{name:'朋友 · 批量操作'}).isVisible(),true);
   assert.deepEqual((await data()).friends,before.friends.slice(2));
   assert.equal((await data()).arrests,0);
   await p.locator('#ledgerBatchClose').click();
   await p.locator('#btnLedgerBatchActions').click();
   assert.equal(await options.inputValue(),'warm');
   await row('待升温').locator('input').check();
   await button.click();
   assert.ok((await data()).friends[0][1]>55);
   await options.selectOption('dating');
   await row('待升温').locator('input').check();await button.click();
   assert.match(await status.innerText(),/完成 1 对/);
   await options.selectOption('end');
   assert.equal(await button.isDisabled(),true);
   await row('职业冲突').locator('input').check();await button.click();
   await p.locator('#r4ConfirmDialog [data-r4-ok]').click();
   assert.equal((await data()).friends.length,0);
   await p.locator('#ledgerBatchClose').click();
   await p.locator('[data-msub=dating]').click();
   await p.locator('#btnLedgerBatchMarriage').click();
   assert.equal(await p.locator('#ledgerBatchRows input:checked').count(),3);
   await p.evaluate(()=>{GameEngine.state.dating.find(x=>x.id==='待变化').male.willingness=0;});
   await button.click();
   assert.match(await status.innerText(),/完成 2 对，未办理 1 对/);
   assert.match(await p.locator('#ledgerBatchRows').innerText(),/尚未确认意愿或目前不愿推进/);
   assert.equal((await data()).m.length,4);
   assert.ok((await data()).m.every(x=>x[1]===false));
   await options.selectOption('date');
   await p.evaluate(()=>{GameEngine.state.money=61;});
   await p.locator('#ledgerBatchSelectAll').click();
   assert.match(await status.innerText(),/余额不足/);
   assert.equal(await button.isDisabled(),true);
   await p.locator('#ledgerBatchClear').click();
   await row('感情低').locator('input').check();await button.click();
   assert.match(await status.innerText(),/已支出 ¥60/);
   assert.equal((await data()).money,1);
   await options.selectOption('end');
   assert.equal(await button.isDisabled(),true);
   await row('感情低').locator('input').check();await button.click();
   await p.locator('#r4ConfirmDialog [data-r4-ok]').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.members.some(x=>x.name==='感情低甲'&&x.exes.length>0)),true);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal((await data()).m.length,4);
   assert.equal((await data()).dating.length,2);
   assert.equal((await data()).money,1);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'two entry points, conditions, no duplicate apply, paid budget, register or end, save');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
