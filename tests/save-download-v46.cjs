const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,sandbox] of [[320,false],[390,false],[1280,true]]){
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<900,acceptDownloads:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',d=>d.accept());
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const template=await p.evaluate(sandbox=>{
    const e=GameEngine;
    if(sandbox&&!e.enterSandbox('fresh').ok)throw Error('sandbox');
    e.state.money=8765;e.saveGame();
    // A5 (a3204a3) keeps the formal save under red_thread_agency_a5_save_v1.
    const formal=localStorage.getItem('red_thread_agency_a5_save_v1');
    if(sandbox){TodayPressure.toggleUnlimited(e);GameUI.openSandboxModal();}else GameUI.openFormalSaveModal();
    return {formal,bytes:e.exportSaveJSON()};
   },sandbox);
   await p.getByText('存档导出、导入与重开',{exact:false}).click();
   const downloadPromise=p.waitForEvent('download');
   await p.locator('#sbExportSave').click();
   const download=await downloadPromise;
   // R4.1 (0a8b44b) renamed backups to 红线事务所-R4-正式档/测试档-<timestamp>.json.
   assert.match(download.suggestedFilename(),new RegExp(`^红线事务所-R4-${sandbox?'测试':'正式'}档-\\d{4}-\\d{2}-\\d{2}-\\d{2}-\\d{2}-\\d{2}\\.json$`));
   assert.equal(await download.failure(),null);
   const bytes=await fs.readFile(await download.path(),'utf8');
   assert.equal(bytes,template.bytes);
   assert.equal(JSON.parse(bytes).money,8765);
   assert.equal(JSON.parse(bytes).saveMode,sandbox?'practice':'normal');
   assert.equal(Boolean(JSON.parse(bytes).sandboxPressureMode?.unlimited),sandbox);
   assert.equal(await p.locator('#sbJsonBox').inputValue(),'');
   assert.equal(await p.locator('#sbJsonBox').isVisible(),false);
   assert.equal(await p.evaluate(()=>localStorage.getItem('red_thread_agency_a5_save_v1')),template.formal);
   await p.evaluate(()=>{if(TodayPressure.unlimited(GameEngine))TodayPressure.toggleUnlimited(GameEngine);GameEngine.state.money=1;GameEngine.saveGame();});
   // R4.62 (6dff852): imports ask for an in-page confirmation (data-r4-ok) before replacing the slot.
   await p.locator('#sbSaveFile').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{bad')});
   await p.locator('[data-r4-ok]').click();
   // R4.3/R4.14 route imports through R4Save.preflight; malformed JSON is rejected as decode_error and the
   // toast carries the parser's message instead of the old fixed sentence.
   await p.locator('#toastStack .toast-msg.warn').filter({hasText:/JSON/}).first().waitFor();
   assert.equal(await p.evaluate(()=>GameEngine.importSaveJSON('{bad','file').code),'decode_error');
   assert.equal(await p.evaluate(()=>GameEngine.state.money),1);
   await p.locator('#sbSaveFile').setInputFiles(await download.path());
   await p.locator('[data-r4-ok]').click();
   await p.waitForFunction(expected=>TodayPressure.savedMoney(GameEngine)===8765&&TodayPressure.unlimited(GameEngine)===expected,sandbox);
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   if(sandbox)assert.equal(await p.evaluate(()=>localStorage.getItem('red_thread_agency_a5_save_v1')),template.formal);
   if(sandbox){
    const other=await browser.newPage({viewport:{width:390,height:844}});
    other.on('dialog',d=>d.accept());
    await other.goto(url,{waitUntil:'domcontentloaded'});
    const fresh=await other.evaluate(()=>localStorage.getItem('red_thread_agency_a5_save_v1'));
    await other.locator('#openDebugBtn').click();
    await other.locator('#sbSaveFile').setInputFiles(await download.path());
    await other.locator('[data-r4-ok]').click();
    await other.waitForFunction(()=>GameEngine.isSandbox()&&TodayPressure.unlimited(GameEngine)&&TodayPressure.savedMoney(GameEngine)===8765);
    assert.equal(await other.evaluate(()=>localStorage.getItem('red_thread_agency_a5_save_v1')),fresh);
    await other.close();
   }

   assert.deepEqual(errors,[]);
   console.log('PASS',width,sandbox?'legacy sandbox download and import':'formal download and import');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
