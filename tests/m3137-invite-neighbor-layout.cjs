'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  p.setDefaultTimeout(12000);
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9466/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  const fixture=await p.evaluate(()=>{
   const e=GameEngine,a=NeighborAffairs,c=CountyChronicle;
   e.enterSandbox('fresh');c.setAdults(e,true);for(let i=0;i<4;i++)c.sandboxStory(e,'family');
   for(const m of e.state.marriages.slice(0,4))for(const q of [m.male,m.female]){
    q.age=30;q.trust=60;q.neighborAffairPreference=true;q.countyHouseholdPressure=false;
   }
   const pair=(i)=>{const from=e.state.marriages[i*2].male,to=e.state.marriages[i*2+1].female;
    for(let n=0;n<4;n++)if(!a.interact(e,from.id,to.id,'help').ok)throw Error('seed contact');
    const t=a.snapshot(e).threads.at(-1);
    if(!a.start(e,t.id,()=>0).ok)throw Error('seed relation');
    return {id:t.id,actor:from.id};
   };
   const active=pair(0),ended=pair(1);
   if(!a.end(e,ended.id,ended.actor).ok)throw Error('seed closed');
   N2.select(GameUI,active.actor);M3PartnerInvites.open(GameUI);
   return {active,ended};
  });
  const sheet=p.locator('#modalSheet'),invite=p.locator('#m34PartnerInvite'),head=invite.locator('header');
  const radio=invite.locator('[name=m318Option-outing][value=revisit]');
  await radio.check();assert.match(await invite.locator('#m352OutingQuote').innerText(),/契合度最多 \+3/);
  assert.equal(await invite.locator('select#m318Option-outing').count(),0);
  const send=invite.locator('[data-m34-act=send][data-m34-kind=outing]'),same=invite.locator('[data-m352-inperson=outing]');
  const [sx,sy]=await Promise.all([send.boundingBox(),same.boundingBox()]);
  assert.ok(Math.abs(sx.width-sy.width)<1&&Math.abs(sx.y-sy.y)<1);
  await sheet.evaluate(e=>e.scrollTop=500);
  assert.ok(await head.evaluate(e=>Math.abs(e.getBoundingClientRect().top-e.closest('#modalSheet').getBoundingClientRect().top)<4));
  await same.click();assert.equal(await p.locator('#m352InPerson input:checked').count(),0);
  await p.locator('[data-m352-back]').click();assert.equal(await radio.isChecked(),true);
  await invite.locator('#m34InviteClose').click();
  await p.evaluate(()=>{N2.select(GameUI,'');GameUI.manageSubTab='neighbors';GameUI.setTab('manage');});
  const desk=p.locator('#neighborAffairDesk'),chip=key=>desk.locator('[data-neighbor-filter='+key+'][aria-pressed]'); // A5.166 (69fd478) KPI strip reuses data-neighbor-filter
  assert.equal(await chip('all').innerText(),'全部 1');
  assert.equal(await chip('ended').innerText(),'已结案 1');
  assert.equal(await desk.locator('[data-neighbor-affair-thread="'+fixture.ended.id+'"]').count(),0);
  await chip('ended').click();
  assert.equal(await desk.locator('[data-neighbor-affair-thread="'+fixture.ended.id+'"]').count(),1);
  await chip('all').click();
  await desk.locator('[data-neighbor-relationship="'+fixture.active.id+'"]').click();
  const detail=p.locator('#neighborRelationshipDetail'),history=detail.locator('#neighborHistoryFold');
  assert.equal(await history.evaluate(e=>e.open),false);await history.locator('summary').click();
  assert.ok(await history.locator('li:visible').count()>0);
  const [s,o]=await Promise.all([detail.locator('#neighborSafeCount').boundingBox(),detail.locator('#neighborOrdinaryCount').boundingBox()]);
  assert.equal(s.y,o.y);
  const deep=detail.locator('[data-neighbor-extra=deep]');await deep.locator(':scope > summary').click();
  await sheet.evaluate(e=>e.scrollTop=650);
  assert.ok(await detail.locator('header').evaluate(e=>Math.abs(e.getBoundingClientRect().top-e.closest('#modalSheet').getBoundingClientRect().top)<4));
  assert.ok(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await detail.locator('#neighborRelationshipBack').click();
  assert.equal(await detail.isVisible(),false);
  await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
