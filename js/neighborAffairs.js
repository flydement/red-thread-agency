'use strict';

(function(){
  const threshold=70, MAX_THREADS=80, MAX_HISTORY=18;
  const tones=Object.freeze({
    chat:Object.freeze({label:'邻里闲聊',gain:8,cost:0}),
    help:Object.freeze({label:'街坊互助',gain:12,cost:0}),
    tea:Object.freeze({label:'茶馆深聊',gain:18,cost:80})
  });
  const adult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18);
  const enabled=eng=>window.HouseholdRelations.adults(eng);
  const rows=eng=>Array.isArray(eng.state.neighborAffairs)?eng.state.neighborAffairs:[];
  const find=(eng,id)=>rows(eng).find(r=>r?.id===id);
  const result=(ok,msg,extra={})=>({ok,msg,...extra});
  const validMarriage=(eng,m)=>Boolean(m&&!eng.isMarriageArchived(m)&&adult(m.male)&&adult(m.female)&&m.male.id!==m.female.id);
  function eligible(eng){
    const byId=new Map();
    for(const m of eng.state.marriages||[]){
      if(!validMarriage(eng,m))continue;
      for(const [person,spouse] of [[m.male,m.female],[m.female,m.male]])
        if(!byId.has(person.id))byId.set(person.id,{person,spouse,marriage:m});
    }
    return byId;
  }
  const publicPerson=(person,m=null,spouse=null)=>({id:person.id,name:person.name,gender:person.gender,age:person.age,
    spouseName:spouse?.name||'',familyId:m?.id||null,married:Boolean(m)});
  function livePeople(eng,entry,index=eligible(eng)){
    return (entry.participantIds||[]).map((id,i)=>{
      const match=index.get(id);
      if(match)return match;
      const known=eng.findCharacterTarget(id)?.char;
      const old=entry.originals?.[i];
      return {person:known||{id,name:old?.name||'未登记姓名',gender:old?.gender,age:old?.age},marriage:null,spouse:null};
    });
  }
  function originalMarriage(eng,entry,i){
    const data=entry.originals?.[i];
    return data&&(eng.state.marriages||[]).find(m=>validMarriage(eng,m)&&m.id===data.marriageId&&
      [m.male.id,m.female.id].includes(data.id)&&[m.male.id,m.female.id].includes(data.spouseId));
  }
  const usableEntry=(entry)=>Boolean(entry?.id&&!entry.monasticClosed&&entry.participantIds?.length===2&&entry.participantIds[0]!==entry.participantIds[1]);
  function history(entry){
    if(Array.isArray(entry.history))return entry.history.filter(row=>row&&typeof row.text==='string').slice(0,MAX_HISTORY);
    return entry.note?[{day:entry.updatedDay||entry.createdDay||null,text:entry.note}]:[];
  }
  function saveNote(eng,entry,msg,extra={}){
    entry.history=[{day:eng.state.day,text:msg},...history(entry)].slice(0,MAX_HISTORY);
    entry.note=msg;entry.updatedDay=eng.state.day;eng.saveGame();return result(true,msg,extra);
  }
  function pairReason(eng,a,b){
    if(!a||!b)return '请选两位当前在婚的成年人。';
    if(a.person.id===b.person.id||a.marriage.id===b.marriage.id)return '请选择来自不同家庭的两位已婚人士。';
    if(window.FamilyLife.related(eng,a.person.id,b.person.id))return '这两位有直接亲缘关系，不能开启此剧情。';
    return '';
  }
  function affinityPair(eng,a,b){
    return rows(eng).findLast(r=>usableEntry(r)&&r.participantIds.includes(a)&&r.participantIds.includes(b));
  }
  function interact(eng,actorId,targetId,kind='chat'){
    if(!enabled(eng))return result(false,'请先开启成年关系剧情。');
    if(!Object.hasOwn(tones,kind))return result(false,'请选择一种友邻交流。');
    const index=eligible(eng), a=index.get(actorId),b=index.get(targetId),restriction=pairReason(eng,a,b);
    if(restriction)return result(false,restriction);
    const option=tones[kind];
    let entry=affinityPair(eng,actorId,targetId);
    if(entry?.status==='neighbor'&&(!originalMarriage(eng,entry,0)||!originalMarriage(eng,entry,1)))entry=null;
    if(entry&&entry.status!=='neighbor')return result(false,'这段关系已进入婚外剧情，请到对应关系卡处理。');
    if(entry?.affection>=100)return result(false,'好感已达到上限，不需要再付费。');
    if(!entry&&rows(eng).filter(usableEntry).length>=MAX_THREADS)return result(false,'友邻台账已满，暂不能增加新联络。');
    if(eng.state.money<option.cost)return result(false,`现金不足：需 ¥${option.cost}，当前 ¥${eng.state.money}。`);
    if(!entry){
      const original=x=>({id:x.person.id,name:x.person.name,gender:x.person.gender,age:x.person.age,
        marriageId:x.marriage.id,spouseId:x.spouse.id,spouseName:x.spouse.name});
      entry={id:'neighbor_'+(eng.uid++),participantIds:[a.person.id,b.person.id],originals:[original(a),original(b)],
        status:'neighbor',affection:30,createdDay:eng.state.day,note:''};
      eng.state.neighborAffairs=[...rows(eng),entry];
    }
    if(option.cost){eng.state.money-=option.cost;eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+option.cost;}
    const gain=Math.min(100-(entry.affection||30),option.gain);
    entry.affection=(entry.affection||30)+gain;
    return saveNote(eng,entry,`${option.label}：${a.person.name}与${b.person.name}的好感 +${gain}（${entry.affection}/100）。`,{id:entry.id});
  }
  function willingness(person,key,base,rng){
    if(typeof person?.[key]==='boolean')return person[key];
    return rng()<Math.min(.96,Math.max(.08,base+((person?.willingness??60)-60)*.006));
  }
  function startReason(eng,entry,index=eligible(eng)){
    if(!usableEntry(entry)||entry.status!=='neighbor')return '请选择仍处于友邻阶段的关系。';
    const [a,b]=entry.participantIds.map(id=>index.get(id));
    const why=pairReason(eng,a,b);
    if(why)return why;
    if(!originalMarriage(eng,entry,0)||!originalMarriage(eng,entry,1))return '其中一人的原婚姻已有变化，请从当前家庭重新选择。';
    if(entry.affection<threshold)return `好感 ${entry.affection||30}/100，还需达到 ${threshold} 才能发展婚外关系。`;
    const refused=[a.person,b.person].filter(p=>p.neighborAffairPreference===false).map(p=>p.name);
    return refused.length?`${refused.join('、')}明确不愿发展婚外关系。`:'';
  }
  function start(eng,id,rng=Math.random){
    if(!enabled(eng))return result(false,'请先开启成年关系剧情。');
    const entry=find(eng,id),index=eligible(eng),why=startReason(eng,entry,index);
    if(why)return result(false,why);
    const people=livePeople(eng,entry,index);
    const refused=people.filter(({person})=>!willingness(person,'neighborAffairPreference',.72+(entry.affection-threshold)*.006,rng)).map(({person})=>person.name);
    if(refused.length)return result(false,`${refused.join('、')}目前不愿发展婚外关系。关系未变。`);
    entry.status='secret';
    entry.keepSecret=false;
    entry.nextReviewDay=eng.state.day+4;
    return saveNote(eng,entry,'两位已建立一段未公开的婚外关系。可选择继续保密，或向任一位提出离婚。');
  }
  function keepSecret(eng,id){
    const entry=find(eng,id);
    if(!enabled(eng)||entry?.status!=='secret')return result(false,'只有仍未曝光的关系可以选择保持秘密。');
    if(entry.keepSecret)return result(false,'已选择保密，不能借重复操作推迟被发现的机会。');
    entry.keepSecret=true;
    return saveNote(eng,entry,'已选择保持秘密。原配仍不知情，但以后可能发现。');
  }
  function mark(eng,entry,people){
    for(const [i,subject] of people.entries()){
      const {person}=subject,other=people[1-i].person;
      const history=Array.isArray(person.relationshipHistory)?person.relationshipHistory:[];
      if(!history.some(x=>x?.id===entry.id&&x.kind==='unfaithful')){
        person.relationshipHistory=[...history,{id:entry.id,kind:'unfaithful',source:'neighbor',label:'背叛者',
          otherId:other.id,otherName:other.name,day:eng.state.day,date:eng.getDateString(),coerced:false}];
      }
      const current=eng.findCharacterTarget(person.id)?.char;
      if(current?.id===person.id&&current!==person)current.relationshipHistory=person.relationshipHistory;
    }
  }
  function expose(eng,entry,{divorce=true}={}){
    if(!usableEntry(entry)||entry.status!=='secret')return result(false,'这段友邻关系已无待曝光事项。');
    const people=livePeople(eng,entry);
    const before=entry.participantIds.map((_,i)=>originalMarriage(eng,entry,i)?.id).filter(Boolean);
    entry.status='exposed';
    entry.exposedDay=eng.state.day;
    mark(eng,entry,people);
    const ended=[];
    if(divorce)for(const mid of new Set(before)){
      const r=eng.adviseDivorce(mid);
      if(r.ok)ended.push(mid);
    }
    entry.divorcedIds=[...new Set([...(entry.divorcedIds||[]),...ended])];
    // Set the public child record only after original spouses have separated.
    window.SecretFamily?.exposeNeighbor?.(eng,entry);
    const msg=divorce?`友邻婚外关系已曝光，${ended.length} 户原家庭离婚，两位当事人都记入「背叛者」经历。`:
      '两位已与原配分开，友邻关系转为公开记录；两位都记入「背叛者」经历。';
    eng.addEventLog?.('友邻关系曝光',msg,'affair');
    return saveNote(eng,entry,msg,{ended});
  }
  function divorceReason(eng,entry,personId,index=eligible(eng)){
    if(!usableEntry(entry)||!['secret','exposed'].includes(entry.status))return '先建立婚外关系，才能提出离婚。';
    const i=entry.participantIds.indexOf(personId);
    if(i<0)return '请选择当事人。';
    const m=originalMarriage(eng,entry,i);
    if(!m)return '这位当事人的原婚姻已结束，不会影响后来组成的家庭。';
    const person=index.get(personId)?.person;
    return person?.neighborDivorcePreference===false?`${person.name}目前明确拒绝离婚。`:'';
  }
  function askDivorce(eng,id,personId,rng=Math.random){
    if(!enabled(eng))return result(false,'请先开启成年关系剧情。');
    const entry=find(eng,id),index=eligible(eng),why=divorceReason(eng,entry,personId,index);
    if(why)return result(false,why);
    const i=entry.participantIds.indexOf(personId),m=originalMarriage(eng,entry,i),person=index.get(personId)?.person;
    if(!willingness(person,'neighborDivorcePreference',.52+(entry.affection-threshold)*.006,rng))
      return result(false,`${person.name}目前不愿离婚，原家庭不变。`);
    const action=eng.adviseDivorce(m.id);
    if(!action.ok)return action;
    entry.divorcedIds=[...new Set([...(entry.divorcedIds||[]),m.id])];
    if(entry.status==='secret'&&!entry.participantIds.some((_,j)=>originalMarriage(eng,entry,j)))return expose(eng,entry,{divorce:false});
    return saveNote(eng,entry,`${person.name}已同意结束原婚姻；${entry.status==='secret'?'另一户原家庭和秘密状态暂不变。':'公开记录保留。'}`);
  }
  function weekly(eng,rng=Math.random){
    if(!enabled(eng))return 0;
    let exposed=0,checked=false;
    for(const entry of rows(eng)){
      if(!usableEntry(entry)||entry.status!=='secret'||eng.state.day<(entry.nextReviewDay||0))continue;
      if(!entry.participantIds.some((_,i)=>originalMarriage(eng,entry,i)))continue;
      checked=true;entry.nextReviewDay=eng.state.day+7;
      if(rng()<(entry.keepSecret ? .32 : .24)&&expose(eng,entry).ok)exposed++;
    }
    if(checked)eng.saveGame();
    return exposed;
  }
  function sandboxReveal(eng,id){
    if(!enabled(eng)||!eng.canUseSandboxTools())return result(false,'仅可在开启成年剧情的沙盒中触发测试曝光。');
    return expose(eng,find(eng,id));
  }
  function birthOptions(eng,id){
    const entry=find(eng,id);
    if(!enabled(eng)||!usableEntry(entry)||!['secret','exposed'].includes(entry.status))return null;
    return window.SecretFamily.neighborBirthOptions(eng,entry,livePeople(eng,entry));
  }
  function planBirth(eng,id,personId,opts={}){
    const entry=find(eng,id);
    if(!enabled(eng)||!usableEntry(entry)||!['secret','exposed'].includes(entry.status))
      return result(false,'请先在友邻台账建立有效的成年关系。');
    return window.SecretFamily.beginNeighbor(eng,entry,livePeople(eng,entry),personId,opts);
  }
  function snapshot(eng){
    if(!enabled(eng))return {enabled:false,threshold,people:[],threads:[]};
    const index=eligible(eng);
    return {enabled:true,threshold,people:[...index.values()].map(x=>publicPerson(x.person,x.marriage,x.spouse)),
      threads:rows(eng).filter(usableEntry).map(entry=>({
        id:entry.id,status:entry.status,affection:entry.affection,note:entry.note,history:history(entry).map(row=>({...row})),kept:entry.keepSecret===true,
        nextReviewDay:entry.nextReviewDay||null,
        startReason:entry.status==='neighbor'?startReason(eng,entry,index):'',
        people:livePeople(eng,entry,index).map((x,i)=>({
          ...publicPerson(x.person,x.marriage,x.spouse),originalMarried:Boolean(originalMarriage(eng,entry,i)),
          divorceReason:entry.status==='neighbor'?'':divorceReason(eng,entry,x.person.id,index)
        }))
      }))};
  }
  const count=eng=>enabled(eng)?rows(eng).filter(usableEntry).length:null;
  window.NeighborAffairs={count,snapshot,interact,start,keepSecret,askDivorce,birthOptions,planBirth,weekly,sandboxReveal};
})();
