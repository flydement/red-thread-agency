// node tools/perf/boot.cjs <url> [runs]: median time to GameUI.world at 390px with a 4x slower CPU, plus a CPU profile of the first run.
const {chromium}=require('playwright');
(async()=>{
 const url=process.argv[2],N=+process.argv[3]||5,b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const runs=[];let profile;
 for(let i=0;i<N;i++){
  const ctx=await b.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  if(i===0){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');}
  const t0=Date.now();await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world,null,{timeout:120000});const ready=Date.now()-t0;
  await page.waitForTimeout(1500);const settled=Date.now()-t0;
  const m=await page.evaluate(()=>({long:performance.getEntriesByType('longtask').length,scripts:performance.getEntriesByType('resource').filter(r=>/\.m?js/.test(r.name)).length}));
  if(i===0)profile=(await cdp.send('Profiler.stop')).profile;
  runs.push({ready,...m});await ctx.close();
 }
 await b.close();
 const by={},fn={},nodes=new Map(profile.nodes.map(n=>[n.id,n]));profile.samples.forEach((id,i)=>{const f=nodes.get(id).callFrame,u=f.url.replace(/.*\//,'').replace(/\?.*/,'')||f.functionName,k=(f.functionName||'(anon)')+' '+u+':'+f.lineNumber;by[u]=(by[u]||0)+profile.timeDeltas[i];fn[k]=(fn[k]||0)+profile.timeDeltas[i];});
 const top=(o,n)=>Object.entries(o).filter(([k])=>!/^\((program|idle)\)/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>'  '+Math.round(v/1000)+'ms '+k).join('\n');
 const r=runs.map(x=>x.ready).sort((a,b)=>a-b);console.log('ready median '+r[N>>1]+'ms  runs '+r.join(',')+'  scripts '+runs[0].scripts);console.log('by file:\n'+top(by,8));console.log('by function:\n'+top(fn,10));
})();
