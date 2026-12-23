'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await b.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on("dialog",d=>d.accept());
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9438/M3/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,gender,nationality,ethnicityTag,age=27)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),
     id,name:id,age,gender,nationality,ethnicityTag,isForeign:nationality!=='中国',status:'single',appTier:4,isUnmarriedPregnant:false});
   const members=[make('test-owner','F','中国','本地'),make('test-black','M','加纳','黑人'),
     make('test-white','F','英国','白人'),make('test-feast','F','中国','本地'),make('test-young','F','中国','本地',17)];
   e.state.members=members;e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   e.state.m36Experience={'p:test-owner':{count:'40',actual335:'40',rankEvents335:'40',shared335:{'p:test-black':'2'}}};
   N2.select(GameUI,members[0].id);N2.save();N2.openOwnProfile(GameUI);
  });
  const folder=()=>page.locator('#m36Experience > summary');
  const panel=()=>page.locator('#m386ExperienceOptions');
  const read=id=>page.evaluate(id=>{
    const e=GameEngine,t=M3Experience.summary(e,id).total,q=M386ExperienceDetails.report(e,id,t);
    return JSON.parse(JSON.stringify({...q,total:t},(_,v)=>typeof v==='bigint'?Number(v):v));
  },id);
  const index='test-owner',guest='test-black',other='test-white',feast='test-feast';
  const save=()=>page.locator('#m386SaveRange').click();
  const choose=k=>page.locator('[data-m386-accept='+k+']');
  await folder().click();
  const settings=async()=>{
    await page.evaluate(()=>N2.settings(GameUI));
    await page.locator('.m386-settings:has(#m386ExperienceOptions) > summary').click();
  };
  await settings();
  assert.equal(await panel().locator('input').count(),18);
  const future=page.locator('#m387ReservedRange');
  assert.equal(await future.locator('input:checked').count(),0);
  assert.equal(await future.locator('[data-m386-accept=intoxication]').count(),1);
  await future.locator('summary').click();await choose('fist').check();
  await future.locator('summary').click();await save();
  assert(await panel().evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  await page.evaluate(()=>N2.openOwnProfile(GameUI));await folder().click();
  assert(await page.locator('#m386ExperienceBreakdown').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  const old=await read(index);
  await page.getByText('类型明细',{exact:true}).click();
  assert.doesNotMatch(await page.locator('#m386ExperienceBreakdown').innerText(),/旧档估算/);
  await page.locator('#m386ExperienceBreakdown').getByText('特殊分类',{exact:true}).click();
  assert.match(await page.locator('#m386ExperienceBreakdown').innerText(),/拳交\s*0 次/);
  assert.match(await page.locator('#m386ExperienceBreakdown').innerText(),/阴交\s*40 次/);
  assert.deepEqual(old.estimated,{hand:0,oral:20,chest:20,foot:13,vaginal:40,anal:8,sm:0,exposure:0});
  const totalBackgrounds=q=>['local','black','white','sea','japan','korea','india','other'].reduce((s,k)=>s+q.backgrounds[k],0);
  assert.equal(old.backgrounds.black,2);
  assert.equal(totalBackgrounds(old),40);
  assert.equal(old.backgrounds.local,38);
  assert.equal(old.defaultLocal,38);
  await settings();
  assert.equal(old.feast,0);
  for(const k of ['oral','chest','foot','vaginal'])await choose(k).uncheck();
  await save();
  assert.match(await page.locator('#m386RangeStatus').innerText(),/已保存/);
  assert.equal(await page.evaluate(()=>M3Experience.recordContest(GameEngine,N2.actor())),0);
  assert.equal(await page.evaluate(()=>M386ExperienceDetails.setRange('test-black',['hand']).ok),false);
  const work=await page.evaluate(()=>{
    const e=GameEngine,a=N2.lookup('test-owner'),b=N2.lookup('test-black'),young=N2.lookup('test-young');
    const prev=N2.save;
    N2.save=()=>false;let failed;
    try{failed=M386ExperienceDetails.setRange(a.id,[]).ok;}finally{N2.save=prev;}
    return {failed,mixed:PrivateHistory.recordMany(e,[a,young]),valid:M386ExperienceDetails.withTypes(e,[a,b],['hand'],()=>PrivateHistory.recordMany(e,[a,b]))&&N2.save()};
  });
  assert.deepEqual(work,{failed:false,mixed:false,valid:true});
  const pair=await read(index);
  assert.deepEqual([pair.bySource.other,pair.bySource.street+pair.bySource.hotel+pair.bySource.dating,pair.bySource.unrecorded],[1,0,40]);
  assert.deepEqual(pair.categories,{...old.categories,hand:1});
  assert.deepEqual([pair.total,pair.groups,pair.groupPeers,pair.backgrounds.black-old.backgrounds.black],[41,1,1,1]);
  assert.deepEqual([pair.pairSessions,pair.multiSessions],[1,0]);
  assert.deepEqual(pair.estimated,old.estimated);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>N2.openOwnProfile(GameUI));await folder().click();await settings();
  assert.equal(await choose('hand').isChecked(),true);
  assert.equal(await choose('vaginal').isChecked(),false);
  assert.equal(await choose('fist').isChecked(),true);
  assert.deepEqual(await read(index),pair);
  await choose('vaginal').check();await save();
  await page.evaluate(()=>{
    const people=['test-owner','test-black','test-white'].map(N2.lookup);
    PrivateHistory.recordMany(GameEngine,people,{occurrences:2,perPeerOccurrences:1});N2.save();
  });
  const group=await read(index);
  assert.deepEqual([group.pairSessions,group.multiSessions],[1,1]);
  assert.deepEqual([group.total,group.groups,group.groupPeers,group.backgrounds.black-pair.backgrounds.black,group.backgrounds.white-pair.backgrounds.white,group.backgrounds.same],
    [43,2,3,1,1,1]);
  await page.evaluate(()=>{
    N2.profile('test-owner').bodyCare={history:[{type:'service',part:'chest',item:'胸部增大',day:GameEngine.state.day-6}]};
  });
  assert.equal((await read(index)).boost,true);
  await page.evaluate(()=>N2.profile('test-owner').bodyCare.history[0].day--);
  assert.equal((await read(index)).boost,false);
  // Projected health reaching 0 is a warning only; contest and Fifty Shades may continue.
  const beforeContest=await page.evaluate(()=>M3174ProfileHealth.read(GameEngine,N2.actor().id).overall);
  assert(beforeContest>0);
  const contested=await page.evaluate(()=>{
    const e=GameEngine;
    return M3Experience.recordContest(e,N2.actor());
  });
  assert.equal(contested,100);
  const contest=await read(index);
  assert.equal(contest.bySource.contest,100);
  const risk=page.locator('#r4ConfirmDialog');
  if(await risk.isVisible()){
    const text=await risk.innerText();
    assert.match(text,new RegExp(String(beforeContest)));
    assert.match(text,/归零/);
    assert.doesNotMatch(text,/无法继续|已停止|健康度过低/);
    await risk.locator('[data-r4-cancel]').click();
  }
  let blockedBefore;
  for(const [id,action] of [[other,'fifty'],[feast,'feast']]){
    await page.evaluate(([id,action])=>{
      N2.select(GameUI,id);Object.assign(N2.profile(id),{charm:100,appeal:100,flirt:100,sterile:false,contraceptionUntil:0});
      N2.setEnergy(id,100);if(action==='fifty')N2Items.addItem('sex_key',1,id);
      N2Street.openShop(GameUI,'pawn');
    },[id,action]);
    let liveHealth=0;
    if(id===other){
      blockedBefore=await read(id);
      liveHealth=await page.evaluate(id=>M3174ProfileHealth.read(GameEngine,id).overall,id);
      assert(liveHealth>0);
    }
    await page.locator('[data-n2-street='+({fifty:'pawnFiftyShades',feast:'pawnFeast'}[action])+']').click();
    if(id===other){
      if(await risk.isVisible()){
        const text=await risk.innerText();
        assert.match(text,new RegExp(String(liveHealth)));
        assert.doesNotMatch(text,/健康度过低|无法继续|已停止/);
        await risk.locator('[data-r4-cancel]').click();
      }
    }
  }
  const fifty=await read(other),body=await read(feast);
  assert.equal(fifty.bySource.fifty,50);
  assert.equal(fifty.total,Number(blockedBefore.total)+50);
  assert.equal(body.bySource.feast,5);
  assert.deepEqual([body.feast,body.total,body.groups,body.groupPeers],[5,5,1,5]);
  assert.equal(Object.values(body.feastDem).reduce((a,b)=>a+b,0),5);
  assert(Object.values(body.categories).every(v=>v===0));
  assert.equal((await read(index)).feast,0);
  const legacyFeast=await page.evaluate(()=>{
    const id='test-legacy-feast',e=GameEngine;
    e.state.m36Experience['p:'+id]={count:'10'};
    e.state.n2.profiles['p:'+id]={bodyFeastCount:2};
    const q=M386ExperienceDetails.report(e,id,10n);
    return [Number(q.feast),Number(q.feastDem.local),Number(q.feastDem.black+q.feastDem.white+q.feastDem.same),Number(q.backgrounds.local)];
  });
  assert.deepEqual(legacyFeast,[10,10,0,10]);

  const defaults=await page.evaluate(()=>{
    const e=GameEngine, male=N2.lookup('test-black');
    const before=M386ExperienceDetails.report(e,male.id,M3Experience.summary(e,male.id).total);
    PrivateHistory.recordOne(e,male);
    const after=M386ExperienceDetails.report(e,male.id,M3Experience.summary(e,male.id).total);
    const fold=x=>['local','black','white','sea','japan','korea','india','other'].reduce((a,k)=>a+x.backgrounds[k],0n);
    return [Number(fold(after)-fold(before)),Number(after.backgrounds.same-before.backgrounds.same),Number(after.backgrounds.opposite-before.backgrounds.opposite)];
  });
  assert.deepEqual(defaults,[1,0,1]);
  const random=await page.evaluate(()=>{
    const e=GameEngine,p=N2.actor(),samples=new Set();
    for(let i=0;i<1500;i++){
      e.state.day=1+i;
      const x=M386ExperienceDetails.settled(e,[p],5,5,'feast').get(p.id);
      const previous=e.state.m36Experience['p:'+p.id].details386.feastDem;
      const sample=['local','black','white','same'].map(k=>Number(x.feastDem[k]||0)-Number(previous[k]||0));
      samples.add(sample.join());
    }
    return [...samples];
  });
  assert(random.includes('5,0,0,0'));
  assert(random.some(s=>s.split(',').every(n=>Number(n)>0)));
  await page.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await read(feast),body);assert.deepEqual(await read(other),fifty);
  assert.deepEqual(errors,[]);
  await page.close();console.log('PASS',width,height,'settings, boundaries, legacy, pair/group, chest window, two presets, exclusive feast, reload');
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
