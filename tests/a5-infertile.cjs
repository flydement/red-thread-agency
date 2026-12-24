'use strict';
// 天生绝育: no act starts a pregnancy; 五十度灰 skips the pregnancy checks; without the trait the old rules stay.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});try{
 for(const [width,height] of [[390,844],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.GameUI?.world&&window.N2?.infertile);
  const o=await p.evaluate(()=>{
   const e=GameEngine,o={};e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,g='F',age=28)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:g,youngAdult:true}),id,name:id,age,gender:g,orientation:'hetero',appTier:4,status:'single',isUnmarriedPregnant:false,childPlanPreference:true});
   const she=make('she'),plain=make('plain'),man=make('man','M'),man2=make('man2','M');e.state.members=[she,plain,man,man2];
   const teen={...make('teen'),age:17};e.state.members.push(teen);
   o.teen=[e.addUnspokenSecret('teen','天生绝育').ok,e.getUnspokenSecretPresets(teen).includes('天生绝育')];
   o.before=N2.hotelPregnancy;N2.select(GameUI,'she');
   const add=e.addUnspokenSecret('she','天生绝育');o.add=[add.ok,/不会怀孕/.test(add.msg)];
   o.flags=[N2.infertile('she'),N2.protected('she'),FamilyLife.canStartPregnancy(she),FamilyLife.canStartPregnancy(plain),FamilyLife.canFatherBirth(man)];
   e.addUnspokenSecret('man2','天生绝育');o.man=FamilyLife.canFatherBirth(man2);
   o.anon=AnonymousLedger.eligibleMothers?.(e,[she,plain,man])?.map(x=>x.id);
   delete o.before;
   N2.setEnergy('she',100);e.saveGame();N2Street.openShop(GameUI,'pawn');return o;
  });
  assert.deepEqual([o.teen,o.add,o.flags,o.man],[[false,false],[true,true],[true,true,false,true,true],false]);
  const btn=k=>p.locator('#n2StreetPanel [data-n2-street='+k+']'),state=id=>p.evaluate(id=>{const c=N2.lookup(id),q=N2.profile(id);return [c.isUnmarriedPregnant===true,q.bodyFeastCount||0,q.fiftyShadesCount||0,q.personalBalance];},id);
  const m0=(await state('she'))[3];await btn('pawnFeast').click();let s=await state('she');assert.deepEqual(s.slice(0,3),[false,1,0]);assert.ok(s[3]>=m0+10000);
  assert.match(await p.locator('#n2StreetPanel').innerText(),/天生绝育，没有怀孕/);
  const ready=(id,x={})=>p.evaluate(([id,x])=>{N2.select(GameUI,id);Object.assign(N2.profile(id),{charm:100,appeal:100,flirt:100,sterile:false,contraceptionUntil:0},x);N2.setEnergy(id,100);if(!N2Items.getCount('sex_key',id))N2Items.addItem('sex_key',1,id);N2Street.openShop(GameUI,'pawn');},[id,x]);
  // The trait skips the pregnancy, sterilisation and contraception checks, but not the other ones.
  await ready('she',{sterile:true,contraceptionUntil:9999});assert.equal(await btn('pawnFiftyShades').isDisabled(),false);
  await ready('she',{charm:50});assert.equal(await btn('pawnFiftyShades').isDisabled(),true);
  await ready('she');await btn('pawnFiftyShades').click();s=await state('she');assert.deepEqual(s.slice(0,3),[false,1,1]);assert.ok(s[3]>=m0+500000);
  await ready('plain',{sterile:true});assert.equal(await btn('pawnFiftyShades').isDisabled(),true);
  await ready('plain');await btn('pawnFiftyShades').click();assert.deepEqual((await state('plain')).slice(0,3),[true,0,1]);
  const kept=await p.evaluate(()=>{const e=GameEngine;e.saveGame();e.removeUnspokenSecret('she','天生绝育');const c=FamilyLife.canStartPregnancy(N2.lookup('she'));e.addUnspokenSecret('she','天生绝育');e.saveGame();return c;});assert.equal(kept,true);
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.GameUI?.world&&window.N2?.infertile);
  assert.deepEqual(await p.evaluate(()=>[N2.infertile('she'),N2.protected('she'),N2.infertile('plain')]),[true,true,false]);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,'a5 infertile: no pregnancy, pawn events paid, checks skipped only with the trait, removal, reload');
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
