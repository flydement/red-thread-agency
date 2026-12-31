'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const out=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');e.state.sandboxSpawn.enabled=false;
   const ids=Object.keys(GAME_CONFIG.SCENES).filter(id=>id!=='shop'),rnd=Math.random,bins={},adult=[];
   let seed=17463;
   try{
    for(const id of ids){
     const sc=GAME_CONFIG.SCENES[id];if(sc.adultOnly)adult.push(id);
     bins[id]=[0,0,0,0];
     for(let i=0;i<100;i++){
      let first=true;
      Math.random=()=>{if(first){first=false;return (i+.5)/100;}seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      // M3.127/M3.157 (a555521, d607d16) added a 45–50 local 农民工 roll for station/industrial (js/config.js:278,305;
      // js/engine.js:900-907) that consumes the first random; skip it so the scene age curve itself is sampled.
      const {age}=e.generateRandomCharacter(id,{forceRandom:true,gender:'M',streetEncounter:true,skipLocalStreetCareer:true});
      bins[id][age<18?0:age<=35?1:age<=45?2:3]++;
     }
    }
    Math.random=rnd;
    const marker={id:'char_998123',age:54};
    e.state.sceneCandidates.teahouse=[marker];e.state.currentScene='market';e.state.level=100;
    N2Town.travel('teahouse');
    const unchanged=e.state.sceneCandidates.teahouse.includes(marker)&&marker.age===54;
    e.state.sandboxSpawn={enabled:true,minAge:41,maxAge:41,femalePct:100};
    e.state.usedHandcraftedIds=GAME_CONFIG.HANDCRAFTED_CHARACTERS.map(c=>c.id);
    const sandbox=ids.map(id=>{e.refreshSceneCandidates(id);return e.state.sceneCandidates[id].every(c=>c.age===41);});
    return {bins,adult,unchanged,sandbox};
   }finally{Math.random=rnd;}
  });
  assert.equal(Object.keys(out.bins).length,21);
  assert.equal(new Set(Object.values(out.bins).map(x=>x.join())).size,21);
  for(const v of Object.values(out.bins)){assert.equal(v.reduce((a,b)=>a+b,0),100);assert.ok(v[1]>v[2]&&v[2]>v[3]&&v[3]<=12&&v[0]<=5);}
  for(const id of out.adult)assert.equal(out.bins[id][0],0);
  assert.deepEqual(out.bins.milktea,[5,89,5,1]);assert.deepEqual(out.bins.nightclub,[0,93,6,1]);assert.deepEqual(out.bins.teahouse,[1,68,24,7]);assert.deepEqual(out.bins.mahjong,[0,63,25,12]);
  assert.ok(out.unchanged&&out.sandbox.every(Boolean));
  console.log('PASS 21 uniquely weighted scenes, all 2,100 age rolls, adult nightlife, current visitor retention, custom sandbox range');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
