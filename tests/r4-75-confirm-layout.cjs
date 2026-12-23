'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.GameUI?.confirmDialog&&window.GameEngine?.state);
  const dialog=p.locator('#r4ConfirmDialog');
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{window.testResult=GameUI.confirmDialog({title:'健康风险提示',message:'本次操作已停止，请调整安排。',tone:'warn',dismissOnly:true,cancelLabel:'返回调整',
    groups:[{title:'测试人物甲',rows:Array.from({length:10},(_,i)=>({label:'项目 '+i,before:100,after:i?15:0}))},{title:'测试人物乙 <安全文本>',rows:[{label:'另一项',before:100,after:0}]}]});});
   assert.equal(await dialog.locator('details').count(),2);
   assert.equal(await dialog.locator('[data-r4-ok]').count(),0);
   assert.match(await dialog.locator('summary').nth(1).innerText(),/归零/);
   assert.match(await dialog.locator('summary').nth(1).innerText(),/<安全文本>/);
   assert.equal(await dialog.locator('details').nth(0).evaluate(x=>x.open),true);
   assert.equal(await dialog.locator('details').nth(1).evaluate(x=>x.open),false);
   await dialog.locator('summary').nth(1).click();
   assert(await dialog.evaluate(el=>{
    const b=el.getBoundingClientRect(),footer=el.querySelector('footer').getBoundingClientRect(),body=el.querySelector('.r4-confirm-body');
    return b.width<=innerWidth&&b.height<=innerHeight&&el.scrollWidth<=el.clientWidth+2&&body.scrollWidth<=body.clientWidth+2&&footer.bottom<=innerHeight&&footer.height>=44;
   }),width+' layout');
   await dialog.locator('[data-r4-cancel]').click();assert.equal(await p.evaluate(()=>window.testResult),false);
   console.log('PASS themed confirmation layout',width,height);
  }
  // Projected-zero risk notice warns, does not block, and does not mutate the save by itself.
  const out=await p.evaluate(()=>{
    const eng=GameEngine,person={id:'r4-layout-fixture',name:'测试人物'},plans=[[person,{overall:{health:100,clean:0},parts:{hands:{health:90,clean:0}}}]];
    const before=JSON.stringify(eng.state),warning=M3174ProfileHealth.checkWear(eng,plans,{confirmLow:true});
    const d=document.getElementById('r4ConfirmDialog'),warned=d?.open&&!d.querySelector('[data-r4-ok]')&&/归零/.test(d.innerText);
    d?.querySelector('[data-r4-cancel]')?.click();
    return [warning,Boolean(warned),JSON.stringify(eng.state)===before];
  });
  assert.deepEqual(out,['',true,true]);assert.deepEqual(errors,[]);
  console.log('PASS projected-zero risk notice warns without blocking or mutating the save');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
