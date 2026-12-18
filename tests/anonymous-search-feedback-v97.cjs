'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   await p.route('https://fonts.googleapis.com/**',route=>route.abort());
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9018',{waitUntil:'domcontentloaded'});
   const roster=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const create=(name,gender,age)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{name,gender,age,status:'single',marital:'未婚'});
    const a=create('独有甲测试','F',27),b=create('独有乙测试','M',31),c=create('独有未成年测试','M',17);
    e.state.members.push(a,b,c);e.saveGame();GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
    return [a.id,b.id,c.id];
   });
   const picks=p.locator('[data-anonymous-person]'), query=p.locator('[data-anonymous-query]');
   const opt=(slot,id)=>picks.nth(slot).locator('option[value="'+id+'"]');
   const status=p.locator('[data-anonymous-match-count]');
   assert.equal(await opt(0,roster[2]).count(),0);
   await query.fill('独有甲 女 ２７岁');
   assert.match(await status.innerText(),/找到 1 位/);
   assert.equal(await opt(0,roster[1]).evaluate(o=>o.hidden),true);
   await picks.nth(0).selectOption(roster[0]);
   await query.fill('独有乙 单身');
   assert.equal(await opt(0,roster[0]).evaluate(o=>o.hidden),false,'selected pick survives search');
   await p.locator('[data-anonymous-filter=married]').click();
   assert.match(await status.innerText(),/没有符合条件/);
   await p.locator('[data-anonymous-filter=single]').click();
   assert.match(await status.innerText(),/找到 1 位/);
   await picks.nth(1).selectOption(roster[1]);
   assert.deepEqual(await picks.evaluateAll(rows=>rows.slice(0,2).map(r=>r.value)),roster.slice(0,2));
   await p.locator('#anonymousWilling').check();
   await p.evaluate(()=>{
    let draws=[0.01,0.99];
    const original=Math.random;
    Math.random=()=>draws.shift()??original();
   });
   await p.locator('[data-anonymous-mode=safe]').click();
   const results=p.locator('#anonymousReactions');
   assert.equal(await results.isVisible(),true);
   assert.equal(await results.locator('ol li').count(),2);
   assert.match(await results.locator('li').nth(0).innerText(),/愉快/);
   assert.match(await results.locator('li').nth(1).innerText(),/不太自在/);
   for(const id of roster)assert.equal((await results.innerHTML()).includes(id),false);
   assert.equal((await results.innerText()).includes('独有'),false);
   const saved=await p.evaluate(()=>JSON.stringify(Object.values(localStorage)));
   assert.equal(saved.includes('比预想中聊得更投缘'),false);
   assert.equal(saved.includes('话题没有聊到一起'),false);
   assert.equal(await p.locator('#pane-manage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,height,'combined search, selection survives filtering, anonymous transient individual feedback');
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
