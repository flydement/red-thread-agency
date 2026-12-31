'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:320,height:760},{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const p=await b.newPage({viewport}),errors=[];
   p.setDefaultTimeout(14000);p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(process.env.BASE_URL||'http://127.0.0.1:9360',{waitUntil:'domcontentloaded'});
   const {a,peer,all}=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');e.state.period=0;
    const make=(name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,gender,age:30,status:'single',n2OutingPreference:true,n2TalkPreference:true,countyHouseholdPressure:false});
    const a=make('角色甲','F'),q=make('同伴乙','M');e.state.members=[a,q];
    N2.select(GameUI,a.id);N2.gainRapport(q.id,55,{affection:false});N2.save();
    return {a:a.id,peer:q.id,all:Object.keys(GAME_CONFIG.SCENES)};
   });
   const loc=s=>p.locator(s);
   const travel=scene=>p.evaluate(scene=>{N2Town.travel(scene);GameUI.renderAll();},scene);
   const greet=()=>p.evaluate(()=>{
    const h=N2Town.host(),actor=N2.actor();
    GameUI.handleWorldEntityClick({id:h.id,char:h});
    const pane=document.querySelector('#n2GossipVisit');
    if(!pane)throw Error('No host dialogue: '+h.id);
    return {id:h.id,actor:actor.id};
   });
   for(const scene of all){
    if(viewport.width!==320&&!['shop','market','teahouse','nightmarket'].includes(scene))continue;
    await travel(scene);assert.equal((await greet()).actor,a);
    const menu=loc('#m350HostActivities');
    assert.equal(await menu.locator('[data-m350-host]').count(),3);
    assert.ok(await menu.locator('#m354VenueOpen').count());
    const bounds=await menu.locator('.m350-host-menu').evaluate(grid=>{
     const r=grid.getBoundingClientRect(), buttons=[...grid.querySelectorAll('button')];
     return {columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      fills:Math.abs(buttons[0].getBoundingClientRect().left-r.left)<1&&
       Math.abs(buttons.reduce((right,b)=>Math.max(right,b.getBoundingClientRect().right),0)-r.right)<1,
      fits:buttons.every(b=>b.clientWidth>=b.scrollWidth&&b.clientHeight>=b.scrollHeight&&b.getBoundingClientRect().height>=44),
      rows:new Set(buttons.map(b=>b.getBoundingClientRect().top)).size};
    });
    assert.equal(bounds.columns,viewport.width<=520?2:3);
    assert.equal(bounds.fills,true);
    assert.equal(bounds.fits,true);
    assert.equal(bounds.rows,Math.ceil(await menu.locator("button").count()/bounds.columns));
    const text=await menu.locator('[data-m350-host=social] small').textContent();
    assert.equal(text,await p.evaluate(scene=>M3StreetPlay.title(scene,'social'),scene));
    if(scene==='teahouse')assert.equal(await loc('#m333TeaOpen, #m334TeaEveningsOpen').count(),2);
    if(scene==='nightmarket')assert.equal(await loc('#m332NightOpen').count(),1);
    if(scene==='market'){
     await loc('[data-m350-host=duo]').click();
     assert.equal(await loc('[data-m348-kind=duo]').getAttribute('aria-pressed'),'true');
     assert.match(await loc('#m348Street').innerText(),/开启成人剧情/);
     await loc('[data-m348-kind=group]').click();
     assert.equal(await loc('[data-m348-kind=group]').getAttribute('aria-pressed'),'true');
     await loc('[data-m348-close]').click();
     assert.equal(await loc('#n2GossipVisit [data-m350-host=group]').evaluate(el=>document.activeElement===el),true);
     await loc('[data-m350-host=social]').click();
     // One-guest kinds now use a native <select id=m348SingleGuest> instead of checkboxes.
     const single=loc('#m348SingleGuest');
     if(await single.count())await single.selectOption(peer);else await loc('#m348Choose input[value="'+peer+'"]').check();
     await loc('#m348Choose [type=submit]').click();
     assert.equal(await loc('#m348Confirm input:checked').count(),0);
     for(const x of await loc('#m348Confirm input').all())await x.check();
     await loc('#m348Confirm [type=submit]').click();
     assert.equal(await p.evaluate(a=>M3StreetPlay.counts(a).market.social,a),1);
     await loc('[data-m348-close]').click();
     assert.equal(await loc('#m350HostActivities').count(),1);
    }
    await loc('#n2GossipClose').click();
   }
   await travel('market');await loc('[data-m348-street]').click();
   assert.equal(await loc('[data-m348-close]').innerText(),'关闭');
   await loc('#m348VenueStats > summary').click();
   assert.match(await loc('#m348VenueStats').innerText(),/普通\s+1 场/); // M3.112 (a382365) <dl> totals, js/m3StreetPlay.js:209-210
   assert.deepEqual(errors,[]);
   console.log('PASS',viewport.width,viewport.height,'host entries, local titles, original venue actions, return, shared tally');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
