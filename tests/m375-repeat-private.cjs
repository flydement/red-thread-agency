'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
 const p=await browser.newPage({viewport:{width,height}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
 const res=await p.evaluate(()=>{
  const e=GameEngine;e.enterSandbox('fresh');e.state.day=19;CountyChronicle.setAdults(e,true);
  const make=(key,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
   id:'m375-'+key,name:'重复测试'+key,gender,age:30,status:'single',orientation:'bisexual',isForeign:false,
   countyHouseholdPressure:false,privateDailyIntimacyPreference:true,privateCompanionIntimacyPreference:true});
  const [a,b,c]=[make('a','F'),make('b','M'),make('c','M')];
  e.state.members=[a,b,c];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
  const own=x=>N2.select(GameUI,x.id);
  own(a);
  for(const person of [a,b,c])N2.setEnergy(person.id,100);
  const total=p=>Number(M3Experience.summary(e,p.id).total);
  const yes=(r,msg)=>{if(!r.ok)throw Error(msg+' '+r.msg);return r};
  const no=(r,msg)=>{if(r.ok)throw Error(msg+' '+r.msg)};
  const pc=PrivateCompanion;
  for(let i=0;i<9;i++)yes(pc.social(e,a.id,b.id,'topic','reconcile'),'ordinary talk');
  const thread=yes(pc.start(e,a.id,b.id,{confirmed:true}),'open thread');
  const snapshot=()=>pc.snapshot(e,a.id).threads.find(r=>r.id===thread.id).intimateCount;
  const confirm=id=>pc.intimate(e,thread.id,id,'confirm');
  const first=()=>yes(confirm(a.id),'first consent');
  first();no(confirm(a.id),'same person duplicate');yes(pc.intimate(e,thread.id,b.id,'decline'),'decline');
  if(snapshot()!==0||total(a)!==0||N2.getEnergy(a.id)!==100)throw Error('decline changed state');
  for(let i=1;i<=3;i++){
    if(first().completed)throw Error('consent was reused');
    yes(confirm(b.id),'second consent');
    if(snapshot()!==i||total(a)!==i||total(b)!==i||N2.getEnergy(a.id)!==100-5*i)throw Error('each new encounter must count once and cost energy');
  }
  N2.setEnergy(a.id,4);
  first();no(confirm(b.id),'low energy');if(snapshot()!==3||total(a)!==3||N2.getEnergy(a.id)!==4)throw Error('low energy changed state');
  N2.setEnergy(a.id,100);
  const old={id:'m375-dating',male:c,female:a,affection:60,compatibility:65,privateDaily:{day:e.state.day,confirmedIds:[c.id,a.id],intimacyRecorded:true}};
  e.state.dating=[old];const daily=PrivatePartnerDaily;
  let r=daily.view(e,a.id);
  if(r.completedCount!==1||r.confirmedIds.length)throw Error('old consent was carried over');
  own(a);yes(daily.decide(e,a.id,a.id,true),'new first decision');if(total(a)!==3)throw Error('legacy replay');
  own(c);yes(daily.decide(e,c.id,c.id,true),'new second decision');
  own(a);yes(daily.decide(e,a.id,a.id,true),'repeat first decision');if(total(a)!==4)throw Error('new consent was carried over');
  own(c);yes(daily.decide(e,c.id,c.id,true),'repeat second decision');
  if(daily.view(e,a.id).completedCount!==3||total(a)!==5||total(c)!==2)throw Error('repeat daily did not count');
  own(a);const send=()=>yes(M3PartnerInvites.act('send','closeness'),'send invite');
  for(let i=0;i<2;i++){
    own(a);send();no(M3PartnerInvites.act('send','closeness'),'duplicate pending');
    own(c);yes(M3PartnerInvites.act('accept'),'accept separately');no(M3PartnerInvites.act('accept'),'duplicate completion');
  }
  if(total(a)!==7||total(c)!==4||N2.getEnergy(a.id)!==80||N2.getEnergy(c.id)!==80)throw Error('invite cost or stats changed');
  own(a);N2Town.travel('market');N2.gainRapport(b.id,65,{affection:false});
  N2.profile(a.id).personalBalance=1000;
  const draft=()=>({actor:a.id,scene:'market',day:e.state.day,kind:'duo',guests:[b.id]});
  const d=draft(),ids=[a.id,b.id],before=N2.balance(a.id,'personal');
  no(M3StreetPlay.finish(d,[a.id]),'missing consent');yes(M3StreetPlay.finish(d,ids),'first activity');
  no(M3StreetPlay.finish(d,ids),'same draft replay');yes(M3StreetPlay.finish(draft(),ids),'new repeat activity');
  if(N2.balance(a.id,'personal')!==before-156||M3StreetPlay.counts(a.id).market.duo!==2||total(a)!==9)throw Error('repeat street discrepancy');
  N2.save();
  return {day:e.state.day,a:a.id,b:b.id,thread:thread.id};
 });
 await p.reload({waitUntil:'domcontentloaded'});
 assert.deepEqual(await p.evaluate(({a,thread})=>[GameEngine.state.day,PrivateCompanion.snapshot(GameEngine,a).threads.find(r=>r.id===thread).intimateCount,Number(M3Experience.summary(GameEngine,a).total)],res),[res.day,3,9]);
 await p.evaluate(({a,thread})=>GameUI.showPrivateCompanionDesk({actorId:a,threadId:thread}),res);
 await p.locator('[data-pc-fold=intimate] > summary').click();
 await p.locator('#pcIntimate').click();
 const modal=p.locator('#pcIntimateDialog');
 assert.match(await modal.innerText(),/各记 1 次/);
 await modal.locator('[data-pc-intimate-person="'+res.a+'"]').click();
 await modal.locator('[data-pc-intimate-person="'+res.b+'"]').click();
 assert.equal(await modal.isVisible(),false);
 assert.deepEqual(await p.evaluate(({a,thread})=>[PrivateCompanion.snapshot(GameEngine,a).threads.find(r=>r.id===thread).intimateCount,Number(M3Experience.summary(GameEngine,a).total)],res),[4,10]);
 assert.deepEqual(errors,[]);
 console.log('PASS',width,height,'repeat count, exact energy, legacy consent cleared, invitation and activity idempotence, save');
 await p.close();
}
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
