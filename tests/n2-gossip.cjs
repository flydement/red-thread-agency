'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9191',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const maker=(name,g)=>Object.assign(e.generateRandomCharacter('market',{gender:g,youngAdult:true,forceRandom:true}),{
      name,gender:g,age:32,status:'single',patience:80,needsParentConfirm:false
    });
    const a=maker('甲街坊','M'),b=maker('乙街坊','F'),x=maker('无关丙','M');
    e.state.members=[a,b,x];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
    e.state.secretFamilyRecords=[{id:'private_child_test',status:'born',parentIds:[b.id,x.id],exposed:false,child:{id:'child_test',nickname:'绝不能泄露的名字'}}];
    e.state.currentScene='market';
    N2.select(GameUI,a.id);N2.talk(b);GameUI.switchWorldView('scene','market');
    return [a.id,b.id,x.id,e.state.money];
  });
  await p.evaluate(()=>{
    const ui=GameUI;const npc=ui.world.entities.find(r=>r.type==='key_npc'&&r.id==='npc_chen');
    if(!npc)throw Error('Missing actual stall NPC');ui.handleWorldEntityClick(npc);
  });
  const el=s=>p.locator(s);
  assert.match(await el('#n2GossipVisit').innerText(),/卖鱼陈大姐/);
  assert.deepEqual(await el('#n2GossipTarget option').allTextContents(),['乙街坊（女 · 32 岁） · 单身']); // M3.101 person picker labels show gender, age and status
  await el('#n2GossipAsk').click();
  assert.match(await el('.n2-gossip-clue').innerText(),/未经证实/);
  assert.doesNotMatch(await el('#n2GossipVisit').innerText(),/绝不能泄露的名字/);
  assert.equal(await p.evaluate(id=>N2Gossip.notes(id).length,ids[0]),1);
  await el('#n2GossipAsk').click();assert.match(await el('#n2GossipFeedback').innerText(),/相同线索/);
  assert.equal(await p.evaluate(id=>N2Gossip.notes(id).length,ids[0]),1);
  assert.equal(await p.evaluate(id=>N2Gossip.notes(id).length,ids[2]),0);
  assert.equal(await p.evaluate(id=>N2Gossip.hear('invented',id,'family').ok,ids[1]),false);
  await el('[data-n2-gossip-subject]').click();
  assert.match(await el('#n2Conversation').innerText(),/与 乙街坊 聊天/);
  assert.equal(await p.evaluate(()=>GameEngine.state.secretFamilyRecords[0].exposed),false);
  await p.evaluate(()=>{
    GameEngine.state.day++;GameEngine.state.secretFamilyRecords[0].exposed=true;
    N2Gossip.open(GameUI,'npc_chen');
  });
  await el('#n2GossipAsk').click();
  assert.match(await el('.n2-gossip-clue').innerText(),/已公开的亲子往事/);
  assert.doesNotMatch(await el('#n2GossipVisit').innerText(),/绝不能泄露的名字/);
  assert.equal(await p.evaluate(()=>GameEngine.state.money),ids[3]);
  await p.reload({waitUntil:'domcontentloaded'});
  await el('#n2GossipNotebookButton').click();assert.equal(await el('.n2-gossip-clue').count(),2);
  assert.doesNotMatch(await el('#n2GossipNotebook').innerText(),/绝不能泄露的名字/);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'NPC route, unverified vs public, private detail protection, role scope and saved notes');
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
