'use strict';
(function(){
  const E=()=>window.GameEngine,N=()=>window.N2,B=()=>window.M3Body;
  const labels=Object.freeze({charm:'魅力',appeal:'性感值',flirt:'风骚值'});
  const selfLabels=Object.freeze({record:'按原记录显示',hidden:'不公开自述',experienced:'自述有性经历',none:'自述无性经历'});
  const catalog=Object.freeze([
    {key:'photon',name:'光子嫩肤',icon:'✧',part:'head',price:450,body:25,stats:{charm:4},desc:'提升头部外观护理评分。'},
    {key:'contour',name:'胸部增大',icon:'◇',part:'chest',price:1200,body:45,stats:{appeal:6},desc:'提升胸部外观护理评分。'},
    {key:'laser',name:'激光脱毛',icon:'✦',part:'legs',price:600,body:30,stats:{},desc:'提升腿部外观护理评分，不改其他属性。'},
    {key:'personal',name:'私处美容',icon:'❀',part:'pelvis',price:950,body:35,stats:{appeal:2,flirt:4},desc:'提升私密部位外观护理评分。'},
    {key:'selfDescription',name:'处女膜修复',icon:'◇',part:'pelvis',price:5000,body:0,stats:{},selfDescription:true,
     desc:'仅限虚构游戏。办理后解锁「经历自述」；只改个人档案的自述展示，不修改真实记录、次数或属性。外观不能证明性经历。'}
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
    if(row.selfDescription){
      if(!window.CountyChronicle.data(E().state).adults)return fail('请先开启成人剧情。');
      if(p.m332SelfDescription?.unlocked===true)return fail('已解锁经历自述，可在本人的私密档案免费修改。');
      return {ok:true,body:0,stats:[],hasChange:true,row};
    }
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

    if(!model.pay(q.row.price,actorId,{source}))return fail('当前钱包余额不足，未扣款。');
    if(q.row.selfDescription){
      profile.m332SelfDescription={unlocked:true,choice:'record'};
      model.save();
      return {ok:true,msg:'已支付 ¥5,000 并解锁「经历自述」。只改变个人档案的自述显示，原有记录、次数及规则均未改变。'};
    }
    const copies=window.FamilyLife.roster(e).get(actorId)||[actor];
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
  function selfDescription(id){
    const actor=N().actor();
    if(actor?.id!==id||!(actor?.age>=18)||!N().playable(actor)||!window.CountyChronicle.data(E().state).adults)return null;
    const saved=E().state.n2?.profiles?.['p:'+id]?.m332SelfDescription;
    return saved?.unlocked===true?(Object.hasOwn(selfLabels,saved.choice)?saved.choice:'record'):null;
  }
  function updateSelfDescription(id,choice){
    if(!selfDescription(id)||!Object.hasOwn(selfLabels,choice))return fail('请用本人身份选择有效的经历自述。');
    N().profile(id).m332SelfDescription={unlocked:true,choice};
    N().save();
    return {ok:true,msg:'已保存经历自述。原有统计和规则未改动。'};
  }
  window.M3Beauty=Object.freeze({catalog,preview,buy,selfLabels,selfDescription,updateSelfDescription});
})();
