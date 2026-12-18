'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),err=[];p.on('pageerror',e=>err.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9029',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0],child=m.children[0];
    const father={id:'background_test_father',name:'登记生父'};
    const standard={birthYear:e.state.year,birthMonth:e.state.month,age:1};
    const other={...standard,id:'kid_'+e.uid++,nickname:'有记录的孩子',householdParentIds:[m.female.id,father.id],
      householdParentLabels:[m.female.name,father.name]};
    const anon={...standard,id:'kid_'+e.uid++,nickname:'匿名记录',fatherUnknown:true,
      householdParentIds:[m.female.id],householdParentLabels:[m.female.name]};
    m.children.push(other,anon);e.state.money=1200;e.state.stats.totalExpense=0;e.saveGame();
    GameUI.setTab('marriages');
    return {mid:m.id,a:child.id,b:other.id,c:anon.id,male:m.male.id,female:m.female.id,actual:father.id};
   });
   const open=async id=>{
    await p.evaluate(key=>GameUI.openChildLife(key),id);
    return p.locator('#childParentageTest');
   };
   const compare=async (id,target,regex)=>{
    const btn=await open(id),sel=p.locator('#childParentagePerson');
    await sel.selectOption(target);await btn.click();
    assert.match(await p.locator('#childParentageResult').innerText(),regex);
   };
   await compare(ids.a,ids.male,/：亲生。已扣除/);
   await compare(ids.b,ids.male,/：非亲生。已扣除/);
   await compare(ids.c,ids.male,/无法判定.*未扣款/);
   await compare(ids.b,ids.actual,/余额不足/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),200);
   assert.equal(await p.evaluate(()=>GameEngine.state.stats.totalExpense),1000);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload({waitUntil:'domcontentloaded'});
   await compare(ids.b,ids.male,/非亲生.*未重复扣款/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),200);
   assert.deepEqual(await p.evaluate(({mid,b,female,actual})=>{
    const m=GameEngine.state.marriages.find(r=>r.id===mid),c=m.children.find(r=>r.id===b);
    return [c.householdParentIds,c.parentageKnownToIds??null,m.parentageDisclosure??null];
   },ids),[[ids.female,ids.actual],null,null]);
   assert.deepEqual(err,[]);await p.close();
   console.log('PASS',width,height,'positive, negative, uncertain/no funds, persisted result and no disclosure');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
