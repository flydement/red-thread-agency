'use strict';
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try {
    const p=await browser.newPage({viewport:{width:320,height:760}});
    await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.GameEngine?.state && window.M3Desk);
    await p.evaluate(()=>{
      const s=GameEngine.state;
      const [a,b,c,d]=['A','B','C','D'].map(id=>({...s.members[0],id,name:'测试'+id}));
      s.members=[a,b,c,d,...Array.from({length:12},(_,i)=>({...a,id:"test-"+i,name:"测试"+i}))];
      s.friends=[[a,b],[b,c],[b,d]].map(([male,female],i)=>({id:'f'+i,male,female,hidden:i===2}));
      M3Desk.open('people');
    });
    const show=()=>p.locator('[data-list] [data-person-id="A"]').click();
    await show();
    const paths=p.locator('[data-r454-network]');
    await paths.locator('summary').click();
    assert.match(await paths.innerText(),/测试B.*测试C/);
    assert.doesNotMatch(await paths.innerHTML(),/测试D/);
    await paths.locator('button').click();
    assert.match(await p.locator('[data-person] h3').innerText(),/测试C/);
    const back=p.locator('[data-directory-back]');
    await back.click();
    assert.match(await p.locator('[data-person] h3').innerText(),/测试A/);
    await back.click();
    const search=p.locator('#m3Board input[type=search]');
    await search.fill('测试');
    await p.locator('[data-step="1"]').click();
    await p.locator('[data-step="-1"]').waitFor();
    const result=p.locator('[data-list] [data-person-id]').first();
    const id=await result.getAttribute('data-person-id');
    await result.click();
    await back.click();
    assert.equal(await search.inputValue(),'测试');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.personId),id);
    assert(await p.locator('#m3Board').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const rows=await p.evaluate(()=>{
      const e=GameEngine;
      e.enterSandbox('fresh');
      const day=e.state.day;
      e.state.r4AutonomySummary=[{day:day-1,summary:'old'},{day,summary:'today'}];
      return R4Autonomy.getLog(e).map(r=>r.summary);
    });
    assert.deepEqual(rows,['today']);
    console.log('PASS mobile back, page and query retention, focus, width and daily log');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
