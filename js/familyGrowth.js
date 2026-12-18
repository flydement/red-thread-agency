'use strict';

(function(){
  const integer=value=>Number.isFinite(Number(value))&&value!==null&&value!==''?Math.max(0,Math.floor(Number(value))):0;
  const adultsOf=m=>[m?.male,m?.female,...(m?.outsideRelations||[]).map(row=>row?.person)].filter(p=>p?.id);
  const keyFor=(m,c,i)=>String(c.id||m.id+':child:'+i);
  function links(m,id){
    if(!id||!Array.isArray(m?.children))return [];
    const spouse=id===m.male?.id||id===m.female?.id;
    return m.children.flatMap((c,i)=>{
      if(!c)return [];
      const explicit=Array.isArray(c.householdParentIds);
      const own=explicit?c.householdParentIds.includes(id):!c.householdOrigin&&spouse&&
        (!(c.fatherUnknown||c.fromPreMarriage||c.biologicalToHusband===false)||adultsOf(m).find(p=>p.id===id)?.gender==='F');
      const care=!own&&Array.isArray(c.householdCareIds)&&c.householdCareIds.includes(id);
      if(!own&&!care)return [];
      // Older shared-care plans incremented only the outside participant's legacy scalar.
      const legacyIncluded=Boolean(c.householdOrigin&&(own||care&&!spouse&&!c.householdParentIds?.length));
      return [{key:keyFor(m,c,i),child:c,own,care,legacyIncluded}];
    });
  }
  function countData(person,current){
    const ledger=Array.isArray(person.profileChildIds);
    const legacy=integer(person.childrenCount);
    const base=ledger?integer(person.profileChildBase):Math.max(0,legacy-new Set(current.filter(x=>x.legacyIncluded).map(x=>x.key)).size);
    const ids=new Set(ledger?person.profileChildIds.filter(x=>typeof x==='string'):[]);
    for(const entry of current)if(entry.own)ids.add(entry.key);
    const unknown=ledger?Boolean(person.profileChildUnknown):Boolean(person.hasKids&&!legacy&&!current.some(x=>x.own||x.care));
    return {base,ids,unknown};
  }
  function allLinks(eng,person){
    return [...(eng.state.marriages||[]).flatMap(m=>links(m,person.id)),
      ...window.SecretFamily.publicLinks(eng,person.id),...window.FamilyLife.premaritalLinks(eng,person.id),
      ...window.SpousePregnancy.archiveLinks(eng,person.id),...window.HouseholdRelations.birthLinks(eng,person.id),
      ...window.ChildCustody.forCaregiver(eng,person.id).filter(({child})=>!(child.householdParentIds||[]).includes(person.id))
        .map(({key,child})=>({key,child,own:false,care:true,legacyIncluded:false}))];
  }
  function profileChildren(eng,person){
    const current=allLinks(eng,person);
    const {base,ids,unknown}=countData(person,current);
    const partners=new Set(current.filter(x=>x.care&&!ids.has(x.key)).map(x=>x.key));
    return {count:base+ids.size+(unknown?1:0),atLeast:unknown,care:partners.size};
  }
  function syncCount(person,current){
    const {base,ids,unknown}=countData(person,current);
    person.profileChildBase=base;
    person.profileChildUnknown=unknown;
    person.profileChildIds=[...ids];
    person.childrenCount=base+ids.size+(unknown?1:0);
    person.hasKids=person.childrenCount>0;
  }
  function syncPerson(eng,person){syncCount(person,allLinks(eng,person));}
  function syncHousehold(m){
    for(const person of adultsOf(m))syncCount(person,links(m,person.id));
  }

  const stages=[
    {key:'infant',max:36,title:'日常照护',intro:'作息和陪伴都需要安排，家里想先定一个可执行的方案。',choices:[
      {key:'routine',label:'分担作息与照护',fee:0,well:4,learn:0,sat:5},
      {key:'supplies',label:'置办照护用品',fee:100,well:8,learn:0,sat:3},
      {key:'picture',label:'睡前共读图画书',fee:0,well:2,learn:4,sat:3}]},
    {key:'preschool',max:72,title:'入园适应',intro:'孩子到了尝试集体生活的年纪，决定从哪一步开始。',choices:[
      {key:'play',label:'先到社区亲子角练习',fee:0,well:6,learn:2,sat:4},
      {key:'class',label:'报名入园体验活动',fee:120,well:4,learn:7,sat:2},
      {key:'practice',label:'在家练习自己收拾书包',fee:0,well:3,learn:4,sat:3}]},
    {key:'school',max:144,title:'入学与兴趣',intro:'新学段开始了，家里需要在陪伴和学习投入之间做选择。',choices:[
      {key:'library',label:'一起熟悉上学路线和图书角',fee:0,well:5,learn:3,sat:4},
      {key:'interest',label:'选一门孩子想学的兴趣课',fee:180,well:3,learn:9,sat:2},
      {key:'buddy',label:'跟同学组成互助学习小组',fee:0,well:4,learn:5,sat:3}]},
    {key:'teen',max:180,title:'青春期的自主选择',intro:'孩子开始有自己的想法，家里考虑给多少空间和支持。',choices:[
      {key:'listen',label:'听孩子自己定一个目标',fee:0,well:7,learn:3,sat:5},
      {key:'project',label:'提供一笔兴趣项目预算',fee:220,well:4,learn:10,sat:2},
      {key:'mentor',label:'约老师聊聊兴趣和升学方向',fee:0,well:4,learn:5,sat:4}]},
    {key:'career',max:216,title:'升学与职业探索',intro:'孩子想知道毕业后有哪些路，不必现在给一辈子定方向。',choices:[
      {key:'openDay',label:'参加学校开放日，自己比较',fee:0,well:3,learn:5,sat:3},
      {key:'shadow',label:'陪孩子报名行业体验',fee:120,well:5,learn:8,sat:3},
      {key:'plan',label:'写一份可修改的升学计划',fee:0,well:5,learn:4,sat:4}]}
  ];
  const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
  function education(eng,child){
    const stage=stages.find(s=>window.FamilyLife.age(eng,child)<s.max)||null;
    const done=Boolean(stage&&child?.growthHistory?.some(r=>r.stage===stage.key));
    return {stage,done};
  }
  function chooseFromProfile(eng,key,viewer,choiceKey){
    const row=window.FamilyLife.view(eng,key,viewer||null);
    if(!row)return {ok:false,msg:'这件成长事项不可查看。'};
    const privateLink=Boolean(row.secretRef&&window.SecretFamily.forPerson(eng,viewer).some(r=>r.child?.id===key));
    const m=(eng.state.marriages||[]).find(x=>x.id===row.familyId&&!eng.isMarriageArchived(x));
    const familyRow=m&&list(eng,m).find(x=>x.key===key);
    if(familyRow&&!privateLink)return choose(eng,m.id,key,familyRow.stage?.key,choiceKey);
    if(!viewer)return {ok:false,msg:'请从家庭面板或人物资料打开成长事项。'};
    const {stage,done}=education(eng,row.child);
    const a=!done&&stage?.choices.find(x=>x.key===choiceKey);
    if(!a)return {ok:false,msg:'这个成长事项已完成，或已进入下一阶段。'};
    if(eng.state.money<a.fee)return {ok:false,msg:`现金不足 ¥${a.fee}。`};
    eng.state.money-=a.fee;
    eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+a.fee;
    const child=row.child,scores=child.growthScores||{};
    child.growthScores={well:clamp(integer(scores.well??50)+a.well),learn:clamp(integer(scores.learn??50)+a.learn)};
    child.growthHistory=[...(child.growthHistory||[]),{stage:stage.key,title:stage.title,choice:a.label,date:eng.getDateString()}];
    eng.saveGame();
    return {ok:true,msg:privateLink?'已记录成长选择，不改变公开家庭资料。':`已记录「${a.label}」。`};
  }
  function list(eng,m){
    if(!m||eng.isMarriageArchived(m))return [];
    return (m.children||[]).flatMap((child,i)=>{
      if(!child)return [];
      const age=window.FamilyLife.age(eng,child);
      const stage=stages.find(s=>age<s.max)||null;
      const history=Array.isArray(child.growthHistory)?child.growthHistory:[];
      const done=Boolean(stage&&history.some(h=>h.stage===stage.key));
      return [{key:keyFor(m,child,i),child,age,stage,history,done}];
    });
  }
  function cooldown(eng,m){return Math.max(0,integer(m?.familyGrowthNextDay)-integer(eng.state.day));}
  function choose(eng,mid,childKey,stageKey,choiceKey){
    const m=(eng.state.marriages||[]).find(m=>m.id===mid);
    const row=list(eng,m).find(x=>x.key===childKey);
    if(!row?.stage||row.stage.key!==stageKey||row.done)return {ok:false,msg:'这个成长事项已经处理，或孩子到了下一阶段。'};
    const wait=cooldown(eng,m);
    if(wait)return {ok:false,msg:`这个家庭 ${wait} 天后可以处理下一件成长事项。`};
    const a=row.stage.choices.find(x=>x.key===choiceKey);
    if(!a)return {ok:false,msg:'请选择一个有效的成长方案。'};
    if(eng.state.money<a.fee)return {ok:false,msg:`现金不足 ¥${a.fee}。`};
    eng.state.money-=a.fee;
    eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+a.fee;
    m.satisfaction=clamp((Number.isFinite(m.satisfaction)?m.satisfaction:50)+a.sat);
    const child=row.child;
    const scores=child.growthScores||{};
    child.growthScores={well:clamp(integer(scores.well??50)+a.well),learn:clamp(integer(scores.learn??50)+a.learn)};
    child.growthHistory=[...row.history,{stage:row.stage.key,title:row.stage.title,choice:a.label,date:eng.getDateString()}];
    m.familyGrowthNextDay=integer(eng.state.day)+30;
    eng.saveGame();
    return {ok:true,msg:`${child.nickname||'孩子'}：已安排「${a.label}」。`};
  }
  window.FamilyGrowth={profileChildren,syncPerson,syncHousehold,list,cooldown,choose,education,chooseFromProfile,choosePrivate:chooseFromProfile};
})();
