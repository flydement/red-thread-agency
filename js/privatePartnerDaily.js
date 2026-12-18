'use strict';

(function(){
  const topics={
    checkin:{label:'听听彼此今天过得怎样',bond:4,compat:1,trust:2,text:'两人轮流讲完了今天最累的一件事，没有打断彼此。'},
    repair:{label:'谈一件可以一起改的小事',bond:3,compat:4,trust:1,text:'没有翻旧账，两人各挑了一件自己愿意改变的小事。'},
    boundaries:{label:'说清私人空间与相处边界',bond:2,compat:3,trust:4,text:'双方说清希望怎样被关心，也约定任何一方都可以随时说停。'}
  };
  const has=(pair,id)=>pair?.male?.id===id||pair?.female?.id===id;
  function view(eng,id){
    if(window.CountyChronicle.data(eng.state).adults!==true)return null;
    const s=eng.state, married=(s.marriages||[]).find(m=>m&&!eng.isMarriageArchived(m)&&has(m,id));
    const pair=married||(s.dating||[]).find(p=>has(p,id));
    if(!pair||pair.male.id===pair.female.id||![pair.male,pair.female].every(p=>window.PrivateHistory.adult(p)&&!p.dead&&!p.deceased))return null;
    const topic=pair.privateDaily?.day===s.day?pair.privateDaily:null;
    const choices=topic?.confirmedIds||[];
    const member=[pair.male,pair.female].find(p=>p.id===id);
    const partner=member===pair.male?pair.female:pair.male;
    const reason=pair.forced||[member,partner].some(p=>p.countyHouseholdPressure)?'受压安排不能登记亲密经历。':
      [member,partner].some(p=>p.privateDailyIntimacyPreference===false)?'有一方不愿意，不能登记亲密经历。':'';
    return {pair,member,partner,married:Boolean(married),done:Boolean(topic),confirmedIds:choices,
      completed:Boolean(topic?.intimacyRecorded),recorded:[member,partner].every(p=>p.intimacyConfirmed===true),reason,lastText:topic?.lastText||''};
  }
  const clamp=n=>Math.min(100,Math.max(0,n));
  function talk(eng,id,key,{confirmed=false}={}){
    const ctx=view(eng,id),t=Object.hasOwn(topics,key)?topics[key]:null;
    if(!ctx||!t)return {ok:false,msg:'只有自己的当前成年伴侣可进行此项沟通。'};
    if(ctx.done)return {ok:false,msg:'今天已与这位伴侣沟通过，明天可以再聊。'};
    if(confirmed!==true||[ctx.member,ctx.partner].some(p=>p.privateDailyTalkPreference===false))
      return {ok:false,msg:'需要双方都愿意聊；不会改变关系或次数。'};
    const {pair}=ctx, stat=ctx.married?'satisfaction':'affection';
    pair[stat]=clamp((Number.isFinite(pair[stat])?pair[stat]:60)+t.bond);
    pair.compatibility=clamp((Number.isFinite(pair.compatibility)?pair.compatibility:60)+t.compat);
    for(const p of [ctx.member,ctx.partner])p.trust=clamp((Number.isFinite(p.trust)?p.trust:60)+t.trust);
    pair.privateDaily={day:eng.state.day,lastText:t.text,confirmedIds:[],intimacyRecorded:false};
    eng.saveGame();
    return {ok:true,msg:t.text+' 伴侣关系有所改善，不记台账次数。'};
  }
  function decide(eng,ownerId,actorId,willing){
    const ctx=view(eng,ownerId);
    if(!ctx?.done||typeof willing!=='boolean'||!has(ctx.pair,actorId))
      return {ok:false,msg:'需先完成今天和现任伴侣的沟通，由双方各自确认。'};
    if(ctx.completed||ctx.recorded)return {ok:false,msg:'双方已有亲密经历记录，无须重复登记。'};
    if(ctx.reason)return {ok:false,msg:ctx.reason};
    const info=ctx.pair.privateDaily;
    const ids=new Set(ctx.confirmedIds);
    if(willing)ids.add(actorId);else ids.delete(actorId);
    info.confirmedIds=[...ids];
    if(ids.has(ctx.member.id)&&ids.has(ctx.partner.id)){
      if(!window.PrivateHistory.record(eng,ctx.pair))return {ok:false,msg:'当前不能登记亲密经历。'};
      info.intimacyRecorded=true;eng.saveGame();
      return {ok:true,msg:'双方已分别同意，亲密经历已记入两人的私密档案。不计台账次数。'};
    }
    eng.saveGame();
    return {ok:true,msg:willing?'已记录这一方的同意，另一方仍可拒绝。':'已撤回这一方的同意，未登记亲密经历。'};
  }
  function awkward(eng,id,otherId,threadId){
    const ctx=view(eng,id);
    if(!ctx||ctx.partner.id!==otherId)return {ok:false,msg:'这不是当前伴侣，不触发尴尬沟通。'};
    const exists=window.PrivateCompanion.snapshot(eng,id).threads?.some(t=>t.id===threadId&&t.people.some(p=>p.id===otherId));
    if(!exists)return {ok:false,msg:'仅能处理已存在、且双方后来成为伴侣的台账记录。'};
    if(ctx.pair.privateCompanionAwkward===true)return {ok:false,msg:'这段关系已经处理过一次尴尬沟通，不会重复扣减。'};
    const stat=ctx.married?'satisfaction':'affection';
    const before=Number.isFinite(ctx.pair[stat])?ctx.pair[stat]:60;
    ctx.pair[stat]=Math.floor(clamp(before)/2);
    ctx.pair.privateCompanionAwkward=true;
    const text=`${ctx.member.name}与${ctx.partner.name}认出对方就是现任，聊到旧台账时气氛忽然冷了下来。`;
    ctx.pair.lastEventNote=text;
    eng.addEventLog('尴尬沟通',text,'crisis');
    eng.saveGame();
    return {ok:true,msg:`触发「尴尬沟通」。${ctx.married?'满意度':'感情度'}由 ${before} 降至 ${ctx.pair[stat]}；不计私密沟通次数。`};
  }
  window.PrivatePartnerDaily={topics,view,talk,decide,awkward};
})();
