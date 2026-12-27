'use strict';
// A5.147 handing the household to a grown child: who may take over, what moves, automatic triggers, autoplay, widowhood, rollback and reload.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Legacy&&window.A5AutoPlay&&window.N2);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine,o={},L=A5Legacy;
   const mk=(id,g,x={})=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name:'居民'+id,gender:g,age:50,orientation:'hetero',job:'教师',status:'single',arrested:false,isUnmarriedPregnant:false,needsParentConfirm:false,...x});
   window.seedLegacy=(age=50,kids=[20,24,10])=>{
    e.enterSandbox('fresh');const s=e.state;s.day=40;s.a5Departed={};
    const me=mk('me','M',{age,status:'married'}),wife=mk('wife','F',{age:48,status:'married'});
    s.members=[mk('p1','F'),mk('p2','M')];s.friends=[];s.dating=[];s.childLifeArchive=[];s.independentChildren=[];
    s.marriages=[{id:'w1',male:me,female:wife,satisfaction:80,compatibility:80,monthsMarried:300,children:kids.map((y,i)=>({id:'kid'+i,nickname:'孩子'+i,gender:i?'m':'f',birthYear:s.year-y,birthMonth:1,birthDay:1,age:y,custodianId:'wife',householdParentIds:['me','wife'],householdParentLabels:['居民me','居民wife']})),outsideRelations:[]}];
    N2.select(GameUI,'me');for(const id of ['p1','p2','wife']){N2.recognize(N2.lookup(id));N2.gainRapport(id,50,{affection:false});}
    const p=N2.profile('me');delete p.a5Legacy;s.autoPlans={};p.personalBalance=500000;p.work={...p.work,skills:{food:480}};p.energy=90;p.energyDay=40;
    p.r4Housing88={home:'courtyard',mode:'own',start:1,paid:2200000,upgrades:{bed:2},lastRecovery:40};
    p.rental75=[{id:1,type:'room',paid:320000,net:100,start:35,end:false}];
    return {s,p};
   };
   const heirKeys=()=>L.heirs(e,'me').map(h=>h.key),snap=()=>JSON.stringify([e.state.n2,e.state.members,e.state.independentChildren,e.state.autoPlans],(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
   seedLegacy();o.heirs=heirKeys();o.first=L.chosen(e,'me').key;
   o.set=[L.setup({heir:'kid2'}).ok,L.setup({at:61}).ok,L.setup({heir:'kid0'}).ok,L.chosen(e,'me').key];
   // a failed write changes nothing
   let was=snap();const w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};o.rollback=[L.handover('kid0').ok,snap()===was,N2.selectedId()];e.writeLiveSave=w;
   o.child=L.handover('kid2').ok;
   const actsWas=M3TownEffects.acts(e,'me'),r=L.handover('kid0'),heir=N2.actor(),q=N2.profile(heir.id),old=N2.profile('me');
   o.moved=[r.ok,heir.name,heir.age,q.personalBalance-20000>=0,old.personalBalance,q.r4Housing88.home,q.r4Housing88.upgrades.bed,'r4Housing88' in old,q.rental75.length,q.rental75[0].start,'rental75' in old];
   o.money=q.personalBalance;o.acts=[actsWas,M3TownEffects.acts(e,heir.id)];
   o.ties=[N2.rapport('p1'),N2.rapport('p2'),e.state.n2.rapport[JSON.stringify([heir.id,'wife'].sort())]||0];
   o.stays=[Boolean(N2.lookup('me')),FamilyLife.related(e,'me',heir.id),e.state.independentChildren.length,e.state.members.filter(x=>x.id===heir.id).length];
   // both own a home: the better one is lived in, the other is let out, and nothing over the limit is lost
   seedLegacy();FamilyLife.choose(e,'kid1','leave');const kid=e.state.independentChildren[0].person;e.state.members.unshift(kid);FamilyLife.markRegistered(e,kid.id);
   const kp=N2.profile(kid.id);kp.r4Housing88={home:'room',mode:'own',start:1,paid:320000,upgrades:{},lastRecovery:0};kp.rental75=Array.from({length:5},(_,i)=>({id:i+1,type:'room',paid:320000,net:0,start:0,end:false}));kp.personalBalance=0;
   L.handover('kid1');o.merge=[kp.r4Housing88.home,kp.rental75.length,new Set(kp.rental75.map(x=>x.id)).size,kp.personalBalance];
   // turned off, or nobody grown: the old rule still applies
   seedLegacy(69,[10]);N2.lookup('me').age=71;o.none=[Boolean(e.advancePeriod()?.handoff),e.state.n2.actorId||''];
   seedLegacy(69);L.setup({on:false});N2.lookup('me').age=71;o.off=[Boolean(e.advancePeriod()?.handoff),e.state.n2.actorId||''];
   // at the limit the eldest takes over and the clock keeps moving
   seedLegacy(69);N2.lookup('me').age=71;const p0=e.state.period,step=e.advancePeriod();o.limit=[Boolean(step?.handoff),N2.actor()?.name,e.state.period!==p0,Boolean(N2.lookup('me'))];
   // chosen age
   seedLegacy(54);L.setup({at:55,heir:'kid0'});e.advancePeriod();const before=N2.selectedId();N2.lookup('me').age=55;e.advancePeriod();o.age=[before,N2.actor().name];
   seedLegacy(70,[52,20]);L.setup({at:50});L.handover('kid0');o.chain=A5Legacy.config(N2.profile(N2.selectedId())).at;
   // full autoplay follows the heir with the same plan
   seedLegacy(54);L.setup({at:55});A5AutoPlay.setup({enabled:true,romance:false,marry:false,children:false,reserveCash:1234});N2.lookup('me').age=55;
   const run=A5AutoPlay.autoPlayDays(5);o.auto=[run.ok,run.days,N2.actor().name,A5AutoPlay.config(e).enabled,A5AutoPlay.config(e).reserveCash,e.state.autoPlans['p:me'].enabled,/家业已传给孩子1/.test(run.msg)];
   // the lead passes away in the ordinary game path: everything goes, nothing is kept back
   seedLegacy(60);N2.lookup('me').age=90;const m=e.state.marriages[0];const dead=CountyChronicle.monthlyLife(e,m,()=>0,{});o.dead=[dead?.ok,N2.actor()?.name,N2.lookup('me')===undefined,e.state.n2.profiles['p:me'].personalBalance,N2.profile(N2.selectedId()).a5Legacy.from.name];
   seedLegacy();e.saveGame();return o;
  });
  assert.deepEqual(o.heirs,['kid1','kid0']);assert.equal(o.first,'kid1');assert.deepEqual(o.set,[false,false,true,'kid0']);
  assert.deepEqual(o.rollback,[false,true,'me']);assert.equal(o.child,false);
  assert.deepEqual(o.moved,[true,'孩子0',20,true,10000,'courtyard',2,false,1,35,false]);assert(o.money>=490000);
  assert.equal(o.acts[1],Math.floor(o.acts[0]/2));assert(o.acts[1]>0);assert.deepEqual(o.ties.slice(0,2),[30,30]);assert.equal(o.ties[2],0);assert.deepEqual(o.stays,[true,true,1,1]);
  assert.deepEqual(o.merge,['courtyard',6,6,490000+288000]);
  assert.deepEqual(o.none,[true,'']);assert.deepEqual(o.off,[true,'']);assert.deepEqual(o.limit,[false,'孩子1',true,true]);
  assert.equal(o.chain,0);assert.deepEqual(o.age,['me','孩子0']);assert.deepEqual(o.auto,[true,5,'孩子1',true,1234,false,true]);
  assert.deepEqual(o.dead,[true,'孩子1',true,0,'居民me']);
  // by clicks, then a reload keeps the new lead
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('legacy');});
  const el=page.locator('.a5-legacy'),shot=n=>process.env.SHOT?el.screenshot({path:process.env.SHOT+n+width+'.png'}):null;
  assert.equal(await el.locator('[data-legacy-heir]').count(),2);assert(await el.locator('[data-legacy-go]').isDisabled());await shot('legacy');
  await el.locator('[data-legacy-heir=kid0]').check();assert.match(await el.locator('[data-legacy-go]').innerText(),/孩子0/);
  await el.locator('[data-legacy-at][data-freeplay-pick="60"]').click();assert.equal(await page.evaluate(()=>A5Legacy.config(N2.profile('me')).at),60);
  assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  await el.locator('[data-legacy-sure]').check();await shot('legacy2');await el.locator('[data-legacy-go]').click();
  await page.waitForFunction(()=>N2.actor()?.name==='孩子0');assert.match(await el.innerText(),/从居民me手里接过家业/);await shot('legacy3');
  await page.reload({waitUntil:'domcontentloaded'});await ready();assert.equal(await page.evaluate(()=>N2.actor()?.name),'孩子0');
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 legacy: heirs, estate, triggers, autoplay, widowhood, rollback, clicks and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
