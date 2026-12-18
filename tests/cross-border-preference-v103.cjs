'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9030',{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,h=HouseholdRelations;e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'international');
    const m=e.state.marriages[0],ids=[m.male.id,m.female.id];
    const out=e.adviseDivorce(m.id);if(!out.ok)throw Error(out.msg);
    const [man,woman]=ids.map(id=>e.state.members.find(x=>x.id===id));
    Object.assign(woman,{privateCompanionPreference:true,privateCompanionIntimacyPreference:true,orientation:'hetero',mainTrait:'honest',willingness:55});
    const mk=(gender,name)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true}),{
     gender,name,age:32,status:'single',orientation:'hetero',needsParentConfirm:false,isForeign:false});
    const local=mk('M','本地候选');e.state.members.push(local);
    const blocked=e.evaluatePair(local.id,woman.id), allowed=e.evaluatePair(man.id,woman.id);
    const one=e.startDating(local.id,woman.id),two=e.finalizeMarriage(local.id,woman.id,true);
    const privateOut=PrivateCompanion.social(e,woman.id,man.id,'topic','reconcile');
    const localOut=PrivateCompanion.social(e,woman.id,local.id,'topic','reconcile');
    c.sandboxStory(e,'international');const later=e.state.marriages[0];
    later.male.orientation='hetero';
    e.state.members.forEach(x=>{if(x.id!==woman.id)x.secretInvitationPreference=true;});
    woman.secretInvitationPreference=false;
    const secret=h.secretCandidates(e,later,'male').find(t=>t.person.id===woman.id);
    const decline=h.inviteSecret(e,later.id,'male',woman.id,'match',()=>0);
    woman.secretInvitationPreference=true;
    const backup=woman.favorsCrossBorderMarriage,oldEx=woman.exes;woman.favorsCrossBorderMarriage=false;woman.exes=[];
    const base=h.secretCandidates(e,later,'male').find(t=>t.person.id===woman.id)?.base;
    woman.favorsCrossBorderMarriage=backup;woman.exes=oldEx;
    c.sandboxStory(e,'international');
    const n=e.state.marriages[0];n.female.favorsCrossBorderMarriage=true;n.female.isForeign=false;
    const neighbor=NeighborAffairs.interact(e,n.female.id,later.male.id,'chat');
    const neighborBase=NeighborAffairs.interact(e,n.male.id,later.female.id,'chat');
    const nb=NeighborAffairs.snapshot(e).threads.find(r=>r.id===neighbor.id);
    const nb2=NeighborAffairs.snapshot(e).threads.find(r=>r.id===neighborBase.id);
    n.female.neighborAffairPreference=false;
    e.state.neighborAffairs.find(r=>r.id===neighbor.id).affection=100;
    const denied=NeighborAffairs.start(e,neighbor.id,()=>0);
    e.saveGame();
    return {neighbor:nb.affection,neighborBase:nb2.affection,neighborDenied:denied.ok,woman:woman.id,male:man.id,foreign:man.isForeign,has:e.favorsInternationalMarriage(woman),
     maleHas:e.favorsInternationalMarriage(man),reason:blocked.preferenceReason,localDate:blocked.canDate,
     friend:blocked.canAddFriend,foreignReason:allowed.preferenceReason,sameSexForeign:e.crossMarriagePreferenceReason(woman,{gender:'F',isForeign:true}),one:one.ok,two:two.ok,
     private:privateOut.affinity,privateLocal:localOut.affinity,boost:secret?.base-base,declined:decline.ok};
   });
   assert.equal(f.foreign,true);assert.equal(f.has,true);assert.equal(f.maleHas,false);
   assert.match(f.reason,/只考虑外籍/);assert.equal(f.localDate,false);assert.equal(f.friend,true);
   assert.equal(f.foreignReason,'');assert.equal(f.sameSexForeign,'');assert.equal(f.one,false);assert.equal(f.two,false);
   assert.equal(f.private,13);assert.equal(f.privateLocal,10);assert.ok(f.boost>0);assert.equal(f.declined,false);assert.equal(f.neighbor,f.neighborBase+3);assert.equal(f.neighborDenied,false);
   await p.reload({waitUntil:'domcontentloaded'});
   await p.evaluate(id=>GameUI.openCharacterProfileModal(id),f.woman);
   assert.match(await p.locator('#modalSheet').innerText(),/最爱跨国婚姻/);
   assert.deepEqual(errors,[]);await p.close();
   console.log('PASS',width,height,'divorce unlock, same-sex-neutral preference checks, no coercion, ledger boost and profile badge');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
