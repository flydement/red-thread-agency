'use strict';

(function(){
  const items=value=>Array.isArray(value)?value:[];
  const data=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const isId=value=>typeof value==='string'&&value.length>0;
  const tagged=person=>person?.anonymousSandboxFixture===true&&isId(person.id);
  const names=new Map([
    ['friends','已加入朋友或关系记录'],['dating','已有交往记录'],['marriages','已有婚姻或家庭记录'],
    ['neighborAffairs','已有友邻关系记录'],['relationshipDeskArchive','已有历史关系记录'],
    ['childLifeArchive','已关联子女、亲缘或照护档案'],['independentChildren','已关联子女或成年档案'],
    ['householdPregnancies','已关联家庭孕期'],['detachedSpousePregnancies','已关联孕期'],
    ['secretFamilyRecords','已关联孕期或子女资料'],['anonymousPregnancies','有进行中的匿名孕期']
  ]);
  // These top-level bins themselves are editable. The rest of the save is read-only
  // during inspection, and an existing exact ID reference in it protects the fixture.
  const cleanable=new Set(['members','walkIns','sceneCandidates','pairBonds','anonymousCounts',
    'selectedMaleId','selectedFemaleId']);
  const historyFields=['exes','relationshipHistory','privateContinuations','profileChildIds','outsideRelations',
    'familyPlan','familyChildPlan','spousePregnancyPlan','parentIds','householdParentIds','householdCareIds',
    'custodianId','parentLinks'];

  function objects(root,visit){
    const todo=[root],seen=new Set();
    while(todo.length){
      const value=todo.pop();
      if(!value||typeof value!=='object'||seen.has(value))continue;
      seen.add(value);
      visit(value);
      for(const v of Object.values(value))if(v&&typeof v==='object')todo.push(v);
    }
  }

  function roster(state){
    return [...items(state.members),...items(state.walkIns),
      ...Object.values(data(state.sceneCandidates)).flatMap(items)];
  }

  function tokens(text){
    return typeof text==='string'?(text.includes('|')?text.split('|'):[text]):[];
  }

  function history(person){
    if(person.isUnmarriedPregnant===true||Number.isSafeInteger(person.pregnancyDueDay))return '有进行中的孕期';
    if(person.hasKids===true||Number(person.childrenCount)>0||items(person.profileChildIds).length||
      person.familyLifeKey||person.parentIds?.length||person.custodianId)return '已关联子女、亲缘或照护档案';
    if(Number(person.marriageCount)>0||person.divorcedReturn||person.divorcedBefore||
      items(person.exes).length||items(person.relationshipHistory).length||items(person.privateContinuations).length||
      ['married','dating','friend','household_other'].includes(person.status))return '已有现有或历史关系记录';
    return '';
  }

  function bondIsHistory(value){
    return Object.values(data(value)).some(x=>Array.isArray(x)?x.length>0:
      x&&typeof x==='object'?Object.keys(x).length>0:
      typeof x==='string'?x.trim().length>0:Boolean(x));
  }

  function inspect(eng){
    const state=eng?.state;
    if(!state)return {removable:[],protected:[]};
    const people=roster(state),fixtures=new Map(),rosterIds=new Set(people.map(p=>p?.id).filter(isId));
    // Include fixtures already moved into a relationship so preview does not silently omit them.
    for(const person of people)if(tagged(person))fixtures.set(person.id,{id:person.id,name:String(person.name||'未命名测试角色')});
    objects(state,value=>{
      if(tagged(value)&&!fixtures.has(value.id))fixtures.set(value.id,{id:value.id,name:String(value.name||'未命名测试角色')});
    });
    const blockers=new Map();
    const protect=(id,reason)=>{
      if(fixtures.has(id)&&!blockers.has(id))blockers.set(id,reason);
    };
    const trace=(value,reason)=>{
      for(const id of tokens(value))protect(id,reason);
      objects(value,obj=>{
        for(const [key,child] of Object.entries(obj)){
          for(const id of [...tokens(key),...tokens(child)])protect(id,reason);
        }
      });
    };
    for(const person of people){
      if(!fixtures.has(person?.id))continue;
      if(!tagged(person))protect(person.id,'同一编号仍有未标记人物，已保留');
      else {
        const reason=history(person);
        if(reason)protect(person.id,reason);
      }
    }
    for(const person of people)if(person)for(const key of historyFields)if(person[key])
      trace(person[key],'在其他人物的关系、亲缘或照护档案中有记录');
    for(const [key,val] of Object.entries(state)){
      if(!cleanable.has(key))trace(val,names.get(key)||'仍被游戏存档中的其他记录使用');
    }
    for(const [key,bond] of Object.entries(data(state.pairBonds))){
      if(bondIsHistory(bond))for(const id of tokens(key))protect(id,'已有约会、牵线或关系历史记录');
    }
    const result={removable:[],protected:[]};
    for(const person of [...fixtures.values()].sort((a,b)=>a.name.localeCompare(b.name,'zh-Hans-CN')||a.id.localeCompare(b.id))){
      const reason=blockers.get(person.id)||(!rosterIds.has(person.id)?'只存在于历史或关系档案中':'');
      if(reason)result.protected.push({...person,reason});
      else result.removable.push(person);
    }
    return result;
  }

  function remove(eng,options={}){
    const expectedIds=options?.expectedIds;
    const fail=msg=>({ok:false,msg,removed:0,removedIds:[]});
    if(!Array.isArray(expectedIds)||!expectedIds.length||expectedIds.some(id=>!isId(id))||
      new Set(expectedIds).size!==expectedIds.length)return fail('没有有效的清理预览，请重新查看后再确认。');
    const allowed=new Set(inspect(eng).removable.map(p=>p.id));
    if(allowed.size!==expectedIds.length||expectedIds.some(id=>!allowed.has(id)))
      return fail('可清理名单已变化，未删除任何角色。请重新查看预览。');
    const s=eng.state,discard=p=>tagged(p)&&allowed.has(p.id);
    for(const key of ['members','walkIns'])if(Array.isArray(s[key]))s[key]=s[key].filter(p=>!discard(p));
    for(const [key,pool] of Object.entries(data(s.sceneCandidates)))if(Array.isArray(pool))s.sceneCandidates[key]=pool.filter(p=>!discard(p));
    for(const key of Object.keys(data(s.pairBonds)))if(tokens(key).some(id=>allowed.has(id)))delete s.pairBonds[key];
    for(const key of Object.keys(data(s.anonymousCounts)))if(allowed.has(key))delete s.anonymousCounts[key];
    for(const [field,gender] of [['selectedMaleId','M'],['selectedFemaleId','F']]){
      if(allowed.has(s[field]))s[field]=items(s.members).find(p=>p?.status==='single'&&p.gender===gender)?.id||null;
    }
    eng.saveGame();
    return {ok:true,msg:`已清理 ${allowed.size} 位未关联的匿名沙盒测试角色。已关联的角色与原有档案均未改变。`,
      removed:allowed.size,removedIds:[...allowed]};
  }
  window.AnonymousSandboxCleanup={inspect,remove};
})();
