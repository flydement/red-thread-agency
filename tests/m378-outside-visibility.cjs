const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   page.setDefaultTimeout(7000);
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8878/M3/',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];
    Object.assign(m.male,{name:'台账发起方',age:32});Object.assign(m.female,{name:'台账现任配偶',age:31});
    const fresh=(id,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id,name,age:27});
    const own=fresh('m378-third','本案第三方'), other=fresh('m378-other','别案第三方'), stranger=fresh('m378-bystander','无关旁观者');
    const hidden=(id,person)=>({id,lead:'male',state:'hidden',person,affection:60,exposureRisk:50,interactionCount:0});
    m.outsideRelations=[hidden('m378-own',own),hidden('m378-peer',other)];
    e.state.members.push(stranger);
    e.state.relationshipDeskArchive=[
     {id:'closed-own',ownerId:m.male.id,thirdId:own.id,owner:'旧关系发起方',third:'本人的历史',reason:'结案',date:'测试'},
     {id:'closed-peer',ownerId:m.male.id,thirdId:other.id,owner:'关联人的记录',third:'别人的历史',reason:'结案',date:'测试'},
     {id:'closed-legacy',owner:own.name,third:'只有名字的旧记录',reason:'结案',date:'测试'}
    ];
    window.switchOutsideTestRole=id=>{
     N2.select(GameUI,id);
     GameUI.manageSubTab='outside';GameUI.setTab('manage');
    };
    window.switchOutsideTestRole(stranger.id);
    return {owner:m.male.id,spouse:m.female.id,own:own.id,other:other.id};
   });
   const desk=page.locator('#relationshipDesk'), list=desk.locator('#officeResults'), count=desk.locator('#officeCount');
   assert.match(await count.innerText(),/0 段／共 0 段/);
   assert.equal(await page.locator('#pane-manage [data-msub=outside]').innerText(),'第三者 (0)');
   assert.deepEqual(await desk.locator('.m342-ledger-metrics strong').allInnerTexts(),['0','0']);
   assert.equal(await desk.locator('#officeAutoMatch').isDisabled(),true);
   await page.evaluate(()=>GameUI.openRelationshipCase('m378-own'));
   assert.equal(await page.locator('.m342-office-case-panel').count(),0);
   await page.evaluate(id=>window.switchOutsideTestRole(id),ids.spouse);
   assert.match(await count.innerText(),/0 段／共 0 段/);
   assert.equal(await page.locator('#pane-manage [data-msub=outside]').innerText(),'第三者 (0)');
   await page.evaluate(id=>window.switchOutsideTestRole(id),ids.own);
   assert.match(await count.innerText(),/1 段／共 1 段在册关系 · 1 位第三者/);
   assert.equal(await page.locator('#pane-manage [data-msub=outside]').innerText(),'第三者 (1)');
   assert.match(await list.innerText(),/本案第三方/);
   assert.doesNotMatch(await list.innerText(),/别案第三方/);
   assert.deepEqual(await desk.locator('.m342-ledger-metrics strong').allInnerTexts(),['1','1']);
   await list.locator('[data-office-case="m378-own"]').click();
   assert.doesNotMatch(await page.locator('.m342-office-case-panel').innerText(),/别案第三方/);
   assert.equal(await page.locator('#officePeer').count(),0);
   await page.locator('#officeClose').click();
   await desk.locator('#officeScope').selectOption('done');
   assert.match(await count.innerText(),/1 段／共 1 段已处理关系/);
   assert.match(await list.innerText(),/本人的历史/);
   assert.doesNotMatch(await list.innerText(),/别人的历史|只有名字的旧记录/);
   await page.evaluate(id=>window.switchOutsideTestRole(id),ids.owner);
   assert.match(await count.innerText(),/2 段／共 2 段/);
   assert.deepEqual(await desk.locator('.m342-ledger-metrics strong').allInnerTexts(),['2','2']);
   await page.evaluate(()=>window.switchOutsideTestRole(''));
   assert.match(await count.innerText(),/2 段／共 2 段/);
   await desk.locator('#officeScope').selectOption('done');
   assert.match(await count.innerText(),/3 段／共 3 段已处理关系/);
   assert.match(await list.innerText(),/只有名字的旧记录/);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'case, archive, detail and category counts follow acting role');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
