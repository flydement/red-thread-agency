const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
let id=0;
const make=(gender='F')=>({id:'p'+(++id),name:'测试'+id,gender,age:31,trust:55,status:'single'});
function setup(days){
 const male=make('M'),female=make('F'),guest=make('F'),m={id:'m',male,female,satisfaction:60,compatibility:70,monthsMarried:2,outsideRelations:[],low:days};
 const s={day:12,marriages:[m],dating:[],members:[guest],stats:{},money:0};
 const e={state:s,uid:100,isMarriageArchived:()=>false,generateRandomCharacter:(_x,o)=>make(o.gender),
   emit(){},saveGame(){},getDateString:()=>'',addEventLog(){},evaluateOneSide:()=>({total:45})};
 let active=guest;
 const n={actor:()=>active,effectiveStat:()=>25,rapport:()=>0,save(){}};
 const w={GameEngine:e,N2:n,CountyChronicle:{data:()=>({adults:true,history:[]})},M3123Harmony:{lowStreak:(_e,m)=>m.low},
   FamilyLife:{related:()=>false},RelationshipOrientation:{accepts:()=>true,acceptsGender:()=>true},
   RelationshipDisclosure:{mode:p=>p.relationshipConcern||'auto',seen:()=>false},SecretFamily:{expose:()=>true,hasHiddenPending:()=>false}};
 const ctx=vm.createContext({window:w});
 for(const name of ['household','marriageReconciliation','n2Relations']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'),ctx);
 }
 return {e,m,s,guest,w,h:w.HouseholdRelations,r:w.MarriageReconciliation,setActive:p=>active=p};
}
for(const [days,bonus] of [[0,0],[6,0],[7,.05],[8,.06],[50,.15]]){
 const {e,m,h}=setup(days);assert.equal(h.harmonyChanceBonus(e,m),bonus);
}
{
 const before=setup(6),after=setup(7);
 for(const x of [before,after]){x.h.weekly(x.e,()=>.07);assert.equal(x.m.spouseIntimacyCount,undefined);}
 assert.equal(before.m.outsideRelations.length,0);assert.equal(after.m.outsideRelations.length,1);
 const refused=setup(30);refused.m.male.secretInvitationPreference=refused.m.female.secretInvitationPreference=false;
 refused.h.weekly(refused.e,()=>0);assert.equal(refused.m.outsideRelations.length,0);
}
{
 const before=setup(6),after=setup(7);
 assert.equal(before.h.inviteSecret(before.e,'m','male',before.guest.id,'direct',()=>.22).ok,false);
 assert.equal(after.h.inviteSecret(after.e,'m','male',after.guest.id,'direct',()=>.22).ok,true);
 const refused=setup(50);refused.guest.secretInvitationPreference=false;
 assert.equal(refused.h.inviteSecret(refused.e,'m','male',refused.guest.id,'direct',()=>0).ok,false);
}
{
 for(const [days,expected] of [[6,false],[7,true]]){
  const x=setup(days);assert.equal(x.w.N2Relations.joinThirdParty('m','male',{visibility:'hidden',rng:()=>.4}).ok,expected);
 }
 const refused=setup(50);refused.m.male.secretInvitationPreference=false;
 assert.equal(refused.w.N2Relations.joinThirdParty('m','male',{visibility:'hidden',rng:()=>0}).ok,false);
}
{
 for(const [days,exp] of [[6,true],[7,false]]){
  const x=setup(days);x.m.outsideRelations=[{id:'secret',lead:'male',person:x.guest,state:'hidden',consent:{},privateInvite:true,startDay:1}];
  const seq=[.01,.84];x.h.weekly(x.e,()=>seq.shift()??1);
  assert.equal(x.m.outsideRelations[0].state,'discovered');
  assert.equal(Boolean(x.m.exposureChoice),exp);
  assert.equal(x.m.satisfaction,52);
 }
 const strict=setup(50);strict.m.female.relationshipConcern='strict';
 strict.m.outsideRelations=[{id:'secret',lead:'male',person:strict.guest,state:'hidden',consent:{},privateInvite:true,startDay:1}];
 strict.h.weekly(strict.e,()=>.01);assert.equal(strict.r.challenge(strict.m,'plain'),0);
}
{
 const before=setup(6),after=setup(7);
 for(const x of [before,after])x.r.request(x.e,x.m,x.m.female,{kind:'outside'});
 assert.ok(Math.abs(after.r.challenge(after.m,'plain')-before.r.challenge(before.m,'plain')-.05)<1e-9);
 assert.equal(after.r.resolve(after.e,'m','plain',()=>.39).stays,true);
 assert.ok(after.m.satisfaction<60);
 const unrelated=setup(7);unrelated.r.request(unrelated.e,unrelated.m,unrelated.m.female,{kind:'career'});
 assert.equal(unrelated.r.challenge(unrelated.m,'plain'),before.r.challenge(before.m,'plain'));
}
console.log('PASS M3.123: threshold, bounded boost, natural seeking, explicit refusals, invites, discovery and reconciliation');
