'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:320,height:760},{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const p=await b.newPage({viewport}),errors=[]; p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   const r=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');e.state.period=0;
    const make=(name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,gender,age:30,status:'single',n2OutingPreference:true,n2TalkPreference:true,countyHouseholdPressure:false});
    const a=make('角色甲','F'),b=make('同伴乙','M');Object.assign(e.state,{members:[a,b],day:88});
    N2.select(GameUI,a.id);N2.profile(a.id).walletSource='shared';N2.save();
    return {a:a.id,b:b.id,bal:N2.balance(a.id,'personal'),office:e.state.money,old:localStorage.getItem('red_thread_agency_a5_save_v1'),scenes:Object.keys(GAME_CONFIG.SCENES)};
   });
   const greet=scene=>p.evaluate(scene=>{N2Town.travel(scene);GameUI.renderAll();const h=N2Town.host();GameUI.handleWorldEntityClick({id:h.id,char:h});},scene);
   const l=s=>p.locator(s);
   const firsts=new Set();
   for(const scene of viewport.width===320?r.scenes:['shop','teahouse','nightmarket','film_studio']){
    await greet(scene);await l('#m351StoryOpen').click();
    const pane=l('#m351StreetStory');
    assert.equal(await pane.locator('[data-m351-choice]').count(),3);
    firsts.add(await pane.locator('legend').textContent());
    assert.equal(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,scene);
    await pane.locator('[data-m351-choice="'+ (scene==='teahouse'?1:0) +'"]').click();
    assert.match(await pane.innerText(),/第 89 天起可回访/);
    assert.equal(await pane.locator('[data-m351-choice]').count(),0);
    await pane.locator('[data-m351-back]').click();
    assert.equal(await l('#m351StoryOpen').evaluate(el=>el===document.activeElement),true);
    assert.equal(await l('[data-m350-host]').count(),3);
    await l('#n2GossipClose').click();
   }
   assert.equal(firsts.size,viewport.width===320?22:4);
   assert.equal(await p.evaluate(id=>N2.balance(id,'personal'),r.a),r.bal);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal(await p.evaluate(()=>GameEngine.state.day),88);
   assert.equal(await p.evaluate(id=>N2.actor()?.id===id,r.a),true);
   await p.evaluate(()=>{GameEngine.state.day=89;N2.save();});
   await greet('teahouse');await l('#m351StoryOpen').click();
   assert.match(await l('#m351StreetStory legend').innerText(),/伏笔/);
   await l('[data-m351-choice="0"]').click();
   assert.match(await l('#m351StreetStory').innerText(),/¥45/);
   await l('[data-m351-back]').click();await l('#m351StoryOpen').click();
   assert.equal(await l('[data-m351-choice]').count(),0);
   assert.deepEqual(await p.evaluate(({a,b})=>[N2.balance(a,'personal'),GameEngine.state.money,M3StreetPlay.counts(a).teahouse.social,M3StreetStories.status(b,'teahouse'),localStorage.getItem('red_thread_agency_a5_save_v1'),!M3StreetPlay.profileMarkup(GameUI,a).includes('街坊故事小册')],r),[r.bal+45,r.office,0,'两回合 · 免费',r.old,true]);
   await p.reload({waitUntil:'domcontentloaded'});await greet('teahouse');await l('#m351StoryOpen').click();
   assert.match(await l('#m351StreetStory').innerText(),/¥45/);
   assert.equal(await p.evaluate(id=>N2.balance(id,'personal'),r.a),r.bal+45);
   assert.deepEqual(errors,[]);
   console.log('PASS',viewport.width,viewport.height,'host puzzles, next-day gating, persistence, one personal payout, separate history');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
