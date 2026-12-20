'use strict';

(function(){
  const topics={
    checkin:{label:'听听彼此今天过得怎样',bond:4,compat:1,trust:2,text:'两人轮流讲完了今天最累的一件事，没有打断彼此。'},
    repair:{label:'谈一件可以一起改的小事',bond:3,compat:4,trust:1,text:'没有翻旧账，两人各挑了一件自己愿意改变的小事。'},
    boundaries:{label:'说清私人空间与相处边界',bond:2,compat:3,trust:4,text:'双方说清希望怎样被关心，也约定任何一方都可以随时说停。'}
  };
  const reliefCost=10000, reliefIntent=new WeakMap();
  const pressured=(eng,person)=>window.TodayPressure?.blocked(eng,person)??Boolean(person.countyHouseholdPressure);
  const keyOf=pair=>JSON.stringify([pair.male.id,pair.female.id].sort());
  const has=(pair,id)=>pair?.male?.id===id||pair?.female?.id===id;
  function view(eng,id){
    if(window.CountyChronicle.data(eng.state).adults!==true)return null;
    const s=eng.state, married=(s.marriages||[]).find(m=>m&&!eng.isMarriageArchived(m)&&has(m,id));
    const pair=married||(s.dating||[]).find(p=>has(p,id));
    if(!pair||pair.male.id===pair.female.id||![pair.male,pair.female].every(p=>window.PrivateHistory.adult(p)&&!p.dead&&!p.deceased&&!p.arrested&&
      !['dead','deceased','arrested','archived','ordained'].includes(p.status)&&!window.MonasticLife?.isUnavailable?.(eng,p.id)))return null;
    const key=keyOf(pair);
    const topic=pair.privateDaily?.day===s.day&&(!pair.privateDaily.pairKey||pair.privateDaily.pairKey===key)?pair.privateDaily:null;
    const member=[pair.male,pair.female].find(p=>p.id===id);
    const partner=member===pair.male?pair.female:pair.male;
    const people=[member,partner];
    const pending=reliefIntent.get(pair);
    const reliefIds=pending?.day===s.day&&pending.key===key?pending.ids:[];
    const legacyCompleted=topic?.intimacyRecorded===true&&!Number.isSafeInteger(topic.m375Count);
    const choices=people.filter(p=>pressured(eng,p)?reliefIds.includes(p.id):
      !legacyCompleted&&Array.isArray(topic?.confirmedIds)&&topic.confirmedIds.includes(p.id)).map(p=>p.id);
    const until=window.M3PartnerInvites?.spaceUntil(pair,eng.state.day);
    const reason=until?'双方约定的留白期仍在生效，第 '+until+' 天恢复亲密安排。':pair.forced?'受压伴侣安排不能登记亲密经历。':
      window.FamilyLife?.related?.(eng,member.id,partner.id)?'存在亲缘限制，不能登记亲密经历。':
      (people.some(p=>p.privateDailyIntimacyPreference===false)||
        (married&&['male','female'].some(role=>pair.spouseIntimacyPrefs?.[role]==='no')))?'有一方明确不同意，不能登记亲密经历。':'';
    return {pair,member,partner,married:Boolean(married),done:Boolean(topic),confirmedIds:choices,
      reliefCost,reliefIds:people.filter(p=>pressured(eng,p)).map(p=>p.id),pendingReliefIds:people.filter(p=>pressured(eng,p)&&reliefIds.includes(p.id)).map(p=>p.id),
      completedCount:Number.isSafeInteger(topic?.m375Count)&&topic.m375Count>=0?topic.m375Count:Number(Boolean(topic?.intimacyRecorded)),recorded:people.every(p=>p.intimacyConfirmed===true),reason,lastText:topic?.lastText||''};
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
    pair.privateDaily={day:eng.state.day,pairKey:keyOf(pair),lastText:t.text,confirmedIds:[],intimacyRecorded:false};
    eng.saveGame();
    return {ok:true,msg:t.text+' 伴侣关系有所改善，不记台账次数。'};
  }
  function decide(eng,ownerId,actorId,willing,{selfRelief=false}={}){
    const ctx=view(eng,ownerId);
    const personalId=window.N2?.actor?.()?.id;
    if(personalId&&personalId!==actorId)return {ok:false,msg:'请用本人身份确认，不能替另一方确认。'};
    if(!ctx?.done||typeof willing!=='boolean'||!has(ctx.pair,actorId))
      return {ok:false,msg:'需先完成今天和现任伴侣的沟通，由双方各自确认。'};
    if(ctx.reason)return {ok:false,msg:ctx.reason};
    const info=ctx.pair.privateDaily;
    const energy=window.PrivateHistory.energyQuote([ctx.member,ctx.partner]);
    if(willing&&energy.reason)return {ok:false,msg:energy.reason};
    const needsRelief=ctx.reliefIds.includes(actorId);
    if(willing&&needsRelief&&!selfRelief)return {ok:false,msg:'这位人物需自己选择先处理外部压力，再确认自己的意愿。'};
    if(willing&&needsRelief&&!(Number(eng.state.money)>=reliefCost))return {ok:false,msg:'游戏资金不足，处理本人的外部压力需 ¥10,000。'};
    const free=new Set(ctx.confirmedIds.filter(id=>!ctx.reliefIds.includes(id)));
    const relief=new Set(ctx.pendingReliefIds);
    free.delete(actorId);
    relief.delete(actorId);
    if(willing)(needsRelief?relief:free).add(actorId);
    const ids=new Set([...free,...relief]);
    if(ids.has(ctx.member.id)&&ids.has(ctx.partner.id)){
      const cost=relief.size*reliefCost;
      if(cost&&!(Number(eng.state.money)>=cost))return {ok:false,msg:`游戏资金不足：双方本次共需 ¥${cost.toLocaleString('zh-CN')}，未扣款、未登记。`};
      if(!window.PrivateHistory.record(eng,ctx.pair,{activity:ctx.married?'spouse':'dating'}))return {ok:false,msg:'当前不能登记亲密经历。'};
      if(cost){
        eng.state.money=Number(eng.state.money)-cost;
        eng.state.stats ||= {};
        eng.state.stats.totalExpense=(Number(eng.state.stats.totalExpense)||0)+cost;
      }
      const energyNote=window.PrivateHistory.chargeEnergy(energy);
      info.confirmedIds=[];
      info.intimacyRecorded=true;
      info.m375Count=Math.min(Number.MAX_SAFE_INTEGER,ctx.completedCount+1);
      ctx.pair.m34LastIntimacyDay=eng.state.day;
      if(ctx.married)window.SpouseIntimacy.credit(eng,ctx.pair);
      reliefIntent.delete(ctx.pair);
      eng.saveGame();
      return {ok:true,msg:'双方已分别同意，亲密经历已记入两人的私密档案。'+
        (ctx.married?'夫妻恩爱次数 +1，不计入私密伴侣台账。':'不计台账次数。')+
        (cost?`本次处理个人外部压力共扣 ¥${cost.toLocaleString('zh-CN')} 游戏币。`:'')+energyNote};
    }
    const legacyCompleted=info.intimacyRecorded===true&&!Number.isSafeInteger(info.m375Count);
    if(legacyCompleted)info.m375Count=ctx.completedCount;
    const before=Array.isArray(info.confirmedIds)?info.confirmedIds:[];
    info.confirmedIds=[...free];
    if(relief.size)reliefIntent.set(ctx.pair,{day:eng.state.day,key:keyOf(ctx.pair),ids:[...relief]});else reliefIntent.delete(ctx.pair);
    if(legacyCompleted||before.length!==free.size||before.some(id=>!free.has(id)))eng.saveGame();
    return {ok:true,msg:willing?(needsRelief?'仅记录这位人物的临时意愿。对方仍可拒绝，双方确认前不会扣款。':'已记录这一方的同意，另一方仍可拒绝。'):'已撤回这一方的同意，未登记亲密经历。'};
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
  const clearRelief=pair=>Boolean(pair&&reliefIntent.delete(pair));
  window.PrivatePartnerDaily={topics,view,talk,decide,awkward,clearRelief};
})();
