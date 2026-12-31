const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,740],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(()=>{
    const e=GameEngine,a=NeighborAffairs,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);
    for(let i=0;i<6;i++)c.sandboxStory(e,'family');
    const pairs=[];
    for(let i=0;i<3;i++){
      const from=e.state.marriages[i*2].male,to=e.state.marriages[i*2+1].female;
      Object.assign(from,{name:'街坊男子姓名用于窄屏界面测试'+i,age:30,gender:'M',neighborAffairPreference:true,neighborDivorcePreference:true});
      Object.assign(to,{name:'街坊女子姓名用于窄屏界面测试'+i,age:31,gender:'F',neighborAffairPreference:true,neighborDivorcePreference:true});
      for(let n=0;n<4;n++)if(!a.interact(e,from.id,to.id,'help').ok)throw Error('Seed interact failed');
      const id=a.snapshot(e).threads.at(-1).id;
      if(i>0&&!a.start(e,id,()=>0).ok)throw Error('Seed secret failed');
      if(i===2&&!a.sandboxReveal(e,id).ok)throw Error('Seed exposure failed');
      pairs.push({id,actor:from.id,target:to.id,search:to.name});
    }
    GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
    return pairs;
   });
   const desk=page.locator('#neighborAffairDesk'),filtered=desk.locator('[data-neighbor-affair-thread]');
   // A5.166 (69fd478) added a KPI strip that reuses data-neighbor-filter; the status chips live in .neighbor-affair-filters.
   const chip=key=>desk.locator('.neighbor-affair-filters [data-neighbor-filter="'+key+'"]');
   const card=id=>desk.locator('[data-neighbor-affair-thread="'+id+'"]');
   assert.equal(await filtered.count(),3);
   for(const [k,text] of Object.entries({all:'全部 3',neighbor:'往来中 1',secret:'未曝光 1',exposed:'已曝光 1'}))
    assert.equal(await chip(k).innerText(),text);
   const picker=desk.locator('#neighborAffairActor'),search=desk.locator('#neighborAffairSearch'),target=desk.locator('#neighborAffairTarget');
   await picker.selectOption(fixture[0].actor);
   await search.fill(fixture[0].search);
   await target.selectOption(fixture[0].target);
   await chip('neighbor').click();
   assert.equal(await chip('neighbor').getAttribute('aria-pressed'),'true');
   assert.equal(await chip('neighbor').evaluate(el=>document.activeElement===el),true);
   assert.equal(await filtered.count(),1);
   assert.equal(await target.inputValue(),fixture[0].target);
   const show=id=>card(id).locator('[data-neighbor-relationship]');
   const modal=page.locator('#modalOverlay'),detail=modal.locator('#neighborRelationshipDetail');
   await show(fixture[0].id).click();
   assert.match(await detail.innerText(),/已达到协商门槛/);
   await detail.locator('[data-neighbor-affair-act=start]').click();
   assert.match(await detail.innerText(),/秘密关系.*未曝光/);
   assert.equal(await filtered.count(),0);
   assert.match(await desk.locator('#neighborAffairResults').innerText(),/此状态暂无/);
   await detail.locator('[data-neighbor-affair-act=keep]').click();
   assert.match(await detail.innerText(),/已选择保密/);
   assert.equal(await detail.locator('[data-neighbor-affair-birth]').count(),1);
   await modal.locator('#neighborRelationshipBack').click();
   assert.equal(await chip('neighbor').evaluate(el=>document.activeElement===el),true);
   assert.equal(await chip('secret').innerText(),'未曝光 2');
   assert.equal(await chip('neighbor').innerText(),'往来中 0');
   assert.equal(await search.inputValue(),fixture[0].search);
   await chip('exposed').click();
   assert.equal(await filtered.count(),1);
   assert.match(await filtered.innerText(),/关系已公开/);
   await chip('secret').click();
   assert.equal(await filtered.count(),2);
   assert.equal(await card(fixture[0].id).locator('[data-neighbor-profile] img').count(),2);
   await show(fixture[0].id).click();
   const fits=selector=>page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1);
   for(const selector of ['#neighborAffairDesk','#modalSheet','#neighborRelationshipDetail'])assert(await fits(selector),selector);
   await page.keyboard.press('Escape');
   await modal.waitFor({state:'hidden'});
   assert.equal(await show(fixture[0].id).evaluate(el=>el===document.activeElement),true);
   assert.equal(await page.evaluate(()=>GameEngine.state.marriages.flatMap(m=>HouseholdRelations.getVisible(GameEngine,m)).length),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'counts, filtering, inline avatars, modal actions/history and focus, no disclosure or overflow');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
