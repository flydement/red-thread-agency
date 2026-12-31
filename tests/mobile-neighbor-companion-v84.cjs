const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,740],[390,844],[844,390],[1280,900]]){
   const mobile=width<=520||height<=520;
   const page=await browser.newPage({viewport:{width,height},hasTouch:mobile});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const stylesLoaded=await page.locator('link[href*="styles-ledgers-mobile-v84.css"]').count();
   if(!stylesLoaded)await page.addStyleTag({url:new URL('styles-ledgers-mobile-v84.css',base).href});
   const fixture=await page.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,a=NeighborAffairs,pc=PrivateCompanion;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');c.sandboxStory(e,'family');
    const m=e.state.marriages[0],n=e.state.marriages[1];
    const actor=m.male,neighbor=n.female;
    const outsider=Object.assign(e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),{
      name:'对方长名字AnotherExtremelyLongNameForMobile',gender:'F',age:30,marital:'未婚',status:'single',
      trust:75,privateCompanionIntimacyPreference:true,privateCompanionPreference:true,isUnmarriedPregnant:false
    });
    Object.assign(actor,{name:'发起者很长姓名用于换行测试AAAAAAAAAAAAAAAAAAAA',gender:'M',age:31,
      privateCompanionIntimacyPreference:true,privateCompanionPreference:true,neighborAffairPreference:true,isUnmarriedPregnant:false});
    Object.assign(neighbor,{name:'友邻很长名字用于换行测试BBBBBBBBBBBBBBBBBBBB',gender:'F',age:29,neighborAffairPreference:true,isUnmarriedPregnant:false});
    e.state.members.push(outsider);e.state.money=5000;
    for(let i=0;i<4;i++)assertResult(a.interact(e,actor.id,neighbor.id,'help'));
    for(let i=0;i<6;i++)assertResult(pc.social(e,actor.id,outsider.id,'topic','reconcile'));
    const t=pc.start(e,actor.id,outsider.id,{confirmed:true});assertResult(t);
    e.saveGame();GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
    return {actor:actor.id,other:outsider.id,thread:t.id};
    function assertResult(out){if(!out.ok)throw Error(out.msg);}
   });
   const desk=page.locator('#neighborAffairDesk'),panel=page.locator('#pane-manage');
   const profile=desk.locator('[data-neighbor-affair-thread] .relationship-pair .avatar-thumb');
   const noOverflow=loc=>loc.evaluate(el=>el.scrollWidth<=el.clientWidth+1);
   assert.equal(await profile.count(),2);
   assert(await noOverflow(desk));assert(await noOverflow(panel));
   const neighborJump=desk.locator('#neighborAffairArrangeJump');
   if(mobile){
    assert((await neighborJump.boundingBox()).height>=44);
    assert((await desk.locator('[data-neighbor-filter=all][aria-pressed]').boundingBox()).height>=44);
    await neighborJump.click();
    assert.equal(await desk.locator('#neighborAffairActor').evaluate(el=>el===document.activeElement),true);
   }else assert.equal(await neighborJump.isVisible(),false);
   const detailsButton=desk.locator('[data-neighbor-relationship]').first();
   await detailsButton.click();
   assert(await noOverflow(page.locator('#neighborRelationshipDetail')));
   assert.equal(await page.locator('#neighborRelationshipDetail [data-neighbor-profile] img').count(),2);
   await page.locator('#neighborRelationshipBack').click();

   await page.evaluate(f=>GameUI.showPrivateCompanionDesk({actorId:f.actor,threadId:f.thread}),fixture);
   const companion=page.locator('#privateCompanionDesk');
   const thread=companion.locator('[data-pc-thread-row]');
   assert.equal(await thread.locator('.avatar-thumb').count(),2);
   assert.equal(await thread.locator('[aria-current="true"]').count(),1);
   assert(await noOverflow(companion));assert(await noOverflow(thread));
   const targetSelect=companion.locator('#pcTarget');
   // M3.103: the native <select> is visually replaced by the portrait picker button placed right after it.
   const picker=targetSelect.locator('xpath=following-sibling::button[contains(@class,"m3103-picker-button")][1]');
   const selectBefore=await picker.boundingBox();
   await targetSelect.selectOption(fixture.other);
   const selectAfter=await picker.boundingBox();
   assert.ok(selectAfter.height>=(mobile?44:40),'object chooser keeps tap height');// M3.103 picker shows the full name and may wrap it; the width must not stretch.
   assert.equal(selectAfter.width,selectBefore.width,'long selected names do not stretch the chooser');
   assert.ok(selectAfter.width<=256);
   const pcJump=companion.locator('#pcSelectedJump');
   if(mobile){
    const pairedBounds=await thread.locator('.avatar-thumb').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
    assert(Math.abs(pairedBounds[0].y-pairedBounds[1].y)<10&&pairedBounds[1].left-pairedBounds[0].right<145,'avatars remain adjacent instead of spreading across the landscape pane');
    const filters=await companion.locator('[data-pc-list-mode][aria-pressed]') /* A5.166 KPI strip reuses data-pc-list-mode */.evaluateAll(els=>els.map(el=>({
      top:el.getBoundingClientRect().top,height:el.getBoundingClientRect().height
    })));
    // The chips now carry counts (全部 0, 已结束 1), so on narrow panes four of them may wrap onto two rows; each stays a full tap target.
    assert(filters.every(btn=>btn.height>=44)&&new Set(filters.map(btn=>btn.top)).size<=2,'companion filters stay touch-friendly');
    assert((await pcJump.boundingBox()).height>=44);
    await pcJump.click();
    assert.equal(await companion.locator('#pcSelectedPreview').evaluate(el=>el===document.activeElement),true);
    assert(await noOverflow(companion.locator('#pcSelectedPreview')));
   }else assert.equal(await pcJump.isVisible(),false);
   await companion.locator('#pcSelectedPreview [data-pc-thread]').click();
   await companion.locator('.pc-intimate-box > summary').click();
   await companion.locator('#pcIntimate').click();
   const dialog=page.locator('#pcIntimateDialog');
   assert(await noOverflow(dialog));
   if(mobile)assert((await dialog.locator('[data-pc-intimate-person]').first().boundingBox()).height>=44);
   await dialog.locator('#pcIntimateCancel').click();
   assert.match(await page.locator('#pcHistory').innerText(),/0 次/);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS',width,height,'scoped ledger sizing, paired avatars, long names, focus jumps, cancellation');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
