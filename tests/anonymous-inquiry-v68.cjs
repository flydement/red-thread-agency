const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8968');
   const f=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);
    const mk=(name,gender,extra={})=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
     name,gender,age:28,status:'single',marital:'未婚',isUnmarriedPregnant:false,childPlanPreference:null,anonymousPregnancyPreference:'ask',willingness:100,...extra
    });
    const man=mk('询问测试 男方','M'),refusal=mk('明确拒绝','F',{anonymousPregnancyPreference:false});
    s.members.push(man,refusal);s.money=9999;
    let woman;
    for(let i=0;i<24&&!woman;i++){
     const c=mk('等待答复','F');s.members.push(c);
     if(AnonymousLedger.askPregnancy(e,c.id).preview)woman=c;
    }
    if(!woman)throw Error('no affirmative test fixture');
    e.saveGame();GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
    return {woman:woman.id,man:man.id,refusal:refusal.id,day:s.day};
   });
   const picks=p.locator('[data-anonymous-person]');
   await picks.nth(0).selectOption(f.woman);
   await picks.nth(1).selectOption(f.man);
   const card=id=>p.locator('[data-anonymous-profile="'+id+'"]');
   await card(f.woman).click();
   const ask=p.locator('#profileAskAnonymousPregnancy'),ok=p.locator('#profileConfirmAnonymousPregnancy');
   const msg=p.locator('#profileAskAnonymousReply');
   assert.equal(await ok.count(),0);
   await ask.click();
   assert.match(await msg.textContent(),/愿意.*未记录.*未扣款/);
   const off=await p.evaluate(id=>{
    const e=GameEngine;return {out:AnonymousLedger.recordOwnPregnancyConsent(e,id),money:e.state.money};
   },f.woman);
   assert.match(off.out.msg,/未开启/);assert.equal(off.money,9999);
   await p.getByRole('button',{name:'返回匿名者台账',exact:true}).click();
   await p.locator('#openDebugBtn').click();
   const toggle=p.locator('#rtaPracticeAnonymousPaidConsent');
   assert.equal(await toggle.isChecked(),false);
   await toggle.check();
   assert.match(await p.locator('#rtaPracticeAnonymousPaidStatus').textContent(),/已开启/);
   await p.locator('#closeSbBtn').click();
   await card(f.woman).click();
   assert.equal(await ok.isEnabled(),true);
   await ok.click();
   assert.match(await msg.textContent(),/余额不足.*没有扣款/);
   const a=await ask.boundingBox(),c=await ok.boundingBox();
   assert.ok(Math.abs(a.y-c.y)<=1&&c.x>a.x);
   await ask.click();await ask.click();await ask.click();
   assert.match(await msg.textContent(),/表示愿意.*未扣款/);
   assert.equal(await ok.isEnabled(),true);
   const state=()=>p.evaluate(f=>{
    const e=GameEngine,s=e.state,person=s.members.find(x=>x.id===f.woman);
    return {money:s.money,answer:AnonymousLedger.preference(person),pending:s.anonymousPregnancies?.length||0,day:s.day,count:AnonymousLedger.countForPerson(e,f.woman)};
   },f);
   assert.deepEqual(await state(),{money:9999,answer:null,pending:0,day:f.day,count:0});
   await ok.click();
   assert.match(await msg.textContent(),/余额不足.*没有扣款/);
   assert.deepEqual(await state(),{money:9999,answer:null,pending:0,day:f.day,count:0});
   await p.evaluate(()=>{GameEngine.state.money=10000;});
   await ok.click();
   assert.match(await msg.textContent(),/本人同意.*已支付 ¥10,000.*未登记孕期/);
   assert.equal(await ok.isDisabled(),true);
   await ask.click();await ask.click();
   assert.match(await msg.textContent(),/本人同意/);
   assert.deepEqual(await state(),{money:0,answer:true,pending:0,day:f.day,count:0});
   await p.getByRole('button',{name:'返回匿名者台账',exact:true}).click();
   assert.equal(await picks.nth(0).inputValue(),f.woman);
   assert.match(await p.locator('#anonymousReplies').innerText(),/等待答复：本人同意/);
   await picks.nth(2).selectOption(f.refusal);
   await card(f.refusal).click();
   assert.match(await p.locator('#profileActingIdentity').textContent(),/当前操作身份：明确拒绝/);
   await ask.click();await ask.click();
   assert.match(await msg.textContent(),/本人不同意/);
   assert.equal(await ok.isEnabled(),true);
   await p.evaluate(()=>{GameEngine.state.money=10000;});
   await ok.click();
   assert.match(await msg.textContent(),/本人同意.*支付 ¥10,000/);
   assert.equal(await p.evaluate(id=>AnonymousLedger.preference(GameEngine.state.members.find(c=>c.id===id)),f.refusal),true);
   await p.reload();
   assert.deepEqual(await state(),{money:0,answer:true,pending:0,day:f.day,count:0});
   await p.locator('#openDebugBtn').click();
   assert.equal(await toggle.isChecked(),true);
   await toggle.uncheck();
   assert.match(await p.locator('#rtaPracticeAnonymousPaidStatus').textContent(),/已关闭/);
   await p.reload();
   await p.locator('#openDebugBtn').click();
   assert.equal(await toggle.isChecked(),false);
   assert.deepEqual(await state(),{money:0,answer:true,pending:0,day:f.day,count:0});
   assert.deepEqual(errors,[]);
   console.log(`PASS ${width}×${height}: adjacent inquiry and confirm; refusal, funds, one-time fee, repeated inquiries, save/reload`);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
