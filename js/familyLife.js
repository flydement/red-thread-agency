'use strict';

(function(){
  const registry=eng=>Array.isArray(eng.state.independentChildren)?eng.state.independentChildren:[];
  const archived=eng=>Array.isArray(eng.state.childLifeArchive)?eng.state.childLifeArchive:[];
  const plans=eng=>Array.isArray(eng.state.secretFamilyRecords)?eng.state.secretFamilyRecords:[];
  const key=(m,c,i)=>String(c.id||m.id+':child:'+i);
  function confirmedNonBiologicalChildren(m){
    const father=[m?.male,m?.female].find(p=>p?.gender==='M');
    const mother=[m?.male,m?.female].find(p=>p?.gender==='F');
    if(!father?.id||!mother?.id||father.id===mother.id)return [];
    return (m.children||[]).filter(child=>{
      const parents=child?.householdParentIds;
      return Boolean(child?.id&&!child.fatherUnknown&&Array.isArray(parents)&&parents.length===2&&
        parents.every(id=>typeof id==='string'&&id)&&new Set(parents).size===2&&parents.includes(mother.id)&&!parents.includes(father.id));
    });
  }
  function husbandKnowledge(eng,m,id){
    if(!m||eng.isMarriageArchived(m))return [];
    const husband=[m.male,m.female].find(p=>p?.id===id&&p.gender==='M'&&Number.isFinite(p.age)&&p.age>=18);
    return husband?confirmedNonBiologicalChildren(m).map(child=>({child,
      known:Array.isArray(child.parentageKnownToIds)&&child.parentageKnownToIds.includes(id)})):[];
  }
  function setHusbandKnowledge(eng,mid,id,childId,known,{save=true}={}){
    const m=(eng.state.marriages||[]).find(m=>m?.id===mid);
    const row=husbandKnowledge(eng,m,id).find(r=>r.child.id===childId);
    if(!row||typeof known!=='boolean')return {ok:false,msg:'只有可核实非亲生的在场子女可以记录丈夫是否知情。'};
    const ids=new Set(Array.isArray(row.child.parentageKnownToIds)?row.child.parentageKnownToIds:[]);
    if(known){
      ids.add(id);
      const seen=new Set(Array.isArray(m.parentageDisclosedChildIds)?m.parentageDisclosedChildIds:[]);
      if(!seen.has(childId)){
        seen.add(childId);
        m.parentageDisclosedChildIds=[...seen];
        if(!parentageRisk(eng,m).active)m.parentageDisclosure={husbandId:id,day:eng.state.day,attempted:false,forgiven:false};
      }
    }else ids.delete(id);
    row.child.parentageKnownToIds=[...ids];
    if(save)eng.saveGame();
    return {ok:true,msg:known?'已标记丈夫知情，生父记录未改变。':'已标记丈夫未被告知，生父记录未改变。'};
  }
  function parentageRisk(eng,m){
    const record=m?.parentageDisclosure,day=eng.state.day;
    const inactive={active:false,chance:0,remaining:0,attempted:false,forgiven:false};
    if(!Number.isSafeInteger(record?.day)||record.day>day||day-record.day>=30||
      !husbandKnowledge(eng,m,record.husbandId).some(row=>row.known))return inactive;
    const sat=Number.isFinite(m.satisfaction)?m.satisfaction:60;
    const base=sat>=80?.05:sat>=55?.10:.18;
    return {active:true,chance:record.forgiven?base*.4:base,remaining:30-(day-record.day),
      attempted:record.attempted===true,forgiven:record.forgiven===true};
  }
  function parentageDisclosureAction(eng,mid,actorId,choice,childId,rng=Math.random){
    const m=(eng.state.marriages||[]).find(row=>row?.id===mid);
    const wife=[m?.male,m?.female].find(p=>p?.id===actorId&&p.gender==='F'&&Number.isFinite(p.age)&&p.age>=18);
    const husband=[m?.male,m?.female].find(p=>p?.gender==='M');
    if(!wife||!husband||eng.isMarriageArchived(m)||window.MonasticLife?.isUnavailable?.(eng,actorId))
      return {ok:false,msg:'只能以当前妻子身份处理这件事。'};
    if(choice==='tell')return setHusbandKnowledge(eng,mid,husband.id,childId,true);
    const risk=parentageRisk(eng,m);
    if(choice!=='apology'||!risk.active||risk.attempted)
      return {ok:false,msg:'当前没有可处理的告知事件，未扣费。'};
    if(!(Number.isFinite(eng.state.money)&&eng.state.money>=10000))return {ok:false,msg:'余额不足 ¥10,000，未扣费。'};
    const chance=Math.min(.9,Math.max(.2,.2+(Number(m.satisfaction)||0)/130));
    const ok=rng()<chance;
    m.parentageDisclosure.attempted=true;
    m.parentageDisclosure.forgiven=ok;
    eng.state.money-=10000;
    const stats=eng.state.stats ||= {};
    stats.totalExpense=(Number(stats.totalExpense)||0)+10000;
    eng.saveGame();
    return {ok:true,forgiven:ok,msg:ok?'已支付 ¥10,000。对方接受道歉，本次额外离婚风险降至原来的 40%。':
      '已支付 ¥10,000。对方暂未原谅，本次额外离婚风险不变。'};
  }
  function householdSources(m){
    const children=m?.children;
    if(!children?.length)return [];
    const adults=[m.male,m.female,...(m.outsideRelations||[]).map(r=>r.person)].filter(Boolean);
    return children.flatMap((child,i)=>{
      if(!child)return [];
      const ids=Array.isArray(child.householdParentIds)?child.householdParentIds:
        (!child.householdOrigin?[m.male,m.female].filter(p=>p&&!((child.fatherUnknown||child.fromPreMarriage||child.biologicalToHusband===false)&&p.gender==='M')).map(p=>p.id):[]);
      const parents=ids.filter(Boolean).map((id,i)=>({id,name:child.householdParentLabels?.[i]||adults.find(p=>p.id===id)?.name||'未登记姓名'}));
      return [{key:key(m,child,i),child,parents,careIds:child.householdCareIds||[],familyId:m.id}];
    });
  }
  function sources(eng){
    const all=new Map();
    for(const row of archived(eng))if(row?.key&&row.child)all.set(row.key,row);
    const marriages=eng.state.marriages||[];
    for(const m of [...marriages.filter(m=>eng.isMarriageArchived(m)),...marriages.filter(m=>!eng.isMarriageArchived(m))])
      for(const row of householdSources(m))all.set(row.key,row);
    for(const r of plans(eng)){
      if(r.status!=='born'||!r.child||!Array.isArray(r.parentIds))continue;
      if(r.exposed&&all.has(r.child.id))continue;
      all.set(r.child.id,{key:r.child.id,child:r.child,parents:r.parentIds.map((id,i)=>({id,name:r.parentNames?.[i]||'未登记姓名'})),
        careIds:r.careIds||[],secretRef:r.id,familyId:r.familyId||''});
    }
    return all;
  }
  const isSecret=(eng,row)=>Boolean(row?.secretRef&&!plans(eng).find(r=>r.id===row.secretRef)?.exposed);
  const adultMode=eng=>window.HouseholdRelations.adults(eng);
  const knows=(eng,row,viewer)=>!isSecret(eng,row)||adultMode(eng)&&row.parents.some(p=>p.id===viewer);
  const record=(eng,id)=>registry(eng).find(row=>row.person.id===id);
  const byKey=(eng,id)=>registry(eng).find(row=>row.key===id);
  function rememberHousehold(eng,m){
    const byId=new Map(archived(eng).map(row=>[row.key,row]));
    for(const row of householdSources(m))byId.set(row.key,row);
    if(byId.size)eng.state.childLifeArchive=[...byId.values()];
  }
  const birthAge=Object.freeze({minimum:18,motherMax:48,fatherMax:70});
  const ageFits=(person,gender,max)=>person?.gender===gender&&Number.isFinite(person.age)&&person.age>=birthAge.minimum&&person.age<=max;
  const canStartPregnancy=person=>ageFits(person,'F',birthAge.motherMax)&&!window.N2?.protected(person.id);
  const canFatherBirth=person=>ageFits(person,'M',birthAge.fatherMax)&&!window.N2?.protected(person.id);
  const birthAgeLabel=`女方 ${birthAge.minimum}–${birthAge.motherMax} 岁、男方 ${birthAge.minimum}–${birthAge.fatherMax} 岁`;
  const pregnancyMax=270;
  const canBePregnant=person=>person?.gender==='F'&&person.age>=18&&person.isUnmarriedPregnant===true;
  function normalizePregnancy(person,day,remaining=120){
    if(!canBePregnant(person))return null;
    if(!Number.isSafeInteger(person.pregnancyDueDay)||person.pregnancyDueDay<1||person.pregnancyDueDay>day+pregnancyMax)
      person.pregnancyDueDay=day+remaining;
    return person.pregnancyDueDay;
  }
  function calendarAt(eng,day){
    const s=eng.state, current=((s.year||1)-1)*360+((s.month||1)-1)*30+(s.dayOfMonth||1)-1;
    const at=Math.max(0,current+day-s.day);
    return {year:Math.floor(at/360)+1,month:Math.floor(at%360/30)+1,day:at%30+1};
  }
  function premaritalFather(person){
    const father=person?.premaritalFather;
    return typeof father?.id==='string'&&father.id&&father.id!==person?.id&&typeof father.name==='string'&&father.name.trim()?
      {id:father.id,name:father.name}:null;
  }
  function pregnancyInfo(eng,person,{includeAnonymous=true}={}){
    if(!canBePregnant(person)){
      const anonymous=includeAnonymous&&person?.id&&window.AnonymousLedger?.activeForMother(eng,person.id);
      if(!anonymous)return null;
      return {...calendarAt(eng,anonymous.dueDay),remaining:Math.max(0,anonymous.dueDay-eng.state.day),anonymous:true};
    }
    const due=Number.isSafeInteger(person.pregnancyDueDay)?person.pregnancyDueDay:eng.state.day+120;
    return {...calendarAt(eng,due),remaining:Math.max(0,due-eng.state.day),father:premaritalFather(person)};
  }
  // Share one birth mutex across player-visible and private systems without disclosing its source.
  function pregnancyOccupied(eng,motherId,knownMother=null){
    if(!motherId)return false;
    const mother=knownMother?.id===motherId?knownMother:
      eng.findCharacterTarget?.(motherId)?.char||
      window.HouseholdRelations?.deskCases?.(eng).find(c=>c.row.person?.id===motherId)?.row.person;
    if(canBePregnant(mother)||window.SpousePregnancy?.activeForMother(eng,motherId)||window.AnonymousLedger?.activeForMother(eng,motherId))return true;
    if(plans(eng).some(r=>r?.parentIds?.[0]===motherId&&
        (window.SecretFamily?.scheduled?.(r)??r.status==='pending')))return true;
    const hasPublic=window.HouseholdRelations?.hasActiveBirthForMother;
    if(hasPublic)return hasPublic(eng,motherId);
    return (eng.state.marriages||[]).some(m=>!eng.isMarriageArchived(m)&&
      ['birth','pressure_birth'].includes(m?.familyChildPlan?.kind)&&m.familyChildPlan.parentIds?.[0]===motherId);
  }
  // Count both existing children and committed household slots. Completed hidden births count
  // until placed in a household; a child already on the household card is only counted once.
  function reservedChildren(eng,m){
    if(!m)return 0;
    const children=(m.children||[]).filter(Boolean);
    const childIds=new Set(children.map(c=>c.id).filter(Boolean));
    const women=[m.male,m.female].filter(p=>p?.gender==='F'&&p.id);
    const womenIds=new Set(women.map(p=>p.id));
    const rows=new Set((m.outsideRelations||[]).filter(Boolean).map(r=>r.id));
    const hidden=plans(eng).filter(r=>r&&!r.copiedTo&&!childIds.has(r.child?.id)&&
      (r.status==='born'||(window.SecretFamily?.scheduled?.(r)??r.status==='pending'))&&
      (r.familyId===m.id||rows.has(r.rowId)||womenIds.has(r.parentIds?.[0]))).length;
    const pregnancies=women.reduce((total,p)=>total+Number(Boolean(canBePregnant(p)||window.SpousePregnancy?.activeForMother(eng,p.id)||window.AnonymousLedger?.activeForMother(eng,p.id))),0);
    const publicSlots=window.HouseholdRelations?.pendingBirthCount?
      window.HouseholdRelations.pendingBirthCount(eng,m):Number(Boolean(m.familyChildPlan));
    return children.length+hidden+pregnancies+publicSlots;
  }
  function roster(eng,{includeOrdained=false}={}){
    const s=eng.state,groups=new Map();
    const add=person=>{
      if(!person?.id||!includeOrdained&&window.MonasticLife?.isUnavailable(eng,person.id))return;
      if(!groups.has(person.id))groups.set(person.id,[]);
      const list=groups.get(person.id);
      if(!list.includes(person))list.push(person);
    };
    const activeMarriages=(s.marriages||[]).filter(m=>m&&!eng.isMarriageArchived(m));
    // An outside role can coexist with a later marriage; its snapshot must not become the primary profile.
    for(const m of activeMarriages){add(m.male);add(m.female);}
    for(const r of s.dating||[]){add(r.male);add(r.female);}
    for(const p of s.members||[])add(p);
    for(const m of activeMarriages)for(const row of m.outsideRelations||[])add(row?.person);
    for(const r of s.friends||[]){add(r.male);add(r.female);}
    if(includeOrdained)for(const p of window.MonasticLife?.birthPeople(eng)||[])add(p);
    // 邂逅后成为私密伴侣的人没有登记，资料随私密伴侣记录保存。
    for(const t of s.privateCompanionThreads||[])if(t?.guest&&!t.monasticClosed)add(t.guest);
    for(const people of groups.values())for(const person of people)
      for(const row of window.HouseholdRelations?.continuations?.(person)||[])add(row?.person);
    return groups;
  }
  function premaritalLinks(eng,id){
    return archived(eng).filter(r=>(r.child?.fromPreMarriage||r.child?.fatherUnknown)&&r.parents?.some(p=>p.id===id))
      .map(r=>({key:r.key,child:r.child,own:true,care:false,legacyIncluded:false}));
  }
  function attachPremaritalChildren(eng,m){
    if(!m||eng.isMarriageArchived(m))return;
    const ids=new Set([m.male?.id,m.female?.id].filter(Boolean));
    const children=m.children ||= [];
    const exists=new Set(children.map(c=>c.id).filter(Boolean));
    const additions=archived(eng).filter(r=>(r.child?.fromPreMarriage||r.child?.fatherUnknown)&&!exists.has(r.child.id)&&
      !r.child.custodianId&&r.child.familyLifeDecision!=='leave'&&eng.getChildAgeMonths(r.child)<216&&ids.has(r.parents?.[0]?.id));
    if(!additions.length)return;
    window.FamilyGrowth.syncHousehold(m);
    for(const r of additions){children.push(r.child);r.familyId=m.id;}
    window.FamilyGrowth.syncHousehold(m);
  }
  function hydratePregnancies(eng){
    const s=eng.state;
    for(const people of roster(eng,{includeOrdained:true}).values()){
      const anchor=people.find(p=>canBePregnant(p)&&Number.isSafeInteger(p.pregnancyDueDay));
      const mother=anchor||people.find(canBePregnant);
      if(!mother)continue;
      const due=normalizePregnancy(mother,s.day);
      const known=people.filter(canBePregnant).map(premaritalFather).find(Boolean);
      for(const p of people)if(canBePregnant(p)){
        p.pregnancyDueDay=due;
        if(known)p.premaritalFather={...known};
      }
    }
    for(const m of s.marriages||[]){
      const mother=[m.male,m.female].find(p=>p?.gender==='F');
      const older=(m.children||[]).filter(c=>c?.fromPreMarriage===true&&!Array.isArray(c.householdParentIds));
      if(mother&&older.length){
        window.FamilyGrowth.syncHousehold(m);
        for(const child of older){
          const id=key(m,child,m.children.indexOf(child));
          if(!child.id)child.id=id;
          Object.assign(child,{fatherUnknown:true,biologicalToHusband:false,householdParentIds:[mother.id],householdParentLabels:[mother.name]});
          for(const p of [m.male,m.female])if(p&&p.id!==mother.id)
            p.profileChildIds=(p.profileChildIds||[]).filter(k=>k!==child.id);
        }
        window.FamilyGrowth.syncHousehold(m);
        rememberHousehold(eng,m);
      }
    }
    for(const m of s.marriages||[])attachPremaritalChildren(eng,m);
  }
  function settlePregnancies(eng){
    const s=eng.state;
    const byMother=new Map();
    for(const m of s.marriages||[])if(!eng.isMarriageArchived(m))
      for(const p of [m.male,m.female])if(p?.gender==='F')byMother.set(p.id,m);
    let born=0;
    for(const people of roster(eng,{includeOrdained:true}).values()){
      const primary=people[0];
      if(!canBePregnant(primary))continue;
      const due=normalizePregnancy(primary,s.day);
      if(due>s.day)continue;
      const dob=calendarAt(eng,due),id='kid_'+(eng.uid++);
      const names=['小满','豆豆','小禾','安安','柚子','小雨','念念','星星'];
      const father=people.map(premaritalFather).find(Boolean),parents=[{id:primary.id,name:primary.name},...(father?[father]:[])];
      const child={id,nickname:names[eng.uid%names.length],gender:Math.random()<.5?'f':'m',
        birthYear:dob.year,birthMonth:dob.month,birthDay:dob.day,age:0,lastAgedYear:s.year,
        fromPreMarriage:true,fatherUnknown:!father,biologicalToHusband:!!father&&
          [byMother.get(primary.id)?.male,byMother.get(primary.id)?.female].some(p=>p?.id===father.id),
        householdParentIds:parents.map(p=>p.id),householdParentLabels:parents.map(p=>p.name),gifted:false};
      window.FamilyGrowth.syncPerson(eng,primary);
      const knownFather=father&&eng.findCharacterTarget?.(father.id)?.char;
      if(knownFather)window.FamilyGrowth.syncPerson(eng,knownFather);
      (s.childLifeArchive ||= []).push({key:id,child,parents,careIds:[],familyId:''});
      if(knownFather)window.FamilyGrowth.syncPerson(eng,knownFather);
      for(const p of people){
        p.isUnmarriedPregnant=false;
        delete p.pregnancyDueDay;
        delete p.premaritalFather;
        window.FamilyGrowth.syncPerson(eng,p);
      }
      attachPremaritalChildren(eng,byMother.get(primary.id));
      s.stats.births=(s.stats.births||0)+1;
      // Keep the birth entry in the mother's profile, not a town-wide announcement of paternity.
      born++;
    }
    return born;
  }
  const age=(eng,child)=>eng.getChildAgeMonths(child);
  function overrideAge(eng,id,viewerId,value){
    const row=view(eng,id,viewerId);
    if(!eng.canUseSandboxTools()||!row)return {ok:false,msg:'仅可在沙盒测试可见的子女档案。'};
    if(value===null){
      delete row.child.sandboxAge;
    }else{
      if(!Number.isInteger(value)||value<0||value>18)return {ok:false,msg:'子女年龄可设为 0–18 的整数。'};
      if(byKey(eng,id)&&value<18)return {ok:false,msg:'这位子女已经独立，不能把在街区活动的成年人改回未成年。'};
      row.child.sandboxAge={years:value,month:(eng.state.year||1)*12+(eng.state.month||1)};
    }
    const independent=byKey(eng,id);
    if(independent){
      const current=personFor(eng,independent),years=Math.floor(age(eng,row.child)/12);
      current.age=Math.max(18,years-(independent.ageReduction||0));
      independent.person.age=current.age;
      eng.syncCharacterPortrait(current,{preferOccupation:false});
    }
    eng.saveGame();
    return {ok:true,msg:value===null?'这位子女已恢复自然年龄。':`只为这位子女设置了 ${value} 岁，之后仍随时间增长。`};
  }
  const available=eng=>Object.keys(window.GAME_CONFIG.SCENES).filter(id=>id!=='shop'&&
    Number(window.GAME_CONFIG.SCENES[id].unlockLevel||0)<=eng.state.level);
  function hash(s){let h=2166136261;for(const x of s)h=Math.imul(h^x.charCodeAt(0),16777619);return h>>>0;}
  function currentScene(eng,row,ids=available(eng)){
    return ids.length?ids[(hash(row.person.id)+eng.state.day)%ids.length]:null;
  }
  function personFor(eng,row){
    return eng.findCharacterTarget(row.person.id)?.char||
      Object.values(eng.state.sceneCandidates||{}).flat().find(p=>p?.id===row.person.id)||row.person;
  }
  function syncScenes(eng){
    const entries=registry(eng);
    if(!entries.length)return;
    const pools=eng.state.sceneCandidates ||= {};
    const previous=new Map(Object.values(pools).flat().filter(p=>p?.familyLifeKey).map(p=>[p.id,p]));
    for(const [scene,list] of Object.entries(pools)){
      if(Array.isArray(list))pools[scene]=list.filter(p=>!p?.familyLifeKey);
    }
    const scenes=available(eng);
    let index;
    for(const row of entries){
      if(row.registered||window.MonasticLife?.isUnavailable(eng,row.person.id)||eng.findCharacterTarget(row.person.id)?.char)continue;
      const scene=currentScene(eng,row,scenes);
      if(!scene)continue;
      const person=previous.get(row.person.id)||row.person;
      const src=(index ||= sources(eng)).get(row.key);
      if(src)person.age=Math.max(18,Math.floor(age(eng,src.child)/12)-(row.ageReduction||0));
      row.person=person;
      (pools[scene] ||= []).unshift(person);
    }
  }
  function afterSceneRefresh(eng,scene,list,previous){
    const entries=registry(eng);
    if(!entries.length)return;
    const scenes=available(eng);
    let index;
    for(const row of entries){
      if(row.registered||window.MonasticLife?.isUnavailable(eng,row.person.id)||currentScene(eng,row,scenes)!==scene||eng.findCharacterTarget(row.person.id)?.char)continue;
      row.person=previous.find(p=>p?.id===row.person.id)||row.person;
      const src=(index ||= sources(eng)).get(row.key);
      if(src)row.person.age=Math.max(18,Math.floor(age(eng,src.child)/12)-(row.ageReduction||0));
      list.unshift(row.person);
    }
  }
  function markRegistered(eng,id){const row=record(eng,id);if(row)row.registered=true;}
  function view(eng,id,viewerId=null){
    const row=sources(eng).get(id);
    if(!row||!knows(eng,row,viewerId))return null;
    if(viewerId&&!row.parents.some(p=>p.id===viewerId)&&!row.careIds.includes(viewerId))return null;
    return row;
  }
  const parentageTestFee=500;
  const savedTests=eng=>Array.isArray(eng.state.childParentageTests)?eng.state.childParentageTests:[];
  function parentageTestOptions(eng,id,viewerId=null){
    const row=view(eng,id,viewerId);
    if(!row)return [];
    const people=new Map();
    const add=person=>{
      if(!person?.id||!person.name||people.has(person.id))return;
      const label=window.MonasticKin?.parentLabel(eng,person.id,person.name);
      if(label?.detached)return;
      people.set(person.id,{id:person.id,name:person.name});
    };
    for(const p of row.parents)add(p);
    if(!isSecret(eng,row)){
      const home=(eng.state.marriages||[]).find(m=>m?.id===row.familyId&&!eng.isMarriageArchived(m));
      for(const p of [home?.male,home?.female])add(p);
      for(const id of new Set([row.child.custodianId,...(row.careIds||[])].filter(Boolean)))
        add(eng.findCharacterTarget?.(id)?.char||(row.child.custodianId===id?{id,name:row.child.custodianName}:null));
    }
    return [...people.values()].map(p=>({...p,result:savedTests(eng).find(r=>r?.key===row.key&&r?.personId===p.id)?.result||null}));
  }
  function compareParentage(eng,key,viewerId,personId){
    const row=view(eng,key,viewerId);
    const person=parentageTestOptions(eng,key,viewerId).find(p=>p.id===personId);
    if(!row||!person)return {ok:false,msg:'请选择这份子女档案中可以比对的人物。'};
    const recorded=Array.isArray(row.child.householdParentIds)?row.child.householdParentIds:
      (row.secretRef?row.parents.map(p=>p.id):[]);
    const known=new Set(recorded.filter(id=>typeof id==='string'&&id));
    const exact=known.has(person.id);
    if(!exact&&(row.child.fatherUnknown||known.size!==2))
      return {ok:false,msg:'现有亲生记录不完整，无法判定这位人物是否亲生，未扣款。'};
    const result=exact?'biological':'not_biological',label=result==='biological'?'亲生':'非亲生';
    if(person.result===result)return {ok:true,result,msg:`${person.name}：${label}（已有鉴定结果，未重复扣款）。`};
    if(!Number.isFinite(eng.state.money)||eng.state.money<parentageTestFee)
      return {ok:false,msg:'需要 ¥500 游戏币，余额不足，未扣款。'};
    eng.state.money-=parentageTestFee;
    const stats=eng.state.stats ||= {};
    stats.totalExpense=(Number(stats.totalExpense)||0)+parentageTestFee;
    eng.state.childParentageTests=[...savedTests(eng).filter(r=>!(r?.key===row.key&&r?.personId===person.id)),
      {key:row.key,personId:person.id,result}];
    eng.saveGame();
    return {ok:true,result,msg:`${person.name}：${label}。已扣除 ¥500 游戏币；亲子登记与告知状态不变。`};
  }

  // For one synchronous read-only render. Never retain this lookup between renders.
  function publicLookup(eng){
    let index;
    return id=>{
      const row=(index ||= sources(eng)).get(id);
      return row&&!isSecret(eng,row)?row:null;
    };
  }
  const getPeople=eng=>registry(eng).map(r=>r.person);
  function reduceAgeOffset(eng,id,change){
    const row=record(eng,id);
    if(row)row.ageReduction=(row.ageReduction||0)+change;
  }
  function choose(eng,id,choice,viewerId=null,{save=true}={}){
    const row=sources(eng).get(id);
    if(!row||!knows(eng,row,viewerId)||age(eng,row.child)<216)return {ok:false,msg:'子女须年满 18 岁，且当前档案可见。'};
    if(viewerId&&!row.parents.some(p=>p.id===viewerId)&&!row.careIds.includes(viewerId))return {ok:false,msg:'仅可从有关联的家庭档案处理。'};
    if(byKey(eng,id))return {ok:false,msg:'已独立生活，不会重复生成。'};
    if(choice==='stay'){
      row.child.familyLifeDecision='stay';
      eng.saveGame();
      return {ok:true,msg:'选择继续住在家里，以后还可以决定独立。'};
    }
    if(choice!=='leave')return {ok:false,msg:'请选择留家或独立。'};
    const scenes=available(eng),district=scenes[Math.floor(Math.random()*scenes.length)]||'park';
    const gender=['f','F'].includes(row.child.gender)?'F':'M';
    const person=eng.generateRandomCharacter(district,{forceRandom:true,youngAdult:true,gender});
    Object.assign(person,{age:Math.floor(age(eng,row.child)/12),name:row.child.nickname||person.name,status:'single',familyLifeKey:id,
      source:'独立生活 · 街区偶遇',needsParentConfirm:false,marital:'未婚',marriageCount:0,hasKids:false,isUnmarriedPregnant:false});
    row.child.familyLifeDecision='leave';
    const created={key:id,person,parents:row.parents,fatherUnknown:row.child.fatherUnknown===true,secretRef:row.secretRef||null,registered:false};
    eng.state.independentChildren=[...registry(eng),created];
    syncScenes(eng);
    if(save)eng.saveGame();
    return {ok:true,msg:`${person.name}已独立，可以去「${window.GAME_CONFIG.SCENES[currentScene(eng,created)]?.name||'县城街区'}」遇到 TA。`};
  }
  function parents(eng,id,viewerId=null){
    const row=record(eng,id);
    return row&&knows(eng,row,viewerId)?row.parents:[];
  }
  function related(eng,a,b){
    if(!a||!b)return false;
    const p=(record(eng,a)?.parents||[]).filter(x=>x?.id),q=(record(eng,b)?.parents||[]).filter(x=>x?.id);
    const same=(x,y)=>window.MonasticKin?.sameLineage(eng,x,y)??x===y;
    return (a!==b&&same(a,b))||p.some(x=>same(x.id,b))||q.some(x=>same(x.id,a))||p.some(x=>q.some(y=>same(x.id,y.id)));
  }
  function forParent(eng,id,privateOnly=false){
    if(window.MonasticKin?.isDetached(eng,id))return [];
    return [...sources(eng).values()].filter(row=>isSecret(eng,row)===privateOnly&&knows(eng,row,id)&&
      (row.parents.some(p=>p.id===id)||row.careIds.includes(id)));
  }
  const status=(eng,row)=>row?{grown:byKey(eng,row.key),adult:age(eng,row.child)>=216,staying:row.child.familyLifeDecision==='stay'}:null;
  window.FamilyLife={parentageTestFee,parentageTestOptions,compareParentage,confirmedNonBiologicalChildren,husbandKnowledge,setHusbandKnowledge,parentageRisk,parentageDisclosureAction,roster,birthAge,canStartPregnancy,canFatherBirth,birthAgeLabel,calendarAt,pregnancyInfo,pregnancyOccupied,reservedChildren,normalizePregnancy,hydratePregnancies,settlePregnancies,attachPremaritalChildren,premaritalLinks,related,record,byKey,parents,personFor,status,forParent,view,publicLookup,age,choose,overrideAge,getPeople,reduceAgeOffset,rememberHousehold,syncScenes,afterSceneRefresh,markRegistered,currentScene};
})();
