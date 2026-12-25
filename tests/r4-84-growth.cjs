'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.R4GrowthArchive&&window.N2&&window.GameEngine?.state);
   const result=await page.evaluate(()=>{
     const e=GameEngine,s=e.state,a=s.members.find(p=>N2.playable(p));N2.select(GameUI,a.id);
     const p=N2.profile(a.id),initial=s.day;
     const first=p.r4Growth84.points.length;
     p.socialSkill=55;N2.save();const same=p.r4Growth84.points.length===1&&p.r4Growth84.points[0].social===55;
     s.day++; p.socialSkill=68;
     p.work={...p.work,history:[{day:s.day,job:'社区工作人员',wage:100,xp:12}],skills:{operations:12}};
     p.communityParticipation={ordinary:{day:s.day,stage:'attended'}};
     s.r4TownProgress={records:{['p:'+a.id]:{exploration:{visit5:s.day}}}};
     N2.credit(120,a.id,{source:'personal',ledger:'work'});N2.save();
     const second=p.r4Growth84.points.length===2&&p.r4Growth84.points[0].social===68;
     const archived=JSON.stringify(p.r4Growth84),kinds=p.r4Growth84.events.map(r=>r.kind);
     const write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};
     s.day++;p.socialSkill=88;const fail=!N2.save()&&JSON.stringify(p.r4Growth84)===archived;
     e.writeLiveSave=write;s.day--;p.socialSkill=68;N2.save();
     const noDup=p.r4Growth84.events.length===kinds.length;
     // A predecessor save without an archive is observed from the current day, never synthesized.
     const other=s.members.find(q=>q.id!==a.id&&N2.playable(q));N2.select(GameUI,other.id);
     const separate=N2.profile(other.id).r4Growth84.points.length===1;
     N2.select(GameUI,a.id);
     const unchanged=JSON.stringify(p.r4Growth84)===archived;
     M3Desk.open('growth');
     return {first,same,second,kinds,fail,noDup,separate,unchanged,initial};
   });
   assert.equal(result.first,1);for(const k of ['same','second','fail','noDup','separate','unchanged'])assert(result[k],k);
   assert.deepEqual([...result.kinds].sort(),['community','milestone','work']);
   assert(!(await page.locator('[data-r484-metric]').isVisible()));await page.locator('[data-view-tab=trend]').click();
   assert(await page.locator('[data-r484-metric]').isVisible());
   assert(await page.locator('#m3Board').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   assert.match(await page.locator('[data-r484-chart]').innerText(),/68/);
   await page.locator('[data-view-tab=life]').click();await page.locator('[data-r484-event]').selectOption('community');
   assert.match(await page.locator('[data-r484-events]').innerText(),/社区活动/);
   assert.doesNotMatch(await page.locator('[data-r484-events]').innerText(),/日常工作/);
   await page.locator('[data-view-tab=trend]').click();assert.match(await page.locator('.r484-growth').innerText(),/收入 ¥120/);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.evaluate(()=>M3Desk.open('growth'));await page.locator('[data-view-tab=trend]').click();
   assert.match(await page.locator('[data-r484-chart]').innerText(),/68/);
   if(width===390){
     const isolated=await page.evaluate(()=>{
       const e=GameEngine,id=N2.selectedId(),formal=JSON.stringify(N2.profile(id).r4Growth84);
       const copy=e.enterSandbox('copy').ok;
       const p=N2.profile(id);e.state.day++;p.socialSkill=79;const saved=N2.save();
       const sandbox=N2.profile(id).r4Growth84.points[0].social===79;
       // Exercise bounded point/event histories without hammering localStorage.
       const s=e.state,prof=N2.profile(id);
       for(let i=0;i<130;i++){s.day++;prof.personalTodo={day:s.day,claimed:true};R4GrowthArchive.stage(e)?.commit();}
       const bounded=prof.r4Growth84.points.length===90&&prof.r4Growth84.events.length===120;
       const exited=e.exitSandbox().ok;
       return {copy,saved,sandbox,bounded,exited,formal:JSON.stringify(N2.profile(id).r4Growth84)===formal};
     });
     for(const [key,ok] of Object.entries(isolated))assert(ok,key);
   }
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS growth archive',width,height);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
