'use strict';

(function () {
  const entries=eng=>Array.isArray(eng.state.childLifeArchive)?eng.state.childLifeArchive:[];
  const childKey=(m,child,i)=>String(child.id||m.id+':child:'+i);
  const spouses=m=>[m?.male,m?.female].filter(p=>p?.id);
  const canMove=(eng,child)=>child&&child.familyLifeDecision!=='leave'&&eng.getChildAgeMonths(child)<216;

  function childParents(m,child){
    const people=[...spouses(m),...(m.outsideRelations||[]).map(r=>r?.person)].filter(Boolean);
    const ids=Array.isArray(child.householdParentIds)?child.householdParentIds:
      !child.householdOrigin?spouses(m).filter(p=>!(child.fatherUnknown||child.biologicalToHusband===false)||p.gender==='F').map(p=>p.id):[];
    return ids.map((id,i)=>id?{id,name:child.householdParentLabels?.[i]||people.find(p=>p.id===id)?.name||'未登记姓名'}:null).filter(Boolean);
  }

  function choices(eng,m){
    const parents=spouses(m);
    if(parents.length!==2||eng.isMarriageArchived(m))return [];
    return (m.children||[]).flatMap((child,i)=>{
      if(!canMove(eng,child))return [];
      const key=childKey(m,child,i),bio=childParents(m,child);
      const defaultParent=parents.find(p=>p.id===child.custodianId)||
        parents.find(p=>p.gender==='F'&&bio.some(b=>b.id===p.id))||
        parents.find(p=>bio.some(b=>b.id===p.id))||parents[0];
      return [{key,child,defaultId:defaultParent.id}];
    });
  }

  function validate(eng,m,selections){
    if(selections==null)return {ok:true};
    if(typeof selections!=='object'||Array.isArray(selections))return {ok:false,msg:'请选择有效的子女照护归属。'};
    const current=new Set(choices(eng,m).map(r=>r.key)),adults=new Set(spouses(m).map(p=>p.id));
    if(Object.entries(selections).some(([key,id])=>!current.has(key)||!adults.has(id)))
      return {ok:false,msg:'子女或照护人已变化，请重新确认。'};
    return {ok:true};
  }

  function recordSplit(eng,m,selections){
    const records=new Map(entries(eng).filter(r=>r?.key&&r.child).map(r=>[r.key,r]));
    let count=0;
    for(const {key,child,defaultId} of choices(eng,m)){
      const custodianId=Object.hasOwn(selections||{},key)?selections[key]:defaultId;
      const parents=records.get(key)?.parents||childParents(m,child);
      const custodian=spouses(m).find(p=>p.id===custodianId);
      if(!custodian)continue;
      if(!child.id)child.id=key;
      child.custodianId=custodian.id;
      child.custodianName=custodian.name;
      child.householdParentIds=parents.map(p=>p.id);
      child.householdParentLabels=parents.map(p=>p.name);
      // One designated resident caregiver is not a new biological parent.
      const careIds=parents.some(p=>p.id===custodian.id)?[]:[custodian.id];
      child.householdCareIds=careIds;
      records.set(key,{...records.get(key),key,child,parents,careIds,familyId:''});
      count++;
    }
    if(count)eng.state.childLifeArchive=[...records.values()];
    return count;
  }

  function attach(eng,m,{limit=4}={}){
    if(eng.isMarriageArchived(m))return 0;
    const ids=new Set(spouses(m).map(p=>p.id));
    const children=m.children ||= [];
    const known=new Set(children.map((c,i)=>c&&childKey(m,c,i)).filter(Boolean));
    const moved=[];
    for(const row of entries(eng)){
      if(children.length+moved.length>=limit)break;
      const child=row?.child;
      if(!row?.key||known.has(row.key)||!ids.has(child?.custodianId)||!canMove(eng,child))continue;
      // Do not duplicate a child still residing in another active household.
      if((eng.state.marriages||[]).some(other=>other&&other!==m&&!eng.isMarriageArchived(other)&&
        (other.children||[]).some((c,i)=>c&&childKey(other,c,i)===row.key)))continue;
      if(!child.id)child.id=row.key;
      child.householdCareIds=row.parents?.some(p=>p.id===child.custodianId)?[]:[child.custodianId];
      moved.push(child);
      known.add(row.key);
    }
    if(!moved.length)return 0;
    window.FamilyGrowth.syncHousehold(m);
    children.push(...moved);
    children.sort((a,b)=>eng.getChildAgeMonths(b)-eng.getChildAgeMonths(a));
    window.FamilyGrowth.syncHousehold(m);
    return moved.length;
  }

  function forCaregiver(eng,id){
    const all=new Map(entries(eng).filter(r=>r?.key&&r.child).map(r=>[r.key,r.child]));
    for(const m of eng.state.marriages||[]){
      if(eng.isMarriageArchived(m))continue;
      (m.children||[]).forEach((child,i)=>{if(child)all.set(childKey(m,child,i),child);});
    }
    return [...all].flatMap(([key,child])=>child.custodianId===id&&canMove(eng,child)?[{key,child}]:[]);
  }

  window.ChildCustody={choices,validate,recordSplit,attach,forCaregiver};
})();
