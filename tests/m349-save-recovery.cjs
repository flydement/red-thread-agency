'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
const SAVE='red_thread_agency_a5_save_v1',PRACTICE='red_thread_agency_a5_practice_v1',SESSION='red_thread_agency_a5_active_slot';
const {execFileSync,spawn}=require('node:child_process'),os=require('node:os'),path=require('node:path');
// Serve this checkout at /R4/ and the published M3.48 build (c05d85b) at /v348/ on one origin, so the old save
// is written to the same localStorage the current build reads. Uses BASE_URL when it already serves both.
let base=process.env.M349_BASE_URL||'',server=null,tmp='';
if(!base){
 tmp=fs.mkdtempSync(path.join(os.tmpdir(),'m349-'));const root=path.join(__dirname,'..');
 fs.symlinkSync(root,path.join(tmp,'R4'));fs.mkdirSync(path.join(tmp,'v348'));
 execFileSync('bash',['-c','git -C "$0" archive c05d85b | tar -x -C "$1"',root,path.join(tmp,'v348')]);
 const port=9357;server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','-d',tmp],{stdio:'ignore'});
 base='http://127.0.0.1:'+port+'/R4/';
}
(async()=>{
 if(server)for(let i=0;i<50;i++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:320,height:760},{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const ctx=await browser.newContext({viewport,acceptDownloads:true}),p=await ctx.newPage(),errors=[];
   p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
   await ctx.route('https://fonts.googleapis.com/**',r=>r.abort());
   // Needs the published M3.48 build next to the game (…/v348/), e.g. `git archive c05d85b` unpacked into v348/ under the served root.
   const old=await p.goto(new URL('../v348/',base).href,{waitUntil:'domcontentloaded'});
   if(!old||!old.ok())throw new Error('M3.48 build not served at '+new URL('../v348/',base).href+' (environment precondition)');
   const snapshot=await p.evaluate(key=>{
    const e=GameEngine;e.state.day=67;e.state.money=42381;e.saveGame();return localStorage.getItem(key);
   },"red_thread_agency_m3_save_v1");
   await p.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE,raw:snapshot});
   await p.goto(base,{waitUntil:'domcontentloaded'});assert.equal(await p.evaluate(()=>GameEngine.state.day),67);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE),snapshot);
   const stale=await ctx.newPage();await stale.goto(base,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{GameEngine.state.day=68;GameEngine.saveGame();});
   assert.equal(await stale.evaluate(()=>{GameEngine.state.day=12;return GameEngine.saveGame();}),false);
   await stale.locator('#m349SaveWarning').waitFor();
   assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).day,SAVE),68);
   await stale.close();
   await p.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&k.includes('_save_'))throw new DOMException('quota','QuotaExceededError');return set.call(this,k,v);};});
   assert.equal(await p.evaluate(()=>{GameEngine.state.day=69;return GameEngine.saveGame();}),false);
   await p.locator('#m349SaveWarning').waitFor();
   const tools=p.locator('#m349SaveWarning .m3185-backup-tools');
   await p.evaluate(()=>{window.savedUrl=URL.createObjectURL;URL.createObjectURL=()=>{throw new Error('download blocked');};});
   await tools.getByRole('button',{name:'准备备份'}).click();
   await tools.getByRole('button',{name:'显示备份文字'}).click();
   assert.equal(JSON.parse(await tools.locator('textarea').inputValue()).day,69);
   await p.evaluate(()=>{URL.createObjectURL=window.savedUrl;});
   await tools.getByRole('button',{name:'准备备份'}).click();
   let download=p.waitForEvent('download');await tools.getByRole('link',{name:'保存 JSON 文件'}).click();
   let file=await download;assert.equal(JSON.parse(fs.readFileSync(await file.path(),'utf8')).day,69);
   assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).day,SAVE),68);
   await p.reload({waitUntil:'domcontentloaded'});
   const practice=await p.evaluate(([f,t,ss])=>{
     const e=GameEngine;const ok=e.enterSandbox('copy').ok;e.state.day=94;e.saveGame();
     const raw=localStorage.getItem(t);sessionStorage.removeItem(ss);localStorage.removeItem(f);return [ok,raw];
   },[SAVE,PRACTICE,SESSION]);
   assert.equal(practice[0],true);
   await p.reload({waitUntil:'domcontentloaded'});await p.locator('#m349Recovery').waitFor();
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE),null);
   await p.locator('#m349-'+PRACTICE).getByRole('link',{name:'尝试打开此档'}).click();
   await p.waitForFunction(()=>window.GameEngine?.state?.day===94);
   assert.equal(await p.evaluate(()=>GameEngine.state.day),94);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),PRACTICE),practice[1]);
   const bad='{"members":[1';
   await p.evaluate(([test,value])=>localStorage.setItem(test,value),[PRACTICE,bad]);
   await p.reload({waitUntil:'domcontentloaded'});await p.locator('#m349Recovery').waitFor();
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),PRACTICE),bad);
   const card=p.locator('#m349-'+PRACTICE);
   await card.getByRole('button',{name:'准备备份'}).click();
   download=p.waitForEvent('download');await card.getByRole('link',{name:'保存 JSON 文件'}).click();
   file=await download;assert.equal(fs.readFileSync(await file.path(),'utf8'),bad);
   await p.evaluate(([f,t,ss,raw])=>{localStorage.setItem(f,raw);localStorage.removeItem(t);sessionStorage.removeItem(ss);},[SAVE,PRACTICE,SESSION,snapshot]);
   await p.goto(base+'?recovery=1',{waitUntil:'domcontentloaded'});await p.locator('#m349Recovery').waitFor();
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE),snapshot);
   assert.deepEqual(errors,[]);
   console.log('PASS',viewport.width,viewport.height,'old build compatibility, concurrent tabs, write failure export, sandbox rediscovery, corrupt data preserved');
   await ctx.close();
  }
 }finally{if(server)server.kill();if(tmp)fs.rmSync(tmp,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
