'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.N2Work&&window.R4CareerPath);
   await page.evaluate(()=>{
    const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:32,job:'自由职业',wealthTier:2,status:'single'});
    s.members=[make('career-a'),make('career-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};
    N2.select(GameUI,'career-a');const p=N2.profile('career-a');p.personalBalance=5000;p.lifeSkill=60;p.socialSkill=60;N2.save();M3Desk.open('career');
   });
   assert.equal(await page.locator('.r486-career').count(),1);
   assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   await page.locator('[data-r486-search]').fill('烘焙');assert.equal(await page.locator('[data-r486-job]:visible').count(),1);
   await page.locator('[data-r486-path="food"]').click();
   await page.locator('[data-r486-act="interview"][data-r486-choice="0"]').click();
   const first=await page.evaluate(()=>{const p=N2.profile('career-a');return [R4CareerPath.read(p).pending.passed,R4CareerPath.interview(1).ok]});
   assert.deepEqual(first,[false,false]);
   await page.evaluate(()=>{GameEngine.state.day++;N2.save();M3Desk.open('career')});
   await page.locator('[data-r486-act="interview"][data-r486-choice="1"]').click();
   const r=await page.evaluate(()=>{
    const e=GameEngine,p=N2.profile('career-a'),before=p.personalBalance,write=e.writeLiveSave;
    e.writeLiveSave=()=>{throw Error('quota')};const no=R4CareerPath.accept(),rolled=!no.ok&&p.personalBalance===before&&N2.actor().job==='自由职业'&&R4CareerPath.read(p).pending.passed;e.writeLiveSave=write;
    const hired=R4CareerPath.accept(),active=R4CareerPath.read(p).active,fee=before-p.personalBalance;
    const v=N2Work.snapshot(),correct=(e.state.day-1)%3,wrong=(correct+1)%3,old=p.personalBalance;
    const badChoice=R4CareerPath.shift(wrong);
    e.writeLiveSave=()=>{throw Error('quota')};const badSave=R4CareerPath.shift(correct),noShift=!badSave.ok&&p.personalBalance===old&&R4CareerPath.read(p).active.shifts===0;e.writeLiveSave=write;
    const good=R4CareerPath.shift(correct),single=p.personalBalance-old===v.wage&&R4CareerPath.read(p).active.shifts===1,dup=!N2Work.work().ok&&!R4CareerPath.shift(correct).ok;
    const early=!R4CareerPath.promote().ok;
    for(let i=0;i<2;i++){e.state.day++;if(!R4CareerPath.shift((e.state.day-1)%3).ok)throw Error('shift');}
    const oldWage=N2Work.snapshot().wage,oldCash=p.personalBalance;const promoted=R4CareerPath.promote().ok&&R4CareerPath.read(p).active.level===1,bonus=R4CareerPath.wageBonus(N2.actor(),p)===10&&N2Work.snapshot().wage===oldWage+10&&p.personalBalance===oldCash&&!N2Work.work().ok,other=N2.profile('career-b'),isolated=!other.r4Career86;
    return {rolled,hired:hired.ok,path:active.path,fee,choice:!badChoice.ok,noShift,good:good.ok,single,dup,early,promoted,bonus,isolated,wageRows:p.r4Wallet81.rows.filter(x=>x.kind==='work').length};
   });
   assert.equal(r.path,'food');assert.equal(r.fee,120);assert.equal(r.wageRows,3);
   for(const key of ['rolled','hired','choice','noShift','good','single','dup','early','promoted','bonus','isolated'])assert(r[key],key);
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.R4CareerPath);
   const reload=await page.evaluate(()=>{M3Desk.open('career');const p=N2.profile('career-a'),r=R4CareerPath.read(p);return [r.active.path,r.active.level,r.active.shifts,N2.actor().job]});
   assert.deepEqual(reload,['food',1,3,'烘焙甜点师']);
   assert.match(await page.locator('.r486-career').innerText(),/正式员工/);
   if(width===390){
    const transfer=await page.evaluate(()=>{
      const e=GameEngine,id=N2.selectedId(),p=N2.profile(id),before=JSON.stringify(p.r4Career86),xp=p.work.skills.service,copy=e.enterSandbox('copy').ok;
      const applied=R4CareerPath.apply('community').ok,passed=R4CareerPath.interview(0).ok,accepted=R4CareerPath.accept().ok,q=N2.profile(id),sameXp=q.work.skills.service===xp;
      const different=R4CareerPath.read(q).active.path==='community'&&R4CareerPath.wageBonus(N2.actor(),q)===0,duplicate=!N2Work.work().ok,exit=e.exitSandbox().ok,isolated=JSON.stringify(N2.profile(id).r4Career86)===before;
      return {copy,applied,passed,accepted,sameXp,different,duplicate,exit,isolated};
    });for(const key of Object.keys(transfer))assert(transfer[key],key);
   }
   assert.deepEqual(errors,[]);await page.close();console.log('PASS R4.86',width,height,'recruitment, interview, fee, wages, promotion, save rollback and reload');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
