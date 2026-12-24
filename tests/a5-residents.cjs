'use strict';
// Sandbox residents: population cap, accidental death, moving away, safety default, free-mode pregnancy opt-in.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Residents&&window.N2);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const o={},e=GameEngine,R=A5Residents;
   // the formal save ignores every setting, even one that was copied in
   e.state.a5Residents={guard:false,cap:1,death:{on:true,rate:100,picks:[]},move:{on:true,rate:100,picks:[]}};
   const n0=e.state.members.length;o.formal=[R.setup({cap:5}).ok,R.room(e),R.dawn(e),e.state.members.length===n0,R.unsafe(e,e.state.members.slice(0,2),undefined),MonasticLife.depart(e,e.state.members[0].id,'dead').ok];delete e.state.a5Residents;
   e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);s.day=40;
   const mk=(id,g,x={})=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name:'居民'+id,gender:g,age:32,orientation:'hetero',job:'教师',status:'single',marital:'未婚',arrested:false,isUnmarriedPregnant:false,needsParentConfirm:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,childPlanPreference:null,anonymousPreference:true,...x});
   const kid=(id,m)=>({id,nickname:id,gender:'f',birthYear:s.year-3,birthMonth:1,birthDay:1,age:3,custodianId:m.female.id,custodianName:m.female.name,householdParentIds:[m.male.id,m.female.id],householdParentLabels:[m.male.name,m.female.name]});
   const wed=(id,a,b)=>{const m={id,male:mk(a,'M',{status:'married',marital:'已婚'}),female:mk(b,'F',{status:'married',marital:'已婚'}),satisfaction:80,compatibility:80,monthsMarried:30,intimacyAffection:80,children:[],outsideRelations:[]};m.children=[kid('kid'+id,m)];return m;};
   s.members=[mk('me','F'),mk('p1','M'),mk('p2','F'),mk('teen','M',{age:17}),mk('solo','F')];s.friends=[];
   s.marriages=[wed('w1','h1','v1'),wed('w2','h2','v2'),wed('w3','h3','v3'),wed('w4','h4','v4')];s.dating=[{id:'d1',male:mk('b1','M'),female:mk('g1','F'),affection:50}];
   N2.select(GameUI,'me');N2.recognize(N2.lookup('h1'));N2.gainRapport('h1',45,{affection:false});
   s.privateCompanionThreads=[{id:'t1',participantIds:['me','h1'],affinity:50}];s.n2Outings=[{id:'x',from:'me',to:'h1',place:'park',day:45,status:'accepted'},{id:'y',from:'me',to:'p1',place:'park',day:46,status:'accepted'}];
   s.marriages[0].spousePregnancyPlan={motherId:'v1',fatherId:'h1',motherName:'v1',fatherName:'h1',due:300,placedOn:40,mode:'voluntary',paid:0};
   s.marriages[2].spousePregnancyPlan={motherId:'v3',fatherId:'h3',motherName:'v3',fatherName:'h3',due:300,placedOn:40,mode:'voluntary',paid:0};
   const born=s.stats.divorces||0;
   // default: nothing leaves
   o.idle=[R.dawn(e),R.config().death.on,R.config().move.on,R.config().guard,R.config().cap];
   o.names=R.candidates().map(p=>p.id);
   o.set=[R.setup({death:{on:true,picks:['h1','teen','me']}}).ok,R.setup({death:{rate:101}}).ok,R.setup({cap:-1}).ok,Boolean(N2.lookup('h1'))];
   e.settleNewDay();const v1=N2.lookup('v1'),arch=s.childLifeArchive.find(r=>r.child.id==='kidw1');
   o.dead=[Boolean(N2.lookup('h1')),v1?.marital,v1?.status,v1?.exes?.at(-1)?.reason,s.marriages.some(m=>m.id==='w1'),(s.stats.divorces||0)-born,arch?.child.custodianId,(s.detachedSpousePregnancies||[]).some(p=>p.motherId==='v1'),
     s.n2Outings.map(r=>r.id),s.privateCompanionThreads[0].monasticClosed,Boolean(N2.lookup('teen')||s.members.some(p=>p.id==='teen')),Boolean(N2.lookup('me')),R.config().log.length];
   // one person moves away: divorced, children stay with the other parent; a dating couple splits
   R.setup({death:{on:false,picks:[]},move:{on:true,how:'person',picks:['v2','b1','v3']}});e.settleNewDay();
   o.moved=[Boolean(N2.lookup('v2')),N2.lookup('h2')?.marital,N2.lookup('h2')?.exes?.at(-1)?.reason,s.childLifeArchive.find(r=>r.child.id==='kidw2')?.child.custodianId,s.dating.length,N2.lookup('g1')?.status,(s.stats.divorces||0)-born,(s.detachedSpousePregnancies||[]).some(p=>p.motherId==='v3')];
   // the whole family leaves together, without a divorce
   R.setup({move:{how:'family',picks:['v4']}});e.settleNewDay();
   o.family=[Boolean(N2.lookup('v4')),Boolean(N2.lookup('h4')),s.marriages.length,(s.stats.divorces||0)-born,/一家搬离了县城，带走 1 名/.test(R.config().log[0].text),s.a5Departed.v4.family];
   // chance: 100% takes exactly one adult a day, never the lead or a minor
   R.setup({move:{on:false},death:{on:true,rate:100,picks:[]}});const before=R.candidates().length;R.dawn(e);o.chance=[before-R.candidates().length,Boolean(N2.lookup('me'))];
   for(let i=0;i<30;i++)R.dawn(e);o.empty=[R.candidates().length,Boolean(N2.lookup('me')),s.members.some(p=>p.id==='teen')];R.setup({death:{on:false,rate:0}});
   for(let i=0;i<40;i++)e.settleNewDay();o.after=s.childLifeArchive.length;
   // cap
   const total=()=>R.census().total;s.members=[mk('me','F'),...Array.from({length:12},(_,i)=>mk('r'+i,i%2?'M':'F'))];
   o.free=(()=>{e.refreshAllSceneCandidates();return R.room(e)===Infinity;})();
   const now=total(),ids=()=>new Set(Object.values(s.sceneCandidates).flat().map(p=>p.id));
   R.setup({cap:5});const old=ids();for(let i=0;i<4;i++)e.settleNewDay();
   o.cap=[total()<=now,[...ids()].every(id=>old.has(id)),s.walkIns.length,ids().size>0,e.hostActivity(GAME_CONFIG.ACTIVITIES[0].id).ok];
   R.setup({cap:now+3});for(let i=0;i<6;i++)e.settleNewDay();o.near=[total()<=now+3,s.walkIns.length>0];
   // children are exempt
   R.setup({cap:1});s.childLifeArchive.push({key:'grown',child:{id:'grown',nickname:'大儿',gender:'m',birthYear:s.year-19,birthMonth:1,birthDay:1,age:19},parents:[{id:'me',name:'me'}],careIds:[],familyId:''});
   o.kid=FamilyLife.choose(e,'grown','leave').ok;R.setup({cap:0});
   // safety counting
   const cnt=id=>Number(s.m36Experience?.['p:'+id]?.unprotected343||0),go=(x)=>{const c=[cnt('me'),cnt('r1')];PrivateHistory.recordMany(e,[N2.lookup('me'),N2.lookup('r1')],{activity:'free',...x});return [cnt('me')-c[0],cnt('r1')-c[1]];};
   for(const id of ['me','r1'])N2.profile(id);
   o.safe=[go({}),go({unprotected:true})];R.setup({guard:false});o.bare=[go({}),go({unprotected:false})];
   N2.profile('r1').sterile=true;o.sterile=[go({}),go({unprotected:true})];N2.profile('r1').sterile=false;
   N2.profile('me').contraceptionUntil=s.day+30;o.pill=go({unprotected:true});N2.profile('me').contraceptionUntil=0;
   e.addUnspokenSecret('me','天生绝育');o.born=[go({}),go({unprotected:true}),N2.protected('me')];e.removeUnspokenSecret('me','天生绝育');R.setup({guard:true});
   // free mode: pregnant only when accepted
   for(const p of s.members){N2.recognize(p);N2.gainRapport(p.id,45,{affection:false});p.orientation='hetero';}
   const lead=N2.lookup('me'),run=(baby,times)=>{lead.isUnmarriedPregnant=false;delete lead.pregnancyDueDay;s.anonymousPregnancies=[];const c=cnt('me');A5Free.setup({on:true,times,tireless:true,baby,ways:{active:false,private:true,anon:false,scene:false,group:false,swap:false},kinds:{spouse:false,dating:false,companion:false,outside:false,neighbor:false,fling:false,friend:true,street:false}});let n=0;for(let i=0;i<6;i++){s.day++;s.period=2;n+=A5Free.tick(e);}return [n>0,lead.isUnmarriedPregnant===true,cnt('me')-c>0];};
   o.default=A5Free.config().baby;const rnd=Math.random;Math.random=()=>0;o.no=run(false,3);o.yes=run(true,3);o.due=lead.pregnancyDueDay>s.day&&/怀孕了/.test(A5Free.config().log.map(x=>x.text).join());
   N2.profile('me').sterile=true;o.blocked=run(true,3);N2.profile('me').sterile=false;Math.random=rnd;A5Free.setup({on:false});
   s.period=0;e.saveGame();return o;
  });
  assert.deepEqual(o.formal,[false,null,0,true,false,false].map((x,i)=>i===1?Infinity:x));
  assert.deepEqual(o.idle,[0,false,false,true,0]);assert(!o.names.includes('me')&&!o.names.includes('teen')&&o.names.includes('h1'));
  assert.deepEqual(o.set,[true,false,false,true]);
  assert.deepEqual(o.dead,[false,'丧偶','single','配偶离世',false,0,'v1',true,['y'],true,true,true,1]);
  assert.deepEqual(o.moved,[false,'离异','一方搬离县城，双方离婚','h2',0,'single',2,false]);
  assert.deepEqual(o.family,[false,false,0,2,true,'w4']);
  assert.deepEqual([o.chance,o.empty],[[1,true],[0,true,true]]);
  assert.equal(o.free,true);assert.deepEqual(o.cap,[true,true,0,true,false]);assert.deepEqual(o.near,[true,true]);assert.equal(o.kid,true);
  assert.deepEqual(o.safe,[[0,0],[1,1]]);assert.deepEqual(o.bare,[[1,1],[0,0]]);assert.deepEqual(o.sterile,[[0,0],[0,0]]);assert.deepEqual(o.pill,[0,0]);assert.deepEqual(o.born,[[1,1],[1,1],true]);
  assert.equal(o.default,false);assert.deepEqual(o.no,[true,false,false]);assert.deepEqual(o.yes,[true,true,true]);assert.equal(o.due,true);assert.deepEqual(o.blocked,[true,false,false]);

  // panel
  const box=page.locator('#a5ResidentsSection'),open=async()=>{await page.evaluate(()=>GameUI.openSandboxModal());await box.locator('summary').click();};
  await open();await box.locator('[data-res-on=move]').check();await box.locator('[data-res-how]').selectOption('family');
  assert.equal(await box.locator('[data-res-pick=move]').count(),6);
  await box.locator('[data-res-page=move]').last().click();const who=box.locator('[data-res-pick=move]').first(),id=await who.inputValue();await who.check();
  await box.locator('[data-res-cap]').fill('300');await box.locator('[data-res-guard]').uncheck();
  assert.deepEqual(await page.evaluate(()=>{const c=A5Residents.config();return [c.move.on,c.move.how,c.move.picks,c.cap,c.guard];}),[true,'family',[id],300,false]);
  await box.locator('[data-res-rate=move]').fill('500');await box.locator('[data-res-rate=move]').blur();assert.match(await box.locator('[data-res-msg]').innerText(),/0 到 100/);assert.equal(await box.locator('[data-res-rate=move]').inputValue(),'0');
  assert(await page.evaluate(()=>{const m=document.getElementById('modalSheet');return m.scrollWidth<=m.clientWidth+1;}),'no sideways scroll');
  if(process.env.SHOT){await page.waitForTimeout(5500);await box.locator('[data-res-how]').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.SHOT+width+'.png'});}
  // survives a reload, and the game still draws every main page
  await page.reload({waitUntil:'domcontentloaded'});await ready();
  assert.equal(await page.evaluate(()=>GameEngine.isSandbox()&&A5Residents.config().move.picks.length),1);
  await page.evaluate(()=>{GameEngine.settleNewDay();GameUI.renderAll();GameUI.openSandboxModal();});assert.equal(await page.evaluate(id=>Boolean(N2.lookup(id)),id),false);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,'a5 residents');
 }));}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
