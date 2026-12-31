'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9493/M3/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const chars=[['club-self','F','中国','本地',28],['club-local','M','中国','本地',31],['club-jp','M','日本','东亚',33],
      ['club-kr','M','韩国','东亚',29],['club-sea','M','泰国','东南亚',27],['club-in','M','印度','南亚',30],
      ['club-minor','M','中国','本地',17]].map(([id,gender,nationality,ethnicityTag,age])=>({
        ...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),id,name:id,age,gender,nationality,
        ethnicityTag,orientation:'hetero',isForeign:nationality!=='中国',status:'single',childPlanPreference:true,
        privateCompanionIntimacyPreference:true,privateDailyIntimacyPreference:true,n2HotelPreference:true}));
    e.state.members=chars;e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    const accepted=['hand','oral','chest','wax','scope','props','fist','dog','horse','servitude','intoxication'];
    e.state.m36Experience=Object.fromEntries(chars.map(x=>['p:'+x.id,{accepted386:accepted}]));
    e.state.currentScene='nightclub';e.state.period=2;
    N2.select(GameUI,'club-self');N2.profile('club-self').personalBalance=2600;
    e.state.currentScene='nightclub';N2.save();N2Gossip.open(GameUI,N2Town.host().id);
  });
  const get=()=>p.evaluate(()=>{
    const e=GameEngine,id=N2.actor().id;
    const stats=id=>{const q=M3Experience.summary(e,id);return {...M386ExperienceDetails.report(e,id,q.total),total:q.total,unprotected:q.unprotected}};
    return JSON.parse(JSON.stringify({me:stats(id),local:stats('club-local'),jp:stats('club-jp'),kr:stats('club-kr'),
      wallet:N2.balance(id,'personal'),office:e.state.money,row:N2.profile(id).m389Club||null},(_,v)=>typeof v==='bigint'?Number(v):v));
  });
  const before=await get(),click=id=>p.locator('#'+id).click();
  await click('m389ClubOpen');await click('m389ClubPay');
  assert.equal((await get()).wallet,2100);
  assert(await p.locator('#m389ClubInvite').isDisabled());
  await p.evaluate(()=>{window.clubRandom=Math.random;const r=[.99,.1,0,.99,0,.99,0];Math.random=()=>r.shift()??.5;});
  await p.locator('#m389ClubSober').check();await click('m389ClubInvite');
  await p.evaluate(()=>{Math.random=window.clubRandom;});
  const invited=await get();
  assert.equal(invited.row.candidateIds.length,5);
  assert.equal(new Set(invited.row.candidateIds).size,5);
  assert(!invited.row.candidateIds.includes('club-minor'));
  assert.equal(invited.row.candidateIds[0],'club-local');
  await p.locator('[data-m391-pick="club-local"]').check();
  await p.locator('[data-m391-pick="club-jp"]').check();
  assert.match(await p.locator('.m390-club-numbers').innerText(),/邀约对象\s*2 位.*预计互动\s*随机/s);
  assert(await p.locator('#m389ClubFinish').isDisabled());
  // M3.218.8/.10 (c66f20e, 6840398) moved the per-person confirmations into a collapsible fold.
  const openConfirm=()=>p.locator('#m389ConfirmFold').evaluate(el=>{if(!el.open)el.open=true;});
  await openConfirm();
  for(const id of ['club-self','club-local','club-jp'])await p.locator('[data-m389-clear="'+id+'"]').check();
  await p.locator('#m390Protection').uncheck();assert.equal(await p.locator('[data-m389-clear]:checked').count(),0);
  await p.evaluate(()=>{window.oldSave391=N2.save;N2.save=()=>false;});
  await openConfirm();
  for(const id of ['club-self','club-local','club-jp'])await p.locator('[data-m389-clear="'+id+'"]').check();
  await click('m389ClubFinish');assert.match(await p.locator('#m389Club .m390-club-feedback[role=status]').innerText(),/没有写入/);
  assert.deepEqual(await get(),invited);
  await p.evaluate(()=>{N2.save=window.oldSave391;});
  await click('m389ClubFinish');const after=await get();
  assert.equal(after.row.stage,'done');assert(after.row.completed.length>=1&&after.row.completed.length<=2);
  assert.equal(after.row.pregnancy,'本场未抽到阴交，不判定怀孕。');
  const actual=after.row.completed.reduce((n,r)=>n+r.occurrences,0);
  assert(actual>=1&&actual<=18);
  assert.deepEqual([after.me.total,after.local.total+after.jp.total,after.kr.total,after.me.groups,after.me.unprotected],
    [actual,actual,0,1,actual]);
  assert.deepEqual([after.me.backgrounds.local,after.me.backgrounds.japan,after.local.backgrounds.japan],
    [after.local.total,after.jp.total,0]);
  assert.equal(after.row.selectedCount,2);
  assert.equal(Object.values(after.me.categories).reduce((n,v)=>n+v,0),actual);
  for(const row of after.row.completed)assert.equal(Object.values(row.acts).reduce((n,v)=>n+v,0),row.occurrences);
  assert.equal(after.office,before.office);
  assert((await p.locator('.m391-club-types li').count())>=2);
  assert(await p.locator('#m389Club').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  assert.doesNotMatch((await p.locator('.m391-club-types').allTextContents()).join(' '),/犬交|马交|性奴|灌醉/);
  await p.reload({waitUntil:'domcontentloaded'});await p.evaluate(()=>M389Nightclub.open(GameUI,()=>{}));
  assert.deepEqual(await get(),after);assert((await p.locator('.m391-club-types li').count())>=2);
  await click('m389ClubPay');
  const retry=await p.evaluate(()=>{
    const e=GameEngine,a=N2.actor(),p=N2.profile(a.id);
    p.m389Club={day:e.state.day,ticket:2,stage:'offered',peer:'club-local',occurrences:4};
    return M389Nightclub.finish([a.id,'club-local'],{day:e.state.day,actor:a.id,peer:'club-local',ticket:2,usingProtection:true}).ok;
  });
  assert.equal(retry,true);
  assert.deepEqual([(await get()).me.total,(await get()).wallet],[actual+4,1600]);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'1–5 options, selected-only counts, protection, rollback, exact categories and old paid tickets');
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
