'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9483/M3/',{waitUntil:'domcontentloaded'});
  const data=await page.evaluate(async()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(gender,faith)=>e.generateRandomCharacter('intl_district',{gender,forceRandom:true,forceInternational:true,
      youngAdult:true,ethnicityTag:'南亚',faith});
    const f=make('F','印度教'),m=make('M','佛教');
    e.state.members=[f,m];e.state.friends=[];e.state.marriages=[];e.state.dating=[];
    N2.select(GameUI,f.id);N2.save();
    const rows=await Promise.all([f,m].map(async a=>{
      const all=PortraitEngine.getTemplatesByGender(a.gender,a),picked=PortraitEngine.resolveLook(a).templateId;
      const urls=await Promise.all(all.map(async id=>PortraitEngine.loadExactPortrait(
        {...a,look:{...a.look,templateId:id,_v2Resolved:true,_manualLocked:true}},id,{retry:true})));
      return {gender:a.gender,all,picked,nationality:a.nationality,faith:a.faith,actual:urls.every(x=>typeof x==='string'&&x.length>100)};
    }));
    const local=Array.from({length:100},(_,i)=>M390Culture.roll(false,()=>i/100)),counts={};
    for(const faith of local)counts[faith]=(counts[faith]||0)+1;
    PrivateHistory.recordMany(e,[f,m],{activity:'hotel'});
    const by=M386ExperienceDetails.report(e,f.id,M3Experience.summary(e,f.id).total).backgrounds;
    N2.save();N2.openOwnProfile(GameUI);
    return {ids:[f.id,m.id],rows,counts,india:Number(by.india),explicit:e.generateRandomCharacter('campus',{gender:'F',faith:'道教'}).faith};
  });
  assert.equal(data.india,1);
  assert.equal(data.explicit,'道教');
  assert.equal(data.counts['无宗教信仰'],82);
  assert.equal(data.counts['佛教'],8);assert.equal(data.counts['道教'],5);assert.equal(data.counts['印度教'],1);
  for(const [i,r] of data.rows.entries()){
    assert.equal(r.nationality,'印度');assert.equal(r.faith,['印度教','佛教'][i]);
    // A5.6 (b43bd30) added studio India portraits (16 female, 24 male) alongside the two M3.89 ones per gender.
    const g=r.gender.toLowerCase();
    assert.equal(r.all.length,g==='f'?18:26);
    assert.equal(r.all.filter(x=>x.startsWith(g+'_m390_india')).length,2);
    assert(r.all.every(x=>x.startsWith(g+'_m390_india')||x.startsWith(g+'_a56_'+g+'_india_')));
    assert(r.all.includes(r.picked));assert.equal(r.actual,true);
  }
  await page.locator('#n2OwnGoSettings').click();
  await page.locator('#m390FaithFold > summary').click();
  await page.locator('#m390FaithChoice').selectOption('道教');
  await page.locator('#m390FaithSave').click();
  assert.match(await page.locator('#m390FaithStatus').innerText(),/已保存/);
  await page.locator('#n2SettingsProfile').click();
  assert.match(await page.locator('#m390CurrentFaith').innerText(),/道教/);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await page.evaluate(([a,b])=>[N2.lookup(a).faith,N2.lookup(b).faith],data.ids),['道教','佛教']);
  assert.deepEqual(errors,[]);
  await page.close();console.log('PASS',width,height,'India generation and all four art cells, local weights, own faith save and stats');
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
