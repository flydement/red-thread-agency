'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9490/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:30,job:'失足妇女',status:'dating'});
   const a=mk('sender','F'),b=mk('recipient','M');
   e.state.members=[];e.state.dating=[{id:'pair',male:b,female:a,affection:72,compatibility:66}];e.state.marriages=[];e.state.friends=[];
   N2.select(GameUI,'sender');N2.gainRapport('recipient',80);
   const D=M393PerformanceStats;
   let log=D.nextVisitorState({}, {id:'sender',type:'market_radish',label:'不计入的观看',interacted:true});
   e.state.m393PerformanceStats=log;
   if(N2Conversation.view('recipient').offers.some(o=>o.kind==='performances'))throw Error('viewer alone should not be listed');
   if(RelationshipDisclosure.list(e,a.id).options.some(o=>o.kind==='performances'))throw Error('viewer alone cannot disclose');
   if(N2Conversation.request('recipient','performances').ok)throw Error('sending as request prohibited');
   for(let i=0;i<2;i++)log=D.nextState(log,{id:'sender',receipt:'qa-'+i,type:'cactus',label:'测试演出',audience:3,interactions:1,completed:true});
   e.state.m393PerformanceStats=log;N2.save();
   N2Conversation.open(GameUI,N2.lookup('recipient'));
  });
  const fold=page.locator('#n2VoluntaryDisclosure');
  await fold.locator('summary').click();
  const option=fold.locator('[data-m3120-offer=performances]');
  assert.match(await option.innerText(),/本人登台场次/);
  await option.getByRole('checkbox').check();await option.getByRole('button').click();
  assert.match(await option.innerText(),/待对方答复/);
  const read=await page.evaluate(()=>{
   const e=GameEngine,letter=e.state.n2Conversation.requests.find(r=>r.kind==='performances'),D=M393PerformanceStats;
   if(letter.snapshot)throw Error('premature disclosure');
   e.state.m393PerformanceStats=D.nextState(e.state.m393PerformanceStats,{id:'sender',receipt:'qa-3',type:'cactus',label:'测试演出',audience:5,interactions:2,completed:true});
   N2.select(GameUI,'recipient');N2Conversation.mail(GameUI);
   return letter.ownDraft120;
  });
  assert.deepEqual(read,[{label:'本人登台场次',value:'2'}]);
  await page.getByRole('button',{name:'我愿意听取'}).click();
  assert.match(await page.locator('#n2DisclosureMail').innerText(),/本人登台场次：2/);
  const neutral=await page.evaluate(()=>{
   const e=GameEngine;N2.select(GameUI,'sender');
   const p=e.state.dating[0],D=RelationshipDisclosure;
   const opt=D.list(e,'sender').options.find(o=>o.kind==='performances');
   const canSendMore=N2Conversation.view('recipient').offers.find(o=>o.kind==='performances');
   const before=[p.affection,p.compatibility,N2.balance('sender','personal')];
   const out=D.discloseBatch(e,'sender',[opt],'plain',()=>0,{personalId:'sender'});
   const after=[p.affection,p.compatibility,N2.balance('sender','personal')];
   M3Marriage.open(GameUI);
   return {q:opt.quantity,sends:canSendMore.ready&&!canSendMore.status,before,after,ok:out.ok,separated:out.separated,
    again:D.list(e,'sender').options.some(o=>o.kind==='performances')};
  });
  assert.equal(neutral.q,3);assert(neutral.sends);assert(neutral.ok);assert.equal(neutral.separated,false);
  assert.equal(neutral.again,false);assert.deepEqual(neutral.before,neutral.after);
  const status=page.locator('[data-m3144-status]').filter({hasText:'已告知 3 场'});
  assert.equal(await status.count(),1);
  assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
