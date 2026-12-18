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
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9042',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];
    for(const x of [m.male,m.female])Object.assign(x,{age:32,orientation:'hetero'});
    const mk=(name,gender,orientation,age=30)=>{
      const x=Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
       {name,gender,orientation,age,status:'single',needsParentConfirm:false,favorsCrossBorderMarriage:false,exes:[],anonymousPreference:true});
      e.state.members.push(x);return x.id;
    };
    return {mid:m.id,male:m.male.id,wife:m.female.id,sat:m.satisfaction,mismatch:e.getCoupleMismatchProfile(m).score,
      a:mk('本人测试','F','hetero'),b:mk('异性可选','M','hetero'),c:mk('同性可选','F','same_sex'),d:mk('同性不匹配','F','hetero'),minor:mk('未成年测试','F','hetero',17)};
   });
   async function show(id,opts={}){
    await p.evaluate(({id,opts})=>{
      const who=GameEngine.findCharacterTarget(id,opts);
      GameUI.openCharacterProfileModal(who.char,opts);
    },{id,opts});
   }
   await show(seed.a);
   const fold=p.locator('#profileOrientation');
   await fold.locator('summary').click();
   assert.deepEqual(await fold.locator('option').allTextContents(),['异性','同性','双性']);
   await fold.locator('select').selectOption('bisexual');
   await fold.locator('#profileOrientationSave').click();
   assert.match(await fold.locator('[role=status]').innerText(),/双性/);
   assert.equal(await fold.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#btnCloseProfile').click();
   const gates=await p.evaluate(({a,b,c,d,minor})=>{
    const e=GameEngine;
    e.state.selectedMaleId=a;
    const pool=e.getMatchboardPools().rightPool;
    const person=id=>e.findCharacterTarget(id).char;
    const minors=RelationshipOrientation.set(e,minor,{},'bisexual');
    return [pool.some(x=>x.id===b),pool.some(x=>x.id===c),pool.some(x=>x.id===d),
      e.romanticPreferenceReason(person(a),person(b)),e.romanticPreferenceReason(person(a),person(c)),
      e.romanticPreferenceReason(person(a),person(d)),minors.ok];
   },seed);
   assert.deepEqual(gates.slice(0,5),[true,true,false,'','']);assert.match(gates[5],/未匹配/);assert.equal(gates[6],false);
   await show(seed.wife,{isMarried:true,marriageId:seed.mid,role:'female'});
   await fold.locator('summary').click();
   await fold.locator('select').selectOption('same_sex');
   await fold.locator('#profileOrientationSave').click();
   await p.locator('#btnCloseProfile').click();
   assert.deepEqual(await p.evaluate(id=>{
    const e=GameEngine,m=e.state.marriages.find(m=>m.id===id);
    return [m.satisfaction,e.getCoupleMismatchProfile(m).score,m.male.orientation,m.female.orientation];
   },seed.mid),[seed.sat,seed.mismatch,'hetero','same_sex']);
   await p.reload({waitUntil:'domcontentloaded'});
   await show(seed.a);
   assert.equal(await fold.locator('select').inputValue(),'bisexual');
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'profile choices, dual matching, explicit limits, existing marriage, reload');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
