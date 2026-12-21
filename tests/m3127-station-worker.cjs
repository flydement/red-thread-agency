'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const width of [320,390,844,1280]){
   const page=await b.newPage({viewport:{width,height:width===844?390:844}});
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8127/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>GameEngine.state?.members?.length && window.GameUI?.world);
   const result=await page.evaluate(async()=>{
    const e=GameEngine, s=e.state;
    const roll=(value, fn)=>{const old=Math.random; try{Math.random=()=>value;return fn();}finally{Math.random=old;}};
    const candidate=(value,scene,opts={})=>roll(value,()=>e.generateRandomCharacter(scene,{streetEncounter:true,forceRandom:true,...opts}));
    const low=candidate(0,'station'),high=candidate(.139,'station'),outside=candidate(.14,'station');
    const otherScenes=Object.keys(GAME_CONFIG.SCENES).filter(key=>!['station','industrial'].includes(key)).every(id=>candidate(0,id).job!=='农民工');
    const industrial=[candidate(.299,'industrial'),candidate(.30,'industrial'),candidate(.149,'industrial',{skipLocalStreetCareer:true})].map(p=>p.job);
    const edges=(()=>{const old=Math.random;let index=0;try{Math.random=()=>index++===0?.001:.999;return e.generateRandomCharacter('station',{streetEncounter:true,forceRandom:true});}finally{Math.random=old;}})();
    const notStreet=candidate(.1,'station',{streetEncounter:false});
    const female=candidate(.1,'station',{gender:'F'});
    const sandbox=s.sandboxSpawn;
    s.sandboxSpawn={enabled:true,minAge:23,maxAge:23,femalePct:0};
    const testSandbox=candidate(0,'station');
    s.sandboxSpawn=sandbox;
    const actor=s.members.find(N2.playable);GameUI.closeModal();N2.select(GameUI,actor.id);
    s.usedHandcraftedIds.push(...GAME_CONFIG.HANDCRAFTED_CHARACTERS.filter(x=>x.scenePool==='station').map(x=>x.id));
    s.sceneCandidates.station=[];
    const traveled=roll(.1,()=>N2Town.travel('station'));
    const workers=N2Town.nearby().filter(x=>x.job==='农民工');
    const npc=N2Town.host();
    N2.openPeerProfile(GameUI,workers[0]);
    const image=await PortraitEngine.loadExactPortrait(workers[0],workers[0].look.templateId,{mode:'avatar'});
    const face=await PortraitEngine.loadExactPortrait(workers[0],workers[0].look.templateId);
    return {low,high,outside,industrial,otherScenes,edges,notStreet,female,testSandbox,traveled,workers,npc,avatar:image?.startsWith('data:image/'),full:face?.startsWith('data:image/')};
   });
   assert.equal(result.low.age,45);assert.equal(result.edges.age,50);
   assert.equal(result.low.job,'农民工');assert.equal(result.high.job,'农民工');
   assert.equal(result.low.rareOccName,null);assert.equal(result.low.look.templateId,'m_station_site_worker');
   assert.notEqual(result.outside.job,'农民工');assert.deepEqual(result.industrial.map(job=>job==='农民工'),[true,false,false]);assert.equal(result.otherScenes,true);
   assert.notEqual(result.notStreet.job,'农民工');assert.notEqual(result.female.job,'农民工');
   assert.equal(result.testSandbox.age,23);assert.notEqual(result.testSandbox.job,'农民工');
   assert.equal(result.traveled.ok,true);assert.equal(result.workers.length,1);assert.equal(result.npc.name,'小卖部老赵');
   assert.equal(result.avatar,true);assert.equal(result.full,true);
   assert.match(await page.locator('#modalSheet').innerText(),/农民工/);
   assert.equal(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(width===320&&process.env.SCREENSHOT)await page.locator('#modalSheet').screenshot({path:process.env.SCREENSHOT});
   console.log(width,'PASS station selection, existing host, no off-location spawning, exact full/avatar and layout');
   await page.close();
  }
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
