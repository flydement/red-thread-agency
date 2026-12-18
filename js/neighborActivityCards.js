'use strict';

(function(){
  const cards=Object.freeze([
    {id:'neighborhood_walk',label:'沿河散步',description:'绕着河堤走一圈，互相推荐街角的小店。',cost:0,gain:6,cooldownDays:1,unlocksAt:30},
    {id:'neighborhood_library',label:'社区图书漂流',description:'各带一本到社区书架，交换书签和读书心得。',cost:0,gain:10,cooldownDays:3,unlocksAt:38},
    {id:'neighborhood_breakfast',label:'早市早餐',description:'在早市拼一桌，聊聊各自最怀念的家乡味道。',cost:35,gain:9,cooldownDays:1,unlocksAt:30},
    {id:'neighborhood_repair',label:'旧物修理工坊',description:'带一件旧物去修理摊，分头找零件，再一起把它修好。',cost:110,gain:17,cooldownDays:3,unlocksAt:46},
    {id:'neighborhood_volunteer',label:'周末社区志愿班',description:'结伴给社区市集布置路标，为摊主分发物资。',cost:0,gain:14,cooldownDays:7,unlocksAt:56},
    {id:'neighborhood_photo',label:'街区摄影小课',description:'一起学取景，各拍一张日常街景，在课堂结束后交换点评。',cost:220,gain:23,cooldownDays:5,unlocksAt:62}
  ].map(Object.freeze));
  const byId=new Map(cards.map(card=>[card.id,card]));
  const adult=p=>Number.isFinite(p?.age)&&p.age>=18;
  const dayOf=eng=>Number.isFinite(eng?.state?.day)?eng.state.day:0;
  const failure=msg=>({ok:false,msg});
  function context(eng,actorId,targetId){
    const snapshot=eng?.state&&window.NeighborAffairs?.snapshot?.(eng);
    if(!snapshot?.enabled)return {reason:'请先开启成年关系剧情。'};
    if(!actorId||!targetId||actorId===targetId)return {reason:'请选择两位来往中的成年友邻。'};
    const a=snapshot.people.find(p=>p.id===actorId), b=snapshot.people.find(p=>p.id===targetId);
    if(!adult(a)||!adult(b)||!a.married||!b.married||!a.familyId||!b.familyId||a.familyId===b.familyId)
      return {reason:'只可安排来自不同家庭的两位在婚成年人参加。'};
    if(window.FamilyLife?.related?.(eng,actorId,targetId))return {reason:'这两位有直接亲缘关系，不能安排友邻活动。'};
    const pair=snapshot.threads.findLast(t=>t.people?.length===2&&t.people.some(p=>p.id===actorId)&&t.people.some(p=>p.id===targetId));
    if(!pair)return {reason:'请先通过普通友邻来往建立联系。'};
    if(pair.status!=='neighbor'||pair.people.some(p=>!p.originalMarried))return {reason:'活动仅对仍在原家庭、处于普通友邻阶段的关系开放。'};
    const participants=pair.people.map(p=>eng.findCharacterTarget?.(p.id)?.char);
    if(participants.some(p=>p?.neighborActivityPreference===false))return {reason:'有一方明确拒绝参加友邻活动。'};
    const entry=eng.state.neighborAffairs?.find(row=>row?.id===pair.id);
    if(!entry)return {reason:'找不到当前的友邻关系。'};
    return {entry};
  }
  function view(eng,base,card){
    const affection=base.entry?Math.min(100,Number(base.entry.affection)||30):0;
    const last=base.entry?.activityDays?.[card.id];
    const remainingDays=Number.isFinite(last)?Math.max(0,last+card.cooldownDays-dayOf(eng)):0;
    const reason=base.reason||(affection>=100?'好感已达上限，不会扣费。':
      affection<card.unlocksAt?`好感达到 ${card.unlocksAt} 后解锁（当前 ${affection}）。`:
      remainingDays?`该组友邻还需等 ${remainingDays} 天才能再次安排。`:
      card.cost&&!(Number(eng.state.money)>=card.cost)?`游戏资金不足：需 ¥${card.cost}。`:'');
    return {...card,available:!reason,reason,remainingDays,affinity:affection,actualGain:Math.max(0,Math.min(card.gain,100-affection))};
  }
  function list(eng,actorId,targetId){
    const base=context(eng,actorId,targetId);
    return cards.map(card=>view(eng,base,card));
  }
  function option(eng,actorId,targetId,cardId){
    const card=byId.get(cardId);
    if(!card)return null;
    const base=context(eng,actorId,targetId), visible=view(eng,base,card);
    return {...visible,commit(entry){
      if(!visible.available||entry!==base.entry)return;
      entry.activityDays={...entry.activityDays,[card.id]:dayOf(eng)};
    }};
  }
  function act(eng,actorId,targetId,cardId){
    if(!byId.has(cardId))return failure('请选择一种友邻活动。');
    if(!window.NeighborAffairs?.interact)return failure('友邻活动暂不可用。');
    return window.NeighborAffairs.interact(eng,actorId,targetId,cardId);
  }
  window.NeighborActivityCards=Object.freeze({cards,list,act,option});
})();
