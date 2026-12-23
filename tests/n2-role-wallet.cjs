'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[390,844],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9184',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
   const e=GameEngine,s=e.state;
   const make=(name,gender,wealthTier)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),{
     name,gender,wealthTier,status:'single',age:28,patience:1,job:'教师',willingness:85,
     needsParentConfirm:false,isUnmarriedPregnant:false
   });
   const a=make('本人甲','M',1),b=make('稍富乙','F',3),c=make('旧档丙','F',4);
   b.patience=c.patience=75;s.members=[a,b,c];s.marriages=[];s.friends=[];s.dating=[];s.money=2000;
   s.n2={profiles:{['p:'+c.id]:{balance:26250}}};
   e.saveGame();N2.select(GameUI,a.id);return [a.id,b.id,c.id];
  });
  const loc=s=>p.locator(s), [a]=ids;
  const read=()=>p.evaluate(ids=>[GameEngine.state.money,...ids.map(id=>N2.balance(id,'personal'))],ids);
  assert.deepEqual(await read(),[2000,10000,35000,26250]);
  await p.evaluate(()=>{GameEngine.settleWeekly();GameEngine.saveGame();GameUI.renderAll();});
  assert.match(await loc('#n2ActorButton').innerText(),/本人甲 · 本人/);
  const officeAfterWeek=(await read())[0];
  await loc('#pane-matchboard .n2-person-card').first().click();
  assert.equal(await loc('#modalSheet input, #modalSheet select').count(),0);
  await loc('#n2CloseProfileTop').click();
  await loc('#n2PersonalSettings').click();
  assert.equal(await loc('#n2WalletSource').inputValue(),'personal');
  await loc('#n2WalletSource').selectOption('shared');await loc('#n2SaveSettings').click();
  assert.equal(await p.evaluate(()=>N2.walletMode()),'shared');
  assert.equal(await p.evaluate(id=>{const same=N2.pay(40,id);N2.save();return same;},a),true);
  assert.deepEqual(await read(),[officeAfterWeek-40,10000,35000,26250]);
  await p.reload({waitUntil:'domcontentloaded'});
  assert.match(await loc('#n2ActorButton').innerText(),/本人甲 · 本人/);
  assert.equal(await p.evaluate(()=>N2.walletMode()),'shared');
  await p.evaluate(id=>{
   const e=GameEngine;e.state.members=e.state.members.filter(p=>p.id!==id);e.saveGame();GameUI.renderAll();
  },a);
  assert.match(await loc('#n2ActorButton').innerText(),/本人甲 · 暂不可用/);
  assert.equal(await loc('#n2UnavailableChoose:visible').count(),1);
  assert.equal(await loc('#pauseOrdersBtn').isVisible(),false);
  await loc('#n2UnavailableChoose').click();
  await loc('#n2ActorSelect').selectOption('');await loc('#n2ActorConfirm').click();
  assert.match(await loc('#n2ActorButton').innerText(),/红娘/);
  await p.evaluate(id=>GameUI.openCharacterProfileModal(id),ids[1]);
  await loc('#n2RedStats summary').click();
  assert.equal(await loc('#n2RedStats [data-n2-red-boost]').count(),0);
  const prev=await p.evaluate(id=>[N2.profile(id).charm,GameEngine.state.money,N2.balance(id,'personal')],ids[1]);
  await loc('#n2RedGoShop').click();
  await loc('[data-n2-street=fashion]').click();await loc('[data-n2-street=confirm]').click();
  assert.deepEqual(await p.evaluate(id=>[N2.profile(id).charm,GameEngine.state.money,N2.balance(id,'personal')],ids[1]),[prev[0]+5,prev[1],prev[2]-85]);
  for(const item of ['social','life','patience']){
    await loc('[data-n2-street='+item+']').click();await loc('[data-n2-street=confirm]').click();
  }
  assert.deepEqual(await p.evaluate(()=>{
    const own=N2.profile(N2.actor().id);
    return [own.socialSkill,own.lifeSkill,N2Work.snapshot().skillGain,N2.actor().patience];
  }),[55,55,13,78]);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'wealth seed, migrated old savings, payment source, actor stability and red portrait purchases');
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
