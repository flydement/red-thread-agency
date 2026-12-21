'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const replyLabel=r=>r?.experienceReaction?'伴侣反应：'+(r.experienceReaction.forgiven?'愿意原谅。':'暂未原谅。'):'';
  const fields={private:'伴侣外互动次数',children:'未公开子女人数',preference:'性交偏好',experience:'性经历统计',currentBond:'当前关系',pastBond:'过去的关系',boundaries:'偏好与边界',performances:'本人登台场次'};
  const extraOffers=new Set(['currentBond','pastBond','boundaries','performances']);
  const offerGroups=[['关系与边界',['currentBond','pastBond','boundaries']],['互动统计',['private','experience','performances']],['家庭',['children']]];
  const offerHints={currentBond:'只分享当前伴侣或婚姻状态，不报姓名。',pastBond:'只分享前任和过往婚姻数量，不报姓名。',boundaries:'分享本人偏好，不代表同意任何活动。',performances:'只分享实际完成的登台场次，不含观看和互动次数。'};
  const paidPreferenceFee=500;
  const topics={chat:{label:'聊聊近况',threshold:0},deepen:{label:'深入了解',threshold:20},follow:{label:'继续追问普通资料',threshold:40}};
  const fail=msg=>({ok:false,msg}), ok=msg=>({ok:true,msg});
  const adult=p=>Boolean(p?.id&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&!['archived','dead','deceased','arrested','ordained'].includes(p.status));
  const person=id=>N()?.lookup(id);
  const pair=(a,b)=>JSON.stringify([a,b]);
  const rows=()=>Array.isArray(E().state.n2Conversation?.requests)?E().state.n2Conversation.requests:[];
  const pendingLimit=1000,recentMailLimit=24,mailPageSize=8;
  const atPendingLimit=records=>records.filter(r=>r?.status==='pending').length>=pendingLimit;
  const ordered=()=>E().state.n2Conversation?.ordinary||{};
  const mode=()=>window.HouseholdRelations?.adults(E())===true;
  function data(){
    const s=E().state;
    if(!s.n2Conversation||typeof s.n2Conversation!=='object'||Array.isArray(s.n2Conversation))s.n2Conversation={};
    const d=s.n2Conversation;
    if(!Array.isArray(d.requests))d.requests=[];
    if(!d.ordinary||typeof d.ordinary!=='object'||Array.isArray(d.ordinary))d.ordinary={};
    if(!Number.isSafeInteger(d.next)||d.next<1)d.next=1;
    return d;
  }
  function context(id){
    const a=N()?.actor(),b=person(id);
    return adult(a)&&adult(b)&&a.id!==b.id?{a,b}:null;
  }
  function privateReason(a,b,kind){
    if(!Object.hasOwn(fields,kind))return '请选择有效的请求项目。';
    if(!mode())return '需先用红娘身份去「县城来信」开启成人关系与家庭剧情。';
    if(window.FamilyLife?.related(E(),a.id,b.id))return '此请求不适用于这两位人物。';
    if(b.n2DisclosurePreference===false)return '对方不接受此类资料请求。';
    if(kind==='preference'&&(!window.M386ExperienceDetails?.preferenceText||a.n2TalkPreference===false||b.n2TalkPreference===false))return '对方暂时不便聊这个话题。';
    if(kind==='private'&&!window.ProfileActivityStats?.forPerson)return '私密统计暂不可用。';
    if(kind==='experience'&&(!window.M3Experience?.currentPartner||
       window.M3Experience.currentPartner(E(),a.id)!==b.id||window.M3Experience.currentPartner(E(),b.id)!==a.id))return '仅能向现任伴侣主动分享这项统计。';
    if(kind==='children'&&!window.SecretFamily?.forPerson)return '家庭资料暂不可用。';
    return '';
  }
  function view(id){
    const x=context(id);if(!x)return null;
    const {a,b}=x, rapport=Number(N().rapport(id))||0, stage=Number(ordered()[pair(a.id,id)]?.stage)||0;
    const correspondence=rows();
    const found=correspondence.filter(r=>r.senderId===a.id&&r.recipientId===id&&r.direction!=='offer');
    const offered=correspondence.filter(r=>r.senderId===a.id&&r.recipientId===id&&r.direction==='offer');
    const received=correspondence.filter(r=>r.senderId===id&&r.recipientId===a.id&&r.direction==='offer');
    const permitted=mode()&&!window.FamilyLife?.related(E(),a.id,b.id);
    const career=window.CareerDisclosure?.known(E(),b,a);
    return {name:b.name,age:b.age,job:career?.state==='hidden'?'暂未公开':b.job,rapport,stage,education:stage>=1?(b.edu||b.education||'未登记'):null,
      district:stage>=2?(b.district||'未登记'):null,
      topics:Object.entries(topics).map(([kind,topic])=>({kind,...topic,reason:kind==='follow'&&stage<1?'先完成深入了解。':rapport<topic.threshold?`熟悉度需达到 ${topic.threshold}。`:''})),
      offers:Object.entries(fields).filter(([kind])=>kind!=='preference').map(([kind,label])=>{
        const own=offered.findLast(r=>r.kind===kind&&r.status!=='expired'), other=received.findLast(r=>r.kind===kind);
        const current=kind==='experience'?null:ownOfferContent(kind,a);
        const ready=permitted&&(kind==='experience'?
          (window.M3Experience?.summary(E(),a.id,id).unshared??0n)>0n:
          kind==='performances'&&own?.status==='accepted'?numberOfShows(current?.[0]?.value)>numberOfShows(own.snapshot?.[0]?.value):
          current.length>0);
        return {kind,label,ready,status:own?.status==='accepted'&&['experience','performances'].includes(kind)&&ready?'':own?.status||'',receivedStatus:other?.status||'',
          reason:privateReason(b,a,kind)||(!ready?'没有新的可坦白内容。':kind!=='experience'&&!N().known(id)?'请先认识对方。':''),
          snapshot:permitted&&other?.status==='accepted'?other.snapshot:null,reply:permitted?replyLabel(own):''};
      }).filter(item=>item.ready||item.status||item.receivedStatus),
      requests:Object.entries(fields).filter(([kind])=>kind!=='experience'&&!extraOffers.has(kind)).map(([kind,label])=>{
        const paid=kind==='preference'?paidPreference(a.id,id):null;
        const record=paid||found.findLast(r=>r.kind===kind);
        return {kind,label,status:record?.status||'',paid:Boolean(paid),reason:privateReason(a,b,kind)||(kind==='preference'?(!N().known(id)||rapport<20?'需先认识对方，且熟悉度达到 20。':''):(!N().known(id)||rapport<60||stage<2?'需完成普通资料追问，且熟悉度达到 60。':'')),
          snapshot:permitted&&record?.status==='accepted'?record.snapshot:null};
      })};
  }
  function interact(id,kind){
    const x=context(id),t=Object.hasOwn(topics,kind)?topics[kind]:null;
    if(!x||!t)return fail('请选择有效的交流。');
    const check=view(id).topics.find(r=>r.kind===kind);
    if(check.reason)return fail(check.reason);
    if([x.a,x.b].some(p=>p.n2TalkPreference===false)||(kind!=='chat'&&x.b.n2FollowupPreference===false))return fail('暂时不方便谈这个话题。');
    if(kind==='chat')return window.N2Talk.begin(id,'daily');
    const d=data(),key=pair(x.a.id,id),stage=d.ordinary[key]?.stage||0,desired=kind==='deepen'?1:2;
    if(stage>=desired)return fail('这个普通话题已聊过，可继续日常交流。');
    const talk=window.N2Talk,neighbor=talk.firstChatAttempt(x.a,x.b);
    d.ordinary[key]={stage:desired};
    const gain=N().gainRapport(id,kind==='deepen'?5:3);
    N().personalProgress('chat');
    const turn=talk.ordinary(id,kind,neighbor);
    return ok(['已记下'+(kind==='deepen'?'学历':'生活片区')+(gain?' · 熟悉度 +'+gain:''),
      talk.neighborNote(turn?.neighborGain)].filter(Boolean).join(' · '));
  }
  function request(id,kind){
    const x=context(id);if(!x)return fail('请选择有效的成年收件人。');
    const item=view(id).requests.find(r=>r.kind===kind);
    if(!item||item.reason)return fail(item?.reason||'请选择有效的请求。');
    if(item.status)return fail('这项已发送，不能重复请求。');
    return send(x,kind,'request');
  }
  function offer(id,kind,{confirmed=false}={}){
    const x=context(id);if(!x)return fail('请选择可联系的成年收件人。');
    if(confirmed!==true)return fail('请先确认只主动分享本人的统计。');
    const item=view(id).offers.find(r=>r.kind===kind);
    if(!item||item.reason)return fail(item?.reason||'请选择有效的坦白项目。');
    if(item.status)return fail('这项坦白已发送，不会重复打扰对方。');
    if(x.b.n2HearDisclosurePreference===false)return fail('对方不愿接收此类坦白。');
    const draft=kind==='experience'?window.M3Experience.prepareDisclosure(E(),x.a.id,x.b.id):null;
    const ownDraft=kind==='experience'?null:ownOfferContent(kind,x.a);
    if(kind!=='experience'&&!ownDraft?.length)return fail('没有可坦白的内容。');
    if(kind==='experience'&&!draft)return fail('当前暂无新的可坦白次数。');
    return send(x,kind,'offer',draft,ownDraft);
  }
  function send(x,kind,direction,draft,ownDraft){
    const state=E().state,before=state.n2Conversation,requests=rows();
    if(atPendingLimit(requests))return fail('待答复资料来信已达上限，请先处理待答复来信。');
    let rid,next=Number.isSafeInteger(before?.next)&&before.next>0?before.next:1;
    do{rid='n2_disclosure_'+next++;}while(requests.some(r=>r.id===rid));
    const row={id:rid,senderId:x.a.id,recipientId:x.b.id,kind,direction,status:'pending',day:state.day,
      ...(draft?{experienceDraft:draft}:{}),...(ownDraft?{ownDraft120:ownDraft}:{})};
    state.n2Conversation={...before,next,requests:[...requests,row]};
    if(N().save()===false){
      if(before===undefined)delete state.n2Conversation;else state.n2Conversation=before;
      return fail('未能保存来信，没有发出。');
    }
    return ok(direction==='offer'?'已发出自愿坦白邀请。对方同意听取前，不会显示资料。':
      '已发出资料请求；对方自愿授权前不会显示任何相关数据。');
  }
  function capture(kind,p){
    const e=E(),inPair=r=>[r?.male?.id,r?.female?.id].includes(p.id);
    if(kind==='currentBond'){
      const married=(e.state.marriages||[]).some(r=>inPair(r)&&!e.isMarriageArchived(r));
      const dating=(e.state.dating||[]).some(inPair);
      return [{label:'当前关系状态',value:married?'有婚姻关系':dating?'有交往关系':'没有在册的婚姻或交往关系'}];
    }
    if(kind==='pastBond'){
      const past=(e.state.marriages||[]).filter(r=>inPair(r)&&e.isMarriageArchived(r)).length;
      const unique=new Set(Array.isArray(p.exes)?p.exes.filter(Boolean).map(x=>x.id||x.name||x):[]);
      return [{label:'过往婚姻记录',value:past+' 段'},{label:'前任记录',value:unique.size+' 条'}];
    }
    if(kind==='boundaries'){
      const value=window.M386ExperienceDetails?.preferenceText?.(e,p.id);
      return typeof value==='string'?[{label:'本人偏好',value},{label:'边界',value:'偏好不代表同意参加任何活动，仍需当次确认。'}]:null;
    }
    if(kind==='preference')return [{label:fields.preference,value:window.M386ExperienceDetails.preferenceText(E(),p.id)}];
    if(kind==='children'){
      const count=new Set(window.SecretFamily.forPerson(E(),p.id).filter(r=>r.status==='born'&&!r.exposed&&r.parentIds?.includes(p.id)).map(r=>r.child?.id||r.childId||r.id).filter(Boolean)).size;
      return [{label:'未公开子女人数',value:count}];
    }
    const groups=window.ProfileActivityStats.forPerson(E(),p.id);
    const items=groups.find(r=>r.id==='private')?.items||[];
    const labels={anonymous:'匿名交流次数','companion-chat':'私密台账聊天次数','companion-gifts':'私密台账礼物次数','companion-intimate':'私密沟通次数'};
    return Object.entries(labels).map(([id,label])=>({label,value:Number(items.find(r=>r.id===id)?.count)||0}));
  }
  const numberOfShows=value=>typeof value==='string'&&/^\d+$/.test(value)?BigInt(value):0n;
  function ownOfferContent(kind,p){
    const e=E(),matches=r=>[r?.male?.id,r?.female?.id].includes(p.id);
    if(kind==='performances'){
      const count=window.M393PerformanceStats?.summary(e,p.id).totals.shows??0n;
      return count>0n?[{label:'本人登台场次',value:String(count)}]:[];
    }
    if(kind==='currentBond'&&!((e.state.marriages||[]).some(r=>matches(r)&&!e.isMarriageArchived(r))||
      (e.state.dating||[]).some(matches)))return [];
    if(kind==='boundaries'){
      const set=e.state.n2?.profiles?.['p:'+p.id]?.preferred3111;
      const labels=window.M386ExperienceDetails?.preferenceLabels||window.M386ExperienceDetails?.actLabels||{};
      if(!Array.isArray(set)||!set.some(k=>Object.hasOwn(labels,k)))return [];
    }
    if((kind==='private'&&!window.ProfileActivityStats?.forPerson)||(kind==='children'&&!window.SecretFamily?.forPerson))return [];
    const snapshot=capture(kind,p)||[];
    return ['pastBond','private','children'].includes(kind)?snapshot.filter(x=>Number.parseInt(x.value,10)>0):snapshot;
  }
  function respond(requestId,accept){
    const a=N()?.actor(),r=rows().find(row=>row.id===requestId);
    if(!adult(a)||!r||r.recipientId!==a.id||r.status!=='pending'||typeof accept!=='boolean')return fail('只有当前收件人可答复自己的待处理来信。');
    const saveFailure='存档未写入，没有保存来信答复。';
    const before=E().state.n2Conversation;
    const run=()=>{
      const answer={...r};
      if(accept){
        const sender=person(r.senderId);
        if(!adult(sender))return fail('原请求人已不可用。');
        const isOffer=r.direction==='offer', reader=isOffer?a:sender, subject=isOffer?sender:a;
        const reason=privateReason(reader,subject,r.kind);
        if(reason)return fail(reason);
        if(isOffer&&a.n2HearDisclosurePreference===false)return fail('当前收件人已表示不愿听取。');
        if(r.kind==='experience'){
          if(!isOffer)return fail('此项必须由本人主动分享。');
          const ratio=window.M3Experience.disclosureMeasureRatio(E(),subject.id,reader.id,r.experienceDraft);
          const snapshot=window.M3Experience.finishDisclosure(E(),subject.id,reader.id,r.experienceDraft);
          if(!snapshot)return fail('这项统计分享已无法完成。');
          answer.snapshot=snapshot;
          const reaction=window.RelationshipDisclosure?.experienceReaction(E(),subject.id,reader.id,ratio);
          if(reaction)answer.experienceReaction=reaction;
        }else if(isOffer){
          if(extraOffers.has(r.kind)&&!Array.isArray(r.ownDraft120))return fail('这项分享没有可用的快照。');
          answer.snapshot=Array.isArray(r.ownDraft120)?r.ownDraft120:capture(r.kind,subject);
        }else answer.snapshot=capture(r.kind,subject);
      }
      delete answer.experienceDraft;
      delete answer.ownDraft120;
      if(!accept)delete answer.snapshot;
      answer.status=accept?'accepted':'declined';answer.repliedDay=E().state.day;
      E().state.n2Conversation={...before,requests:rows().map(row=>row===r?answer:row)};
      return ok(accept?(r.direction==='offer'?'已同意听取。仅自己会看到对方这次主动分享的资料。':
        '已只向这位请求人公开此次资料。'):'已拒绝。不会披露任何相关资料。');
    };
    if(accept&&r.kind==='experience'&&window.M3VenueInvites?.saveAction)
      return window.M3VenueInvites.saveAction(E(),run,saveFailure);
    // Ordinary replies affect only this new immutable mail row.
    try{
      const out=run();if(!out.ok||N().save()!==false)return out;
    }catch{}
    E().state.n2Conversation=before;
    return fail(saveFailure);
  }
  function replyPreferenceHere(id,accept){
    const x=context(id);
    if(!x||typeof accept!=='boolean')return fail('请选择有效的成年对话对象和答复。');
    const item=view(id).requests.find(r=>r.kind==='preference');
    if(!item||item.reason)return fail(item?.reason||'目前不能询问偏好。');
    if(item.status&&item.status!=='pending')return fail('这项请求已经答复。');
    const state=E().state,before=state.n2Conversation;
    const requests=rows(),current=requests.findLast(r=>r.kind==='preference'&&r.direction==='request'&&
      r.senderId===x.a.id&&r.recipientId===x.b.id);
    if(current&&current.status!=='pending')return fail('这项请求已经答复。');
    let next=Number.isSafeInteger(before?.next)&&before.next>0?before.next:1,rid=current?.id;
    if(!rid)do{rid='n2_disclosure_'+next++;}while(requests.some(r=>r.id===rid));
    const answer={...(current||{id:rid,senderId:x.a.id,recipientId:x.b.id,kind:'preference',direction:'request',day:state.day}),
      status:accept?'accepted':'declined',repliedDay:state.day,answeredInConversation118:true};
    if(accept)answer.snapshot=capture('preference',x.b);
    else delete answer.snapshot;
    state.n2Conversation={...before,next,requests:current?requests.map(r=>r===current?answer:r):[...requests,answer]};
    if(N().save()===false){
      if(before===undefined)delete state.n2Conversation;
      else state.n2Conversation=before;
      return fail('存档未写入，没有保存答复。');
    }
    return ok(accept?'已在当前对话中答复，仅本角色可查看这次分享。':'已代为拒绝，不会显示对方的偏好。');
  }
  const paidPreference=(viewer,id)=>E().state.n2Conversation?.paidPreference118?.[pair(viewer,id)];
  function forcePreference(id,{source}={}){
    const x=context(id);
    if(!x||!mode()||window.FamilyLife?.related(E(),x.a.id,x.b.id)||!window.M386ExperienceDetails?.preferenceText)
      return fail('仅可对符合条件的成年人物使用。');
    if(preferenceReply(id))return fail('已经了解对方偏好，无需重复扣款。');
    const model=N(),state=E().state,who=x.a.id,actualSource=model.walletMode(who);
    if(source!==actualSource)return fail('付款钱包已变更，请重新选择。');
    const before=state.n2Conversation,profile=model.profile(who),originalBalance=profile.personalBalance;
    const originalMoney=state.money,expense=Object.getOwnPropertyDescriptor(state.stats,'totalExpense');
    const snapshot=capture('preference',x.b);
    if(!model.pay(paidPreferenceFee,who,{source}))return fail('当前钱包余额不足 ¥500，未扣款。');
    const requests=rows().map(r=>r.kind==='preference'&&r.direction==='request'&&r.status==='pending'&&r.senderId===who&&r.recipientId===id?
      {...r,status:'expired',resolvedByPaid118:true}:r);
    state.n2Conversation={...before,requests,paidPreference118:{...before?.paidPreference118,
      [pair(who,id)]:{status:'accepted',paidPreference118:true,day:state.day,snapshot}}};
    if(model.save()===false){
      if(before===undefined)delete state.n2Conversation;
      else state.n2Conversation=before;
      if(source==='shared'){
        state.money=originalMoney;
        if(expense)Object.defineProperty(state.stats,'totalExpense',expense);
        else delete state.stats.totalExpense;
      }else profile.personalBalance=originalBalance;
      return fail('存档未写入，未扣款，也未解锁资料。');
    }
    return ok('已支付 ¥500，仅当前角色可查看这次偏好资料。');
  }
  function preferenceReply(id){
    const x=context(id);
    if(!x||!mode()||window.FamilyLife?.related(E(),x.a.id,x.b.id))return null;
    return paidPreference(x.a.id,x.b.id)||rows().findLast(r=>r.kind==='preference'&&r.direction==='request'&&r.status==='accepted'&&
      r.senderId===x.a.id&&r.recipientId===x.b.id)||null;
  }
  function learnedPreference(id){
    const value=preferenceReply(id)?.snapshot?.find?.(part=>part.label===fields.preference)?.value;
    return typeof value==='string'?value:null;
  }
  function preferenceCard(id){
    if(!context(id)||!mode())return '';
    const value=learnedPreference(id);
    return '<p class="item-desc"><strong>性交偏好：</strong>'+ (value===null?'尚未了解，可在对话中询问。':esc(value)+(preferenceReply(id)?.paidPreference118?'（付费打探）':preferenceReply(id)?.answeredInConversation118?'（同屏代答）':'（对方自愿分享）'))+'</p>';
  }
  const privacyTiers=[
    {id:'trait',label:'真实性格与家境细项',threshold:15,cost:300},
    {id:'life',label:'生活情况（住房·代步·家庭·习惯·存款）',threshold:30,cost:300},
    {id:'prefs',label:'取向·伴侣介意度·三方开放·性经历与前任',threshold:45,cost:500},
    {id:'secrets',label:'隐藏心事·真实职业·私密互动与未公开关系',threshold:60,cost:800}
  ];
  const compactPrivacy={
    trait:['真实性格与家境','性格、家境档位'],
    life:['生活情况','住房、代步、家庭、习惯、存款'],
    prefs:['关系与偏好','取向、介意程度、三方开放、性经历、前任'],
    secrets:['隐情与未公开关系','隐藏心事、真实职业、私密互动']
  };
  const forceAllCost=1500;
  function privacyStore(create=false){
    const d=data();
    if(create&&(!d.privacy||typeof d.privacy!=='object'||Array.isArray(d.privacy)))d.privacy={};
    return d.privacy&&typeof d.privacy==='object'&&!Array.isArray(d.privacy)?d.privacy:{};
  }
  function syncKnownRoster(b,tiers){
    const e=E(),copies=window.FamilyLife?.roster?.(e)?.get?.(b.id)||[b];
    for(const q of copies){
      if(tiers.includes('trait')){q.knownMainTrait=true;q.knownWealthSub=true;}
      if(tiers.includes('secrets'))q.unlockedHidden=true;
    }
  }
  function privacyView(id){
    const x=context(id);if(!x)return null;
    const {a,b}=x,e=E(),cfg=window.GAME_CONFIG,rap=Number(N().rapport(id))||0;
    const rec=privacyStore()[pair(a.id,b.id)]||{};
    const unlocked=new Set(Array.isArray(rec.unlocked)?rec.unlocked:[]);
    if(b.knownMainTrait&&b.knownWealthSub)unlocked.add('trait');
    if(b.unlockedHidden&&rap>=60)unlocked.add('secrets');
    const adultOn=mode();
    const tObj=(cfg.MAIN_TRAITS||{})[b.mainTrait],wObj=(cfg.WEALTH_TIERS||{})[b.wealthTier];
    const hObj=(cfg.HIDDEN_TRAITS||[]).find(h=>h.id===b.hiddenTrait);
    const life=b.lifeAttrs||{};
    const orientation=window.RelationshipOrientation?.label?.(b)||'未登记';
    const concern=window.RelationshipDisclosure?.levels?.[window.RelationshipDisclosure?.mode?.(b)]||'自动';
    const openWill=window.HouseholdRelations?.openModes?.[window.HouseholdRelations?.openMode?.(b)]||'默认';
    const privateExp=window.PrivateHistory?.label?.(b)||'未登记';
    const exText=Array.isArray(b.exes)&&b.exes.length?b.exes.map(ex=>`${ex.label||'前任'}：${ex.name||'未登记'}`).join('、'):'暂无前任记录';
    const activeOutside=adultOn&&window.HouseholdRelations?.profileOutsideCases?window.HouseholdRelations.profileOutsideCases(e,b.id):[];
    const secretKids=adultOn&&window.SecretFamily?.forPerson?window.SecretFamily.forPerson(e,b.id).filter(r=>r.status==='born'&&!r.exposed&&r.parentIds?.includes(b.id)).length:0;
    const privateStats=adultOn&&window.ProfileActivityStats?.forPerson?capture('private',b):[];
    const details={
      trait:[
        `真实性格：${tObj?.name||'未登记'}${tObj?.desc?'（'+tObj.desc+'）':''}`,
        `家境档位：${wObj?.name||'未登记'}${b.wealthSub?'（'+b.wealthSub+'）':''}`
      ],
      life:[
        `住房情况：${life.housing||'未登记'} · 出行代步：${life.car||'未登记'}`,
        `家庭氛围：${life.family||'未登记'} · 生活习惯：${life.habit||'未登记'}`,
        `存款底气：${life.savings||'未登记'}`
      ],
      prefs:[
        `恋爱取向：${orientation}\n性经历自述：${privateExp}`,
        `伴侣往来介意度：${concern} · 三方开放意愿：${openWill}`,
        `前任记录：${exText}`
      ],
      secrets:[
        `隐藏心事：${hObj?`${hObj.name}（${hObj.desc||''}）`:'无隐藏心事'}`,
        `真实职业：${b.job||'未登记'}${window.CareerDisclosure?.disputed?.(b.job)?'（敏感/争议职业）':''}`,
        ...(adultOn?[
          `私密互动统计：${privateStats.map(s=>`${s.label} ${s.value}`).join(' · ')||'暂无'}`,
          `当前第三者关系：${activeOutside.length} 段 · 未公开子女：${secretKids} 位`
        ]:['开启成人关系与家庭剧情后可查看更多私密互动统计。'])
      ]
    };
    const items=privacyTiers.map(tier=>({
      ...tier,
      unlocked:unlocked.has(tier.id),
      canFree:rap>=tier.threshold,
      lines:unlocked.has(tier.id)?details[tier.id]:[]
    }));
    const allUnlocked=items.every(it=>it.unlocked);
    return {items,allUnlocked,forced:Boolean(rec.forced),rapport:rap};
  }
  function probePrivacy(id,tierId){
    const x=context(id),tier=privacyTiers.find(t=>t.id===tierId);
    if(!x||!tier)return fail('未找到可打探的隐私项目。');
    const pv=privacyView(id);
    if(pv.items.find(i=>i.id===tierId)?.unlocked)return fail('这项隐私已经了解清楚了。');
    if(pv.rapport<tier.threshold)return fail(`聊天打探「${tier.label}」需要熟悉度达到 ${tier.threshold}（当前 ${pv.rapport}），或可直接付费强制要求对方坦白。`);
    if(x.b.n2DisclosurePreference===false)return fail('对方不愿主动透露这项隐私，可尝试付费强制要求对方坦白。');
    const store=privacyStore(true),k=pair(x.a.id,x.b.id);
    store[k] ||= {unlocked:[]};
    if(!store[k].unlocked.includes(tierId))store[k].unlocked.push(tierId);
    syncKnownRoster(x.b,[tierId]);
    N().save();
    return ok(`通过深入聊天，已了解 ${x.b.name} 的「${tier.label}」，档案已同步。`);
  }
  function forceConfess(id,tierId='all'){
    const x=context(id);if(!x)return fail('请选择有效的成年人物。');
    const pv=privacyView(id);
    if(tierId==='all'){
      if(pv.allUnlocked)return fail('对方的全部隐私均已坦白，无需重复付费。');
      if(!N().pay(forceAllCost,x.a.id))return fail(`当前钱包余额不足 ¥${forceAllCost.toLocaleString()}，未扣款。`);
      const allIds=privacyTiers.map(t=>t.id);
      const store=privacyStore(true),k=pair(x.a.id,x.b.id);
      store[k]={unlocked:allIds,forced:true,day:E().state.day};
      syncKnownRoster(x.b,allIds);
      N().save();
      return ok(`已支付 ¥${forceAllCost.toLocaleString()}，强制要求 ${x.b.name} 坦白全部隐私与隐情，全城档案已永久同步。`);
    }
    const tier=privacyTiers.find(t=>t.id===tierId);
    if(!tier)return fail('未找到对应隐私项。');
    if(pv.items.find(i=>i.id===tierId)?.unlocked)return fail('这项隐私已经坦白，无需重复付费。');
    if(!N().pay(tier.cost,x.a.id))return fail(`当前钱包余额不足 ¥${tier.cost.toLocaleString()}，未扣款。`);
    const store=privacyStore(true),k=pair(x.a.id,x.b.id);
    store[k] ||= {unlocked:[]};
    if(!store[k].unlocked.includes(tierId))store[k].unlocked.push(tierId);
    store[k].forced=true;
    store[k].day=E().state.day;
    syncKnownRoster(x.b,[tierId]);
    N().save();
    return ok(`已支付 ¥${tier.cost.toLocaleString()}，强制要求 ${x.b.name} 坦白「${tier.label}」，档案已同步。`);
  }
  const unread=id=>N()?.actor()?.id===id?rows().filter(r=>r.recipientId===id&&r.status==='pending').length:0;
  const snapshots=rows=>Array.isArray(rows)?`<ul>${rows.map(row=>`<li>${esc(row.label)}：${esc(row.value)}</li>`).join('')}</ul>`:'';
  const compactFields=lines=>'<dl class="m3127-dialogue-fields">'+lines.map(line=>{
    const i=line.indexOf('：');
    return i<0?'<div><dt>'+esc(line)+'</dt></div>':
      '<div><dt>'+esc(line.slice(0,i))+'</dt><dd>'+esc(line.slice(i+1))+'</dd></div>';
  }).join('')+'</dl>';
  function open(ui,p,feedback='',folds=null,navigation=null){
    const v=view(p?.id),who=N()?.actor()?.id,pv=privacyView(p?.id);
    if(!v||!pv)return ui.toast?.('请选择另一位当前可联系的成年人物。','warn');
    p=person(p.id);
    const returnToOrigin=typeof navigation?.back==='function'?()=>N()?.actor()?.id===who?navigation.back():ui.closeModal():null;
    const backLabel=returnToOrigin?(navigation.backLabel||'返回'):'';
    const talk=window.N2Talk,turn=talk.last(p.id),ready=[N().actor(),p].every(q=>q.n2TalkPreference!==false);
    const walletLabel=N().walletLabel(who),bal=N().balance(who),walletSource=N().walletMode(who);
    const pref=v.requests.find(item=>item.kind==='preference');
    const canForcePref=mode()&&!window.FamilyLife?.related(E(),who,p.id)&&Boolean(window.M386ExperienceDetails?.preferenceText);
    const feedbackHtml=`<p class="n2-feedback" id="n2ConversationFeedback" role="status">${esc(feedback)}</p>`;
    ui.openModal(`<section id="n2Conversation">
      ${talk.stage(ui,p,{title:'与 '+v.name+' 聊天与隐私打探',meta:v.age+' 岁 · '+(v.job||'职业未登记'),value:v.rapport,...(returnToOrigin?{close:backLabel}:{}),
        ask:ready?turn?.ask:'',line:ready?turn?.say||'可以先从轻松的话题聊起。你想了解什么？':'今天先不聊了，改天见吧。'})}
      <div class="n2-dialogue-controls">
      ${folds?.showFeedbackInDisclosure?'':feedbackHtml}
      ${v.stage>=1?`<p>学历 · ${esc(v.education)}${v.stage>=2?'　生活片区 · '+esc(v.district):''}</p>`:''}
      <div class="county-choices">${v.topics.map((t,i)=>`<button class="btn-subtle" type="button" data-n2-topic="${t.kind}" ${!ready||t.reason||(i>0&&v.stage>=i)?'disabled':''}>${t.label}${i>0&&v.stage>=i?' ✓':''}</button>`).join('')}</div>
      ${mode()&&pref?`<div class="county-plan m3127-pref-card"><strong>聊聊偏好</strong>
        ${pref.status==='accepted'?(Array.isArray(pref.snapshot)?compactFields(pref.snapshot.map(row=>row.label+'：'+row.value)):''):pref.status==='pending'?'<p class="item-desc">已询问，等待对方决定是否分享。</p>':
          pref.status==='declined'?'<p class="item-desc">对方不愿分享。</p>':
          `<button class="btn-subtle" type="button" data-n2-disclosure="preference" ${pref.reason?'disabled':''}>询问性交偏好</button>
           ${pref.reason?`<p class="item-desc">${esc(pref.reason)}</p>`:''}`}
        ${canForcePref&&pref.status!=='accepted'?`<button type="button" class="btn-primary" id="m3118ForcePreference">付费强制坦白偏好 · ¥500</button>
          <p class="item-desc">仅当前角色查看，不改变对方原本的活动意愿。</p>`:pref.paid?'<p class="item-desc">付费获得 · 仅当前角色可见</p>':''}
        ${!pref.reason&&(!pref.status||pref.status==='pending')?`
          <label class="county-opt"><input id="m3118ReplyHere" type="checkbox" aria-controls="m3118ReplyChoices"> 在当前对话替对方作答</label>
          <div id="m3118ReplyChoices" hidden><p class="item-desc">只答复这次偏好分享，不代表同意任何活动。</p>
            <div class="county-choices"><button type="button" class="btn-jade" data-m3118-reply="yes">同意分享偏好</button>
            <button type="button" class="btn-subtle" data-m3118-reply="no">不分享</button></div>
          </div>`:''}</div>`:''}
      <p class="item-desc">熟悉度 20 可深入了解，40 可追问普通资料。当前钱包：${esc(walletLabel)} ¥${bal.toLocaleString()}。</p>
      <div class="m3127-dialogue-actions">
        <button type="button" id="n2ConversationBack" class="btn-jade">${returnToOrigin?esc(backLabel):'回到交谈'}</button>
        ${!pv.allUnlocked?`<button type="button" id="n2ForceConfessAll" class="btn-primary"><span>强制坦白全部</span><small>¥${forceAllCost.toLocaleString()}</small></button>`:''}
      </div>
      <details class="n2-words" id="n2PrivacyPanel" ${!folds||folds.privacyOpen?'open':''}><summary>深入打探隐私与强制坦白（${pv.items.filter(i=>i.unlocked).length}/${pv.items.length} 已解锁）</summary>
        <p class="item-desc m3127-privacy-intro">熟悉度达标可免费打探。付费不受熟悉度限制，结果仍同步至档案。</p>
        <div class="m3127-privacy-grid">${pv.items.map(item=>{
          const [title,detail]=compactPrivacy[item.id]||[item.label,''];
          return `<article class="county-plan m3127-privacy-card"><div class="m3127-offer-head"><strong>${esc(title)}</strong>
            ${item.unlocked?'<small class="m3127-offer-status">已坦白</small>':''}</div>
            ${item.unlocked?compactFields(item.lines):`<p class="item-desc m3127-offer-note">${esc(detail)}</p><div class="m3127-dialogue-actions">
              <button class="btn-subtle" type="button" data-n2-probe="${item.id}" ${item.canFree?'':'disabled'}><span>免费打探</span><small>熟悉度 ${item.threshold}</small></button>
              <button class="btn-primary" type="button" data-n2-force="${item.id}"><span>付费强制坦白</span><small>¥${item.cost}</small></button>
            </div>`}</article>`;
        }).join('')}</div>
      </details>
      <details class="n2-words" id="n2VoluntaryDisclosure" ${folds?.voluntaryOpen?'open':''}><summary>自愿分享与坦白来信</summary>
      ${folds?.showFeedbackInDisclosure?feedbackHtml:''}
      <h3>向对方询问私密资料</h3>
      ${v.requests.filter(item=>item.kind!=='preference').map(item=>`<article class="county-plan"><strong>${item.label}</strong>
       ${item.status==='accepted'?(item.snapshot?`<p>对方此前同意分享：</p>${snapshots(item.snapshot)}`:'<p>目前不显示该快照。</p>'):item.status==='declined'?'<p>对方已拒绝。</p>':
        item.status==='pending'?'<p>等待对方决定。</p>':
        `<button class="btn-subtle" type="button" data-n2-disclosure="${item.kind}" ${item.reason?'disabled':''}>发送自愿披露请求</button>${item.reason?`<p class="item-desc">${esc(item.reason)}</p>`:''}`}</article>`).join('')}
      <h3>主动坦白自己的资料</h3>
      <p class="item-desc">只选想分享的一项。仅当前对话对象同意听取后可见。</p>
      ${!v.offers.length?'<p class="item-desc">目前没有可坦白的记录。</p>':''}
      ${offerGroups.filter(([,kinds])=>v.offers.some(item=>kinds.includes(item.kind))).map(([group,kinds])=>`<section class="m3120-disclosure-group" aria-label="${group}"><h4>${group}</h4>
        ${v.offers.filter(item=>kinds.includes(item.kind)).map(item=>`<article class="county-plan" data-m3120-offer="${item.kind}">
        <div class="m3127-offer-head">${item.status?`<strong>${item.label}</strong><small class="m3127-offer-status">${{pending:'待对方答复',accepted:'已同意听取',declined:'未同意听取'}[item.status]||''}</small>`:item.ready?
          `<label class="m3127-offer-check"><input type="checkbox" data-m3120-confirm aria-label="自愿分享${item.label}" ${item.reason?'disabled':''}><strong>${item.label}</strong></label>
          <button class="btn-subtle" type="button" data-n2-confess="${item.kind}" disabled>提出坦白</button>`:`<strong>${item.label}</strong>`}</div>
        ${item.ready&&(offerHints[item.kind]||(!item.status&&item.reason))?`<p class="item-desc m3127-offer-note">${esc(!item.status&&item.reason?item.reason:offerHints[item.kind])}</p>`:''}
        ${item.reply?`<p>${esc(item.reply)}</p>`:''}
        ${item.snapshot?`<p>对方主动分享给你的资料：</p>${snapshots(item.snapshot)}`:item.receivedStatus==='pending'?'<p>对方提出主动坦白，请到资料来信决定是否听取。</p>':''}</article>`).join('')}</section>`).join('')}
      </details>
      <div class="county-choices"><button class="btn-subtle" type="button" id="n2ConversationMail">我的资料来信</button>
      <button class="btn-primary" type="button" id="n2ConversationClose">关闭</button></div></div></section>`,'n2-dialogue-sheet');
    const pane=document.getElementById('n2Conversation');
    talk.mount(ui,pane,null,returnToOrigin);
    const sheet=document.getElementById('modalSheet');
    if(folds){
      sheet.scrollTop=folds.scrollTop;
      if(folds.showFeedbackInDisclosure)
        pane.querySelector('#n2ConversationFeedback')?.scrollIntoView({block:'nearest'});
    }
    const run=(fn,showFeedbackInDisclosure=false)=>{
      if(N()?.actor()?.id!==who||!pane.isConnected)return;
      const nextFolds={
        privacyOpen:pane.querySelector('#n2PrivacyPanel').open,
        voluntaryOpen:pane.querySelector('#n2VoluntaryDisclosure').open,
        scrollTop:sheet.scrollTop,
        showFeedbackInDisclosure
      };
      const out=fn();
      if(out.ok)ui.renderAll();
      open(ui,p,out.msg,nextFolds,navigation);
    };
    pane.querySelector('#n2ConversationBack').onclick=returnToOrigin||(()=>{if(N()?.actor()?.id===who)N().contact(ui,p);});
    pane.querySelector('#n2ForceConfessAll')?.addEventListener('click',()=>run(()=>forceConfess(p.id,'all')));
    pane.querySelectorAll('[data-n2-probe]').forEach(btn=>btn.onclick=()=>run(()=>probePrivacy(p.id,btn.dataset.n2Probe)));
    pane.querySelectorAll('[data-n2-force]').forEach(btn=>btn.onclick=()=>run(()=>forceConfess(p.id,btn.dataset.n2Force)));
    pane.querySelectorAll('[data-n2-topic]').forEach(btn=>btn.onclick=()=>run(()=>interact(p.id,btn.dataset.n2Topic)));
    pane.querySelectorAll('[data-n2-disclosure]').forEach(btn=>btn.onclick=()=>run(()=>request(p.id,btn.dataset.n2Disclosure),btn.dataset.n2Disclosure!=='preference'));
    pane.querySelector('#m3118ForcePreference')?.addEventListener('click',()=>run(()=>forcePreference(p.id,{source:walletSource})));
    const replyCheck=pane.querySelector('#m3118ReplyHere'),replyChoices=pane.querySelector('#m3118ReplyChoices');
    replyCheck?.addEventListener('change',()=>{replyChoices.hidden=!replyCheck.checked;});
    replyChoices?.querySelectorAll('[data-m3118-reply]').forEach(btn=>btn.onclick=()=>{
      if(replyCheck.checked)run(()=>replyPreferenceHere(p.id,btn.dataset.m3118Reply==='yes'));
    });
    pane.querySelectorAll('[data-m3120-offer]').forEach(card=>{
      const check=card.querySelector('[data-m3120-confirm]'),btn=card.querySelector('[data-n2-confess]');
      if(!check||!btn)return;
      check.addEventListener('change',()=>{btn.disabled=check.disabled||!check.checked;});
      btn.onclick=()=>run(()=>offer(p.id,btn.dataset.n2Confess,{confirmed:check.checked}),true);
    });
    pane.querySelector('#n2ConversationMail').onclick=()=>{if(N()?.actor()?.id===who)mail(ui);};
    pane.querySelector('#n2ConversationClose').onclick=()=>ui.closeModal();
  }
  function mail(ui,feedback='',onBack,draft={}){
    const a=N()?.actor();if(!adult(a))return;
    const archived=draft.archived===true;
    const scoped=(list,isInbox)=>{
      const pending=list.filter(r=>r.status==='pending'),complete=list.filter(r=>r.status!=='pending');
      const inScope=archived?complete.slice(recentMailLimit):[...pending,...complete.slice(0,recentMailLimit)];
      const total=inScope.length,pages=Math.max(1,Math.ceil(total/mailPageSize)),dir=isInbox?'in':'out';
      const page=Math.min(Math.max(1,Number(draft[dir])||1),pages);
      return {dir,page,pages,total,archiveCount:Math.max(0,complete.length-recentMailLimit),shown:inScope.slice((page-1)*mailPageSize,page*mailPageSize)};
    };
    const records=rows().filter(r=>r&&Object.hasOwn(fields,r.kind)).slice().reverse();
    const incoming=scoped(records.filter(r=>r.recipientId===a.id),true);
    const sent=scoped(records.filter(r=>r.senderId===a.id),false);
    const archiveCount=incoming.archiveCount+sent.archiveCount;
    const label={pending:'待答复',accepted:'已同意',declined:'已拒绝',expired:'统计变更，原分享已失效'};
    const head=(r,id,isOffer)=>`<div class="m3154-mail-meta"><strong>${esc(person(id)?.name||'已离开人物')}</strong>
      <span class="m3154-mail-badge ${r.status==='pending'?'is-pending':''}">${r.resolvedByPaid118?'已通过其他途径处理':
        r.answeredInConversation118?'同屏代答 · '+(label[r.status]||''):label[r.status]||''}</span></div>
      <p class="m3154-mail-subject"><span>${isOffer?'主动坦白':'询问'}</span> · ${fields[r.kind]}</p>`;
    const recordSnapshot=(r,otherId)=>{
      if(r.status!=='accepted')return null;
      if(r.kind==='experience')return r.direction==='offer'?r.snapshot:null;
      const other=person(otherId);
      return adult(other)&&mode()&&!window.FamilyLife?.related(E(),a.id,otherId)?r.snapshot:null;
    };
    const pager=box=>box.pages>1?`<nav class="m3170-pager" aria-label="${box.dir==='in'?'收到的来信':'发出的来信'}分页">
      <button class="btn-subtle" type="button" data-n2-mail-dir="${box.dir}" data-n2-mail-page="${box.page-1}" ${box.page===1?'disabled':''}>上一页</button>
      <span>第 ${box.page} / ${box.pages} 页</span>
      <button class="btn-subtle" type="button" data-n2-mail-dir="${box.dir}" data-n2-mail-page="${box.page+1}" ${box.page===box.pages?'disabled':''}>下一页</button></nav>`:'';
    ui.openModal(`<section id="n2DisclosureMail" class="n2-street-panel m3154-mail"><header class="n2-street-head n2-street-top m3154-mail-head">
      <div><h2 class="section-heading">资料来信</h2><p class="item-desc">${esc(a.name)} · 仅本人可见</p></div>
      <button class="btn-subtle" type="button" id="n2DisclosureClose">${onBack?'返回个人来信':'关闭'}</button></header>
      <div class="n2-street-body m3154-mail-body">
      <p class="item-desc">只有收件人同意后，才向指定接收者显示所选资料。不公开第三方姓名，也不持续更新。</p>
      ${archiveCount||archived?`<div class="m3154-mail-actions">
        <button class="btn-subtle" type="button" data-n2-mail-archive="no" aria-pressed="${!archived}">近期与待答复</button>
        <button class="btn-subtle" type="button" data-n2-mail-archive="yes" aria-pressed="${archived}">历史归档（${archiveCount}）</button></div>
        <p class="item-desc">每一方向保留最近 ${recentMailLimit} 封已处理来信在近期，较早的自动归档；待答复的不会被归档。</p>`:''}
      <p id="n2DisclosureFeedback" tabindex="-1" role="status" ${feedback?'':'hidden'}>${esc(feedback)}</p>
      <section class="m3154-mail-group"><h3>收到的来信 <small>${incoming.total}</small></h3>${incoming.shown.map(r=>{
        const isOffer=r.direction==='offer';
        return `<article class="m3154-mail-card">${head(r,r.senderId,isOffer)}
        ${r.status==='accepted'&&replyLabel(r)?`<p>本次回应：${r.experienceReaction.forgiven?'愿意原谅。':'暂未原谅。'}</p>`:''}
        ${r.status==='pending'?`<div class="m3154-mail-actions"><button type="button" class="btn-jade" data-n2-reply="${esc(r.id)}" data-n2-answer="yes">${isOffer?'我愿意听取':'我自愿披露'}</button>
        <button type="button" class="btn-subtle" data-n2-reply="${esc(r.id)}" data-n2-answer="no">${isOffer?'不听取':'不披露'}</button></div>`:isOffer?snapshots(recordSnapshot(r,r.senderId)):''}</article>`;
      }).join('')||'<p class="item-desc">这里没有收到的来信。</p>'}${pager(incoming)}</section>
      <section class="m3154-mail-group"><h3>发出的来信 <small>${sent.total}</small></h3>${sent.shown.map(r=>{
        const isOffer=r.direction==='offer';
        return `<article class="m3154-mail-card">${head(r,r.recipientId,isOffer)}
          ${!isOffer?snapshots(recordSnapshot(r,r.recipientId)):''}${replyLabel(r)?`<p>${esc(replyLabel(r))}</p>`:''}</article>`;
      }).join('')||'<p class="item-desc">这里没有发出的来信。</p>'}${pager(sent)}</section>
      </div></section>`,'n2-street-modal');
    const pane=document.getElementById('n2DisclosureMail');
    const current=()=>pane.isConnected&&N()?.actor()?.id===a.id;
    pane.querySelectorAll('[data-n2-reply]').forEach(btn=>btn.onclick=()=>{
      if(!current())return;
      const result=respond(btn.dataset.n2Reply,btn.dataset.n2Answer==='yes');
      if(result.ok)ui.renderAll();
      mail(ui,result.msg,onBack,draft);
      document.getElementById('n2DisclosureFeedback')?.focus();
    });
    pane.querySelectorAll('[data-n2-mail-page]').forEach(btn=>btn.onclick=()=>{
      if(current())mail(ui,'',onBack,{...draft,[btn.dataset.n2MailDir]:Number(btn.dataset.n2MailPage)});
    });
    pane.querySelectorAll('[data-n2-mail-archive]').forEach(btn=>btn.onclick=()=>{
      if(current())mail(ui,'',onBack,{archived:btn.dataset.n2MailArchive==='yes'});
    });
    pane.querySelector('#n2DisclosureClose').onclick=()=>onBack?onBack():ui.closeModal();
  }
  window.N2Conversation={open,mail,unread,view,interact,request,offer,respond,privacyView,probePrivacy,forceConfess,preferenceCard,learnedPreference,replyPreferenceHere,forcePreference};
})();
