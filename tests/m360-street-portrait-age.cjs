'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[],failed=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().includes('midlife-teahouse')&&!r.ok())failed.push(r.status());});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const seed=await p.evaluate(({distribution})=>{
   const e=GameEngine;e.enterSandbox('fresh');e.state.currentScene='teahouse';e.state.sandboxSpawn.enabled=false;
   const raw=()=>e.generateRandomCharacter('teahouse',{gender:'F',forceRandom:true,youngAdult:true});
   const older={...raw(),id:'char_991001',age:55,greeted:false,look:{templateId:'f_senior_warm',_v2Resolved:true,wardrobeIdx:0},isForeign:false,styleTag:'neighbor'};
   const manual={...older,id:'char_991002',look:{...older.look,_manualLocked:true}};
   const named={...older,id:'c_hexiuying',look:{...older.look}};
   const minor={...older,id:'char_991003',age:17,look:{...older.look}};
   const manualLook=PortraitEngine.resolveLook(manual).templateId,namedLook=PortraitEngine.resolveLook(named).templateId;
   const minorLook=PortraitEngine.resolveLook(minor).templateId;
   let bins=[],adult=[],sandbox=[],configuredVisible=[];
   if(distribution){
    const rnd=Math.random;let state=35145;Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    try{
     bins=[0,0,0,0];
     for(let i=0;i<1000;i++){
      const c=e.generateRandomCharacter('teahouse',{gender:'M',forceRandom:true,streetEncounter:true});
      bins[c.age<18?0:c.age<=35?1:c.age<=45?2:3]++;
     }
     e.state.usedHandcraftedIds=[];
     for(let i=0;i<35;i++){e.refreshSceneCandidates('nightclub');adult.push(...e.state.sceneCandidates.nightclub.map(c=>c.age));}
     e.state.sandboxSpawn={enabled:true,minAge:39,maxAge:39,femalePct:100};
     for(let i=0;i<20;i++)sandbox.push(e.generateRandomCharacter('teahouse',{forceRandom:true,streetEncounter:true}).age);
     e.state.usedHandcraftedIds=GAME_CONFIG.HANDCRAFTED_CHARACTERS.map(c=>c.id);
     e.refreshSceneCandidates('teahouse');configuredVisible=e.state.sceneCandidates.teahouse.map(c=>c.age);
     e.state.sandboxSpawn.enabled=false;
    }finally{Math.random=rnd;}
   }
   e.state.sceneCandidates.teahouse=[older,minor];
   GameUI.openEncounter({type:'candidate',char:older,x:100,y:100});
   return {portrait:older.look.templateId,manualLook,namedLook,minorLook,bins,adult,sandbox,configuredVisible};
  },{distribution:width===320});
  assert.equal(seed.portrait,'f_midlife_tea');assert.equal(seed.manualLook,'f_senior_warm');assert.equal(seed.namedLook,'f_senior_warm');assert.notEqual(seed.minorLook,'f_midlife_tea');
  if(width===320){
   const [young,main,middle,older]=seed.bins;assert.ok(young>=7&&young<45,seed.bins);assert.ok(main>=740&&main<860,seed.bins);assert.ok(middle>=100&&middle<200,seed.bins);assert.ok(older>=10&&older<60,seed.bins);
   assert.ok(seed.adult.length>90&&seed.adult.every(n=>n>=18));
   assert.ok(seed.sandbox.every(n=>n===39));
   assert.ok(seed.configuredVisible.length>=3&&seed.configuredVisible.every(n=>n===39));
  }
  assert.match(await p.locator('#encounterName').innerText(),/古榕茶馆偶遇的女士/);
  assert.match(await p.locator('#encounterMeta').innerText(),/约55岁/);
  await p.waitForFunction(()=>{const i=document.querySelector('#encounterPortrait img');return i?.complete&&i.naturalWidth===360&&!i.dataset.portraitRequest&&!i.src.startsWith('data:image/svg');});
  if(width===390)await p.screenshot({path:'/tmp/m360-actual.png'});
  assert.deepEqual(failed,[]);
  await p.evaluate(()=>{GameUI.openEncounter({type:'candidate',char:GameEngine.state.sceneCandidates.teahouse[1],x:100,y:100});});
  assert.match(await p.locator('#encounterName').innerText(),/年轻路人/);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,JSON.stringify(seed.bins),'draw, no manual swap, an adult-only night scene, sandbox, rendered art and title');await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
