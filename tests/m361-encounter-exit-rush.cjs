'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,570],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const info=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');e.state.currentScene='teahouse';
   const char=e.generateRandomCharacter('teahouse',{forceRandom:true,youngAdult:true});char.greeted=false;
   GameUI.openEncounter({type:'candidate',char,x:100,y:100});
   // Exercise overflow even on a desktop: custom interactions can make the drawer long.
   const extra=document.createElement('p');extra.style.height='1200px';extra.textContent='对话末尾';document.querySelector('#encounterActions').append(extra);
   return document.querySelector('#closeEncounterBtn').getBoundingClientRect().height;
  });
  assert.ok(info>=44);
  await p.locator('#encounterCard').evaluate(el=>{el.scrollTop=el.scrollHeight;});
  const exit=await p.locator('#closeEncounterBtn').evaluate(el=>{
   const r=el.getBoundingClientRect(),card=document.querySelector('#encounterCard'),c=card.getBoundingClientRect();
   return {scroll:card.scrollTop,over:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el,visible:r.top>=c.top&&r.bottom<=c.bottom};
  });
  assert.ok(exit.scroll>150&&exit.visible&&exit.over,JSON.stringify(exit));
  await p.locator('#closeEncounterBtn').click();assert.equal(await p.locator('#encounterDrawer').isVisible(),false);
  const checks=await p.evaluate(()=>{
   const e=GameEngine,make=(name,age)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),name,age,status:'single',willingness:100,countyHouseholdPressure:false,needsParentConfirm:false,n2TalkPreference:true,n2OutingPreference:true});
   const a=make('发起者',34),d=make('谢绝者',33),u=make('未成年',17),q=make('无答复',26),w=make('同意者',24);
   e.state.members=[a,d,u,q,w];N2.select(GameUI,a.id);
   d.n2OutingPreference=false;delete q.n2OutingPreference;N2.recognize(d);
   const money=N2.balance(a.id,'personal'),office=e.state.money;
   const denied=N2Life.forceDate(d.id,'park'),minor=N2Life.forceDate(u.id,'park'),noReply=N2Life.forceDate(q.id,'park');
   const blocked=[denied.ok,minor.ok,noReply.ok,N2.balance(a.id,'personal')===money,(e.state.n2Outings||[]).length,N2.known(q.id)];
   // Accepted future plans need normal attendance and shouldn't secretly be displaced by an accelerated visit.
   e.state.n2Outings=[{id:'test_reserved',from:a.id,to:d.id,place:'teahouse',status:'accepted',day:e.state.day,attendance:[]}];
   const conflict=N2Life.forceDate(w.id,'park');e.state.n2Outings=[];
   const pocket=N2.profile(a.id),field=pocket.personalBalance;pocket.personalBalance=1;pocket.balance=1;
   const low=N2Life.forceDate(w.id,'park'),knownWhenPoor=N2.known(w.id);pocket.personalBalance=field;pocket.balance=field;
   const allowed=N2Life.forceDate(w.id,'park');
   GameUI.closeModal();N2Life.open(GameUI,'invite','',d.id);
   return {blocked,conflict:conflict.ok,low:low.ok,knownWhenPoor,allowed:allowed.ok,charge:money-N2.balance(a.id,'personal'),officeSame:office===e.state.money};
  });
  assert.deepEqual(checks,{blocked:[false,false,false,true,0,false],conflict:false,low:false,knownWhenPoor:false,allowed:true,charge:300,officeSame:true});
  assert.ok(await p.locator('#n2LifeForceDate').isDisabled());
  assert.match(await p.locator('#n2LifeRushHint').innerText(),/未扣费/);
  assert.deepEqual(errors,[]);console.log('PASS',width,height,'sticky exit at bottom, adult/willingness/availability checks, charge and contact only on success');
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
