const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
   const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.error(e.stack);});
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8974');
   const build = await p.locator('script[src^="js/main.js?"]').getAttribute('src');
   // js/main.js: numeric builds show "v<id>", preview builds (r…/a…) show "<ID> 预览".
   const release=new URLSearchParams(build.split('?')[1]).get('v');
   assert.equal(await p.locator('#gameVersion').textContent(),/^\d/.test(release)?'v'+release:release.toUpperCase()+' 预览');
   const fixture=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=s.marriages[0];Object.assign(m.male,{name:'已婚测试主角',age:33});
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
      name,gender,age:29,marital:'未婚',status:'single',isUnmarriedPregnant:false});
    const single=mk('单身旅客','F'),third=mk('山间客人','M');
    s.members.push(single,third);s.money=0;e.saveGame();GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
    return {married:m.male.id,single:single.id,third:third.id};
   });
   const sel=p.locator('[data-anonymous-person]');
   const opt=(i,id)=>sel.nth(i).locator(`option[value="${id}"]`);
   // The picker now groups options under 单身/已婚/其他关系 optgroups; each option shows name, gender and age.
   const group=o=>o.evaluate(el=>[el.closest('optgroup')?.label,el.dataset.personStatus]);
   assert.match(await opt(0,fixture.married).textContent(),/已婚测试主角.*33 岁/);
   assert.deepEqual(await group(opt(0,fixture.married)),['已婚','married']);
   assert.match(await opt(0,fixture.single).textContent(),/单身旅客.*29 岁/);
   assert.deepEqual(await group(opt(0,fixture.single)),['单身','single']);
   await p.locator('[data-anonymous-filter=married]').click();
   assert.equal(await opt(0,fixture.single).evaluate(e=>e.hidden),true);
   await sel.nth(0).selectOption(fixture.married);
   await p.locator('[data-anonymous-filter=single]').click();
   assert.equal(await opt(0,fixture.married).evaluate(e=>e.hidden),false);
   await sel.nth(1).selectOption(fixture.single);
   await sel.nth(2).selectOption(fixture.third);
   const cards=p.locator('.anonymous-person-card');
   assert.equal(await cards.count(),3);
   const b0=await cards.nth(0).boundingBox(),b1=await cards.nth(1).boundingBox(),b2=await cards.nth(2).boundingBox();
   assert.ok(Math.abs(b0.y-b1.y)<1&&b1.x>b0.x&&b2.y>b0.y);
   const actor=id=>p.locator(`[data-anonymous-scene-person="${id}"]`);
   const lead=id=>p.locator(`[data-anonymous-lead="${id}"]`);
   const stage=p.locator('#anonymousVenueMap'),menu=p.locator('#anonymousVenueSelect');
   assert.equal(await menu.locator('option').count(),10);
   assert.equal(await p.locator('#anonymousPickerCount').textContent(),'3/5');
   const jump=id=>p.locator(`[data-anonymous-jump="${id}"]`);
   await p.locator('#anonymousVenueSection summary').click();
   await jump('anonymousVenueSection').click();
   assert.equal(await p.locator('#anonymousVenueSection').evaluate(el=>el.open),true);
   assert.equal(await p.locator('#anonymousVenueSection summary').evaluate(el=>el===document.activeElement),true);
   await jump('anonymousEnrollment').click();
   assert.equal(await p.locator('#anonymousEnrollment').evaluate(el=>el===document.activeElement),true);
   await jump('anonymousParticipants').click();
   assert.equal(await p.locator('#anonymousParticipants').evaluate(el=>el===document.activeElement),true);
   if(width<=540){
    // M3.103: each participant <select> is visually replaced by the portrait picker button placed right after it.
    const trigger=i=>sel.nth(i).locator('xpath=following-sibling::button[contains(@class,"m3103-picker-button")][1]');
    const [first,second]=await Promise.all([trigger(0).boundingBox(),trigger(1).boundingBox()]);
    assert.ok(Math.abs(first.y-second.y)<1&&second.x>first.x&&first.height>=44&&second.height>=44);
    assert.ok(await p.locator('.anonymous-desk').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   }

   await lead(fixture.married).click();
   assert.match(await p.locator('#anonymousVenueIdentity').textContent(),/当前扮演：已婚测试主角/);
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   const cell=Number(await actor(fixture.married).getAttribute('data-scene-cell'));
   await stage.locator(`[data-venue-cell="${cell+1}"]`).click();
   assert.equal(await actor(fixture.married).getAttribute('data-scene-cell'),String(cell+1));
   assert.match(await actor(fixture.married).locator('.anonymous-scene-nameplate').textContent(),/已婚测试主角/);
   assert.equal(await actor(fixture.married).locator('.anonymous-scene-avatar :is(svg,img)').count()>0,true);
   assert.equal(await p.locator('#anonymousSceneMove,[data-venue-step]').count(),0);
   await stage.locator('[data-venue-cell="0"]').click();
   assert.equal(await actor(fixture.married).getAttribute('data-scene-cell'),String(cell+1));
   assert.match(await p.locator('#anonymousVenueNotice').textContent(),/不能通过|不可走/);
   await actor(fixture.single).click();
   const meet=p.locator('#anonymousEncounter');
   assert.match(await meet.innerText(),/与 单身旅客 互动/);
   const compact=width<=620||(width<=950&&height<=520);
   const eventSection=meet.locator('.anonymous-encounter-events');
   const back=meet.locator('#anonymousEncounterBack');
   assert.equal(await eventSection.evaluate(el=>el.open),!compact);
   assert.equal(await back.isVisible(),true);
   assert.equal(await meet.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(compact){
    const before=(await back.boundingBox()).y;
    assert.ok(before>=0&&before+44<=height);
    for(const button of await meet.locator('.anonymous-encounter-controls button,[data-scene-encounter-topic]').all())
     assert.ok((await button.boundingBox()).height>=44);
    await eventSection.locator('summary').click();
    await meet.locator('.anonymous-encounter-body').evaluate(el=>el.scrollTop=el.scrollHeight);
    assert.ok(Math.abs((await back.boundingBox()).y-before)<2 || (await back.boundingBox()).y+44<=height,'footer remains within the viewport with activities open');
    await eventSection.locator('summary').click();
   }
   assert.match(await p.locator('#anonymousVenueIdentity').textContent(),/当前扮演：已婚测试主角/);
   await meet.locator('[data-scene-encounter-topic=greeting]').click();
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   assert.match(await p.locator('#anonymousVenueRapport').textContent(),/20\/100/);
   await actor(fixture.single).click();
   await meet.locator('#anonymousEncounterSwitch').click();
   assert.match(await p.locator('#anonymousVenueIdentity').textContent(),/当前扮演：单身旅客 · 对话对象：已婚测试主角/);
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   await p.locator(`[data-anonymous-profile="${fixture.single}"]`).click();
   assert.equal(await p.locator('#modalOverlay').isVisible(),true);
   await p.getByRole('button',{name:'返回匿名者台账',exact:true}).click();
   await menu.selectOption('courtyard_inn');
   const free=p.locator('[data-anonymous-venue-event=find_a_detail]');
   const paid=p.locator('[data-anonymous-venue-event=packet_picnic]');
   // M3.141 (1602a58): scene activities sit in a fold that starts closed.
   const fold=p.locator('details[data-anonymous-scene-fold=eventsOpen]');
   if(!await fold.evaluate(el=>el.open))await fold.locator('summary').click();
   assert.match(await free.textContent(),/免费/);
   assert.match(await paid.textContent(),/¥18/);
   await free.click();
   assert.equal(await free.isDisabled(),true);
   assert.match(await p.locator('#anonymousVenueRapport').textContent(),/27\/100/);
   await actor(fixture.married).click();
   if(compact)await eventSection.locator('summary').click();
   const eventChoice=meet.locator('[data-scene-encounter-event=packet_picnic]');
   await eventChoice.click();
   assert.match(await meet.locator('#anonymousEncounterFeedback').textContent(),/资金不足/);
   await p.evaluate(()=>{GameEngine.state.money=100;});
   await eventChoice.click();
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   assert.equal(await paid.isDisabled(),true);
   const result=await p.evaluate(()=>({money:GameEngine.state.money,draft:GameEngine.state.anonymousCounts,notes:JSON.stringify(GameEngine.state).includes('补一袋步道零食')}));
   assert.deepEqual(result,{money:82,draft:undefined,notes:false});
   assert.equal(await p.locator('#pane-manage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errs,[]);
   console.log(`PASS ${width}×${height} visible version, filters, 2-up cards, role, avatars, walking, venue and fee rules`);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
