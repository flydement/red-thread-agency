'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9049',{waitUntil:'domcontentloaded'});
   const s=await p.evaluate(()=>{
    const e=GameEngine;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    CountyChronicle.sandboxStory(e,'family');CountyChronicle.sandboxStory(e,'family');CountyChronicle.sandboxStory(e,'family');
    const [a,b,c]=e.state.marriages;
    a.male.name='回访验收甲';b.male.name='回访验收乙';c.male.name='待协商家庭';
    for(const x of [a,b,c]){x.male.age=x.female.age=32;delete x.lastRevisit;}
    a.compatibility=30;
    c.female.relationshipConcern='strict';
    MarriageReconciliation.request(e,c,c.female,{kind:'private'});
    const member=e.state.members.find(p=>p.status==='single')||e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true});
    if(!e.state.members.includes(member))e.state.members.push(member);
    e.state.money=1400;member.patience=18;member.needsVerify=true;
    const data=e.getDailyTodoData({category:'all',query:''});
    GameUI.todoFilter='revisit';GameUI.todoSearch='';GameUI.todoCollapsed=false;
    GameUI.manageSubTab='todo';GameUI.setTab('manage');
    return {a:a.id,b:b.id,c:c.id,member:member.id,money:e.state.money,expense:e.state.stats.totalExpense||0,stats:e.state.stats.revisitCount||0,
      initial:e.dailyTodoBatchTargets(data).map(x=>x.targetId)};
   });
   assert.deepEqual(new Set(s.initial),new Set([s.a,s.b]));
   const area=p.locator('#manageTodoPage');
   const button=area.locator('[data-todo-process-batch]');
   const search=area.locator('[data-todo-search]');
   assert.match(await button.innerText(),/一键处理.*2/);
   await search.fill('回访验收甲');
   assert.match(await button.innerText(),/一键处理.*1/);
   await button.click();
   assert.equal(await button.isDisabled(),true);
   assert.equal(await p.locator('#modalOverlay').isVisible(),false,'does not open review or select advice');
   const first=await p.evaluate(({a,b,c,member})=>{
    const e=GameEngine,m=id=>e.state.marriages.find(r=>r.id===id);
    return {count:e.state.stats.revisitCount,mode:m(a).revisitHistory.at(-1).mode,
      b:m(b).lastRevisit??null,c:m(c).lastRevisit??null,needs:e.state.members.find(r=>r.id===member).needsVerify,money:e.state.money};
   },s);
   assert.deepEqual(first,{count:s.stats+1,mode:'电话回访',b:null,c:null,needs:true,money:s.money});
   await area.locator('[data-todo-clear-search]').click();
   assert.match(await button.innerText(),/一键处理.*1/);
   await button.click();
   await p.locator('#todoAllConfirm').click();
   await p.locator('#todoAllResultClose').click();
   await button.click();
   assert.equal(await p.locator('#todoAllConfirm').isDisabled(),true);
   await p.locator('#todoAllClose').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.stats.revisitCount),s.stats+2);
   assert.ok(await p.evaluate(()=>GameEngine.state.money)>=s.money,'weekly goals may pay a reward, but no costs');
   assert.equal(await p.evaluate(()=>GameEngine.state.stats.totalExpense||0),s.expense);
   assert.equal(await area.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal(await p.evaluate(()=>GameEngine.state.stats.revisitCount),s.stats+2);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'filter-aware, duplicate rows counted once, free calls only, no special case or manual edits');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
