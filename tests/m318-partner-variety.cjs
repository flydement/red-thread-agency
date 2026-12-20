'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.setDefaultTimeout(9500);p.on('pageerror',err=>errors.push(err.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9311',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];
    m.satisfaction=60;m.compatibility=60;
    for(const who of [m.male,m.female]){who.age=30;who.trust=62;who.countyHouseholdPressure=false;}
    e.state.day=10;N2.select(GameUI,m.male.id);e.state.money=4242;N2.save();
    return {a:m.male.id,b:m.female.id};
   });
   const pane=p.locator('#m34PartnerInvite');
   const go=(who,day)=>p.evaluate(({who,day})=>{GameEngine.state.day=day;N2.select(GameUI,who);N2.save();},{who,day});
   const inbox=async()=>{await p.locator('#openInboxBtn').click();await p.locator('#m34LifeInvites').click();};
   const act=(a,k)=>pane.locator('[data-m34-act='+a+']'+(k?'[data-m34-kind='+k+']':''));
   const stats=()=>p.evaluate(()=>{const e=GameEngine,m=e.state.marriages[0];return [m.male.trust,m.female.trust,m.compatibility,m.satisfaction,m.spouseIntimacyCount||0,e.state.money];});
   await inbox();
   await pane.locator('#m318Option-closeness').selectOption('quiet');
   assert.match(await pane.locator('#m318ThemeQuote').innerText(),/信任/);
   await act('send','closeness').click();
   await go(ids.b,10);await inbox();assert.match(await pane.innerText(),/安静相伴/);await act('accept').click();
   assert.deepEqual(await stats(),[64,64,60,60,1,4242]);
   const complete=async(day,theme)=>{
    await go(ids.a,day);
    assert.equal(await p.evaluate(theme=>M3PartnerInvites.act('send','closeness',theme).ok,theme),true);
    await go(ids.b,day);
    const result=await p.evaluate(()=>M3PartnerInvites.act('accept'));
    assert.equal(result.ok,true);return result.msg;
   };
   assert.match(await complete(11,'quiet'),/第 17 天恢复/);
   await complete(12,'rhythm');
   assert.match(await complete(13,'date'),/近 7 天已领两项/);
   assert.deepEqual(await stats(),[64,64,63,60,4,4242]);
   await complete(17,'date');assert.deepEqual(await stats(),[64,64,63,63,5,4242]);
   await go(ids.a,18);await inbox();await pane.locator('#m318Option-values').selectOption('privacy');
   await act('send','values').click();
   assert.equal(await p.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   await go(ids.b,18);await inbox();await act('accept').click();
   await p.reload({waitUntil:'domcontentloaded'});await inbox();
   await pane.getByText('相处约定与最近节奏',{exact:true}).click();
   assert.match(await pane.innerText(),/当前约定：别人的私事/);
   assert.match(await pane.innerText(),/内，3 天完成了本页亲密邀约/);
   assert.deepEqual(await stats(),[64,64,63,63,5,4242]);
   await go(ids.a,19);await inbox();await act('send','space').click();
   await go(ids.b,19);await inbox();await act('accept').click();
   assert.match(await p.evaluate(()=>{const e=GameEngine,m=e.state.marriages[0];return SpouseIntimacy.view(e,m.id,m.male.id).reason;}),/第 22 天/);
   assert.match(await p.evaluate(()=>{const e=GameEngine,m=e.state.marriages[0];return PrivatePartnerDaily.view(e,m.male.id).reason;}),/第 22 天/);
   await go(ids.a,20);await inbox();assert(await act('send','closeness').isDisabled());assert(await act('send','boundaries').isEnabled());
   await go(ids.a,22);await inbox();assert(await act('send','closeness').isEnabled());
   assert.ok(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
   console.log('PASS M3.18 settings and mutual replies, rolling bonuses, private pact, cadence, space across features',width,height);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
