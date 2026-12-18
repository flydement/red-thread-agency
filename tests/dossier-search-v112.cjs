'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9045',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const create=(name,gender,job,district,age)=>{
      const c=Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
        {name,gender,job,district,age,status:'single',starred:false});
      e.state.members.push(c);return c.id;
    };
    const a=create('Ａ甲测试','F','验收教师','验收南街',28);
    const b=create('Ａ乙测试','M','验收电工','验收南街',35);
    const c=create('Ａ丙测试','F','验收教师','验收北街',42);
    GameUI.setTab('dossiers');return {a,b,c};
   });
   const search=p.locator('#dossierMemberSearch'),cards=p.locator('[data-dossier-card]:visible');
   const visible=()=>cards.evaluateAll(els=>els.map(x=>x.dataset.dossierCard));
   await search.fill('a甲');
   assert.deepEqual(await visible(),[seed.a]);
   assert.equal(await search.evaluate(el=>document.activeElement===el),true);
   await search.fill('验收教师 验收南街');
   assert.deepEqual(await visible(),[seed.a]);
   await search.fill('验收');
   await p.locator('[data-df=F]').click();
   assert.equal(await search.inputValue(),'验收');
   await p.locator('#dossierSortSelect').selectOption('age_desc');
   assert.deepEqual(await visible(),[seed.c,seed.a]);
   await p.locator(`[data-dossier-card="${seed.c}"] [data-profile-id]`).click();
   await p.locator('#btnCloseProfile').click();
   assert.deepEqual(await visible(),[seed.c,seed.a]);
   await search.fill('没有匹配的人物');
   assert.equal(await cards.count(),0);
   assert.equal(await p.locator('#dossierSearchEmpty').isVisible(),true);
   assert.match(await p.locator('#dossierSearchStatus').innerText(),/显示 0 位/);
   await p.locator('#dossierClearSearch').click();
   assert.equal(await search.inputValue(),'');
   assert.match(await p.locator('[data-df=F]').getAttribute('class'),/is-active/);
   assert.equal(await p.locator('.dossier-search-bar').evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'name, full-width normalization, job & district, filter/sort, profile and clear');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
