'use strict';
// Every wardrobe choice draws without a crash on every portrait family.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined}),page=await browser.newPage(),errors=[];
 try{
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  const out=await page.evaluate(async()=>{
   const e=GameEngine;e.enterSandbox('fresh');const PE=PortraitEngine,groups=PE.getStylingChoices(),bad=[],seen=new Map();
   for(const id of Object.keys(PORTRAIT_ATLAS)){const sheet=PORTRAIT_ATLAS[id][0];if(!seen.has(sheet))seen.set(sheet,id);}
   const picks=[...seen.values()].filter((_,i)=>i%6===0),base=e.state.members.find(x=>x.age>=18);let drawn=0;
   const draw=(id,styling)=>PE.renderPortraitSVG({...base,id:'w-'+id,gender:id[0]==='f'?'F':'M',portraitId:id,look:{...base.look,templateId:id}},{mood:'calm',styling});
   for(const id of picks)draw(id,{color:'ivory'});
   await new Promise(r=>setTimeout(r,2500));
   for(const id of picks)for(const [key,list] of Object.entries(groups))for(const row of list){
    try{draw(id,{[key]:Array.isArray(row)?row[0]:row.id});drawn++;}catch(x){bad.push(id+' '+key+' '+x.message);}
   }
   return {drawn,bad:bad.slice(0,5),n:picks.length};
  });
  assert(out.n>=5&&out.drawn>100,JSON.stringify(out));assert.deepEqual(out.bad,[]);assert.deepEqual(errors,[]);
  console.log('PASS wardrobe choices on '+out.n+' portraits, '+out.drawn+' drawings');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
