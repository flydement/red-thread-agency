'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,740],[390,844],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<600}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7500);
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   const url=process.env.BASE_URL||'http://127.0.0.1:9154';
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.GameUI?.world&&window.N2);
   if(!await page.evaluate(()=>Boolean(window.N2Work)))await page.addScriptTag({url:new URL('js/n2Work.js',url).href});
   const f=await page.evaluate(()=>{
    const e=GameEngine;
    const make=(name,gender,job)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
      {name,gender,job,age:32,status:'single',wealthTier:2});
    const a=make('陈老师姓名长度用于手机校验ABCDEFGHIJ','F','中学数学老师');
    const b=make('徐街坊','M','社区网格员');b.wealthTier=1;
    const excluded=[make('退休人物','F','退休教师'),make('学生人物','M','在读大专生'),make('待业人物','F','无业游民')];
    e.state.members=[a,b,...excluded];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    e.state.selectedMaleId=b.id;e.state.selectedFemaleId=a.id;e.state.money=56200;
    e.saveGame();GameUI.renderAll();
    return {actor:a.id,other:b.id,excluded:excluded.map(p=>p.id),money:e.state.money,day:e.state.day};
   });
   const pick=async id=>{
    await page.locator('#n2ActorButton').click();await page.locator('#n2ActorSelect').selectOption(id);
    await page.locator('#n2ActorConfirm').click();
   };
   const street=action=>page.locator('[data-n2-street="'+action+'"]');
   const work=page.locator('#n2WorkDesk'),shift=work.locator('#n2WorkShift');
   await pick(f.actor);
   const first=await page.evaluate(()=>N2Work.snapshot());
   assert.equal(first.xp,0);
   assert.equal(first.done,false);
   await page.locator('#n2CommerceStreet').click();await street('careers').click();await street('work').click();
   assert.equal(await work.isVisible(),true);
   assert.match(await work.innerText(),/个人.*当前收款钱包/s);
   assert((await shift.boundingBox()).height>=44);
   assert(await page.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   await shift.click();
   assert.match(await work.locator('#n2WorkFeedback').innerText(),/个人钱包.*¥130/);
   assert.equal(await shift.isDisabled(),true);
   assert.equal(await page.evaluate(()=>N2Work.work().ok),false);
   assert.deepEqual(await page.evaluate(()=>({
    cash:N2Work.snapshot().balance,job:N2Work.snapshot().job,xp:N2Work.snapshot().xp,
    day:GameEngine.state.day,money:GameEngine.state.money
   })),{cash:first.balance+130,job:'中学数学老师',xp:12,day:f.day,money:f.money});

   await work.locator('#n2WorkBack').click();
   assert.equal(await street('work').evaluate(e=>e===document.activeElement),true);
   // M3.127 (a555521): careers are picked from a searchable button list and applied without a confirm dialog.
   await page.locator('#n2CareerQuery').fill('维修电工');
   await page.locator('[data-m3127-job="维修电工"]').click();await street('apply').click();
   await page.waitForFunction(()=>N2.actor().job==='维修电工');
   await street('work').click();
   assert.equal(await shift.isDisabled(),true,'job switching does not unlock another same-day shift');
   assert.match(await work.innerText(),/维修电工/);
   for(let i=0;i<3;i++){
    await page.evaluate(()=>{GameEngine.state.day++;N2Work.open(GameUI);});
    assert.equal(await shift.isEnabled(),true);await shift.click();
   }
   assert.match(await work.locator('#n2WorkFeedback').innerText(),/晋升熟练/);
   const reached=await page.evaluate(()=>N2Work.snapshot());
   // N2.9 (d2e0cc2) raised the 熟练 grade bonus to ¥35 and added +¥5 per 10 xp: 125 + 35 + 15.
   assert.equal(reached.expBonus,15);assert.equal(reached.grade.bonus,35);
   assert.equal(reached.wage,175+reached.careerBonus);assert.equal(reached.xp,36);
   assert.deepEqual(reached.skills.map(t=>t.xp).sort((a,b)=>a-b),[12,36]);
   await page.reload({waitUntil:'domcontentloaded'});
   if(!await page.evaluate(()=>Boolean(window.N2Work)))await page.addScriptTag({url:new URL('js/n2Work.js',url).href});
   assert.equal(await page.evaluate(()=>N2Work.snapshot().xp),36);
   assert.equal(await page.evaluate(()=>N2Work.work().ok),false,'last shift persists across reload');
   await pick(f.other);
   const other=await page.evaluate(()=>N2Work.snapshot());
   assert.equal(other.earned,0);assert.equal(other.done,false);
   await page.evaluate(()=>N2Work.open(GameUI));
   await shift.click();
   assert.deepEqual(await page.evaluate(f=>({mine:N2.profile(f.actor).balance,theirs:N2.profile(f.other).balance,agency:GameEngine.state.money}),f),
      {mine:reached.balance,theirs:other.balance+125,agency:f.money});
   const payroll=await page.evaluate(f=>{
     const getPersonal=id=>N2.balance(id,'personal');
     const start={a:getPersonal(f.actor),b:getPersonal(f.other),excluded:f.excluded.map(getPersonal),agency:GameEngine.state.money};
     N2.setWalletMode(f.other,'shared');
     if(N2.walletMode(f.other)!=='shared')throw Error('Could not select shared wallet');
     GameEngine.state.month++;
     const paid=N2Work.monthly(),byPerson={a:getPersonal(f.actor)-start.a,b:getPersonal(f.other)-start.b,agency:GameEngine.state.money-start.agency,
       excluded:f.excluded.map((id,i)=>getPersonal(id)-start.excluded[i])};
     const again=N2Work.monthly();
     const visibleShared=N2Work.snapshot().balance;
     GameEngine.state.month+=2;
     const jump=N2Work.monthly();
     const histories={a:N2.profile(f.actor).salary.history.map(r=>r.month),b:N2.profile(f.other).salary.history.map(r=>r.month)};
     return {paid:paid.paid,total:paid.total,again:again.paid,jump:jump.paid,byPerson,visibleShared,agency:start.agency,histories,
       bSalary:N2Work.snapshot().monthlyRate,atFirst:GameEngine.state.month-2,atLast:GameEngine.state.month};
   },f);
   // Monthly = ((track + xp bonus) * 11 + grade bonus * 6) * wealth factor, rounded to ¥10 (N2.9):
   // a: (125+15)*11+35*6 = 1750 at tier 2; b: (125+5)*11 = 1430 * 0.85 -> 1220 at tier 1.
   assert.deepEqual(payroll.byPerson,{a:1750,b:1220,agency:0,excluded:[0,0,0]});
   assert.equal(payroll.paid,2);
   assert.equal(payroll.total,2970);
   assert.equal(payroll.again,0);
   assert.equal(payroll.jump,2);
   assert.deepEqual(payroll.histories,{a:[payroll.atLast,payroll.atFirst],b:[payroll.atLast,payroll.atFirst]});
   assert.equal(payroll.visibleShared,payroll.agency,'shared selection does not divert monthly salary');
   assert.equal(payroll.bSalary.tier,1);
   await page.evaluate(()=>N2Work.open(GameUI));
   await work.locator('#n2WorkSalary summary').click();
   assert.match(await work.locator('#n2WorkSalary').innerText(),/家境第 1 档.*个人钱包/s);
   assert.match(await work.locator('#n2WorkSalary').innerText(),/月 · 社区网格员/);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS',width,height,'personal shifts, shared option, promotion, monthly wealth rates, forced personal payroll, no duplicates or backpay');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
