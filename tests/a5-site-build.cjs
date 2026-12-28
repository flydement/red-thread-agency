'use strict';
// Builds the published site into a temporary folder, then plays it: same version, same globals, far fewer requests.
const assert=require('node:assert/strict'),{execFileSync,spawn}=require('node:child_process'),{appendFileSync,cpSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const root=join(__dirname,'..'),out=mkdtempSync(join(tmpdir(),'a5-site-')),edit=mkdtempSync(join(tmpdir(),'a5-edit-')),port=8779;
 execFileSync('node',[join(root,'tools/build-site.mjs'),root,out],{stdio:'inherit'});
 const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','-d',out],{stdio:'ignore'});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],files=[],url='http://127.0.0.1:'+port+'/';
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.url());if(/\.(js|mjs|css)(\?|$)/.test(r.url()))files.push(r.url());});
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  for(let i=0;;i++){try{await page.goto(url,{waitUntil:'load'});break;}catch(e){if(i>20)throw e;await new Promise(r=>setTimeout(r,150));}}
  await page.waitForFunction(()=>window.GameUI?.world);
  const version=readFileSync(join(root,'index.html'),'utf8').match(/js\/main\.js\?v=([\w.]+)/)[1].toUpperCase()+' 预览';
  assert.equal(await page.locator('#gameVersion').innerText(),version);
  assert(files.length<=16,'too many requests: '+files.length);
  const got=await page.evaluate(async()=>{
   const e=GameEngine;e.enterSandbox('fresh');e.state.members.push({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'}),id:'town1',name:'试客',age:28,status:'single'});for(let i=0;i<12;i++)e.advancePeriod();
   const worker=R4Worker?.canUseWorker?.();M3Desk.open('teahouse');A5TeaHouse.draw();M3Desk.open('trend');M3Desk.open('annual');GameUI.closeModal();
   N2.select(GameUI,'town1');for(const t of ['matchboard','dossiers','marriages','manage'])GameUI.setTab(t);
   return {day:e.state.day>1,saved:e.importSaveJSON(e.exportSaveJSON()).ok,worker};
  });
  // the 3D library is only fetched on demand, so make sure it was published where the joined script looks for it
  const lib=page.waitForResponse(r=>r.url().includes('three.module'));page.evaluate(()=>A5World3D.start()).catch(()=>{});if(await page.evaluate(()=>A5World3D.supported()))assert.equal((await lib).status(),200);else lib.catch(()=>{});
  assert(got.day&&got.saved);assert.deepEqual(errors,[]);
  // a later visit reads the joined files from the device, even when the server would no longer send them
  const joined=/\/app-[0-9a-f]{10}\.(js|css)$/,want=readdirSync(out).concat(readdirSync(join(out,'js'))).filter(f=>joined.test('/'+f)).length;
  await page.waitForFunction(async n=>navigator.serviceWorker.controller&&(await (await caches.open('a5-app')).keys()).length===n,want);
  const back=[];page.on('response',r=>{if(joined.test(r.url()))back.push(r.fromServiceWorker());});
  await page.evaluate(()=>caches.open('a5-app').then(c=>c.put(new URL('js/app-0000000000.js',location.href).href,new Response('old'))));
  await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.GameUI?.world);
  assert.equal(back.length,want);assert(back.every(Boolean),'joined files come from the device');assert.deepEqual(errors,[]);
  // Immutable 3D, avatars and scenes are cached separately, by verified content hash.
  const paths=['js/vendor/three/three.module.min.js','assets/portraits/unified/a56-f-guoren-1.webp','assets/scenes/teachers.jpg'];
  const resources=await page.evaluate(paths=>paths.map(p=>A5AssetCache.url(p)),paths);
  assert(resources.every(u=>/a5asset=[a-f0-9]{64}/.test(u)));
  const readAssets=()=>page.evaluate(async urls=>Promise.all(urls.map(async u=>{const r=await fetch(u,{cache:'no-store'});return [r.ok,(await r.arrayBuffer()).byteLength];})),resources);
  const online=await readAssets();assert(online.every(([ok,n])=>ok&&n>1000));
  const info=await page.evaluate(()=>A5AssetCache.status());assert(info.count>=3&&info.bytes>600000);
  await page.context().setOffline(true);
  assert.deepEqual(await readAssets(),online,'three types are available without network, despite no-store request');
  assert.equal(await page.evaluate(async u=>{try{const x=new URL(u);x.searchParams.set('a5asset','different-revision');await fetch(x,{cache:'no-store'});return false;}catch{return true;}},resources[1]),true,'older worker cannot return cached bytes for a different revision');
  await page.context().setOffline(false);
  // Cache refresh is a sandbox tool, and must not modify either save or other apps on the origin.
  const saved=await page.evaluate(async()=>{await (await caches.open('separate-app-test')).put('/separate-app-test',new Response('keep'));GameUI.openSandboxModal();return {key:GameEngine.currentSaveKey(),bytes:localStorage.getItem(GameEngine.currentSaveKey())};});
  await page.locator('[data-a5-cache-refresh]').click();
  await page.waitForFunction(async()=>!(await A5AssetCache.status()).count);
  assert.equal(await page.evaluate(async()=>await (await (await caches.open('separate-app-test')).match('/separate-app-test')).text()),'keep');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),saved.key),saved.bytes);
  assert.deepEqual(await readAssets(),online,'refresh permits resources to be downloaded again');
  await page.locator('[data-a5-cache-warm]').click();
  await page.waitForFunction(async()=>{const s=await A5AssetCache.status();return s.coreCount===s.coreTotal;},null,{timeout:90000});
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),saved.key),saved.bytes,'warm does not write the save');
  // editing one file changes one joined script, so an update stays small
  const src=join(edit,'src'),next=join(edit,'next');mkdirSync(join(src,'assets'),{recursive:true});cpSync(join(root,'js'),join(src,'js'),{recursive:true});for(const f of readdirSync(root))if(/\.(html|css)$/.test(f))cpSync(join(root,f),join(src,f));
  appendFileSync(join(src,'js/m3Desk.js'),'\nwindow.a5BuildProbe=1;\n');execFileSync('node',[join(root,'tools/build-site.mjs'),src,next],{stdio:'ignore'});
  const names=d=>readdirSync(join(d,'js')).filter(f=>joined.test('/'+f)),old=new Set(names(out));assert.equal(names(next).filter(f=>!old.has(f)).length,1);
  console.log('PASS a5 site build ('+files.length+' script and style requests)');
 }finally{await browser.close();server.kill();for(const d of [out,edit])rmSync(d,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1)});
