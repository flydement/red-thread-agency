'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const generate=require('./fixtures/r4-saves.cjs');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try {
    const errors=[];
    async function open(){
      const p=await browser.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**',r=>r.abort());
      await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>GameUI.world);
      return p;
    }
    const p=await open();
    const key='red_thread_agency_r4_save_v1';
    const original=await p.evaluate(key=>{
      const e=GameEngine;
      if(e.currentSaveKey()!=='red_thread_agency_m3_save_v1'||e.copyR4FormalSave().ok) throw Error('slot');
      M3Storage.write(key,JSON.stringify({...e.savePayload(),money:65432,padding:'X'.repeat(6100000)}));
      if(!M3Storage.packedSize(key)) throw Error('compression');
      return localStorage.getItem(key);
    },key);
    await p.reload({waitUntil:'domcontentloaded'});
    assert.notEqual(await p.evaluate(()=>GameEngine.state.money),65432);
    await p.evaluate(()=>GameUI.openFormalSaveModal());
    await p.click('#m3CopyR4');
    await p.locator('#r4ConfirmDialog [data-r4-ok]').click();
    await p.waitForFunction(()=>GameEngine.state.money===65432);
    await p.reload({waitUntil:'domcontentloaded'});
    assert.equal(await p.evaluate(()=>GameEngine.state.money),65432);
    assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),original);
    await p.close();
    for(const kind of ['agency','adult','mixed']){
      const page=await open();
      const raw=await page.evaluate(generate,kind);
      const result=await page.evaluate(raw=>{
        const e=GameEngine;
        if(e.copyR4FormalSave().ok||!e.importSaveJSON(raw).ok) throw Error('practice import');
        const s=e.state, snapshot=()=>JSON.stringify([s,localStorage,sessionStorage]);
        const before=snapshot(),clean=R4Health.inspect(s);
        const broken={...s,month:13,money:NaN,selectedMaleId:'missing',members:[...s.members,s.members[0]],
          marriages:[{male:{id:'secret'},female:{id:'secret'}}]};
        const issues=R4Health.inspect(broken);
        const unchanged=snapshot()===before;
        M3Desk.open('health');
        const report=document.querySelector('#m3Board [data-content]').innerText;
        GameUI.closeModal();
        N2.select(GameUI,'sampleA');
        M3Desk.open('health');
        return {clean,issues,unchanged,report,personal:!!document.querySelector('[data-view-id=health]'),
          count:s.anonymousCounts?.sampleA||0,threads:s.privateCompanionThreads?.length||0,selected:s.selectedMaleId};
      },raw);
      assert.deepEqual(result.clean,[]);
      assert.deepEqual(result.issues,['calendar','finance','identity','reference','pair'].map(code=>({code,count:1})));
      assert(result.unchanged&&!result.personal);
      assert.match(result.report,/未发现异常/);
      assert.doesNotMatch(result.report,/sampleA|sampleB/);
      assert.equal(result.count,kind==='agency'?0:3);
      assert.equal(result.threads,kind==='agency'?0:1);
      if(kind!=='adult') assert.equal(result.selected,'sampleA');
      if(kind==='mixed') console.log(await page.evaluate(()=>{
        GameUI.closeModal();
        const start=performance.now(),out=[];
        for(let years=1;years<=50;years++){
          GameEngine.sandboxAdvanceOneYear();
          if([10,30,50].includes(years)){
            const findings=R4Health.inspect(GameEngine.state);
            if(findings.length)throw Error(JSON.stringify(findings));
            out.push({years,ms:Math.round(performance.now()-start),chars:GameEngine.exportSaveJSON().length});
          }
        }
        return out;
      }));
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS R4 compressed copy, fixtures, read-only health, role visibility, sandbox years');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
