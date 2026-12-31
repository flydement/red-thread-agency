// node tools/perf/first-visit.cjs <url>: first visit at 390px, CPU 4x, ~10 Mbps / 40 ms; median of 3 to GameUI.world. Reports bytes over the wire.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});const r=[];
for(let i=0;i<3;i++){const ctx=await b.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:10e6/8,uploadThroughput:5e6/8});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
let bytes=0,n=0;cdp.on('Network.loadingFinished',e=>{bytes+=e.encodedDataLength;n++;});
await page.route('**/*',x=>new URL(x.request().url()).hostname==='127.0.0.1'?x.continue():x.abort());
const t=Date.now();await page.goto(process.argv[2],{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.GameUI?.world,null,{timeout:120000});r.push({ms:Date.now()-t,kb:Math.round(bytes/1024),req:n});await ctx.close();}
r.sort((a,b)=>a.ms-b.ms);console.log(JSON.stringify(r[1]));await b.close();})();
