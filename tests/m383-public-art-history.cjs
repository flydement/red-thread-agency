'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,kind] of [[320,760,'marriages'],[390,844,'dating'],[844,390,'marriages'],[1280,900,'dating']]){
   const page=await browser.newPage({viewport:{width,height}});
   page.setDefaultTimeout(8000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8896/M3/',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(kind=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const pair=e.state.marriages[0];
    pair.male.name='测试伴侣';pair.female.name='测试模特';pair.male.age=32;pair.female.age=30;
    pair.satisfaction=64;pair.affection=64;
    if(kind==='dating'){e.state.marriages=[];e.state.dating=[pair];}
    // A clean stranger evaluates the two sides' first impressions.
    const observer={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'M'}),id:'m383-viewer',age:30,gender:'M',status:'single'};
    e.state.members.push(observer);
    window.m383Pair=pair;window.m383Before=e.evaluateOneSide(observer,pair.female,{dates:0});
    N2.select(GameUI,pair.female.id);N2.setEnergy(pair.female.id,100);N2.save();
    window.originalRandom=Math.random;Math.random=()=>0;
    return {actor:pair.female.id,viewer:observer.id};
   },kind);
   const panel=page.locator('#n2StreetPanel'),act=id=>panel.locator('[data-n2-street="'+id+'"]');
   await page.locator('#n2CommerceStreet').click();await act('gallery').click();
   await act('figure-model').click();
   assert.match(await panel.locator('#m380ArtConfirm').innerText(),/公开.*20%/s);
   await act('art-cancel').click();
   assert.equal(await page.evaluate(k=>window.m383Pair[k==='marriages'?'satisfaction':'affection'],kind),64);
   await act('figure-model').click();await act('art-confirm').click();
   assert.match(await panel.locator('#n2StreetFeedback').innerText(),/测试伴侣.*介意/);
   const model=await page.evaluate(({ids,kind})=>{
    Math.random=window.originalRandom;
    const e=GameEngine,pair=window.m383Pair,actor=pair.female,viewer=e.state.members.find(x=>x.id===ids.viewer);
    const first=e.evaluateOneSide(viewer,actor,{dates:0}),later=e.evaluateOneSide(viewer,actor,{dates:1});
    const before=window.m383Before.breakdown.penalty;
    const reverse=e.evaluateOneSide(actor,viewer,{dates:0});
    // Verify a second public booking never stacks another first-impression penalty.
    N2.profile(ids.actor).artFigureModelCount=9;
    const repeat=e.evaluateOneSide(viewer,actor,{dates:0});
    N2.profile(ids.actor).artFigureModelCount=1;
    const unchanged=M3ArtGallery.reactToFigureWork(e,ids.actor,()=>.99);
    N2.select(GameUI,ids.viewer);N2.openPeerProfile(GameUI,actor);
    return [pair[kind==='marriages'?'satisfaction':'affection'],first.breakdown.penalty-before,first.breakdown.artImpression,later.breakdown.artImpression,
     repeat.breakdown.artImpression,reverse.breakdown.artImpression,Number(M3Experience.summary(e,actor.id).total),unchanged];
   },{ids,kind});
   assert.deepEqual(model,[58,6,6,undefined,6,undefined,0,'']);
   await page.locator('#profilePersonalDetails > summary').click();
   assert.match(await page.locator('[data-profile-activity-group=art]').innerText(),/公开[\s\S]*裸体模特[\s\S]*1 次/);
   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS',width,height,kind,'public history, optional reaction, directional first impression and no intimacy count');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
