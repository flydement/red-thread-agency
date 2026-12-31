// node tools/perf/portrait-hash.cjs <out.json> with BASE_URL set: hashes every generated portrait so two builds can be compared pixel for pixel.
const {chromium}=require('playwright'),crypto=require('crypto'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});const page=await b.newPage();await page.addInitScript(()=>{let s=12345;Math.random=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};});
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world&&window.PortraitEngine);
 const t0=Date.now();
 const out=await page.evaluate(async()=>{const e=GameEngine,res={},seen=new Set();let n=0;
  for(let i=0;i<400&&n<70;i++){const g=i%2?'M':'F';const c={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:i%3!==0,gender:g}),id:'h'+i};const k=PortraitEngine.resolveLook(c).templateId;if(seen.has(k))continue;seen.add(k);n++;
   for(const mode of ['full','avatar']){res[k+':'+mode]=await PortraitEngine.loadExactPortrait(c,k,{mode})||'null';}}
  return res;});
 const ms=Date.now()-t0;const h=Object.fromEntries(Object.entries(out).map(([k,v])=>[k,crypto.createHash('sha1').update(v).digest('hex').slice(0,12)]));
 fs.writeFileSync(process.argv[2],JSON.stringify(h,null,1));console.log('templates',Object.keys(h).length/2,'nulls',Object.values(out).filter(v=>v==='null').length,'ms',ms);await b.close();})();
