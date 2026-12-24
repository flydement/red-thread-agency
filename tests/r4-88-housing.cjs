'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.GameEngine?.state&&window.R4Housing&&window.N2);
 await page.evaluate(()=>{const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:32,job:'教师',wealthTier:2,status:'single'});
 s.members=[make('home-a'),make('home-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};N2.select(GameUI,'home-a');N2.profile('home-a').personalBalance=5000000;N2.save();M3Desk.open('housing')});
 assert(await page.locator('.r488-housing').isVisible());
 assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
 assert.match(await page.locator('.r488-current').innerText(),/暂无已配置住所/);
 const r=await page.evaluate(()=>{
 const e=GameEngine,s=e.state,id='home-a',p=N2.profile(id),cash=p.personalBalance;
 const plan={enabled:true,costs:{housing:10,food:5,transport:5},goal:0};
 const budget=R4LivingBudget.configure(id,plan).ok;
 const refused=!R4Housing.action(id,'rent','room').ok&&!p.r4Housing88&&p.personalBalance===cash;
 const budgetZero=R4LivingBudget.configure(id,{...plan,costs:{...plan.costs,housing:0}}).ok;
 const rent=R4Housing.action(id,'rent','room').ok,until=p.r4Housing88.until;
 const noBudgetDouble=!R4LivingBudget.configure(id,plan).ok;
 const rentCharge=p.personalBalance===cash-210&&p.r4Wallet81.rows[0].kind==='housing';
 const before=JSON.stringify(e.state),write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota');};
 const blocked=!R4Housing.action(id,'upgrade','bed').ok&&JSON.stringify(e.state)===before;e.writeLiveSave=write;
 const upgrade=R4Housing.action(id,'upgrade','bed').ok;
 const afterUpgrade=p.personalBalance;
 p.energy=10;s.day++;N2.dailyEnergyRecover(s.day);const base=p.energy;
 const health=p.health174={overall:0,conditions:{},parts:{head:0}};R4Housing.recoverDay(e);
 const recovered=p.energy===Math.min(100,base+9)&&p.health174===health;
 R4Housing.recoverDay(e);const once=p.energy===Math.min(100,base+9);
 p.energy=0;s.day++;N2.dailyEnergyRecover(s.day);R4Housing.recoverDay(e);const zero=p.energy===0&&p.health174.overall===0;
 N2.save();const noAutoRent=p.personalBalance===afterUpgrade-20;const renewed=R4Housing.action(id,'rent','room').ok&&p.r4Housing88.until===until+7;
 const saved=JSON.stringify(p.r4Housing88);
 N2.select(GameUI,'home-b');const independent=!N2.profile('home-b').r4Housing88;N2.select(GameUI,id);
 const same=JSON.stringify(p.r4Housing88)===saved;
 const purchased=R4Housing.action(id,'buy','room').ok&&p.r4Housing88.mode==='own'&&p.r4Housing88.upgrades.bed===1;
 const ownedCash=p.personalBalance,exchange=R4Housing.action(id,'buy','apartment').ok&&p.personalBalance===ownedCash-(980000-192000)&&p.r4Housing88.upgrades.bed===1;
 // 旧存档里买的房没有买入价记录：房子保留，按当时的价格抵扣。
 const oldHome=R4Housing.read({r4Housing88:{home:'room',mode:'own',start:1,upgrades:{bed:2}}}),legacy=oldHome.mode==='own'&&oldHome.paid===6500&&oldHome.upgrades.bed===2;
 // 任何一档都要好几年租金，不能很快回本。
 const board=document.createElement('div');document.body.append(board);R4Housing.render(board,GameUI);const priced=[...board.querySelectorAll('.r488-grid small')].map(x=>Number(x.textContent.match(/约合 ([\d.]+) 年/)?.[1])).filter(Boolean),fair=priced.length===3&&priced.every(y=>y>=29);board.remove();
 const iso=e.enterSandbox('copy').ok;const upgradeCopy=R4Housing.action(id,'upgrade','bed').ok;const exit=e.exitSandbox().ok;const sandbox=iso&&upgradeCopy&&exit&&N2.profile(id).r4Housing88.upgrades.bed===1;
 const now=GameEngine.state,prof=N2.profile(id);prof.energy=10;const target=now.day+1;now.period=2;
 GameEngine.advancePeriod('普通夜间测试');const actualNight=GameEngine.state.day===target&&prof.r4Housing88.lastRecovery===target&&prof.energy>60;
 return {legacy,fair,actualNight,budget,refused,budgetZero,rent,noBudgetDouble,rentCharge,blocked,upgrade,recovered,once,zero,noAutoRent,renewed,independent,same,purchased,exchange,sandbox};
 });
 for(const [key,value] of Object.entries(r))assert(value,key);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.R4Housing);
 await page.evaluate(()=>M3Desk.open('housing'));
 assert.match(await page.locator('.r488-current').innerText(),/永久拥有/);
 assert.deepEqual(errors,[]);await page.close();console.log('PASS R4.88',width,height,'rent, buy, furniture, recovery, budget guard, no debt, rollback, reload, sandbox');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
