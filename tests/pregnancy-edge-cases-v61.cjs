const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8772';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage();await p.goto(url);
  const first=await p.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle,h=HouseholdRelations,s0=e.state;
   const ready=e.enterSandbox('fresh');if(!ready.ok||e.state===s0)throw Error('sandbox');
   c.setAdults(e,true);c.sandboxStory(e,'family');
   const s=e.state,m=s.marriages[0],r=h.sandboxAdd(e,m.id,'male','F','all').row;
   Object.assign(r.person,{name:'原有孕期的未公开成员',age:28,isUnmarriedPregnant:true,pregnancyDueDay:s.day+1,hasKids:false,childrenCount:0});
   s.day++;s.dayOfMonth++;
   const first=FamilyLife.settlePregnancies(e),second=FamilyLife.settlePregnancies(e);
   const row=FamilyLife.forParent(e,r.person.id).find(x=>x.child.fatherUnknown);
   return {first,second,hidden:r.state,householdShown:m.children.some(x=>x.id===row?.key),due:FamilyLife.pregnancyInfo(e,r.person),parents:row?.parents.map(p=>p.id),mother:r.person.id};
  });
  assert.deepEqual(first,{first:1,second:0,hidden:'hidden',householdShown:false,due:null,parents:[first.mother],mother:first.mother});
  await p.close();
  const q=await b.newPage();await q.goto(url);
  const caseInfo=await q.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle,sp=SpousePregnancy;
   e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
   const s=e.state,m=s.marriages[0],wife=m.female,dad=m.male;
   m.children=[];Object.assign(wife,{age:32,isUnmarriedPregnant:false,childPlanPreference:true});Object.assign(dad,{age:33,childPlanPreference:true});
   if(!sp.start(e,m.id,wife.id).ok||!e.adviseDivorce(m.id).ok)throw Error('could not set up active pregnancy');
   const liveWife=e.findCharacterTarget(wife.id).char;
   const step=Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender:'M'}),{status:'single',age:32,name:'新家庭配偶'});
   s.members=[liveWife,step,...s.members.filter(p=>p.id!==wife.id&&p.id!==step.id)];
   const home=e.sandboxInstantMarry().marriage;
   home.children=Array.from({length:4},(_,i)=>({id:'kid_cap'+i,nickname:'孩子'+i,age:4,gender:'f',lastAgedYear:s.year,householdParentIds:[step.id]}));
   const plan=s.detachedSpousePregnancies[0],date=FamilyLife.calendarAt(e,plan.due);
   Object.assign(s,{day:plan.due,year:date.year,month:date.month,dayOfMonth:date.day});
   sp.settle(e);e.saveGame();
   return {hid:home.id,mother:wife.id,father:dad.id,id:s.childLifeArchive.find(r=>r.child.spousePregnancyDetached).key};
  });
  await q.reload();
  const after=await q.evaluate(f=>{
   const e=GameEngine,home=e.state.marriages.find(x=>x.id===f.hid),record=FamilyLife.view(e,f.id,f.mother);
   return {home:home.children.length,actual:record.parents.map(x=>x.id),care:record.child.custodianId,attached:home.children.some(ch=>ch.id===f.id)};
  },caseInfo);
  assert.deepEqual(after,{home:4,actual:[caseInfo.mother,caseInfo.father],care:caseInfo.mother,attached:false});
  await q.close();console.log('PASS existing pregnancy in hidden relationship settles privately; full new household keeps original parents without fifth slot after reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
