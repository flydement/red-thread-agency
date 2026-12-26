'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}), errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   const url=process.env.BASE_URL;
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    GameEngine.enterSandbox('fresh');
    const actors=['F','M'].map((gender,i)=>({...GameEngine.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
      id:'m370-'+gender,gender,age:29+i,status:'single',isForeign:false,look:{}}));
    GameEngine.state.members=actors;GameEngine.state.friends=[];GameEngine.state.dating=[];GameEngine.state.marriages=[];
    for(const a of actors){N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=41000;N2.setWalletMode(a.id,'personal');}
    GameEngine.state.money=35000;N2.select(GameUI,actors[0].id);N2.save();
   });
   const named=await p.evaluate(()=>{
    const actor=N2.actor(),original=actor.look,age=actor.age,found=[];
    actor.look={templateId:'f_refined_snob',_v2Resolved:true,_manualLocked:true};
    for(const n of [20,29,45]){actor.age=n;found.push(M3Beauty.preview(actor,'koreanMakeover').candidates.find(row=>row.id==='f_m363_reference_01')?.label);}
    actor.look=original;actor.age=age;return found;
   });
   assert.deepEqual(named,Array(3).fill('粉色上衣 · 金边眼镜（原女士方案 44）'));
   const btn=k=>p.locator('[data-n2-street="'+k+'"]'), open=()=>p.evaluate(()=>N2Street.openShop(GameUI,'beauty'));
   await p.locator('#n2CommerceStreet').click();await btn('beauty').click();
   const state=id=>p.evaluate(id=>{
    const a=N2.lookup(id),f=N2.profile(id);
    return {look:PortraitEngine.resolveLook(a).templateId,locked:a.look._manualLocked??false,wallet:N2.balance(id,'personal'),
     agency:GameEngine.state.money,body:M3Body.score(id),age:a.age,gender:a.gender,stats:[f.charm,f.appeal,f.flirt],history:M3Body.history(id).length};
   },id);
   const project=btn('beauty-koreanMakeover');
   assert.match(await project.locator('..').innerText(),/20,000/);
   const dlg=p.locator('#m344PurchaseDialog'), select=dlg.locator('#m370LookChoice');
   const f=await state('m370-F'),m=await state('m370-M');
   await project.click();
   assert.match(await dlg.locator('h2').innerText(),/女士/);
   assert(await btn('beauty-confirm').isDisabled());
   const female=await select.locator('option:not([value=""])').evaluateAll(ns=>ns.map(n=>n.value));
   assert(female.length>1&&female.every(x=>x.startsWith('f_')&&x!==f.look));
   if(female.includes('f_m363_reference_01')){
     const search=dlg.locator('[data-gallery] input');
     await search.fill('F044');
     assert.equal(await dlg.locator('[data-makeover-thumb]').count(),1);
     await dlg.locator('[data-makeover-thumb=f_m363_reference_01]').click();
     await dlg.locator('[data-star]').click();
     await search.fill('');
     await dlg.locator('[data-gallery] select').selectOption({label:'收藏'});
     assert.equal(await dlg.locator('[data-makeover-thumb=f_m363_reference_01]').count(),1);
     await dlg.locator('[data-gallery] select').selectOption({label:'全部'});
   }
   await select.selectOption(female[0]);
   await p.waitForFunction(()=>document.querySelector('#m370LookPreview img')?.naturalWidth===360);
   assert(await dlg.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   await btn('beauty-cancel').click();assert.deepEqual(await state('m370-F'),f);
   assert.equal(await p.evaluate(id=>M3Beauty.buy('m370-F','koreanMakeover','personal',{before:id,templateId:'m_honest_tech'}).ok,f.look),false);
   assert.deepEqual(await state('m370-F'),f);
   await project.click();await select.selectOption(female[0]);await btn('beauty-confirm').click();
   assert.deepEqual(await state('m370-F'),{...f,look:female[0],locked:true,wallet:21000,history:f.history+1});
   assert.deepEqual(await state('m370-M'),m);
   await p.evaluate(()=>{N2.select(GameUI,'m370-M');N2.setWalletMode('m370-M','shared');});
   await open();await project.click();
   assert.match(await dlg.locator('h2').innerText(),/男士/);
   const male=await select.locator('option:not([value=""])').evaluateAll(ns=>ns.map(n=>n.value));
   assert(male.length>1&&male.every(x=>x.startsWith('m_')&&x!==m.look));
   await select.selectOption(male[0]);await btn('beauty-confirm').click();
   assert.deepEqual(await state('m370-M'),{...m,look:male[0],locked:true,agency:15000,history:m.history+1});
   await open();assert(await project.isDisabled());
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal((await state('m370-F')).look,female[0]);
   assert.equal((await state('m370-M')).look,male[0]);
   assert.equal((await state('m370-M')).agency,15000);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,height,'gender pools, preview, cancel, no cross-gender purchases, exact wallet cost and saved look');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
