'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const [width,height,size] of [[320,760,2],[390,844,3],[844,390,4],[1280,900,5]]){
   const page=await browser.newPage({viewport:{width,height}});
   page.setDefaultTimeout(8000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8888/M3/',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const ids=Array.from({length:6},(_,i)=>{
     const p=Object.assign(e.generateRandomCharacter('park',{gender:'M',forceRandom:true,youngAdult:true}),{
      name:'活动测试'+i,age:30,gender:'M',status:'single',needsParentConfirm:false,anonymousPreference:true
     });
     e.state.members.push(p);return p.id;
    });
    e.state.anonymousCounts={[ids[0]]:7,[ids[5]]:15};
    e.state.money=20000;
    N2.select(GameUI,ids[0]);GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
    return ids;
   });
   const selected=ids.slice(0,size),inc=size-1;
   const check=async(risky=false)=>{
    const rows=await page.evaluate(ids=>ids.map((id,i)=>{
     const e=GameEngine,peer=i===0?ids[1]:ids[0],x=M3Experience.summary(e,id,peer);
     return [AnonymousLedger.countForPerson(e,id),Number(x.total),Number(x.protectedCount),Number(x.unprotected),Number(x.together),Number(x.unshared),Number(M3Experience.count(e,id))];
    }),ids);
    assert.deepEqual(rows,ids.map((_,i)=>i<size?[(i===0?7:0)+inc*(risky?2:1),inc*(risky?2:1),inc,risky?inc:0,risky?2:1,(inc-1)*(risky?2:1),inc*(risky?2:1)]:
     [i===5?15:0,0,0,0,0,0,0]));
   };
   const picks=page.locator('[data-anonymous-person]');
   for(let i=1;i<size;i++)await picks.nth(i).selectOption(selected[i]);
   assert.equal(await page.locator('#anonymousPersonalCount').innerText(),'本人已登记 7 次');
   const denials=await page.evaluate(ids=>{
    const e=GameEngine,api=AnonymousLedger;
    return [api.begin(e,ids,'safe').ok,api.begin(e,[ids[0],ids[0]],'safe',{confirmedWilling:true}).ok];
   },selected);
   assert.deepEqual(denials,[false,false]);
   await page.locator('#anonymousWilling').check();
   await page.locator('[data-anonymous-mode=safe]').click();
   assert.equal(await page.locator('#anonymousPersonalCount').innerText(),'本人已登记 '+(7+inc)+' 次');
   // M3.102 renders the count as a separate badge element; normalise "匿名者\n8" to "匿名者 (8)".
   assert.equal((await page.locator('#pane-manage [data-msub=anonymous]').innerText()).trim().replace(/\s*\n\s*(\d+)$/,' ($1)'),'匿名者 ('+(7+inc)+')');
   assert.ok((await page.locator('#anonymousFeedback').innerText()).includes('每位参与者计 +'+inc+' 次'));
   await check();
   const r=await page.evaluate(ids=>AnonymousLedger.begin(GameEngine,ids,'risk',{confirmedWilling:true}),selected);
   assert.equal(r.ok,true,r.msg);assert.equal(r.occurrences,inc);
   await check(true);
   await page.reload({waitUntil:'domcontentloaded'});
   await check(true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,size,'participants:',inc,'per participant, partner split, both modes and reload');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
