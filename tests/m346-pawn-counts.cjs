'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9366/M3/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id,age:28,gender:'F',appTier:4,status:'single',isUnmarriedPregnant:false});
   const a=make('m346-feast'),b=make('m346-fifty');e.state.members=[a,b];N2.select(GameUI,a.id);
   N2.setEnergy(a.id,100);N2Street.openShop(GameUI,'pawn');return [a.id,b.id];
  });
  const counts=()=>p.evaluate(ids=>ids.map(id=>{const s=M3Experience.summary(GameEngine,id),p=N2.profile(id);return [Number(s.total),Number(s.protectedCount),p.bodyFeastCount,p.fiftyShadesCount,p.sellBodyCount];}),ids);
  const btn=k=>p.locator('[data-n2-street='+k+']');
  await btn('pawnLabor').click();assert.deepEqual(await counts(),[[0,0,0,0,0],[0,0,0,0,0]]);
  await p.evaluate(a=>{N2.setEnergy(a,100);N2Street.openShop(GameUI,'pawn');},ids[0]);
  await btn('pawnFeast').click();assert.deepEqual(await counts(),[[5,5,1,0,5],[0,0,0,0,0]]);
  await p.evaluate(b=>{
   N2.select(GameUI,b);Object.assign(N2.profile(b),{charm:100,appeal:100,flirt:100,sterile:false,contraceptionUntil:0});
   N2.setEnergy(b,100);N2Street.openShop(GameUI,'pawn');
  },ids[1]);
  assert.equal(await btn('pawnFiftyShades').isDisabled(),true);
  assert.deepEqual(await counts(),[[5,5,1,0,5],[0,0,0,0,0]]);
  await p.evaluate(b=>{N2Items.addItem('sex_key',1,b);N2Street.openShop(GameUI,'pawn');},ids[1]);
  await btn('pawnFiftyShades').click();assert.deepEqual(await counts(),[[5,5,1,0,5],[50,50,0,1,50]]);
  await p.reload({waitUntil:'domcontentloaded'});assert.deepEqual(await counts(),[[5,5,1,0,5],[50,50,0,1,50]]);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'actual pawn settlement weighted once, requirements, no double and reload');
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
