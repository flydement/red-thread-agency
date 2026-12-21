'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9465/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,gender,age:29,status:'single',n2TalkPreference:true,anonymousPreference:true});
    const a=make('提议方','F'),b=make('拒绝方','M');
    b.anonymousPreference=false;e.state.members=[a,b];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    N2.select(GameUI,a.id);N2.recognize(b);N2.save();N2Relations.open(GameUI,b);
  });
  const root=p.locator('#n2RelationshipPanel'),requests=root.locator('#n2AdultRequests'),sheet=p.locator('#modalSheet');
  assert(await requests.locator('summary').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16));
  await requests.locator('summary').click();
  assert(await requests.locator('.item-desc').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16));
  await root.locator('#n2QuickAnonTogether').click();
  const result=root.locator('#m3150AnonymousHint');
  assert.match(await result.innerText(),/对方谢绝了匿名者邀请.*未扣费/);
  assert(await result.evaluate(el=>el===document.activeElement));
  assert(await root.isVisible());
  assert.equal(await p.locator('#anonymousEnrollment').isVisible(),false);
  assert(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.equal(await p.evaluate(()=>AnonymousLedger.countForPerson(GameEngine,N2.actor().id)),0);
  await p.evaluate(()=>{const target=N2.lookup('拒绝方');target.anonymousPreference=true;});
  await root.locator('#n2QuickAnonTogether').click();
  assert(await p.locator('#anonymousEnrollment').isVisible());
  await p.evaluate(()=>{N2.lookup('拒绝方').anonymousPreference=false;});
  await p.locator('#anonymousWilling').check();
  assert(await p.locator('[data-anonymous-mode=safe]').isDisabled());
  assert.match(await p.locator('#m3151AnonModes').innerText(),/有参与者谢绝了匿名者活动.*未记次/);
  assert.match(await p.evaluate(()=>AnonymousLedger.begin(GameEngine,[N2.actor().id,'拒绝方'],'safe',{confirmedWilling:true}).msg),/有参与者谢绝了匿名者活动.*未记次/);
  assert.equal(await p.evaluate(()=>AnonymousLedger.countForPerson(GameEngine,N2.actor().id)),0);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'readable relationship invitation and visible refusals');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
