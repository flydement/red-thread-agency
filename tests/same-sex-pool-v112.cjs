'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9047',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const create=(name,gender,orientation)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
      {name,gender,orientation,age:31,status:'single',starred:false,needsParentConfirm:false,favorsCrossBorderMarriage:false,exes:[]});
    const a=create('同性发起方','F','same_sex'),b=create('同性候选','F','same_sex'),
      c=create('双性候选','F','bisexual'),d=create('异性取向女','F','hetero'),f=create('异性取向男','M','hetero');
    e.state.members=[a,b,c,d,f];
    e.state.selectedMaleId=a.id;e.state.selectedFemaleId=d.id;
    GameUI.allowFreePair=false;GameUI.setTab('matchboard');
    return {a:a.id,b:b.id,c:c.id,d:d.id,f:f.id};
   });
   const dropdown=p.locator('#selectFemalePin'),toggle=p.locator('#btnToggleFreePair');
   const values=()=>dropdown.locator('option').evaluateAll(items=>items.map(el=>el.value));
   assert.deepEqual(new Set(await values()),new Set([ids.b,ids.c]));
   assert.notEqual(await dropdown.inputValue(),ids.d);
   await toggle.click();
   assert.equal(await toggle.getAttribute('aria-pressed'),'true');
   assert.ok((await values()).includes(ids.d));
   await dropdown.selectOption(ids.d);
   await toggle.click();
   assert.equal(await toggle.getAttribute('aria-pressed'),'false');
   assert.deepEqual(new Set(await values()),new Set([ids.b,ids.c]));
   assert.notEqual(await dropdown.inputValue(),ids.d);
   const report=await p.evaluate(({a,b,c,d,f})=>{
    const e=GameEngine;
    const all=e.getMatchboardPools(false);
    const flags=[...all.rightCandidatesFor(e.state.members.find(p=>p.id===c))].map(p=>p.id);
    const fake=[];
    const prev=e.evaluatePair.bind(e);
    e.evaluatePair=(a,b)=>{fake.push([a,b]);return prev(a,b);};
    e.recommendBestPair({allowFreePair:false});
    const invalid=fake.filter(([a,b])=>!RelationshipOrientation.mutual(
      e.state.members.find(x=>x.id===a),e.state.members.find(x=>x.id===b)));
    e.evaluatePair=prev;
    e.state.members=e.state.members.filter(x=>[a,d].includes(x.id));
    e.state.selectedMaleId=a;GameUI.setTab('matchboard');
    return {hasOpposite:flags.includes(f),hasCompatible:flags.includes(a)&&flags.includes(b),
      hasIncompatible:flags.includes(d),invalid:invalid.length};
   },ids);
   assert.deepEqual(report,{hasOpposite:true,hasCompatible:true,hasIncompatible:false,invalid:0});
   assert.equal(await toggle.isVisible(),true,'toggle remains available if filtered pool is empty');
   await toggle.click();assert.equal(await dropdown.inputValue(),ids.d);
   await toggle.click();assert.equal(await dropdown.count(),0);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'orientation gating, explicit toggle, stale selections, recommend and empty state');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
