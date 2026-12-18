'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9053',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    CountyChronicle.sandboxStory(e,'family');CountyChronicle.sandboxStory(e,'family');
    const [m,pending]=e.state.marriages;
    for(const x of [m.male,m.female,pending.male,pending.female])x.age=32;
    m.compatibility=30;m.satisfaction=75;m.spousePatience={male:15,female:20};
    m.children=[{id:'qa_gift_one',nickname:'小安',ageMonths:1,gifted:false},{id:'qa_gift_two',nickname:'小宁',ageMonths:1,gifted:false}];
    m.unrevealedSecrets=[{memberId:m.male.id,name:m.male.name,traitId:'secret_savings',resolved:false,erupted:false}];
    pending.spousePatience={male:10,female:10};
    MarriageReconciliation.request(e,pending,pending.female,{kind:'neighbor'});
    const make=(name,extra)=>Object.assign(e.generateRandomCharacter('park',{gender:'F',youngAdult:true,forceRandom:true}),
      {name,age:29,status:'single',patience:80,needsVerify:false,knownMainTrait:true,knownWealthSub:true,
      unlockedHidden:true,starred:false,isUnmarriedPregnant:false,needsParentConfirm:false,...extra});
    const care=make('安抚与照护',{patience:10,isUnmarriedPregnant:true}),
      known=make('需要核验',{needsVerify:true,knownWealthSub:false,needsParentConfirm:true,unlockedHidden:false}),
      star=make('星标跟进',{starred:true});
    e.state.members=[care,known,star];
    e.state.money=800;
    e.state.commissions=[{id:'qa_order',title:'手动完成的急单',rewardMoney:300,daysLeft:2,rule:'career_reset'}];
    const q=DailyTodoAll.plan(e),expense=e.state.stats.totalExpense||0;
    GameUI.todoFilter='all';GameUI.todoCollapsed=false;GameUI.todoSearch='';GameUI.manageSubTab='todo';GameUI.setTab('manage');
    return {id:m.id, pid:pending.id, care:care.id,known:known.id,star:star.id,expense,money:e.state.money,
      cost:q.actions.reduce((n,v)=>n+v.cost,0),count:q.actions.length,kinds:[...new Set(q.actions.map(x=>x.kind))]};
   });
   for(const k of ['revisit','cheer','gift','listen','inspect','secret','followup','advice'])assert.ok(seed.kinds.includes(k),k);
   assert.equal(seed.cost,145);
   await p.locator('[data-todo-process-batch]').click();
   assert.match(await p.locator('#todoAllCost').innerText(),/¥145/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),seed.money,'preview never charges');
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#todoAllConfirm').click();
   assert.match(await p.getByRole('heading',{name:'待办处理结果'}).innerText(),/待办处理结果/);
   const result=await p.evaluate(({id,pid,known,care,star})=>{
    const e=GameEngine,s=e.state,m=s.marriages.find(x=>x.id===id),pending=s.marriages.find(x=>x.id===pid),find=id=>s.members.find(x=>x.id===id);
    return {expense:s.stats.totalExpense,care:find(care).patience,stars:find(star).knownSubTraits,
      verify:find(known).needsVerify,parent:find(known).needsParentConfirm,
      gift:m.children.every(c=>c.gifted),pat:m.spousePatience.male,pending:!pending.lastRevisit&&pending.spousePatience.male===10,
      orders:s.commissions.some(c=>c.id==='qa_order'),secrets:e.getPendingMarriageSecrets(m).length,revisit:Boolean(m.lastRevisit)};
   },seed);
   assert.deepEqual(result,{expense:seed.expense+seed.cost,care:28,stars:true,verify:false,parent:true,
     gift:true,pat:29,pending:true,orders:true,secrets:0,revisit:true});
   await p.locator('#todoAllResultClose').click();
   await p.locator('[data-todo-process-batch]').click();
   assert.doesNotMatch(await p.locator('#todoAllCost').innerText(),/¥145/);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'eight action kinds, confirmed budget, no duplicate or forced decisions');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
