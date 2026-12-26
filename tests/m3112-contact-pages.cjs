'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
 const p=await browser.newPage({viewport:{width,height}});
 await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><div id="deskBody"></div>');
 await p.addStyleTag({path:path.join(__dirname,'../styles-m3109-life-plan.css')});
 await p.evaluate(()=>{
  const mk=(i)=>({id:'p'+i,age:25,name:'测试'+i,job:i===7?'工程师':'会计',gender:'F'}), a=mk(0);
  const people=Array.from({length:13},(_,i)=>mk(i+1)),scene={id:'park',name:'江边'},host=mk(-1);
  window.GameEngine={state:{marriages:[],dating:[],friends:[]}};
  window.N2={actor:()=>a,withDirectory:fn=>fn(),profile:()=>({}),isFavorite:()=>false,known:id=>id==='p13',status:()=>'',rapport:()=>42,lookup:id=>people.find(q=>q.id===id),
   openPeerProfile(ui,q){window.profileClicked=q.id;},contact(ui,q){window.chatClicked=q.id;}};
  window.N2Town={scene:()=>scene,host:()=>host,read:()=>({}),nearby:()=>[],job:p=>p.job};
  window.PortraitEngine={renderPortraitSVG:()=>'<svg width="36" height="36"></svg>'};
  window.familyFixture=()=>{const root=document.getElementById('deskBody'),ui={escapeAttr:String};root.innerHTML=N2Desk.families(ui,a,people.slice(0,7).map((x,i)=>({id:'f'+i,male:x,female:people[(i+7)%people.length]})));N2Desk.bind(ui,root,a);};
  window.renderContacts=()=>{const root=document.getElementById('deskBody'),ui={escapeAttr:String,world:{entities:[]}};
   root.innerHTML=N2Desk.contacts(ui,a,people);N2Desk.bind(ui,root,a);};
 });
 await p.addScriptTag({path:path.join(__dirname,'../js/n2Desk.js')});
 await p.evaluate(()=>renderContacts());
 const cards=p.locator('#n2ContactResults .n2-person-card');
 const page=p.locator('#n2ContactPage');
 assert.equal(await cards.count(),6);
 await p.getByRole('button',{name:'下一页'}).click();assert.match(await page.innerText(),/2 \/3|2 \/ 3/);
 await p.evaluate(()=>renderContacts());assert.match(await page.innerText(),/2 \/3|2 \/ 3/);
 await cards.first().locator('[data-n2-profile]').click();assert.equal(await p.evaluate(()=>profileClicked),'p7');
 await p.locator('#n2ContactResults [data-n2-person]:visible').first().click();assert.equal(await p.evaluate(()=>chatClicked),'p7');
 await p.locator('#n2FindPerson').fill('工程师');assert.equal(await cards.count(),1);assert.match(await cards.first().innerText(),/测试7/);
 await p.locator('#n2FindPerson').fill('陌生的文字');assert.equal(await cards.count(),0);assert(await p.locator('#n2ContactsEmpty').isVisible());
 await p.locator('#n2FindPerson').fill('');await p.locator('#n2ContactScope').selectOption('known');assert.match(await cards.first().innerText(),/测试13/);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.evaluate(()=>familyFixture());
 const group=p.locator('[data-family-page-item]:visible');assert.equal(await group.count(),6);
 await p.locator('#n2FamilyPager [data-family-step="1"]').click();assert.equal(await group.count(),1);
 await p.locator('#n2FamilySearch').fill('测试7');assert.equal(await group.count(),1);assert.match(await group.first().innerText(),/测试7/);
 await p.close();console.log('PASS',width,height);
}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
