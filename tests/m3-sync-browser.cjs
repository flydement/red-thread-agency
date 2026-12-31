'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {DatabaseSync}=require('node:sqlite');
const {createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');

(async()=>{
 const base=process.env.BASE_URL||'http://127.0.0.1:9494/',origin=new URL(base).origin;
 const {default:worker}=await import('../sync-worker/index.mjs');
 const crypt=await import('../js/m3SyncCrypto.mjs');
 const db=new DatabaseSync(':memory:');
 for(const file of ['0001_vault.sql','0002_enrollment.sql'])db.exec(fs.readFileSync(path.join(__dirname,'..','sync-worker','drizzle',file),'utf8'));
 const code=crypt.generate(),{token}=await crypt.derive(code);
 const env={GAME_ORIGIN:origin,AUTH_SHA256:createHash('sha256').update(token).digest('hex'),
   DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {
     first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})
   };}};}}};
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const endpoint='https://sync.invalid/';
 const phone=await b.newPage({viewport:{width:390,height:844}}),pc=await b.newPage({viewport:{width:1280,height:900}});
 const errors=[];
 const waitStatus=(page,term)=>page.waitForFunction(term=>document.getElementById('m3SyncStatus')?.textContent.includes(term),term,{timeout:8000});
 try{
   for(const p of [phone,pc]){
     p.on('pageerror',error=>errors.push(error.message));
     await p.route('https://fonts.googleapis.com/**',r=>r.abort());
     await p.route(base,async r=>{
       const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/name="r4-sync-api" content="[^"]*"/,'name="r4-sync-api" content="'+endpoint+'"');
       await r.fulfill({contentType:'text/html',body:html});
     });
     await p.route(endpoint+'**',async r=>{
       const req=r.request(),headers=await req.allHeaders();
       const res=await worker.fetch(new Request(req.url(),{method:req.method(),headers,body:req.postDataBuffer()||undefined}),env);
       await r.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
     });
     await p.goto(base,{waitUntil:'domcontentloaded'});
   }
   await phone.evaluate(()=>{GameEngine.state.day=7;if(!GameEngine.saveGame())throw Error('fixture');});
   await pc.evaluate(()=>{GameEngine.state.day=2;if(!GameEngine.saveGame())throw Error('fixture');});
   const unlock=async p=>{
     if(await p.locator('#utilityMoreBtn').isVisible())await p.locator('#utilityMoreBtn').click();
     await p.locator('#m3SyncOpen').click();
     await p.locator('#m3SyncCode').fill(code);
     await p.getByRole('button',{name:'解锁并检查'}).click();
   };
   await unlock(phone);await waitStatus(phone,'选择上传本机');
   assert.equal(db.prepare('SELECT count(*) AS n FROM saves').get().n,0);
   await phone.locator('#m3SyncLocal').click();await waitStatus(phone,'已同步本机');
   await unlock(pc);await waitStatus(pc,'进度不同');
   assert.equal(await pc.evaluate(()=>GameEngine.state.day),2);
   await pc.locator('#m3SyncCloud').click();await waitStatus(pc,'已取回');
   assert.equal(await pc.evaluate(()=>GameEngine.state.day),7);
   assert.equal(await pc.evaluate(()=>JSON.parse(localStorage.getItem('rta-r4-sync-before-pull:formal')).day),2);
   await phone.evaluate(()=>{GameEngine.state.day=8;if(!GameEngine.saveGame())throw Error('fixture');});
   await phone.waitForFunction(()=>document.getElementById('m3SyncStatus')?.textContent.includes('已同步本机'));
   await new Promise(r=>setTimeout(r,1700));
   await pc.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await pc.waitForFunction(()=>GameEngine.state.day===8,null,{timeout:10000});
   assert.equal(db.prepare('SELECT revision FROM saves WHERE slot=?').get('formal').revision,2);
   await phone.evaluate(()=>{
     const set=Storage.prototype.setItem;
     Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===GameEngine.currentSaveKey())throw new DOMException('full','QuotaExceededError');return set.call(this,k,v);};
     GameEngine.state.day=9;
     if(GameEngine.saveGame())throw Error('fixture unexpectedly saved');
   });
   await phone.locator('#m3SyncLock').click();
   await phone.locator('#m3SyncCode').fill(code);
   await phone.getByRole('button',{name:'解锁并检查'}).click();
   await waitStatus(phone,'尚未写入本机');
   // R4.40 (1b41a23) replaced window.confirm with the in-page confirmation dialog.
   await phone.locator('#m3SyncLocal').click();
   await phone.locator('#r4ConfirmDialog [data-r4-ok]').click();
   await waitStatus(phone,'当前页进度已上传');
   assert.equal(await phone.evaluate(()=>JSON.parse(localStorage.getItem(GameEngine.currentSaveKey())).day),8);
   const rescued=db.prepare('SELECT revision,ciphertext FROM saves WHERE slot=?').get('formal');
   assert.equal(rescued.revision,3);
   assert.equal(JSON.parse(await crypt.open((await crypt.derive(code)).key,rescued.ciphertext,'formal',3)).day,9);
   assert.deepEqual(errors,[]);
   console.log('PASS Android-width and desktop sessions: opt in, explicit import, local backup, automatic continuation');
 }finally{await b.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
