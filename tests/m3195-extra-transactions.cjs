'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[390,844],[1280,900]]){
 const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
 const info=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const actor={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),name:'测试角色',age:30,status:'single'};
   Object.assign(e.state,{members:[actor],day:88,period:0,friends:[],dating:[],marriages:[]});
   N2.select(GameUI,actor.id);const v=N2.profile(actor.id);v.walletSource='personal';v.personalBalance=40000;v.charm=20;N2.save();
   window.realSave195=N2.save;
   const fields=()=>[v.personalBalance,v.charm,M3Body.history(actor.id).length,actor.charm];
   const before=fields();N2.save=()=>false;
   const failed=M3Beauty.buy(actor.id,'photon','personal'),rolledBack=fields();
   N2.save=window.realSave195;
   const success=M3Beauty.buy(actor.id,'photon','personal'),after=fields();
   N2.save=()=>false;
   e.state.currentScene='shop';M3StreetStories.open(GameUI,()=>{});
   return {id:actor.id,before,failed,rolledBack,success,after};
 });
 assert(!info.failed.ok&&info.success.ok);assert.match(info.failed.msg,/存档失败/);
 assert.deepEqual(info.rolledBack,info.before);assert.deepEqual(info.after,[39550,24,info.before[2]+1,24]);
 const pane=p.locator('#m351StreetStory'),choice=p.locator('[data-m351-choice="0"]');
 await choice.click();
 assert.match(await pane.locator('[role=status]').innerText(),/存档未写入/);
 assert.equal(await p.evaluate(id=>M3StreetStories.status(id,'shop'),info.id),'两回合 · 免费');
 await p.evaluate(()=>{N2.save=window.realSave195;});
 await choice.click();assert.match(await pane.innerText(),/已完成 1\/2/);
 await p.evaluate(()=>{GameEngine.state.day=89;N2.save();N2.save=()=>false;M3StreetStories.open(GameUI,()=>{});});
 await choice.click();
 assert.match(await pane.locator('[role=status]').innerText(),/存档未写入/);
 assert.equal(await p.evaluate(id=>N2.balance(id,'personal'),info.id),39550);
 await p.evaluate(()=>{N2.save=window.realSave195;});
 await choice.click();assert.match(await pane.innerText(),/已完成 2\/2/);
 assert.equal(await p.evaluate(id=>N2.balance(id,'personal'),info.id),39630);
 assert.equal(await choice.count(),0);
 await p.reload({waitUntil:'domcontentloaded'});
 assert.deepEqual(await p.evaluate(id=>[N2.balance(id,'personal'),M3StreetStories.status(id,'shop')],info.id),[39630,'负责人点赞']);
 assert.deepEqual(errors,[]);
 await p.close();console.log('PASS beauty and story rollback, retry, persistence',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
