const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,1280]){
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:width===320});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const state=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');e.state.level=3;e.state.money=6000;e.state.skills.planning=2;
    e.state.scenes.old_town_lane.familiarity=65;e.state.scenes.park.familiarity=0;e.state.weather='sunny';
    GameUI.showCountyTab('agenda');
    return {money:e.state.money};
   });
   await p.locator('[data-county-program="skillswap"]').click();
   assert.match(await p.locator('#county-agenda .county-plan').first().innerText(),/邻里技能互助夜/);
   const settled=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,b=c.data(e.state),math=Math.random;
    e.state.day=b.program.day;Math.random=()=>.5;
    try{c.settle(e);}finally{Math.random=math;}
    GameUI.renderAll();
    return b.programLog[0];
   });
   assert.ok(settled.count>=6);
   const volunteer=p.locator('[data-task="volunteer"]');
   assert.equal(await volunteer.count(),1);
   await volunteer.click();
   assert.match(await p.locator('#countyVolunteerCredits').innerText(),/剩余 2 场/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),state.money+settled.net-60);
   assert.equal(await volunteer.count(),0);
   assert.equal(await p.locator('#county-agenda').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload({waitUntil:'domcontentloaded'});
   const final=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,s=e.state,b=c.data(s),draft={price:'regular',promo:'board'};
    const park=c.programs.find(x=>x.id==='park'),skills=c.programs.find(x=>x.id==='skillswap');
    const normal=c.forecast(e,park,{...draft,volunteer:false},false);
    const boosted=c.forecast(e,park,draft,false);
    if(boosted.turnout-normal.turnout!==2||c.forecast(e,skills,draft,false).volunteer)throw Error('wrong forecast');
    if(c.followupsFor({pid:'park',count:10}).some(x=>x.id==='volunteer')||c.followupsFor({pid:'skillswap',count:5}).some(x=>x.id==='volunteer'))throw Error('wrong followup eligibility');
    s.day=b.lastAgenda+7;
    if(!c.plan(e,'park',draft).ok||!b.program.volunteer||!c.cancel(e).ok||c.volunteerCredits(e)!==2)throw Error('cancellation consumed volunteer credit');
    const attendance=[];
    for(let i=0;i<3;i++){
      s.day=b.lastAgenda+7;
      if(!c.plan(e,'park',draft).ok)throw Error('booking failed');
      s.day=b.program.day;
      const planned=c.forecast(e,park,b.program,false).turnout;
      const orig=Math.random;Math.random=()=>.5;
      try{c.settle(e);}finally{Math.random=orig;}
      if(b.programLog[0].count!==planned)throw Error('settlement differs from forecast');
      attendance.push([b.programLog[0].volunteer,c.volunteerCredits(e)]);
    }
    return {attendance,normal:normal.turnout,boosted:boosted.turnout};
   });
   assert.deepEqual(final.attendance,[[true,1],[true,0],[false,0]]);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'settlement, unique followup, reload, cancel, two boosts and expiry');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
