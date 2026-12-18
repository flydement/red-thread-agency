'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9040',{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');c.sandboxStory(e,'family');
    const [a,b]=e.state.marriages;
    for(const x of [a.male,a.female,b.male,b.female])x.age=31;
    const local=GAME_CONFIG.SCENES.market.district, remote=GAME_CONFIG.SCENES.teachers.district;
    a.male.district=a.female.district=local;b.male.district=b.female.district=remote;
    a.satisfaction=94;a.compatibility=95;a.female.relationshipConcern='auto';
    b.female.relationshipConcern='strict';
    const create=(m,area,name)=>{
      const person=e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true});
      Object.assign(person,{age:30,district:area,name});
      const row={id:'radio_test_'+name,lead:'male',person,state:'hidden',privateInvite:true,consent:{lead:true,partner:null,third:true},decisions:[]};
      m.outsideRelations=[row];return row;
    };
    create(a,local,'本地试验');create(b,remote,'外区试验');
    e.state.money=6500;
    const sc=GAME_CONFIG.SCENES.market;
    e.state.currentScene='market';
    const npc={type:'key_npc',keyNpc:sc.keyNpc,char:{id:sc.keyNpc.id,name:sc.keyNpc.name,age:45,gender:'F',appTier:2},x:120,y:150};
    GameUI.openEncounter(npc);
    Math.random=()=>.99;
   });
   const radio=p.locator('#encounterGossipRadio');
   assert.equal(await radio.count(),1);
   await radio.locator(':scope > summary').click();
   assert.match(await radio.innerText(),/全县播报|离婚/);
   await radio.locator('#radioBroadcast').click();
   assert.match(await radio.locator('#radioFeedback').innerText(),/本地试验.*关系下降/);
   assert.doesNotMatch(await radio.locator('#radioFeedback').innerText(),/外区试验/);
   await radio.locator('#radioBroadcast').click();
   assert.match(await radio.locator('#radioFeedback').innerText(),/没有新的.*未扣费/);
   const after=await p.evaluate(()=>{
    const e=GameEngine,[a,b]=e.state.marriages;
    return {money:e.state.money,local:a.outsideRelations[0].state,sat:a.satisfaction,remote:b.outsideRelations[0].state,
      log:e.state.eventLog[0].tag,record:GossipRadio.reports(e).length};
   });
   assert.deepEqual(after,{money:3500,local:'discovered',sat:79,remote:'hidden',log:'八卦电台',record:1});
   assert.equal(await radio.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload({waitUntil:'domcontentloaded'});
   const later=await p.evaluate(()=>{
    const e=GameEngine;
    const remote=e.state.marriages.find(m=>m.outsideRelations?.[0]?.person.name==='外区试验');
    e.state.currentScene='teachers';
    const out=GossipRadio.broadcast(e,'teachers',()=>.99);
    const stillMarried=e.state.marriages.includes(remote);
    if(!stillMarried||out.pending!==1)throw Error('radio must enqueue divorce choice');
    if(!MarriageReconciliation.resolve(e,remote.id,'divorce').ok)throw Error('radio divorce choice');
    const poor=GossipRadio.broadcast(e,'teachers',()=>0);
    const persisted=GossipRadio.reports(e);
    return {ok:out.ok,divorced:Number(stillMarried&&!e.state.marriages.includes(remote)),missing:!e.state.marriages.some(m=>m.id===remote.id),
      money:e.state.money,number:persisted.length,poor:poor.msg,local:persisted[1].story};
   });
   assert.deepEqual({ok:later.ok,divorced:later.divorced,missing:later.missing,money:later.money,number:later.number},
     {ok:true,divorced:1,missing:true,money:500,number:2});
   assert.match(later.poor,/不足/);assert.match(later.local,/本地试验/);
   const branch=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    c.sandboxStory(e,'family');
    const [m,n]=e.state.marriages;
    for(const x of [m.male,m.female,n.male,n.female])x.age=30;
    m.male.district=GAME_CONFIG.SCENES.market.district;
    m.female.relationshipConcern='easy';n.female.relationshipConcern='easy';
    n.outsideRelations=[];
    const affair={id:'radio_neighbor_fixture',status:'secret',participantIds:[m.male.id,n.male.id],
      originals:[m,n].map(pair=>({id:pair.male.id,spouseId:pair.female.id,marriageId:pair.id}))};
    e.state.neighborAffairs=[affair];
    e.state.currentScene='market';e.state.money=6000;
    const before=[m.satisfaction,n.satisfaction];
    const out=GossipRadio.broadcast(e,'market',()=>0);
    const legacy=e.generateRandomCharacter('market',{forceRandom:true,gender:'F',youngAdult:true});
    Object.assign(legacy,{age:30,relationshipHistory:[{kind:'unfaithful',id:'legacy_prior_affair'}]});
    e.state.members.push(legacy);
    const old=GossipRadio.broadcast(e,'market',()=>0);
    e.state.currentScene='shop';
    GameUI.handleWorldEntityClick({type:'staff',name:'前台小妹'});
    return {status:affair.status,before,after:[m.satisfaction,n.satisfaction],reported:out.msg,history:old.msg};
   });
   assert.equal(branch.status,'exposed');
   assert.deepEqual(branch.after,branch.before);
   assert.match(branch.reported,/秘密友邻.*没有影响/);
   assert.match(branch.history,/不忠记录.*没有影响/);
   assert.match(await p.locator('#encounterGossipRadio summary').first().innerText(),/八卦电台/);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'district boundary, no duplicate payment, relationship loss, exact divorce and reload');
  }
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
