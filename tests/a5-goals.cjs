'use strict';
// Life goals pay once from real records; the timeline can be searched and keeps major events when it is full.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Goals&&window.A5Trip&&window.A5Fair);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,o={};s.weather='sunny';
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,orientation:'hetero',job:'教师',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,n2VisitPreference:true,willingness:80});
   const me=mk('me','本人甲','M'),pals=['乙','丙','丁','戊','己','庚','辛','壬'].map((n,i)=>mk('pal'+i,'友人'+n,i%2?'M':'F'));
   s.members=[me,...pals];s.friends=[];s.dating=[];s.marriages=[];s.day=40;N2.select(GameUI,'me');
   for(const p of pals){N2.recognize(p);N2.gainRapport(p.id,45,{affection:false});}
   const p=N2.profile('me'),cash=()=>p.personalBalance;p.personalBalance=50000;p.energy=90;p.energyDay=s.day;
   const failing=fn=>{const snap=JSON.stringify([p,s.n2.rapport,s.dating]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};const ok=fn().ok;e.writeLiveSave=w;return [ok,JSON.stringify([p,s.n2.rapport,s.dating])===snap];};

   const G=A5Goals,g=id=>G.list().find(x=>x.id===id);
   o.size=G.GOALS.length===new Set(G.GOALS.map(x=>x.id)).size&&G.list().length===G.GOALS.length;o.early=G.claim('trip').ok;
   p.a5Trips=[{to:'sea',from:20,back:23,mate:'友人乙'}];o.ready=[g('trip').ready,g('trips').n];
   o.rollback=failing(()=>G.claim('trip'));
   const m=cash();o.claim=[G.claim('trip').ok,cash()-m,G.claim('trip').ok,cash()-m,g('trip').day===s.day];
   // conditions may change later: kept, and never paid twice
   p.personalBalance=120000;o.save=G.claim('save').ok;p.personalBalance=10;const m2=cash();o.kept=[g('save').day>0,G.claim('save').ok];p.personalBalance=120000;o.again=[G.claim('save').ok,cash()];
   o.friends=[g('friend').ready,g('friends').ready];
   p.a5Goals={...p.a5Goals,nope:3,work:'x'};o.bad=[G.list().some(x=>x.id==='nope'),g('work').day];
   s.dating=[{id:'d',male:me,female:pals[0],affection:60,a5Together:{album:[{day:12,kind:'mark',text:'相恋一个月',keep:'写封信'},{day:15,kind:'date',text:'雨天共伞',keep:'一把伞'}],dates:{umbrella:15}}}];o.love=[g('love').ready,g('mark').ready,g('dates').n];
   // a full timeline gives up routine rows first
   p.r4Growth84={points:[],events:Array.from({length:120},(_,i)=>({key:'work:'+(i%39+1)+':'+i,day:i%39+1,kind:'work',detail:'教师 · 工资 ¥1'}))};
   e.saveGame();const ev=p.r4Growth84.events;o.time=[ev.length,ev.filter(r=>r.kind==='trip').length,ev.filter(r=>r.kind==='love').length,ev.filter(r=>r.kind==='goal').length,ev.every((r,i)=>!i||ev[i-1].day>=r.day)];
   return o;
  });
  assert.deepEqual(o,{size:true,early:false,ready:[true,1],rollback:[false,true],claim:[true,100,false,100,true],save:true,kept:[true,false],again:[false,120000],friends:[false,true],bad:[false,0],love:[true,true,1],time:[120,1,2,2,true]});
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('growth');});
  const el=page.locator('.r484-growth');if(process.env.SHOT){await el.evaluate(x=>{const b=x.closest('.r4-standard-modal-body');b.scrollTop+=x.getBoundingClientRect().top-b.getBoundingClientRect().top-8;});await page.screenshot({path:process.env.SHOT+width+'goals.png'});}
  await el.locator('[data-goal=friends]').click();assert.match(await el.locator('[data-goal-msg]').innerText(),/高朋满座[\s\S]*¥300/);assert.equal(await el.locator('[data-goal=friends]').count(),0);
  await page.locator('[data-view-tab=life]').click();assert(!(await el.locator('.a5-goal,[data-goal]').first().isVisible().catch(()=>false)));await el.locator('[data-r484-find]').fill('雨天');assert.match(await el.locator('[data-r484-events]').innerText(),/约会与纪念日 · 第 15 天[\s\S]*雨天共伞/);assert.equal(await el.locator('[data-r484-events] .r484-row').count(),1);
  await el.locator('[data-r484-find]').fill('第 20 天');assert.match(await el.locator('[data-r484-events]').innerText(),/白沙海边/);
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 goals: once-only rewards, kept after changes, rollback, searchable timeline and major events kept');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
