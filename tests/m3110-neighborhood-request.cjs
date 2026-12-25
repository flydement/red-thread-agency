'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;padding:12px}#modalSheet{margin:auto;max-width:760px}</style><div id="modalSheet"></div>');
  await p.addStyleTag({path:path.join(__dirname,'../styles-m3109-life-plan.css')});
  await p.evaluate(()=>{
   const mk=(id,age)=>({id,name:'角色'+id,age,gender:id==='a'?'F':'M'});
   const [a,b,c,d]=[mk('a',26),mk('b',25),mk('c',29),mk('d',17)];
   c.n2TalkPreference=false;
   window.f={a,b,c,d,actor:a,enabled:true,coins:0,profiles:{a:{},b:{},c:{},d:{}}};
   window.GameEngine={state:{day:1,period:0,currentScene:'park',n2:{},marriages:[]}};
   window.CountyChronicle={data:()=>({adults:f.enabled})};
   window.FamilyLife={related:()=>false};
   window.GAME_CONFIG={SCENES:Object.fromEntries(['park','market','station','teahouse'].map(id=>[id,{id,name:id}]))};
   const people=[a,b,c,d];
   window.N2={actor:()=>f.actor,selectedId:()=>f.actor.id,people:()=>people,lookup:id=>people.find(x=>x.id===id),
    playable:x=>Boolean(x&&x.age>=18&&!x.dead),profile:id=>f.profiles[id],save(){},credit(n,id,{source}){if(id!=='a'||source!=='personal')return false;f.coins+=n;return true;},
    rapport:()=>0,conversationKing:()=>false,talk:()=>({ok:true}),personalProgress(){}};
   window.PortraitEngine={renderPortraitSVG:()=>'<svg></svg>'};
   window.N2Conversation={open(ui,peer){f.opened=peer.id;}};
   window.ui={openModal(s){document.getElementById('modalSheet').innerHTML=s;},escapeAttr:s=>s,toast(){},closeModal(){}};
  });
  for(const file of ['n2Town.js','n2Talk.js','m3Experience.js'])await p.addScriptTag({path:path.join(__dirname,'../js',file)});
  await p.evaluate(()=>{f.enabled=false;N2Town.openRequests(ui);});
  assert.equal(await p.locator('.m3110-request-card').count(),3);
  await p.evaluate(()=>{f.enabled=true;N2Town.openRequests(ui);});
  const cards=p.locator('.m3110-request-card');assert.equal(await cards.count(),4);
  assert.match(await cards.last().innerText(),/欲火难耐.*角色b/s);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await p.evaluate(()=>N2Town.acceptRequest('privateMeet','c').ok),false);
  await p.locator('[data-n2-neighborhood-request=privateMeet]').click();
  assert.equal(await cards.count(),1);
  assert.equal(await p.evaluate(()=>N2Town.acceptRequest('help').ok),false);
  await p.locator('[data-m3110-request-talk]').click();
  assert.equal(await p.evaluate(()=>f.opened),'b');
  const progress=()=>p.evaluate(()=>N2Town.requests().completed);
  await p.evaluate(()=>M3Experience.record(GameEngine,[f.a,f.b],{activity:'hotel'}));
  assert.equal(await progress(),0);
  assert.equal(await p.evaluate(()=>N2Talk.begin('b','daily').ok),true);
  assert.equal(await progress(),1);
  await p.evaluate(()=>{M3Experience.record(GameEngine,[f.a,f.b],{activity:'contest'});M3Experience.record(GameEngine,[f.a,f.c],{activity:'street'});});
  assert.equal(await progress(),1);
  await p.evaluate(()=>{M3Experience.record(GameEngine,[f.a,f.b],{activity:'hotel'});N2Town.openRequests(ui);});
  assert.equal(await progress(),2);
  await p.locator('#n2ClaimNeighborhoodRequest').click();
  assert.equal(await p.evaluate(()=>f.coins),180);
  assert.equal(await p.evaluate(()=>N2Town.claimRequest().ok),false);
  await p.evaluate(()=>{GameEngine.state.day=5;f.c.n2TalkPreference=true;});
  assert.equal(await progress(),0);
  assert.equal(await p.evaluate(()=>N2Town.requests().offers.length),4);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'commission stage order, fixed target, expiry, single payment');
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
