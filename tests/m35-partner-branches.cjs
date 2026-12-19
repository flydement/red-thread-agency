'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(10000);page.on('pageerror',err=>errors.push(err.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9311',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const pair=e.state.marriages[0];pair.satisfaction=60;pair.compatibility=60;
    for(const who of [pair.male,pair.female]){who.age=30;who.trust=62;who.countyHouseholdPressure=false;}
    e.state.day=10;N2.select(GameUI,pair.male.id);e.state.money=4242;N2.save();
    return {a:pair.male.id,b:pair.female.id,mid:pair.id};
   });
   const card=page.locator('#m34PartnerInvite');
   const pick=(who,day)=>page.evaluate(({who,day})=>{if(day)GameEngine.state.day=day;N2.select(GameUI,who);N2.save();},{who,day});
   const inbox=async()=>{await page.locator('#openInboxBtn').click();await page.locator('#m34LifeInvites').click();};
   const read=()=>page.evaluate(mid=>{const e=GameEngine,m=e.state.marriages.find(x=>x.id===mid);return {trust:[m.male.trust,m.female.trust],compat:m.compatibility,count:m.spouseIntimacyCount||0,money:e.state.money,
     known:(e.state.relationshipDisclosures||[]).length,status:m.m34PartnerInvite?.status,history:(m.m34InviteHistory||[]).map(x=>x.status)};},ids.mid);
   const type=(action,kind)=>card.locator('[data-m34-act='+action+']'+(kind?'[data-m34-kind='+kind+']':''));
   await inbox();await type('send','closeness').click();
   await pick(ids.b,11);await inbox();await type('defer').click();
   assert(await type('accept').isDisabled());assert.equal(await type('defer').count(),0);
   assert.equal(await page.evaluate(id=>M3PartnerInvites.unread(id),ids.b),0);
   assert.equal(await page.evaluate(()=>M3PartnerInvites.act('counter','reconcile').ok),false);
   await page.reload({waitUntil:'domcontentloaded'});await inbox();assert.match(await card.innerText(),/明天再答复/);
   await pick(ids.b,12);assert.equal(await page.evaluate(id=>M3PartnerInvites.unread(id),ids.b),1);
   await inbox();await type('counter','reconcile').click();
   assert.match(await card.innerText(),/原亲密邀约已结束/);
   assert.equal(await type('accept').count(),0);
   assert.deepEqual(await read(),{trust:[62,62],compat:60,count:0,money:4242,known:0,status:'waiting',history:['countered']});
   await pick(ids.a);await inbox();await type('accept').click();
   assert.match(await card.locator('#m34InviteFeedback').innerText(),/先问你/);
   assert.deepEqual(await read(),{trust:[64,64],compat:63,count:0,money:4242,known:0,status:'done',history:['done','countered']});
   assert.equal(await page.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   await pick(ids.a,13);await inbox();await type('send','closeness').click();
   await pick(ids.b);await inbox();await type('counter','boundaries').click();
   await pick(ids.a);await inbox();await type('decline').click();
   assert.equal((await read()).count,0);assert.equal((await read()).status,'declined');
   await pick(ids.a,14);await inbox();await type('send','closeness').click();
   await pick(ids.b,15);await inbox();await type('defer').click();await pick(ids.b,17);await inbox();
   assert.match(await card.innerText(),/上一封邀约已到期/);
   assert.equal(await page.evaluate(()=>M3PartnerInvites.act('accept').ok),false);
   assert(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
   await page.close();console.log('PASS',width,height,'defer / resume / expire, both counter paths, no intimacy or disclosure, re-confirm, reload');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
