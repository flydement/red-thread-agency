'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9036',{waitUntil:'domcontentloaded'});
   const mid=await p.evaluate(()=>{
    const e=GameEngine;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0]; m.male.age=m.female.age=30;
    m.male.relationshipConcern='auto';m.satisfaction=90;
    e.state.anonymousCounts={[m.female.id]:4};
    return m.id;
   });
   async function view(role,want){
    await p.evaluate(({mid,role})=>{
      const m=GameEngine.state.marriages.find(x=>x.id===mid);
      GameUI.openCharacterProfileModal(m[role],{isMarried:true,marriageId:mid,role});
    },{mid,role});
    await p.locator('#profilePersonalDetails summary').click();
    const g=p.locator('[data-profile-activity-group=disclosure]');
    assert.match(await g.innerText(),/主动坦白次数[\s\S]*原谅次数[\s\S]*本人原谅伴侣/);
    assert.deepEqual(await g.locator('dd').allTextContents(),want.map(n=>n+' 次'));
    assert.equal(await g.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    await p.locator('#btnCloseProfile').click();
   }
   await view('female',[0,0]);
   await view('male',[0,0]);
   const checks=await p.evaluate(mid=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===mid),id=m.female.id;
    const disclose=rng=>RelationshipDisclosure.disclose(e,id,'anonymous','count','plain',rng).ok;
    const first=disclose(()=>0.25),repeat=disclose(()=>0.25);
    e.state.anonymousCounts[id]+=2;
    const notForgiven=disclose(()=>1);
    e.state.relationshipDisclosures.push({...e.state.relationshipDisclosures[0]});
    e.saveGame();
    return [first,repeat,notForgiven,e.state.relationshipDisclosures[0].forgiven,e.state.relationshipDisclosures[1].forgiven];
   },mid);
   assert.deepEqual(checks,[true,false,true,true,false]);
   await view('female',[2,0]);
   await view('male',[0,1]);
   await p.reload({waitUntil:'domcontentloaded'});
   await view('female',[2,0]);
   await view('male',[0,1]);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,height,'zero / successful / unaccepted / duplicates / reload');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
