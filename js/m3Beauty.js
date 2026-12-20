'use strict';
(function(){
  const E=()=>window.GameEngine,N=()=>window.N2,B=()=>window.M3Body;
  const labels=Object.freeze({charm:'魅力',appeal:'性感值',flirt:'风骚值'});
  const catalog=Object.freeze([
    {key:'photon',name:'光子嫩肤',icon:'✧',part:'head',price:450,body:25,stats:{charm:4},desc:'提升头部外观护理评分。'},
    {key:'contour',name:'胸部增大',icon:'◇',part:'chest',price:1200,body:45,stats:{appeal:6},desc:'提升胸部外观护理评分。'},
    {key:'laser',name:'激光脱毛',icon:'✦',part:'legs',price:600,body:30,stats:{},desc:'提升腿部外观护理评分，不改其他属性。'},
    {key:'personal',name:'私处美容',icon:'❀',part:'pelvis',price:950,body:35,stats:{appeal:2,flirt:4},desc:'提升私密部位外观护理评分。'}
  ].map(row=>Object.freeze({...row,stats:Object.freeze(row.stats)})));
  const byKey=new Map(catalog.map(row=>[row.key,row]));
  const fail=msg=>({ok:false,msg});
  function eligible(p){
    return Boolean(p&&Number.isFinite(p.age)&&p.age>=18&&N().playable(p)&&!N().isNearDeath(p.id));
  }
  function preview(actor,key){
    const row=byKey.get(key);
    if(!row||!eligible(actor)||N().actor()?.id!==actor.id)return fail('仅当前可行动的成年角色可办理。');
    const p=N().profile(actor.id);
    const body=Math.max(0,Math.min(row.body,B().MAX-B().score(actor.id)));
    const stats=Object.entries(row.stats).map(([key,n])=>({key,label:labels[key],gain:Math.max(0,Math.min(n,100-p[key]))}));
    const hasChange=body>0||stats.some(s=>s.gain>0);
    return {ok:true,body,stats,hasChange,row};
  }
  function buy(actorId,key,source){
    const model=N(),e=E(),actor=model.actor();
    if(!actor||actor.id!==actorId||source!==model.walletMode(actorId))return fail('主角或付款钱包已切换，请返回重新确认。');
    const q=preview(actor,key);
    if(!q.ok)return q;
    if(!q.hasChange)return fail('该项目涉及的属性都已到上限，未扣款。');
    const profile=model.profile(actorId);
    const copies=window.FamilyLife.roster(e).get(actorId)||[actor];
    if(!model.pay(q.row.price,actorId,{source}))return fail('当前钱包余额不足，未扣款。');
    const stats=q.stats.filter(s=>s.gain>0);
    for(const s of stats){
      profile[s.key]+=s.gain;
      for(const p of copies)p[s.key]=profile[s.key];
    }
    B().recordService(actorId,q.row,q.body,stats);
    model.save();
    return {ok:true,msg:'已完成「'+q.row.name+'」，支付 '+q.row.price.toLocaleString('zh-CN',{style:'currency',currency:'CNY',maximumFractionDigits:0})+'。'+
      ['身体值 +'+q.body,...stats.map(s=>s.label+' +'+s.gain)].join('、')+'。'};
  }
  window.M3Beauty=Object.freeze({catalog,preview,buy});
})();
