'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded',timeout:60000});
  await p.waitForFunction(()=>window.GameEngine?.state&&window.R4TownProgress,{},{timeout:60000});
  console.log('loaded R4 town');
  const formal=await p.evaluate(()=>[GameEngine.currentSaveKey(),localStorage.getItem(GameEngine.currentSaveKey())]);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);
   const make=(id,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name,age:32,status:'single'});
   e.state.members=[make('town-a','甲'),make('town-b','乙')];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,'town-a');M3Desk.open('town');
  });
  const board=p.locator('#m3Board');
  assert.match(await board.innerText(),/县城手账/);
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{document.querySelectorAll('#m3Board details.r4-town-panel').forEach(el=>el.open=true);});
   assert(await board.evaluate(el=>el.scrollWidth<=el.clientWidth+2),width+' horizontal overflow');
   assert(await board.locator('[data-town-action]').count()>22);
   console.log('PASS town layout',width,height);
  }
  const result=await p.evaluate(()=>{
   const e=GameEngine,s=e.state,raw=localStorage.getItem(e.currentSaveKey());
   const before=JSON.stringify(s.r4TownProgress??null);M3Desk.open('town');
   const readOnly=JSON.stringify(s.r4TownProgress??null)===before&&raw===localStorage.getItem(e.currentSaveKey());
   for(const id of Object.keys(GAME_CONFIG.SCENES).slice(0,5))N2Town.visit(id);
   const money=N2.balance('town-a','personal'),save=N2.save;N2.save=()=>false;
   let failed;const state=JSON.stringify(s);
   let travelFailed;try{travelFailed=N2Town.travel('film_studio');failed=R4TownProgress.run('claim-explore|visit5');}finally{N2.save=save;}
   const rolled=JSON.stringify(s)===state;
   const yes=R4TownProgress.run('claim-explore|visit5'),duplicate=R4TownProgress.run('claim-explore|visit5'),newMoney=N2.balance('town-a','personal');
   N2.select(GameUI,'town-b');const other=R4TownProgress.read();
   return {readOnly,travelFailed:travelFailed.ok,failed:failed.ok,rolled,yes:yes.ok,duplicate:duplicate.ok,delta:newMoney-money,other:Object.keys(other).length};
  });
  assert.deepEqual(result,{readOnly:true,travelFailed:false,failed:false,rolled:true,yes:true,duplicate:false,delta:100,other:0});
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.R4TownProgress&&GameEngine.state);
  const persisted=await p.evaluate(([key,raw])=>{
   const e=GameEngine;
   return [e.isSandbox(),e.state.r4TownProgress.records['p:town-a'].exploration.visit5,
     Object.keys(R4TownProgress.read('town-b')).length,localStorage.getItem(key)===raw];
  },formal);
  assert.equal(persisted[0],true);assert(persisted[1]>0);assert.equal(persisted[2],0);assert.equal(persisted[3],true);
  assert.deepEqual(errors,[]);console.log('PASS live save failure rollback, read view, reward and role isolation');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
