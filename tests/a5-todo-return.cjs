'use strict';
// A5.49 人物搜索与待办：联络簿结果直接聊天、邀约；待办跳走后能回到原页、原位置、原筛选。
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[390,844],[320,760],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameEngine?.state&&window.N2&&window.A5TodoReturn);
  await page.evaluate(()=>{const e=GameEngine;window.LiveTelevision=null;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   for(let i=0;i<3;i++)CountyChronicle.sandboxStory(e,'family');
   const s=e.state,make=(id,name,gender,job,district)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name,job,district,age:30,status:'single',patience:90,needsVerify:false});
   s.members=[make('me','本人甲','F','快递员','东街'),make('pal','熟人乙','M','木匠','西街'),make('new','生人丙','M','木匠','东街')];
   for(let i=0;i<9;i++)s.members.push({...make('low'+i,'待抚'+i,'F','裁缝','南街'),patience:10});
   s.marriages[2].satisfaction=20;s.marriages[2].lastRevisit=s.year+'-'+s.month;s.marriages[2].male.name='低分家';
   GameUI.todoFilter='all';GameUI.todoSearch='';GameUI.todoCollapsed=false;GameUI.todoExpanded=true;GameUI.manageSubTab='todo';GameUI.setTab('manage');});
  const pill=page.locator('#a5TodoReturn'),back=pill.locator('[data-back]');
  const where=()=>page.evaluate(()=>({tab:GameUI.activeTab,sub:GameUI.manageSubTab,inner:document.getElementById('deskBody').scrollTop}));
  const spot=()=>row.evaluate(x=>({top:Math.round(x.getBoundingClientRect().top),bottom:x.getBoundingClientRect().bottom,end:innerHeight+scrollY>=document.documentElement.scrollHeight-2}));
  // 家庭待办：点标题以前没有反应，现在去家庭卡，并能回到原处
  const id=await page.evaluate(()=>GameEngine.getDailyTodoData({}).items.find(x=>x.targetKind==='marriage'&&x.category!=='unrevealed_secret').targetId);
  const row=page.locator('#manageTodoPage .focus-todo-main[data-todo-id="'+id+'"]:not([data-todo-cat=unrevealed_secret])').first();
  await row.evaluate(x=>x.scrollIntoView({block:'center'}));await page.waitForTimeout(80);
  assert(await pill.isHidden());const start=await where(),from=await spot();await row.click();
  assert.equal((await where()).tab,'marriages');assert(await back.isVisible());
  await page.waitForTimeout(150);assert.equal(await page.locator('[data-marriage-row="'+id+'"]').count(),1);
  if(width<1000){const r=await page.evaluate(()=>[document.getElementById('a5TodoReturn').getBoundingClientRect().bottom,document.querySelector('.desk-tabs').getBoundingClientRect().top]);assert(r[0]<=r[1]);}
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'a.png'});
  await back.click();await page.waitForTimeout(150);
  const now=await where(),to=await spot();assert.deepEqual([now.tab,now.sub],[start.tab,start.sub]);assert(Math.abs(to.top-from.top)<=3||to.end,'same place at '+width+JSON.stringify([from,to]));assert(to.top>=50&&to.bottom<=height-(width<1000?60:0),'row visible');assert(await pill.isHidden());assert.equal(await page.locator('.a5-back-row').count(),1);
  assert.deepEqual(await page.evaluate(()=>[GameUI.todoFilter,GameUI.todoExpanded]),['all',true],'点待办不会改掉分类');
  // 会员待办不离开本页，不出现返回；自己切回待办页时返回按钮消失
  await page.locator('#manageTodoPage .focus-todo-main[data-todo-id=low1]').first().click();await page.waitForTimeout(60);
  assert.equal((await where()).tab,'manage');assert(await pill.isHidden());await page.evaluate(()=>GameUI.closeModal());
  await row.click();assert(await back.isVisible());await page.locator('.desk-tabs [data-tab=manage]').click();await page.waitForTimeout(60);assert(await pill.isHidden());
  // 案头待办：返回后重新打开清单；档案筛选原样恢复
  await page.evaluate(()=>{GameUI.dossierFilter='F';GameUI.dossierSearch='裁缝';GameUI.setTab('dossiers');M3Desk.open('tasks');document.querySelectorAll('[data-todo-bucket]').forEach(d=>d.open=true);});
  await page.locator('[data-todo-bucket] button').filter({hasText:'低分家'}).first().click();await page.waitForTimeout(100);
  assert.equal((await where()).tab,'marriages');await back.click();
  assert(await page.locator('[data-todo-bucket]').first().isVisible());assert.equal((await where()).tab,'dossiers');
  assert.deepEqual(await page.evaluate(()=>[GameUI.dossierFilter,GameUI.dossierSearch]),['F','裁缝']);await page.evaluate(()=>GameUI.closeModal());
  // 个人：待办去聊天 → 返回；换人后不再返回旧人物的待办
  await page.evaluate(()=>{N2.select(GameUI,'me');N2.recognize(GameEngine.state.members[1]);GameUI.manageSubTab='todo';GameUI.setTab('manage');});
  await page.locator('#m3128PersonalTodo [data-n2-tab=dossiers]').click();await back.click();assert.deepEqual(await page.evaluate(()=>[GameUI.activeTab,GameUI.manageSubTab]),['manage','todo']);
  // 切页和返回按钮在同一次点击里出现，中间没有看不到按钮的空档
  assert.deepEqual(await page.evaluate(()=>{document.querySelector('#m3128PersonalTodo [data-n2-tab=dossiers]').click();return [GameUI.activeTab,document.getElementById('a5TodoReturn').hidden];}),['dossiers',false]);await back.click();
  await page.locator('#m3128PersonalTodo [data-n2-tab=dossiers]').click();assert(await back.isVisible());
  // 联络簿：多个词一起搜，结果直接操作
  const find=page.locator('#n2FindPerson'),ids=()=>page.locator('#n2ContactResults [data-person-id]').evaluateAll(x=>x.map(y=>y.dataset.personId));
  await find.fill('木匠 西街');assert.deepEqual(await ids(),['pal']);
  if(process.env.SHOT)await find.fill('木匠'),await page.locator('.n2-contact-search').evaluate(x=>x.scrollIntoView({block:'center'})),await page.screenshot({path:process.env.SHOT+width+'b.png'}),await find.fill('木匠 西街');
  const card=page.locator('#n2ContactResults [data-person-id=pal]');
  assert(await card.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  if(width<1000){let last=-1;
   // 页面高度会在滚动后才定下来：滚到真正的底部、连续两次不变再量。
   for(let i=0;i<20;i++){const at=await page.evaluate(()=>{const end=document.documentElement.scrollHeight-innerHeight,was=scrollY;scrollTo(0,end);return Math.abs(was-end)<2?end:-1;});if(at>=0&&at===last)break;last=at;await page.waitForTimeout(80);}
   assert(last>=0,'reached the bottom');
   assert(await page.evaluate(()=>document.querySelector('#n2ContactResults').getBoundingClientRect().bottom<=document.getElementById('a5TodoReturn').getBoundingClientRect().top),'返回按钮不挡最后一条');}
  await card.locator('[data-a5-invite]').click();assert.equal(await page.locator('#n2LifePeer').inputValue(),'pal');await page.evaluate(()=>GameUI.closeModal());
  await card.getByRole('button',{name:'和熟人乙聊天'}).click();assert(await page.locator('#modalSheet').isVisible());await page.evaluate(()=>GameUI.closeModal());
  assert.equal(await find.inputValue(),'木匠 西街');
  await find.fill('未认识 东街');assert.deepEqual(await ids(),['new']);assert.equal(await page.locator('#n2ContactResults [data-a5-invite]').count(),0);
  await page.evaluate(()=>N2.select(GameUI,'pal'));if(await back.isVisible())await back.click();
  assert(await pill.isHidden());assert.equal(await page.evaluate(()=>N2.selectedId()),'pal');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS a5 people search actions and todo return');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
