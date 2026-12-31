// node tools/perf/pages.cjs <url> : median ms of opening each workbench page and main tab, 200 residents / 120 known, adult on.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});const page=await b.newPage({viewport:{width:390,height:844}});
await page.addInitScript(()=>{let s=777;Math.random=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};});
await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await page.goto(process.argv[2],{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world&&window.M3Desk);
const o=await page.evaluate(()=>{const e=GameEngine;e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);s.members=[];
 for(let i=0;i<200;i++)s.members.push({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'z'+i,name:'居民'+i,age:25+i%30,status:'single',orientation:'bisexual',n2OutingPreference:true,n2TalkPreference:true,n2VisitPreference:true,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,needsParentConfirm:false});
 N2.select(GameUI,'z0');for(const x of s.members.slice(1,120)){N2.recognize(x);N2.gainRapport(x.id,50,{affection:false});}
 s.day=400;s.period=2;const p=N2.profile('z0');p.personalBalance=1e6;
 const ids=[...document.querySelectorAll('x')];const time={},err={};
 const t=(n,f)=>{const a=[];try{for(let i=0;i<5;i++){const x=performance.now();f();a.push(performance.now()-x);}time[n]=Math.round(a.sort((x,y)=>x-y)[2]);}catch(x){err[n]=x.message.slice(0,80);}};
 M3Desk.open('daily');const pageIds=[...new Set([...document.querySelectorAll('[data-view-id]')].map(x=>x.dataset.viewId))];
 for(const v of pageIds)t('desk:'+v,()=>M3Desk.open(v));GameUI.closeModal();
 for(const v of ['matchboard','dossiers','marriages','manage'])t('tab:'+v,()=>GameUI.setTab(v));
 t('advancePeriod',()=>{e.advancePeriod();s.period=2;});
 t('save',()=>N2.save());
 return {time,err,save:Math.round(e.exportSaveJSON().length/1024)};});
const rows=Object.entries(o.time).sort((a,b)=>b[1]-a[1]);console.log(JSON.stringify({save_kb:o.save,err:o.err}));for(const [k,v] of rows)console.log(String(v).padStart(6)+' '+k);await b.close();})();
