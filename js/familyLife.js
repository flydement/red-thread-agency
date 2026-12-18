'use strict';

(function(){
  const registry=eng=>Array.isArray(eng.state.independentChildren)?eng.state.independentChildren:[];
  const archived=eng=>Array.isArray(eng.state.childLifeArchive)?eng.state.childLifeArchive:[];
  const plans=eng=>Array.isArray(eng.state.secretFamilyRecords)?eng.state.secretFamilyRecords:[];
  const key=(m,c,i)=>String(c.id||m.id+':child:'+i);
  function householdSources(m){
    return (m?.children||[]).flatMap((child,i)=>{
      if(!child)return [];
      const adults=[m.male,m.female,...(m.outsideRelations||[]).map(r=>r.person)].filter(Boolean);
      const ids=Array.isArray(child.householdParentIds)?child.householdParentIds:
        (!child.householdOrigin?[m.male,m.female].filter(p=>p&&!(child.biologicalToHusband===false&&p.gender==='M')).map(p=>p.id):[]);
      const parents=ids.filter(Boolean).map((id,i)=>({id,name:child.householdParentLabels?.[i]||adults.find(p=>p.id===id)?.name||'未登记姓名'}));
      return [{key:key(m,child,i),child,parents,careIds:child.householdCareIds||[],familyId:m.id}];
    });
  }
  function sources(eng){
    const all=new Map();
    for(const row of archived(eng))if(row?.key&&row.child)all.set(row.key,row);
    for(const m of eng.state.marriages||[])for(const row of householdSources(m))all.set(row.key,row);
    for(const r of plans(eng)){
      if(r.status!=='born'||!r.child||!Array.isArray(r.parentIds))continue;
      if(r.exposed&&all.has(r.child.id))continue;
      all.set(r.child.id,{key:r.child.id,child:r.child,parents:r.parentIds.map((id,i)=>({id,name:r.parentNames?.[i]||'未登记姓名'})),
        careIds:[],secretRef:r.id,familyId:r.familyId||''});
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
  function currentScene(eng,row){
    const ids=available(eng);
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
    for(const row of entries){
      if(row.registered||eng.findCharacterTarget(row.person.id)?.char)continue;
      const scene=currentScene(eng,row);
      if(!scene)continue;
      const person=previous.get(row.person.id)||row.person;
      const src=sources(eng).get(row.key);
      if(src)person.age=Math.max(18,Math.floor(age(eng,src.child)/12)-(row.ageReduction||0));
      row.person=person;
      (pools[scene] ||= []).unshift(person);
    }
  }
  function afterSceneRefresh(eng,scene,list,previous){
    for(const row of registry(eng)){
      if(row.registered||currentScene(eng,row)!==scene||eng.findCharacterTarget(row.person.id)?.char)continue;
      row.person=previous.find(p=>p?.id===row.person.id)||row.person;
      const src=sources(eng).get(row.key);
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
  const getPeople=eng=>registry(eng).map(r=>r.person);
  function reduceAgeOffset(eng,id,change){
    const row=record(eng,id);
    if(row)row.ageReduction=(row.ageReduction||0)+change;
  }
  function choose(eng,id,choice,viewerId=null){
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
    const created={key:id,person,parents:row.parents,secretRef:row.secretRef||null,registered:false};
    eng.state.independentChildren=[...registry(eng),created];
    syncScenes(eng);
    eng.saveGame();
    return {ok:true,msg:`${person.name}已独立，可以去「${window.GAME_CONFIG.SCENES[currentScene(eng,created)]?.name||'县城街区'}」遇到 TA。`};
  }
  function parents(eng,id,viewerId=null){
    const row=record(eng,id);
    return row&&knows(eng,row,viewerId)?row.parents:[];
  }
  function related(eng,a,b){
    if(!a||!b)return false;
    const p=record(eng,a)?.parents||[],q=record(eng,b)?.parents||[];
    return p.some(x=>x.id===b)||q.some(x=>x.id===a)||p.some(x=>q.some(y=>x.id===y.id));
  }
  function forParent(eng,id,privateOnly=false){
    return [...sources(eng).values()].filter(row=>isSecret(eng,row)===privateOnly&&knows(eng,row,id)&&
      (row.parents.some(p=>p.id===id)||row.careIds.includes(id)));
  }
  const status=(eng,row)=>row?{grown:byKey(eng,row.key),adult:age(eng,row.child)>=216,staying:row.child.familyLifeDecision==='stay'}:null;
  window.FamilyLife={related,record,byKey,parents,personFor,status,forParent,view,age,choose,overrideAge,getPeople,reduceAgeOffset,rememberHousehold,syncScenes,afterSceneRefresh,markRegistered,currentScene};
})();
