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
    const a=ps[0];
    e.state.m36Experience=Object.fromEntries(ps.slice(0,2).map(p=>['p:'+p.id,{accepted386:['hand','oral','dog','horse','servitude','intoxication']}]));
    N2.select(GameUI,a.id);N2Town.travel('market');N2.setWalletMode('shared',a.id);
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
   await q('[data-m348-kind=duo]').click();await select(ids[1]);
   assert.equal(await q('#m348Confirm [data-m398-type]').count(),18);
   const panel=q('#m348Confirm [data-m398-activity]');
   await panel.locator('summary').click();
   await q('#m348Confirm input[name=person]').first().check();
   await panel.locator('[data-m398-all]').click();
   assert.equal(await panel.locator('[data-m398-type]:checked').count(),18);
   assert.equal(await panel.locator('[data-m398-sober]').count(),2);
   assert.equal(await q('#m348Confirm input[name=person]:checked').count(),0);
   await panel.locator('[data-m398-none]').click();
   await panel.locator('[data-m398-type][value=dog]').check();
   await confirm();
   const ledger=await page.evaluate(ids=>ids.slice(0,2).map(id=>{
    const row=M386ExperienceDetails.report(GameEngine,id,M3Experience.summary(GameEngine,id).total).categories;
    return [Number(row.dog),Number(row.horse),Number(row.hand)];
   }),ids);
   assert.deepEqual(ledger,[[1,0,0],[1,0,0]]);
   const sobriety=await page.evaluate(ids=>{
    const e=GameEngine,people=ids.slice(0,2).map(id=>N2.lookup(id)),d=M386ExperienceDetails;
    const box=document.createElement('div');box.innerHTML=d.activityMarkup(e,people);
    box.querySelector('[value=intoxication]').checked=true;
    const flags=[...box.querySelectorAll('[data-m398-sober]')];
    const check=()=>d.withActivity(e,people,box,()=>Number(d.settled(e,people,1,1,'hotel').get(people[0].id).acts.intoxication||0));
    const no=check();flags[0].checked=true;const one=check();flags[1].checked=true;const two=check();
    return {no,one,two,description:d.settingsMarkup(e,ids[0])};
   },ids);
   assert.deepEqual([sobriety.no,sobriety.one,sobriety.two],[0,0,1]);assert.match(sobriety.description,/性交内容描述/);
   assert.match(sobriety.description,/不涉及真实动物/);
   assert.deepEqual((await get()).slice(0,2),[1904,all.office]);
   await q('[data-m348-kind=group]').click();await select(ids[1],ids[2],ids[3],ids[4]);
   assert.equal(await q('#m348Confirm input[name=person]').count(),5);
   await confirm();
   const result=await get();
   assert.deepEqual(result.slice(0,2),[1746,all.office]);
   assert.deepEqual(result.slice(2),[{social:1,duo:1,group:1},{social:1,duo:1,group:1},{social:0,duo:0,group:1}]);
   // A5.117 (cdec4d1): a multi-person session adds one count per other participant, so the 5-person group adds 4 each.
   assert.deepEqual(await page.evaluate(ids=>ids.map(id=>String(M3Experience.count(GameEngine,id))),ids),['5','5','4','4','4']);
   assert.deepEqual(errors,[]);console.log('PASS',viewport.width,viewport.height,'select all, clear, consent reset, prop category and group default');await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
