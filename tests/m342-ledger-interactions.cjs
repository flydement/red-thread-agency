'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}), errors=[];
   p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9349/M3/',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.male.name='台账所属方';m.male.age=32;m.female.age=31;
    const fresh=(id,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id,name,age:27});
    const third=fresh('m342-third','台账第三者'),stranger=fresh('m342-other','台账旁观者');
    m.outsideRelations=[{id:'m342-pair',lead:'male',state:'hidden',person:third,affection:60,exposureRisk:50,interactionCount:0}];
    e.state.members.push(stranger);N2.profile(third.id).personalBalance=100;N2.profile(m.male.id).personalBalance=2000;e.state.money=9000;
    e.saveGame();GameUI.manageSubTab='outside';GameUI.setTab('manage');
    return {lead:m.male.id,third:third.id,stranger:stranger.id};
   });
   const desk=p.locator('#relationshipDesk'),panel=p.locator('#m342ThirdInteraction'),entry=desk.locator('[data-m342-office-play=m342-pair]');
   await entry.click();
   assert.equal(await p.evaluate(()=>N2.actor()),null);
   await p.locator(`#m342ThirdRole [data-m342-office-role="${ids.third}"]`).click();
   assert.equal(await p.evaluate(()=>N2.actor().id),ids.third);
   assert.match(await panel.innerText(),/收取维持费/);
   await panel.locator('[data-n2-tp-act=maintain]').click();
   assert.deepEqual(await p.evaluate(ids=>[N2.balance(ids.lead,'personal'),N2.balance(ids.third,'personal'),GameEngine.state.money],ids),[1200,900,9000]);
   assert.match(await panel.getByRole('status').innerText(),/已收到/);
   await panel.locator('[data-n2-tp-act=quick]').click();
   assert.match(await panel.innerText(),/互动 1 次/);
   await panel.getByRole('button',{name:'返回台账'}).click();
   assert.match(await desk.innerText(),/互动 1 次/);
   assert.match(await desk.locator('#officeCount').innerText(),/1 段／共 1 段/);
   await desk.locator('[data-office-case=m342-pair]').click();
   await p.locator('#m342OfficeCasePlay').click();assert.equal(await panel.count(),1);
   await panel.getByRole('button',{name:'返回台账'}).click();
   assert.equal(await p.locator('#officePerson').count(),1);
   await p.locator('#officeClose').click();
   await p.evaluate(ids=>{N2.select(GameUI,ids.stranger);GameUI.manageSubTab='outside';GameUI.setTab('manage');},ids);
   assert.equal(await entry.count(),0);assert.match(await desk.locator('#officeCount').innerText(),/0 段／共 0 段/);
   await desk.locator('#officeScope').selectOption('all');
   await desk.locator('#officeSearch').fill('台账第三者');
   assert.equal(await desk.locator('[data-office-case=m342-pair]').count(),0);
   assert(await desk.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   await p.locator('[data-msub=anonymous]').click();
   const anon=p.locator('.m342-anonymous-desk');
   assert.equal(await anon.getByRole('heading',{name:'匿名者台账'}).count(),1);
   const first=anon.locator('[data-anonymous-person]').nth(1);
   await first.selectOption(ids.lead);
   assert.equal(await anon.locator('#anonymousSelected .anonymous-selected-card').count()||await anon.locator('#anonymousSelected article').count(),2);
   await anon.locator('[data-anonymous-jump=anonymousEnrollment]').click();
   assert.equal(await anon.locator('#anonymousEnrollment').evaluate(el=>document.activeElement===el),true);
   assert.equal(await anon.locator('#anonymousEnrollment details.m342-detail').evaluate(el=>el.open),false);
   assert(await anon.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   assert.deepEqual(errors,[]);console.log('PASS',width,height,'ledger interaction, wallet, role boundary, anonymous layout');await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
