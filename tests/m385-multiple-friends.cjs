'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8924/M3/',{waitUntil:'domcontentloaded'});
   const first=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),id,name:'顾客'+id,gender,age:29,status:'single',orientation:'bisexual',orientationChosen:false,anonymousFriendPreference:true,preferInternational:false});
    const [a,b,c,d,f]=['a','b','c','d','f'].map(id=>make('m385-'+id,id==='a'?'M':'F'));
    e.state.members=[a,b,c,d,f];e.state.friends=[];e.state.marriages=[];e.state.dating=[];
    N2.select(GameUI,a.id);
    const first=e.addFriendPair(a.id,b.id,{familiarity:70});
    if(!first.ok)throw Error(first.msg);
    if(!e.addFriendPair(a.id,f.id,{familiarity:65}).ok)throw Error('Cannot form a second friendship');
    if(e.addFriendPair(f.id,a.id).ok)throw Error('Duplicate reverse pair');
    // Two entries from an older save that could not enter the ordinary list together.
    e.state.platonicFriends=[{ids:[a.id,c.id],familiarity:59,compatibility:65},{ids:[a.id,d.id],familiarity:63,compatibility:57}];
    e.saveGame();GameUI.manageSubTab='friends';GameUI.setTab('manage');
    return first.friend.id;
   });
   const row=person=>page.locator('[data-friend-card]').filter({has:page.locator('[data-n2-profile="m385-'+person+'"]')});
   assert.equal(await page.locator('[data-friend-card]').count(),4);
   assert.match(await row('c').innerText(),/59/);
   await page.locator('[data-n2-freturn="'+first+'"]').click();
   assert.equal(await page.locator('[data-friend-card]').count(),3);
   assert.equal(await row('b').count(),0);
   const current=()=>page.evaluate(()=>{
    const e=GameEngine,s=e.state;
    const other=r=>[r.male.id,r.female.id].find(id=>id!=='m385-a');
    return {friends:s.friends.map(other).sort(),dating:s.dating.map(other),members:s.members.map(p=>p.id).sort(),pending:s.platonicFriends.length};
   });
   assert.deepEqual(await current(),{friends:['m385-c','m385-d','m385-f'],dating:[],members:['m385-b'],pending:0});
   const btn=row('c').locator('[data-n2-fdating]');
   assert.equal(await btn.isEnabled(),true);
   await btn.click();
   assert.deepEqual(await current(),{friends:['m385-d','m385-f'],dating:['m385-c'],members:['m385-b'],pending:0});
   assert.equal(await row('d').locator('[data-n2-fdating]').isEnabled(),false);
   assert.match(await row('d').innerText(),/已有正式交往/);
   await page.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await current(),{friends:['m385-d','m385-f'],dating:['m385-c'],members:['m385-b'],pending:0});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'ordinary and saved friend rows, remove one only, advance chosen pair, reload');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
