'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.setDefaultTimeout(10000);p.on('pageerror',err=>errors.push(err.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9311',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);e.state.day=10;
    e.state.members=[];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    const make=(name,gender,ethnicityTag)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,gender,age:32,ethnicityTag,status:'single',
      job:'职工',rareOccName:'',countyHouseholdPressure:false,n2HotelPreference:true,privateCompanionIntimacyPreference:true});
    const [a,b,c]=[make('主角','F','本地'),make('成年同伴','M','黑人'),make('另一同伴','F','本地')];
    e.state.members=[a,b,c];N2.select(GameUI,a.id);N2.recognize(b);N2.recognize(c);
    Object.assign(N2.profile(a.id),{personalBalance:20000,flirt:99,energy:100});N2.save();
    return [a.id,b.id,c.id];
   });
   const go=()=>p.evaluate(()=>N2.openUnspokenSecrets(GameUI));
   const preset=word=>p.locator('[data-secret-preset]').filter({hasText:word});
   await go();assert.equal(await preset('偏爱大黑屌').getAttribute('aria-pressed'),'false');
   await preset('偏爱大黑屌').click();assert.equal(await preset('偏爱大黑屌').getAttribute('aria-pressed'),'true');
   await p.locator('#n2SecretCustomInput').fill('自己写的描述');
   await p.locator('#n2SecretEffectSelect').selectOption('quiet_intimacy');await p.locator('#n2SecretCustomForm button[type=submit]').click();
   assert.match(await p.locator('.n2-secret-chips').innerText(),/自己写的描述[\s\S]*两人独处减耗/);
   await preset('偏好多人成伴').click();await preset('偏爱现任伴侣的私密时光').click();
   assert(await p.locator('.n2-secret-presets').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   const rules=await p.evaluate(([a,b,c])=>{
    const e=GameEngine,A=N2.lookup(a),B=N2.lookup(b),C=N2.lookup(c);
    const cost=(who,peers)=>N2.energyCost(who,11,{intimacyPartners:peers,bodyActivity:'intimacy'}).cost;
    const results=[cost(a,[A,B]),cost(a,[C]),cost(a,[C,{...B,ethnicityTag:'本地'}]),cost(a,[]),cost(b,[A])];
    e.state.dating=[{id:'test-date',male:B,female:A,affection:60,compatibility:60}];results.push(cost(a,[B]));
    e.state.dating=[];N2.profile(a).succubusTrainingUntilDay=12;results.push(cost(a,[B]));
    N2.profile(a).succubusTrainingUntilDay=0;
    results.push(e.evaluateUnspokenSecretBonus(A,B,'third').chance);
    return results;
   },ids);
   assert.deepEqual(rules,[6,9,9,11,11,6,6,0]);
   await p.reload({waitUntil:'domcontentloaded'});await go();assert.equal(await preset('偏爱大黑屌').getAttribute('aria-pressed'),'true');
   await p.evaluate(()=>N2Street.hotel(GameUI));await p.locator('#n2HotelGuest').selectOption(ids[1]);
   await p.locator('[data-n2-street=continue]').click();
   assert.equal(await p.locator('#n2HotelEnergyPreview').innerText(),'5');
   const submit=p.locator('[data-n2-street=checkin]');await p.locator('#n2HotelActorAgree').check();assert(await submit.isDisabled());
   await p.locator('#n2HotelGuestAgree_0').check();await submit.click();
   assert.equal(await p.evaluate(id=>N2.getEnergy(id),ids[0]),95);
   const flirt=await p.evaluate(([a,b,c])=>{
    const e=GameEngine,A=N2.lookup(a),B=N2.lookup(b),C=N2.lookup(c);
    const m={id:'test-mar',male:B,female:C,outsideRelations:[
      {person:A,state:'hidden',lead:'male'},{person:A,state:'open',lead:'male'}]};
    e.state.marriages=[m];
    const out=[N2.effectiveStat(a,'flirt'),N2.profile(a).flirt,N2.statDisplay(a,'flirt')];
    N2.select(GameUI,c);out.push(N2.statDisplay(a,'flirt'));
    N2.select(GameUI,a);
    for(const r of m.outsideRelations)r.lead='female';out.push(N2.effectiveStat(a,'flirt'));
    m.outsideRelations[0].lead='male';m.outsideRelations[0].promoted=true;out.push(N2.effectiveStat(a,'flirt'));
    m.outsideRelations[0].promoted=false;
    N2.removeUnspokenSecret(a,'偏爱大黑屌');out.push(N2.effectiveStat(a,'flirt'));
    return out;
   },ids);
   assert.deepEqual(flirt,[104,99,'104（基础 99 + 私密加成 5）','99',99,99,99]);
   assert.deepEqual(errors,[]);
   console.log('PASS M3.19 private presets/custom, strongest-only discount, hotel preview/post, role-limited bonus, save',width,height);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
