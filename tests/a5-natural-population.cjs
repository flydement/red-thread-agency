'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[390,844],[844,390],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5Residents&&window.N2);
  const result=await page.evaluate(()=>{
   const e=GameEngine,R=A5Residents;e.enterSandbox('fresh');const s=e.state;
   const mk=(name,age)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,populationNewcomer:true}),{name,age,status:'single',greeted:true,knownMainTrait:true});
   const lead=mk('主角甲',99),old=mk('高龄甲',71),young=mk('成年甲',30),passing=mk('街坊甲',75),favElder=mk('收藏长者',85);
   s.members=[lead,old,young,favElder];s.friends=[];s.dating=[];s.marriages=[];s.walkIns=[];s.sceneCandidates={park:[passing]};s.day=31;s.year=1;
   N2.toggleFavorite(lead.id);N2.toggleFavorite(favElder.id);
   N2.select(GameUI,lead.id);const initialIds=new Set([lead.id,old.id,young.id,passing.id,favElder.id]),base=R.census().total;
   R.setup({cap:base,natural:true});
   const first=R.naturalCycle(e,{rng:()=>.99999});
   const total=R.census().total,archive=s.a5Departed||{},survivors=s.members.map(p=>p.id);
   const replacement=[...s.members,...s.sceneCandidates.park].filter(p=>!initialIds.has(p.id));
   const once=R.naturalCycle(e,{rng:()=>0});
   const capRespected=total===base&&R.census().total===base;
   const retired=[archive[old.id]?.cause,archive[passing.id]?.cause];
   const protectedLead=survivors.includes(lead.id)&&N2.selectedId()===lead.id&&survivors.includes(favElder.id);
   const ages=replacement.map(p=>p.age);
   // Archived household actors are immutable historical snapshots.
   const archiveOnly=mk('历史档案',64),archivePeer=mk('历史配偶',65);
   s.marriages.push({id:'archive-fixture',archived:true,male:archiveOnly,female:archivePeer,children:[]});
   const beforeId=e.state.n2.actorId;
   const jump=e.sandboxAdvanceOneYear();
   const changed=!e.state.n2.actorId&&e.state.a5Departed?.[beforeId]?.cause==='natural';
   const former=e.state.a5Departed?.[beforeId];
   const after=R.census().total;
   const youngAge=FamilyLife.roster(e).get(young.id)?.[0]?.age;
   const archiveUnchanged=archiveOnly.age===64&&archivePeer.age===65;
   e.saveGame();
   return {base,first,once,capRespected,retired,protectedLead,ages,jump:jump.ok,changed,formerAge:former?.age,formerId:beforeId,after,youngAge,archiveUnchanged};
  });
  assert.deepEqual(result.retired,['natural','natural']);assert.equal(result.first.departed,2);assert.equal(result.first.added,2);
  assert.equal(result.once.departed,0);assert(result.capRespected&&result.protectedLead);
  assert.equal(result.ages.length,2);assert(result.ages.every(age=>age>=20&&age<=45));
  assert(result.jump&&result.changed&&result.archiveUnchanged);assert.equal(result.formerAge,100);assert.equal(result.after,result.base);assert.equal(result.youngAge,31);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world&&window.A5Residents);
  assert.equal(await page.evaluate(id=>GameEngine.state.a5Departed[id]?.cause,result.formerId),'natural');
  if(width===390){
   const long=await page.evaluate(()=>{
    const e=GameEngine,R=A5Residents,s=e.state;
    const start=Object.keys(s.a5Departed||{}).length;
    s.members=Array.from({length:6},(_,i)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,populationNewcomer:true}),{age:50+i*5,status:'single'}));
    s.marriages=[];s.dating=[];s.friends=[];s.walkIns=[];s.sceneCandidates={};
    R.setup({cap:6,natural:true});
    let exceeded=false;
    for(let i=0;i<40;i++){if(!e.sandboxAdvanceOneYear().ok)throw Error('year skip failed');if(R.census().total>6)exceeded=true;}
    const ages=s.members.map(p=>p.age);
    return {exceeded,ages,departures:Object.keys(s.a5Departed||{}).length-start,count:R.census().total};
   });
   assert(!long.exceeded);assert.equal(long.count,6);assert(long.departures>=6);assert(long.ages.every(age=>age<=70));
   console.log('PASS 40-year population cycle',JSON.stringify(long));
   const paused=await page.evaluate(()=>{
    const e=GameEngine,s=e.state,lead=s.members[0];lead.age=99;lead.lastAgedYear=s.year;
    N2.toggleFavorite(lead.id);N2.select(GameUI,lead.id);
    s.month=12;s.dayOfMonth=30;s.period=2;
    const start=s.day,run=e.fastForwardDays(7);
    return {ok:run.ok,handoff:run.handoff,periods:run.advancedPeriods,days:s.day-start,actor:s.n2?.actorId||'',age:s.a5Departed?.[lead.id]?.age};
   });
   assert.deepEqual(paused,{ok:true,handoff:true,periods:1,days:1,actor:'',age:100});
   console.log('PASS automatic fast-forward stops for protagonist handoff');
  }
  assert.deepEqual(errors,[]);console.log('PASS',width,height,'natural lifecycle, strict cap, once per month, 70+ ordinary retirement, 100 favorite handoff, reload');await page.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
