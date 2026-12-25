'use strict';

(function(){
  const levels=Object.freeze({auto:'自动',easy:'毫不介意',normal:'一般在意',strong:'十分在意',very:'非常在乎',strict:'精神洁癖'});
  const methods=Object.freeze({plain:{label:'普通坦白',fee:0,bonus:0},plead:{label:'恳求坦白',fee:0,bonus:.16},paid:{label:'金钱坦白',fee:10000,bonus:.32}});
  const labels={children:'未公开子女人数',anonymous:'匿名经历',neighbor:'友邻关系',private:'私密伴侣',outside:'未公开的第三者关系',sell_body:'卖身经历',body_feast:'人体盛宴经历',fifty_shades:'五十度灰经历',performances:'本人登台场次'};
  const displayCount=n=>Math.max(0,Math.floor(Number.isFinite(Number(n))?Number(n):0)).toLocaleString('zh-CN');
  const profiles={normal:[.65,.12],strong:[1,.30],very:[1.35,.57],strict:[1.6,1],auto:[1,.30]};
  const adult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&!['archived','dead','deceased','arrested','ordained'].includes(p.status));
  const rows=eng=>Array.isArray(eng.state.relationshipDisclosures)?eng.state.relationshipDisclosures:[];
  const mode=p=>Object.hasOwn(levels,p?.relationshipConcern)?p.relationshipConcern:'auto';
  const enabled=eng=>window.CountyChronicle.data(eng.state).adults===true;
  const people=p=>[p?.male,p?.female];
  const identified=(p,a,b)=>a!==b&&people(p).some(v=>v?.id===a)&&people(p).some(v=>v?.id===b);
  const pairKey=p=>JSON.stringify(people(p).map(x=>x.id).sort());
  const seen=(eng,kind,id,pairId,actorId)=>rows(eng).some(r=>r.kind===kind&&r.incident===id&&r.pairId===pairId&&r.actorId===actorId);
  const matching=(eng,id)=>{
    for(const [slot,married] of [['marriages',true],['dating',false]])for(const pair of eng.state[slot]||[]){
      const [a,b]=people(pair);
      if(!pair||pair.archived||pair.endedDay>0||married&&eng.isMarriageArchived(pair)||
        ![a,b].every(p=>adult(p)&&!window.MonasticLife?.isUnavailable?.(eng,p.id))||a.id===b.id)continue;
      if(a.id===id)return {pair,married,actor:a,partner:b};
      if(b.id===id)return {pair,married,actor:b,partner:a};
    }
    return null;
  };
  function setMode(eng,id,value,opts={}){
    const target=eng.findCharacterTarget(id,opts),p=target?.char;
    if(!enabled(eng)||!adult(p)||p.id!==id||!Object.hasOwn(levels,value)||(target.isMarried&&eng.isMarriageArchived(target.marriage)))
      return {ok:false,msg:'只能设置当前可操作的成年人物自己的反应。'};
    const copies=new Set([p,...(window.FamilyLife.roster?.(eng).get(id)||[])]);
    for(const item of copies)item.relationshipConcern=value;
    eng.saveGame();
    return {ok:true,msg:'已保存本人介意程度：'+levels[value]+'。'};
  }
  const extremeCharm=(eng,actor)=>adult(actor)&&eng.getUnspokenSecretEntries?.(actor)?.some(x=>x.effect==='extreme_charm')===true;
  const highForgiveness=.95;
  const top=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const down=(x,delta)=>top((Number.isFinite(x)?x:60)-delta,0,100);
  function react(eng,pair,married,partner,{kind,impact=12,method=null,rng=Math.random,exposedRowId}={}){
    if(!adult(partner))return null;
    if(married&&!method&&window.MarriageReconciliation?.pending(eng,pair))return {separated:false,forgiven:false,noImpact:false,pending:true};
    const preference=window.A5Pact?.free(eng,pair)?'easy':mode(partner);
    if(!method&&preference==='auto')return null;
    if(preference==='easy')return {separated:false,forgiven:true,noImpact:true};
    const [scale,odds]=profiles[preference];
    const boosted=Boolean(method&&extremeCharm(eng,people(pair).find(p=>p?.id!==partner.id)));
    const stat=married?'satisfaction':'affection';
    const before=Number.isFinite(pair[stat])?pair[stat]:60;
    const fsPenalty=kind==='fifty_shades'?0.35:0;
    const ordinary=top(.19+before*.004+(method?.bonus||0)-(preference==='strict'?.37:preference==='very'?.17:0)-fsPenalty,.02,.93);
    const forgiven=Boolean(method&&rng()<(boosted?highForgiveness:ordinary));
    const change=Math.max(1,Math.round(impact*scale*(method?(forgiven?.22:.72):1)));
    pair[stat]=boosted&&forgiven&&before>0?Math.max(1,down(pair[stat],change)):down(pair[stat],change);
    pair.compatibility=down(pair.compatibility,Math.ceil(change*.55));
    for(const p of people(pair))p.trust=down(p.trust,Math.ceil(change*.5));
    if(married){
      eng.ensureMarriagePatience?.(pair);
      if(pair.spousePatience)for(const role of ['male','female'])pair.spousePatience[role]=down(pair.spousePatience[role],Math.ceil(change*.4));
    }
    const risk=method?top(odds*(forgiven?.12:.68)-method.bonus*.32+(kind==='fifty_shades'?.35:0),0,1):top(odds+(kind==='fifty_shades'?.35:0),0,1);
    let separated=false,pending=false;
    if(!(boosted&&forgiven)&&((!method&&preference==='strict')||pair[stat]===0||risk>0&&rng()<risk)){
      if(married){
        pending=!method&&Boolean(window.MarriageReconciliation?.request(eng,pair,partner,{kind,exposedRowId}));
        if(!pending)separated=Boolean(eng.adviseDivorce?.(pair.id)?.ok);
      }
      else separated=Boolean(eng.breakupDating?.(pair.id,'伴侣得知'+labels[kind]+'后分手',false)?.ok);
    }
    return {separated,forgiven,noImpact:false,pending};
  }
  function experienceReaction(eng,senderId,recipientId,unprotectedRatio,rng=Math.random){
    const ctx=matching(eng,recipientId);
    if(!enabled(eng)||ctx?.partner?.id!==senderId||!Number.isFinite(unprotectedRatio))return null;
    const preference=mode(ctx.actor);
    if(preference==='easy')return {forgiven:true};
    if(preference==='strict')return {forgiven:false};
    const value=ctx.pair[ctx.married?'satisfaction':'affection'];
    const before=Number.isFinite(value)?value:60;
    const chance=top(.19+before*.004-(preference==='very'?.17:0)-top(unprotectedRatio,0,1)*.20,.02,.93);
    // Reading statistics alone does not modify scores or trigger a breakup.
    return {forgiven:rng()<chance};
  }
  function list(eng,id){
    const ctx=matching(eng,id);
    if(!enabled(eng))return {options:[],received:[]};
    const received=rows(eng).filter(r=>r.partnerId===id);
    if(!ctx)return {options:[],received};
    const s=eng.state,{pair,partner,married}=ctx;
    const options=[];
    const add=(kind,incident,label,quantity=1,subjectName='')=>{
      const previous=rows(eng).filter(r=>r.kind===kind&&r.incident===incident&&r.pairId===pair.id&&r.actorId===id&&r.partnerId===partner.id);
      if((kind==='anonymous'||kind==='children'||kind==='performances')?previous.some(x=>x.quantity>=quantity):previous.length)return;
      options.push({kind,incident,label,quantity,subjectName});
    };
    const rawShows=window.M393PerformanceStats?.summary(eng,id).totals.shows??0n;
    const shows=Number(rawShows>BigInt(Number.MAX_SAFE_INTEGER)?BigInt(Number.MAX_SAFE_INTEGER):rawShows);
    if(shows>0)add('performances','count',`${labels.performances}（${displayCount(shows)} 场）`,shows);
    const count=window.AnonymousLedger.outsideCount(eng,id,partner.id);
    const prior=Object.hasOwn(s.anonymousExposure||{},pairKey(pair))?s.anonymousExposure[pairKey(pair)]:null;
    if(count>0&&!(prior?.person===id&&prior.exposed>=count))add('anonymous','count',`${labels.anonymous}（${displayCount(count)} 次）`,count);
    const childIds=new Set();
    const addChild=(child,childId)=>{if(child?.id||childId)childIds.add(child?.id||childId);};
    for(const r of window.SecretFamily?.forPerson?.(eng,id)||[])
      if(r.status==='born'&&!r.exposed&&r.parentIds?.includes(id)&&!r.parentIds.includes(partner.id))addChild(r.child,r.childId||r.id);
    for(const r of s.childLifeArchive||[]){
      if(r.child?.anonymousOrigin===true&&!r.child.paternityExposed&&r.parents?.[0]?.id===id&&
        !r.parents.some(p=>p?.id===partner.id))addChild(r.child);
    }
    if(childIds.size)add('children','count',`未公开子女（${displayCount(childIds.size)} 位）`,childIds.size);
    const household=window.HouseholdRelations,thirdSeen=new Set();
    const addThird=(incident,peerId,peerName,interactionCount)=>{
      if(!incident||!peerId||peerId===id||peerId===partner.id||thirdSeen.has(incident))return;
      thirdSeen.add(incident);
      const already=(s.n2ThirdPartyLogs||[]).some(r=>r?.action==='disclose'&&r.actorId===id&&r.partnerId===peerId&&
        Array.isArray(r.disclosedToPartnerIds)&&r.disclosedToPartnerIds.includes(partner.id));
      if(already)return;
      const n=Number.isSafeInteger(interactionCount)&&interactionCount>=0?interactionCount:
        (window.N2Relations?.thirdPartyInteractionCountFor?.(eng,id,peerId)||0);
      add('outside',incident,`第三者关系（互动 ${displayCount(n)} 次）`,1,peerName);
    };
    if(married)for(const r of household.getHidden(eng,pair)){
      if(pair[r.lead]?.id===id)addThird(r.id,r.person.id,r.person.name,r.interactionCount);
    }
    for(const c of household.profileOutsideCases?.(eng,id)||[]){
      const r=c.row,own=c.owner?.id===id,third=r?.person?.id===id;
      if((!own&&!third)||!adult(c.owner)||!adult(r.person))continue;
      // A household's existing public record isn't news to its own spouse.
      if(own&&c.family?.id===pair.id&&r.state!=='hidden'&&r.pendingNewPartner!==true)continue;
      const peer=own?r.person:c.owner;
      addThird(c.id,peer.id,peer.name,r.interactionCount);
    }
    for(const r of household.deskArchive?.(eng,id)||[]){
      if(r.ownerId!==id&&r.thirdId!==id)continue;
      const own=r.ownerId===id;
      addThird(r.id,own?r.thirdId:r.ownerId,own?r.third:r.owner,undefined);
    }
    if(married)for(const r of s.neighborAffairs||[]){
      if(!(r?.status==='secret'||(r?.status==='ended'&&r.wasExposed===false))||r.monasticClosed||!r.participantIds?.includes(id))continue;
      if(r.originals?.some(x=>x.id===id&&x.spouseId===partner.id&&x.marriageId===pair.id))add('neighbor',r.id,`${labels.neighbor}（深入交流 ${displayCount(r.deepCount)} 次）`);
    }
    const privateSeen=new Set();
    for(const t of s.privateCompanionThreads||[]){
      if(typeof t?.id!=='string'||!t.id||t.monasticClosed||!Array.isArray(t.participantIds)||t.participantIds.length!==2||
        !t.participantIds.includes(id)||t.participantIds.includes(partner.id)||privateSeen.has(t.id))continue;
      const peerId=t.participantIds.find(personId=>personId!==id);
      if(typeof peerId!=='string'||!peerId)continue;
      privateSeen.add(t.id);
      // Original links govern automatic discovery, not what someone can voluntarily disclose to a new partner.
      const links=Array.isArray(t.originalLinks)?t.originalLinks:[];
      if(t.discovered===true&&links.some(x=>x?.who===id&&x.partner===partner.id&&x.id===pair.id&&x.kind===(married?'marriages':'dating')))continue;
      const peerName=(Array.isArray(t.originalPeople)?t.originalPeople:[]).find(p=>p?.id===peerId)?.name;
      const ended=Number.isSafeInteger(t.endedDay)&&t.endedDay>0?'已结束 · ':'';
      const count=Number.isSafeInteger(t.intimateCount)&&t.intimateCount>0?t.intimateCount:0;
      add('private',t.id,`${labels.private}（${ended}私密沟通 ${displayCount(count)} 次）`,count,
        typeof peerName==='string'?peerName:'');
    }
    const np=window.N2?.profile?.(id)||s.n2?.profiles?.['p:'+id]||s.n2Profiles?.[id]||{};
    const disclosedIds=Array.isArray(np.pawnDisclosedPartnerIds)?np.pawnDisclosedPartnerIds:[];
    const sell=Math.max(0,Math.floor(Number(np.sellBodyCount)||0),Math.floor(Number(np.prostitutionCount)||0));
    const feast=Math.max(0,Math.floor(Number(np.bodyFeastCount)||0));
    if(sell>0&&!disclosedIds.includes(partner.id)&&!disclosedIds.includes(`sell_body:${partner.id}`))
      add('sell_body','count',`卖身经历（${sell} 次）`,sell);
    if(feast>0&&!disclosedIds.includes(partner.id)&&!disclosedIds.includes(`body_feast:${partner.id}`))
      add('body_feast','count',`人体盛宴经历（${feast} 次）`,feast);
    const fifty=Math.max(0,Math.floor(Number(np.fiftyShadesCount)||0));
    if(fifty>0&&!disclosedIds.includes(partner.id)&&!disclosedIds.includes(`fifty_shades:${partner.id}`))
      add('fifty_shades','count',`五十度灰经历（${fifty} 次）`,fifty);
    return {...ctx,options,received};
  }
  function linkedFacts(eng,r){
    if(r.separateChildChoice||r.kind==='children'||r.kind==='performances')return [];
    if(r.kind==='sell_body'||r.kind==='body_feast'||r.kind==='fifty_shades')return [];
    if(r.kind==='anonymous'){
      const match=x=>x?.motherId===r.actorId&&Number.isFinite(x?.dueDay)&&x.dueDay<=r.day+270;
      const pending=(eng.state.anonymousPregnancies||[]).filter(match).map(x=>({dueDay:x.dueDay}));
      const born=(eng.state.childLifeArchive||[]).filter(x=>x?.child?.anonymousOrigin===true&&x.parents?.[0]?.id===r.actorId&&
        x.child.anonymousPregnancyDay<=r.day).map(x=>({child:x.child,record:x}));
      return [...pending,...born];
    }
    return (eng.state.secretFamilyRecords||[]).filter(x=>(r.kind==='neighbor'?x?.neighborId:r.kind==='outside'?x?.rowId:x?.companionId)===r.incident&&
      x.parentIds?.includes(r.actorId)&&(x.status==='pending'||x.status==='born')&&
      (!Number.isFinite(x.dueDay)||x.dueDay<=r.day+270)&&
      (r.kind!=='outside'||!Number.isFinite(x.due)||!Number.isFinite(r.month)||x.due<=r.month+9))
      .map(x=>({child:x.child,dueDay:x.status==='pending'?x.dueDay:null,record:x,
        remainingMonths:x.status==='pending'&&Number.isFinite(x.due)?Math.max(0,x.due-((eng.state.year||1)*12+(eng.state.month||1))):null}));
  }
  function disclose(eng,id,kind,incident,key,rng=Math.random,{personalId=null,separateChildChoice=false}={}){
    const ctx=list(eng,id),selected=ctx.options.find(o=>o.kind===kind&&o.incident===incident),method=methods[key];
    if(personalId!==null&&(personalId!==id||window.N2?.actor()?.id!==id))return {ok:false,msg:'只能坦白本人的记录。'};
    if(!selected||!Object.hasOwn(methods,key)||!ctx.partner)return {ok:false,msg:'没有可向当前伴侣坦白的新记录。'};
    const balance=personalId===null?eng.state.money:window.N2.balance(personalId,'personal');
    if(method.fee&&!(balance>=method.fee))return {ok:false,msg:personalId===null?'游戏币不足，未告知，也未扣费。':'个人钱包余额不足，未告知，也未扣费。'};
    const charge=()=>{
      if(!method.fee)return;
      if(personalId!==null)window.N2.pay(method.fee,personalId,{source:'personal'});
      else{
        eng.state.money-=method.fee;
        (eng.state.stats ||= {}).totalExpense=(Number(eng.state.stats.totalExpense)||0)+method.fee;
      }
    };
    if(kind==='performances'){
      const s=eng.state,before=s.relationshipDisclosures,p=personalId!==null?window.N2.profile(personalId):null;
      const oldBalance=p?.personalBalance,money=s.money,stats=s.stats?{...s.stats}:undefined;
      const r={kind,incident,pairId:ctx.pair.id,actorId:id,partnerId:ctx.partner.id,quantity:selected.quantity,day:s.day,
        forgiven:true,separated:false,informational164:true};
      charge();
      s.relationshipDisclosures=[...rows(eng),r];
      if(eng.saveGame()===false){
        if(before===undefined)delete s.relationshipDisclosures;else s.relationshipDisclosures=before;
        if(p)p.personalBalance=oldBalance;
        else{s.money=money;if(stats===undefined)delete s.stats;else s.stats=stats;}
        return {ok:false,msg:'未写入存档，场次未告知，也未扣费。'};
      }
      return {ok:true,separated:false,msg:'已向当前伴侣告知本人登台 '+displayCount(selected.quantity)+' 场，不改变关系数值。'};
    }
    if(kind==='sell_body'||kind==='body_feast'||kind==='fifty_shades'){
      if(typeof window.N2?.resolvePawnDisclosure!=='function')return {ok:false,msg:'暂无法处理该过往经历坦白。'};
      const boostForgiven=window.A5Pact?.free(eng,ctx.pair)?true:extremeCharm(eng,ctx.actor)?(mode(ctx.partner)==='easy'||rng()<highForgiveness):undefined;
      const pawnOut=window.N2.resolvePawnDisclosure(id,{rng,kind,boostForgiven});
      if(!pawnOut?.ok)return pawnOut||{ok:false,msg:'暂无法坦白该过往经历。'};
      charge();
      const r={kind,incident,pairId:ctx.pair.id,actorId:id,partnerId:ctx.partner.id,quantity:selected.quantity,day:eng.state.day,month:(eng.state.year||1)*12+(eng.state.month||1),forgiven:boostForgiven===undefined?!pawnOut.ended:boostForgiven,separated:Boolean(pawnOut.ended)};
      eng.state.relationshipDisclosures=[...rows(eng),r];
      eng.addEventLog?.('私下坦白',`当事人已向当时的伴侣坦白${labels[kind]}。内容只在双方资料中显示。`,'general');
      eng.saveGame();
      return {ok:true,separated:Boolean(pawnOut.ended),msg:pawnOut.msg};
    }
    const r={kind,incident,pairId:ctx.pair.id,actorId:id,partnerId:ctx.partner.id,quantity:selected.quantity,day:eng.state.day,month:(eng.state.year||1)*12+(eng.state.month||1),
      ...(kind==='private'?{privateCount139:selected.quantity}:{}),
      ...(separateChildChoice?{separateChildChoice:true}:{}),...(selected.subjectName?{subjectName:selected.subjectName}:{})};
    eng.state.relationshipDisclosures=[...rows(eng),r];
    charge();
    const out=react(eng,ctx.pair,ctx.married,ctx.partner,{kind,method,rng});
    r.forgiven=out.forgiven;r.separated=out.separated;
    const facts=linkedFacts(eng,r);
    eng.addEventLog?.('私下坦白','当事人已向当时的伴侣坦白。内容只在双方资料中显示。','general');
    eng.saveGame();
    return {ok:true,separated:out.separated,msg:`已私下告知${ctx.partner.name}。 ${out.separated?(ctx.married?'双方离婚。':'双方分手。'):
      out.noImpact?'对方毫不介意，关系数值不变。':out.forgiven?'对方愿意原谅。':'对方暂未原谅。'}${facts.length?'已同时告知关联的孕期或子女。':''}`};
  }
  function discloseBatch(eng,id,choices,key,rng=Math.random,{personalId=null,expectedPair,expectedPartner}={}){
    const fail=msg=>({ok:false,msg});
    if(personalId!==null&&(personalId!==id||window.N2?.actor()?.id!==id))return fail('只能坦白本人的记录。');
    if(!Array.isArray(choices)||!choices.length||!Object.hasOwn(methods,key))return fail('请先勾选要坦白的事项。');
    const ctx=list(eng,id);
    if(!ctx.partner||expectedPair&&ctx.pair.id!==expectedPair||expectedPartner&&ctx.partner.id!==expectedPartner)
      return fail('当前伴侣已变化，未告知，也未扣费。');
    const requested=new Set();
    for(const choice of choices){
      const k=JSON.stringify([choice?.kind,choice?.incident]);
      if(requested.has(k)||!ctx.options.some(x=>x.kind===choice?.kind&&x.incident===choice?.incident&&x.quantity===choice.quantity))
        return fail('待告知的记录已变化，请重新选择，未告知，也未扣费。');
      requested.add(k);
    }
    const fee=methods[key].fee,total=fee*choices.length;
    const balance=personalId===null?eng.state.money:window.N2.balance(personalId,'personal');
    if(total&&balance<total)return fail('个人钱包不足 ¥'+total.toLocaleString('zh-CN')+'，未告知，也未扣费。');
    let done=0,spent=0,reason='',last;
    // Put the explicitly selected count first. Avoid revealing any linked child records from another option.
    const ordered=choices.slice().sort((a,b)=>Number(b.kind==='children')-Number(a.kind==='children'));
    for(const choice of ordered){
      const active=matching(eng,id);
      if(active?.pair.id!==ctx.pair.id||active?.partner.id!==ctx.partner.id){reason='伴侣关系已结束。';break;}
      last=disclose(eng,id,choice.kind,choice.incident,key,rng,{personalId,separateChildChoice:true});
      if(!last.ok){reason=last.msg;break;}
      done++;spent+=fee;
      if(last.separated){reason='伴侣关系已结束。';break;}
    }
    if(!done)return fail(reason||'没有完成坦白。');
    if(choices.length===1)return {...last,done,spent};
    const remaining=choices.length-done;
    return {ok:true,done,spent,separated:Boolean(last?.separated),msg:'已坦白 '+done+' / '+choices.length+' 项。'+
      (spent?'实际扣除 ¥'+spent.toLocaleString('zh-CN')+'。':'')+(remaining?(reason||'')+'剩余 '+remaining+' 项未告知、未扣费。':reason)};
  }
  function canForgive(eng,id,r){
    const actor=window.N2?.actor?.();
    return Boolean(enabled(eng)&&adult(actor)&&actor.id===id&&r?.partnerId===id&&
      typeof r.actorId==='string'&&r.actorId&&r.actorId!==id&&r.forgiven!==true&&!r.separated&&rows(eng).includes(r));
  }
  function forgive(eng,id,r){
    const fail=msg=>({ok:false,msg});
    if(window.N2?.actor()?.id!==id)return fail('只能由收到坦白的当事人本人选择原谅。');
    if(!canForgive(eng,id,r))return fail('这条坦白不能再原谅：可能已处理，或该条本来就结算为关系结束。');
    const previous=r.forgivenDay144;
    r.forgiven=true;
    r.forgivenDay144=eng.state.day;
    if(eng.saveGame()===false){
      r.forgiven=false;
      if(previous===undefined)delete r.forgivenDay144;else r.forgivenDay144=previous;
      return fail('存档未写入，原谅未记录。');
    }
    return {ok:true,msg:'已原谅这条坦白。不扣费，不改关系数值。'};
  }
  function offerCare(eng,id,childId){
    const ctx=list(eng,id);
    if(!ctx.actor||mode(ctx.actor)!=='easy')return {ok:false,msg:'当前没有本人愿意共同照护的记录。'};
    const fact=ctx.received.flatMap(r=>linkedFacts(eng,r)).find(x=>x.child?.id===childId);
    if(!fact?.record||!fact.child||fact.child.familyLifeDecision==='leave'||eng.getChildAgeMonths(fact.child)>=216)
      return {ok:false,msg:'当前没有符合条件的未成年子女。'};
    const parents=fact.record.parentIds||fact.record.parents?.map(p=>p.id)||[];
    if(parents.includes(id))return {ok:false,msg:'本人已是登记的亲生父母。'};
    fact.record.careIds=[...new Set([...(fact.record.careIds||[]),id])];
    fact.child.householdCareIds=[...new Set([...(fact.child.householdCareIds||[]),id])];
    eng.saveGame();
    return {ok:true,msg:'已自愿加入共同照护，不改变孩子的亲生父母或主要照护人。'};
  }
  window.RelationshipDisclosure={levels,methods,labels,mode,setMode,seen,currentPair:matching,react,experienceReaction,list,linkedFacts,disclose,discloseBatch,canForgive,forgive,offerCare,identified};
})();
