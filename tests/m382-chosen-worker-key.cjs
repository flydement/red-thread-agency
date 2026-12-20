'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8894/M3/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const create=(tag,job)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'m382-'+tag,age:28,gender:'F',appTier:4,status:'single',job,needsParentConfirm:false,isUnmarriedPregnant:false});
   const a=create('chosen','失足妇女'),b=create('stocked','失足妇女'),c=create('inactive','职员'),d=create('unqualified','失足妇女');
   e.state.members=[a,b,c,d];
   for(const actor of [a,b,c,d]){
    N2.select(GameUI,actor.id);
    Object.assign(N2.profile(actor.id),{charm:100,appeal:100,flirt:100,sterile:false,contraceptionUntil:0});
    N2.setEnergy(actor.id,100);
    const out=N2.addUnspokenSecret(actor.id,'天选小姐之人');if(!out?.ok)throw Error(out?.msg);
   }
   N2.profile(d.id).sterile=true;
   N2Items.addItem('sex_key',2,b.id);
   return [a.id,b.id,c.id,d.id];
  });
  const choose=async id=>p.evaluate(id=>{N2.select(GameUI,id);N2Street.openShop(GameUI,'pawn');},id);
  const btn=p.locator('#n2StreetPanel [data-n2-street=pawnFiftyShades]');
  const result=async id=>p.evaluate(id=>{const o=N2.profile(id);return [N2Items.getCount('sex_key',id),o.fiftyShadesCount,Number(M3Experience.summary(GameEngine,id).total)];},id);
  await choose(ids[3]);assert.equal(await btn.isDisabled(),true);
  assert.match(await btn.locator('xpath=ancestor::article').innerText(),/绝育/);
  await choose(ids[2]);assert.equal(await btn.isDisabled(),true);
  assert.match(await btn.locator('xpath=ancestor::article').innerText(),/需持有.*性钥匙/);
  await choose(ids[0]);assert.equal(await btn.isEnabled(),true);
  assert.match(await btn.locator('xpath=ancestor::article').innerText(),/无需钥匙/);
  await btn.click();assert.deepEqual(await result(ids[0]),[0,1,50]);
  await choose(ids[1]);await btn.click();assert.deepEqual(await result(ids[1]),[2,1,50]);
  await p.evaluate(id=>{N2Items.addItem('sex_key',1,id);},ids[2]);
  await choose(ids[2]);await btn.click();assert.deepEqual(await result(ids[2]),[0,1,50]);
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await result(ids[1]),[2,1,50]);assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'active perk waives key only, inactive consumes, eligibility and persistence preserved');
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
