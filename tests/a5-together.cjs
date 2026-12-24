'use strict';
// Couple dates and anniversaries: existing consent rules, one settlement, kept through marriage and reload.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Together);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,T=A5Together,o={};CountyChronicle.data(s).adults=true;
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,mainTrait:'gentle',job:'教师',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,willingness:80});
   const me=mk('me','本人甲','M'),pa=mk('pa','恋人乙','F'),solo=mk('solo','单身丙','M');
   s.members=[solo];s.friends=[];s.marriages=[];s.day=40;s.year=1;s.month=3;s.dayOfMonth=10;
   const d={id:'date_t',male:{...me,status:'dating'},female:{...pa,status:'dating'},affection:75,compatibility:70,dates:2,daysDating:9,startedDate:'第1年 2月12日 周一 · 上午',unrevealedSecrets:[]};s.dating=[d];
   N2.select(GameUI,'solo');o.solo=[T.available(),T.goDate('umbrella',[0,0]).ok,T.due()];
   N2.select(GameUI,'me');N2.setEnergy('me',90);const bal=()=>N2.balance(),val=()=>d.affection;
   o.before=[T.available(),T.anniversary().left,T.celebrate('note').ok,T.due()];
   // consent, age and relationship rules
   const rule=(set,undo)=>{set();const r=[T.goDate('umbrella',[0,0]).ok,T.celebrate('note').ok];undo();return r.some(Boolean);};
   o.rules=[rule(()=>d.female.n2OutingPreference=false,()=>d.female.n2OutingPreference=true),rule(()=>d.female.n2TalkPreference=false,()=>d.female.n2TalkPreference=true),
    rule(()=>d.forced=true,()=>delete d.forced),rule(()=>d.female.age=17,()=>d.female.age=30),rule(()=>CountyChronicle.data(s).adults=false,()=>CountyChronicle.data(s).adults=true)];
   o.low=T.goDate('letter',[0,0]).ok;o.bad=[T.goDate('umbrella',[0]).ok,T.goDate('umbrella',[0,9]).ok];
   // a date: right tone twice, cost and energy once, no intimacy counters
   const m0=bal(),v0=val(),en=N2.getEnergy('me'),count=JSON.stringify([d.privateIntimacyCount,d.intimacyCount,d.m34LastIntimacyDay]);
   const r=T.goDate('photo',[0,0]);o.date=[r.ok,r.fit,m0-bal(),en-N2.getEnergy('me'),val()-v0,T.goDate('umbrella',[0,0]).ok,A5Memory.mood('pa')];
   o.count=count===JSON.stringify([d.privateIntimacyCount,d.intimacyCount,d.m34LastIntimacyDay]);
   s.day=43;const v1=val();const again=T.goDate('photo',[1,1]);o.again=[again.ok,val()-v1];
   // failed save leaves nothing behind
   s.day=46;const snap=[bal(),val(),N2.getEnergy('me'),JSON.stringify(d.a5Together)],w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};
   o.failed=[T.goDate('cook',[0,0]).ok];e.writeLiveSave=w;o.failed.push(JSON.stringify(snap)===JSON.stringify([bal(),val(),N2.getEnergy('me'),JSON.stringify(d.a5Together)]));
   // anniversary window: the day itself and two days after, across a month end, once
   const at=(y,m,dd)=>{s.year=y;s.month=m;s.dayOfMonth=dd;const a=T.anniversary();return [a.months,a.left,a.open];};
   o.win=[at(1,2,12),at(1,3,11),at(1,3,12),at(1,3,14),at(1,3,15),at(2,2,12)];o.year=T.anniversary().label;
   d.startedDate='第1年 2月30日 周一 · 上午';o.edge=[at(1,3,30),at(1,4,1),at(1,4,2),at(1,4,3)];d.startedDate='第1年 2月12日 周一 · 上午';
   d.startedDate='很久以前';o.unknown=T.anniversary();d.startedDate='第1年 2月12日 周一 · 上午';
   at(1,3,12);o.due=T.due();d.affection=60;const v2=val(),c=T.celebrate('dinner');o.mark=[c.ok,val()-v2,T.celebrate('note').ok,T.due()];at(1,4,12);o.next=T.due()?.label;
   // the album follows the couple into marriage
   d.affection=90;const n=d.a5Together.album.length,mar=e.promoteDatingToMarriage('date_t',{personalActorId:'me'});
   const rec=s.marriages[0];o.wed=[mar.ok,rec?.a5Together?.album.length===n,T.available()];
   if(rec){rec.marriedDate='第1年 3月12日 周一 · 上午';rec.satisfaction=70;}o.wedLabel=T.anniversary()?.label;
   s.day=60;N2.setEnergy('me',90);for(let i=0;i<30;i++){s.day+=3;N2.setEnergy('me',90);T.goDate('umbrella',[0,0]);}o.album=rec.a5Together.album.length;s.day+=3;rec.satisfaction=70;N2.setEnergy('me',90);
   e.saveGame();return o;
  });
  assert.deepEqual(o.solo,[false,false,null]);assert.deepEqual(o.before,[true,2,false,null]);assert.deepEqual(o.rules,[false,false,false,false,false]);
  assert.equal(o.low,false);assert.deepEqual(o.bad,[false,false]);
  assert.deepEqual(o.date,[true,2,60,5,4,false,'happy']);assert(o.count);assert.deepEqual(o.again,[true,1]);assert.deepEqual(o.failed,[false,true]);
  assert.deepEqual(o.win,[[1,30,false],[1,1,false],[1,0,true],[1,-2,true],[2,27,false],[12,0,true]]);assert.equal(o.year,'在一起 1 周年');
  assert.deepEqual(o.edge,[[1,0,true],[1,-1,true],[1,-2,true],[2,27,false]]);assert.equal(o.unknown,null);
  assert.equal(o.due.label,'在一起 1 个月');assert.deepEqual(o.mark,[true,3,false,null]);assert.equal(o.next,'在一起 2 个月');
  assert.deepEqual(o.wed,[true,true,true]);assert.equal(o.wedLabel,'结婚 1 个月');assert.equal(o.album,20);

  // after a reload: reminder on the home page, celebrate, then a full date by hand
  await page.reload({waitUntil:'domcontentloaded'});await ready();
  await page.evaluate(()=>{GameUI.closeModal?.();GameUI.setTab('matchboard');});
  assert.match(await page.locator('.a5-step').innerText(),/结婚 1 个月/);assert.equal(await page.locator('#a5TogetherTile').count(),1);
  await page.locator('.a5-step').click();const el=page.locator('#a5Together');
  assert.match(await el.innerText(),/相册 · 20/);if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'a.png'});
  assert(await el.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  await el.locator('[data-tg-way=note]').click();assert.match(await el.innerText(),/已经一起过了/);
  await page.evaluate(()=>{GameEngine.state.day+=3;A5Together.open(GameUI);});
  const money=await page.evaluate(()=>N2.balance());
  await el.locator('[data-tg-date=ferry]').click();await el.locator('[data-tg-pick="0"]').click();
  await el.locator('[data-tg-back]').click();assert.equal(await page.evaluate(()=>N2.balance()),money,'leaving halfway is free');
  await el.locator('[data-tg-date=ferry]').click();if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'b.png'});
  assert(await el.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  await el.locator('[data-tg-pick="0"]').click();await el.locator('[data-tg-pick="0"]').click();
  assert.match(await el.innerText(),/留下纪念：一枚旧渡船的船票/);assert.equal(await page.evaluate(()=>N2.balance()),money-30);
  assert.equal((await el.innerText()).includes('{p}'),false);
  assert.equal(await el.locator('[data-tg-art=ferry]').count(),1);
  assert(await page.evaluate(()=>A5Together.DATES.every(d=>new DOMParser().parseFromString(A5Together.art(d.id).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'),'image/svg+xml').querySelector('[data-tg-art="'+d.id+'"]'))),'each date has its own valid picture');
  await el.locator('[data-tg-back]').click();assert.equal(await el.locator('[data-tg-date]:not([disabled])').count(),0);
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 together: rules, dates, anniversaries, marriage, rollback and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
