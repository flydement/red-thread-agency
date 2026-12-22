'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9503/',{waitUntil:'domcontentloaded'});
  const setup=await p.evaluate(()=>{
   const e=GameEngine,h=M3174ProfileHealth,d=M386ExperienceDetails;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
   const m=e.state.marriages[0];
   for(const q of [m.male,m.female]){q.age=30;q.countyHouseholdPressure=false;}
   m.compatibility=80;m.satisfaction=70;m.spouseIntimacyPrefs={male:'yes',female:'yes'};
   N2.select(GameUI,m.female.id);N2.setEnergy(m.female.id,100);N2.save();
   window.pwTest={m,act:types=>d.withTypes(e,[m.male,m.female],types,()=>SpouseIntimacy.act(e,m.id,m.female.id,'safe'))};
   GameUI.openModal('<section id="m3187Types">'+d.activityMarkup(e,[m.male,m.female])+'</section>');
   return {fist:h.partsForType('fist'),intox:h.partsForType('intoxication'),oral:h.partsForType('oral'),map:h.partLabels('fist'),
     rates:h.charges({intoxication:1},1)};
  });
  const model=await p.evaluate(()=>{
    const h=M3174ProfileHealth,id='status-proof';
    const sample={day:4,n2:{profiles:{['p:'+id]:{health174:{overall:0,
      parts:{hands:30,feet:0,anus:15},cleanliness:{overall:20,parts:{hands:70}},
      conditions:{stage_anal_injury:{completed:0,lastDay:null}}}}}}};
    const before=h.multiplier({state:sample},[{id}],['hand']);
    h.recoverDay(sample);const q=h.read({state:sample},id);
    const get=k=>q.parts.find(p=>p.id===k).value;
    return {before,overall:q.overall,clean:q.overallCleanliness,hp:['hands','feet','anus'].map(get)};
  });
  assert(Math.abs(model.before-(.7+.0015*(24+60)))<1e-10);
  assert.deepEqual([model.overall,model.clean,model.hp],[0,70,[40,0,15]]);
  assert.deepEqual(setup.fist,['pelvis']);
  assert.deepEqual(setup.map,['阴部']);
  assert.deepEqual(setup.intox,['upper','head','mouth']);
  assert.deepEqual(setup.oral,['mouth']);
  assert.deepEqual(setup.rates.overall,{health:1,clean:4});
  assert.match(await p.locator('[data-m398-type][value="fist"] + span').textContent(),/阴部/);
  assert((await p.evaluate(()=>pwTest.act(['fist']))).ok);
  const r=p.locator('#m3186Settlement');
  assert.match(await r.innerText(),/阴部健康度[\s\S]*−6 点[\s\S]*阴部整洁度[\s\S]*−18 点/);
  assert.doesNotMatch(await r.innerText(),/口部健康度|口部整洁度/);
  const result=await p.evaluate(()=>{
   const e=GameEngine,h=M3174ProfileHealth,m=pwTest.m,p=N2.profile(m.female.id),profile=()=>h.read(e,m.female.id);
   const val=(key)=>profile().parts.find(x=>x.id===key);
   const blockedBefore=M386ExperienceDetails.healthBlock(e,[m.male,m.female],{types:['fist']});
   p.health174.parts.mouth=21;p.health174.parts.pelvis=59;p.health174.parts.feet=0;
   p.health174.cleanliness.parts.feet=10;N2.save();
   const blocked=M386ExperienceDetails.healthBlock(e,[m.male,m.female],{types:['fist']});
   const wrongBlock=M386ExperienceDetails.healthBlock(e,[m.male,m.female],{types:['oral']});
   const before=val('mouth').value,energy=N2.getEnergy(m.female.id),warn=[];
   window.confirm=msg=>{warn.push(msg);return false;};
   const cancelled=pwTest.act(['oral']);const afterCancel=[val('mouth').value,N2.getEnergy(m.female.id)];
   window.confirm=msg=>{warn.push(msg);return true;};
   const ok=pwTest.act(['oral']);const afterOK=[val('mouth').value,val('mouth').cleanliness];
   e.state.day++;h.recoverDay(e.state);h.recoverDay(e.state);
   return {blockedBefore,blocked,wrongBlock,before,energy,cancelled,afterCancel,ok,afterOK,warn,night:[val('mouth').value,val('mouth').cleanliness,val('feet').value,val('feet').cleanliness]};
  });
  assert.equal(result.blockedBefore,'');assert.match(result.blocked,/阴部健康度/);assert.equal(result.wrongBlock,'');
  assert.equal(result.cancelled.ok,false);assert.deepEqual(result.afterCancel,[result.before,result.energy]);
  assert(result.ok.ok);assert.deepEqual(result.afterOK,[19,90]);
  assert.equal(result.warn.length,2);assert.match(result.warn[0],/口部：21 → 19/);
  assert.deepEqual(result.night,[29,100,0,60]);
  await p.evaluate(()=>{N2.profile(N2.actor().id).personalBalance=300;N2Street.openShop(GameUI,'clinic');});
  await p.locator('[data-n2-street="repair-feet"]').click();
  const fixed=await p.evaluate(()=>{
    const id=N2.actor().id,foot=M3174ProfileHealth.read(GameEngine,id).parts.find(x=>x.id==='feet');
    return [foot.value,foot.cleanliness,N2.balance(id,'personal')];
  });
  assert.deepEqual(fixed,[60,60,100]);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS mapped wear, committed receipt, low-health confirmation and overnight caps',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
