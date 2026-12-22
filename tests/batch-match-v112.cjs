'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',d=>d.accept());
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9048',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const create=(name,gender,orientation='hetero',extras={})=>Object.assign(
      e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),
      {name,gender,orientation,age:30,status:'single',needsParentConfirm:false,willingness:80,isUnmarriedPregnant:false,
        favorsCrossBorderMarriage:false,exes:[],job:'教师',mainTrait:'gentle',...extras});
    const a=create('第一组甲','M'),b=create('第一组乙','F'),
      c=create('第二组甲','M','same_sex'),d=create('第二组乙','M','bisexual'),
      x=create('没有达标','F'),y=create('本人待确认','F','hetero',{needsParentConfirm:true});
    e.state.members=[a,b,c,d,x,y];e.state.selectedMaleId=a.id;e.state.selectedFemaleId=b.id;
    const original=e.evaluateOneSide.bind(e),same=(u,v,p,q)=>(u===p&&v===q)||(u===q&&v===p);
    e.evaluateOneSide=(u,v,bond)=>{
      const out=original(u,v,bond);
      out.total=same(u.id,v.id,a.id,b.id)?90:same(u.id,v.id,c.id,d.id)?85:18;
      return out;
    };
    GameUI.setTab('matchboard');
    return {a:a.id,b:b.id,c:c.id,d:d.id,x:x.id,y:y.id,money:e.state.money};
   });
   const snapshot=()=>p.evaluate(()=>JSON.stringify({members:GameEngine.state.members.map(p=>p.id),
     bonds:GameEngine.state.pairBonds,money:GameEngine.state.money}));
   const before=await snapshot();
   await p.locator('#btnOpenBatchMatch').click();
   const rows=p.locator('#batchMatchPairs .batch-match-pair');
   await rows.nth(1).waitFor();
   assert.equal(await rows.count(),2);
   assert.equal(await snapshot(),before,'preview must not write relationship, score, or money');
   assert.match(await rows.first().innerText(),/第一组甲.*第一组乙/);
   assert.match(await rows.nth(1).innerText(),/第二组甲.*第二组乙/);
   await p.evaluate(id=>{GameEngine.state.members.find(p=>p.id===id).willingness=0;},seed.c);
   await p.locator('#batchMatchConfirm').click();
   assert.match(await p.locator('#batchMatchStatus').innerText(),/成功 1 对，未办理 1 对。名册剩余 4 人/);
   assert.equal(await p.locator('#batchMatchConfirm').isDisabled(),true);
   assert.equal(await p.locator('#modalOverlay').isVisible(),true);
   const result=await p.evaluate(({a,b,c,d,x,y})=>{
    const e=GameEngine.state;
    return {dating:e.dating.some(p=>p.male.id===a&&p.female.id===b),remains:e.members.map(m=>m.id).sort(),
      want:[c,d,x,y].sort(),marriage:e.marriages.length};
   },seed);
   assert.equal(result.dating,true);assert.deepEqual(result.remains,result.want);assert.equal(result.marriage,0);
   await p.evaluate(id=>{GameEngine.state.members.find(p=>p.id===id).willingness=66;},seed.c);
   await p.locator('#batchMatchMode').selectOption('marriage');
   await rows.first().waitFor();
   assert.equal(await rows.count(),1);
   await rows.locator('input').uncheck();
   assert.equal(await p.locator('#batchMatchConfirm').isDisabled(),true);
   await p.locator('#batchMatchAll').click();
   await p.locator('#r4ConfirmDialog [data-r4-ok]').click();
   assert.match(await p.locator('#batchMatchStatus').innerText(),/成功 1 对，未办理 0 对。名册剩余 2 人/);
   assert.equal(await p.getByRole('heading',{name:'批量自动匹配'}).isVisible(),true,'wedding modal must not interrupt result');
   assert.deepEqual(await p.evaluate(({c,d,x,y})=>{
    const e=GameEngine.state,m=e.marriages[0];
    return {married:e.marriages.length===1&&m.male.id===c&&m.female.id===d,forced:m.forced,
      remains:e.members.map(p=>p.id).sort(),want:[x,y].sort()};
   },seed),{married:true,forced:false,remains:[seed.x,seed.y].sort(),want:[seed.x,seed.y].sort()});
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await p.evaluate(()=>[GameEngine.state.dating.length,GameEngine.state.marriages.length,GameEngine.state.members.length]),[1,1,2]);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'read-only preview, disjoint voluntary pairs, stale preserve, dating and marriage persist');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
