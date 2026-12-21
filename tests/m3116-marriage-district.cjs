'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const leftDistrict='东门老街',rightDistrict='古榕巷口';
const member=(id,gender,district)=>({id,gender,district,age:29,name:id,wealthTier:2,edu:'大专',status:'single'});
function boot({left='M',right='F',same=false,blank=false}={}){
  const a=member('a',left,blank?'':leftDistrict),b=member('b',right,same?leftDistrict:rightDistrict);
  const MathFixed=Object.create(Math);MathFixed.random=()=>.99;
  const w={GAME_CONFIG:{WEALTH_TIERS:{2:{baseFee:500}},ALLIANCES:[]},
    HouseholdRelations:{attachContinuations(){},continuations:()=>[]},ChildCustody:{attach(){}},
    RelationshipOrientation:{mutual:()=>true},N2:{actor:()=>a}};
  const cx=vm.createContext({window:w,Math:MathFixed});
  for(const name of ['engine.js','familyLife.js','chronicle.js']){
    const source=fs.readFileSync(path.join(__dirname,'..','js',name),'utf8');
    vm.runInContext(source,cx,{filename:name});
  }
  const e=w.GameEngine,prior=member('old1','M','不变甲'),prior2=member('old2','F','不变乙');
  const old={id:'old',male:prior,female:prior2,children:[],compatibility:72};
  e.state={day:5,year:1,month:1,dayOfMonth:5,currentScene:'ktv',members:[a,b],marriages:[old],dating:[],friends:[],
    stats:{totalIncome:0,totalDeals:0,forcedDeals:0},skills:{eloquence:50,insight:50},pairBonds:{},alliances:[],n2:{profiles:{'p:a':{lastScene:'park'},'p:b':{lastScene:'market'}}},
    money:2000,walkIns:[],commissions:[{rule:'same_district',rewardMoney:300,rewardRep:{},title:'同区测试'}]};
  w.FamilyLife.related=()=>false;w.FamilyLife.attachPremaritalChildren=()=>{};
  e.getReputationTier=()=>({feeBonus:1});e.getCurrentFestival=()=>null;
  e.triggerWeddingArrestIfConflict=()=>null;e.isWeddingConflict=()=>false;e.getDateString=()=>'第 5 天';
  e.getEducationCompatibility=()=>({delta:0});
  e.evaluateOneSide=(v,p)=>({total:(v.district&&v.district===p.district)?80:78,breakdown:{personality:12}});
  e.evaluatePair=(lid,rid)=>{
    const male=e.state.members.find(p=>p.id===lid),female=e.state.members.find(p=>p.id===rid);
    return {male,female,maleView:e.evaluateOneSide(male,female),femaleView:e.evaluateOneSide(female,male),forceTotal:100,canNormalMarry:true};
  };
  e.crossMarriagePreferenceReason=()=>'';e.romanticPreferenceReason=()=>'';e.canUseSandboxTools=()=>true;
  e.friendFormalConflict=()=>false;
  let saved;
  e.saveGame=()=>{saved=JSON.parse(JSON.stringify(e.state));return true;};
  e.generateRandomCharacter=(scene,opts)=>member(scene+opts.gender,opts.gender,scene==='intl_district'?leftDistrict:rightDistrict);
  for(const method of ['changeReputation','addEventLog','addHandbook','unlockAchievement','checkCareerAchievements','recordWeeklyProgress'])e[method]=()=>{};
  e.hasStaff=()=>false;
  return {a,b,e,w,old,saved:()=>saved};
}
function verify(g,result,district,commission=true){
  assert.equal(result.ok,true);
  const saved=g.saved(),m=saved.marriages[0];
  assert.equal(saved.currentScene,'ktv');assert.equal(saved.n2.profiles['p:a'].lastScene,'park');
  assert.equal(saved.n2.profiles['p:b'].lastScene,'market');
  assert.equal(saved.marriages[1].male.district,'不变甲');
  assert.equal(saved.marriages[1].female.district,'不变乙');
  assert.deepEqual([m.male.district,m.female.district],[district,district]);
  assert.equal(saved.commissions.length,commission?1:0);
  return m;
}
for(const [lg,rg,district] of [['M','F',leftDistrict],['F','M',rightDistrict],['F','F',leftDistrict],['M','M',leftDistrict]]){
  const g=boot({left:lg,right:rg});
  const compat=g.e.computeInitialCompatibility(g.a,g.b);
  const r=g.e.finalizeMarriage('a','b');
  assert.equal(verify(g,r,district).compatibility,compat);
  assert.equal(r.marriage.male.id,'a');assert.equal(r.marriage.female.id,'b');
}
{
  const g=boot(),r=g.e.finalizeMarriage('a','b',true);
  assert.equal(verify(g,r,leftDistrict).forced,true);
}
{
  const g=boot({same:true});verify(g,g.e.finalizeMarriage('a','b',false,{batch:true}),leftDistrict,false);
}
{
  const g=boot({left:'F',right:'F'});
  g.e.state.members=[];g.e.state.dating.push({id:'d',male:g.a,female:g.b,affection:90,dates:4,compatibility:74});
  g.e.state.n2.actorId=g.a.id;
  verify(g,g.e.promoteDatingToMarriage('d',{personalActorId:g.a.id}),leftDistrict);
  assert.equal(g.saved().money,2000);
}
{
  const g=boot({left:'F',right:'M'});
  g.e.state.friends.push({id:'f',male:g.a,female:g.b,familiarity:88,dates:3,compatibility:71});
  verify(g,g.e.promoteFriendToMarriage('f'),rightDistrict);
  assert.equal(g.saved().members.length,0);
}
{
  const g=boot();verify(g,g.e.sandboxInstantMarry(),leftDistrict);
}
{
  const g=boot();
  verify(g,g.w.CountyChronicle.sandboxStory(g.e,'international'),leftDistrict);
  const r=g.w.CountyChronicle.sandboxStory(g.e,'couple');assert.equal(r.ok,true);
  assert.equal(g.e.state.dating[0].male.status,'dating');assert.equal(g.e.state.marriages.length,2);
}
{
  const g=boot({blank:true});
  const r=g.e.finalizeMarriage('a','b');assert.equal(r.ok,true);
  assert.equal(r.marriage.male.district,'');assert.equal(r.marriage.female.district,rightDistrict);
}
console.log('PASS marriage districts: direct, batch, forced, reversed mixed lanes, both same-sex variants, personal dating, friend, sandbox, and pre-move commissions/compatibility');
