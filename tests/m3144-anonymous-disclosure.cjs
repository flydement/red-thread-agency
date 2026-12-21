'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9452/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0],a=m.male,b=m.female;
    for(const who of [a,b])Object.assign(who,{age:31,anonymousPreference:true});
    const c={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'qa-anon-other',age:28,status:'single',anonymousPreference:true};
    e.state.members=[c];e.state.marriages=[];e.state.dating=[{id:'qa-dating-anon144',male:a,female:b,affection:90}];
    N2.select(GameUI,a.id);N2.setEnergy(a.id,100);e.state.day=35;
    const begin=(...persons)=>AnonymousLedger.begin(e,persons.map(x=>x.id),'safe',{confirmedWilling:true});
    for(let i=0;i<3;i++){const r=begin(a,b);if(!r.ok)throw Error(r.msg);}
    const soloOptions=RelationshipDisclosure.list(e,a.id).options.filter(x=>x.kind==='anonymous').length;
    const noExposure=AnonymousLedger.settleExposure(e,{rng:()=>0});
    const group=begin(a,b,c);if(!group.ok)throw Error(group.msg);
    const qty=person=>RelationshipDisclosure.list(e,person.id).options.find(x=>x.kind==='anonymous')?.quantity;
    const datingCounts=[qty(a),qty(b)];
    e.state.dating=[];e.state.marriages=[{id:'qa-wedding-anon144',male:a,female:b,satisfaction:90}];
    const wed=begin(a,b);if(!wed.ok)throw Error(wed.msg);
    const marriedCounts=[qty(a),qty(b)];
    const raw=[a,b,c].map(x=>AnonymousLedger.countForPerson(e,x.id));
    N2.save();M3Marriage.open(GameUI);
    return {a:a.id,b:b.id,soloOptions,noExposure,datingCounts,marriedCounts,raw};
  });
  assert.deepEqual(ids.raw,[6,6,2]);assert.equal(ids.soloOptions,0);assert.equal(ids.noExposure,0);
  assert.deepEqual(ids.datingCounts,[1,1]);assert.deepEqual(ids.marriedCounts,[1,1]);
  assert.match(await p.locator('#m341Confession').innerText(),/匿名经历（1 次）/);
  await p.reload({waitUntil:'domcontentloaded'});
  const actual=await p.evaluate(({a,b})=>[AnonymousLedger.outsideCount(GameEngine,a,b),AnonymousLedger.outsideCount(GameEngine,b,a)],ids);
  assert.deepEqual(actual,[1,1]);
  await p.close();console.log('PASS',width,height,'formal pair excluded, third person counted, wedding and reload');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
