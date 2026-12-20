'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[],packs=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(/\/portraits\/unified\//.test(r.url())){if(r.status()>=400)errors.push(r.url());packs.push(r.url());}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   GameUI.activeTab='matchboard';GameUI.renderAll();
   const ids=['c_zhoujianjun','c_linxiaowei'];
   const initial=ids.map(id=>e.state.members.find(m=>m.id===id));
   const same=initial.map(c=>c.look.templateId);
   if(same.join(',')!=='m_honest_tech,f_refined_snob')throw Error('Wrong starter portraits '+same);
  });
  const ready=()=>p.waitForFunction(()=>[...document.querySelectorAll('.polaroid-art img')].length===2&&
   [...document.querySelectorAll('.polaroid-art img')].every(i=>i.complete&&i.naturalWidth===360&&i.src.startsWith('data:image/jpeg')));
  await ready();
  if(width===390)await p.locator('.corkboard-stage').screenshot({path:'/tmp/m366-default-mobile.png'});
  const looks=await p.evaluate(()=>{
   const e=GameEngine;
   const initial=['c_zhoujianjun','c_linxiaowei'].map(id=>e.state.members.find(m=>m.id===id));
   initial[0].look={...initial[0].look,_manualLocked:true,flipX:true};
   initial[0].portraitStyling={accessory:'glasses_gold'};
   e.saveGame();return initial.map(c=>JSON.stringify(c.look));
  });
  await p.reload({waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{GameUI.activeTab='matchboard';GameUI.renderAll();});
  await ready();
  assert.equal(await p.locator('#selectMalePin').inputValue(),'c_zhoujianjun');
  assert.equal(await p.locator('#selectFemalePin').inputValue(),'c_linxiaowei');
  assert.deepEqual(await p.evaluate(()=>['c_zhoujianjun','c_linxiaowei'].map(id=>JSON.stringify(GameEngine.state.members.find(m=>m.id===id).look))),looks);
  assert.ok(packs.some(u=>u.includes('/studio66-local-a.webp?v=366')));
  assert.ok(packs.some(u=>u.includes('/studio66-original-women-1.webp?v=366')));
  assert.ok(!packs.some(u=>/redraw64-(local|original-women|west|asia|misc)/.test(u)));
  assert.equal(await p.evaluate(()=>Object.values(PORTRAIT_ATLAS).filter(([n])=>n.startsWith('studio66-')).length),72);
  if(width===390)await p.locator('.corkboard-stage').screenshot({path:'/tmp/m366-saved-mobile.png'});
  await p.locator('.polaroid-art[data-profile-id=c_linxiaowei]').click();
  await p.waitForFunction(()=>[...document.querySelectorAll('img[alt="林晓薇立绘"]')]
      .some(i=>i.closest('[role=dialog]')&&i.src.startsWith('data:image/jpeg')&&i.complete&&i.naturalWidth===360));
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'default starters, saved styling and atlas paths');await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
