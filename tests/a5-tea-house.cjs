'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world);
  const fail=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const T=A5TeaHouse,before=JSON.stringify(e.state);T.view();T.summary();
   const pure=JSON.stringify(e.state)===before,money=e.state.money,save=e.saveGame,out=[];
   for(const broken of [()=>false,()=>{throw Error('disk');}]){e.saveGame=broken;let r;try{r=T.draw();}catch{r={ok:false};}out.push(r.ok,e.state.money===money,T.view().drawn);}
   e.saveGame=save;M3Desk.open('teahouse');return {pure,out};
  });
  assert.deepEqual(fail,{pure:true,out:[false,true,false,false,true,false]});
  const fits=()=>page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1);
  const money=()=>page.evaluate(()=>GameEngine.state.money);
  const start=await money();assert(await fits());
  await page.locator('[data-a5t-draw]').click();await page.locator('.a5t-verse').waitFor();
  const gift=await page.evaluate(()=>A5TeaHouse.view().fortune.money);assert.equal(await money(),start+gift);
  assert.equal(await page.evaluate(()=>A5TeaHouse.draw().ok),false);
  await page.locator('[data-a5t-part=riddle]').click();
  await page.locator('[data-a5t-hint]').first().click();
  assert.equal(await page.locator('[data-a5t-hint]').count(),0);assert.equal(await page.locator('[data-a5t-pick]:disabled').count(),1);
  for(const q of await page.evaluate(()=>A5TeaHouse.view().set))await page.locator('[data-id="'+q.id+'"][data-a5t-pick="'+q.ans+'"]').click();
  assert.equal(await money(),start+gift+300);assert(await fits());
  assert.match(await page.locator('[data-a5t-album] summary').innerText(),/3 \/ 72/);
  const out=await page.evaluate(()=>{
   const e=GameEngine,T=A5TeaHouse,o={},q=T.view().set[0];
   o.repeat=T.answer(q.id,q.ans).ok;o.loaded=e.importSaveJSON(e.exportSaveJSON()).ok&&T.view().correct===3&&T.view().drawn;
   // 连签：第 3 天 150、第 7 天 500，断签归零
   const gains=[];for(let d=2;d<=7;d++){e.state.day++;const m=e.state.money,f=T.view().fortune.money;T.draw();gains.push(e.state.money-m-f);}
   o.gains=gains;e.state.day+=2;o.broken=T.view().streak;T.draw();o.restart=T.view().streak;
   // 一轮内签文和灯谜都不重复
   const base=e.state.day,f=new Set(),r=new Set();e.state.dayOfMonth=2;
   for(let d=1;d<=24;d++){e.state.day=d;f.add(T.view().fortune.id);}
   for(let d=1;d<=20;d++){e.state.day=1000*20+d;T.view().set.forEach(x=>r.add(x.id));}
   o.unique=[f.size,r.size];e.state.day=1000*20+3;e.state.dayOfMonth=15;e.state.month=8;o.fest=T.view().set[2].id;e.state.day=base;
   o.wrong=(()=>{e.state.day=base+1;const x=T.view().set[0],m=e.state.money;const a=T.answer(x.id,(x.ans+1)%4);return [a.ok,e.state.money===m,T.view().win];})();
   // 个人身份：奖金进个人钱包和流水，不动事务所的钱
   const a=e.state.members.find(p=>p.age>=18);N2.select(GameUI,a.id);
   const p=N2.profile(a.id),b0=p.personalBalance,m0=e.state.money,f1=T.view().fortune.money;T.draw();
   o.person=[p.personalBalance-b0===Math.round(f1/4),e.state.money===m0,T.view().correct];
   GameUI.setTab('manage');M3Desk.open('teahouse');o.tab=!!document.querySelector('#a5TeaHouse');
   o.data=T.RIDDLES.concat(Object.values(T.FESTIVE)).every(x=>x.opts.length===4&&new Set(x.opts).size===4&&x.opts[x.ans]);
   return o;
  });
  assert.deepEqual(out,{repeat:false,loaded:true,gains:[0,150,0,0,0,500],broken:0,restart:1,unique:[24,60],fest:'fest8',wrong:[true,true,0],person:[true,true,0],tab:true,data:true});
  assert(await fits());assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS a5 tea house');}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
