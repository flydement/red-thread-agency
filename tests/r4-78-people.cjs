'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
    const e=GameEngine,s=e.state;
    const cast=Array.from({length:18},(_,i)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),name:'测试人员'+String(i).padStart(2,'0'),age:i===17?51:28,gender:i%2?'F':'M',job:i===17?'测试独立职业':'测试职业',district:i===17?'测试东区':'测试西区',status:'single',needsParentConfirm:false}));
    Object.assign(s,{members:cast,marriages:[],friends:[],dating:[]});
    return cast.map(p=>p.id);
   });
   await page.locator('#n2ActorButton').click();
   const sheet=page.locator('#modalSheet'),role=page.locator('#n2ActorSelect');
   assert.equal(await sheet.locator('[data-n2-pick]').count(),7);
   await sheet.locator('#r4ActorPages [data-dir="1"]').click();
   assert.match(await sheet.locator('#r4ActorPages').innerText(),/2 \/ 3/);
   await role.selectOption(ids[17]);
   await sheet.locator('[data-person-filter="age"]').selectOption('46:60');
   assert.equal(await role.inputValue(),ids[17]);
   assert.equal(await sheet.locator('[data-n2-pick]').count(),2);
   await sheet.locator('[data-person-filter="district"]').selectOption('测试西区');
   assert.equal(await sheet.locator('#n2ActorConfirm').isDisabled(),true);
   assert.match(await sheet.locator('#r4ActorSelected').innerText(),/不在当前筛选中/);
   await sheet.getByText('清除高级筛选',{exact:true}).click();
   assert.equal(await role.inputValue(),ids[17]);
   assert.equal(await sheet.locator('#n2ActorConfirm').isEnabled(),true);
   assert(await sheet.evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   await sheet.locator('#n2ActorCancel').click();
   await page.evaluate(()=>M3Desk.open('people'));
   await page.locator('#m3Board [data-person-filter="gender"]').selectOption('F');
   await page.locator('#m3Board [data-person-filter="age"]').selectOption('46:60');
   await page.locator('#m3Board [data-list] [data-person-id]').first().waitFor();
   await page.waitForFunction(id=>document.querySelector('#m3Board [data-list] [data-person-id]')?.dataset.personId===id,ids[17]);
   assert.equal(await page.locator('#m3Board [data-list] [data-person-id]').count(),1);
   assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   await page.locator('[data-standard-modal-close]').click();
   await page.evaluate(()=>{GameUI.dossierFilter='all';GameUI.setTab('dossiers');});
   const members=page.locator('#pane-dossiers');
   await members.getByText('高级筛选',{exact:true}).click();
   await members.locator('[data-person-filter="gender"]').selectOption('F');
   await members.locator('[data-person-filter="age"]').selectOption('46:60');
   assert.equal(await members.locator('[data-dossier-card]').count(),1);
   assert.equal(await members.locator('[data-dossier-card]').getAttribute('data-dossier-card'),ids[17]);
   await members.getByText('清除高级筛选',{exact:true}).click();
   assert.equal(await members.locator('[data-dossier-card]').count(),18);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS ordinary role and directory filters',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
