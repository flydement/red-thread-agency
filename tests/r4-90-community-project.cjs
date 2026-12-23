'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [width,height,num] of [[320,760,0],[390,844,1],[844,390,2],[1280,900,3]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.R4CommunityProject&&window.N2);
   await page.evaluate(num=>{
    const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:35,job:'社区网格员',wealthTier:2,status:'single'});
    s.members=[make('project-a'),make('project-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};CountyChronicle.setAdults(e,false);
    s.day=1+num*7;N2.select(GameUI,'project-a');const p=N2.profile('project-a');p.personalBalance=5000;p.energy=100;p.lifeSkill=50;N2.save();M3Desk.open('daily');
   },num);
   await page.locator('[data-r481-action="project"]').click();assert(await page.locator('.r490-project').isVisible());
   assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   const name=await page.locator('.r490-hero strong').innerText();assert(name.startsWith(['街角花园','老街故事地图','邻里共享书架','便民修补日'][num]));
   await page.evaluate(()=>{const P=R4CommunityProject,v=P.view(N2.profile('project-a'),GameEngine.state.day);N2Town.travel(v.task[0]);M3Desk.open('project');});
   assert(await page.locator('[data-r490-method="hands"]').isEnabled());
   await page.locator('[data-r490-method="hands"]').click();
   assert.match(await page.locator('.r490-hero').innerText(),/1\/3 阶段/);
   assert(await page.locator('[data-r490-method="hands"]').isDisabled());
   const data=await page.evaluate(num=>{
    const P=R4CommunityProject,e=GameEngine,s=e.state,p=N2.profile('project-a'),ctx=P.context(),initial=s.day,grant=P.projects[num].grant;
    const check=(a,msg)=>{if(!a)throw Error(msg);},v=()=>P.view(p,s.day);
    check(v().active.steps.length===1&&N2.getEnergy('project-a')===100-P.projects[num].tasks[0][4],'real UI cost');
    check(!P.contribute(ctx,num,1,s.day,'hands').ok,'same day');
    s.day++;check(N2.save(),'day save');
    check(N2Town.travel(v().task[0]).ok,'travel');
    const q=v().task,old=p.personalBalance,oldE=N2.getEnergy('project-a'),before=p.neighborhoods[q[0]].familiarity;
    const write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};
    check(!P.contribute(ctx,num,1,s.day,'materials').ok,'save failure');
    e.writeLiveSave=write;
    check(p.personalBalance===old&&N2.getEnergy('project-a')===oldE&&v().active.steps.length===1&&p.neighborhoods[q[0]].familiarity===before,'full rollback');
    check(P.contribute(ctx,num,1,s.day,'materials').ok,'materials');
    check(p.personalBalance===old-q[5]&&N2.getEnergy('project-a')===oldE-3&&p.r4Wallet81.rows[0].kind==='community_project_cost','wallet and fixed energy');
    s.day++;check(N2.save(),'third day');check(N2Town.travel(v().task[0]).ok,'travel');
    const e0=N2.getEnergy('project-a');N2.setEnergy('project-a',1);check(!P.contribute(ctx,num,2,s.day,'hands').ok,'protect exhausted');N2.setEnergy('project-a',e0);
    check(P.contribute(ctx,num,2,s.day,'hands').ok&&v().pending,'finish');
    check(!P.contribute(ctx,num,2,s.day,'hands').ok,'no double action');
    s.day=initial+7;check(N2.save(),'next week');check(v().pending,'late claim');
    const money=p.personalBalance,preClaim=JSON.stringify(p.r4Community90);e.writeLiveSave=()=>{throw Error('quota')};check(!P.claim(ctx,num,s.day).ok,'reward rollback');e.writeLiveSave=write;check(p.personalBalance===money&&p.lifeSkill===50&&JSON.stringify(p.r4Community90)===preClaim,'reward atomic');check(P.claim(ctx,num,s.day).ok&&p.personalBalance===money+grant&&p.lifeSkill===52,'reward');
    check(p.r4Wallet81.rows[0].kind==='community_project_reward'&&p.r4Growth84.events.some(x=>x.kind==='project'),'ledger archive');
    check(!P.claim(ctx,num,s.day).ok&&P.read(p).badges.includes(num),'unique reward');check(P.read(p).history[0].grant===grant&&P.read(p).history[0].steps[1].cost===q[5],'immutable receipts');
    const next=v();check(next.project.name===P.projects[(num+1)%4].name&&next.active.steps.length===0,'rotation');
    const saved=JSON.stringify(p.r4Community90);
    N2.select(GameUI,'project-b');check(P.read(N2.profile('project-b')).history.length===0&&!P.claim(ctx,num,s.day).ok,'actor isolation');
    N2.select(GameUI,'project-a');
    check(e.enterSandbox('copy').ok,'sandbox copy');const sc=P.context(),sp=N2.profile('project-a');check(N2Town.travel(P.view(sp,e.state.day).task[0]).ok,'sandbox travel');
    check(P.contribute(sc,num+1,0,e.state.day,'hands').ok,'sandbox work');
    check(e.exitSandbox().ok&&JSON.stringify(N2.profile('project-a').r4Community90)===saved,'sandbox isolation');
    return {day:GameEngine.state.day,initial};
   },num);
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.R4CommunityProject);
   await page.evaluate(()=>M3Desk.open('project'));assert.match(await page.locator('.r490-badges').innerText(),/已获得/);
   assert(await page.locator('.r490-badges .earned').count()===1);
   assert.deepEqual(errors,[]);await page.close();console.log('PASS R4.90',width,height,num,data.day,'actual project, rollback, budget, energy, late reward, rotation, isolation, reload');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
