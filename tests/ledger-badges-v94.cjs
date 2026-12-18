const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   await p.route('https://fonts.googleapis.com/**',route=>route.abort());
   const errors=[];p.on('pageerror',err=>errors.push(err.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9023',{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{GameEngine.enterSandbox('fresh');CountyChronicle.setAdults(GameEngine,true);GameUI.setTab('manage');});
   const nav=p.locator('#pane-manage .manage-nav-ledgers');
   const tab=id=>nav.locator(`[data-msub="${id}"] .relationship-tab-count`);
   for(const id of ['neighbors','monastic','private-companion'])assert.equal(await tab(id).innerText(),'0');
   await p.evaluate(()=>{
    const e=GameEngine;
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
     {name,age:32,status:'single',isUnmarriedPregnant:false,privateCompanionPreference:true});
    const a=mk('台账测试甲','M'),b=mk('台账测试乙','F'),c=mk('修行测试','M');
    e.state.members.push(a,b,c);
    for(let i=0;i<6;i++)if(!PrivateCompanion.social(e,a.id,b.id,'topic','reconcile').ok)throw Error('seed rapport');
    if(!PrivateCompanion.start(e,a.id,b.id,{confirmed:true}).ok)throw Error('start thread');
    if(!MonasticLife.enter(e,c.id,{confirmed:true}).ok)throw Error('enter monastic ledger');
    GameUI.renderManage();
   });
   for(const [id,heading] of [['private-companion','#privateCompanionDesk'],['monastic','#monasticDesk']]){
    assert.equal(await tab(id).innerText(),'1');await nav.locator(`[data-msub="${id}"]`).click();
    assert.equal(await p.locator(heading+' h2 .relationship-tab-count').innerText(),'1');
   }
   const boxes=await Promise.all(['neighbors','private-companion','monastic','anonymous'].map(id=>nav.locator(`[data-msub="${id}"]`).boundingBox()));
   assert.ok(boxes.every(x=>Math.abs(x.y-boxes[0].y)<1&&Math.abs(x.width-boxes[0].width)<1),'ledger navigation stays aligned');
   await p.reload({waitUntil:'domcontentloaded'});
   await p.locator('[data-tab=manage]').click();
   assert.equal(await tab('private-companion').innerText(),'1');
   assert.equal(await tab('monastic').innerText(),'1');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'common badge and zero counts, updates, title alignment and reload');
   await p.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
