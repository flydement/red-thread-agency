'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(15000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const make=(id,age,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,age,name,status:'single'});
    const a=make('heritage-a',30,'寻根主角'),b=make('heritage-b',31,'路人甲'),c=make('heritage-c',35,'路人乙');
    Object.assign(e.state,{members:[a,b,c,...Array.from({length:9},(_,i)=>({...b,id:'heritage-extra-'+i,age:25+i,name:'演员'+(i+3)}))],marriages:[],dating:[],friends:[]});
    N2.select(GameUI,a.id);N2.setEnergy(a.id,90);
    window.storyTestStatus=()=>({energy:N2.getEnergy(a.id),health:M3174ProfileHealth.read(e,a.id),actor:M3213HeritageTheatre.summary(e,a.id),other:M3213HeritageTheatre.summary(e,b.id)});
    window.openHeritage=()=>{e.state.currentScene='old_town_lane';GameUI.world.rebuildEntities();N2Gossip.open(GameUI,'npc_shen_antique');};
    openHeritage();N2.save();
   });
   const start=async(count=2)=>{
    await page.locator('#m3213HeritageHost').click();
    await page.locator('#m3213Count').selectOption(String(count));
    await page.locator('#m3213Random').click();
    assert.equal(await page.locator('[data-agree]').count(),count);
    assert(await page.locator('#m3213Start').isDisabled());
    for(const el of await page.locator('[data-agree]').all())await el.check();
    await page.locator('#m3213Self').check();
    assert(await page.locator('#m3213Start').isEnabled());
    await page.locator('#m3213Start').click();
   };
   const read=()=>page.evaluate(()=>window.storyTestStatus());
   const before=await read();
   await start();
   await page.locator('[data-step]').first().click();
   assert.deepEqual(await read(),before);
   await page.locator('[data-choice="婉拒，继续旁观"]').first().click();
   await page.evaluate(()=>{window.savedStorySave=N2.save;N2.save=()=>false;});
   await page.locator('#m3213Exit').click();
   assert.match(await page.locator('#m3213StageStatus').innerText(),/存档未成功/);
   assert.deepEqual(await read(),before);
   await page.evaluate(()=>{N2.save=window.savedStorySave;});
   await page.locator('#m3213Exit').click();
   assert.match(await page.locator('#m3213Heritage').innerText(),/实际参与 1 \/ 7 幕/);
   const partial=await read();
   assert.equal(partial.energy,before.energy-2);
   assert.deepEqual(partial.actor,{shows:1,acts:1,complete:0,privateTransitions:0});
   assert.deepEqual(partial.other,{shows:0,acts:0,complete:0,privateTransitions:0});
   await page.locator('#m3213Done').click();
   await start(11);
   const expectedStages=['stage-lamps','stage-shade','stage-sunset','stage-window','stage-steam','stage-shadow','stage-rain'];
   for(let act=0;act<7;act++){
    const stage=page.locator('[data-story-stage="'+(act+1)+'"]');
    assert.equal(await stage.count(),1);
    assert(await stage.evaluate((node,cls)=>node.classList.contains(cls),expectedStages[act]));
    assert.equal(await stage.locator('[aria-current=true]').count(),1);
    assert.equal(await stage.locator('[aria-current=true]').getAttribute('data-stage-actor'),'heritage-a');
    assert(await stage.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
    if(act===2){
     await page.locator('#m3213Companion summary').click();
     await page.locator('[data-choose-companion]').first().click();
    }
    if(act===4){
     await page.locator('[data-breakfast="馒头"]').check();
     await page.locator('[data-breakfast="包子"]').uncheck();
    }
    const actions=page.locator('[data-step]:not(:disabled)');
    while(await actions.count())await actions.first().click();
    assert.equal(await page.locator('[data-private-offer]').count(),0);
    const speaker=await page.locator('[data-choice="接受协作"]').first().getAttribute('data-invite');
    await page.locator('[data-choice="接受协作"]').first().click();
    assert.equal(await stage.locator('[aria-current=true]').getAttribute('data-stage-actor'),speaker);
    if(act===5){
     assert.equal(await stage.locator('[data-stage-actor]').count(),6);
     if(width<=390)assert.equal(await stage.locator('.m3213-stage-cast').evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(' ').length),3);
    }
    if(act===6)assert.equal(await stage.locator('[data-stage-actor]').count(),3);
    if(process.env.M3213_SCREENSHOT_DIR&&width===390&&[0,5,6].includes(act))await stage.screenshot({path:process.env.M3213_SCREENSHOT_DIR+'/stage-'+(act+1)+'.png',animations:'disabled'});
    if(act===3){
     const chat=page.locator('#m3213Chat');
     for(let i=0;i<9;i++)await chat.click();
     assert.equal(await page.locator('[data-private-offer]').count(),0);
     await chat.click();
     assert(await page.locator('[data-private-offer]').first().isEnabled());
     await chat.click();await chat.click();
     assert(await chat.isDisabled());
    }
    await page.locator('[data-private-offer]').first().click();
    const form=page.locator('[data-private-form]');
    const confirm=form.locator('[data-private-finish]');
    assert(await confirm.isDisabled());
    if(act===1){
     await form.locator('[data-private-decline]').click();
     assert.equal(await page.locator('.m3213-private-result').count(),0);
    }else{
     await form.locator('[data-private-self]').check();
     await form.locator('[data-private-peer]').check();
     assert(await confirm.isDisabled());
     await form.locator('[data-private-safe]').check();
     assert(await confirm.isEnabled());
     await confirm.click();
     assert.equal(await page.locator('.m3213-private-result').count(),1);
     assert.equal(await page.locator('[data-private-finish]').count(),0);
     if(act===3)await page.locator('[data-private-care]').click();
    }
    assert.deepEqual(await read(),partial);
    await page.locator('#m3213NextAct').click();
   }
   assert.match(await page.locator('#m3213Heritage').innerText(),/终章/);
   assert.match(await page.locator('#m3213Heritage').innerText(),/已收集线索 · 10 条/);
   const complete=await read();
   assert.deepEqual(complete.actor,{shows:2,acts:8,complete:1,privateTransitions:6});
   assert.equal(complete.energy,partial.energy-19);
   assert.deepEqual(complete.other,{shows:0,acts:0,complete:0,privateTransitions:0});
   assert.equal(await page.locator('#m3213Heritage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   console.log(width+'x'+height+': adult cast invitation, seven scenes, deferred settlement, partial exit, actor-only stats, optional bilateral fade, stage casts and speaking highlight');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
