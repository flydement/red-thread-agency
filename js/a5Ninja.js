'use strict';
// A5.62 私有属性「超强忍者」：过夜后，精力、健康、整洁、特殊状态全部恢复，前一天掉下去的能力值也补回来。
// 只恢复身体和能力，不改关系、金钱、经历次数和怀孕；能力值只补不减。
(() => {
  const NAME='超强忍者',STATS=['charm','flirt','appeal','lifeSkill','socialSkill','patience'];
  const has=p=>Array.isArray(p?.unspokenSecrets)&&p.unspokenSecrets.some(x=>(typeof x==='string'?x:x?.text)===NAME);
  const take=o=>Object.fromEntries(STATS.filter(k=>Number.isFinite(o?.[k])).map(k=>[k,o[k]]));
  const lift=(o,old)=>{if(o&&old&&typeof old==='object')for(const k of STATS)if(Number.isFinite(old[k])&&old[k]>=0&&old[k]<=1e4&&Number.isFinite(o[k])&&o[k]<old[k])o[k]=old[k];};
  const note=(e,id,p,copies)=>{p.a5Ninja={day:e.state.day,own:take(p),body:take(copies[0])};};
  function recover(e,id,p,copies){
    const old=p.a5Ninja;
    if(p.health174)window.M3174ProfileHealth.restoreFull(p);
    // 消除累计损耗，保留已培养的基础值、装备和经历，不凭空增加基础值。
    const wear=e.state.m36Experience?.['p:'+id]?.bodyWear115;
    if(typeof wear==='string'&&/^\d+$/.test(wear))p.bodyCare={...p.bodyCare,wearAtRestore115:wear};
    window.N2.setEnergy(id,window.N2.energyCap(id));p.energyDay=e.state.day;
    lift(p,old?.own);for(const c of copies)lift(c,old?.body);
    note(e,id,p,copies);
  }
  function rest(e,id){
    const p=e.state.n2?.profiles?.['p:'+id];
    if(!has(p)||window.N2.actor()?.id!==id||p.ninjaRest===e.state.day)return {ok:false,msg:'今天不能再休息了。'};
    return window.M3VenueInvites.saveAction(e,()=>{
      recover(e,id,p,window.FamilyLife.roster(e).get(id)||[]);
      p.ninjaRest=e.state.day;
      return {ok:true,msg:'休息完成，身体损耗、精力、健康和整洁已恢复。'};
    },'保存失败，未消耗休息次数。');
  }
  function dawn(e){
    window.A5County?.dawn(e);
    const rows=Object.entries(e.state.n2?.profiles||{}).filter(([k,p])=>k.startsWith('p:')&&has(p));if(!rows.length)return 0;
    const roster=window.FamilyLife.roster(e);
    for(const [k,p] of rows){
      const id=k.slice(2),copies=roster.get(id)||[],old=p.a5Ninja;if(old?.day===e.state.day)continue;
      recover(e,id,p,copies);
    }
    return rows.length;
  }
  // 添加属性时先记下当天的能力值，第一晚就能恢复。
  function learn(e,id){const p=e.state.n2?.profiles?.['p:'+id];if(has(p)&&!p.a5Ninja)note(e,id,p,window.FamilyLife.roster(e).get(id)||[]);else if(p&&!has(p))delete p.a5Ninja;}
  window.A5Ninja=Object.freeze({NAME,has,dawn,learn,rest});
})();
