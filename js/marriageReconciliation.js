'use strict';
(function(){
  const choices=Object.freeze({
    divorce:{label:'立刻离婚',cost:0},
    plain:{label:'普通挽留',cost:0,bonus:0},
    plead:{label:'恳求挽留',cost:0,bonus:.17},
    paid:{label:'付费挽留',cost:10000,bonus:.33}
  });
  const sources={anonymous:'匿名经历曝光',neighbor:'友邻秘密关系曝光',private:'私密沟通被发现',
    outside:'第三者关系曝光',radio:'八卦电台曝光',career:'争议职业告知或曝光'};
  const score=(value,fallback=55)=>Number.isFinite(value)?value:fallback;
  const adult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased);
  const active=(eng,m)=>Boolean(m?.id&&adult(m.male)&&adult(m.female)&&m.male.id!==m.female.id&&!eng.isMarriageArchived(m)&&
    eng.state.marriages.includes(m));
  const mode=p=>window.RelationshipDisclosure?.mode(p)||'auto';
  const pending=(eng,m)=>active(eng,m)&&m.exposureChoice?.partnerId&&
    [m.male.id,m.female.id].includes(m.exposureChoice.partnerId);
  const list=eng=>(eng.state.marriages||[]).filter(m=>pending(eng,m));
  const who=m=>m.male.id===m.exposureChoice.partnerId?m.male:m.female;
  function request(eng,m,partner,{kind,exposedRowId}={}){
    if(!active(eng,m)||![m.male.id,m.female.id].includes(partner?.id)||!Object.hasOwn(sources,kind))return false;
    if(mode(partner)==='easy'||kind!=='career'&&window.A5Pact?.free(eng,m))return false;
    if(!pending(eng,m)){
      m.exposureChoice={kind,partnerId:partner.id,day:eng.state.day,base:score(m.satisfaction),
        strict:mode(partner)==='strict',...(exposedRowId?{exposedRowId}:{})};
      eng.emit?.('toast',{type:'warn',text:'有一户夫妻因关系曝光面临离婚。请到「县城来信」选择如何处理。'});
    }else if(exposedRowId&&!m.exposureChoice.exposedRowId)m.exposureChoice.exposedRowId=exposedRowId;
    return true;
  }
  function challenge(m,key,eng=window.GameEngine){
    const c=m.exposureChoice,partner=who(m),preference=mode(partner);
    if(key==='divorce')return 0;
    if(c.strict||preference==='strict')return 0;
    const penalty={auto:0,normal:.04,strong:.14,very:.24}[preference]||0;
    const outside=c.kind==='outside'||(c.kind==='radio'&&c.exposedRowId&&
      m.outsideRelations?.some(row=>row?.id===c.exposedRowId&&!row.coerced));
    const bonus=outside&&eng?(window.HouseholdRelations?.harmonyChanceBonus?.(eng,m)||0):0;
    return Math.max(.04,Math.min(.86,.12+score(c.base)*.004-penalty+choices[key].bonus+bonus));
  }
  function resolve(eng,id,key,rng=Math.random,{personalId=null}={}){
    const m=list(eng).find(p=>p.id===id);
    if(!m||!Object.hasOwn(choices,key))return {ok:false,msg:'这项协商已处理，或已不适用。'};
    const pendingRecord=m.exposureChoice,partner=who(m),choice=choices[key];
    const requester=[m.male,m.female].find(p=>p.id!==partner.id);
    if(personalId!==null&&(window.N2?.actor()?.id!==personalId||!(personalId===requester?.id||(personalId===partner.id&&key==='divorce'))))return {ok:false,msg:'只能代表本人作出婚姻决定。'};
    if(key!=='divorce'&&challenge(m,key,eng)===0)return {ok:false,msg:'对方是精神洁癖，不接受任何挽留。未扣费。'};
    const balance=personalId===null?eng.state.money:window.N2.balance(personalId,'personal');
    if(choice.cost&&!(balance>=choice.cost))return {ok:false,msg:personalId===null?'游戏币不足，未提出付费挽留。':'个人钱包余额不足，未提出付费挽留。'};
    const stays=key!=='divorce'&&rng()<challenge(m,key,eng);
    delete m.exposureChoice;
    let msg;
    if(stays){
      m.satisfaction=Math.max(12,Math.min(44,score(m.satisfaction)-10));
      m.compatibility=Math.max(8,Math.min(46,score(m.compatibility)-10));
      for(const spouse of [m.male,m.female])spouse.trust=Math.max(0,Math.min(55,score(spouse.trust)-12));
      eng.ensureMarriagePatience?.(m);
      if(m.spousePatience)for(const role of ['male','female'])m.spousePatience[role]=Math.max(8,Math.min(48,score(m.spousePatience[role])-10));
      m.lastEventNote='暂缓离婚，但双方之间的信任仍严重受损。';
      msg='对方同意暂不离婚。婚姻保留，但满意度、契合度和信任明显下降。';
    }else{
      const result=eng.adviseDivorce(m.id,{exposedRowId:pendingRecord.exposedRowId});
      if(!result.ok){m.exposureChoice=pendingRecord;return result;}
      msg=key==='divorce'?'已办理离婚。':'对方没有接受挽留，婚姻已结束。';
    }
    if(choice.cost){
      if(personalId!==null)window.N2.pay(choice.cost,personalId,{source:'personal'});
      else{
        eng.state.money-=choice.cost;
        eng.state.stats ||= {};
        eng.state.stats.totalExpense=(Number(eng.state.stats.totalExpense)||0)+choice.cost;
      }
      msg+=personalId===null?' 已支出 ¥10,000 游戏币。':' 已从个人钱包支出 ¥10,000。';
    }
    eng.addEventLog?.('曝光后的家庭协商',msg,'crisis');
    eng.saveGame();
    return {ok:true,stays,separated:!stays,msg};
  }

  function markup(eng,escape){
    const rows=list(eng);
    if(!rows.length)return '';
    return `<div class="county-grid" id="marriageExposureChoices">${rows.map(m=>{
      const record=m.exposureChoice, partner=who(m), strictly=record.strict||mode(partner)==='strict';
      const disabled=key=>key!=='divorce'&&strictly||choices[key].cost>eng.state.money;
      return `<article class="county-card county-private task-list-row">
        <div><strong>离婚待决定 · ${escape(sources[record.kind]||'关系曝光')}</strong></div>
        <p>${escape(m.male.name)} 与 ${escape(m.female.name)} · 由 ${escape(partner.name)} 决定是否接受挽留</p>
        <p class="item-desc">${strictly?'对方是精神洁癖，不接受任何挽留。':'只能挽留一次。对方接受才保留婚姻，关系仍会严重受损。付费挽留失败也会扣除游戏币。'}</p>
        <div class="county-choices task-list-actions">${Object.entries(choices).map(([key,c])=>
          `<button type="button" class="btn-subtle btn-xs task-list-action" data-marriage-exposure="${escape(m.id)}" data-marriage-exposure-choice="${key}" ${disabled(key)?'disabled':''}>${c.label}${c.cost?' · ¥10,000':''}</button>`).join('')}</div>
      </article>`;
    }).join('')}</div>`;
  }
  window.MarriageReconciliation={choices,sources,pending,list,request,challenge,resolve,markup};
})();
