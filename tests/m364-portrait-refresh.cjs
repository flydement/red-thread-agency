'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}});
  const faults=[],bad=[],oldRequests=[];
  p.on('pageerror',e=>faults.push(e.message));
  p.on('response',r=>{
   if(r.url().includes('/portraits/')&&r.status()>=400)bad.push(r.url());
   if(/\/portraits\/.*(?:\.jpg|\?v=27$)/.test(r.url()))oldRequests.push(r.url());
  });
  const base=process.env.BASE_URL;
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.evaluate(({all})=>{
   const e=GameEngine;e.enterSandbox('fresh');
   const a={id:'fixture_saved_local',name:'旧档角色',gender:'F',age:30,
      look:{templateId:'f_cool_teacher',_v2Resolved:true,_manualLocked:true,wardrobeIdx:3,flipX:true,acc:'none'}};
   const f={id:'fixture_foreign',name:'旧档外籍',gender:'F',age:30,isForeign:true,nationality:'日本',ethnicityTag:'东亚',
      look:{templateId:'f_intl_jp_haruka',_v2Resolved:true,_manualLocked:true}};
   const el=document.createElement('section');el.id='m364-audit';el.hidden=true;document.body.append(el);
   const before=JSON.stringify([a,f]);
   el.innerHTML=[a,f].map(c=>PortraitEngine.renderPortraitSVG(c)).join('');
   if(before!==JSON.stringify([a,f]))throw Error('Saved look changed during render');
   const list=Object.values(GAME_CONFIG.SCENES).filter(s=>s.keyNpc).map(s=>({...s.keyNpc,...s.keyNpc.appearance}));
   list.push(N2.matchmaker(),{id:'npc_xiaomei',portraitRole:'staff_rec',name:'前台小妹',age:24,gender:'F'});
   const keys=list.map(c=>PortraitEngine.resolveLook(c).templateId);
   if(list.length!==23||new Set(keys).size!==23||keys.some(k=>!k.includes('_m364_')))throw Error('Fixed cast not uniquely assigned');
   if(PortraitEngine.getTemplatesByGender('F',a).some(k=>k.includes('_m364_')))throw Error('NPC-exclusive portrait leaked into selector');
   const teen={gender:'F',id:'fixture_teen',age:16,look:{templateId:'f_m363_reference_01',_v2Resolved:true}};
   if(!['f_teen_fresh','f_campus_bright'].includes(PortraitEngine.resolveLook(teen).templateId))throw Error('Minor portrait not enforced');
   const portraits=list.concat(teen);
   if(all) {
    if(Object.keys(PORTRAIT_SUMMER).length<133)throw Error('Summer roster missing'); // later sets extend the 133 summer portraits
    for(const [templateId,m] of Object.entries({...PORTRAIT_SUMMER,...PORTRAIT_RETRO})){
     const nationality={jp:'日本',kr:'韩国',sea:'印尼',africa:'尼日利亚',west:'法国'}[m.region];
     const ethnicityTag={jp:'东亚',kr:'东亚',sea:'东南亚',africa:'黑人',west:'白人'}[m.region];
     const c={id:'audit_'+templateId,gender:templateId[0].toUpperCase(),age:m.age,isForeign:!!m.region,nationality,ethnicityTag,faith:m.hair==='scarf'?'穆斯林':'',
       look:{templateId,_v2Resolved:true,_manualLocked:true,acc:'none'}};
     if(PortraitEngine.resolveLook(c).templateId!==templateId)throw Error('Summer fixture did not keep '+templateId);
     portraits.push(c);
    }
    if(Object.keys(PORTRAIT_ATLAS).length<74)throw Error('Legacy roster missing'); // M3.127 added the station worker (75)
    for(const [id,tile] of Object.entries(PORTRAIT_ATLAS)){
     if(!tile[0].match(/^(redraw65-|studio66-|studio127-)/))throw Error('Legacy mapping missing '+id);
     const gender=id[0].toUpperCase();
     const c={id:'test_'+id,gender,age:27,look:{templateId:id,_v2Resolved:true,_manualLocked:true,acc:'none'}};
     if(id.includes('_intl_')){
      c.isForeign=true;c.faith='穆斯林';
      c.nationality=id.includes('_jp_')?'日本':id.includes('_kr_')?'韩国':id.includes('_sea_')?'印尼':id.includes('_black_')?'尼日利亚':'法国';
      c.ethnicityTag=id.includes('_black_')?'黑人':id.includes('_white_')||id.includes('_wf_')||id.includes('_wm_')?'白人':id.includes('_sea_')?'东南亚':'东亚';
     }
     if(PortraitEngine.resolveLook(c).templateId!==id)throw Error('Legacy fixture did not keep '+id);
     portraits.push(c);
    }
   }
   el.insertAdjacentHTML('beforeend',portraits.map(c=>PortraitEngine.renderPortraitSVG(c)).join(''));
  },{all:width===390});
  await p.waitForFunction(()=>[...document.querySelectorAll('#m364-audit img')].every(i=>i.complete&&i.naturalWidth===360&&!i.dataset.portraitRequest&&i.src.startsWith('data:image/jpeg')),{timeout:120000});
  if(width===390){
   await p.evaluate(()=>{
    GameEngine.state.currentScene='teahouse';
    GameUI.world.setMode('street','teahouse');
    const npc=GameUI.world.entities.find(x=>x.type==='key_npc');
    GameUI.openEncounter(npc);
   });
   await p.waitForFunction(()=>document.querySelector('#encounterPortrait img')?.src.startsWith('data:image/jpeg'));
   await p.screenshot({path:'/tmp/m364-host-mobile.png'});
   await p.goto(new URL('portraits-summer.html',base).href,{waitUntil:'domcontentloaded'});
   // The gallery now lists every set that extends PORTRAIT_SUMMER (M3.90, A5.6), and the legacy atlas has the M3.127 worker.
   const sizes=await p.evaluate(()=>[Object.keys(PORTRAIT_SUMMER).length,Object.keys(PORTRAIT_ATLAS).length]);
   assert.ok(sizes[0]>=133&&sizes[1]>=74);
   for(const [filter,count] of [['all',sizes[0]],['legacy',sizes[1]],['npc',23],['retro',5],['copper',5]]){
    await p.locator('[data-filter="'+filter+'"]').click();
    assert.equal(await p.locator('#grid figure').count(),count);
    await p.waitForFunction(()=>document.querySelector('#grid .art')?.style.backgroundImage.includes('.webp'));
   }
   await p.screenshot({path:'/tmp/m364-gallery-mobile.png'});
  }
  assert.deepEqual(faults,[]);assert.deepEqual(bad,[]);assert.deepEqual(oldRequests,[]);
  console.log('PASS',width,height,'repaint, legacy saved keys, individual fixed NPCs, no old asset requests');await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
