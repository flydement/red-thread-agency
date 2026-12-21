'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9480/',{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),
      id:'bath-demo',name:'澡堂测试',age:31,gender:'F',status:'single'};
    e.state.members=[a];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    N2.select(GameUI,a.id);
    const profile=N2.profile(a.id);
    profile.health174={overall:62,parts:{pelvis:0},cleanliness:{overall:47,parts:{hands:12,pelvis:3}},
      conditions:{stage_pelvic_injury:true}};
    N2.setEnergy(a.id,77);N2.save();
    document.querySelector('#n2CommerceStreet').click();
   });
   const store=p.locator('[data-n2-street=bathhouse]');assert.match(await store.innerText(),/东北澡堂子/);
   assert.ok(await store.locator('canvas').evaluate(c=>{
     const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
     return data[3]>0&&SceneArt.getBakedScene('n2_shopping').width>=1792;
   }));
   await store.click();
   const wash=p.locator('[data-n2-street=bath-wash]');assert.equal(await wash.count(),1);
   assert.match(await p.locator('#n2StreetPanel').innerText(),/47\/100/);
   const get=()=>p.evaluate(()=>{
    const id=N2.actor().id,h=M3174ProfileHealth.read(GameEngine,id),raw=N2.profile(id).health174;
    return [h.overall,h.overallCleanliness,h.parts.find(x=>x.id==='pelvis').value,
      h.parts.find(x=>x.id==='hands').cleanliness,N2.getEnergy(id),raw.conditions.stage_pelvic_injury,N2.balance(id,'personal')];
   });
   const before=await get();await wash.click();
   assert.deepEqual(await get(),[62,100,0,100,77,true,before.at(-1)]);
   assert.equal(await wash.count(),0);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await get(),[62,100,0,100,77,true,before.at(-1)]);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS bathhouse storefront, washing, persistence and no health changes',width,height);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
