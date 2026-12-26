'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,710],[390,844],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height}}),errors=[];
      page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(10000);
      await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world);
      const start=await page.evaluate(()=>{
        const e=GameEngine,s=e.state;
        const rows=Array.from({length:150},(_,i)=>({...s.members[i%2],id:'p'+i,name:'会员'+i,age:28+i%10,
          status:'single',gender:i%2?'F':'M',orientation:'hetero',exes:[],needsParentConfirm:false,preferIntl:false,
          isForeign:false,favorsCrossBorderMarriage:false}));
        rows[3].age=17;rows[5].needsParentConfirm=true;rows[7].exes=[{name:'旧友'}];
        rows[9].orientation='same_sex';rows[11].arrested=true;
        s.members=rows;s.friends=[{male:rows[0],female:rows[13]}];s.platonicFriends=[];s.pairBonds={};
        s.selectedMaleId='p0';s.selectedFemaleId='p1';
        s.skills.insight=10;GameUI.matchboardNoExOnly=true;GameUI.setTab('matchboard');
        const rank=(side)=>{
          const it=e.scanTopPairs({fixedSide:side,noExOnly:true});
          let step;do{step=it.next();}while(!step.done);
          return step.value.choices.map(row=>[row.maleId,row.femaleId]);
        };
        const prior=JSON.stringify(s);
        const left=rank('left'),right=rank('right');
        const original=e.evaluatePairPeople;
        let checks=0;
        e.evaluatePairPeople=function(...args){checks++;return original.apply(this,args)};
        rank('right');e.evaluatePairPeople=original;
        return {left,right,unchanged:JSON.stringify(s)===prior,checks};
      });
      assert(start.unchanged);assert(start.checks>0&&start.checks<150,'one pass for right-hand match');
      assert.equal(start.left.length,5);assert.equal(start.right.length,5);
      assert(start.left.every(([a,b])=>a==='p0'&&Number(b.slice(1))>=15));
      assert(start.right.every(([a,b])=>a!=='p0'&&b==='p1'));
      await page.locator('.desk-tabs [data-tab=matchboard]').click();
      const go=side=>page.locator('[data-match-for='+side+']').click();
      const options=page.locator('[data-match-option]'),first=options.first();
      const read=()=>page.evaluate(()=>{
        const s=GameEngine.state;
        return {pair:[s.selectedMaleId,s.selectedFemaleId],money:s.money,dates:s.dating.length,bonds:Object.keys(s.pairBonds).length};
      });
      const initial=await read();
      const fit=await page.locator('.a5-match').evaluate(b=>b.scrollWidth<=b.clientWidth+1&&
        [...b.querySelectorAll('button')].every(btn=>btn.clientWidth+1>=btn.scrollWidth&&btn.getBoundingClientRect().height>=43));
      assert(fit,'controls fit at '+width);
      await go('right');await first.waitFor();assert.equal(await options.count(),5);
      assert.match(await first.innerText(),/眼缘有待了解/);
      await page.locator('[data-standard-modal-close]').click();assert.deepEqual(await read(),initial);
      await go('left');await first.waitFor();
      await page.evaluate(()=>{const e=GameEngine;window.realSave=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};});
      await first.click();assert.deepEqual(await read(),initial,'whole selection rolled back');
      await page.evaluate(()=>{GameEngine.writeLiveSave=window.realSave;});
      await go('left');await first.waitFor();
      await page.evaluate(id=>{GameEngine.state.members.find(p=>p.id===id).needsParentConfirm=true;},start.left[0][1]);
      await first.click();assert.deepEqual(await read(),initial,'stale candidate ignored');
      await go('right');await first.click();
      const after=await read();
      assert.deepEqual(after,{...initial,pair:start.right[0],bonds:initial.bonds+1});
      assert.deepEqual(errors,[]);await page.close();
      console.log('PASS matchboard',width,'fixed side, filters, stale rows, no side effects, save rollback and controls');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
