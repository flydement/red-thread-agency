'use strict';
// Staff duties change stock costs and next-day goods; shops sharing a wallet respect the highest reserve; old shops are unchanged.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.R4Enterprise);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine,R=R4Enterprise,o={};e.enterSandbox('fresh');const s=e.state;s.weather='sunny';s.day=2;
   s.members=[{...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'boss',name:'店主甲',age:30,job:'教师',status:'single'}];
   N2.select(GameUI,'boss');const p=N2.profile('boss'),act=(k,m,n)=>R.action(R.context(),k,m,n,s.day),shop=k=>R.read(p)[k],raw=k=>p.r4Enterprise87[k],cash=()=>p.personalBalance;
   // a shop from an older save has no duties: same demand and same price as before
   p.personalBalance=50000;p.r4Enterprise87={stall:{bought:1,level:1,staff:2,stock:45}};
   const f0=R.forecast('stall',shop('stall'),e,p,1);o.old=[f0.demand,shop('stall').duty.buyer,shop('stall').duty.stocker,R.goods(R.catalog.stall,shop('stall'),10)];
   raw('stall').stock=0;p.r4Enterprise87=R.read(p);
   let c=cash();act('stall','supply',10);o.full=c-cash();
   // buyer: 15% off, one helper fewer at the front, wages unchanged
   o.buyer=[act('stall','buyer').ok,shop('stall').duty.buyer];c=cash();act('stall','supply',10);o.cheap=c-cash();
   const f1=R.forecast('stall',{...shop('stall'),stock:45},e,p,1);o.front=[f0.demand-f1.demand,f1.wages===f0.wages];
   o.stocker=act('stall','stocker').ok;o.dismiss=[act('stall','dismiss').ok,shop('stall').duty.buyer,shop('stall').duty.stocker,shop('stall').staff];
   o.noHand=act('stall','stocker').ok;act('stall','hire');o.again=act('stall','stocker').ok;
   // the stocker works without auto mode: goods for the next day's peak, once per day, shop itself not opened
   raw('stall').stock=0;raw('stall').auto.keep=500;const want=R.forecast('stall',{...shop('stall'),stock:45},{state:{...s,day:s.day+1}},p,0).demand;
   c=cash();const r=R.autoDay(e);o.prep=[shop('stall').stock===Math.min(45,want),c-cash()===Math.ceil(shop('stall').stock*4*85/100),r.open,r.stocked,shop('stall').lastDay];
   raw('stall').stock=0;R.autoDay(e);o.once=shop('stall').stock;
   // never below the reserve, never into debt
   s.day++;p.personalBalance=580;R.autoDay(e);o.keep=[cash()>=500+50,cash()<580,shop('stall').stock>0];
   s.day++;raw('stall').stock=0;p.personalBalance=20;R.autoDay(e);o.poor=[cash(),shop('stall').stock,shop('stall').prepNote];
   // two shops, one wallet: the shop with a low reserve cannot spend what the other one protects
   p.personalBalance=60000;act('tea','buy');act('tea','hire');act('tea','auto');act('stall','auto');act('tea','keep',5000);act('stall','keep',0);
   raw('stall').stock=0;raw('tea').stock=0;raw('stall').prepDay=null;p.personalBalance=5030;s.day++;o.hold=R.reserve(R.read(p));R.autoDay(e);
   o.shared=[cash()>=5000,shop('stall').stock,/保留/.test(shop('stall').auto.note)];
   // auto mode off everywhere: only a self-running shop's reserve counts
   act('tea','auto');act('tea','keep',20000);o.offHold=R.reserve(R.read(p));
   // a failed save changes nothing
   p.personalBalance=9000;N2.save();const snap=JSON.stringify([p.r4Enterprise87,cash()]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};
   o.failed=[act('stall','buyer').ok,act('stall','supply',5).ok,JSON.stringify([p.r4Enterprise87,cash()])===snap];e.writeLiveSave=w;
   // damaged duty data cannot exceed the staff on hand
   const bad=R.read({r4Enterprise87:{tea:{bought:1,staff:1,duty:{buyer:true,stocker:true}}}}).tea;o.bad=[bad.duty.buyer,bad.duty.stocker,R.front(bad)];
   // the real overnight route, then a saved copy
   p.personalBalance=20000;raw('stall').stock=0;raw('stall').prepDay=null;s.period=2;const eve=s.day;e.advancePeriod();GameUI.closeModal?.();
   o.night=[s.day===eve+1,shop('stall').prepDay===eve,shop('stall').stock>0];
   o.saved=JSON.parse(e.exportSaveJSON()).n2.profiles['p:boss'].r4Enterprise87.stall.duty.stocker;
   raw('tea').stock=0;e.saveGame();return o;
  });
  assert.deepEqual(o.old,[36,false,false,40]);assert.equal(o.full,40);assert.deepEqual(o.buyer,[true,true]);assert.equal(o.cheap,34);assert.deepEqual(o.front,[9,true]);
  assert(o.stocker);assert.deepEqual(o.dismiss,[true,true,false,1]);assert.equal(o.noHand,false);assert(o.again);
  assert.deepEqual(o.prep,[true,true,0,1,null]);assert.equal(o.once,0);assert.deepEqual(o.keep,[true,true,true]);assert.deepEqual(o.poor,[20,0,'余额已到保留线，未备货']);
  assert.equal(o.hold,5000);assert.deepEqual(o.shared,[true,0,true]);assert.equal(o.offHold,0);assert.deepEqual(o.failed,[false,false,true]);
  assert.deepEqual(o.bad,[true,false,0]);assert.deepEqual(o.night,[true,true,true]);assert(o.saved);

  // by hand after a reload
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('enterprise');});
  const el=page.locator('.r487-enterprise');assert.match(await el.locator('.a5e-overview').innerText(),/早点摊[\s\S]*街坊茶馆[\s\S]*缺货/);
  assert.equal(await el.locator('[data-r487-action=stocker]').getAttribute('aria-pressed'),'true');
  if(process.env.SHOT)for(const [n,q] of [['a','.a5e-overview'],['b','.a5e-duty']]){await el.locator(q).evaluate(x=>{const b=x.closest('.r4-standard-modal-body');b.scrollTop+=x.getBoundingClientRect().top-b.getBoundingClientRect().top-90;});await page.screenshot({path:process.env.SHOT+width+n+'.png'});}
  await el.locator('[data-r487-action=buyer]').click();assert.equal(await el.locator('[data-r487-action=buyer]').getAttribute('aria-pressed'),'false');
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 shop staff: duties, shared reserve, old shops, no debt, rollback, overnight and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
