'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9498/M3/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const person=(id,job)=>({...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),
      id,name:id,age:29,job,status:'single',privateDailyIntimacyPreference:true});
    const a=person('演员甲','脱衣舞女'),b=person('观众乙','教师'),c=person('观众丙','医生'),d=person('演员丁','失足妇女');
    c.age=37;c.gender='M';
    const extra=Array.from({length:7},(_,i)=>person('额外观众'+(i+1),'店员'));
    e.state.members=[a,b,c,d,...extra];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
    e.state.currentScene='nightclub';e.state.period=2;N2.select(GameUI,a.id);e.state.currentScene='nightclub';
    for(const z of [a,b,c,d])Object.assign(N2.profile(z.id),{personalBalance:10000,flirt:0,appeal:0});
    Object.assign(N2.profile(a.id),{bodyCare:{baseScore:700},flirt:80,appeal:100,theatrePrograms395:['cactus']});
    e.state.m393PerformanceStats={'p:演员甲':{types:{cactus:{label:'屄入仙人掌',shows:'109'},dance:{label:'舞台舞蹈',shows:'7'}}}};
    N2.save();N2Gossip.open(GameUI,N2Town.host().id);
  });
  const common=await p.evaluate(()=>{
    const e=GameEngine,d=M386ExperienceDetails,a=N2.lookup('演员甲'),b=N2.lookup('观众丙'),old=e.state.m36Experience,day=e.state.day;
    const sources=['spouse','outside','anonymous','companion','neighbor','street','booking','hotel','pawn'];
    const recorded=explicit=>{
      e.state.m36Experience={'p:演员甲':{accepted386:['props']},'p:观众丙':{accepted386:['props']}};
      return sources.map(source=>{
        const classify=()=>d.settled(e,[a,b],1,1,source).get(a.id);
        const result=explicit?d.withTypes(e,[a,b],['props'],classify):classify();
        return Number(result.acts.props||0);
      });
    };
    try{return {explicit:recorded(true),none:recorded(false),copy:d.settingsMarkup(e,a.id)};}
    finally{e.state.day=day;e.state.m36Experience=old;}
  });
  assert(common.explicit.every(n=>n===1));assert(common.none.every(n=>n===0));
  assert.match(common.copy,/全局设置/);
  await p.evaluate(()=>{GameEngine.state.period=1;N2Gossip.open(GameUI,N2Town.host().id);});
  assert.equal(await p.locator('#m394TheatreHost').count(),0);
  assert.equal(await p.locator('#m394TheatreHostWatch').count(),0);
  assert.equal(await p.locator('#m394TheatreHostPerform').count(),0);
  await p.evaluate(()=>{GameEngine.state.period=2;N2Gossip.open(GameUI,N2Town.host().id);});
  const entry=await p.locator('.m3156-stage-entry').evaluate(el=>{
    const box=el.getBoundingClientRect(),parent=el.parentElement.getBoundingClientRect(),list=document.querySelector('#m350HostActivities').getBoundingClientRect();
    return {above:box.bottom<=list.top,watch:Boolean(el.querySelector('#m394TheatreHostWatch.btn-jade')),perform:Boolean(el.querySelector('#m394TheatreHostPerform'))};
  });
  assert.deepEqual(entry,{above:true,watch:true,perform:true});
  assert.equal(await p.locator('#m350HostActivities #m389ClubOpen').count(),1);
  await p.locator('#m389ClubOpen').click();
  await p.locator('#m394TheatreOpen').click();
  await p.locator('#m394Perform').click();
  assert.match(await p.locator('#m394Theatre').innerText(),/本人登台尚未开启/);
  await p.evaluate(()=>GameUI.closeModal());
  await p.locator('#n2PersonalSettings').evaluate(b=>b.click());
  assert.equal(await p.locator('#n2TheatrePerformanceOptIn').isChecked(),false);
  await p.locator('#n2TheatrePerformanceOptIn').check();await p.locator('#n2SaveSettings').click();
  await p.evaluate(()=>{
    const p=N2.profile(N2.actor().id);delete p.theatrePrograms395;
    M394Theatre.open(GameUI,()=>{});
  });
  await p.locator('#m394Perform').click();
  const programs=p.locator('.m3100-program-grid label');
  assert.equal(await programs.count(),12);
  const grid=await programs.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height,n.scrollWidth,n.clientWidth];}));
  assert(grid[0][0]<grid[1][0]);assert.equal(grid[0][1],grid[1][1]);assert(grid[2][1]>grid[0][1]);
  assert(grid.every(([, , ,h,s,c])=>h>=44&&s<=c+2));
  // M3.168 (600dd93) moved 性表演类型 from the profile into personal settings; the catalogue has since grown past 36
  // (industrial and park programs are opt-out and count as selected by default).
  const theatreSummary=p.locator('.m3119-theatre-settings > details:first-child > summary');
  const openTheatreSettings=async()=>{
    await p.evaluate(()=>N2.settings(GameUI));
    await theatreSummary.click();
    const [shown,checked,total]=await Promise.all([theatreSummary.locator('span').innerText(),
      p.locator('[data-m395-program]:checked').count(),p.locator('[data-m395-program]').count()]);
    assert(total>36,'theatre catalogue lists every program');
    assert.equal(shown,checked+' / '+total);
  };
  await p.evaluate(()=>{N2.profile(N2.actor().id).theatrePrograms395=['cactus'];});
  await openTheatreSettings();
  assert.equal(await p.locator('[data-m395-program="cactus"]').isChecked(),true);
  assert.match(await p.locator('[data-m398-show-rules]').textContent(),/后门不限时段/);
  await p.locator('[data-m395-program="cactus"]').uncheck();
  await p.evaluate(()=>N2Gossip.open(GameUI,N2Town.host().id));
  await p.locator('#m394TheatreHostPerform').click();await p.locator('#m394Perform').click();
  assert.match(await p.locator('#m394Theatre').innerText(),/没有已勾选的节目/);
  await openTheatreSettings();
  assert.equal(await p.locator('[data-m395-program="cactus"]').isChecked(),false);
  await p.locator('[data-m395-program="cactus"]').check();
  await p.evaluate(()=>N2Gossip.open(GameUI,N2Town.host().id));
  await p.locator('#m394TheatreHostPerform').click();await p.locator('#m394Perform').click();
  const check=(k,v)=>p.locator('#m394Theatre input[name="'+k+'"][value="'+v+'"]');
  // M3.218.8 (c66f20e) moved the per-person consent boxes into a collapsible fold.
  const confirm=async v=>{await p.locator('#m394ConfirmFold').evaluate(el=>{if(!el.open)el.open=true;});await check('confirm',v).check();};
  assert.equal(await p.locator('#m394Theatre [name=program]').count(),1);
  await check('program','cactus').check();
  assert.equal(await check('interact','观众丙').count(),0);
  // A5.34 (6248430): every picker shows six people per page, so the ten candidates split 6 + 4.
  assert.equal(await p.locator('[data-m396-roster]:visible').count(),6);
  assert(await p.locator('#m398AudiencePrev').isDisabled());
  await check('audience','观众乙').check();
  await p.locator('#m398AudienceNext').click();
  assert.equal(await p.locator('[data-m396-roster]:visible').count(),4);
  assert.match(await p.locator('#m396GuestCount').innerText(),/已选 1.*第 2/s);
  await p.locator('#m398AudiencePrev').click();
  await check('audience','观众乙').uncheck();
  assert(await p.locator('.m394-roster').first().evaluate(node=>getComputedStyle(node).overflowY==='visible'));
  // The name search is debounced (120 ms); wait for the filtered count instead of reading it immediately.
  await p.locator('#m396GuestName').fill('观众乙');
  await p.locator('#m396GuestCount',{hasText:/符合 1 位/}).waitFor();
  const visible=p.locator('[data-m396-roster]:visible');
  assert.match(await visible.innerText(),/观众乙.*29 岁 · 女/s);
  assert(await visible.locator('svg,img').count()>0);
  await check('audience','观众乙').check();
  await p.locator('#m396GuestName').fill('');
  await p.locator('#m396GuestCount',{hasText:/符合 10 位/}).waitFor();
  await p.locator('#m396GuestGender').selectOption('M');
  await p.locator('#m396GuestAge').selectOption('36-45');
  assert.match(await visible.innerText(),/观众丙.*37 岁 · 男/s);
  assert.match(await p.locator('#m396GuestCount').innerText(),/已选 1/);
  await check('audience','观众丙').check();
  await check('interact','观众丙').check();
  await check('audience','观众丙').uncheck();
  assert.equal(await check('interact','观众丙').count(),0);
  await check('audience','观众丙').check();await check('interact','观众丙').check();
  assert.match(await p.locator('#m394Quote').innerText(),/2,227/);
  assert(await p.locator('#m394Finish').isDisabled());
  await confirm('演员甲');await confirm('观众乙');await confirm('观众丙');
  await check('program','cactus').uncheck();assert(await p.locator('#m394Finish').isDisabled());
  await check('program','cactus').check();
  await confirm('演员甲');await confirm('观众乙');await confirm('观众丙');
  await p.locator('#m394Finish').click();
  assert.match(await p.locator('#m394Theatre').innerText(),/到账 ¥2,227.*指数 \+1 点.*身体值加成.*165.*风骚值加成.*165.*性感值加成.*247.*1 场.*观看 2 人次.*互动 1 次/s);
  assert(await p.locator('#m394Theatre').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  await p.evaluate(()=>{
    N2.select(GameUI,'观众乙');GameEngine.state.currentScene='nightclub';GameEngine.state.period=2;
    if(!N2.careers().includes('脱衣舞女'))throw new Error('劳务市场缺少脱衣舞女');
    N2Gossip.open(GameUI,N2Town.host().id);
  });
  await p.locator('#m394TheatreHostWatch').click();
  await p.locator('#m394Watch').click();
  const cast=await p.locator('#m394Lead option').allTextContents();
  assert.equal(cast[0],'请选择'); assert.match(cast[1],/演员甲.*脱衣舞女/);assert.match(cast[2],/演员丁.*失足妇女/);
  await p.locator('#m394Lead').selectOption('演员甲');
  assert.deepEqual(await p.locator('#m394WatchPrograms label').allTextContents(),['屄入仙人掌']);
  await p.locator('#m394Lead').selectOption('演员丁');
  assert.equal(await p.locator('#m394WatchPrograms label').count(),12);
  // R4.36 (07b29fd) pre-checks the programs last used at this venue; start the watch selection from a clean slate.
  for(const box of await p.locator('#m394WatchPrograms input[name=program]:checked').all())await box.uncheck();
  await check('program','strip_dance').check();await check('join','yes').check();
  assert.match(await p.locator('#m394Quote').innerText(),/700/);
  await confirm('观众乙');await confirm('演员丁');
  await p.locator('#m394Finish').click();assert.match(await p.locator('#m394Theatre').innerText(),/已支付 ¥700/);
  const result=await p.evaluate(()=>{
    const e=GameEngine,n=N2,t=M394Theatre,s=e.state;
    const stamp={id:n.actor().id,day:s.day,serial:s.m394Theatre.serial};
    const view={mode:'watch',programs:['strip_dance'],confirmed:['观众乙','演员丁'],lead:'演员丁',join:false,stamp};
    const before=n.save;n.save=()=>false;
    const reject=t.finish(view);n.save=before;
    const balances=['演员甲','演员丁','观众乙'].map(id=>n.balance(id,'personal'));
    const accepted=t.finish(view),duplicate=t.finish(view);
    const a=n.actor(),oldGender=a.gender,oldJob=a.job;a.gender='M';a.job='教师';
    n.profile(a.id).theatrePerformanceEnabled=true;
    const blocked=t.finish({...view,mode:'perform',stamp:{...stamp,serial:s.m394Theatre.serial},audience:['演员甲'],interact:[],confirmed:[a.id,'演员甲']});
    a.gender=oldGender;a.job=oldJob;delete n.profile(a.id).theatrePerformanceEnabled;
    const stat=M393PerformanceStats.summary(e,'演员丁'),row=stat.totals;
    return {key:stat.types[0]?.id,indices:['演员甲','演员丁','观众乙'].map(id=>Number(M3Experience.indexFor(e,id))),reject:reject.ok,blocked:blocked.ok,balances,accepted:accepted.ok,duplicate:duplicate.ok,
      rate:[100,101,109,110,119,120].map(x=>Number(t.rate(x))),
      row:[Number(row.shows),Number(row.audience),Number(row.interactions)],general:Number(M3Experience.summary(e,'演员甲').total)};
  });
  assert.deepEqual(result,{key:'strip_dance',indices:[117,2,0],reject:false,blocked:false,balances:[12227,11000,9300],accepted:true,duplicate:false,rate:[500,500,500,550,550,600],row:[2,1,1],general:0});
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await p.evaluate(()=>[N2.balance('观众乙','personal'),N2.balance('演员丁','personal'),
    Number(M393PerformanceStats.summary(GameEngine,'演员丁').totals.shows),
    N2.profile('演员甲').theatrePrograms395]),[8800,11500,2,['cactus']]);
  const guestStats=await p.evaluate(()=>{
    const reader=id=>{const s=M393PerformanceStats.personalSummary(GameEngine,id);
      const values=x=>[Number(x.shows),Number(x.watch),Number(x.joined)];
      return [values(s.totals),Object.fromEntries(s.types.map(x=>[x.id,values(x)]))];};
    return [reader('演员甲'),reader('观众乙'),reader('观众丙'),reader('演员丁')];
  });
  assert.deepEqual(guestStats,[
    [[117,0,0],{cactus:[110,0,0],dance:[7,0,0]}],[[0,3,1],{cactus:[0,1,0],strip_dance:[0,2,1]}],
    [[0,1,1],{cactus:[0,1,1]}],[[2,0,0],{strip_dance:[2,0,0]}]
  ]);
  await p.evaluate(()=>N2.openOwnProfile(GameUI));
  await p.locator('#profilePersonalDetails > summary').click();
  await p.locator('#m399PersonalPerformance > summary').click();
  const section=p.locator('#m399PersonalPerformance');
  assert.match(await section.innerText(),/按节目分类.*脱衣性舞/s);
  assert.deepEqual(await section.locator('.m399-performance-list').first().locator('dd').allInnerTexts(),['0 场','3 次','1 次']);
  assert(await section.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'entry, opt-in, per-type thresholds, wallets and reload');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
