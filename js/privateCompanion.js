'use strict';

(function(){
  const LIMIT=80,SOCIAL_LIMIT=180,SOCIAL_GATE=60,WEEK=7,RISK_CHANCE=.25;
  const pregnancyRisk=people=>window.N2?.ordinaryPregnancyRisk?.(people.find(p=>p?.gender==='F'),RISK_CHANCE)??RISK_CHANCE;
  const topics=Object.freeze({
    everyday:Object.freeze({label:'聊聊近况',cost:0,gain:4,line:'挑一件最近发生的小事，轮流说说它为什么值得记住。'}),
    listen:Object.freeze({label:'认真听彼此说',cost:0,gain:7,line:'先听对方完整说完，再复述自己听懂的部分，不急着给建议。'}),
    boundaries:Object.freeze({label:'商量联络边界',cost:0,gain:8,line:'约定哪些时间适合联系，哪类话题可以先不谈，保留各自的空间。'}),
    reconcile:Object.freeze({label:'一起想个改进办法',cost:0,gain:10,line:'把一件不舒服的小事说清，再各提一个下次可以做到的小改动。'})
  });
  const gifts=Object.freeze({
    tea:Object.freeze({label:'一小包新茶',cost:25,gain:7,line:'挑一款两人聊起过的茶，附纸条写着“不急着回我”。'}),
    bookmark:Object.freeze({label:'手作书签',cost:60,gain:11,line:'书签背面留了一句从前记下的话；收下的人想起了那次谈天。'}),
    postcards:Object.freeze({label:'一套县城风景卡',cost:110,gain:15,line:'选出最熟悉的一张街景，留白处写了共同路过的地方。'}),
    pottery:Object.freeze({label:'一只手作陶杯',cost:180,gain:20,line:'杯底留有一道浅纹，对方把它放在每天喝水的那张桌上。'})
  });
  const err=msg=>({ok:false,msg});
  const crossGain=(eng,a,b)=>[a,b].some((p,i)=>p.privateCompanionIntimacyPreference!==false&&
    eng.crossMarriageAffinity?.(p,[b,a][i]))?3:0;
  const today=eng=>Math.max(1,Math.trunc(Number(eng.state.day)||1));
  const numeric=(x,fallback=0)=>Number.isFinite(x)?x:fallback;
  const clamp=(x,lo=0,hi=100)=>Math.max(lo,Math.min(hi,x));
  const grown=p=>window.PrivateHistory?.grown?window.PrivateHistory.grown(p):Boolean(Number.isFinite(p?.age)&&p.age>=18);
  const adult=p=>Boolean(typeof p?.id==='string'&&p.id&&grown(p)&&!p.dead&&!p.deceased&&!p.arrested&&
    !['dead','deceased','archived','arrested','ordained'].includes(p.status));
  const enabled=eng=>window.HouseholdRelations.adults(eng);
  const rows=eng=>Array.isArray(eng.state.privateCompanionThreads)?eng.state.privateCompanionThreads:[];
  const active=(eng,kind)=>Array.isArray(eng.state[kind])?eng.state[kind].filter(r=>r?.id&&r.male&&r.female&&
    (kind!=='marriages'||!eng.isMarriageArchived(r))):[];
  const relationText={marriages:'已婚',dating:'交往中',friends:'朋友',members:'在册',guests:'邂逅相识'};
  const actualPair=(row,a,b)=>Boolean(row&&((row.male.id===a&&row.female.id===b)||(row.male.id===b&&row.female.id===a)));
  const validRow=t=>Boolean(!t?.monasticClosed&&typeof t?.id==='string'&&Array.isArray(t.participantIds)&&t.participantIds.length===2&&
    t.participantIds.every(id=>typeof id==='string'&&id)&&t.participantIds[0]!==t.participantIds[1]);
  const ended=t=>Number.isSafeInteger(t?.endedDay)&&t.endedDay>0;
  const openThread=t=>validRow(t)&&!ended(t);
  const sameParticipants=(t,a,b)=>openThread(t)&&t.participantIds.includes(a)&&t.participantIds.includes(b);
  const find=(eng,id)=>rows(eng).find(t=>openThread(t)&&t.id===id);
  const confirmations=new WeakMap();
  const intimateCount=t=>Math.max(0,Math.floor(numeric(t?.intimateCount)));
  const originalLinks=t=>Array.isArray(t.originalLinks)?t.originalLinks:[];

  // Deliberately use just the ordinary player-known roster and active couples:
  // neither secret household members nor anonymous encounters become candidates here.
  function peopleIndex(eng){
    const out=new Map();
    const add=(p,kind,row=null,other=null)=>{
      if(adult(p)&&!window.MonasticLife?.isUnavailable(eng,p.id)&&!out.has(p.id))out.set(p.id,{person:p,kind,row,other});
    };
    for(const kind of ['marriages','dating','friends'])for(const row of active(eng,kind)){
      if(kind!=='friends'&&(![row.male,row.female].every(p=>adult(p)&&!window.MonasticLife?.isUnavailable?.(eng,p.id))||
        row.archived||row.endedDay>0||row.male.id===row.female.id))continue;
      add(row.male,kind,row,row.female);
      add(row.female,kind,row,row.male);
    }
    for(const p of eng.state.members||[])if(p?.status==='single'&&!p.needsParentConfirm)add(p,'members');
    for(const t of rows(eng))if(t?.guest&&!t.monasticClosed)add(t.guest,'guests');
    return out;
  }
  const personData=({person,kind,other})=>({
    id:person.id,name:person.name||'未登记姓名',gender:person.gender,age:person.age,
    relation:kind,relationshipLabel:relationText[kind]||'未登记',
    spouseName:kind==='marriages'||kind==='dating'?other?.name||'':''
  });
  const established=(entry)=>entry?.row&&['marriages','dating'].includes(entry.kind);
  function isAncestor(eng,ancestor,descendant){
    const seen=new Set();
    const pending=[descendant];
    while(pending.length){
      const id=pending.pop();
      if(seen.has(id))continue;
      seen.add(id);
      for(const parent of window.FamilyLife.record?.(eng,id)?.parents||[]){
        if(!parent?.id)continue;
        if(parent.id===ancestor||window.MonasticKin?.sameLineage?.(eng,parent.id,ancestor))return true;
        pending.push(parent.id);
      }
    }
    return false;
  }
  function pairRestriction(eng,left,right){
    if(!left||!right||!adult(left.person)||!adult(right.person))return '请选择仍可联络的成年人物。';
    const a=left.person,b=right.person;
    if(a.id===b.id)return '请选择两位不同人物。';
    if(window.FamilyLife.related(eng,a.id,b.id)||isAncestor(eng,a.id,b.id)||isAncestor(eng,b.id,a.id))
      return '存在近亲或直系亲缘关系，不能进行私密伴侣沟通。';
    return '';
  }
  const socialRows=eng=>Array.isArray(eng.state.privateCompanionSocial)?eng.state.privateCompanionSocial:[];
  const socialPair=(eng,a,b)=>socialRows(eng).find(r=>Array.isArray(r?.ids)&&r.ids.length===2&&r.ids.includes(a)&&r.ids.includes(b));
  function ordinaryReason(eng,left,right){
    const blocked=pairRestriction(eng,left,right);
    if(blocked)return blocked;
    if(incumbent(left,right))return '自己的配偶或交往对象请到私密档案沟通，不使用社交台账。';
    return '';
  }
  function connectionReason(eng,left,right){
    const blocked=ordinaryReason(eng,left,right);
    if(blocked)return blocked;
    const value=clamp(numeric(socialPair(eng,left.person.id,right.person.id)?.affinity));
    return value>=SOCIAL_GATE?'':`本台账社交好感 ${value}/100；达到 ${SOCIAL_GATE} 后才可发起私密沟通。`;
  }
  function eligibility(eng,actorId,targetId){
    const index=peopleIndex(eng),reason=!enabled(eng)?'请先开启成年关系剧情。':
      connectionReason(eng,index.get(actorId),index.get(targetId));
    return {ok:!reason,reason,msg:reason};
  }
  function willingness(left,right){
    const no=[left.person,right.person].find(p=>p.privateCompanionPreference===false);
    return no?`${no.name||'一位当事人'}暂不愿继续这段私密沟通。`:'';
  }
  function incumbent(left,right){
    return established(left)&&left.kind===right.kind&&left.row===right.row?left:null;
  }
  function captureOriginals(left,right){
    const links=[];
    for(const [current,other] of [[left,right],[right,left]]){
      if(established(current)&&current.other?.id&&current.other.id!==other.person.id){
        links.push({kind:current.kind,id:current.row.id,who:current.person.id,partner:current.other.id});
      }
    }
    return links;
  }
  function stillAtRisk(eng,t){
    return originalLinks(t).flatMap(link=>{
      if(!link||!['dating','marriages'].includes(link.kind)||!t.participantIds.includes(link.who)||
        t.participantIds.includes(link.partner))return [];
      const original=active(eng,link.kind).find(r=>r.id===link.id&&actualPair(r,link.who,link.partner));
      return original?[{link,original}]:[];
    });
  }
  const orientationReason=(left,right)=>window.RelationshipOrientation?.hasConflict(left?.person,right?.person)?
    '双方的个人取向未匹配，仍可普通交流。':'';
  function intimacyReason(eng,left,right){
    const blocked=connectionReason(eng,left,right)||orientationReason(left,right);
    if(blocked)return blocked;
    const refusal=willingness(left,right);
    if(refusal)return refusal;
    // Other relationship flags do not stand in for either person's decision here.
    if([left,right].some(entry=>entry.person.privateCompanionIntimacyPreference===false))
      return '有当事人不愿进行亲密活动，本次不计次数。';
    return '';
  }
  function pendingFor(eng){
    if(!confirmations.has(eng.state))confirmations.set(eng.state,new Map());
    return confirmations.get(eng.state);
  }
  function intimate(eng,id,actorId,choice,{mode='safe'}={},rng=Math.random){
    if(!enabled(eng))return err('请先开启成年关系剧情。');
    const t=find(eng,id);
    if(!t||!t.participantIds.includes(actorId))return err('只能以本段沟通的成年当事人身份确认。');
    const pending=pendingFor(eng);
    if(choice==='decline'){
      pending.delete(id);
      return {ok:true,completed:false,msg:'已取消本次私密沟通，不记次数。'};
    }
    if(choice!=='confirm'||!['safe','risk','plan'].includes(mode))return err('请选择有效的沟通或生育选项。');
    const index=peopleIndex(eng),left=index.get(actorId),right=index.get(t.participantIds.find(p=>p!==actorId));
    const blocked=mode==='plan'?(connectionReason(eng,left,right)||orientationReason(left,right)||willingness(left,right)):intimacyReason(eng,left,right);
    if(blocked){pending.delete(id);return err(blocked);}
    if(mode!=='plan'&&window.N2?.canSpendEnergy){
      const ec=window.N2.canSpendEnergy(actorId,'私密伴侣互动');
      if(!ec.ok)return err(ec.msg);
    }
    const people=[left.person,right.person];
    if(mode!=='safe'){
      const reason=window.SecretFamily.companionBirthOptions(eng,id,people).reason;
      if(reason){pending.delete(id);return err(reason);}
    }
    let step=pending.get(id);
    if(step?.day!==today(eng)||step.mode!==mode){
      step={day:today(eng),mode,ids:new Set()};
      pending.set(id,step);
    }
    if(step.ids.has(actorId))return err('这一方已确认，仍需另一方独立确认。');
    step.ids.add(actorId);
    if(step.ids.size<2)return {ok:true,completed:false,msg:'已确认一方的意愿。另一方可自行确认或取消，本次尚未计数。'};
    const healthBlocked=window.M386ExperienceDetails?.healthBlock?.(eng,people,{force:mode==='risk'||mode==='plan',confirmLow:mode!=='plan'});
    if(healthBlocked){pending.delete(id);return err(healthBlocked);}
    pending.delete(id);
    if(mode==='plan'){
      const out=window.SecretFamily.beginCompanion(eng,id,people,[...step.ids]);
      if(!out.ok)return out;
      eng.saveGame();
      return {...out,completed:true};
    }
    const history=window.PrivateHistory;
    const initiator=people.find(p=>p.id===[...step.ids][0]);
    const energy=history.energyQuote(people,5,[initiator]);
    if(energy.reason)return err(energy.reason);
    if(!history.recordMany(eng,people,{unprotected:mode==='risk',activity:'companion'}))return err('当前不能登记，本次未扣除精力。');
    const birth=mode==='risk'&&(rng()<pregnancyRisk(people)?
      window.SecretFamily.beginCompanion(eng,id,people,[...step.ids]).msg:'本次未开始孕期。');
    t.intimateCount=Math.min(Number.MAX_SAFE_INTEGER,intimateCount(t)+1);
    t.intimateLastDay=today(eng);
    if(t.intimateCount===1)delete t.nextCheckDay;
    if(!t.discovered&&!t.nextCheckDay&&stillAtRisk(eng,t).length)t.nextCheckDay=today(eng)+WEEK;
    const energyNote=history.chargeEnergy(energy);
    const flirtReward=window.N2?.awardFlirtBonus?.(people,'私密伴侣')||{total:0,msg:''};
    eng.saveGame();
    const msg=`双方已分别同意，私密沟通记 1 次（累计 ${t.intimateCount} 次）。`;
    return {ok:true,completed:true,count:t.intimateCount,flirtBonus:flirtReward.total,msg:msg+(birth||'')+flirtReward.msg+energyNote};
  }
  function datingCheck(eng,actorId,peerId){
    const c=window.M3PartnerInvites?.view();
    if(!c||c.e!==eng||c.married||c.own.id!==actorId||c.other.id!==peerId)
      return {reason:'请选择本人的现任交往对象。'};
    const energy=window.PrivateHistory.energyQuote([c.own,c.other]);
    return {context:c,energy,reason:c.reasons.closeness||energy.reason||''};
  }
  const currentCompanionCheck=(eng,t,actorId)=>datingCheck(eng,actorId,t?.participantIds?.find(id=>id!==actorId));
  function completeCurrent(eng,id,actorId,consents,expected){
    const t=find(eng,id);
    if(!t||!t.participantIds.includes(actorId))return err('这段台账已结束，或不属于你。');
    return completeDating(eng,actorId,t.participantIds.find(id=>id!==actorId),consents,expected,t);
  }
  function completeDating(eng,actorId,peerId,consents,expected,t=null){
    const check=datingCheck(eng,actorId,peerId),c=check.context,history=window.PrivateHistory;
    if(check.reason)return err(check.reason);
    if(t&&(!openThread(t)||find(eng,t.id)!==t||!sameParticipants(t,actorId,peerId)))return err('台账记录已经变化。');
    if(!expected||expected.day!==c.day||expected.pairId!==c.pair.id||
       (t?expected.count!==intimateCount(t):expected.count!==history.datingCount(c.pair)))
      return err('这次确认已结算，或记录已变化。请重新确认。');
    const people=[c.own,c.other];
    if(!Array.isArray(consents)||consents.length!==2||!people.every(p=>consents.includes(p.id)))
      return err('须由双方分别确认，未扣精力、未记次。');
    const state=eng.state;
    const old=state.m36Experience&&{...state.m36Experience};
    const values=(obj,keys)=>keys.map(key=>[obj,key,Object.hasOwn(obj,key),obj[key]]);
    const roster=window.FamilyLife.roster(eng);
    const copies=new Set(people.flatMap(p=>[p,...(roster.get(p.id)||[])]));
    const previous=[...(t?values(t,['intimateCount','intimateLastDay']):[]),...values(c.pair,['m34LastIntimacyDay','m318SessionDays','datingIntimacy149']),
      ...[...copies].flatMap(p=>values(p,['intimacyStatus','intimacyConfirmed','sexualHistoryLocked'])),
      ...people.flatMap(p=>values(window.N2.profile(p.id),['energy','staminaReserve347']))];
    const request=window.N2.profile(actorId).neighborhoodRequest;
    if(request)previous.push(...values(request,['done']));
    if(!history.record(eng,c.pair,{activity:'dating'}))return err('当前不能登记，未扣精力、未记次。');
    const energyNote=history.chargeEnergy(check.energy);
    if(t){
      t.intimateCount=Math.min(Number.MAX_SAFE_INTEGER,intimateCount(t)+1);
      t.intimateLastDay=today(eng);
    }
    c.pair.m34LastIntimacyDay=c.day;
    c.pair.m318SessionDays=[c.day,...c.recentDays.filter(day=>day!==c.day)].slice(0,7);
    if(eng.saveGame()===false){
      if(old)state.m36Experience=old;else delete state.m36Experience;
      for(const [obj,key,had,value] of previous){if(had)obj[key]=value;else delete obj[key];}
      return err('存档未写入，精力与累计次数未变动。');
    }
    if(t)confirmations.get(state)?.delete(t.id);
    const count=t?t.intimateCount:history.datingCount(c.pair);
    return {ok:true,completed:true,count,msg:(t?'双方已确认，已记 1 次':'交往恩爱 +1')+'（累计 '+count+' 次）。'+energyNote};
  }
  function cancelIntimate(eng,id){pendingFor(eng).delete(id);}

  function end(eng,id,actorId,{confirmed=false}={}){
    const actor=window.N2?.actor?.();
    if(!enabled(eng)||confirmed!==true||!adult(actor)||actor.id!==actorId)
      return err('请以本段关系的成年当事人本人身份确认结束。');
    const t=find(eng,id);
    if(!t||!t.participantIds.includes(actorId))return err('这段关系已结束，或不属于你。');
    const before=[t.endedDay,t.endedBy];
    t.endedDay=today(eng);t.endedBy=actorId;
    if(eng.saveGame()===false){
      for(const [i,key] of ['endedDay','endedBy'].entries())if(before[i]===undefined)delete t[key];else t[key]=before[i];
      return err('存档未写入，关系未结束。');
    }
    confirmations.get(eng.state)?.delete(id);
    return {ok:true,ended:true,msg:'已结束这段私密伴侣往来，旧记录和已登记子女计划保留。'};
  }
  function closeOnMarriage(eng,marriage){
    if(!marriage?.id||eng.isMarriageArchived(marriage)||![marriage.male,marriage.female].every(adult))return 0;
    const a=marriage.male.id,b=marriage.female.id;
    if(a===b)return 0;
    let n=0;
    for(const t of rows(eng)){
      if(!sameParticipants(t,a,b))continue;
      t.endedDay=today(eng);
      t.endedReason='marriage';
      t.endedMarriageId=marriage.id;
      t.nextCheckDay=null;
      confirmations.get(eng.state)?.delete(t.id);
      n++;
    }
    return n;
  }
  function reconcileMarriages(eng){
    if(!rows(eng).some(openThread))return 0;
    return (eng.state.marriages||[]).reduce((n,m)=>n+closeOnMarriage(eng,m),0);
  }
  function snapshot(eng,personId,{includeRoster=false}={}){
    if(!enabled(eng))return {enabled:false,people:[],threads:[]};
    const index=peopleIndex(eng),actor=personId?index.get(personId):null;
    const people=[...index.values()].filter(p=>includeRoster||!personId||actor&&!ordinaryReason(eng,actor,p)).map(p=>{
      if(!actor||includeRoster)return personData(p);
      const reason=connectionReason(eng,actor,p);
      return {...personData(p),eligible:!reason,reason};
    });
    const threads=rows(eng).filter(validRow).filter(t=>!personId||t.participantIds.includes(personId)).map(t=>{
      const [a,b]=t.participantIds.map(id=>index.get(id));
      const people=t.participantIds.map((id,i)=>{
        const live=index.get(id);
        if(live)return {...personData(live),unavailable:false};
        const prior=Array.isArray(t.originalPeople)?t.originalPeople.find(p=>p?.id===id):null;
        return {...(prior||{name:'既往联络人',gender:'',age:null}),id,relationshipLabel:'当前不可联络',unavailable:true};
      });
      const closed=ended(t),birthReason=closed?'这段往来已经结束。':connectionReason(eng,a,b)||(a&&b?willingness(a,b):'当前不可联络');
      const birth=birthReason?{reason:birthReason,active:null}:window.SecretFamily?.companionBirthOptions(eng,t.id,[a.person,b.person]);
      return {id:t.id,birthReason:birth?.reason||'',birthRemaining:birth?.active?.remaining??null,participantIds:[...t.participantIds],
        ended:closed,endedDay:closed?t.endedDay:null,endedByMarriage:closed&&t.endedReason==='marriage',status:closed?'ended':t.discovered?'discovered':'private',
        people,riskPercent:Math.round(pregnancyRisk([a?.person,b?.person])*100),count:Math.max(0,Math.floor(numeric(t.count))),chatCount:Math.max(0,Math.floor(numeric(t.chatCount))),
        giftCount:Math.max(0,Math.floor(numeric(t.giftCount))),affinity:Math.max(clamp(numeric(t.affinity)),clamp(numeric(socialPair(eng,...t.participantIds)?.affinity))),
        intimateCount:intimateCount(t),intimateToday:t.intimateLastDay===today(eng),intimacyReason:closed?'这段往来已经结束。':a&&b&&incumbent(a,b)&&personId?currentCompanionCheck(eng,t,personId).reason:intimacyReason(eng,a,b),
        confirmations:confirmations.get(eng.state)?.get(t.id)?.day===today(eng)?[...confirmations.get(eng.state).get(t.id).ids]:[],
        discovered:!!t.discovered,incumbentRisk:!t.discovered&&stillAtRisk(eng,t).length>0,
        fractures:Array.isArray(t.fractures)?t.fractures.map(f=>({...f})):[],
        discoveryRisk:!t.discovered&&stillAtRisk(eng,t).length?Math.round(riskFromCount(intimateCount(t))*100):0,
        together:Boolean(a&&b&&incumbent(a,b)),reason:closed?'这段往来已经结束。':connectionReason(eng,a,b),source:t.source};
    });
    return {enabled:true,people,threads};
  }

  function start(eng,actorId,targetId,{confirmed=false,source='panel',letterId}={}){
    if(!enabled(eng))return err('请先开启成年关系剧情。');
    if(source==='panel'){
      if(confirmed!==true)return err('请先确认发起私密伴侣沟通。');
    }else if(source==='letter'){
      if(!window.PrivateCompanionLetters?.authorizes?.(eng,letterId,actorId,targetId))
        return err('必须由对方在来信中接受，才能开通此沟通。');
    }else return err('这项沟通只可在本台账发起，或接受对应来信。');
    const index=peopleIndex(eng),left=index.get(actorId),right=index.get(targetId);
    const blocked=connectionReason(eng,left,right);
    if(blocked)return err(blocked);
    const exists=rows(eng).find(t=>sameParticipants(t,actorId,targetId));
    if(exists)return {ok:false,msg:'两人已有私密沟通，请打开原记录继续。',id:exists.id};
    if(rows(eng).filter(openThread).length>=LIMIT)return err('私密沟通记录已达上限。');
    const refusal=willingness(left,right);
    if(refusal)return err(refusal+' 没有开启新记录。');
    const people=[personData(left),personData(right)],id='private_companion_'+eng.uid++;
    const t={id,participantIds:[actorId,targetId],originalPeople:people,originalLinks:captureOriginals(left,right),
      source,day:today(eng),count:0,chatCount:0,giftCount:0,affinity:clamp(numeric(socialPair(eng,actorId,targetId)?.affinity)),intimateCount:0,discovered:false};
    eng.state.privateCompanionThreads=[t,...rows(eng)];
    eng.saveGame();
    return {ok:true,id,msg:'私密沟通已开通，尚未计入沟通次数。'};
  }
  // 某人仍在往来的私密伴侣；好感取两本记录中较高的一个。
  function linked(eng,personId){
    if(!personId||!rows(eng).some(t=>openThread(t)&&t.participantIds.includes(personId)))return [];
    const index=peopleIndex(eng);
    return rows(eng).filter(t=>openThread(t)&&t.participantIds.includes(personId)).flatMap(t=>{
      const person=index.get(t.participantIds.find(id=>id!==personId))?.person;
      return person?[{thread:t,person,value:Math.max(clamp(numeric(t.affinity)),clamp(numeric(socialPair(eng,...t.participantIds)?.affinity)))}]:[];
    });
  }
  // 夜话、艳遇和小剧场里的往来写回同一份台账；不存档，由调用方的事务统一保存。
  function warm(eng,id,value,{intimate:sex=false,quiet=false}={}){
    const t=find(eng,id);if(!t)return false;
    const next=clamp(value),pair=socialPair(eng,...t.participantIds);
    t.affinity=next;
    if(pair)pair.affinity=Math.max(clamp(numeric(pair.affinity)),next);
    if(sex){
      t.intimateCount=Math.min(Number.MAX_SAFE_INTEGER,intimateCount(t)+1);t.intimateLastDay=today(eng);
      if(!quiet&&!t.discovered&&!t.nextCheckDay&&stillAtRisk(eng,t).length)t.nextCheckDay=today(eng)+WEEK;
    }
    return true;
  }
  // 邂逅相爱：对方带着自己的资料进入台账，不登记、不收费。同一对人只有一条记录。
  function adopt(eng,leadId,guest,affinity){
    const before=peopleIndex(eng),known=before.has(guest?.id),left=before.get(leadId),right=before.get(guest?.id)||{person:guest,kind:'guests',row:null,other:null};
    const blocked=pairRestriction(eng,left,right)||willingness(left,right);
    if(blocked)return err(blocked);
    const value=Math.max(SOCIAL_GATE,clamp(numeric(affinity)));
    let t=rows(eng).find(r=>sameParticipants(r,leadId,guest.id)),pair=socialPair(eng,leadId,guest.id);
    if(!t&&rows(eng).filter(openThread).length>=LIMIT||!pair&&socialRows(eng).length>=SOCIAL_LIMIT)return err('私密伴侣名单已满，请先结束一段往来。');
    if(!pair){pair={ids:[leadId,guest.id].sort(),affinity:0,count:0,chatCount:0,giftCount:0};eng.state.privateCompanionSocial=[pair,...socialRows(eng)];}
    pair.affinity=Math.max(clamp(numeric(pair.affinity)),value);
    if(!t){
      t={id:'private_companion_'+eng.uid++,participantIds:[leadId,guest.id],originalPeople:[personData(left),personData(right)],originalLinks:captureOriginals(left,right),
        source:'encounter',day:today(eng),count:0,chatCount:0,giftCount:0,affinity:0,intimateCount:0,discovered:false};
      if(!known)t.guest=guest;
      eng.state.privateCompanionThreads=[t,...rows(eng)];
    }
    t.affinity=Math.max(clamp(numeric(t.affinity)),value);
    return {ok:true,id:t.id};
  }
  function socialView(eng,actorId,targetId){
    const index=peopleIndex(eng),left=index.get(actorId),right=index.get(targetId);
    const reason=!enabled(eng)?'请先开启成年关系剧情。':ordinaryReason(eng,left,right);
    const r=reason?null:socialPair(eng,actorId,targetId);
    return {affinity:clamp(numeric(r?.affinity)),count:Math.max(0,Math.floor(numeric(r?.count))),
      chatCount:Math.max(0,Math.floor(numeric(r?.chatCount))),giftCount:Math.max(0,Math.floor(numeric(r?.giftCount))),
      threshold:SOCIAL_GATE,reason};
  }
  function recommend(eng,actorId,candidateIds){
    if(!enabled(eng))return null;
    const index=peopleIndex(eng),from=index.get(actorId);
    const poolRows=socialRows(eng);
    const existing=new Set(rows(eng).filter(t=>validRow(t)&&t.participantIds.includes(actorId))
      .flatMap(t=>t.participantIds));
    const canTalk=p=>p&&p.privateCompanionSocialPreference!==false&&p.privateCompanionPreference!==false&&
      Object.keys(topics).some(key=>p.privateCompanionTopicPreferences?.[key]!==false);
    if(!canTalk(from?.person))return null;
    let best=null,high=-1;
    for(const id of candidateIds){
      const to=index.get(id);
      if(existing.has(id)||!canTalk(to?.person)||ordinaryReason(eng,from,to)||
        !Object.keys(topics).some(key=>[from,to].every(x=>x.person.privateCompanionTopicPreferences?.[key]!==false)))continue;
      const current=socialPair(eng,actorId,id);
      if(!current&&poolRows.length>=SOCIAL_LIMIT)continue;
      const affinity=clamp(numeric(current?.affinity));
      const score=affinity*10+crossGain(eng,from.person,to.person);
      if(score>high){high=score;best={id,affinity,ready:affinity>=SOCIAL_GATE};}
    }
    return best;
  }
  function social(eng,actorId,targetId,kind,key){
    if(!enabled(eng))return err('请先开启成年关系剧情。');
    const index=peopleIndex(eng),left=index.get(actorId),right=index.get(targetId),blocked=ordinaryReason(eng,left,right);
    if(blocked)return err(blocked);
    const options=kind==='topic'?topics:kind==='gift'?gifts:null;
    if(!options||!Object.hasOwn(options,key))return err('请选择有效的话题或礼物。');
    const choice=options[key],state=eng.state;
    if(state.money<choice.cost)return err(`现金不足 ¥${choice.cost}，没有扣费。`);
    const no=[left.person,right.person].find(person=>person.privateCompanionSocialPreference===false||
      person.privateCompanionPreference===false||
      (kind==='gift'?person.privateCompanionGiftPreference===false||person.privateCompanionGiftPreferences?.[key]===false:
        person.privateCompanionTopicPreferences?.[key]===false));
    if(no)return err(`${no.name||'一位当事人'}不愿参与这次社交往来，未扣费。`);
    let r=socialPair(eng,actorId,targetId);
    if(!r&&socialRows(eng).length>=SOCIAL_LIMIT)return err('社交联络名单已满，暂不能增加。');
    const previous=clamp(numeric(r?.affinity)),next=clamp(previous+choice.gain+crossGain(eng,left.person,right.person)+(window.RelationshipBackground?.pair(left.person,right.person)||0));
    if(choice.cost&&previous===next)return err('社交好感已达上限，无需付费。');
    if(!r){
      r={ids:[actorId,targetId].sort(),affinity:0,count:0,chatCount:0,giftCount:0};
      state.privateCompanionSocial=[r,...socialRows(eng)];
    }
    if(choice.cost){
      state.money-=choice.cost;
      state.stats.totalExpense=(state.stats.totalExpense||0)+choice.cost;
    }
    const summary=`${choice.label}：社交好感 +${next-previous}。${choice.cost?'已支出 ¥'+choice.cost+'。':''}`;
    r.affinity=next;
    countAction(r,kind);
    if((window.A5AdultDesk?.ageOk(left.person)||window.A5AdultDesk?.ageOk(right.person))&&next<60)window.A5AdultDesk?.noteCompanionSocial?.();
    eng.saveGame();
    return {ok:true,affinity:next,count:r.count,chatCount:r.chatCount||0,giftCount:r.giftCount||0,msg:summary+'不计入私密沟通次数。'};
  }
  function countAction(row,kind){
    const field=kind==='topic'?'chatCount':'giftCount';
    row.count=Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,numeric(row.count))+1);
    row[field]=Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,numeric(row[field]))+1);
  }
  function act(eng,id,actorId,kind,key){
    if(!enabled(eng))return err('请先开启成年关系剧情。');
    const t=find(eng,id);
    if(!t||!t.participantIds.includes(actorId))return err('这位人物不在本次沟通的当事人名单。');
    const options=kind==='topic'?topics:kind==='gift'?gifts:null;
    if(!options||!Object.hasOwn(options,key))return err('请选择有效的聊天主题或礼物。');
    const index=peopleIndex(eng),left=index.get(actorId),right=index.get(t.participantIds.find(p=>p!==actorId));
    const blocked=connectionReason(eng,left,right);
    if(blocked)return err(blocked);
    const choice=options[key];
    if(eng.state.money<choice.cost)return err(`现金不足 ¥${choice.cost}，没有扣费。`);
    const refusal=willingness(left,right);
    if(refusal)return err(refusal+' 未扣费。');
    const unwilling=[left.person,right.person].find(person=>kind==='gift'?
      person.privateCompanionGiftPreference===false||person.privateCompanionGiftPreferences?.[key]===false:
      person.privateCompanionTopicPreferences?.[key]===false);
    if(unwilling)return err(`${unwilling.name||'一位当事人'}不愿${kind==='gift'?'接收这件礼物':'聊这个话题'}，没有改变关系或扣费。`);
    const previous=clamp(numeric(t.affinity)),next=clamp(previous+choice.gain+crossGain(eng,left.person,right.person)+(window.RelationshipBackground?.pair(left.person,right.person)||0));
    if(choice.cost&&next===previous)return err('沟通好感已达上限，无需付费。');
    if(choice.cost){
      eng.state.money-=choice.cost;
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+choice.cost;
    }
    t.affinity=next;
    countAction(t,kind);
    const msg=`${choice.label}：沟通好感 +${next-previous}。${choice.cost?'已支出 ¥'+choice.cost+'。':''}`;
    eng.saveGame();
    return {ok:true,id:t.id,msg,count:t.count,chatCount:t.chatCount||0,giftCount:t.giftCount||0,affinity:t.affinity};
  }

  const riskFromCount=chats=>chats>0?Math.min(.58,.07+chats*.035):0;
  function fracture(eng,link,original,remaining,chats,rng){
    if(chats<6||remaining>45)return false;
    const probability=Math.min(.55,.12+(45-remaining)*.009+(chats-6)*.018);
    if(rng()>=probability)return false;
    if(link.kind==='dating'){
      return Boolean(eng.breakupDating?.(original.id,'私密沟通被发现后分手',false)?.ok);
    }
    const partner=[original.male,original.female].find(p=>p?.id===link.partner);
    if(window.MarriageReconciliation?.request(eng,original,partner,{kind:'private'}))return false;
    const index=eng.state.marriages.indexOf(original);
    if(index<0||typeof eng.handleDivorceReturn!=='function')return false;
    eng.state.marriages.splice(index,1);
    eng.handleDivorceReturn(original,{skipSecretPromotion:true,reason:'私密沟通被发现后离婚'});
    return true;
  }
  function weekly(eng,options={}){
    if(!enabled(eng))return 0;
    const rng=typeof options==='function'?options:options?.rng||Math.random;
    let changed=false,found=0;
    for(const t of rows(eng)){
      const chats=intimateCount(t);
      if(!validRow(t)||t.discovered||!chats||!numeric(t.nextCheckDay)||t.nextCheckDay>today(eng))continue;
      const eligible=stillAtRisk(eng,t).filter(({link})=>!window.RelationshipDisclosure?.seen(eng,'private',t.id,link.id,link.who));
      changed=true;
      t.nextCheckDay=eligible.length?today(eng)+WEEK:null;
      if(!eligible.length||rng()>=riskFromCount(chats))continue;
      t.discovered=true;
      t.discoveredDay=today(eng);
      t.nextCheckDay=null;
      const affected=[],fractures=[];let pending=0;
      for(const {link,original} of eligible){
        if(!active(eng,link.kind).includes(original))continue;
        const target=[original.male,original.female].find(p=>p.id===link.partner);
        const custom=window.RelationshipDisclosure?.react(eng,original,link.kind==='marriages',target,{kind:'private',impact:12,rng});
        if(custom){
          if(!custom.noImpact)affected.push(link.kind==='marriages'?'夫妻关系':'交往关系');
          if(custom.pending)pending++;
          if(custom.separated)fractures.push({kind:link.kind,id:link.id});
          continue;
        }
        const main=link.kind==='marriages'?'satisfaction':'affection';
        original[main]=clamp(numeric(original[main],60)-(link.kind==='marriages'?10:12));
        original.compatibility=clamp(numeric(original.compatibility,60)-5);
        for(const p of [original.male,original.female])if(p)p.trust=clamp(numeric(p.trust,60)-6);
        affected.push(link.kind==='marriages'?'夫妻关系':'交往关系');
        if(fracture(eng,link,original,original[main],chats,rng)){
          fractures.push({kind:link.kind,id:link.id});
        }else if(window.MarriageReconciliation?.pending(eng,original))pending++;
      }
      t.fractures=fractures;
      found++;
      const label=fractures.map(x=>x.kind==='marriages'?'原婚姻离婚':'原交往分手').join('、');
      const text=`私密沟通被发现。${affected.length?affected.join('、')+'受到影响。':'关系数值未受到影响。'}${label?'发生破裂：'+label+'。':''}${pending?'有婚姻等待处理县城来信。':label?'':'其余关系仍在。'}`;
      eng.addEventLog?.('私密沟通',text,'general');
    }
    if(changed)eng.saveGame();
    return found;
  }
  const count=(eng,personId,{includeEnded=true}={})=>enabled(eng)?rows(eng).filter(t=>validRow(t)&&(includeEnded||!ended(t))&&(!personId||t.participantIds.includes(personId))).length:0;
  window.PrivateCompanion={linked,warm,adopt,topics,gifts,riskPercent:Math.round(RISK_CHANCE*100),count,snapshot,eligibility,socialView,recommend,social,start,end,act,intimate,completeCurrent,completeDating,datingCheck,cancelIntimate,weekly,closeOnMarriage,reconcileMarriages};
})();
