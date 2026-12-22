'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[390,680],[844,390],[1280,900]].filter(([w,h])=>!process.env.M3216_VIEWPORT||process.env.M3216_VIEWPORT===w+"x"+h)){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(15000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   if(height===680)await page.evaluate(()=>{document.documentElement.style.fontSize='18px';});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const make=(id,age,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,age,name,status:'single'});
    const a=make('heritage-a',30,'寻根主角'),b=make('heritage-b',31,'路人甲'),c=make('heritage-c',35,'路人乙');
    Object.assign(e.state,{members:[a,b,c,...Array.from({length:9},(_,i)=>({...b,id:'heritage-extra-'+i,age:25+i,name:'演员'+(i+3)})),{...b,id:'heritage-minor',age:17,name:'未成年'},{...b,id:'heritage-exhausted',age:35,name:'精力耗尽'}],marriages:[],dating:[],friends:[]});
    N2.select(GameUI,a.id);N2.setEnergy(a.id,90);N2.setEnergy('heritage-exhausted',0);N2.gainRapport(b.id,30);N2.profile(a.id).oldTownStageDay3205=e.state.day;
    window.storyTestStatus=()=>({energy:N2.getEnergy(a.id),wallet:N2.balance(a.id,'personal'),ending:N2.profile(a.id).heritage3213?.lastEnding||null,mood:N2.profile(a.id).heritage3213?.storyMood||0,rep:N2.profile(a.id).heritage3213?.storyReputation||0,health:M3174ProfileHealth.read(e,a.id),actor:M3213HeritageTheatre.summary(e,a.id),other:M3213HeritageTheatre.summary(e,b.id)});
    window.openHeritage=()=>{e.state.currentScene='old_town_lane';GameUI.world.rebuildEntities();N2Gossip.open(GameUI,'npc_shen_antique');};
    openHeritage();N2.save();
   });
   const checkLayout=async()=>{
     const sizes=await page.locator('#m3213Heritage').evaluate(root=>{
       const body=root.querySelector('.m3216-scroll'),head=root.querySelector(':scope>header'),foot=root.querySelector('.m3216-footer'),sheet=root.parentElement;
       const h=head.getBoundingClientRect(),b=body.getBoundingClientRect(),f=foot.getBoundingClientRect();
       const cardWidths=[...root.querySelectorAll('.m3215-picker-card,.m3215-cast-card')].map(el=>{
          const parent=el.parentElement,css=getComputedStyle(parent),expected=parent.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
          return {actual:el.getBoundingClientRect().width,expected};
       });
       const filters=root.querySelector('.m3215-filters'),search=root.querySelector('#m3213Search');
       const fields=filters&&search?{actual:search.getBoundingClientRect().width,expected:filters.getBoundingClientRect().width}:null;
       return {top:h.bottom,bodyTop:b.top,bodyBottom:b.bottom,footTop:f.top,outerScroll:sheet.scrollTop,scrollHeight:body.scrollHeight,bodyHeight:body.clientHeight,cardWidths,fields};
     });
     assert(sizes.top<=sizes.bodyTop+1&&sizes.bodyBottom<=sizes.footTop+1,'header/footer overlap scroll body');
     assert.equal(sizes.outerScroll,0);
     for(const card of sizes.cardWidths)assert(Math.abs(card.actual-card.expected)<=3,'card is not full width: '+JSON.stringify(card));
     if(sizes.fields)assert(Math.abs(sizes.fields.actual-sizes.fields.expected)<=3,'search is not full width: '+JSON.stringify(sizes.fields));
     return sizes;
   };
   const start=async(count=2)=>{
    await page.locator('#m3205OldTownHost').click();
    await page.locator('[data-heritage-start]').click();
    if(count===2)await page.locator('#m3214Match').selectOption('known');
    await page.locator('#m3213Count').selectOption(String(count));
    await page.locator('#m3213Random').click();
    assert.equal(await page.locator('[data-agree]').count(),count);
    const geometry=await checkLayout();
    assert(geometry.scrollHeight>geometry.bodyHeight);
    if(count===11&&height===680&&process.env.M3213_SCREENSHOT_DIR){
      await page.locator('.m3216-scroll').evaluate(el=>el.scrollTop=0);
      await page.locator('#modalSheet').screenshot({path:process.env.M3213_SCREENSHOT_DIR+'/casting-390x680.png',animations:'disabled'});
      await page.locator('.m3216-scroll').evaluate(el=>{const target=el.querySelector('.m3213-actors');el.scrollTop+=target.getBoundingClientRect().top-el.getBoundingClientRect().top;});
      await page.locator('#modalSheet').screenshot({path:process.env.M3213_SCREENSHOT_DIR+'/candidates-390x680.png',animations:'disabled'});
      await page.locator('#m3215ViewSelected').click();
      await page.locator('#modalSheet').screenshot({path:process.env.M3213_SCREENSHOT_DIR+'/selected-390x680.png',animations:'disabled'});
      await checkLayout();
    }
    assert(await page.locator('#m3215Selected .m3215-cast-card').first().evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.equal(await page.locator('[data-agree="heritage-minor"],[data-agree="heritage-exhausted"]').count(),0);
    if(count===2){
     assert.equal(await page.locator('[data-agree]').first().getAttribute('data-agree'),'heritage-b');
     const old=await page.locator('[data-agree]').first().getAttribute('data-agree'),other=await page.locator('[data-agree]').nth(1).getAttribute('data-agree');
     await page.locator('[data-agree="'+other+'"]').check();
     await page.locator('[data-decline="'+old+'"]').click();
     assert(await page.locator('[data-agree="'+old+'"]').isDisabled());
     await page.locator('#m3215AgreeAll').click();
     assert(await page.locator('#m3213Start').isDisabled());
     assert.equal(await page.locator('[data-agree="'+old+'"]').isChecked(),false);
     await page.locator('[data-replace="'+old+'"]').click();
     assert.equal(await page.locator('[data-agree="'+old+'"]').count(),0);
     assert(await page.locator('[data-agree="'+other+'"]').isChecked());
     assert.equal(await page.locator('[data-agree]:checked').count(),1);
    }
    assert(await page.locator('#m3213Start').isDisabled());
    await page.locator('#m3215AgreeAll').click();
    assert.equal(await page.locator('[data-agree]:checked').count(),count);
    assert(await page.locator('#m3213Self').isChecked());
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
   assert.match(await page.locator('#m3213Heritage .m3217-kpi-grid').innerText(),/1 \/ 7/);
   assert.match(await page.locator('#m3213Heritage .m3217-kpi-grid').innerText(),/实际参与幕数/);
   const partial=await read();
   assert.equal(partial.energy,before.energy-2);
   const part=(status,id)=>status.health.parts.find(p=>p.id===id);
   assert.equal(part(partial,'feet').cleanliness,part(before,'feet').cleanliness-3);
   assert.equal(part(partial,'hands').cleanliness,part(before,'hands').cleanliness-1);
   assert.equal(await page.locator('#m3215Wear').count(),1);
   assert.deepEqual(partial.actor,{shows:1,acts:1,complete:0,privateTransitions:0});
   assert.deepEqual(partial.other,{shows:0,acts:0,complete:0,privateTransitions:0});
   await page.locator('#m3213Done').click();
   await start(11);
   const ending=({320:'reunion',390:'restore',844:'keep_touch',1280:'solo'})[width],reward=({reunion:600,restore:1000,keep_touch:400,solo:250})[ending];
   const expectedStages=['stage-lamps','stage-shade','stage-sunset','stage-window','stage-steam','stage-shadow','stage-rain'];
   for(let act=0;act<7;act++){
    const stage=page.locator('[data-story-stage="'+(act+1)+'"]');
    assert.equal(await stage.count(),1);
    assert.equal(await page.locator('.m3214-progress span').count(),7);
    assert.equal(await page.locator('.m3214-progress .current').innerText(),String(act+1));
    assert.equal(await page.locator('.m3214-stage-bottom').evaluate(el=>getComputedStyle(el).position),'static');
    await checkLayout();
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
    if(act===6)await page.locator('[name=m3213Future][value="'+ending+'"]').check();
    const actions=page.locator('[data-step]:not(:disabled)');
    while(await actions.count())await actions.first().click();
    assert.equal(await page.locator('.m3215-story-reply').count(),1);
    if(act===0){
     assert(await page.locator('[data-show-records]').isChecked());
     assert(await page.locator('[data-show-wear]').isChecked());
     await page.locator('[data-show-wear]').uncheck();
     assert.equal(await page.locator('#m3215Wear').count(),0);
     await page.locator('[data-show-wear]').check();
     assert.equal(await page.locator('#m3215Wear').count(),1);
    }
    if(act===0){
     await page.locator('[data-everyday-rest="water"]').click();
     assert.equal(await page.locator('[data-everyday-rest]').count(),0);
    }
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
     await form.locator('[data-private-peer]').first().check();
     assert(await confirm.isDisabled());
     if(act===0){
      const boxes=form.locator('[data-private-type]');
      const n=await boxes.count();
      if(n>0)await boxes.first().check();
     }
     assert.equal(await form.locator('.m3217-cafe-card').count(),1);
     assert(await form.locator('[data-private-profile]').count()>=1);
     assert.match(await form.locator('[data-private-live-summary]').innerText(),/预计本幕暂存/);
     await form.locator('[data-private-safe]').check();
     assert(await confirm.isEnabled());
     await confirm.click();
     assert.equal(await page.locator('.m3213-private-result').count(),1);
     assert.equal(await page.locator('[data-private-finish]').count(),0);
     if(act===3)await page.locator('[data-private-care]').click();
    }
    assert.deepEqual(await read(),partial);
    if(act===6){
     await page.evaluate(()=>{window.savedStorySave=N2.save;N2.save=()=>false;});
     await page.locator('#m3213NextAct').click();
     assert.match(await page.locator('#m3213StageStatus').innerText(),/互动记录未成功写入|存档未成功/);
     assert.deepEqual(await read(),partial);
     await page.evaluate(()=>{N2.save=window.savedStorySave;});
    }
    await page.locator('#m3213NextAct').click();
   }
   assert.match(await page.locator('#m3213Heritage').innerText(),/终章/);
   assert.match(await page.locator('#m3213Heritage').innerText(),/已收集线索 · 10 条/);
   const complete=await read();
   assert.deepEqual(complete.actor,{shows:2,acts:8,complete:1,privateTransitions:6});
   assert.equal(complete.energy,partial.energy-19-(ending==='restore'?4:0));
   assert.equal(complete.wallet,partial.wallet+reward);
   assert.equal(part(complete,'feet').value,part(partial,'feet').value-1);
   assert.equal(part(complete,'hands').value,part(partial,'hands').value-1);
   assert.equal(part(complete,'feet').cleanliness,part(partial,'feet').cleanliness-15);
   assert.equal(part(complete,'hands').cleanliness,part(partial,'hands').cleanliness-8);
   await page.locator('#m3215Records > summary').click();
   assert.equal(await page.locator('#m3215Records tbody tr').count(),7);
   await page.locator('#m3215Wear > summary').click();
   assert(await page.locator('#m3215Wear tbody tr').count()>=5);
   const recorded=await page.evaluate(()=>N2.profile(N2.actor().id).heritage3213.privateByAct);
   assert.equal(Object.values(recorded).reduce((a,b)=>a+b,0),6);
   assert.equal(recorded[1],0);
   assert.equal(await page.locator('.m3217-kpi-grid .m3217-kpi').count(),4);
   assert.equal(await page.locator('#m3218PeerFold').count(),1);
   await page.locator('#m3218PeerFold > summary').click();
   assert(await page.locator('.m3217-person-card').count()>=1);
   assert.equal(await page.locator('.m3217-reward-bar span').count(),4);
   assert.equal(complete.ending,ending);
   assert.equal(complete.mood,6+({reunion:14,restore:12,keep_touch:8,solo:6})[ending]);
   assert.equal(complete.rep,({reunion:10,restore:14,keep_touch:6,solo:4})[ending]);
   assert.deepEqual(complete.other,{shows:0,acts:0,complete:0,privateTransitions:0});
   assert.equal(await page.locator('#m3213Heritage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   console.log(width+'x'+height+': adult cast invitation, seven scenes, deferred settlement, partial exit, actor-only stats, optional bilateral fade, stage casts and speaking highlight, same-page replacement, four endings, part wear and per-act records, full-width scroll-safe mobile layout');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
