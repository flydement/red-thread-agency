'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9500/',{waitUntil:'domcontentloaded'});
   const first=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.compatibility=80;m.satisfaction=70;
    for(const q of [m.male,m.female]){q.age=30;q.countyHouseholdPressure=false;}
    m.spouseIntimacyPrefs={male:'yes',female:'yes'};N2.select(GameUI,m.male.id);N2.setEnergy(m.male.id,80);N2.save();
    GameUI.openModal('<section id="m3186TestModal">结算测试</section>');
    return SpouseIntimacy.act(e,m.id,m.male.id,'safe');
   });
   assert(first.ok);
   const receipt=p.locator('#m3186Settlement');
   assert.match(await receipt.innerText(),/获得[\s\S]*互动记录[\s\S]*\+1 次/);
   assert.match(await receipt.innerText(),/消耗[\s\S]*精力[\s\S]*−5 点/);
   assert.match(await receipt.innerText(),/婚姻满意度[\s\S]*\+2 点/);
   assert(await receipt.evaluate(el=>el.scrollWidth<=el.clientWidth));
   await receipt.getByRole('button',{name:'收起'}).click();
   const shows=await p.evaluate(()=>{
     const e=GameEngine,star={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),id:'settle-star',name:'演员',age:29,job:'脱衣舞女',status:'single'};
     const guest={...e.generateRandomCharacter('park',{gender:'M',forceRandom:true,youngAdult:true}),id:'settle-guest',name:'观众',age:30,job:'医生',status:'single'};
     e.state.members.push(star,guest);
     e.state.currentScene='nightclub';e.state.period=2;N2.select(GameUI,guest.id);e.state.currentScene='nightclub';
     Object.assign(N2.profile(guest.id),{personalBalance:10000});Object.assign(N2.profile(star.id),{personalBalance:10000,theatrePrograms395:['strip_dance']});
     const input=()=>({stamp:{day:e.state.day,id:guest.id,serial:e.state.m394Theatre?.serial??0,venue:'nightclub'},
       mode:'watch',programs:['strip_dance'],lead:star.id,join:false,confirmed:[star.id,guest.id]});
     window.settlementShow=input;
     N2.save();
     const save=N2.save;N2.save=()=>false;
     const failed=M394Theatre.finish(input());
     N2.save=save;
     return {failed:failed.ok,wallet:N2.balance(guest.id,'personal')};
   });
   assert.deepEqual(shows,{failed:false,wallet:10000});
   assert.equal(await receipt.count(),0);
   const bought=await p.evaluate(()=>M394Theatre.finish(window.settlementShow()));
   assert(bought.ok,JSON.stringify(bought));
   assert.match(await receipt.innerText(),/小剧场结算[\s\S]*观演记录[\s\S]*\+1 场/);
   assert.match(await receipt.innerText(),/消耗[\s\S]*个人钱包[\s\S]*−¥500/);
   assert.doesNotMatch(await receipt.innerText(),/精力|到账/);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS showing saved gains/costs, no failed settlement, viewport',width,height);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
