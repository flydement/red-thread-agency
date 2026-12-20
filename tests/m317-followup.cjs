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
   const modal=p.locator('#m34PartnerInvite');
   const to=(who,day)=>p.evaluate(({who,day})=>{GameEngine.state.day=day;N2.select(GameUI,who);N2.save();},{who,day});
   const inbox=async()=>{await p.locator('#openInboxBtn').click();await p.locator('#m34LifeInvites').click();};
   const button=(key,kind)=>modal.locator('[data-m34-act='+key+']'+(kind?'[data-m34-kind='+kind+']':''));
   const counts=()=>p.evaluate(()=>{const m=GameEngine.state.marriages[0];return [m.male.trust,m.female.trust,m.satisfaction,m.spouseIntimacyCount||0,GameEngine.state.money,m.m317SpaceUntil??null];});
   await inbox();await button('send','closeness').click();
   await to(ids.b,10);await inbox();await button('accept').click();
   assert.equal(await button('send','checkin').count(),0);
   await to(ids.a,11);await inbox();await button('send','checkin').click();
   assert.equal(await p.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   await to(ids.b,11);await inbox();await button('decline').click();
   assert.deepEqual(await counts(),[62,62,60,1,4242,null]);
   await to(ids.a,13);await inbox();await button('send','checkin').click();
   await to(ids.b,13);await inbox();assert.equal(await button('defer').count(),0);
   await p.reload({waitUntil:'domcontentloaded'});await inbox();await button('accept').click();
   assert.deepEqual(await counts(),[64,64,63,1,4242,null]);
   assert.equal(await button('send','space').count(),0);
   await modal.locator('#m317InviteBack').click();
   assert.ok(await p.locator('#m34LifeInvites').isVisible());
   await to(ids.a,14);await inbox();await button('send','closeness').click();
   await to(ids.b,14);await inbox();await button('accept').click();
   await to(ids.a,15);await inbox();await button('send','space').click();
   await to(ids.b,15);await inbox();await button('accept').click();
   assert.deepEqual(await counts(),[64,64,63,2,4242,18]);
   await to(ids.a,16);await inbox();
   assert(await button('send','closeness').isDisabled());assert(await button('send','boundaries').isEnabled());
   assert.match(await modal.innerText(),/第 18 天恢复/);
   await to(ids.a,18);await inbox();assert(await button('send','closeness').isEnabled());
   await button('send','closeness').click();await to(ids.b,18);await inbox();await button('accept').click();
   await to(ids.a,21);await inbox();await button('send','space').click();
   await to(ids.b,22);await inbox();assert.match(await modal.innerText(),/已到期/);
   assert.equal(await p.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   assert.deepEqual(await counts(),[64,64,63,3,4242,18]);
   assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   assert.deepEqual(await p.evaluate(()=>{const e=GameEngine,m=e.state.marriages[0];return [m.male,m.female].map(x=>String(M3Experience.count(e,x.id)));}),['3','3']);
   if(width===390){
    // Confirm the dating path credits affection, not marital satisfaction.
    const dating=await p.evaluate(()=>{
     const e=GameEngine,m=e.state.marriages[0];
     const [a,b]=[m.male,m.female].map(x=>({...x,status:'dating',trust:99}));
     e.state.marriages=[];e.state.dating=[{id:'dating-test',male:a,female:b,affection:98,compatibility:60,m34LastIntimacyDay:23}];
     e.state.day=24;N2.select(GameUI,a.id);
     const sent=M3PartnerInvites.act('send','checkin').ok;
     N2.select(GameUI,b.id);
     const accepted=M3PartnerInvites.act('accept').ok;
     const d=e.state.dating[0];return [sent,accepted,d.affection,d.satisfaction??null,a.trust,b.trust];
    });
    assert.deepEqual(dating,[true,true,100,null,100,100]);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS M3.17 follow-up window, refusal, deadline, save/reload, cooldown, no extra counts',width,height);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
