'use strict';

(function(){
  const limits=Object.freeze({cleanse:100,return:500,rebirth:1000});
  const rituals=Object.freeze({
    chant:{label:'念经',min:8,max:22,field:'lastChantDay'},
    teach:{label:'讲道',min:13,max:28,field:'lastTeachDay'}
  });
  const read=value=>Array.isArray(value)?value:[];
  const rows=eng=>read(eng?.state?.monasticLives);
  const day=eng=>Math.max(1,Math.floor(Number(eng.state.day)||1));
  const same=(row,id)=>[row?.male?.id,row?.female?.id].includes(id);
  const adult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&
    !['dead','deceased','archived','arrested'].includes(p.status)&&!p.arrested);
  const copy=value=>JSON.parse(JSON.stringify(value));
  const fail=msg=>({ok:false,msg});
  function getForPerson(eng,id){return rows(eng).find(r=>r?.person?.id===id);}
  // 沙盒里意外离世或搬离县城的人物：和出家一样，不再出现在任何名单里。
  const gone=(eng,id)=>Boolean(id&&eng?.state?.a5Departed&&Object.hasOwn(eng.state.a5Departed,id));
  const LEAVE=Object.freeze({
    ordained:{marry:'一方出家，双方结束婚姻',date:'一方出家，双方结束交往',report:'一方出家',back:'原配出家，恢复单身',detach:'monastic'},
    dead:{marry:'配偶离世',date:'恋人离世',back:'丧偶后重新登记',detach:'bereavement',widow:true},
    moved:{marry:'一方搬离县城，双方离婚',date:'一方搬离县城，双方分手',report:'一方搬离县城',back:'一方搬离，恢复单身',detach:'divorce'}
  });
  function isUnavailable(eng,id){
    if(gone(eng,id))return true;
    const row=getForPerson(eng,id);
    return Boolean(row&&['ordained','reborn'].includes(row.stage));
  }
  const birthPeople=eng=>rows(eng).filter(r=>r?.person&&getForPerson(eng,r.person.id)===r&&isUnavailable(eng,r.person.id)).map(r=>r.person);
  function candidateIndex(eng){
    const s=eng.state,index=new Map();
    const add=p=>{
      if(adult(p)&&!isUnavailable(eng,p.id)&&!index.has(p.id))index.set(p.id,p);
    };
    for(const people of window.FamilyLife.roster(eng).values())add(people[0]);
    for(const p of read(s.walkIns))add(p);
    for(const list of Object.values(s.sceneCandidates||{}))for(const p of read(list))add(p);
    return index;
  }
  const history=(row,text,eng)=>{
    row.history=[{day:day(eng),text},...read(row.history)].slice(0,48);
  };
  function remember(row,kind,other,eng){
    if(!other?.id||other.id===row.person.id)return;
    const key=String(kind)+':'+other.id;
    if(row.archivedRelations.some(r=>r.key===key))return;
    row.archivedRelations.push({key,kind,person:{id:other.id,name:other.name||'未登记'},day:day(eng)});
  }
  function restoreMember(eng,p,reason){
    if(!adult(p)||isUnavailable(eng,p.id))return;
    const s=eng.state;
    if(read(s.marriages).some(m=>!eng.isMarriageArchived(m)&&same(m,p.id))||
      read(s.dating).some(r=>same(r,p.id))||read(s.friends).some(r=>same(r,p.id)))return;
    const members=s.members ||= [];
    const i=members.findIndex(m=>m.id===p.id);
    const existing=i>=0?members[i]:null;
    const member={...p,status:'single',knownMainTrait:true,source:reason};
    delete member.countyHouseholdPressure;
    if(existing)members.splice(i,1,member);else members.unshift(member);
  }
  function endCurrentMarriage(eng,m,row,words=LEAVE.ordained){
    const s=eng.state,id=row.person.id,was=m.male.id===id?m.male:m.female,other=was===m.male?m.female:m.male;
    remember(row,'原配偶',other,eng);
    const years=Math.floor((m.monthsMarried||0)/12);
    const reason=words.marry;
    if(typeof eng.recordExPartner==='function'){
      const detail={relationType:'spouse',yearsMarried:years};
      eng.recordExPartner(row.person,other,reason,detail);
      eng.recordExPartner(other,was,reason,detail);
    }
    window.FamilyGrowth.syncHousehold(m);
    const custody=Object.fromEntries(window.ChildCustody.choices(eng,m).map(choice=>[choice.key,other.id]));
    window.ChildCustody.recordSplit(eng,m,custody);
    window.SpousePregnancy.detachOnDivorce(eng,m,words.detach);
    window.HouseholdRelations.endMarriage(eng,m);
    s.marriages=s.marriages.filter(x=>x!==m);
    if(words.widow){
      if(s.stats)s.stats.bereavements=(s.stats.bereavements||0)+1;
    }else{
      if(s.stats)s.stats.divorces=(s.stats.divorces||0)+1;
      window.M3MonthlyReport?.noteDivorce(s,words.report);
      row.person.marital='离异';
    }
    row.person.marriageCount=Math.max(1,row.person.marriageCount||0);
    other.marital=words.widow?'丧偶':'离异';other.marriageCount=Math.max(1,other.marriageCount||0);
    restoreMember(eng,other,words.back);
  }
  function endPairs(eng,row,words=LEAVE.ordained){
    const s=eng.state,id=row.person.id;
    for(const m of read(s.marriages).filter(m=>m&&!eng.isMarriageArchived(m)&&same(m,id)))endCurrentMarriage(eng,m,row,words);
    for(const [key,label] of [['dating','原交往'],['friends','原朋友']]){
      const ended=read(s[key]).filter(r=>same(r,id));
      if(ended.length)s[key]=s[key].filter(r=>!ended.includes(r));
      for(const r of ended){
        const other=r.male?.id===id?r.female:r.male;
        remember(row,label,other,eng);
        if(other&&key==='dating'&&typeof eng.recordExPartner==='function'){
          eng.recordExPartner(other,row.person,words.date);
          eng.recordExPartner(row.person,other,words.date);
          if(s.stats&&!words.widow)s.stats.breakups=(s.stats.breakups||0)+1;
        }
        restoreMember(eng,other,'原关系归档，恢复单身');
      }
    }
  }
  function archiveOutside(eng,row){
    const s=eng.state,id=row.person.id;
    const handle=(outside,owner)=>{
      if(!outside?.person||!owner?.id||outside.person.id!==id&&owner.id!==id)return false;
      remember(row,'原家庭关系',outside.person.id===id?owner:outside.person,eng);
      for(const record of read(s.secretFamilyRecords))
        if(record?.rowId===outside.id&&record.status==='pending')record.monasticDetached=true;
      if(outside.person.id!==id)restoreMember(eng,outside.person,'原家庭关系归档');
      return true;
    };
    for(const m of read(s.marriages))if(m&&!eng.isMarriageArchived(m)){
      const before=read(m.outsideRelations);
      if(before.some(r=>r?.person?.id===id))window.FamilyGrowth.syncHousehold(m);
      m.outsideRelations=before.filter(outside=>!handle(outside,m[outside?.lead]));
      const active=new Set(m.outsideRelations.map(r=>r.id));
      if(m.familyChildPlan?.outsideId&&!active.has(m.familyChildPlan.outsideId))delete m.familyChildPlan;
      if(before.length!==m.outsideRelations.length){
        for(const r of ['male','female']){
          if(m[r]&&!m.outsideRelations.some(x=>x.state==='pressured'&&x.lead!==r))delete m[r].countyHouseholdPressure;
        }
      }
    }
    for(const people of window.FamilyLife.roster(eng).values())for(const owner of people){
      if(owner.privateContinuations)owner.privateContinuations=read(owner.privateContinuations).filter(outside=>!handle(outside,owner));
    }
    for(const outside of read(row.person.privateContinuations))handle(outside,row.person);
    delete row.person.privateContinuations;
    delete row.person.countyHouseholdPressure;
    for(const record of read(s.secretFamilyRecords))
      if(record?.status==='pending'&&record.parentIds?.includes(id))record.monasticDetached=true;
  }
  function closeLedgers(eng,row,index){
    const s=eng.state,id=row.person.id;
    const keepPair=(ids,label)=>{
      if(!Array.isArray(ids)||!ids.includes(id))return true;
      for(const other of ids)remember(row,label,index.get(other),eng);
      return false;
    };
    for(const r of read(s.neighborAffairs))if(!keepPair(r?.participantIds,'友邻往来'))r.monasticClosed=true;
    for(const r of read(s.privateCompanionThreads))if(!keepPair(r?.participantIds,'私密沟通'))r.monasticClosed=true;
    if(s.privateCompanionSocial)s.privateCompanionSocial=read(s.privateCompanionSocial).filter(r=>keepPair(r?.ids,'社交往来'));
    if(s.platonicFriends)s.platonicFriends=read(s.platonicFriends).filter(r=>keepPair(r?.ids,'纯友谊'));
    for(const letter of read(s.privateCompanionLetters))if(letter?.status==='pending'&&[letter.senderId,letter.recipientId].includes(id)){
      letter.status='declined';letter.resolvedDay=day(eng);letter.monasticClosed=true;
    }
  }
  function eject(eng,id){
    const s=eng.state;
    s.members=read(s.members).filter(p=>p?.id!==id);
    s.walkIns=read(s.walkIns).filter(p=>p?.id!==id);
    for(const [scene,people] of Object.entries(s.sceneCandidates||{}))s.sceneCandidates[scene]=read(people).filter(p=>p?.id!==id);
    if(s.pairBonds)for(const key of Object.keys(s.pairBonds))if(key.split('|').includes(id))delete s.pairBonds[key];
    for(const [key,gender] of [['selectedMaleId','M'],['selectedFemaleId','F']])if(s[key]===id)
      s[key]=s.members.find(p=>p.gender===gender&&p.status==='single')?.id||null;
  }
  function enter(eng,id,{confirmed=false}={}){
    if(confirmed!==true)return fail('请先确认：出家会结束现有关系，并离开其他台账。');
    if(isUnavailable(eng,id))return fail('这位人物已经出家或已完成涅槃。');
    const index=candidateIndex(eng),p=index.get(id);
    if(!p)return fail('请选择当前可操作的成年人物。');
    const row={id:'monastic_'+(eng.uid++),person:copy(p),stage:'ordained',points:0,cleansed:false,
      enteredDay:day(eng),lastChantDay:null,lastTeachDay:null,archivedRelations:[],history:[]};
    eng.state.monasticLives=[row,...rows(eng)];
    archiveOutside(eng,row);
    endPairs(eng,row);
    closeLedgers(eng,row,index);
    eject(eng,id);
    row.person.status='ordained';
    history(row,`${p.name}选择出家，现有关系只保留历史。`,eng);
    eng.saveGame();
    return {ok:true,id:row.id,msg:`${p.name}已出家，现有伴侣关系已结束，其余台账只保留历史。`};
  }
  // 离开县城的记录：清掉约定、邂逅和由离开者怀着的孕期，其他人的历史都保留。
  function clearPlans(eng,ids){
    const s=eng.state,has=id=>ids.includes(id);
    if(Array.isArray(s.n2Outings))s.n2Outings=s.n2Outings.filter(r=>!(r&&['invited','accepted'].includes(r.status)&&(has(r.from)||has(r.to))));
    if(Array.isArray(s.m334TeaEvenings))s.m334TeaEvenings=s.m334TeaEvenings.filter(r=>!(r?.day>=s.day&&r.ids?.some(has)));
    if(Array.isArray(s.m3Flings))s.m3Flings=s.m3Flings.filter(f=>!has(f?.leadId)&&!has(f?.stranger?.id));
    for(const key of ['anonymousPregnancies','householdPregnancies'])if(Array.isArray(s[key]))s[key]=s[key].filter(p=>!has(p?.motherId));
    for(const id of ids)window.SpousePregnancy.motherDied(eng,id);
    for(const r of read(s.secretFamilyRecords))if(r?.status==='pending'&&has(r.parentIds?.[0]))r.status='canceled';
    // 未成年子女改由还在县城的另一位家长照顾；没有的话记为亲友照护。
    for(const r of read(s.childLifeArchive)){
      const child=r?.child;if(!child||!has(child.custodianId))continue;
      const next=read(r.parents).find(p=>p?.id&&!has(p.id)&&!isUnavailable(eng,p.id)&&eng.findCharacterTarget(p.id)?.char);
      if(next){child.custodianId=next.id;child.custodianName=next.name;}else child.custodianName='亲友';
    }
  }
  // kind: dead 离世，moved 搬离。together=true 时夫妻一起走，婚姻不算离婚。
  function depart(eng,id,kind,{together=false,cause}={}){
    const words=kind==='dead'?LEAVE.dead:kind==='moved'?LEAVE.moved:null,s=eng.state;
    if(!words||!eng.isSandbox?.())return fail('只在沙盒里使用。');
    const index=candidateIndex(eng),p=index.get(id);if(!p)return fail('这位人物已经不在县城。');
    const home=together&&kind==='moved'?read(s.marriages).find(m=>m&&!eng.isMarriageArchived(m)&&same(m,id)):null;
    const people=home?[home.male,home.female]:[p],ids=people.map(x=>x.id),kids=home?read(home.children).filter(c=>c&&eng.getChildAgeMonths(c)<216).length:0;
    if(ids.includes(s.n2?.actorId))return fail('正在扮演的人物不会离开。');
    const rows=people.map(x=>({person:copy(x),archivedRelations:[]}));
    const table=s.a5Departed&&typeof s.a5Departed==='object'&&!Array.isArray(s.a5Departed)?s.a5Departed:{};
    s.a5Departed={...table,...Object.fromEntries(people.map(x=>[x.id,{name:x.name,gender:x.gender,age:x.age,kind,day:day(eng),...(cause==='natural'?{cause,job:x.job,district:x.district}:{}),...(home?{family:home.id}:{})}]))};
    for(const row of rows)archiveOutside(eng,row);
    if(home){window.HouseholdRelations.endMarriage(eng,home);s.marriages=s.marriages.filter(m=>m!==home);}
    for(const row of rows){endPairs(eng,row,words);closeLedgers(eng,row,index);}
    clearPlans(eng,ids);
    for(const x of ids)eject(eng,x);
    window.R4Index?.invalidate?.(eng);
    return {ok:true,ids,names:people.map(x=>x.name),kids,family:Boolean(home)};
  }
  const byRow=(eng,id)=>rows(eng).find(row=>row?.id===id);
  function practice(eng,id,kind,{rng=Math.random}={}){
    const row=byRow(eng,id),ritual=Object.hasOwn(rituals,kind)?rituals[kind]:null;
    if(row?.stage!=='ordained'||!ritual)return fail('只有当前出家人物可以修行。');
    const roll=Number(rng()),safe=Number.isFinite(roll)?Math.max(0,Math.min(.999999,roll)):0;
    const awarded=ritual.min+Math.floor(safe*(ritual.max-ritual.min+1));
    row[ritual.field]=day(eng);
    row.points=(Number(row.points)||0)+awarded;
    const msg=`${ritual.label}完成，获得 ${awarded} 点禅；共 ${row.points} 点。`;
    history(row,msg,eng);eng.saveGame();
    return {ok:true,msg,awarded,points:row.points};
  }
  function milestone(eng,id,action,{confirmed=false}={}){
    const row=byRow(eng,id);
    if(row?.stage!=='ordained'||!Object.hasOwn(limits,action))return fail('请选择当前出家人物和有效的修行选择。');
    if(row.points<limits[action])return fail(`需要 ${limits[action]} 点禅，目前 ${row.points} 点。`);
    if(confirmed!==true)return fail('请先确认这项选择。');
    const name=row.person.name;
    let msg;
    if(action==='cleanse'){
      if(row.cleansed)return fail('这次出家已经完成六根清净。');
      const out=window.MonasticReset.cleanse(eng,row.person);
      if(!out?.ok)return fail(out?.msg||'无法清理当前人物记录。');
      const current=window.AnonymousLedger.countForPerson(eng,row.person.id);
      if(current>0)(eng.state.monasticAnonymousBaselines ||= {})[row.person.id]=current;
      row.cleansed=true;msg=out.msg||'六根清净完成，已清除当前人物的负面记录。';
    }else if(action==='return'){
      row.stage='returned';row.leftDay=day(eng);
      restoreMember(eng,{...row.person,status:'single'},'归家，重新登记');
      msg=`${name}已归家，以单身身份重新进入相亲名册；旧关系不恢复。`;
    }else{
      const reborn=window.MonasticReset.rebirth(eng,row.person);
      if(!reborn?.id||reborn.id===row.person.id)return fail('无法生成重生人物，当前资料未改动。');
      const alias=window.MonasticKin.relabel(eng,row.person.id,reborn.id);
      if(alias?.ok===false)return fail(alias.msg||'无法保存子女历史，未完成重生。');
      row.stage='reborn';row.leftDay=day(eng);row.rebornId=reborn.id;
      restoreMember(eng,reborn,'涅槃重生');
      msg=`${name}已涅槃重生。保留外观与原历程，重新登记为单身；子女档案保留，旧身份的亲缘显示为「涅槃者」。`;
    }
    history(row,msg,eng);eng.saveGame();
    return {ok:true,msg,stage:row.stage,rebornId:row.rebornId};
  }
  const ledgerRows=(eng,actorId='')=>rows(eng).filter(r=>r?.id&&
    (!actorId||r.person?.id===actorId||r.rebornId===actorId));
  function snapshot(eng,actorId=''){
    const s=eng.state, index=candidateIndex(eng);
    const candidates=(actorId?[index.get(actorId)].filter(Boolean):[...index.values()]).sort((a,b)=>String(a.name).localeCompare(String(b.name),'zh-CN')).map(p=>{
      const status=read(s.marriages).some(m=>m&&!eng.isMarriageArchived(m)&&same(m,p.id))?'已婚':
        read(s.dating).some(r=>same(r,p.id))?'交往中':read(s.friends).some(r=>same(r,p.id))?'朋友':'单身';
      return {...p,relationshipLabel:status};
    });
    return {candidates,rows:ledgerRows(eng,actorId),limits};
  }
  const count=(eng,actorId='')=>ledgerRows(eng,actorId).length;
  window.MonasticLife={depart,count,snapshot,enter,practice,milestone,isUnavailable,birthPeople,limits,rituals};
})();
