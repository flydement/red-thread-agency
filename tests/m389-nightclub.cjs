'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9480/M3/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const chars=[['club-self','F','中国','本地',28],['club-local','M','中国','本地',31],['club-jp','M','日本','东亚',33],
      ['club-kr','M','韩国','东亚',29],['club-sea','M','泰国','东南亚',27],['club-minor','M','中国','本地',17]]
      .map(([id,gender,nationality,ethnicityTag,age])=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
        id,name:id,age,gender,nationality,ethnicityTag,orientation:'hetero',isForeign:nationality!=='中国',status:'single',
        privateCompanionIntimacyPreference:true,privateDailyIntimacyPreference:true,n2HotelPreference:true}));
    e.state.members=chars;e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    const accepted=['hand','oral','chest','wax','scope','props','fist','dog','horse','servitude','intoxication'];
    e.state.m36Experience=Object.fromEntries(chars.map(x=>['p:'+x.id,{accepted386:accepted}]));
    e.state.currentScene='nightclub';e.state.period=2;
    N2.select(GameUI,'club-self');N2.profile('club-self').personalBalance=2100;
    e.state.currentScene='nightclub';N2.save();N2Gossip.open(GameUI,N2Town.host().id);
  });
  const get=()=>p.evaluate(()=>{
    const e=GameEngine,id=N2.actor().id;
    const stats=(id)=>{const total=M3Experience.summary(e,id).total;return {...M386ExperienceDetails.report(e,id,total),total,unprotected:M3Experience.summary(e,id).unprotected}};
    return JSON.parse(JSON.stringify({me:stats(id),peer:stats('club-local'),other:stats('club-jp'),
      wallet:N2.balance(id,'personal'),office:e.state.money,row:N2.profile(id).m389Club||null},(_,v)=>typeof v==='bigint'?Number(v):v));
  });
  const before=await get();
  await p.locator('#m389ClubOpen').click();
  await p.locator('#m389ClubPay').click();
  assert.equal((await get()).wallet,1600);
  assert.equal((await get()).me.total,0);
  assert(await p.locator('#m389ClubInvite').isDisabled());
  assert.equal(await p.evaluate(()=>M389Nightclub.invite({sober:false}).ok),false);
  await p.evaluate(()=>{window.oldRandom=Math.random;Math.random=()=>.12;});
  await p.locator('#m389ClubSober').check();await p.locator('#m389ClubInvite').click();
  await p.evaluate(()=>{Math.random=window.oldRandom;});
  assert.equal((await get()).row.peer,'club-local');
  const first=await get();
  assert.equal(first.me.total,0);
  assert.equal(first.row.occurrences,1);
  assert.match(await p.locator('.m390-club-numbers').innerText(),/邀约对象\s*1 位.*预计互动\s*1 次/s);
  assert(await p.locator('#m390Protection').isChecked());
  await p.locator('[data-m389-clear="club-self"]').check();
  assert(await p.locator('#m389ClubFinish').isDisabled());
  assert.deepEqual(await get(),first);
  await p.evaluate(()=>{window.oldSave389=N2.save;N2.save=()=>false;});
  await p.locator('[data-m389-clear="club-local"]').check();
  await p.locator('#m389ClubFinish').click();
  assert.match(await p.locator('#m389Club [role=status]').innerText(),/没有写入/);
  assert.deepEqual(await get(),first);
  assert.equal(await p.locator('[data-m389-clear]:checked').count(),2);
  await p.evaluate(()=>{N2.save=window.oldSave389;});
  for(const id of ['club-self','club-local'])await p.locator('[data-m389-clear="'+id+'"]').check();
  await p.locator('#m389ClubFinish').click();
  const after=await get();assert.equal(after.row.stage,'done');
  assert.deepEqual([after.me.total,after.peer.total,after.other.total,after.me.bySource.club,after.me.backgrounds.local,after.me.groups],
    [1,1,0,1,1,1]);
  assert.equal(after.office,before.office);
  assert.equal(after.me.unprotected,0);
  assert.deepEqual(after.me.categories,after.peer.categories);
  assert(Object.values(after.me.categories).filter(x=>x>0).length>=5);
  for(const k of ['dog','horse','servitude','intoxication'])assert.equal(after.me.categories[k],0);
  assert.equal(await p.evaluate(()=>M389Nightclub.finish(['club-self','club-local'],{day:GameEngine.state.day,
    ticket:1,actor:'club-self',peer:'club-local'}).ok),false);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{GameEngine.state.currentScene='nightclub';M389Nightclub.open(GameUI,()=>{});});
  assert.deepEqual(await get(),after);
  await p.locator('#m389ClubPay').click();assert.equal((await get()).wallet,1100);
  await p.evaluate(()=>{const s=[.96,0,.99];window.oldRandom=Math.random;Math.random=()=>s.shift()??0;});
  await p.locator('#m389ClubSober').check();await p.locator('#m389ClubInvite').click();
  await p.evaluate(()=>{Math.random=window.oldRandom;});
  const second=await get();assert.equal(second.row.peer,'club-jp');assert.equal(second.row.occurrences,5);
  assert.match(await p.locator('.m390-club-numbers').innerText(),/邀约对象\s*1 位.*预计互动\s*5 次/s);
  for(const id of ['club-self','club-jp'])await p.locator('[data-m389-clear="'+id+'"]').check();
  await p.locator('#m390Protection').uncheck();
  assert.equal(await p.locator('[data-m389-clear]:checked').count(),0);
  assert(await p.locator('#m389ClubFinish').isDisabled());
  for(const id of ['club-self','club-jp'])await p.locator('[data-m389-clear="'+id+'"]').check();
  await p.locator('#m389ClubFinish').click();
  const last=await get();
  assert.match(await p.locator('.m390-club-numbers').innerText(),/邀约对象\s*1 位.*实际互动\s*5 次/s);
  assert.match(await p.locator('.m390-club-receipt').innerText(),/未使用安全措施/);
  assert(await p.locator('#m389Club').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  assert.deepEqual([last.me.total,last.me.backgrounds.japan,last.other.total,last.me.groups,last.me.unprotected,last.other.unprotected],[6,5,5,2,5,5]);
  assert.deepEqual(await p.evaluate(()=>[M386ExperienceDetails.background(N2.lookup('club-kr')),M386ExperienceDetails.background(N2.lookup('club-sea'))]),['korea','sea']);
  await p.evaluate(()=>N2.openOwnProfile(GameUI));
  await p.locator('#m36Experience > summary').click();
  await p.getByText('参与对象',{exact:true}).click();
  assert.match(await p.locator('#m386ExperienceBreakdown').innerText(),/日本人\s*5 次/);
  assert.match(await p.locator('#m386ExperienceBreakdown').innerText(),/东南亚人\s*0 次.*韩国人\s*0 次/s);
  assert(await p.locator('#m386ExperienceBreakdown').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'host entry, fee, sobriety and individual confirmation, rollback, weighted guests, repeat and demographics');
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
