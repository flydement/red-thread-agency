'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9478/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:31,status:'single',job:'教师'});
   const a=mk('主角','F'),b=mk('对方','M');e.state.members=[a,b];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);N2.gainRapport(b.id,25);
   N2.profile(a.id).preferred3111=['hand'];
   N2.profile(a.id).personalBalance=20000;
   N2Conversation.open(GameUI,b);
  });
  const panel=p.locator('#n2PrivacyPanel'),cards=panel.locator('.m3127-privacy-card');
  const pairs=await cards.locator('.m3127-dialogue-actions').evaluateAll(sections=>sections.map(el=>{
   const [a,b]=[...el.children].map(x=>x.getBoundingClientRect());
   return [a.width,b.width,a.height,b.height,a.top,b.top,a.right,b.left];
  }));
  assert(pairs.length>=3);
  assert(pairs.every(([aw,bw,ah,bh,at,bt,ar,bl])=>Math.abs(aw-bw)<2&&ah>=44&&ah===bh&&at===bt&&ar<=bl));
  const paid=cards.last().locator('button[data-n2-force]');
  await paid.click();
  assert.match(await cards.last().innerText(),/已坦白/);
  const fields=cards.last().locator('.m3127-dialogue-fields>div');
  assert(await fields.count()>=2);
  const aligned=await fields.evaluateAll(rows=>rows.every(el=>{
   const dt=el.querySelector('dt').getBoundingClientRect(),dd=el.querySelector('dd')?.getBoundingClientRect();
   return !dd||(innerWidth<=500?dd.top>=dt.bottom-1:dd.left>=dt.right-1);
  }));
  assert(aligned);
  await p.locator('#n2VoluntaryDisclosure>summary').click();
  assert(await p.locator('[data-m3120-offer=boundaries]').isVisible());
  assert(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1);});
