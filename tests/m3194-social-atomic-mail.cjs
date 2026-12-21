'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(8500);p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
   const m=e.state.marriages[0];m.satisfaction=70;m.compatibility=80;
   for(const who of [m.male,m.female]){
    Object.assign(who,{age:30,trust:60,countyHouseholdPressure:false,privateDailyTalkPreference:true,
      privateDailyIntimacyPreference:true,n2TalkPreference:true,n2OutingPreference:true,n2DisclosurePreference:true});
   }
   m.spouseIntimacyPrefs={male:'yes',female:'yes'};e.state.day=15;
   N2.select(GameUI,m.male.id);N2.gainRapport(m.female.id,80,{affection:false});
   N2.setEnergy(m.male.id,95);N2.setEnergy(m.female.id,95);N2Town.travel('teahouse');e.state.period=1;
   N2.save();window._realSocialSave=N2.save;
   return {a:m.male.id,b:m.female.id,mid:m.id};
  });
  const save=okay=>p.evaluate(yes=>{N2.save=yes?window._realSocialSave:()=>false;},okay);
  const read=()=>p.evaluate(({mid,a,b})=>{
   const s=GameEngine.state,m=s.marriages.find(x=>x.id===mid);
   return JSON.stringify({
    pair:m,exp:s.m36Experience,n2:s.n2,venue:s.m354VenueInvites,seq:s.m375VenueSequence,stats:s.stats,
    social:[a,b].map(id=>({wallet:N2.balance(id,'personal'),energy:N2.getEnergy(id)}))
   });
  },ids);
  const partner=async (act,kind='')=>p.evaluate(({act,kind})=>M3PartnerInvites.act(act,kind),{act,kind});
  let before=await read();await save(false);
  const sendFailed=await partner('send','closeness');
  assert(!sendFailed.ok);assert.match(sendFailed.msg,/存档未写入/);
  assert.equal(await read(),before);
  await save(true);assert((await partner('send','closeness')).ok);
  await p.evaluate(id=>N2.select(GameUI,id),ids.b);
  before=await read();await save(false);
  const acceptFailed=await partner('accept');
  assert(!acceptFailed.ok);assert.match(acceptFailed.msg,/存档未写入/);assert.equal(await read(),before);
  await save(true);assert((await partner('accept')).ok);assert(!(await partner('accept')).ok);
  await p.evaluate(()=>M3VenueInvites.open(GameUI,()=>{}));
  await p.locator('#m354Guest').selectOption(ids.a);
  const pick=async()=>{
    await p.locator('[name=side0][value="0"]').check();await p.locator('[name=side1][value="0"]').check();
    await p.locator('#m354Pick button[type=submit]').click();
  };
  const confirm=async kind=>{
   const form=p.locator('[data-m354-action='+kind+']');
   for(const box of await form.locator('input[name=consent]').all())await box.check();
   await form.locator('button[type=submit]').click();
  };
  before=await read();await save(false);await pick();
  assert.match(await p.locator('.m348-feedback').innerText(),/存档未写入/);assert.equal(await read(),before);
  await save(true);await pick();assert.match(await p.locator('.m348-feedback').innerText(),/已预约/);
  before=await read();await save(false);await confirm('arrive');
  assert.match(await p.locator('.m348-feedback').innerText(),/存档未写入/);assert.equal(await read(),before);
  await save(true);await confirm('arrive');assert.equal(await p.locator('[data-m354-action=private]').count(),1);
  before=await read();await save(false);await confirm('private');
  assert.match(await p.locator('.m348-feedback').innerText(),/存档未写入/);assert.equal(await read(),before);
  await save(true);await confirm('private');assert.match(await p.locator('.m348-feedback').innerText(),/已完成/);
  await p.evaluate(({a,b})=>{
   const option=(j,who=b,to=a)=>({id:'past-'+j,senderId:who,recipientId:to,kind:'performances',direction:'offer',
      status:'accepted',day:15,snapshot:[{label:'场次',value:j}]});
   GameEngine.state.n2Conversation={requests:[...Array.from({length:1010},(_,i)=>option(i,a,b)),option(10),option(15),
    {id:'pending-test',senderId:b,recipientId:a,kind:'preference',direction:'request',status:'pending'}]};
   N2.select(GameUI,a);N2Conversation.mail(GameUI);
  },ids);
  const cards=p.locator('#n2DisclosureMail .m3154-mail-group').first().locator('.m3154-mail-card');
  assert.equal(await cards.count(),3);
  assert.match(await cards.nth(1).innerText(),/场次：15/);assert.match(await cards.nth(2).innerText(),/场次：10/);
  await save(false);await p.locator('[data-n2-reply=pending-test][data-n2-answer=no]').click();
  assert.match(await p.locator('#n2DisclosureFeedback').innerText(),/存档未写入/);
  assert.equal(await p.locator('[data-n2-reply=pending-test][data-n2-answer=no]').count(),1);
  await save(true);
  await p.locator('[data-n2-mail-archive=yes]').click();
  assert.equal(await p.locator('[data-n2-reply]').count(),0);
  const out=p.locator('#n2DisclosureMail .m3154-mail-group').nth(1);
  assert.equal(await out.locator('.m3154-mail-card').count(),8);
  await out.getByRole('button',{name:'下一页'}).click();
  assert.match(await out.locator('nav').innerText(),/第 2 \/ \d+ 页/);
  assert(await p.locator('#n2DisclosureMail').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  assert((await p.evaluate(id=>N2Conversation.request(id,'preference'),ids.b)).ok);
  await p.locator('[data-n2-mail-archive=no]').click();
  assert.equal(await p.locator('[data-n2-reply=pending-test][data-n2-answer=yes]').count(),1);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS social atomic backout, independent letter snapshots and archive',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
