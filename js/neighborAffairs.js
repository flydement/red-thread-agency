'use strict';

(function(){
  const threshold=70, MAX_THREADS=80, MAX_HISTORY=18, endCost=500, pregnancyChance=.35, selfReliefCost=10000;
  const tones=Object.freeze({
    chat:Object.freeze({label:'邻里闲聊',gain:8,cost:0}),
    help:Object.freeze({label:'街坊互助',gain:12,cost:0}),
    tea:Object.freeze({label:'茶馆深聊',gain:18,cost:80})
  });
  const adult=p=>Boolean(p?.id&&(window.PrivateHistory?.grown?window.PrivateHistory.grown(p):Number.isFinite(p.age)&&p.age>=18));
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
  function recommend(eng,actorId,candidateIds){
    if(!enabled(eng))return null;
    const index=eligible(eng),actor=index.get(actorId);
    if(actorId&&!actor)return null;
    const pool=[...index.values()];
    const allowed=new Set(candidateIds);
    const activeRows=rows(eng).filter(usableEntry);
    const hasRoom=activeRows.length<MAX_THREADS;
    for(const first of actor?[actor]:pool){
      let best=null,high=-Infinity;
      if(first.person.neighborAffairPreference===false)continue;
      for(const second of pool){
        const {person}=second;
        if(!allowed.has(person.id)||person.neighborAffairPreference===false||pairReason(eng,first,second))continue;
        const existing=affinityPair(eng,first.person.id,person.id);
        if(existing&&(existing.status!=='neighbor'||existing.affection>=100||
          !originalMarriage(eng,existing,0)||!originalMarriage(eng,existing,1)))continue;
        if(!existing&&!hasRoom)continue;
        const rank=(existing?0:200)+(existing?.affection||0)+
          (eng.crossMarriageAffinity?.(first.person,person)||eng.crossMarriageAffinity?.(person,first.person)?10:0);
        if(rank>high){high=rank;best={actor:first.person.id,target:person.id};}
      }
      if(best)return best;
    }
    return null;
  }
  function interact(eng,actorId,targetId,kind='chat'){
    if(!enabled(eng))return result(false,'请先开启成年关系剧情。');
    const option=Object.hasOwn(tones,kind)?tones[kind]:window.NeighborActivityCards?.option(eng,actorId,targetId,kind);
    if(!option)return result(false,'请选择一种友邻交流。');
    if(option.reason)return result(false,option.reason);
    const index=eligible(eng), a=index.get(actorId),b=index.get(targetId),restriction=pairReason(eng,a,b);
    if(restriction)return result(false,restriction);
    let entry=affinityPair(eng,actorId,targetId);
    if(entry?.status==='neighbor'&&(!originalMarriage(eng,entry,0)||!originalMarriage(eng,entry,1)))entry=null;
    if(entry?.status==='ended')return result(false,'这段关系已结案，不能继续安排往来。');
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
    const cross=[a.person,b.person].some((p,i)=>p.neighborAffairPreference!==false&&eng.crossMarriageAffinity?.(p,[b.person,a.person][i]));
    const gain=Math.min(100-(entry.affection||30),option.gain+(cross?3:0)+(window.RelationshipBackground?.pair(a.person,b.person)||0));
    entry.affection=(entry.affection||30)+gain;
    if((window.A5AdultDesk?.ageOk(a.person)||window.A5AdultDesk?.ageOk(b.person))&&entry.affection<70)window.A5AdultDesk?.noteNeighborSocial?.();
    option.commit?.(entry);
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
    if(window.RelationshipOrientation?.hasConflict(a.person,b.person))return '双方的个人取向未匹配，仍可普通交流。';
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
    const refused=people.filter(({person},i)=>!willingness(person,'neighborAffairPreference',.72+(entry.affection-threshold)*.006+
      (eng.crossMarriageAffinity?.(person,people[1-i].person) ? .15 : 0)+(window.RelationshipBackground?.chance(person,people[1-i].person)||0),rng)).map(({person})=>person.name);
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
  function expose(eng,entry,{divorce=true,selfExposedBy=null,rng=Math.random,spouseReaction=null,exposeFamily=true}={}){
    if(!usableEntry(entry)||entry.status!=='secret')return result(false,'这段友邻关系已无待曝光事项。');
    const people=livePeople(eng,entry);
    const before=entry.participantIds.flatMap((actorId,i)=>{
      const pair=originalMarriage(eng,entry,i);
      return pair?[{pair,actorId,partner:[pair.male,pair.female].find(p=>p.id!==actorId)}]:[];
    });
    entry.status='exposed';
    entry.exposedDay=eng.state.day;
    if(selfExposedBy)entry.selfExposedBy=selfExposedBy;
    mark(eng,entry,people);
    const ended=[],waiting=[];
    if(divorce)for(const {pair,actorId,partner} of before){
      const policy=window.RelationshipDisclosure;
      if(policy?.seen(eng,'neighbor',entry.id,pair.id,actorId))continue;
      if(spouseReaction){
        if(spouseReaction(pair,actorId,partner))ended.push(pair.id);
        continue;
      }
      const custom=policy?.react(eng,pair,true,partner,{kind:'neighbor',impact:16,rng});
      if(custom){if(custom.separated)ended.push(pair.id);if(custom.pending)waiting.push(pair.id);continue;}
      if(window.MarriageReconciliation?.request(eng,pair,partner,{kind:'neighbor'})){waiting.push(pair.id);continue;}
      if(eng.adviseDivorce(pair.id).ok)ended.push(pair.id);
    }
    entry.divorcedIds=[...new Set([...(entry.divorcedIds||[]),...ended])];
    // Set the public child record only after original spouses have separated.
    if(exposeFamily)window.SecretFamily?.exposeNeighbor?.(eng,entry);
    const msg=divorce?`${selfExposedBy?'当事人已自主公开友邻关系':'友邻婚外关系已曝光'}，${ended.length} 户原家庭离婚${waiting.length?`，${waiting.length} 户请到县城来信处理`:''}；两位当事人都记入「背叛者」经历。`:
      '两位已与原配分开，友邻关系转为公开记录；两位都记入「背叛者」经历。';
    eng.addEventLog?.('友邻关系曝光',msg,'affair');
    return saveNote(eng,entry,msg,{ended});
  }
  function radioCases(eng){
    if(!enabled(eng))return [];
    const index=eligible(eng);
    return rows(eng).filter(r=>usableEntry(r)&&r.status==='secret').map(r=>{
      const people=livePeople(eng,r,index).map(x=>x.person);
      return {id:r.id,people};
    });
  }
  function radioExpose(eng,id,spouseReaction){
    return enabled(eng)?expose(eng,find(eng,id),{spouseReaction,exposeFamily:false}):
      result(false,'请先开启成年关系剧情。');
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
  // Household-specific evidence is deliberately separate from the lifetime
  // Deep statistic. Old saves lack dates/partner attribution; never infer it.
  function recordDeepEvidence(eng,entry){
    const previous=Array.isArray(entry.deepDiscoveryEvidence)?entry.deepDiscoveryEvidence:[];
    entry.deepDiscoveryEvidence=entry.participantIds.flatMap((id,i)=>{
      const match=originalMarriage(eng,entry,i), original=entry.originals?.[i];
      if(!match||!original?.spouseId)return [];
      const prior=previous.find(row=>row?.personId===id&&row?.marriageId===match.id&&row?.spouseId===original.spouseId);
      const count=Number.isSafeInteger(prior?.count)&&prior.count>=0?prior.count:0;
      return [{personId:id,marriageId:match.id,spouseId:original.spouseId,count:Math.min(5,count+1)}];
    });
  }
  function discoveryRisk(eng,entry){
    const evidence=Array.isArray(entry.deepDiscoveryEvidence)?entry.deepDiscoveryEvidence:[];
    let maxCount=0;
    for(const [i,id] of entry.participantIds.entries()){
      const marriage=originalMarriage(eng,entry,i), original=entry.originals?.[i];
      if(!marriage||!original?.spouseId)continue;
      const row=evidence.find(row=>row?.personId===id&&row?.marriageId===marriage.id&&row?.spouseId===original.spouseId);
      if(Number.isSafeInteger(row?.count))maxCount=Math.max(maxCount,Math.min(5,row.count));
    }
    // Use the highest single-household count, not the sum of duplicate
    // evidence. No relationship stat is deducted here; expose owns outcomes.
    return ((entry.keepSecret?32:24)+Math.max(0,maxCount-1)*4)/100;
  }
  function weekly(eng,rng=Math.random){
    if(!enabled(eng))return 0;
    let exposed=0,checked=false;
    for(const entry of rows(eng)){
      if(!usableEntry(entry)||entry.status!=='secret'||eng.state.day<(entry.nextReviewDay||0))continue;
      if(!entry.participantIds.some((_,i)=>originalMarriage(eng,entry,i)))continue;
      checked=true;entry.nextReviewDay=eng.state.day+7;
      if(rng()<discoveryRisk(eng,entry)&&expose(eng,entry,{rng}).ok)exposed++;
    }
    if(checked)eng.saveGame();
    return exposed;
  }
  function sandboxReveal(eng,id){
    if(!enabled(eng)||!eng.canUseSandboxTools())return result(false,'仅可在开启成年剧情的沙盒中触发测试曝光。');
    return expose(eng,find(eng,id));
  }
  function currentParticipants(eng,entry){
    const index=eligible(eng);
    return entry.participantIds.map(id=>{
      const current=index.get(id);
      if(current)return current;
      const target=eng.findCharacterTarget(id),person=target?.char;
      return target?.isMarried&&eng.isMarriageArchived(target.marriage)?{person:null,marriage:null}:
        {person:person?.id===id?person:null,marriage:null};
    });
  }
  function voluntaryExposureOptions(eng,id){
    const entry=find(eng,id);
    if(!enabled(eng)||!usableEntry(entry)||entry.status!=='secret')return null;
    const people=currentParticipants(eng,entry).flatMap(({person})=>
      adult(person)&&!person.dead&&!person.deceased&&!['dead','deceased','archived','ordained'].includes(person.status)&&
      !window.MonasticLife?.isUnavailable(eng,person.id)?[{id:person.id,name:person.name}]:[]);
    return {people,originalMarriages:new Set(entry.participantIds.map((_,i)=>originalMarriage(eng,entry,i)?.id).filter(Boolean)).size};
  }
  function voluntaryExpose(eng,id,personId,{confirmed=false}={}){
    const opts=voluntaryExposureOptions(eng,id);
    if(!opts||!opts.people.some(p=>p.id===personId))return result(false,'只有仍未公开关系中的可操作当事人可以自主曝光。');
    if(confirmed!==true)return result(false,'请确认要公开本人参与的友邻关系。');
    return expose(eng,find(eng,id),{selfExposedBy:personId});
  }
  function deepContext(eng,entry){
    if(!usableEntry(entry)||!['secret','exposed'].includes(entry.status))return null;
    const live=currentParticipants(eng,entry),people=live.map(x=>x.person);
    const unavailable=p=>!adult(p)||p.dead||p.deceased||p.arrested||
      ['dead','deceased','arrested','archived','ordained'].includes(p.status)||
      window.MonasticLife?.isUnavailable(eng,p.id);
    let reason='';
    if(!enabled(eng))reason='请先开启成年关系剧情。';
    else if(people.some(unavailable))reason='两位当事人必须是当前可参与的成年人。';
    else if(window.FamilyLife.related(eng,...entry.participantIds))reason='这两位有亲缘限制，不能进行本次交流。';
    else if(window.RelationshipOrientation?.hasConflict(...people))reason='双方的个人取向未匹配，仍可普通交流。';
    else if(live.some(x=>x.marriage?.forced))
      reason='一方仍处于强扭婚姻，不能用减压替代实际关系中的自愿。';
    else if(people.some(p=>p.neighborDeepPreference===false||p.privateCompanionIntimacyPreference===false||
      p.neighborAffairPreference===false))reason='有当事人明确不愿继续，不能进行本次交流。';
    const pressureIds=reason?[]:people.filter(p=>window.TodayPressure?.blocked(eng,p)??p.countyHouseholdPressure).map(p=>p.id);
    return {live,people,hardReason:reason,pressureIds,
      reason:reason||(pressureIds.length?'有当事人受到外部压力。可点本人头像，自主选择仅本次减压。':''),
      pregnancyReason:reason||window.SecretFamily.neighborBirthOptions(eng,entry,live).voluntaryReason};
  }
  function deepOptions(eng,id){
    const ctx=deepContext(eng,find(eng,id));
    return ctx&&{reason:ctx.reason,hardReason:ctx.hardReason,pressureIds:ctx.pressureIds,selfReliefCost,pregnancyReason:ctx.pregnancyReason,
      people:ctx.live.map(x=>x.person&&publicPerson(x.person,x.marriage,x.spouse)).filter(Boolean),
      fee:endCost,pregnancyChance};
  }
  function exactPair(ids,entry){
    return Array.isArray(ids)&&ids.length===2&&new Set(ids).size===2&&entry.participantIds.every(id=>ids.includes(id));
  }
  const activeExchange=(eng,entry)=>enabled(eng)&&usableEntry(entry)&&['neighbor','secret','exposed'].includes(entry.status);
  const exchangeCount=(entry,key)=>Number.isSafeInteger(entry[key])&&entry[key]>=0?entry[key]:0;
  function countExchange(eng,entry,key,label){
    entry[key]=Math.min(Number.MAX_SAFE_INTEGER,exchangeCount(entry,key)+1);
    eng.saveGame();
    return result(true,`${label}完成，仅登记次数（累计 ${entry[key]} 次）。`,{[key]:entry[key]});
  }
  function safeOptions(eng,id){
    const entry=find(eng,id);
    if(!activeExchange(eng,entry))return null;
    const affection=Number(entry.affection)||0;
    return {minAffection:threshold,reason:affection<threshold?`好感达到 ${threshold} 后可交流（当前 ${affection}）。`:''};
  }
  function safeInteract(eng,id){
    const entry=find(eng,id),gate=safeOptions(eng,id);
    if(!gate||gate.reason)return result(false,gate?.reason||'这段友邻往来已不可用。');
    return countExchange(eng,entry,'safeCount','安全交流');
  }
  function ordinaryInteract(eng,id){
    const entry=find(eng,id);
    if(!activeExchange(eng,entry))return result(false,'这段友邻往来已不可用。');
    return countExchange(eng,entry,'ordinaryCount','普通交流');
  }
  function deepInteract(eng,id,{consentIds,pregnancyConsentIds,selfReliefIds=[],rng=Math.random}={}){
    const entry=find(eng,id),ctx=deepContext(eng,entry);
    if(!ctx||ctx.hardReason)return result(false,ctx?.hardReason||'只有未曝光的有效友邻关系可以进行深入交流。');
    if(!exactPair(consentIds,entry))return result(false,'请由两位当事人分别确认本次交流；任何一位都可取消。');
    if(!Array.isArray(selfReliefIds)||selfReliefIds.length!==ctx.pressureIds.length||
      new Set(selfReliefIds).size!==selfReliefIds.length||!selfReliefIds.every(pid=>ctx.pressureIds.includes(pid)))
      return result(false,ctx.reason||'自主减压仅适用于本次有外部压力的当事人。');
    const reliefCost=selfReliefCost*selfReliefIds.length;
    if(reliefCost&&!(eng.state.money>=reliefCost))return result(false,`自主减压需 ¥${reliefCost.toLocaleString('zh-CN')} 游戏币，未扣费。`);
    const requested=pregnancyConsentIds!==undefined;
    if(requested&&!exactPair(pregnancyConsentIds,entry))return result(false,'如要尝试怀孕，须由两位当事人另外分别同意。');
    if(requested&&ctx.pregnancyReason)return result(false,ctx.pregnancyReason);
    const blocked=window.M386ExperienceDetails?.healthBlock?.(eng,ctx.people,{force:requested,confirmLow:true});
    if(blocked)return result(false,blocked);
    const selected=window.M386ExperienceDetails?.sceneTypes(eng,ctx.people)||[];
    const energy=selected.length?window.PrivateHistory.energyQuote(ctx.people):null;
    if(energy?.reason)return result(false,energy.reason);
    const roll=requested?Number(rng()):1;
    let dueDay;
    if(requested&&Number.isFinite(roll)&&roll>=0&&roll<pregnancyChance){
      const birth=window.SecretFamily.beginConsensualNeighbor(eng,entry,ctx.live,pregnancyConsentIds);
      if(!birth.ok)return birth;
      dueDay=birth.plan.dueDay;
    }
    // The scene fades out. Only the two participants' own private history and
    // this ledger change; no spouse votes or blame flags are inferred.
    window.PrivateHistory?.record(eng,{male:ctx.people[0],female:ctx.people[1]},{activity:'neighbor'});
    window.PrivateHistory?.chargeEnergy(energy);
    if(reliefCost){
      eng.state.money-=reliefCost;
      eng.state.stats ||= {};
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+reliefCost;
    }
    entry.deepCount=(Number(entry.deepCount)||0)+1;
    if(entry.status==='secret')recordDeepEvidence(eng,entry);
    const msg='双方分别确认，深入交流以淡出方式结束。'+(dueDay?
      '独立确认的怀孕意愿已生效，预产期为 270 天后。':requested?'本次未触发怀孕。':'本次未尝试怀孕。');
    return saveNote(eng,entry,msg+(reliefCost?` 已扣除本次减压费用 ¥${reliefCost.toLocaleString('zh-CN')}。`:''),
      {pregnancyPlanned:Boolean(dueDay),reliefCost,...(dueDay?{dueDay}:{})});
  }
  function end(eng,id,personId,{paid=false}={}){
    const entry=find(eng,id);
    if(!usableEntry(entry)||!['secret','exposed'].includes(entry.status)||!entry.participantIds.includes(personId))
      return result(false,'只有这段关系的当事人可以结束当前关系。');
    const cost=paid===true?endCost:0;
    const available=Number(eng.state.money)||0;
    if(cost&&available<cost)return result(false,`调解结案需要 ¥${cost}，当前 ¥${available}，仍可免费结束关系。`);
    if(cost){
      eng.state.money-=cost;
      eng.state.stats ||= {};
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+cost;
    }
    entry.wasExposed=entry.status==='exposed';
    entry.status='ended';
    entry.endedBy=personId;
    entry.endedDay=eng.state.day;
    const msg=cost?`已支付 ¥${cost} 办理调解结案，关系结束。`:'当事人已免费结束关系。';
    return saveNote(eng,entry,msg+'旧记录和已登记的怀孕计划保留，不会改变现有婚姻。',{cost});
  }
  function birthOptions(eng,id){
    const entry=find(eng,id);
    if(!enabled(eng)||!usableEntry(entry)||!['secret','exposed','ended'].includes(entry.status))return null;
    if(entry.status==='ended'){
      const closed={...entry,status:entry.wasExposed?'exposed':'secret'};
      const opts=window.SecretFamily.neighborBirthOptions(eng,closed,livePeople(eng,entry));
      return {...opts,voluntaryReason:'关系已结束，不能发起新计划。',paidReason:'关系已结束，不能发起新计划。'};
    }
    return window.SecretFamily.neighborBirthOptions(eng,entry,livePeople(eng,entry));
  }
  function planBirth(eng,id,personId,opts={}){
    const entry=find(eng,id);
    if(!enabled(eng)||!usableEntry(entry)||!['secret','exposed'].includes(entry.status))
      return result(false,'请先在友邻台账建立有效的成年关系。');
    return window.SecretFamily.beginNeighbor(eng,entry,livePeople(eng,entry),personId,opts);
  }
  // The personal ledger follows the selected role, not the pair picked in the form.
  const ledgerActorId=eng=>eng.state.n2?.actorId||'';
  const canViewThread=(eng,entry)=>usableEntry(entry)&&(!ledgerActorId(eng)||entry.participantIds.includes(ledgerActorId(eng)));
  const canViewLedgerThread=(eng,id)=>enabled(eng)&&canViewThread(eng,find(eng,id));
  function snapshot(eng){
    if(!enabled(eng))return {enabled:false,threshold,people:[],threads:[]};
    const index=eligible(eng);
    return {enabled:true,threshold,ledgerActorId:ledgerActorId(eng),people:[...index.values()].map(x=>publicPerson(x.person,x.marriage,x.spouse)),
      threads:rows(eng).filter(entry=>canViewThread(eng,entry)).map(entry=>({
        id:entry.id,status:entry.status,affection:entry.affection,note:entry.note,history:history(entry).map(row=>({...row})),kept:entry.keepSecret===true,
        nextReviewDay:entry.status==='ended'?null:entry.nextReviewDay||null,
        endedBy:entry.endedBy||null,endedDay:entry.endedDay||null,wasExposed:entry.wasExposed===true,
        selfExposedBy:entry.selfExposedBy||null,
        deepCount:Number(entry.deepCount)||0,
        safeCount:exchangeCount(entry,'safeCount'),ordinaryCount:exchangeCount(entry,'ordinaryCount'),
        startReason:entry.status==='neighbor'?startReason(eng,entry,index):'',
        people:livePeople(eng,entry,index).map((x,i)=>({
          ...publicPerson(x.person,x.marriage,x.spouse),originalMarried:Boolean(originalMarriage(eng,entry,i)),
          divorceReason:entry.status==='neighbor'?'':divorceReason(eng,entry,x.person.id,index)
        }))
      }))};
  }
  const count=eng=>enabled(eng)?rows(eng).filter(entry=>entry.status!=='ended'&&canViewThread(eng,entry)).length:null;
  window.NeighborAffairs={count,snapshot,canViewLedgerThread,recommend,radioCases,radioExpose,interact,start,keepSecret,askDivorce,birthOptions,planBirth,deepOptions,deepInteract,voluntaryExposureOptions,voluntaryExpose,safeOptions,safeInteract,ordinaryInteract,end,endCost,pregnancyChance,weekly,sandboxReveal};
})();
