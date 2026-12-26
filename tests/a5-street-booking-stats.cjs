'use strict';
// A finished two-person street invitation shows under the private booking statistics, once, for old records too.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined}),page=await browser.newPage(),errors=[];
 try{
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  const out=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),name,gender,orientation:'hetero',age:29,status:'single',countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,anonymousPreference:true,privateDailyIntimacyPreference:true,privateCompanionIntimacyPreference:true});
   const a=mk('甲','M'),b=mk('乙','F'),c=mk('丙','F');e.state.members=[a,b,c];N2.select(GameUI,a.id);N2Town.travel('teahouse');
   for(const p of [b,c])N2.gainRapport(p.id,70,{affection:false});for(const p of [a,b,c])N2.setEnergy(p.id,95);N2.profile(a.id).personalBalance=90000;N2.save();
   const view=()=>{const r=M386ExperienceDetails.report(e,a.id,M3Experience.count(e,a.id)).bySource;return [Number(r.booking),Number(r.street)];};
   const play=(kind,guests)=>M3StreetPlay.finish({actor:a.id,scene:'teahouse',day:e.state.day,kind,guests:guests.map(p=>p.id)},[a,...guests].map(p=>p.id));
   const rows=[view()],one=play('duo',[b]);rows.push(view());const many=play('group',[b,c]);rows.push(view());
   const d=document.createElement('div');d.innerHTML=M3VenueInvites.listMarkup(GameUI,a.id);
   return {rows,ok:[one.ok,many.ok,one.msg,many.msg],text:d.textContent};
  });
  assert.deepEqual(out.ok.slice(0,2),[true,true],JSON.stringify(out));
  assert.deepEqual(out.rows,[[0,0],[1,0],[1,2]]);assert.match(out.text,/两人私密共完成 1 次/);
  // A fixed-size event stays fixed: for any party size, on repeats and for records from older saves.
  const fixed=await page.evaluate(()=>{
   const e=GameEngine,total=id=>Number(M3Experience.summary(e,id).total),out={now:[],old:[]};
   for(const n of [1,3,5]){
    const mk=kind=>{const ps=Array.from({length:n},(_,i)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:kind+n+i,gender:i%2?'F':'M',age:28,status:'single'}));e.state.members=ps;return ps;};
    const ps=mk('new');for(let i=0;i<2;i++){M3Experience.recordContest(e,ps[0],ps);out.now.push(ps.map(p=>total(p.id)).every(x=>x===100*(i+1)));}
    const was=mk('old'),shared=Object.fromEntries(was.slice(1).map(q=>['p:'+q.id,'100']));
    e.state.m36Experience['p:'+was[0].id]={count:'100',contestCount:1,countedContest346:'1',playCount:'100',actual335:'100',shared335:shared,
     details386:{acts:{vaginal:'100'},dem:{local:'50',black:'50',genderUnknown:'100'},shared,sources:{contest:'100'},covered:'100',groups:'1',groupPeers:'100',peerAges:{},pairSessions:'0',multiSessions:'1'}};
    out.old.push(total(was[0].id));M3Experience.recordContest(e,was[0],was);out.old.push(total(was[0].id));
   }
   return out;
  });
  assert.deepEqual(fixed,{now:Array(6).fill(true),old:[100,200,100,200,100,200]});
  assert.deepEqual(errors,[]);console.log('PASS street booking statistics');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
