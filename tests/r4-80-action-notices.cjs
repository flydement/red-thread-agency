'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:320,height:760}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{let a=GameEngine.state.members[0];N2.select(GameUI,a.id);M3Desk.open('town');});
  const milestone=page.locator('[data-town-action="claim-explore|visit5"]');
  assert(await milestone.isDisabled());
  assert.match(await milestone.locator('..').innerText(),/还差 [1-5] 个街区/);
  assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  await page.locator('[data-standard-modal-close]').click();
  const result=await page.evaluate(()=>{
   const e=GameEngine,oldSave=N2.save,oldScene=e.state.currentScene;
   const ui={world:{mode:'scene',rebuildEntities(){throw Error('failed refresh should not rebuild');}},renderAll(){throw Error('failed refresh should not render');},toast(msg){this.message=msg;}};
   try{
    e.state.currentScene='shop';
    const before=JSON.stringify(e.state),uid=e.uid;
    N2.save=()=>false;
    const a=N2Town.refresh(ui);
    const shop=[!a.ok,JSON.stringify(e.state)===before,uid===e.uid,/未写入/.test(ui.message)];
    e.state.currentScene='park';const parkBefore=JSON.stringify(e.state),parkUid=e.uid;
    const b=N2Town.refresh(ui);
    const park=[!b.ok,JSON.stringify(e.state)===parkBefore,parkUid===e.uid,/未写入/.test(ui.message)];
    return {shop,park};
   }finally{N2.save=oldSave;e.state.currentScene=oldScene;}
  });
  assert.deepEqual(result,{shop:[true,true,true,true],park:[true,true,true,true]});
  assert.deepEqual(errors,[]);
  console.log('PASS visible unmet requirements and street/tea-seat save rollback');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
