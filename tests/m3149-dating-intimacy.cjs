'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9463/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,gender,age:30,
      status:'single',anonymousPreference:true,n2TalkPreference:true,privateDailyTalkPreference:true,privateDailyIntimacyPreference:true,countyHouseholdPressure:false});
    const a=make('林晓薇','F'),b=make('叶文博','M'),c=make('未登记的街坊','M'),d=make('注册好友','M');
    e.state.members=[c,d];e.state.marriages=[];e.state.dating=[{id:'qa149-pair',male:b,female:a,affection:78}];
    e.state.friends=[{id:'qa149-friend',male:d,female:a}];e.state.platonicFriends=[];
    N2.select(GameUI,a.id);N2.setEnergy(a.id,100);N2.setEnergy(b.id,100);
    N2.save();N2Relations.open(GameUI,b);return {a:a.id,b:b.id,c:c.id,d:d.id};
  });
  const panel=p.locator('#n2RelationshipPanel');
  assert.equal(await panel.locator('#n2QuickAnonTogether').count(),0);
  const open=p.locator('#m3149DatingIntimacy'),form=p.locator('#m3149DatingForm'),checks=form.locator('[name=datingConsent]');
  await open.click();assert(await form.isVisible());await checks.first().check();assert(await form.locator('[type=submit]').isDisabled());
  await checks.last().check();await form.locator('[type=submit]').click();
  assert.match(await p.locator('#m3149DatingStatus').innerText(),/交往恩爱 \+1/);
  assert.equal(await p.locator('#m3149DatingCount').innerText(),'1');
  assert.equal(await p.locator('#m34PartnerInvite').count(),0);
  const state=await p.evaluate(({a,b,c,d})=>{
    const e=GameEngine,active=e.state.dating[0],options={confirmedWilling:true};
    const rows=ProfileActivityStats.forPerson(e,a).flatMap(g=>g.items);
    const scalars=rows.filter(r=>['dating-intimacy','spouse-intimacy'].includes(r.id)).map(r=>[r.label,r.count]);
    return {dating:PrivateHistory.datingCount(active),spouse:SpouseIntimacy.countFor(e,a),shared:String(M3Experience.summary(e,a).together),
      calls:[[a,b],[a,c,b],[a,d]].map(ids=>AnonymousLedger.begin(e,ids,'safe',options).ok),
      outsider:AnonymousLedger.compatibleGroup(e,[a,c]),anon:AnonymousLedger.countForPerson(e,a),mail:!!active.m34PartnerInvite,scalars};
  },ids);
  assert.deepEqual(state,{dating:1,spouse:0,shared:'1',calls:[false,false,false],outsider:true,anon:0,mail:false,
    scalars:[['交往恩爱次数',1],['夫妻恩爱次数',0]]});
  await p.evaluate(id=>N2Relations.open(GameUI,N2.lookup(id)),ids.d);
  assert.equal(await panel.locator('#n2QuickAnonTogether').count(),0);
  await p.evaluate(id=>N2Relations.open(GameUI,N2.lookup(id)),ids.c);
  assert(await panel.locator('#n2QuickAnonTogether').isVisible());
  await p.reload({waitUntil:'domcontentloaded'});
  assert.equal(await p.evaluate(()=>PrivateHistory.datingCount(GameEngine.state.dating[0])),1);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'inline dating count, spouse separate, registered anonymous pairs refused');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
