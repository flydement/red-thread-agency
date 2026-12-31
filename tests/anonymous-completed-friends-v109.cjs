'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}), errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9041',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const create=(name,gender,extra={})=>{
      const x=Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
        {name,age:30,gender,status:'single',needsParentConfirm:false,anonymousPreference:true,
          orientation:'hetero',marital:'未婚',...extra});
      e.state.members.push(x);return x.id;
    };
    const a=create('高契合甲','M'),b=create('选定乙','F'),c=create('低契合丙','M'),d=create('拒绝好友丁','M',{anonymousFriendPreference:false}),f=create('其他戊','F');
    const original=e.computeInitialCompatibility.bind(e);
    e.computeInitialCompatibility=(x,y,...args)=>{
      const ids=[x.id,y.id];
      if(ids.includes(b)&&ids.includes(a))return 88;
      if(ids.includes(b)&&ids.includes(c))return 79;
      if(ids.includes(b)&&ids.includes(d)||ids.includes(a)&&ids.includes(f))return 96;
      return original(x,y,...args);
    };
    GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
    return {a,b,c,d,f,money:e.state.money};
   });
   const picks=p.locator('[data-anonymous-person]');
   for(const [i,k] of ['a','b','c','d','f'].entries())await picks.nth(i).selectOption(seed[k]);
   await p.locator(`[data-anonymous-lead="${seed.b}"]`).click();
   await p.locator(`[data-anonymous-lead="${seed.a}"]`).click();
   const box=p.locator('#anonymousCompletedFriends');
   assert.equal(await box.isVisible(),false);
   await p.locator('#anonymousWilling').check();
   await p.locator('[data-anonymous-mode=safe]').click();
   assert.equal(await box.isVisible(),true);
   const buttons=box.locator('[data-anonymous-completed-friend]');
   // M3.129 (9ee3c68) dropped the 80 compatibility threshold: every eligible pair with the selected target is offered,
   // sorted by compatibility; people who refuse friendship and pairs without the target stay excluded.
   const labels=await buttons.allInnerTexts();
   assert.equal(labels.length,3,'every eligible pair involving the selected target');
   assert.ok(labels.every(t=>/选定乙/.test(t)),'only pairs with the selected target');
   assert.ok(labels.every(t=>!/拒绝好友丁/.test(t)),'refusing person excluded');
   assert.match(labels[0],/高契合甲.*选定乙.*88/);
   assert.match(labels[1],/低契合丙.*选定乙.*79/);
   assert.match(await box.innerText(),/不要求契合度/);
   const pairExists=()=>p.evaluate(({a,b})=>GameEngine.state.friends.some(r=>[r.male.id,r.female.id].includes(a)&&[r.male.id,r.female.id].includes(b)),seed);
   assert.equal(await pairExists(),false);
   await buttons.first().click();
   assert.equal(await pairExists(),true);
   assert.equal(await buttons.count(),2);
   assert.ok((await buttons.allInnerTexts()).every(t=>!/高契合甲/.test(t)),'added pair is no longer offered');
   assert.match(await box.locator('#anonymousFriendResult').innerText(),/选定乙已加入双方的朋友台账/);
   assert.equal(await p.locator('#anonymousReactions ol li').count(),5);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),seed.money);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal(await pairExists(),true);
   assert.equal(await box.isVisible(),false);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'target only, sorted by compatibility, no rapport or fee, standard friend, reload');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
