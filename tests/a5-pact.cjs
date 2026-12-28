'use strict';
// A5.103 partner agreements: an open pact stops every affair-driven divorce, dated pacts pay once per due day, the desk is shorter.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(8000);page.setDefaultNavigationTimeout(30000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5Pact&&window.N2);
  const o=await page.evaluate(()=>{
   // The control runs end marriages; their notices would cover the page used below.
   GameUI.openRelationshipResult=()=>{};
   const e=GameEngine,o={with:{},without:{}},P=A5Pact,real=Math.random;
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,isForeign:false,job:'教师',orientation:'bisexual',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,relationshipConcern:'auto',trust:80,n2TalkPreference:true,n2OutingPreference:true,openRelationshipPreference:null});
   const seed=(patch={})=>{
    e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);
    const me=Object.assign(mk('me','本人甲','M')),mate=Object.assign(mk('mate','配偶乙','F'),patch),third=mk('third','旁人丙','F');
    for(const x of [me,mate])x.status='married';third.status='single';
    s.members=[third];s.friends=[];s.dating=[];s.privateCompanionThreads=[];s.neighborAffairs=[];s.a5AdultDesk={};s.day=40;s.period=1;
    const m={id:'m1',male:me,female:mate,satisfaction:80,compatibility:90,monthsMarried:1,children:[],marriedDate:'',feeCollected:0,spousePatience:{male:80,female:80},spouseGrievance:{male:'',female:''},revisitHistory:[],warmCount:0,outsideRelations:[],unrevealedSecrets:[]};
    s.marriages=[m];N2.select(GameUI,'me');const p=N2.profile('me');p.energy=60;p.energyDay=40;p.personalBalance=5000;return m;
   };
   const row=m=>{const x={id:'out1',lead:'male',person:e.state.members[0],state:'hidden',startDay:1,interactionCount:200,matchScore:60,consent:{},privateInvite:true};m.outsideRelations=[x];return x;};
   const alive=m=>e.state.marriages.includes(m)&&!m.exposureChoice;
   // Every route by which a found affair can end a marriage, with the worst luck.
   const paths={
    exposed:m=>{row(m);HouseholdRelations.sandboxReveal(e,'m1');},
    neighbor:m=>{if(!RelationshipDisclosure.react(e,m,true,m.female,{kind:'neighbor',impact:16,rng:()=>0}))MarriageReconciliation.request(e,m,m.female,{kind:'neighbor'});},
    private:m=>{if(!RelationshipDisclosure.react(e,m,true,m.female,{kind:'private',impact:12,rng:()=>0}))MarriageReconciliation.request(e,m,m.female,{kind:'private'});},
    anonymous:m=>{if(!RelationshipDisclosure.react(e,m,true,m.female,{kind:'anonymous',impact:20,rng:()=>0}))MarriageReconciliation.request(e,m,m.female,{kind:'anonymous'});},
    confess:m=>{m.female.relationshipConcern='very';RelationshipDisclosure.react(e,m,true,m.female,{kind:'outside',impact:12,method:{bonus:0},rng:()=>0});},
    radio:m=>{MarriageReconciliation.request(e,m,m.female,{kind:'radio'});},
    pressured:m=>{Object.assign(row(m),{state:'pressured',reviewOn:1});HouseholdRelations.weekly(e,()=>0);},
    letter:m=>{Object.assign(row(m),{state:'discovered'});HouseholdRelations.resolve(e,'m1','out1','divorce');},
    // monthsMarried 0 keeps the unrelated low-compatibility divorce out of this check.
    monthly:m=>{m.monthsMarried=0;Object.assign(row(m),{state:'open'});e.settleMonthly();},
    pawn:()=>{N2.profile('me').sellBodyCount=3;N2.resolvePawnDisclosure('me',{kind:'sell_body',rng:()=>0});},
    event:m=>{const ev=GAME_CONFIG.MARRIAGE_EVENTS.find(x=>x.id==='affair_midnight_chat');o.eventMsg=e.resolveMarriageEvent('m1',ev.id,ev.choices.findIndex(c=>c.triggerDivorce)).msg||'';}
   };
   for(const [k,run] of Object.entries(paths))for(const side of ['without','with']){
    const m=seed();if(side==='with'){const r=P.propose('free');if(!r.ok||r.refused)throw Error(r.msg);}
    const was=m.satisfaction;Math.random=()=>0;try{run(m);}catch(x){o[side][k]=x.message;continue;}finally{Math.random=real;}
    o[side][k]=alive(m);if(side==='with'&&k!=='monthly'&&m.satisfaction<was)o[side][k]='满意度下降';
   }
   // Works from the partner's side too, and ends when stopped.
   let m=seed();P.propose('free');N2.select(GameUI,'mate');o.both=[P.free(e,m),P.names().join(),P.stop('free').ok,P.free(e,m)];
   // Refusals and gates.
   m=seed({openRelationshipPreference:false});o.refused=[P.propose('free').refused,P.propose('free').ok,P.free(e,m)];
   m=seed({relationshipConcern:'strict'});o.strict=P.propose('free').refused;
   m=seed({n2OutingPreference:false});o.noOuting=P.propose('outing').refused;
   m=seed({age:17});o.minor=[P.propose('free').ok,P.free(e,m)];
   m=seed();e.state.marriages=[];o.single=P.propose('talk').ok;
   m=seed();MarriageReconciliation.request(e,m,m.female,{kind:'neighbor'});o.crisis=P.propose('free').ok;
   // Dated pacts.
   m=seed();P.propose('talk');P.propose('outing');o.due=P.due().join();o.talk=[P.keep('talk').ok,m.satisfaction,P.keep('talk').ok];
   P.stop('talk');P.propose('talk');o.loop=P.keep('talk').ok;e.state.day=43;o.next=[P.due().includes('talk'),P.keep('talk').ok,m.satisfaction];
   const en=N2.getEnergy('me');o.outing=[P.keep('outing').ok,en-N2.getEnergy('me'),m.satisfaction];
   m=seed();P.propose('pause');o.pause=[M3PartnerInvites.spaceUntil(m,40),P.keep('pause').ok];e.state.day=43;o.pauseEnd=[P.keep('pause').ok,m.satisfaction,P.names().length];
   m=seed();P.propose('pause');P.stop('pause');o.pauseStop=M3PartnerInvites.spaceUntil(m,40);
   // An agreement from an older save still counts; a failed save changes nothing.
   m=seed();e.state.a5AdultDesk.records={'p:me':{pact:{kind:'talk',status:'active',day:36,partnerId:'mate'}}};o.old=[P.due().join(),P.keep('talk').ok];
   m=seed();const w=e.writeLiveSave,was=JSON.stringify(e.state.a5AdultDesk);e.writeLiveSave=()=>{throw Error('full');};o.rollback=[P.propose('free').ok,JSON.stringify(e.state.a5AdultDesk)===was];e.writeLiveSave=w;
   m=seed();GameUI.manageSubTab='a5-desk';GameUI.setTab('manage');return o;
  });
  for(const k of Object.keys(o.with)){assert.equal(o.with[k],true,'pact '+k+' '+o.with[k]);assert.equal(o.without[k],false,'control '+k+' '+o.without[k]);}
  assert.match(o.eventMsg,/各玩各的/);assert.deepEqual(o.both,[true,'各玩各的',true,false]);
  assert.deepEqual(o.refused,[true,false,false]);assert.equal(o.strict,true);assert.equal(o.noOuting,true);assert.deepEqual(o.minor,[false,false]);assert.equal(o.single,false);assert.equal(o.crisis,false);
  assert.equal(o.due,'outing,talk');assert.deepEqual(o.talk,[true,82,false]);assert.equal(o.loop,false);assert.deepEqual(o.next,[true,true,84]);assert.deepEqual(o.outing,[true,3,87]);
  assert.deepEqual(o.pause,[43,false]);assert.deepEqual(o.pauseEnd,[true,83,0]);assert.equal(o.pauseStop,0);assert.deepEqual(o.old,['talk',true]);assert.deepEqual(o.rollback,[false,true]);
  const desk=page.locator('.a5-desk'),fits=async()=>assert(await desk.evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  await page.click('[data-a5-group="people"]');await page.click('[data-a5-tab="partner"]');await fits();
  assert.equal(await page.locator('[data-a5-pact-stop]').count(),0,'nothing to stop yet');
  for(const k of ['free','talk'])await page.click('[data-a5-pact-ask="'+k+'"]');
  assert.equal(await page.locator('[data-a5-pact-stop]').count(),2);
  await page.click('[data-a5-group="daily"]');await page.click('[data-a5-pact-home]');await page.click('[data-a5-pact-keep="talk"]');assert.match(await desk.innerText(),/满意度 82/);await fits();
  await page.click('[data-a5-pact-stop="free"]');assert.equal(await page.locator('[data-a5-pact-ask="free"]').count(),1);
  await page.click('[data-a5-tab="category"]');await fits();
  const box=page.locator('[data-a5-prefer]:visible').first(),was=await box.isChecked();await box.click();assert.match(await page.locator('[data-a5-cat-note]').innerText(),/已保存/);
  await page.click('[data-a5-tab="relation"]');await page.click('[data-a5-tab="category"]');assert.equal(await box.isChecked(),!was);
  await page.click('[data-a5-group="after"]');await page.click('[data-a5-tab="collect"]');
  const money=()=>page.evaluate(()=>N2.balance('me','personal')),old=await money(),text=await page.locator('[data-a5-claim-all]').innerText();
  await page.click('[data-a5-claim-all]');assert.equal(await money()-old,Number(text.split('¥')[1]));assert.equal(await page.locator('[data-a5-claim-all]').count(),0);
  await page.click('[data-a5-group="place"]');await page.click('[data-a5-tab="round"]');
  await page.locator('[data-a5-venue-menu]').click();assert(await page.locator('[data-a5-venue-pick=teahouse]').isDisabled(),'evening only');await fits();await page.locator('[data-a5-venue-pick=park]').click();assert.equal(await page.locator('[data-a5-venue]:visible').count(),1);await fits();
  await page.click('[data-a5-venue="park"]');assert.match(await desk.innerText(),/选择这次怎么过/);
  await page.evaluate(()=>{A5PlayRounds.choose('cancel');A5AdultDesk.setGroup('people');A5AdultDesk.setTab('partner');A5AdultDesk.refresh();});
  await page.click('[data-a5-wish]');assert.match(await page.locator('[data-freeplay-open]').innerText(),/愿望清单/);
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 pact: open agreement blocks affair divorces, dated pacts, refusals, old saves, rollback and a shorter desk');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
