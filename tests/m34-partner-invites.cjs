'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9308',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.satisfaction=70;m.compatibility=80;
    for(const who of [m.male,m.female]){who.age=30;who.trust=60;who.countyHouseholdPressure=false;}
    m.spouseIntimacyPrefs={male:'yes',female:'yes'};e.state.day=10;
    const z=Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),{name:'无关街坊',age:30,status:'single'});
    e.state.members.push(z);N2.select(GameUI,m.male.id);e.state.money=9876;N2.save();
    return {a:m.male.id,b:m.female.id,z:z.id,mid:m.id};
   });
   const part=p.locator('#m34PartnerInvite'),inbox=p.locator('#openInboxBtn');
   const go=async()=>{await inbox.click();await p.locator('#m34LifeInvites').click();};
   const select=async (id,day)=>p.evaluate(({id,day})=>{if(day)GameEngine.state.day=day;N2.select(GameUI,id);N2.save();},{id,day});
   const read=()=>p.evaluate(({mid,a,b})=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===mid);
    return {status:m.m34PartnerInvite?.status,count:m.spouseIntimacyCount||0,each:[a,b].map(id=>SpouseIntimacy.countFor(e,id)),
      trust:[m.male.trust,m.female.trust],money:e.state.money,bals:[N2.balance(a,'personal'),N2.balance(b,'personal')],
      pregnancy:(e.state.spousePregnancyPlans||[]).length,last:m.m34LastIntimacyDay};
   },ids);
   const baseline=await read();
   await p.locator('#n2MyHomeBtn').click();await p.locator('#m34FamilyInvite').click();
   await part.locator('[data-m34-kind=boundaries]').click();
   assert.match(await part.innerText(),/已寄出/);
   assert.equal(await p.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   assert.deepEqual((await read()).trust,baseline.trust);
   await select(ids.z);await inbox.click();assert.equal(await p.locator('#m34LifeInvites').count(),0);
   await select(ids.b);await p.reload({waitUntil:'domcontentloaded'});await inbox.click();
   assert.match(await p.locator('#m34LifeInvites').innerText(),/1 封待答复/);
   await p.locator('#m34LifeInvites').click();await part.locator('[data-m34-act=accept]').click();
   let after=await read();assert.equal(after.count,0);assert.deepEqual(after.trust,[63,63]);
   assert.equal(await p.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   await select(ids.a,11);await go();await part.locator('[data-m34-kind=closeness]').click();
   await select(ids.b);await go();
   // A pending screen must not grandfather consent if a current condition changes.
   await p.evaluate(mid=>{GameEngine.state.marriages.find(m=>m.id===mid).male.countyHouseholdPressure=true;},ids.mid);
   await part.locator('[data-m34-act=accept]').click();assert.match(await part.locator('#m34InviteFeedback').innerText(),/压力/);
   assert.equal((await read()).count,0);
   await p.evaluate(mid=>{GameEngine.state.marriages.find(m=>m.id===mid).male.countyHouseholdPressure=false;},ids.mid);
   await part.locator('[data-m34-act=pause]').click();assert.equal((await read()).status,'declined');assert.equal((await read()).count,0);
   await select(ids.a,12);await go();assert(await part.locator('[data-m34-kind=closeness]').isDisabled());
   await select(ids.b);await go();await part.locator('[data-m34-act=resume]').click();
   await select(ids.a);await go();await part.locator('[data-m34-kind=closeness]').click();
   await select(ids.b,13);await go();await part.locator('[data-m34-act=accept]').click();
   after=await read();assert.equal(after.count,1);assert.deepEqual(after.each,[1,1]);
   assert.equal(after.money,baseline.money);assert.deepEqual(after.bals,baseline.bals);assert.equal(after.pregnancy,baseline.pregnancy);
   // M3.75 (ef52ebd): a same-day repeat closeness invite is allowed with fresh consent; the finished one cannot be accepted twice.
   assert(await part.locator('[data-m34-kind=closeness]').isEnabled());
   assert.equal(await p.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   await select(ids.a,14);await go();await part.locator('[data-m34-kind=closeness]').click();
   await select(ids.b,16);await go();assert.match(await part.innerText(),/上一封邀约已到期/);
   assert.equal(await p.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   assert(await part.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
   if(width===1280){
     // Existing manual interaction must save energy, not merely mutate the in-memory wallet/profile.
     await select(ids.a,17);
     const energy=await p.evaluate(({a,b,mid})=>{
       const e=GameEngine,m=e.state.marriages.find(r=>r.id===mid);N2.setEnergy(a,80);
       m.male.countyHouseholdPressure=m.female.countyHouseholdPressure=false;
       m.spouseIntimacyPrefs={male:'yes',female:'yes'};
       if(SpouseIntimacy.act(e,mid,b,'safe').ok)throw Error('Wrong role accepted');
       if(!SpouseIntimacy.act(e,mid,a,'safe').ok)throw Error('Valid manual action rejected');
       return N2.getEnergy(a);
     },ids);assert.equal(energy,75);
     await p.reload({waitUntil:'domcontentloaded'});assert.equal(await p.evaluate(a=>N2.getEnergy(a),ids.a),75);
   }
   await p.close();console.log('PASS',width,height,'private two-role passage, refusal, pause, pressure, no side effects, expiration and reload');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
