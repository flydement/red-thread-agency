'use strict';

(function(){
  const cost=500, unlimitedRuns=new WeakMap();
  const today=eng=>Number.isSafeInteger(eng?.state?.day)&&eng.state.day>0?eng.state.day:null;
  const todaySandbox=eng=>eng.isSandbox?.()&&today(eng)!==null&&eng.state.sandboxPressureMode?.todayDay===today(eng);
  const unlimited=eng=>Boolean(eng?.state&&eng.isSandbox?.()&&unlimitedRuns.has(eng.state));
  const sandbox=eng=>todaySandbox(eng)||unlimited(eng);
  const savedMoney=eng=>unlimitedRuns.has(eng.state)?unlimitedRuns.get(eng.state):eng.state.money;
  const current=eng=>today(eng)!==null&&eng.state.todayPressureRelief?.day===today(eng)&&
    Array.isArray(eng.state.todayPressureRelief?.ids)?eng.state.todayPressureRelief.ids:[];
  const active=(eng,person)=>Boolean(person?.id&&(sandbox(eng)||current(eng).includes(person.id)));
  const blocked=(eng,person)=>Boolean(person?.countyHouseholdPressure&&!active(eng,person));
  const available=(eng,person)=>Number.isFinite(person?.age)&&person.age>=18&&typeof person.id==='string'&&person.id&&
    !person.dead&&!person.deceased&&!person.arrested&&!['dead','deceased','arrested','archived','ordained'].includes(person.status)&&
    !window.MonasticLife?.isUnavailable?.(eng,person.id);
  function pay(eng,id,opts={}){
    if(today(eng)===null)return {ok:false,msg:'游戏日期无效，未扣费。'};
    const target=eng.findCharacterTarget(id,opts),person=target?.char;
    if(!available(eng,person)||person.id!==id||(target.isMarried&&eng.isMarriageArchived(target.marriage)))
      return {ok:false,msg:'只能以当前可操作的成年人物身份开启今日抗压。'};
    if(sandbox(eng))return {ok:false,msg:'沙盒今日无压力已开启，不用重复付费。'};
    if(current(eng).includes(id))return {ok:false,msg:'这位人物今天已开启抗压，没有重复扣费。'};
    if(!person.countyHouseholdPressure)return {ok:false,msg:'这位人物目前没有外部压力，不用付费。'};
    if(!Number.isFinite(eng.state.money)||eng.state.money<cost)return {ok:false,msg:'需要 ¥500 游戏币，余额不足，未扣费。'};
    eng.state.money-=cost;
    const stats=eng.state.stats ||= {};
    stats.totalExpense=(Number(stats.totalExpense)||0)+cost;
    eng.state.todayPressureRelief={day:today(eng),ids:[...current(eng),id]};
    eng.saveGame();
    return {ok:true,msg:'已支付 ¥500。本人今天的外部压力限制已解除，次日自动恢复原有规则。'};
  }
  function toggleSandbox(eng){
    if(today(eng)===null||!eng.canUseSandboxTools?.())return {ok:false,msg:'请先开启沙盒工具。'};
    const was=todaySandbox(eng);
    const mode=eng.state.sandboxPressureMode ||= {};
    if(was)delete mode.todayDay;
    else mode.todayDay=today(eng);
    eng.saveGame();
    return {ok:true,msg:was?'已关闭全城今日无压力。个人已付费的今日抗压仍然有效。':
      '已开启全城今日无压力，当天有效，不改写人物意愿或关系状态。'};
  }
  function toggleUnlimited(eng){
    if(!eng.isSandbox?.()||!eng.state)return {ok:false,msg:'此模式只能在独立测试沙盒中开启。'};
    const s=eng.state;
    const mode=s.sandboxPressureMode ||= {};
    if(unlimitedRuns.has(s)){
      const original=unlimitedRuns.get(s);
      Object.defineProperty(s,'money',{value:original,writable:true,enumerable:true,configurable:true});
      unlimitedRuns.delete(s);
      delete mode.unlimited;
      eng.saveGame();
      return {ok:true,msg:'已退出无压／无限经费测试模式，恢复原测试档余额。'};
    }
    mode.unlimited=true;
    hydrate(eng);
    eng.saveGame();
    return {ok:true,msg:'已开启无压／无限经费测试模式。设置保存在测试档，不会覆盖原余额。'};
  }
  function hydrate(eng){
    const s=eng.state;
    if(!eng.isSandbox()||s.sandboxPressureMode?.unlimited!==true||unlimitedRuns.has(s))return;
    unlimitedRuns.set(s,s.money);
    Object.defineProperty(s,'money',{get:()=>1_000_000_000,set:()=>{},enumerable:true,configurable:true});
  }
  window.TodayPressure={cost,sandbox,todaySandbox,unlimited,savedMoney,active,blocked,available,pay,toggleSandbox,toggleUnlimited,hydrate};
})();
