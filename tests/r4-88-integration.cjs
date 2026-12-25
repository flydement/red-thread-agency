'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameEngine?.state&&window.R4CareerPath&&window.R4Enterprise&&window.R4Housing);
  await page.evaluate(()=>{
   const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:32,job:'社区网格员',wealthTier:2,status:'single'});
   s.members=[make('loop-a'),make('loop-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};CountyChronicle.setAdults(e,false);
   N2.select(GameUI,'loop-a');const p=N2.profile('loop-a');p.personalBalance=50000;p.socialSkill=60;p.lifeSkill=60;N2.save();M3Desk.open('daily');
  });
  await page.locator('[data-r491-filter=all]').click();await page.locator('[data-r481-action="career"]').click();assert(await page.locator('.r486-career').isVisible());
  const res=await page.evaluate(()=>{
   const e=GameEngine,p=N2.profile('loop-a'),initial=p.personalBalance,ctx=R4Enterprise.context(),d=e.state.day;
   const career=R4CareerPath.apply('community').ok&&R4CareerPath.interview(0).ok&&R4CareerPath.accept().ok;
   const wage=N2Work.snapshot().wage,shift=R4CareerPath.shift((d-1)%3).ok;
   const owned=R4Enterprise.action(ctx,'stall','buy',0,d).ok,stock=R4Enterprise.action(ctx,'stall','supply',20,d).ok;
   N2Town.travel('market');
   const forecast=R4Enterprise.forecast('stall',R4Enterprise.read(p).stall),open=R4Enterprise.action(ctx,'stall','open',0,d).ok;
   const home=R4Housing.action('loop-a','rent','room').ok,goal=R4LivingBudget.configure('loop-a',{enabled:true,costs:{housing:0,transport:5,food:5},goal:60000}).ok;
   const archive=p.r4Growth84.events.map(x=>x.kind),net=p.personalBalance-initial,expected=wage-2500-20*4+forecast.net-210;
   return {career,shift,owned,stock,open,home,goal,archive,net,expected,ledger:p.r4Wallet81.rows.map(x=>x.kind),point:p.r4Growth84.points[0].balance===p.personalBalance};
  });
  for(const k of ['career','shift','owned','stock','open','home','goal','point'])assert(res[k],k);
  assert.equal(res.net,res.expected);for(const k of ['career','enterprise','housing'])assert(res.archive.includes(k),k);
  for(const k of ['housing','enterprise_income','enterprise_cost','work'])assert(res.ledger.includes(k),k);
  await page.evaluate(()=>M3Desk.open('growth'));await page.locator('[data-view-tab=life]').click();assert.match(await page.locator('.r484-growth').innerText(),/职业生涯/);assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.R4Enterprise);
  const persisted=await page.evaluate(()=>{const p=N2.profile('loop-a');return [!!p.r4Career86,!!p.r4Enterprise87,!!p.r4Housing88,!!p.r4LivingBudget85,p.r4Growth84.points[0].balance===p.personalBalance]});
  assert.deepEqual(persisted,[true,true,true,true,true]);assert.deepEqual(errors,[]);
  console.log('PASS career + business + housing + budget wallet and growth archive integration, reload');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
