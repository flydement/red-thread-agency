'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:320,height:760},{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const page=await browser.newPage({viewport}),errors=[];
   page.setDefaultTimeout(12500);page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9353',{waitUntil:'domcontentloaded'});
   const all=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');e.state.day=10;CountyChronicle.setAdults(e,true);
    e.state.members=[];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    const make=(i,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name:'街坊测试'+i,gender,age:29,status:'single',
      orientation:'bisexual',countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,privateDailyIntimacyPreference:true,
      anonymousPreference:true,privateCompanionIntimacyPreference:true});
    const ps=[make(1,'F'),make(2,'M'),make(3,'F'),make(4,'M'),make(5,'F')];e.state.members=ps;
    const a=ps[0];N2.select(GameUI,a.id);N2Town.travel('market');N2.setWalletMode('shared',a.id);
    for(const p of ps.slice(1))N2.gainRapport(p.id,55,{affection:false});
    N2.profile(a.id).personalBalance=2000;N2.save();GameUI.renderAll();
    {
     const want=Object.keys(GAME_CONFIG.SCENES).sort().join(',');
     if(Object.keys(M3StreetPlay.venues).sort().join(',')!==want)throw Error('catalogue coverage mismatch');
    }
    return {ids:ps.map(p=>p.id),office:e.state.money};
   });
   const ids=all.ids,q=s=>page.locator(s),get=()=>page.evaluate(([a,b,c])=>[N2.balance(a,'personal'),GameEngine.state.money,
      M3StreetPlay.counts(a).market,M3StreetPlay.counts(b).market,M3StreetPlay.counts(c).market],ids);
   const select=async (...people)=>{const native=q('#m348SingleGuest');if(await native.count())await native.selectOption(people[0]);else for(const id of people)await q('#m348Choose input[value="'+id+'"]').check();await q('#m348Choose [type=submit]').click();};
   const confirm=async()=>{for(const node of await q('#m348Confirm input[name=person]').all())await node.check();await q('#m348Confirm [type=submit]').click();};
   await q('[data-m348-street]').click();
   assert.match(await q('#m348Street h3').innerText(),/一篮菜比价/);
   await q('#m348Search').fill('女');assert.equal(await q('#m348SingleGuest option').count()>1,true);await q('#m348Search').clear();
   await select(ids[1]);
   assert.equal(await q('#m348Confirm input:checked').count(),0);
   assert(await q('#m348Confirm [type=submit]').isDisabled());
   await q('[data-m348-cancel]').click();
   assert.deepEqual((await get()).slice(0,2),[2000,all.office]);
   await select(ids[1]);await confirm();
   assert.equal((await get())[2].social,1);
   assert.equal(await page.evaluate(id=>N2.rapport(id),ids[1]),60);
   await q('[data-m348-kind=duo]').click();await select(ids[1]);await confirm();
   assert.deepEqual((await get()).slice(0,2),[1904,all.office]);
   await q('[data-m348-kind=group]').click();await select(ids[1],ids[2],ids[3],ids[4]);
   assert.equal(await q('#m348Confirm input[name=person]').count(),5);
   await confirm();
   const result=await get();
   assert.deepEqual(result.slice(0,2),[1746,all.office]);
   assert.deepEqual(result.slice(2),[{social:1,duo:1,group:1},{social:1,duo:1,group:1},{social:0,duo:0,group:1}]);
   // A5.117 (cdec4d1): multi-person sessions count partners per person (js/m3Experience.js:154-159):
   // duo +1 for a and b, group of five +4 each.
   assert.deepEqual(await page.evaluate(ids=>ids.map(id=>String(M3Experience.count(GameEngine,id))),ids),['5','5','4','4','4']);
   const guards=await page.evaluate(ids=>{
    const [a,b,c]=ids,e=GameEngine;
    const run=(g,assent,scene=e.state.currentScene)=>M3StreetPlay.finish({actor:a,day:e.state.day,scene,kind:'group',guests:g},assent);
    // M3.75 (ef52ebd): a repeat private session the same day is allowed with fresh consent (and is charged);
    // only social activities stay once per day (js/m3StreetPlay.js:145).
    const start=N2.balance(a,'personal');
    const dup=run([b,c],[a,b,c]),repeatCharged=start-N2.balance(a,'personal')===158;
    const before=N2.balance(a,'personal');N2Town.travel('park');
    const stale=run([b,c],[a,b,c],'market');
    const missing=run([b,c],[a,b]);
    N2.lookup(c).privateDailyIntimacyPreference=false;
    const refused=run([b,c],[a,b,c]);
    CountyChronicle.setAdults(e,false);
    const off=run([b,c],[a,b,c]);
    return [dup.ok,repeatCharged,stale.ok,missing.ok,refused.ok,off.ok,before===N2.balance(a,'personal'),N2.actor().id===a];
   },ids);
   assert.deepEqual(guards,[true,true,false,false,false,false,true,true]);
   await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>N2.openOwnProfile(GameUI));
   await q('#m348Profile > summary').click();
   // Totals render as a <dl> of 「N 场」 per kind (js/m3StreetPlay.js:209-210); the extra group is the allowed repeat above.
   assert.match(await q('#m348Profile').innerText(),/普通\s+1 场\s+两人私密\s+1 场\s+多人夜场\s+2 场/);
   const history=await page.evaluate(([a,b])=>{
    const s=GameEngine.state;
    s.m333TeaTable={recent:[{day:8,from:a,to:b}]};
    s.m334TeaEvenings=[{id:'demo',day:9,status:'done',ids:[a,b]},{id:'cancelled',day:9,status:'cancelled',ids:[a,b]}];
    s.m332NightMeet={encounters:[{day:9,ids:[a,b],tonight:{phase:'done'}}]};
    const read=()=>[M3StreetPlay.counts(a).teahouse.social,M3StreetPlay.counts(a).nightmarket.duo];
    const before=read();M3StreetPlay.migrateLegacy();M3StreetPlay.migrateLegacy();const after=read();
    delete s.m333TeaTable;delete s.m334TeaEvenings;delete s.m332NightMeet;return [before,after,read()];
   },ids);
   assert.deepEqual(history,[[2,1],[2,1],[2,1]]);
   assert.deepEqual(errors,[]);console.log('PASS',viewport.width,viewport.height,'all scenes, consent, search, player wallet, group 5, persistence & legacy stats');await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
