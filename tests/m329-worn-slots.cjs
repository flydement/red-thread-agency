'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try {
for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
 const p=await b.newPage({viewport:{width,height}});
 await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:9333',{waitUntil:'domcontentloaded'});
 await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   const a={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),age:32,status:'single'};
   e.state.members=[a];N2.select(GameUI,a.id);
   CountyChronicle.setAdults(e,true);
   const gear={head:'m321_head_style',upper:'rta_jade_shirt',chest:'rta_lace_bra',waist:'m321_waist_style',
     pelvis:'m321_adult_4',legs:'rta_silk_stockings',feet:'rta_cream_sneakers'};
   for(const [part,id] of Object.entries(gear)){
     N2Items.addItem(id,1,a.id);
     const r=M3Body.use(a.id,part,id);
     if(!r.ok)throw Error(r.msg);
   }
   const history=N2.profile(a.id).bodyCare.history;
   // Legacy record saved by name only, with a thumbnail from the folded-icon version.
   delete history[1].itemId;
   history[1].image='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2096%2096%22%2F%3E';
   N2.save();N2.openOwnProfile(GameUI);
 });
 const verify=async()=>{
   await p.locator('#m310Appearance').click();
   assert.equal(await p.locator('.m324-equipped').count(),0);
   assert.equal(await p.locator('[data-m329-wearing]').count(),7);
   assert.equal(await p.locator('[data-m314-wear]').count(),6);
   assert(await p.locator('[data-m311-equipped=pelvis]').isVisible());
   await p.locator('[data-m329-wearing=legs]').click();
   const worn=p.locator('#m311Worn');
   assert.match(await worn.innerText(),/丝质丝袜/);
   assert(await worn.locator('img').evaluate(i=>{
     const b=i.parentElement.getBoundingClientRect(),r=i.getBoundingClientRect();
     return getComputedStyle(i).objectFit==='contain'&&r.height<=b.height&&r.width<=b.width;
   }));
   const history=p.locator('.m310-history');
   await history.scrollIntoViewIfNeeded();
   await p.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.m310-history > ol .m311-icon img')];return imgs.length===5&&imgs.every(i=>i.complete&&i.naturalWidth>0)});
   const boxes=await history.locator(':scope > ol .m311-icon img').evaluateAll(imgs=>imgs.map(i=>{
     const b=i.parentElement.getBoundingClientRect(),r=i.getBoundingClientRect(),s=getComputedStyle(i);
     return {box:[b.width,b.height],natural:i.naturalWidth/i.naturalHeight,fit:s.objectFit,
       inside:r.top>=b.top&&r.left>=b.left&&r.right<=b.right+.1&&r.bottom<=b.bottom+.1,
       studio:i.src.includes('/studio65/')};
   }));
   assert.equal(boxes.length,5);
   assert(boxes.every(x=>x.inside&&x.fit==='contain'&&Math.abs(x.box[0]-x.box[1])<1));
   assert(boxes[1].studio&&Math.abs(boxes[1].natural-1)<.01);
   assert(boxes[0].studio&&Math.abs(boxes[0].natural-1)<.01);
 };
 await verify();
 if(process.env.M329_SHOT&&width===390)await p.locator(".m310-map").screenshot({path:process.env.M329_SHOT});
 await p.reload({waitUntil:'domcontentloaded'});await p.evaluate(()=>N2.openOwnProfile(GameUI));await verify();
 assert.match(decodeURIComponent(await p.locator('[data-m314-wear=legs]').getAttribute('href')),/M123 218q10 6 25 5/);
 console.log('PASS',width,height,'seven worn slots on the body; square studio product icons and constrained details verified');await p.close();
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
