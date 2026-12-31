'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const base=process.env.BASE_URL;
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[],photos=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.url().includes('studio-models')&&r.status()===200)photos.push(r.url());});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(base,{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   const ids=['c_linxiaowei','c_zhoujianjun'];
   const gear=['rta_fern_cap','rta_jade_shirt','m321_waist_style','rta_silk_stockings','rta_brown_walkers','m321_hands_daily'];
   for(const id of ids){
    const profile=N2.profile(id);
    const equipped=Object.fromEntries(gear.map(itemId=>{
     const q=M3Clothing.catalog.find(v=>v.id===itemId);
     return [q.part,{id:q.id,name:q.name,points:q.points,statEffects:q.statEffects}];
    }));
    profile.bodyCare={baseScore:500,equipped,history:[]};
   }
   N2.save();return ids;
  });
  for(const [i,id] of ids.entries()){
   const gender=i===0?'female':'male';
   await p.evaluate(id=>{N2.select(GameUI,id);M3Body.open(GameUI);},id);
   const body=p.locator('#m310Body'),map=body.locator('.m310-map');
   const art=map.locator('[data-m368-model-art]');
   assert.equal(await art.getAttribute('data-m368-model-art'),gender);
   assert.equal(await art.getAttribute('data-m368-base'),'opaque');
   await art.evaluate(async html=>{const img=new Image();img.src=html.getAttribute('href');await img.decode();if(img.naturalWidth!==600||img.naturalHeight!==780)throw Error('Bad studio dimensions');});
   assert.equal(await map.locator('[data-m368-marker]').count(),12); // M3.126 (b3baac4) added 下装
   assert.equal(await map.locator('[data-m314-wear]').count(),6);
   for(const layer of await map.locator('[data-m314-wear]').all()){
    assert.match(await layer.getAttribute('transform'),/^matrix\([.\d -]+\)$/);
   }
   for(const dot of await map.locator('[data-m368-marker]').all()){
    const [x,y]=[Number(await dot.getAttribute('cx')),Number(await dot.getAttribute('cy'))];
    assert.ok(91<=x&&x<=209&&20<=y&&y<=360,`${x},${y}`);
   }
   if(width===390)await map.screenshot({path:'/tmp/m368-preview-'+gender+'.png'});
   await body.locator('button[data-m310-part=waist]').click();
   assert.match(await body.locator('#m311Worn').innerText(),/金丝链腰饰/);
   await body.locator('#m310Close').click();
  }
  assert.ok(photos.some(x=>x.includes('m368-female.webp'))&&photos.some(x=>x.includes('m368-male.webp')));
  if(width===390){
   // A new page without a cached image must keep the fallback and dress controls usable.
   const q=await b.newPage({viewport:{width,height}});
   await q.route('https://fonts.googleapis.com/**',r=>r.abort());
   await q.route('**/studio-models/**',r=>r.abort());
   await q.goto(base,{waitUntil:'domcontentloaded'});
   await q.evaluate(()=>{GameEngine.enterSandbox('fresh');N2.select(GameUI,'c_linxiaowei');M3Body.open(GameUI);});
   await q.waitForFunction(()=>getComputedStyle(document.querySelector('[data-m368-fallback]')).display!=='none');
   await q.locator('#m310Body button[data-m310-part=feet]').click();
   assert.match(await q.locator('#m310PartHeading').innerText(),/脚/);await q.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'gender studio art, 11 markers, old equipment layers, fallback');await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
