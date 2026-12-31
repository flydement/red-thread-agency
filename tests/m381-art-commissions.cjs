'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await b.newPage({viewport:{width,height},acceptDownloads:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8891/M3/',{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const a={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'}),id:'art-381-owner',name:'测试艺术馆林女士',gender:'F',age:30,status:'single',needsParentConfirm:false};
    e.state.members=[a];e.state.money=15000;
    N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=10000;N2.setEnergy(a.id,100);N2.save();
   });
   const panel=page.locator('#n2StreetPanel');
   const act=id=>panel.locator('[data-n2-street="'+id+'"]');
   const wallet=()=>page.evaluate(()=>N2.balance(N2.selectedId(),'personal'));
   const stats=()=>page.evaluate(()=>[N2.balance(N2.selectedId(),'personal'),N2.getEnergy(N2.selectedId()),N2.profile(N2.selectedId()).artFigureModelCount??0,GameEngine.state.money]);
   await page.locator('#n2CommerceStreet').click();
   await act('careers').click();
   await panel.locator('#n2CareerQuery').fill('裸模');
   // M3.127 (a555521) replaced the career <select> + confirm step with a searchable button list applied in one step.
   await panel.locator('[data-m3127-job="裸模"]').click();
   await act('apply').click();
   await page.waitForFunction(()=>N2.actor().job==='裸模');
   assert.equal(await page.evaluate(()=>N2.actor().job),'裸模');
   assert.deepEqual(await stats(),[9880,100,0,15000]);
   await act('back').click();await act('gallery').click();
   assert.match(await panel.locator('section[aria-labelledby=m376-gallery-work]').innerText(),/消耗 13 点精力/);
   assert.match(await panel.locator('section[aria-labelledby=m376-gallery-work]').innerText(),/消耗 40 点精力/);
   await act('fashion-model').click();await act('art-confirm').click();
   assert.deepEqual(await stats(),[10880,87,0,15000]);
   await act('figure-model').click();await act('art-confirm').click();
   assert.deepEqual(await stats(),[14880,47,1,15000]);
   const img=page.locator('#m381Commission img');
   assert.equal(await wallet(),14880);
   // M3.114 (e28b268) removed the separate 确认付款 step: the commission is charged once, right after the work renders.
   await act('buy-full-portrait').click();await img.waitFor();
   await act('art-download').waitFor({state:'visible'});
   assert.equal(await wallet(),14380);
   assert.equal(await act('art-buy-confirm').count(),0);
   const saved=await Promise.all([page.waitForEvent('download'),act('art-download').click()]).then(v=>v[0]);
   assert.match(saved.suggestedFilename(),/头像\.jpg$/);
   const data=fs.readFileSync(await saved.path());assert.equal(data.toString('hex',0,3),'ffd8ff');
   assert.deepEqual(await img.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[200,200]);
   const expected=await page.evaluate(async()=>{
    const a=N2.actor();return PortraitEngine.loadExactPortrait(a,PortraitEngine.resolveLook(a).templateId,{mode:'avatar'});
   });
   assert.deepEqual(data,Buffer.from(expected.split(',')[1],'base64'),'download is exactly the game avatar');
   await act('art-view-close').click();await act('buy-figure-oil').click();await img.waitFor();
   assert.match(await img.getAttribute('alt'),/维纳斯的诞生.*卡巴内尔/);
   assert.deepEqual(await img.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[1200,711]);
   await act('art-download').waitFor({state:'visible'});
   assert.deepEqual(await stats(),[12380,47,1,15000]);
   const oil=await Promise.all([page.waitForEvent('download'),act('art-download').click()]).then(v=>v[0]);
   assert.match(oil.suggestedFilename(),/1875\.jpg$/);
   assert.deepEqual(fs.readFileSync(await oil.path()),fs.readFileSync('assets/gallery/cabanel-birth-of-venus-1875.jpg'));
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#n2CommerceStreet').click();await act('gallery').click();
   await act('view-figure-oil').click();await img.waitFor();
   assert.equal(await act('art-download').isVisible(),true);
   assert.equal(await act('art-buy-confirm').count(),0);
   assert.equal(await wallet(),12380);
   assert.equal(await page.locator('#m381Commission').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'profession, stamina/pay, original JPG exports, single charge, persistence');
   await page.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
