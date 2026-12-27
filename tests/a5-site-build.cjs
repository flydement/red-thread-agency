'use strict';
// Builds the published site into a temporary folder, then plays it: same version, same globals, far fewer requests.
const assert=require('node:assert/strict'),{execFileSync,spawn}=require('node:child_process'),{mkdtempSync,readFileSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const root=join(__dirname,'..'),out=mkdtempSync(join(tmpdir(),'a5-site-')),port=8779;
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
  console.log('PASS a5 site build ('+files.length+' script and style requests)');
 }finally{await browser.close();server.kill();rmSync(out,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1)});
