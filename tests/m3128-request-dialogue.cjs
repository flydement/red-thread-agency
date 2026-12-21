'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}});
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8128/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state?.members?.length&&window.GameUI?.world);
   const setup=await p.evaluate(()=>{
    const e=GameEngine,ui=GameUI,a=e.state.members.find(N2.playable);
    CountyChronicle.setAdults(e,true);
    ui.closeModal();N2.select(ui,a.id);ui.activeTab='home';ui.renderAll();
    const o=N2Town.requests().offers.find(o=>o.id==='privateMeet');
    return {id:o.peer,person:o.peerName,actor:a.id,balance:N2.balance(a.id,'personal')};
   });
   await p.locator('[data-m3-requests]').click();
   const card=p.locator('.m3110-request-card').filter({hasText:'欲火难耐'}), target=card.locator('[data-m3110-request-talk]');
   assert.equal(await target.locator('img').count(),1);
   assert.match(await target.innerText(),new RegExp(setup.person));
   await target.click();
   await p.locator('#n2Conversation [data-n2-topic=chat]').waitFor();
   assert.equal(await p.evaluate(()=>N2Town.requests().hasAccepted),false);
   await p.locator('#n2TalkLeave').click();
   await card.locator('[data-n2-neighborhood-request=privateMeet]').click();
   assert.equal(await p.locator('#n2ClaimNeighborhoodRequest').isDisabled(),true);
   assert.match(await card.locator('.m3128-request-progress').innerText(),/0 \/ 2/);
   if(width===320&&process.env.SCREENSHOT)await p.locator('#modalSheet').screenshot({path:process.env.SCREENSHOT});
   await target.locator('.m3128-target-avatar').click();
   assert.equal(await p.evaluate(()=>N2Town.requests().completed),0);
   assert.equal(await p.evaluate(()=>N2.balance(N2.actor().id,'personal')),setup.balance);
   await p.locator('#n2Conversation [data-n2-topic=chat]').click();
   assert.equal(await p.evaluate(()=>N2Town.requests().completed),1);
   await p.locator('#n2ConversationBack').click();
   assert.match(await card.locator('.m3128-request-progress').innerText(),/1 \/ 2/);
   assert.equal(await p.evaluate(()=>document.activeElement?.dataset.m3110RequestTalk),setup.id);
   assert.equal(await p.locator('#n2ClaimNeighborhoodRequest').isDisabled(),true);
   assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   const end=await p.evaluate(({id,actor})=>{
    const e=GameEngine,a=N2.actor(),peer=N2.lookup(id),other=N2.people().find(x=>x.id!==id&&x.id!==actor);
    N2Town.noteRequestIntimacy(e,[a,other],'spouse');const wrong=N2Town.requests().completed;
    N2Town.noteRequestIntimacy(e,[a,peer],'feast');const excluded=N2Town.requests().completed;
    peer.privateDailyIntimacyPreference=false;N2Town.noteRequestIntimacy(e,[a,peer],'story');const refusing=N2Town.requests().completed;
    peer.privateDailyIntimacyPreference=true;N2Town.noteRequestIntimacy(e,[a,peer],'story');
    N2Town.openRequests(GameUI);return [wrong,excluded,refusing,N2Town.requests().completed,N2.actor().id,N2Town.requests().offer.peer];
   },setup);
   assert.deepEqual(end,[1,1,1,2,setup.actor,setup.id]);
   await p.locator('#n2ClaimNeighborhoodRequest').click();
   assert.match(await card.locator('.m3128-request-progress').innerText(),/已领取/);
   assert.equal(await p.evaluate(()=>N2.balance(N2.actor().id,'personal')),setup.balance+180);
   assert.equal(await p.evaluate(()=>N2Town.claimRequest().ok),false);
   console.log(width,height,'PASS actual request entry, portrait → dialogue → return, tracked actual chat, safe claim');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
