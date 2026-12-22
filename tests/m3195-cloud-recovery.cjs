'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const crypt=await import('../js/m3SyncCrypto.mjs'),code=crypt.generate(),{key}=await crypt.derive(code);
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const base=process.env.BASE_URL||'http://127.0.0.1:9538/',endpoint='https://recovery-sync.invalid/',localKey='red_thread_agency_r4_save_v1';
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/name="r4-sync-api" content="[^"]*"/,'name="r4-sync-api" content="'+endpoint+'"');
 try{
  for(const [width,height] of [[320,760],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},acceptDownloads:true}),calls=[];
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.route(url=>url.origin===new URL(base).origin&&url.pathname===new URL(base).pathname,
    r=>r.fulfill({contentType:'text/html',body:html}));
   await p.goto(base,{waitUntil:'domcontentloaded'});
   const original=await p.evaluate(()=>{
    GameEngine.state.day=7;
    return GameEngine.exportSaveJSON();
   });
   const remote=JSON.stringify({...JSON.parse(original),day:12});
   const ciphertext=await crypt.seal(key,remote,'formal',1);
   await p.route(endpoint+'**',r=>{
    const req=r.request(),slot=new URL(req.url()).pathname.split('/').at(-1);
    calls.push([req.method(),slot]);assert.equal(req.method(),'GET');
    return r.fulfill({contentType:'application/json',body:JSON.stringify(slot==='formal'?{revision:1,ciphertext}:{revision:0})});
   });
   await p.evaluate(({localKey,original})=>{localStorage.setItem(localKey,original);sessionStorage.clear();},{localKey,original});
   await p.reload({waitUntil:'domcontentloaded'});
   if(await p.locator('#utilityMoreBtn').isVisible())await p.locator('#utilityMoreBtn').click();
   await p.locator('#m3SyncOpen').click();
   const backup=p.locator('#m3SyncBackup'),status=p.locator('#m3SyncStatus');
   assert.equal(await backup.isDisabled(),true);
   await p.locator('#m3SyncCode').fill(code);
   await p.getByRole('button',{name:'解锁并检查'}).click();
   await p.waitForFunction(()=>document.querySelector('#m3SyncStatus')?.textContent.includes('进度不同'));
   await p.locator('#m3SyncCloud').click();
   await p.waitForFunction(()=>document.querySelector('#m3SyncStatus')?.textContent.includes('已取回'));
   assert.equal(await status.isVisible(),true);
   assert.equal(await backup.isEnabled(),true);
   assert.equal(await p.evaluate(()=>GameEngine.state.day),12);
   const corrupt='{"day":22,"members":[]}';
   await p.evaluate(({localKey,corrupt})=>localStorage.setItem(localKey,corrupt),{localKey,corrupt});
   await p.reload({waitUntil:'domcontentloaded'});
   const recovery=p.locator('#m3SyncRecovery');
   await recovery.locator('summary').click();
   const storage=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
   const before=await storage(),requests=calls.length;
   const lookup=async ()=>{
    await recovery.locator('input').fill(code);
    await recovery.getByRole('button',{name:'读取云端备份'}).click();
   };
   await lookup();
   await p.waitForFunction(()=>document.querySelector('#m3SyncRecoveryStatus')?.textContent.includes('云端备份已准备好'));
   const downloadWait=p.waitForEvent('download');
   await recovery.getByRole('link',{name:'保存 JSON 文件'}).click();
   const download=await downloadWait;
   assert.equal(await fs.promises.readFile(await download.path(),'utf8'),remote);
   assert.deepEqual(await storage(),before);assert.equal(before[localKey],corrupt);
   assert.deepEqual(calls.slice(requests),[['GET','formal']]);
   await recovery.locator('select').selectOption('practice');
   assert.equal(await recovery.getByRole('link',{name:'保存 JSON 文件'}).count(),0);
   await lookup();
   await p.waitForFunction(()=>document.querySelector('#m3SyncRecoveryStatus')?.textContent.includes('没有这个档位'));
   assert.deepEqual(calls.slice(requests),[['GET','formal'],['GET','practice']]);
   assert.deepEqual(await storage(),before);
   await p.close();console.log('PASS cloud backup download is read-only and pull refreshes controls',width,height);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
