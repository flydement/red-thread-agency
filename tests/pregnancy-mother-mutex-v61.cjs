const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8761';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,order] of [[320,'wifeFirst'],[390,'secretFirst'],[844,'legacyVisible'],[1280,'premarital']]){
   const p=await b.newPage({viewport:{width,height:width===844?390:844}});const errors=[];
   p.on('pageerror',err=>errors.push(err.message));await p.goto(url);
   const checked=await p.evaluate(order=>{
    const e=GameEngine,c=CountyChronicle,h=HouseholdRelations,sw=SpousePregnancy,sf=SecretFamily,life=FamilyLife;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const s=e.state,m=s.marriages[0],wife=m.female,husband=m.male;
    m.children=[{age:0,householdOrigin:'共同照护',gender:'f',nickname:'在册照护孩子',
      householdParentIds:[],householdCareIds:[wife.id,husband.id]}];s.money=50000;
    for(const [person,age] of [[wife,35],[husband,36]])Object.assign(person,{age,childPlanPreference:true,isUnmarriedPregnant:false});
    const add=(lead,gender)=>{
      const res=h.sandboxAdd(e,m.id,lead,gender,'all');if(!res.ok)throw Error(res.msg);
      Object.assign(res.row.person,{age:30,childPlanPreference:true,isUnmarriedPregnant:false});
      return res.row;
    };
    const thirdA=add('male','F'),thirdB=add('male','F'),wifeOther=add('female','M');
    const free=()=>sw.start(e,m.id,wife.id);
    const hidden=row=>sf.begin(e,row.id);
    const counts=()=>life.reservedChildren(e,m);
    const assertOK=(r,context)=>{if(!r.ok)throw Error(context+': '+r.msg);};
    const assertBlocked=(r,context)=>{if(r.ok)throw Error(context+' unexpectedly succeeded');return r.msg;};
    if(counts()!==1)throw Error('wrong care count before plans');
    if(order==='premarital'){
      wife.isUnmarriedPregnant=true;
      if(!life.pregnancyOccupied(e,wife.id,wife)||counts()!==2)throw Error('premarital pregnancy not counted');
      const own=assertBlocked(free(),'wife on premarital plan');
      const ownSecret=assertBlocked(hidden(wifeOther),'same mother via secret');
      assertOK(hidden(thirdA),'unrelated mother while wife is pregnant');
      return {own,ownSecret,slots:counts(),privacy:sf.forPerson(e,wife.id).length};
    }
    if(order==='legacyVisible'){
      m.familyChildPlan={kind:'birth',outsideId:thirdB.id,parentIds:[thirdB.person.id,husband.id],parentLabels:[],due:s.year*12+s.month+9};
      assertOK(free(),'wife with unrelated existing visible plan');
      assertOK(hidden(thirdA),'private pregnancy with unrelated visible and spouse plans');
      const own=assertBlocked(sf.begin(e,thirdB.id,{pressure:true}),'same woman across visible and secret');
      return {own,slots:counts(),cash:s.money,privacy:sf.forPerson(e,wife.id).length};
    }
    if(order==='secretFirst'){assertOK(hidden(thirdA),'another female first');assertOK(free(),'wife after another female');}
    else {assertOK(free(),'wife first');assertOK(hidden(thirdA),'another female while wife is pregnant');}
    assertOK(hidden(thirdB),'second unrelated woman');
    if(counts()!==4)throw Error('wrong combined reservation count');
    const own=assertBlocked(hidden(wifeOther),'wife again in same family');
    const dupe=assertBlocked(sf.begin(e,thirdA.id,{pressure:true}),'same third again');
    // Represent the same prospective mother in another household while maintaining identity.
    c.sandboxStory(e,'family');
    const other=s.marriages[0];
    const extra=h.sandboxAdd(e,other.id,'male','F','all').row;
    other.male.age=35;other.male.childPlanPreference=true;
    extra.person=thirdA.person;
    const cross=assertBlocked(sf.begin(e,extra.id,{pressure:true}),'same female across households');
    if(h.getVisible(e,m).length)throw Error('private pregnancies exposed');
    const records=s.secretFamilyRecords.filter(r=>r.familyId===m.id);
    return {own,dupe,cross,slots:counts(),cash:s.money,privacy:sf.forPerson(e,wife.id).length,
      precise:records.length===2&&records[0].parentIds[0]===thirdA.person.id&&records[1].parentIds[0]===thirdB.person.id};
   },order);
   if(order==='premarital'){
    assert.match(checked.own,/婚前/);assert.match(checked.ownSecret,/重叠/);assert.equal(checked.slots,3);
   }else if(order==='legacyVisible'){
    assert.match(checked.own,/重叠/);assert.equal(checked.slots,4);assert.equal(checked.cash,50000);
   }else{
    assert.match(checked.own,/重叠/);assert.match(checked.dupe,/已有/);assert.match(checked.cross,/重叠/);
    assert.equal(checked.slots,4);assert.equal(checked.cash,50000);assert.equal(checked.precise,true);
   }
   assert.equal(checked.privacy,0);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,order,'per-mother exclusivity, correct parent IDs, four slots and privacy');
   await p.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
