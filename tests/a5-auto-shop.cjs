'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const width of [320,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.R4Enterprise);
  const out=await page.evaluate(()=>{
   const e=GameEngine,R=R4Enterprise,o={};e.enterSandbox('fresh');const s=e.state;
   const mk=(id,job)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:30,job:'教师',status:'single'});
   s.members=[mk('boss'),mk('other')];N2.select(GameUI,'boss');const p=N2.profile('boss');p.personalBalance=50000;s.weather='sunny';
   const act=(k,m,n)=>R.action(R.context(),k,m,n,s.day),shop=()=>R.read(p).stall;
   act('stall','buy');o.needStaff=!act('stall','auto').ok;act('stall','hire');
   // 没开启时，过一天什么都不发生
   R.autoDay(e);o.off=[shop().lastDay,shop().stock];
   o.on=act('stall','auto').ok&&shop().auto.on;
   // 换成别的人物也照常经营；钱包变化 = 营业净入账 − 补货
   N2.select(GameUI,'other');const day=s.day,cash=p.personalBalance,money=s.money,r=R.autoDay(e),b=shop();
   const bought=b.stock+b.rows[0].sales;
   o.ran=[r.open,b.lastDay===day,b.rows.length,b.rows[0].sales>0];
   o.balance=p.personalBalance-cash===b.rows[0].net-bought*R.catalog.stall.unit&&r.net===p.personalBalance-cash&&s.money===money;
   o.once=R.autoDay(e)===null||shop().rows.length===1;
   // 高峰手动更赚
   N2.select(GameUI,'boss');const full={...shop(),stock:45};
   o.peak=R.forecast('stall',full,e,p,0).net>R.forecast('stall',full,e,p,1).net&&b.rows[0].revenue<=R.forecast('stall',full,e,p,1).revenue;
   // 手动营业过的那天不再自动营业
   s.day++;act('stall','supply',10);act('stall','open');const rows=shop().rows.length;R.autoDay(e);o.manual=shop().rows.length===rows;
   // 保留金额：不动用保留的钱补货，也不会欠款
   s.day++;p.r4Enterprise87.stall.stock=0;p.personalBalance=510;R.autoDay(e);o.keep=[p.personalBalance,shop().lastDay===s.day,/保留/.test(shop().auto.note)];
   s.day++;p.personalBalance=10;R.autoDay(e);o.poor=[p.personalBalance,/工资/.test(shop().auto.note)];
   // 真实过夜会触发，存档能读回
   p.personalBalance=20000;s.period=2;const eve=s.day;e.advancePeriod();o.night=[e.state.day===eve+1,shop().lastDay===eve];
   const copy=JSON.parse(e.exportSaveJSON());o.saved=copy.n2.profiles['p:boss'].r4Enterprise87.stall.auto.on;
   const old=R.read({r4Enterprise87:{tea:{bought:1,level:1,staff:1,stock:5}}}).tea;o.legacy=[old.auto.on,old.stock];
   M3Desk.open('enterprise');return o;
  });
  assert.deepEqual(out,{needStaff:true,off:[null,0],on:true,ran:[1,true,1,true],balance:true,once:true,peak:true,manual:true,
   keep:[510,false,true],poor:[10,true],night:[true,true],saved:true,legacy:[false,5]});
  await page.locator('[data-a5e-keep]').selectOption('2000');
  assert.equal(await page.evaluate(()=>R4Enterprise.read(N2.profile('boss')).stall.auto.keep),2000);
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  if(process.env.SHOT){await page.locator('.a5e-auto').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.SHOT+width+'.png'});}
  await page.locator('[data-r487-action="auto"]').click();
  assert.equal(await page.evaluate(()=>R4Enterprise.read(N2.profile('boss')).stall.auto.on),false);
  assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS a5 automatic shops');}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
