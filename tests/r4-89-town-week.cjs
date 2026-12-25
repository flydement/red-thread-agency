'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height,path] of [[320,760,'work'],[390,844,'business'],[844,390,'town'],[1280,900,'home']]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.R4TownWeek&&window.R4Enterprise&&window.R4Housing);
   await page.evaluate(()=>{
    const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:35,job:'社区网格员',wealthTier:2,status:'single'});
    s.members=[make('week-a'),make('week-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};CountyChronicle.setAdults(e,false);
    N2.select(GameUI,'week-a');const p=N2.profile('week-a');p.personalBalance=50000;N2.save();M3Desk.open('daily');
   });
   await page.locator('[data-r491-filter=all]').click();await page.locator('[data-r481-action="week"]').click();assert(await page.locator('.r489-week').isVisible());assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   const result=await page.evaluate(path=>{
    const e=GameEngine,s=e.state,p=N2.profile('week-a'),ctx=R4TownWeek.context(),initial=s.day;
    const assert=(truth,msg)=>{if(!truth)throw Error(msg);};
    const travel=id=>assert(N2Town.travel(id).ok,'travel '+id),help=()=>assert(N2Town.interact(N2Town.host().id,'help',0).ok,'help');
    const tick=()=>{s.day++;assert(N2.save(),'save day');};
    const market={};
    assert(!p.r4TownWeek89&&!p.r4Market89,'old save no history');
    if(path==='business'){
      assert(R4Enterprise.action(R4Enterprise.context(),'stall','buy',0,s.day).ok,'buy business');
      assert(R4Enterprise.action(R4Enterprise.context(),'stall','supply',45,s.day).ok,'stock');
      travel('market');
    }
    if(path==='home'){
      assert(R4Housing.action('week-a','rent','room').ok,'rent');
      assert(R4LivingBudget.configure('week-a',{enabled:true,costs:{housing:0,transport:5,food:5},goal:0}).ok,'budget');
    }
    assert(R4TownWeek.begin(ctx,path).ok,'begin');
    const read=()=>R4TownWeek.read(p).active;
    assert(read().start===initial+1&&!read().doneDay,'starts tomorrow');
    if(path==='work'){
      assert(N2Work.work().ok,'pre-start work');assert(read().progress.work.length===0,'no pre-start credit');
      for(let i=0;i<4;i++){tick();assert(N2Work.work().ok,'work');}
      travel('park');help();
    }else if(path==='town'){
      tick();for(const id of ['park','market','teachers','station']){travel(id);if(['park','market'].includes(id))help();}
    }else if(path==='business'){
      const stale=R4TownWeek.quotes().find(q=>q.key==='stall');tick();
      assert(!R4TownWeek.deliver(ctx,'stall',stale).ok,'stale quote');
      const q=R4TownWeek.quotes().find(q=>q.key==='stall'),before=p.personalBalance,stock=R4Enterprise.read(p).stall.stock,write=e.writeLiveSave;
      e.writeLiveSave=()=>{throw Error('quota')};const no=R4TownWeek.deliver(ctx,'stall',q);e.writeLiveSave=write;
      assert(!no.ok&&p.personalBalance===before&&R4Enterprise.read(p).stall.stock===stock&&!p.r4Market89,'failed order rollback');
      assert(R4TownWeek.deliver(ctx,'stall',q).ok,'order');
      assert(p.personalBalance===before+q.revenue&&R4Enterprise.read(p).stall.stock===stock-q.qty,'real stock & wallet');
      assert(R4Enterprise.read(p).stall.wholesale===q.revenue&&p.r4Wallet81.rows[0].kind==='market_order','ledger and wholesale');
      assert(!R4TownWeek.deliver(ctx,'stall',q).ok,'one per week');market.price=q.price;market.qty=q.qty;
      for(let i=0;i<3;i++){
       if(i)tick();const b=R4Enterprise.read(p).stall;
       if(!b.stock)assert(R4Enterprise.action(R4Enterprise.context(),'stall','supply',20,s.day).ok,'restock');
       assert(R4Enterprise.action(R4Enterprise.context(),'stall','open',0,s.day).ok,'open');
      }
    }else{
      for(let i=0;i<3;i++){
       p.energy=20;s.period=2;e.advancePeriod('普通夜间');assert(e.state.day===initial+i+1,'advanced');
      }
    }
    assert(read().doneDay,'challenge achieved '+JSON.stringify(read()));
    const before=p.personalBalance,old=JSON.stringify(p.r4TownWeek89),write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};const rejected=R4TownWeek.claim(ctx);e.writeLiveSave=write;
    assert(!rejected.ok&&p.personalBalance===before&&JSON.stringify(p.r4TownWeek89)===old,'claim rollback');
    assert(R4TownWeek.claim(ctx).ok&&p.personalBalance===before+R4TownWeek.paths[path].reward,'reward');
    assert(!R4TownWeek.claim(ctx).ok&&!R4TownWeek.begin(ctx,path).ok,'no duplicate reward or early restart');
    const hist=p.r4Growth84.events.some(r=>r.kind==='week'),saved=JSON.stringify(p.r4TownWeek89);
    N2.select(GameUI,'week-b');const isolated=!N2.profile('week-b').r4TownWeek89&&!R4TownWeek.claim(ctx).ok;N2.select(GameUI,'week-a');
    const copy=e.enterSandbox('copy').ok;GameEngine.state.day+=8;const fresh=R4TownWeek.begin(R4TownWeek.context(),path==='business'?'work':'town').ok;const out=e.exitSandbox().ok;
    return {path,hist,isolated,sandbox:copy&&fresh&&out&&JSON.stringify(N2.profile('week-a').r4TownWeek89)===saved,market};
   },path);
   assert(result.hist&&result.isolated&&result.sandbox);
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.R4TownWeek);
   await page.evaluate(()=>M3Desk.open('week'));assert.match(await page.locator('.r489-week').innerText(),/已领取奖励/);
   assert.deepEqual(errors,[]);await page.close();console.log('PASS R4.89',width,height,path,'real weekly actions, wallet, failure, isolation, reload');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
