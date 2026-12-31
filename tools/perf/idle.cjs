// node tools/perf/idle.cjs <url>: after boot, sit idle 10 s; count animation frames, drawFrame calls and main-thread busy time.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});const page=await b.newPage({viewport:{width:390,height:844}});
await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await page.goto(process.argv[2],{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world);await page.waitForTimeout(3000);
const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');const m0=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
await page.evaluate(()=>{window.__raf=0;const o=requestAnimationFrame;window.requestAnimationFrame=f=>o(t=>{window.__raf++;f(t);});});
await page.waitForTimeout(10000);
const m1=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
const raf=await page.evaluate(()=>window.__raf);
console.log(JSON.stringify({rafPer10s:raf,scriptMs:Math.round((m1.ScriptDuration-m0.ScriptDuration)*1000),taskMs:Math.round((m1.TaskDuration-m0.TaskDuration)*1000),layoutMs:Math.round((m1.LayoutDuration-m0.LayoutDuration)*1000),visible:await page.evaluate(()=>document.visibilityState)}));await b.close();})();
