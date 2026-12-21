'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});p.setDefaultTimeout(12000);
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9469/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,name,gender,status='single')=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),id,name,gender,
    age:31,status,anonymousPreference:true,anonymousWilling:true,relationshipConcern:'easy',orientation:'bi'});
   const a=make('qa-a','当前长名用于测试的主角','F','married'),b=make('qa-b','现在伴侣','M','married'),c=make('qa-c','先前的联系对象','M');
   const d=make('qa-d','尚未沟通过的对象','F'),f=make('qa-f','另一个街坊','F'),g=make('qa-g','另一个已知角色','M');
   e.state.members=[c,d,f,g];e.state.marriages=[{id:'qa-now',male:b,female:a,satisfaction:80,compatibility:80,children:[]}];
   e.state.dating=[];e.state.friends=[];
   e.state.privateCompanionThreads=[
     {id:'qa-old',participantIds:[a.id,c.id],originalPeople:[a,c],intimateCount:9,endedDay:e.state.day,discovered:true,
      originalLinks:[{who:a.id,kind:'dating',id:'qa-old-partner',partner:'qa-ex'}]},
     {id:'qa-zero',participantIds:[a.id,d.id],originalPeople:[a,d],intimateCount:0,originalLinks:[]},
     {id:'qa-current-pair',participantIds:[a.id,b.id],originalPeople:[a,b],intimateCount:3},
     {id:'qa-known',participantIds:[a.id,g.id],originalPeople:[a,g],intimateCount:4,discovered:true,originalLinks:[{who:a.id,partner:b.id,id:'qa-now',kind:'marriages'}]}];
   N2.select(GameUI,a.id);M3Marriage.open(GameUI);
  });
  const form=p.locator('#m341Confession');
  assert.match(await form.innerText(),/已结束 · 私密沟通 9 次.*先前的联系对象/);
  assert.match(await form.innerText(),/私密沟通 0 次.*尚未沟通过的对象/);
  assert.equal(await form.getByText(/另一个已知角色|现在伴侣/).count(),0);
  await form.getByText(/先前的联系对象/).click();
  await form.locator('[data-m3-confess=plain]').click();
  assert.doesNotMatch(await form.innerText(),/先前的联系对象/);
  assert.match(await form.innerText(),/尚未沟通过的对象/);
  assert.deepEqual(await p.evaluate(()=>{
   const e=GameEngine,r=e.state.relationshipDisclosures.find(x=>x.incident==='qa-old');
   return [r.partnerId,r.privateCount139,RelationshipDisclosure.list(e,'qa-b').received.length,RelationshipDisclosure.list(e,'qa-c').received.length,
     e.state.marriages[0].satisfaction,e.state.privateCompanionThreads[0].intimateCount];
  }),['qa-b',9,1,0,80,9]);
  await p.locator('#m3MarriageClose').click();
  await p.evaluate(()=>{GameUI.manageSubTab='anonymous';GameUI.setTab('manage');});
  const roster=p.locator('#anonymousParticipants');
  const picks=roster.locator('[data-anonymous-person]');
  assert.equal(await picks.count(),5);
  assert.equal(await picks.first().isVisible(),false);
  assert.equal(await picks.first().inputValue(),'qa-a');
  assert.equal(await roster.locator('[data-anonymous-person]:visible').count(),4);
  assert.match(await roster.locator('.m3139-current-participant').innerText(),/当前主角/);
  const search=roster.locator('[data-anonymous-query]');
  await search.fill('先前的联系对象');
  assert.match(await roster.locator('[data-anonymous-match-count]').innerText(),/1 位候选同伴/);
  await picks.nth(1).selectOption('qa-c');
  await search.fill('没有这位角色');
  assert.equal(await picks.nth(1).inputValue(),'qa-c');
  await search.fill('');
  await roster.locator('#anonymousAutoSize').selectOption('3');
  await roster.locator('#anonymousAutoMatch').click();
  assert.equal(await picks.first().inputValue(),'qa-a');
  assert.equal(await picks.nth(1).inputValue(),'qa-c');
  assert.equal(await picks.evaluateAll(rows=>rows.filter(e=>e.value).length),3);
  assert.equal(await p.locator('#anonymousWilling').isChecked(),false);
  assert.equal(await roster.locator('.m3141-companion-cards article').count(),2);
  const cards=await roster.locator('.m3141-companion-cards article').evaluateAll(list=>list.map(e=>e.getBoundingClientRect().height));
  assert.ok(Math.abs(cards[0]-cards[1])<1);
  assert.equal(await roster.locator('.m3139-fixed-participant + .m3103-picker-button').count(),0);
  const pickerFold=roster.locator('#anonymousPickerFold');
  await pickerFold.locator(':scope > summary').click();
  assert.equal(await picks.nth(1).isVisible(),false);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.evaluate(()=>GameUI.renderAll());
  assert.equal(await pickerFold.evaluate(e=>e.open),false);
  assert.equal(await picks.nth(1).inputValue(),'qa-c');
  await pickerFold.locator(':scope > summary').click();
  assert.equal(await picks.nth(1).inputValue(),'qa-c');
  const actions=p.locator('[data-anonymous-scene-fold=topicsOpen]'),events=p.locator('[data-anonymous-scene-fold=eventsOpen]');
  assert.equal(await events.evaluate(e=>e.open),false);
  await actions.locator(':scope > summary').click();
  assert.equal(await actions.locator('button:visible').count(),0);
  await events.locator(':scope > summary').click();
  const event=events.locator('[data-anonymous-venue-event]').first();
  await event.click();
  assert.equal(await events.evaluate(e=>e.open),true);
  assert.equal(await actions.evaluate(e=>e.open),false);
  assert.equal(await event.isDisabled(),true);
  const buttons=await events.locator('[data-anonymous-venue-event]').evaluateAll(list=>list.map(e=>e.getBoundingClientRect().height));
  assert.ok(buttons.every(h=>h>=44&&Math.abs(h-buttons[0])<1));
  assert.ok(await roster.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
