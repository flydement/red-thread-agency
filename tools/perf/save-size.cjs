// node tools/perf/save-size.cjs <url>: 200 residents, then 60 days of autonomous play; save size by top-level and per-member field.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});const page=await b.newPage({viewport:{width:390,height:844}});
await page.addInitScript(()=>{let s=777;Math.random=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};});
await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await page.goto(process.argv[2],{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world&&window.M3Desk);
const o=await page.evaluate(()=>{const e=GameEngine;e.enterSandbox('fresh');const s=e.state;s.members=[];
 for(let i=0;i<200;i++)s.members.push({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'z'+i,name:'居民'+i,status:'single'});
 N2.select(GameUI,'z0');const t=performance.now();for(let i=0;i<180;i++)e.advancePeriod();const adv=Math.round(performance.now()-t);
 const j=JSON.parse(e.exportSaveJSON()),st=j.state||j,len=v=>JSON.stringify(v)?.length||0;
 const top=Object.entries(st).map(([k,v])=>[k,len(v)]).sort((a,b)=>b[1]-a[1]).slice(0,12);
 const mf={};for(const m of st.members||[])for(const [k,v] of Object.entries(m))mf[k]=(mf[k]||0)+len(v)+k.length+3;
 const mtop=Object.entries(mf).sort((a,b)=>b[1]-a[1]).slice(0,15);
 const n2=st.n2||{},n2top=Object.entries(n2).map(([k,v])=>[k,len(v)]).sort((a,b)=>b[1]-a[1]).slice(0,8);
 return {total:len(j),members:(st.members||[]).length,adv,top,mtop,n2top};});
const kb=n=>(n/1024).toFixed(0)+'KB';console.log('total',kb(o.total),'members',o.members,'180 periods',o.adv+'ms');
console.log('state:',o.top.map(([k,v])=>k+'='+kb(v)).join(' '));console.log('per-member fields (sum):',o.mtop.map(([k,v])=>k+'='+kb(v)).join(' '));console.log('n2:',o.n2top.map(([k,v])=>k+'='+kb(v)).join(' '));await b.close();})();
