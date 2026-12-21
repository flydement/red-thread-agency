'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9545/M3/',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
      {name,gender,age:30,status:'single',marital:'未婚',job:'会计',anonymousPreference:true,privateDailyIntimacyPreference:true});
    const a=make('分类甲','F'),b=make('分类乙','M');e.state.members=[a,b];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    e.state.m36Experience={};N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=5000;N2.profile(b.id).personalBalance=5000;GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
    return [a.id,b.id];
   });
   const open=async()=>{
     await p.locator('[data-anonymous-person]').nth(1).selectOption(ids[1]);
     const panel=p.locator('#m398AnonymousTypes [data-m398-activity]');
     await panel.locator('summary').click();
     return panel;
   };
   let panel=await open();
   assert.equal(await panel.locator('.m3104-category-group').count(),2);
   assert.equal(await panel.locator('[data-m398-type]').count(),18);
   assert.equal(await panel.locator('[data-m398-type]:enabled').count(),18);
   const labels=await panel.locator('.m3104-category-card span').allTextContents();
   assert(labels.every(label=>!/[（）]/.test(label)));
   const rules=p.locator('#m398AnonymousTypes .m3104-rules');
   await rules.locator('summary').click();
   assert.match(await rules.innerText(),/不涉及真实动物/);
   assert.match(await rules.innerText(),/已清醒且逐人重新同意/);
   await rules.locator('summary').click();
   await panel.locator('[value=intoxication]').check();
   assert(await panel.locator('[data-m398-sobriety]').isVisible());
   assert.equal(await panel.locator('[data-m398-sober]').count(),2);
   await panel.locator('[value=intoxication]').uncheck();
   const cards=await panel.locator('.m3104-category-card').evaluateAll(xs=>xs.map(x=>{const r=x.getBoundingClientRect();return [r.x,r.y,r.width,r.height,x.scrollWidth,x.clientWidth];}));
   assert(cards[0][0]<cards[1][0]&&cards[0][1]===cards[1][1]);
   assert(cards.every(x=>x[3]>=44&&x[4]<=x[5]+2));
   await panel.locator('[data-m398-all]').click();assert.equal(await panel.locator('[data-m398-type]:checked').count(),18);
   await panel.locator('[data-m398-none]').click();
   await panel.locator('[value=wax]').check();await p.locator('#anonymousWilling').check();
   await p.locator('[data-anonymous-mode=safe]').click();
   assert.deepEqual(await p.evaluate(ids=>ids.map(id=>N2.balance(id,'personal')),ids),[5000,5000]);
   assert(await p.evaluate(ids=>ids.every(id=>M386ExperienceDetails.report(GameEngine,id,M3Experience.summary(GameEngine,id).total).categories.wax===1n),ids));
   await p.evaluate(ids=>{
    const key='p:'+ids[1];GameEngine.state.m36Experience[key].accepted386=['hand'];GameUI.renderAll();
   },ids);
   panel=await open();
   assert.equal(await panel.locator('[data-m398-type]').count(),18);
   assert(await panel.locator('[value=wax]').isEnabled());
   assert.match(await panel.innerText(),/本次勾选不改长期设置/);
   await panel.locator('[data-m398-all]').click();
   assert.equal(await panel.locator('[data-m398-type]:checked').count(),18);
   assert.deepEqual(await p.evaluate(id=>GameEngine.state.m36Experience['p:'+id].accepted386,ids[1]),['hand']);
   await panel.locator('[data-m398-none]').click();
   await panel.locator('[value=wax]').check();await panel.locator('[value=props]').check();
   assert.match(await p.locator('[data-anonymous-mode=paid_safe]').innerText(),/¥900/);
   assert.match(await p.locator('[data-anonymous-mode=risk]').innerText(),/¥900/);
   await p.locator('#anonymousWilling').check();
   await p.locator('[data-anonymous-mode=paid_safe]').click();
   assert.deepEqual(await p.evaluate(ids=>ids.map(id=>N2.balance(id,'personal')),ids),[5900,4100]);
   assert.match(await p.locator('#anonymousFeedback').innerText(),/2 项分类加收 ¥600/);
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'anonymous 18 options, mobile tiles, explicit choice, unchanged prefs and fixed surcharge');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
