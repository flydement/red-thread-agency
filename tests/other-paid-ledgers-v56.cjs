const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8798';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:860},hasTouch:width<900});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const seed=await page.evaluate(()=>{
    const e=GameEngine;
    e.enterSandbox('fresh');CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.satisfaction=60;m.compatibility=55;
    function member(gender,age){return Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender}),{age});}
    e.state.friends.unshift({id:'friend_paid',male:member('M',17),female:member('F',17),familiarity:40,compatibility:50});
    e.state.dating.unshift({id:'date_paid',male:member('M',31),female:member('F',29),affection:60,compatibility:50,dates:0});
    e.state.money=400;e.saveGame();GameUI.setTab('manage');
    return {id:m.id,expense:e.state.stats.totalExpense||0};
   });
   for(const [tab,kind,id,cost,free] of [
    ['friends','friends','friend_paid',30,'[data-friend-chat="friend_paid"]'],
    ['dating','dating','date_paid',100,'[data-dating-chat="date_paid"]'],
    ['married','marriages',seed.id,160,'[data-mar-profile]'],
   ]){
    await page.locator('[data-msub="'+tab+'"]').click();
    assert.ok(await page.locator(free).count()>0);
    if(kind==='marriages')await page.locator(`[data-marriage-action-fold="ledger:${id}"] summary`).click();
    const selector='[data-ledger-kind="'+kind+'"][data-ledger-care="'+id+'"]';
    assert.match(await page.locator(selector).innerText(),new RegExp(String(cost)));
    assert.equal(await page.locator(selector).isEnabled(),true);
    await page.locator(selector).click();
    assert.equal(await page.locator('#pane-manage').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   }
   assert.equal(await page.locator('[data-ledger-kind="marriages"]').isEnabled(),false);
   await page.reload({waitUntil:'domcontentloaded'});
   const actual=await page.evaluate(({id})=>{
    const e=GameEngine,f=e.state.friends.find(p=>p.id==='friend_paid'),d=e.state.dating.find(p=>p.id==='date_paid'),m=e.state.marriages.find(p=>p.id===id);
    const blocked=e.purchaseLedgerCare('marriages',id);
    const present={ money:e.state.money,expense:e.state.stats.totalExpense, friend:[f.familiarity,f.compatibility], dating:[d.affection,d.compatibility,d.dates], married:[m.satisfaction,m.compatibility], blocked:blocked.ok };
    f.familiarity=f.compatibility=100;
    const before=e.state.money;
    if(e.purchaseLedgerCare('friends',f.id).ok||e.state.money!==before)throw Error('charged at cap');
    d.male.age=17;
    if(e.purchaseLedgerCare('dating',d.id).ok||e.state.money!==before)throw Error('underage dating action');
    return present;
   },seed);
   assert.deepEqual(actual,{money:110,expense:seed.expense+290,friend:[56,54],dating:[74,56,0],married:[70,59],blocked:false});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'three paid ledger actions, free controls, funds, caps, age, saved effects');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
