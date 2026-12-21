'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9456/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
   await p.evaluate(()=>{
     let count=0;
     window.qaModal=(title='同一画面',resetScroll=false)=>{
       GameUI.openModal('<section id="qaRepeat"><h2>'+title+'</h2><div style="height:800px"></div><details id="qaFold"><summary>测试折叠</summary><button id="qaRepeatButton">继续</button><output>'+count+'</output></details><div style="height:800px"></div></section>','',{resetScroll});
       document.querySelector('#qaRepeatButton').onclick=()=>{++count;window.qaModal();document.querySelector('#modalSheet').scrollTop=0;};
     };
     qaModal();document.querySelector('#qaFold').open=true;document.querySelector('#qaRepeatButton').scrollIntoView({block:'center'});
   });
   const sheet=p.locator('#modalSheet'), top=await sheet.evaluate(e=>e.scrollTop);
   assert.ok(top>250);
   for(let n=1;n<=3;n++){
     await p.locator('#qaRepeatButton').click();
     assert.equal(await sheet.locator('output').innerText(),String(n));
     assert.ok(Math.abs(await sheet.evaluate(e=>e.scrollTop)-top)<=1);
   }
   await p.evaluate(()=>qaModal('另一画面'));
   assert.equal(await sheet.evaluate(e=>e.scrollTop),0);
   await p.evaluate(()=>{document.querySelector('#modalSheet').scrollTop=500;qaModal('另一画面',true);});
   assert.equal(await sheet.evaluate(e=>e.scrollTop),0);
   await p.evaluate(()=>{
     const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
     const person=(id,name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name,age:32,gender,status:'married',n2TalkPreference:true});
     const a=person('visitor','林晓薇','F'),b=person('visitorSpouse','叶文博','M'),c=person('hostMan','刘振华','M'),d=person('hostWoman','田中奈奈','F');
     e.state.members=[];e.state.dating=[];e.state.friends=[];
     e.state.marriages=[{id:'visitorHome',male:b,female:a,satisfaction:90},{id:'hostHome',male:c,female:d,satisfaction:90}];
     N2.select(GameUI,a.id);N2.recognize(c);N2Relations.family(GameUI,e.state.marriages[1]);
   });
   const rect=async sel=> p.locator(sel).boundingBox();
   const visit=await rect('#n2FamilyVisit'), left=await rect('[data-n2-family-talk=hostMan]'),right=await rect('[data-n2-family-talk=hostWoman]');
   assert.ok(visit&&left&&right);
   assert.ok(visit.width>1.8*left.width&&visit.y<left.y);
   assert.equal(left.y,right.y);
   assert.ok(Math.abs(left.width-right.width)<1);
   assert.equal(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await p.locator('[data-n2-family-talk=hostMan]').click();
   const tools=p.locator('#n2AdultRequests');
   assert.ok(await tools.count());
   const pair=await tools.locator('.county-choices').first().locator('button').all();
   assert.equal(pair.length,2);
   const [a,b]=await Promise.all(pair.map(q=>q.boundingBox()));
   assert.equal(a.y,b.y);assert.ok(Math.abs(a.height-b.height)<1);assert.ok(Math.abs(a.width-b.width)<1);
   assert.equal(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await p.close();console.log('PASS',width,height);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
