'use strict';
(()=>{
  const labels=Object.freeze({all:'全部',local:'国人',black:'黑人',white:'白人',southeast:'东南亚人',japan:'日本人',korea:'韩国人',india:'印度人'});
  const options=Object.freeze(Object.entries(labels).map(([id,label])=>Object.freeze({id,label})));
  const adult=p=>Boolean(p?.id&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&!['archived','dead','deceased','arrested','ordained'].includes(p.status));
  const get=p=>Object.hasOwn(labels,p?.backgroundPreference)?p.backgroundPreference:'all';
  const southeast=new Set(['马来西亚','新加坡','泰国','越南','印度尼西亚','印尼','菲律宾','缅甸','柬埔寨','老挝','文莱','东帝汶']);
  function matches(viewer,target){
    if(!adult(viewer)||!adult(target)||viewer.id===target.id)return false;
    switch(get(viewer)){
      case 'local':return target.nationality==='中国'||target.nationality==='本地'||(target.isForeign!==true&&target.ethnicityTag==='本地');
      case 'japan':return target.nationality==='日本';
      case 'korea':return target.nationality==='韩国';
      case 'india':return target.nationality==='印度'||target.ethnicityTag==='印度人';
      case 'southeast':return target.ethnicityTag==='东南亚'||southeast.has(target.nationality);
      case 'black':return target.ethnicityTag==='黑人';
      case 'white':return target.ethnicityTag==='白人';
      default:return false;
    }
  }
  const secretBonus=(viewer,target)=>adult(viewer)&&adult(target)&&viewer.id!==target.id?(window.GameEngine?.evaluateUnspokenSecretBonus?.(viewer,target,'chat')||{chat:0,chance:0}):{chat:0,chance:0};
  const bonus=(viewer,target)=>(matches(viewer,target)?3:0)+(secretBonus(viewer,target).chat||0);
  const pair=(a,b)=>Math.max(bonus(a,b),bonus(b,a));
  const chance=(viewer,target)=>.02*(matches(viewer,target)?3:0)+(secretBonus(viewer,target).chance||0);
  function set(eng,person,value){
    if(!eng?.state||!adult(person)||!Object.hasOwn(labels,value))return {ok:false,msg:'只能为当前成年人物保存有效偏好。'};
    const others=window.FamilyLife.roster(eng).get(person.id)||[];
    if(!others.includes(person))return {ok:false,msg:'此人物已不在当前名单中，未保存。'};
    for(const p of others)p.backgroundPreference=value;
    eng.saveGame();
    return {ok:true,msg:`已保存：${labels[value]}。只影响后续互动，不会改写已有关系。`};
  }
  function markup(ui,person){
    return `<label class="n2-label">人种与地区偏好
      <select class="profile-career-select" data-background-pref>${options.map(({id,label})=>
        `<option value="${id}" ${get(person)===id?'selected':''}>${label}</option>`).join('')}</select></label>
      <p class="item-desc">「全部」不额外加成。命中偏好时，交流增益更高，部分邀请更容易被接受；不会跳过拒绝或原有条件。</p>`;
  }
  window.RelationshipBackground={options,get,set,matches,bonus,pair,chance,markup};
})();
