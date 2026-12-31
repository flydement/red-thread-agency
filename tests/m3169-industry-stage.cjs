'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   await page.addInitScript(()=>{window.confirm=()=>true;});
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9469/',{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
     const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
     const mk=(id,name,job,gender='F')=>({...e.generateRandomCharacter('industrial',{forceRandom:true,gender,youngAdult:true}),id,name,job,age:29,gender,status:'single',privateDailyIntimacyPreference:true});
     const a=mk('i-a','观众甲','工艺师'),s=mk('i-s','演员乙','失足妇女'),w=mk('i-w','工友丙','农民工','M'),x=mk('i-x','旁观丁','质检员','M'),y=mk('i-y','旁观戊','维修工','M');
     e.state.members=[a,s,x,y,...Array.from({length:12},(_,i)=>mk('i-extra-'+i,'追加人员'+i,'技工','M'))];window._stageWorker=w;e.state.marriages=[];e.state.dating=[];e.state.friends=[];
     N2.select(GameUI,a.id);N2.addUnspokenSecret(a.id,'我爱汗臭味');
     N2Town.travel('industrial');e.state.sceneCandidates.industrial=[w,x,y];N2.profile(a.id).personalBalance=50000;
     N2.profile(s.id).theatrePerformanceEnabled=true;N2.profile(s.id).personalBalance=10000;
     N2.save();GameUI.world.rebuildEntities();N2Gossip.open(GameUI,'npc_guard');
   });
   const $=s=>page.locator(s);
   await $('#m3169IndustryStageWatch').click();await $('#m3169Watch').click();
   assert.equal(await $('#m3169Program select').count(),0);
   assert.equal(await $('#m3169Star .m3170-face img').count(),1);
   await $('[data-m3169-star][value=i-s]').check();
   await $('[data-m3170-program][value=crew_trio]').check();
   await $('[data-m3170-program][value=crew_site]').check();
   assert.match(await $('#m3169Rules').textContent(),/2 项.*4,500/);
   await $('#m3169PayConsent').check();await $('#m3169Buy').click();
   assert.match(await $('#m3169Feedback').textContent(),/必须勾选/);
   await $('#m3169Join').check();await $('#m3169Buy').click();
   assert.match(await $('#m3169Feedback').textContent(),/已登记，不扣钱/);
   assert.equal(await page.evaluate(()=>N2.balance('i-a','personal')),50000);
   assert.equal(await $('[data-m3169-interact]').count(),0);
   await $('#m3169Refresh').click();assert.match(await $('#m3169Feedback').textContent(),/原登记仍有效/);
   await page.evaluate(()=>{const e=GameEngine;e.state.sceneCandidates.industrial=[window._stageWorker,...['i-x','i-y'].map(id=>N2.lookup(id))];N2Talk.guest(GameUI,'i-w');});
   await $('#m3169PlayTogether').click();await $('#m3169CrewYes').click();
   assert.match(await $('#m3169Industry').textContent(),/工友丙.*固定工友/s);
   assert.equal(await $('[data-m3169-interact][value=i-w]').count(),0);
   await $('#m3169Refresh').click();
   assert.match(await $('#m3169Industry').textContent(),/工友丙.*固定工友/s);
   for(const item of await $('[data-m3169-confirm]').all())await item.check();
   await $('#m3169Finish').click();assert.match(await $('#m3169Feedback').textContent(),/已完成/);
   assert.equal(await page.evaluate(()=>N2.balance('i-s','personal')),10000);
   assert.equal(await page.evaluate(()=>N2.balance('i-a','personal')),54500);
   assert.match(await $('#m3169Feedback').textContent(),/已到账 ¥4,500/);
   assert.equal(await page.evaluate(()=>Boolean(N2.lookup('i-w')||N2.known('i-w'))),false);
   assert.deepEqual(await page.evaluate(()=>{const s=M393PerformanceStats.personalSummary(GameEngine,'i-a');return [String(s.totals.watch),String(s.totals.joined),M3Experience.count(GameEngine,'i-a').toString()];}),['2','2','0']);
   const more=await page.evaluate(()=>{
    const g=GameEngine,t=M3169IndustryStage;
    const r=t.buy({key:'crew_site',starId:'i-s',confirm:true});
    const price=N2.balance('i-a','personal'), serial=g.state.m3169IndustryStage.tickets['p:i-a'].serial;
    N2Town.travel('park');N2Town.travel('industrial');const expired=t.finish({mode:'watch',serial});
    g.state.members.push(window._stageWorker);N2.select(GameUI,'i-s');N2Town.travel('industrial');M3174ProfileHealth.repairPelvic(N2.profile('i-s'));
    const m={mode:'perform',key:'crew_queue',audience:['i-w','i-x','i-y'],confirmed:['i-s','i-w','i-x','i-y'],performStamp:1};
    const low=t.finish({...m,interact:['i-w','i-x']}),miss=t.finish({...m,interact:['i-x','i-y']});
    const f=t.finish({...m,interact:['i-w','i-x','i-y']}),duplicate=t.finish({...m,interact:['i-w','i-x','i-y']});
    const a=N2.lookup('i-a'),worker=N2.lookup('i-w'),other=N2.lookup('i-x');
    const score=(peer)=>{const q=M3115IntimacyQuality.makeSession(g,[a,peer],'date',1);q.pair(a,peer,['vaginal']);const stat=q.fields(a.id,{});return [Number(stat.pleasure154.vaginal.sum),Number(stat.quality115.sum)];};
    // Peer traits are held equal apart from occupation and identity.
    const base=score({...worker,job:other.job}),boost=score(worker);
    return [r.ok,price,expired.ok,N2.balance('i-a','personal'),low.ok,miss.ok,f.ok,duplicate.ok,boost[0]-base[0],boost[1]-base[1],t.quote(N2.lookup('i-s'),'crew_queue')];
   });
   assert.deepEqual(more,[true,54500,false,54500,false,false,true,false,18,8,8000]);
   await page.evaluate(()=>{
      M3174ProfileHealth.repairPelvic(N2.profile('i-s'));
      const e=GameEngine,stage=window._stageWorker,anon={...stage,id:'industrial-guest-z',name:'临时工友'};
      e.state.sceneCandidates.industrial=[anon];N2Talk.guest(GameUI,anon.id);
   });
   await $('#m3169PlayTogether').click();await $('#m3169CrewYes').click();
   assert.match(await $('#m3169Industry').textContent(),/登台 · 选节目/);
   assert.match(await $('#m3169Industry').textContent(),/临时工友.*固定工友/s);
   await $('[data-m3170-program][value=crew_trio]').check();
   await $('[data-m3170-program][value=crew_queue]').check();
   assert.equal(await $('#m3169List [data-cast]').count(),6); // A5.34: six per page
   assert.equal(await $('#m3169List .m3170-face img').count(),6);
   await $('#m3169Search').fill('追加人员0');
   await $('[data-m3169-interact][value=i-extra-0]').check();
   await $('#m3169Search').fill('');
   await $('#m3169List [data-page-delta="1"]').click();
   await $('#m3169Search').fill('追加人员7');
   await $('[data-m3169-interact][value=i-extra-7]').check();
   await $('#m3169Search').fill('追加人员0');
   assert.equal(await $('[data-m3169-interact][value=i-extra-0]').isChecked(),true);
   assert.match(await $('#m3169List [data-picker-summary]').textContent(),/已选 3 人/);
   await $('[data-m3169-confirm][value=i-s]').check();
   await $('#m3171RandomFill').click();
   assert.match(await $('#m3169List [data-picker-summary]').textContent(),/已选 12 人 · 互动 3 位/);
   assert.equal(await $('#m3171RandomFill').isDisabled(),true);
   assert.equal(await $('[data-m3172-view=selected]').getAttribute('aria-pressed'),'true');
   const interactions=$('[data-m3169-interact]');
   const beforeBulk=await interactions.evaluateAll(list=>list.filter(x=>x.checked).map(x=>x.value));
   assert(await $('#m3192AllInteract').isEnabled());
   await $('#m3192AllInteract').click();
   assert.equal(await $('[data-m3169-confirm]:checked').count(),0);
   assert.equal(await $('[data-m3169-interact]:checked').count(),await interactions.count());
   assert(await $('#m3192AllInteract').isDisabled());
   for(const id of await interactions.evaluateAll(list=>list.map(x=>x.value)))if(!beforeBulk.includes(id))
     await $('[data-m3169-interact][value="'+id+'"]').uncheck();

   assert.equal(await $('#m3169List .m3170-pager').isHidden(),true);
   assert.equal(await $('#m3169List [data-cast]').count(),11);
   assert.equal(await $('#m3169List [data-picker-cards] > .m3170-fixed').count(),1);
   const remove=await page.evaluate(()=>[...document.querySelectorAll('#m3169List [data-m3169-present]:checked')].
     find(el=>!['i-extra-0','i-extra-7'].includes(el.value)).value);
   await $('[data-m3169-present][value="'+remove+'"]').click();
   assert.equal(await $('#m3169List [data-cast]').count(),10);
   assert.match(await $('[data-m3172-view=selected]').textContent(),/11/);
   await $('#m3171RandomFill').click();
   assert.equal(await $('#m3169List [data-cast]').count(),11);
   await $('[data-m3172-view=all]').click();
   assert.equal(await $('#m3169List [data-cast]').count(),6); // A5.34: six per page
   await $('[data-m3172-view=selected]').click();

   assert.equal(await $('[data-m3169-interact][value=i-extra-0]').isChecked(),true);
   assert.equal(await $('[data-m3169-confirm]:checked').count(),0);
   assert.equal(await $('[data-m3169-confirm]').count(),12);
   assert.equal(await $('[data-m3169-trio]').count(),0);
   assert.match(await $('#m3169Rules').textContent(),/两个节目共用完整互动名单/);
   assert.equal(await $('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   for(const item of await $('[data-m3169-confirm]').all())await item.check();
   await $('#m3169Finish').click();assert.match(await $('#m3169Feedback').textContent(),/已完成/);
   assert.equal(await page.evaluate(()=>Boolean(N2.lookup('industrial-guest-z')||N2.known('industrial-guest-z'))),false);
   const perProgramme=await page.evaluate(()=>M393PerformanceStats.personalSummary(GameEngine,'i-extra-0').types.map(t=>[t.id,Number(t.watch),Number(t.joined)]));
   assert.deepEqual(perProgramme,[['crew_trio',1,1],['crew_queue',1,1]]);

   const walletFlows=await page.evaluate(()=>{
     const g=GameEngine,t=M3169IndustryStage;
     N2.select(GameUI,'i-a');N2Town.travel('industrial');
     const profile=N2.profile('i-a');profile.personalBalance=0;
     const newPass=t.buy({key:'crew_site',starId:'i-s',confirm:true});
     const noDebit=N2.balance('i-a','personal');
     const pass=g.state.m3169IndustryStage.tickets['p:i-a'];
     // Import the shape of an unfinished ticket previously debited by the old build.
     delete pass.reward;pass.cost=1500;
     const cancelled=t.discard(),returned=N2.balance('i-a','personal'),twice=t.discard();
     return [newPass.ok,noDebit,cancelled.ok,returned,twice.ok,N2.balance('i-a','personal')];
   });
   assert.deepEqual(walletFlows,[true,0,true,1500,false,1500]);
   const injury=await page.evaluate(()=>{
     const g=GameEngine,t=M3169IndustryStage,h=M3174ProfileHealth;
     N2.select(GameUI,'i-s');N2Town.travel('industrial');
     M3174ProfileHealth.repairPelvic(N2.profile('i-s'));
     N2.lookup('i-extra-1').gender='F';
     const members=['i-s','i-extra-1','i-a','i-w'];
     const view={mode:'perform',keys:['crew_power'],audience:members.slice(1),interact:['i-w','i-extra-1'],
       confirmed:members,performStamp:g.state.m3169IndustryStage.shows};
     const health=()=>members.map(id=>h.read(g,id).parts.find(part=>part.id==='pelvis').value);
     const before=health(),save=N2.save;N2.save=()=>false;
     const failed=t.finish(view),rolledBack=health();N2.save=save;
     const done=t.finish(view),recorded=health(),duplicate=t.finish(view);
     N2.openOwnProfile(GameUI);
     return {failed:failed.ok,before,rolledBack,done:done.ok,recorded,duplicate:duplicate.ok};
   });
   assert.equal(injury.failed,false);
   assert.deepEqual(injury.rolledBack,injury.before);
   assert.equal(injury.done,true);assert.equal(injury.duplicate,false);
   assert.deepEqual(injury.recorded,[0,0,injury.before[2],injury.before[3]-2]);
   assert.equal(await $('[data-m3174-status=stage_pelvic_injury]').textContent(),'阴部·阴道撕裂');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.evaluate(()=>N2.openOwnProfile(GameUI));
   assert.equal(await $('[data-m3174-health=pelvis] dd strong').textContent(),'0');
   assert.equal(await $('[data-m3174-status=stage_pelvic_injury]').count(),1);
   const recoveryGate=await page.evaluate(()=>{
     const g=GameEngine,t=M3169IndustryStage,d=M386ExperienceDetails,h=PrivateHistory;
     const a=N2.lookup('i-s'),b=N2.lookup('i-w'),p=N2.profile(a.id),people=[a,b];
     const view=()=>({mode:'perform',keys:['crew_power'],audience:[b.id],interact:[b.id],
       confirmed:[a.id,b.id],performStamp:g.state.m3169IndustryStage.shows});
     // A5.7 (9fa0c2b): pelvic health at exactly 0 only warns; the 60 gate still blocks values 1–59.
     const zeroAllowed=!d.healthBlock(g,people,{types:['vaginal']});
     p.health174.parts.pelvis=30;
     const before=N2.balance(a.id,'personal'),blocked=t.finish(view());
     const noPay=N2.balance(a.id,'personal')===before;
     const blockedVaginal=d.withTypes(g,people,['vaginal'],()=>h.recordMany(g,people,{activity:'test'}));
     const okayOther=d.withTypes(g,people,['oral'],()=>h.recordMany(g,people,{activity:'test'}));
     p.health174.parts.pelvis=59;
     const below=!!d.healthBlock(g,people,{types:['vaginal']});
     p.health174.parts.pelvis=60;
     const boundary=!!d.healthBlock(g,people,{types:['vaginal']});
     return [zeroAllowed,blocked.ok,blocked.msg.includes('60'),noPay,blockedVaginal,okayOther,below,boundary];
   });
   assert.deepEqual(recoveryGate,[true,false,true,true,false,true,true,false]);
   const factoryCounts=await page.evaluate(()=>{
     const e=GameEngine,t=M3169IndustryStage,D=M386ExperienceDetails,star='i-s';
     const peers=['i-w','i-a','i-extra-2'],viewer='i-extra-3',audience=[...peers,viewer],all=[star,...audience];
     const exp=id=>Number(M3Experience.summary(e,id).total);
     const source=id=>Number(D.report(e,id,BigInt(exp(id))).bySource.industrial||0n);
     const count=()=>all.map(exp),base=count(),origSource=source(star);
     const toRun=keys=>({mode:'perform',keys,audience,interact:peers,confirmed:all,performStamp:e.state.m3169IndustryStage.shows});
     const restore=()=>{for(const id of all){const p=N2.profile(id);M3174ProfileHealth.repairPelvic(p);p.health174.overall=100;}};
     restore();
     const r=t.finish(toRun(['crew_queue'])),after=count(),queue=after.map((n,i)=>n-base[i]);
     const queueSource=source(star)-origSource;
     const beforeNew=D.report(e,star,BigInt(exp(star))).categories;
     const keys=['crew_power','crew_dust','crew_site','crew_finish','crew_back','crew_close'];
     restore();
     const save=N2.save;N2.save=()=>false;
     const rejected=t.finish(toRun(keys));N2.save=save;
     const unchanged=count().every((n,i)=>n===after[i]);
     const store=e.state.m36Experience;
     for(const id of all)store['p:'+id]={...store['p:'+id],accepted386:['hand','foot','oral','chest','vaginal','anal']};
     const fixedRequest=toRun(keys),fixed=t.finish(fixedRequest),duplicate=t.finish(fixedRequest);
     const diff=D.report(e,star,BigInt(exp(star))).categories,reportKeys=['vaginal','oral','anal'];
     const ratios=reportKeys.map(k=>Number(diff[k]-beforeNew[k]));
     const shared=(e.state.m36Experience['p:'+star].shared335||{});
     return {queueOK:r.ok,queue,queueSource,rolledBack:!rejected.ok&&unchanged,fixed:fixed.ok,
       increase:exp(star)-after[0],ratios,duplicates:duplicate.ok,viewer:exp(viewer)-base.at(-1),
       knownPeers:peers.every(id=>BigInt(shared['p:'+id]||0)>0n),
       viewerMissing:!shared['p:'+viewer],unique:Number(D.peopleCount(e,star))};
   });
   assert.equal(factoryCounts.queueOK,true);
   assert(factoryCounts.queue.slice(1,4).every(x=>x===1));
   assert.equal(factoryCounts.queue[0],factoryCounts.queue.slice(1,4).reduce((a,b)=>a+b,0));
   assert.equal(factoryCounts.queue[0],factoryCounts.queueSource);
   assert.equal(factoryCounts.queue[4],0);
   assert.deepEqual(factoryCounts.ratios,[8,1,1]);
   assert.equal(factoryCounts.increase,10);
   assert(factoryCounts.rolledBack&&factoryCounts.fixed&&factoryCounts.knownPeers&&factoryCounts.viewerMissing);
   assert.equal(factoryCounts.duplicates,false);assert.equal(factoryCounts.viewer,0);
   assert(factoryCounts.unique>=3);



   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS industry venue: two-step, known crew, price, stage statistics, three-person, queue, no refund, bonuses',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
