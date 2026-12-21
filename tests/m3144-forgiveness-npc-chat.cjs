'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9451/',{waitUntil:'domcontentloaded'});
  const seed=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0],a=m.male,b=m.female;
    a.age=b.age=32;m.satisfaction=76;e.state.day=31;
    const row={kind:'outside',incident:'qa-incoming',pairId:m.id,actorId:b.id,partnerId:a.id,quantity:1,day:20,forgiven:false,separated:false};
    e.state.relationshipDisclosures=[row,...Array.from({length:5},(_,i)=>({...row,incident:'qa-sent'+i,actorId:a.id,partnerId:b.id,forgiven:true,day:21+i})),
       {...row,incident:'qa-ended',separated:true,day:28},{...row,incident:'qa-ex',pairId:'previous-pair',day:29}];
    N2.select(GameUI,b.id);const authorBlocked=RelationshipDisclosure.forgive(e,a.id,row).ok;
    N2.select(GameUI,a.id);const oldEligible=RelationshipDisclosure.canForgive(e,a.id,e.state.relationshipDisclosures.at(-1));
    N2.save();M3Marriage.open(GameUI);return {a:a.id,b:b.id,authorBlocked,oldEligible};
  });
  assert.equal(seed.authorBlocked,false);assert.equal(seed.oldEligible,true);
  const log=p.locator('#m3144ConfessionHistory');await log.locator('summary').click();
  const give=log.locator('[data-m3144-forgive]');assert.equal(await give.count(),2);
  await give.last().click();
  assert.match(await log.locator('li').last().innerText(),/已经原谅/);
  assert.match(await log.locator('#m3144ForgivenessResult').innerText(),/不扣费/);
  assert.equal(await give.count(),1);
  assert(await log.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  assert.deepEqual(await p.evaluate(()=>{
    const e=GameEngine,r=e.state.relationshipDisclosures[0];
    return [r.forgiven,r.forgivenDay144,e.state.marriages[0].satisfaction,RelationshipDisclosure.forgive(e,N2.actor().id,r).ok];
  }),[true,31,76,false]);
  await p.evaluate(()=>{const e=GameEngine,m=e.state.marriages[0];e.state.members.push({...m.male,status:'single'},{...m.female,status:'single'});e.state.marriages=[];M3Marriage.open(GameUI);});
  if(!await log.evaluate(el=>el.open))await log.locator('summary').click();
  assert.equal(await give.count(),1);await give.click();
  assert.deepEqual(await p.evaluate(()=>[GameEngine.state.marriages.length,GameEngine.state.dating.length,GameEngine.state.relationshipDisclosures.at(-1).forgiven]),[0,0,true]);
  await p.evaluate(()=>{GameUI.closeModal();N2Town.travel('park');GameUI.renderAll();N2Gossip.open(GameUI,N2Town.host().id);});
  const chat=p.locator('[data-n2-local=chat]');
  await chat.click();await chat.click();
  assert.equal(await p.evaluate(()=>N2Town.read('park').favor),10);
  await p.locator('#n2GossipClose').click();
  await p.locator('#n2UnspokenSecretsBtn').click();
  await p.getByRole('button',{name:/交流王者/}).click();
  await p.evaluate(()=>N2Gossip.open(GameUI,N2Town.host().id));
  await chat.click();await chat.click();assert.equal(await p.evaluate(()=>N2Town.read('park').favor),30);
  for(let i=0;i<8;i++)await chat.click();
  assert.equal(await p.evaluate(()=>N2Town.read('park').favor),100);
  assert.match(await chat.innerText(),/好感已满/);
  await p.evaluate(()=>{N2Town.travel('shop');GameEngine.state.staff=['receptionist'];GameUI.renderAll();N2Gossip.open(GameUI,'npc_xiaomei');});
  const front=p.locator('#m3144ReceptionChat');
  await front.click();await front.click();assert.match(await front.innerText(),/好感 \+10/);
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await p.evaluate(()=>[GameEngine.state.relationshipDisclosures[0].forgiven,N2Town.read('park').favor,N2.profile(N2.actor().id).receptionFavor144]),[true,100,20]);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'recipient-only forgiveness, preserved relationship, repeat NPC favour, cap and reload');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
