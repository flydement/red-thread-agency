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
      s.members=[a,b,c,d];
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
    await p.evaluate(()=>{N2.selectedId=()=> 'A';M3Desk.open('people');});
    assert.equal(await p.locator('#m3Board [data-list]').count(),0);
    assert.equal(await paths.count(),0);
    console.log('PASS public two-hop path, hidden exclusion, navigation and personal mode');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
