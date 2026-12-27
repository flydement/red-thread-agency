'use strict';

(()=>{
  const THIRD_PARTY_MAINTAIN_FEE=800;
  const THIRD_PARTY_REQUEST_FEE=1000;
  const thirdPartyLines={
    normal:['窗边一盏清茶，两颗心在分寸间轻轻靠拢。','灯下把近来心事慢慢说完，气氛温柔又克制。','几句轻声安慰，让原本紧绷的夜色多了点余温。'],
    quick:['人流擦肩的一瞬，压低的几句私语已足够心照不宣。','屏幕亮起又暗下，寥寥数语却藏着不敢明说的挂念。','转角处悄然递过的小物件，来不及多看一眼便各自转身。'],
    special:['避开熟人耳目的暗巷私会，情绪在欲言又止里骤然升温。','暮色渐沉，两人并肩多走了半程，界限悄然往后退了一寸。','平时藏在心底的试探终究迈出半步，心动与顾忌同时疯长。'],
    extreme:['克制与执念拉紧到临界，弦音将断未断，风声也愈发逼人。','明知再前一步便是难以回头，两人却还是在沉默里失了分寸。','爱意与戒备僵持不下，这段秘密正变得越来越难遮掩。']
  };
  const clamp100=(v,fallback=0)=>{const n=Number(v);return Math.max(0,Math.min(100,Number.isFinite(n)?Math.round(n):fallback));};
  function ensureThirdPartyLogs(e){
    if(!Array.isArray(e.state.n2ThirdPartyLogs))e.state.n2ThirdPartyLogs=[];
    return e.state.n2ThirdPartyLogs;
  }
  function appendThirdPartyLog(e,entry){
    const logs=ensureThirdPartyLogs(e);
    const rec={
      id:'tplog_'+(e.uid++),
      day:Number(e.state.day)||1,
      actorId:String(entry.actorId||''),
      actorName:String(entry.actorName||'未登记'),
      partnerId:String(entry.partnerId||''),
      partnerName:String(entry.partnerName||'未登记'),
      marriageId:String(entry.marriageId||''),
      visibility:entry.visibility==='open'?'open':'hidden',
      action:String(entry.action||'normal'),
      label:String(entry.label||'互动'),
      amount:Number.isFinite(Number(entry.amount))?Number(entry.amount):0,
      ...(entry.payerId&&entry.payeeId?{payerId:entry.payerId,payeeId:entry.payeeId}:{}),
      ok:entry.ok!==false,
      note:String(entry.note||''),
      disclosedToPartnerIds:Array.isArray(entry.disclosedToPartnerIds)?[...entry.disclosedToPartnerIds]:[]
    };
    logs.push(rec);
    return rec;
  }
  const THIRD_PARTY_INTERACTION_ACTIONS=['normal','quick','special','extreme'];
  const thirdPartyPairKey=(a,b)=>[String(a||''),String(b||'')].sort().join('::');
  function ensureThirdPartyCounts(e){
    if(!e.state.n2ThirdPartyCounts||typeof e.state.n2ThirdPartyCounts!=='object')e.state.n2ThirdPartyCounts={};
    if(!e.state.n2ThirdPartyPairCounts||typeof e.state.n2ThirdPartyPairCounts!=='object')e.state.n2ThirdPartyPairCounts={};
    return {byPerson:e.state.n2ThirdPartyCounts,byPair:e.state.n2ThirdPartyPairCounts};
  }
  function thirdPartyDivorceBonus(count){
    const n=Math.max(0,Math.floor(Number(count)||0));
    if(n<=0)return 0;
    if(n<=3)return Math.round(n*0.02*100)/100;
    if(n<=9)return Math.round((0.06+(n-3)*0.03)*100)/100;
    return Math.min(0.45,Math.round((0.24+(n-9)*0.04)*100)/100);
  }
  function thirdPartyInteractionCountFor(e,personId,peerId=''){
    if(!e?.state||!personId)return 0;
    const safeInt=v=>{const n=Math.floor(Number(v));return Number.isFinite(n)&&n>0?n:0;};
    const {byPerson,byPair}=ensureThirdPartyCounts(e);
    const logs=ensureThirdPartyLogs(e).filter(r=>r&&THIRD_PARTY_INTERACTION_ACTIONS.includes(r.action));
    const archive=Array.isArray(e.state.relationshipDeskArchive)?e.state.relationshipDeskArchive:[];
    const ownArc=r=>r?.ownerId===personId||r?.thirdId===personId;
    if(peerId){
      const key=thirdPartyPairKey(personId,peerId);
      let rowCount=archive.filter(r=>ownArc(r)&&(r.ownerId===peerId||r.thirdId===peerId))
        .reduce((sum,r)=>sum+safeInt(r.interactionCount),0);
      for(const m of marriages(e)){
        for(const row of (m.outsideRelations||[])){
          const leadId=m[row.lead==='female'?'female':'male']?.id;
          if((row?.person?.id===personId&&leadId===peerId)||(row?.person?.id===peerId&&leadId===personId)){
            rowCount+=safeInt(row.interactionCount);
          }
        }
      }
      const logCount=logs.filter(r=>(r.actorId===personId&&r.partnerId===peerId)||(r.actorId===peerId&&r.partnerId===personId)).length;
      return Math.max(rowCount,safeInt(byPair[key]),logCount);
    }
    let rowTotal=archive.filter(ownArc).reduce((sum,r)=>sum+safeInt(r.interactionCount),0);
    for(const m of marriages(e)){
      for(const row of (m.outsideRelations||[])){
        const leadId=m[row.lead==='female'?'female':'male']?.id;
        if(row?.person?.id===personId||leadId===personId)rowTotal+=safeInt(row.interactionCount);
      }
    }
    const logTotal=logs.filter(r=>r.actorId===personId||r.partnerId===personId).length;
    return Math.max(rowTotal,safeInt(byPerson[personId]),logTotal);
  }
  function thirdPartyLogsFor(e,personId){
    if(!personId)return [];
    return ensureThirdPartyLogs(e).filter(r=>r&&(r.actorId===personId||r.partnerId===personId)).slice().reverse();
  }
  function getThirdPartyRelation(actorId,peerId){
    const e=engine();
    if(!actorId||!peerId||actorId===peerId)return null;
    for(const m of marriages(e)){
      if(!Array.isArray(m.outsideRelations))continue;
      for(const row of m.outsideRelations){
        if(!row?.person?.id)continue;
        const leadPerson=m[row.lead==='female'?'female':'male'];
        if(!leadPerson?.id)continue;
        if(row.person.id===actorId&&leadPerson.id===peerId)return {m,row,role:'third',partner:leadPerson};
        if(leadPerson.id===actorId&&row.person.id===peerId)return {m,row,role:'lead',partner:row.person};
      }
    }
    return null;
  }
  function findNewPartner(e,actorId,excludeId){
    if(!actorId)return null;
    const mar=marriages(e).find(m=>contains(m,actorId)&&!contains(m,excludeId));
    if(mar){
      const sp=mar.male?.id===actorId?mar.female:mar.male;
      if(sp?.id&&sp.id!==excludeId)return {kind:'marriage',record:mar,partner:sp};
    }
    const dat=(e.state.dating||[]).find(d=>d&&[d.male?.id,d.female?.id].includes(actorId)&&![d.male?.id,d.female?.id].includes(excludeId));
    if(dat){
      const sp=dat.male?.id===actorId?dat.female:dat.male;
      if(sp?.id&&sp.id!==excludeId)return {kind:'dating',record:dat,partner:sp};
    }
    return null;
  }
  const tpSubOptions={
    normal:{
      tea:{label:'清茶叙旧',aff:6,rap:4,risk:-3,charm:0,appeal:0,flirt:0,rep:0},
      work:{label:'灯下诉心',aff:4,rap:7,risk:-2,charm:1,appeal:0,flirt:0,rep:0},
      stress:{label:'轻声慰藉',aff:8,rap:5,risk:-1,charm:0,appeal:1,flirt:0,rep:0}
    },
    quick:{
      noon:{label:'擦肩私语',aff:3,rap:2,risk:1,charm:0,appeal:0,flirt:0,rep:0},
      text:{label:'片语传情',aff:2,rap:3,risk:0,charm:0,appeal:0,flirt:0,rep:0},
      gift_drop:{label:'悄递信物',aff:5,rap:4,risk:-1,charm:1,appeal:0,flirt:0,rep:0}
    },
    special:{
      bistro:{label:'暗巷私会',aff:12,rap:8,risk:5,charm:1,appeal:1,flirt:1,rep:0},
      walk:{label:'暮色同行',aff:14,rap:9,risk:7,charm:2,appeal:1,flirt:1,rep:-1},
      boundary:{label:'半步逾矩',aff:10,rap:6,risk:9,charm:0,appeal:2,flirt:2,rep:-1}
    },
    extreme:{
      tension:{label:'弦断难收',aff:20,rap:12,risk:15,charm:1,appeal:2,flirt:3,rep:-2},
      push:{label:'越界难回',aff:16,rap:10,risk:18,charm:0,appeal:3,flirt:4,rep:-3},
      coldwar:{label:'爱恨僵持',aff:-8,rap:-4,risk:14,charm:0,appeal:1,flirt:1,rep:-2}
    },
    maintain:{
      gift:{label:'礼物安抚',fee:500,aff:10,risk:-12,rep:0},
      steady:{label:'稳固关系',fee:800,aff:15,risk:-20,rep:1},
      seal:{label:'全面封口维稳',fee:1500,aff:22,risk:-35,rep:2}
    },
    request_fee:{
      small:{label:'日常零花',amount:600,bonus:0.12},
      mid:{label:'周转资助',amount:1000,bonus:0},
      big:{label:'大额补偿',amount:2000,bonus:-0.16}
    }
  };
  const gameCash=amount=>'¥'+amount.toLocaleString('zh-CN');
  const feeTier=(kind,key,fallback)=>tpSubOptions[kind][Object.hasOwn(tpSubOptions[kind],key)?key:fallback];
  function thirdPartyTransfer(payer,payee,amount,{settle=false}={}){
    const n=n2(),source='personal',options={source};
    if(!payer?.id||!payee?.id||payer.id===payee.id||!Number.isSafeInteger(amount)||amount<=0||
      !n.lookup(payer.id)||!n.lookup(payee.id))return bad('找不到有效的收付款账户，未转账。');
    const cost=gameCash(amount),before=n.balance(payer.id,source);
    if(before<amount)return bad(`${payer.name}的个人钱包余额不足：需 ${cost}，现有 ${gameCash(before)}。未转账。`);
    if(n.balance(payee.id,source)+amount>1e9)return bad(`${payee.name}的个人钱包已接近上限，未转账。`);
    if(!settle)return {ok:true};
    if(!n.pay(amount,payer.id,options))return bad('付款失败，未转账。');
    if(!n.credit(amount,payee.id,{...options,ledger:'transfer75'})){
      n.credit(amount,payer.id,options);
      return bad('收款失败，已退回该笔金额。');
    }
    return {ok:true};
  }
  function thirdPartyAction(marriageId,peerId,action,{rng=Math.random,variant=''}={}){
    const e=engine(),actor=n2().actor();
    if(!actor)return bad('请先选择个人主角。');
    if(!window.HouseholdRelations?.adults?.(e))return bad('请先开启成人关系与家庭剧情。');
    const rel=getThirdPartyRelation(actor.id,peerId);
    if(!rel||rel.m.id!==marriageId)return bad('未找到有效的第三者关系。');
    const {m,row,partner}=rel;
    if(![actor,partner,m.male,m.female].every(adult))return bad('第三者互动仅限涉事各方均满 18 岁。');
    row.affection=clamp100(row.affection,55);
    row.exposureRisk=clamp100(row.exposureRisk,row.state==='open'?10:20);
    const pick=arr=>arr[Math.min(arr.length-1,Math.max(0,Math.floor((Number(rng())||0)*arr.length)))];
    const baseLog={actorId:actor.id,actorName:actor.name,partnerId:partner.id,partnerName:partner.name,marriageId:m.id,visibility:row.state};
    const specs={
      normal:{label:'私下温存',aff:6,rap:4,risk:-2,flirt:0},
      quick:{label:'匆匆一聚',aff:3,rap:2,risk:1,flirt:0},
      special:{label:'越界亲密',aff:12,rap:8,risk:6,flirt:0},
      extreme:{label:'失控纠缠',aff:20,rap:12,risk:15,flirt:3}
    };
    if(Object.hasOwn(specs,action)){
      const subMap=tpSubOptions[action]||{};
      const subKeys=Object.keys(subMap);
      const subKey=variant&&Object.hasOwn(subMap,variant)?variant:(subKeys.length?pick(subKeys):'');
      const s=subKey?subMap[subKey]:specs[action];
      const blocked=window.M386ExperienceDetails?.healthBlock?.(e,[actor,partner],{confirmLow:true});if(blocked)return bad(blocked);
      const eCheck=n2().canSpendEnergy?n2().canSpendEnergy(actor.id,specs[action].label):{ok:true};
      if(!eCheck.ok)return bad(eCheck.msg);
      const partners=row.state!=='pressured'&&window.M3Experience?.allowed(e,actor,partner)?[partner]:[];
      const cost=n2().energyCost?.(actor.id,5,{bodyActivity:'intimacy',intimacyPartners:partners})?.cost;
      if((window.M386ExperienceDetails?.energyItems(e,actor.id)??1)>1&&Number.isFinite(cost)&&n2().getEnergy?.(actor.id)<cost)return bad('精力不足，所选项目共需 '+cost+' 点。');
      const fullLabel=subKey?`${specs[action].label}·${s.label}`:specs[action].label;
      const eSpent=n2().spendEnergy?n2().spendEnergy(actor.id,5,specs[action].label,{bodyActivity:'intimacy',intimacyPartners:partners}):null;
      window.PrivateHistory?.recordMany?.(e,[actor,partner],{count:false,actual:row.state!=='pressured'&&window.M3Experience?.allowed(e,actor,partner),activity:'outside'});
      const prevAff=row.affection,prevRisk=row.exposureRisk;
      row.affection=clamp100(prevAff+s.aff,prevAff);
      row.exposureRisk=clamp100(prevRisk+s.risk,prevRisk);
      row.interactionCount=Math.max(0,Math.floor(Number(row.interactionCount)||0))+1;
      const {byPerson,byPair}=ensureThirdPartyCounts(e);
      const pKey=thirdPartyPairKey(actor.id,partner.id);
      byPerson[actor.id]=Math.max(0,Math.floor(Number(byPerson[actor.id])||0))+1;
      byPerson[partner.id]=Math.max(0,Math.floor(Number(byPerson[partner.id])||0))+1;
      byPair[pKey]=Math.max(row.interactionCount,Math.floor(Number(byPair[pKey])||0)+1);
      const bonusPct=Math.round(thirdPartyDivorceBonus(row.interactionCount)*100);
      const rapD=n2().adjustRapport?n2().adjustRapport(partner.id,s.rap):0;
      const ap=n2().profile?n2().profile(actor.id):null;
      const statBits=[];
      if(ap&&s.charm){ap.charm=clamp100((Number(ap.charm)||50)+s.charm,50);statBits.push('魅力 +'+s.charm);}
      if(ap&&s.appeal){ap.appeal=clamp100((Number(ap.appeal)||50)+s.appeal,50);statBits.push('性感 +'+s.appeal);}
      if(ap&&s.flirt){ap.flirt=clamp100((Number(ap.flirt)||0)+s.flirt,0);statBits.push('风骚 +'+s.flirt);}
      if(s.rep&&Number.isFinite(Number(e.state?.reputation))){
        e.state.reputation=clamp100(Number(e.state.reputation)+s.rep,50);
        statBits.push(`口碑 ${s.rep>0?'+':''}${s.rep}`);
      }
      const line=pick(thirdPartyLines[action]);
      const note=`累计互动 ${row.interactionCount} 次${eSpent?' · '+eSpent.note:''}${bonusPct?' · 离婚风险加成 +'+bonusPct+'%':''} · 亲密 ${row.affection-prevAff>=0?'+':''}${row.affection-prevAff} · 暴露风险 ${row.exposureRisk-prevRisk>=0?'+':''}${row.exposureRisk-prevRisk}${rapD?` · 熟悉度 ${rapD>0?'+':''}${rapD}`:''}${statBits.length?' · '+statBits.join(' · '):''}`;
      const log=appendThirdPartyLog(e,{...baseLog,action,label:fullLabel,amount:0,ok:true,note:line+'（'+note+'）'});
      n2().save();
      return {ok:true,action,variant:subKey,interactionCount:row.interactionCount,divorceBonusPct:bonusPct,log,msg:`【${fullLabel}】「${line}」${note}`};
    }
    if(action==='maintain'){
      const tier=feeTier('maintain',variant,'steady'),fee=tier.fee;
      const receiving=rel.role==='third',payer=receiving?partner:actor,payee=receiving?actor:partner;
      const paid=thirdPartyTransfer(payer,payee,fee,{settle:true});
      if(!paid.ok)return paid;
      const prevAff=row.affection,prevRisk=row.exposureRisk;
      row.affection=clamp100(prevAff+tier.aff,prevAff);
      row.exposureRisk=clamp100(prevRisk+tier.risk,prevRisk);
      if(tier.rep&&Number.isFinite(Number(e.state?.reputation)))e.state.reputation=clamp100(Number(e.state.reputation)+tier.rep,50);
      const transfer=`${payer.name} → ${payee.name} · ${gameCash(fee)}`;
      const effect=`亲密 +${row.affection-prevAff} · 暴露风险 ${row.exposureRisk-prevRisk}${tier.rep?' · 口碑 +'+tier.rep:''}`;
      const log=appendThirdPartyLog(e,{...baseLog,action:'maintain',label:`关系维持费·${tier.label}`,
        amount:receiving?fee:-fee,payerId:payer.id,payeeId:payee.id,ok:true,note:transfer+' · '+effect});
      n2().save();
      return {ok:true,action,variant:variant||'steady',log,msg:receiving?
        `已收到「${payer.name}」的维持费 ${gameCash(fee)}，已存入你的个人钱包。${effect}`:
        `已向「${payee.name}」支付维持费 ${gameCash(fee)}，已从你的个人钱包扣除。${effect}`};
    }
    if(action==='request_fee'){
      const tier=feeTier('request_fee',variant,'mid');
      const targetAmt=n2().hasSuccubusTraining?.(actor.id)?tier.amount*2:tier.amount;
      const available=thirdPartyTransfer(partner,actor,targetAmt);
      if(!available.ok)return available;
      const flirt=n2().effectiveStat(actor.id,'flirt');
      const wealthMap={poor:0,modest:0.05,comfortable:0.12,wealthy:0.20,rich:0.26};
      const wealthBonus=wealthMap[partner.wealthTier]||0.06;
      const chance=Math.max(0.10,Math.min(0.92,0.25+row.affection*0.004+flirt*0.003+wealthBonus+tier.bonus));
      if(rng()<chance){
        const paid=thirdPartyTransfer(partner,actor,targetAmt,{settle:true});
        if(!paid.ok)return paid;
        const note=`${partner.name} → ${actor.name} · ${gameCash(targetAmt)}（成功率 ${Math.round(chance*100)}%）`;
        const log=appendThirdPartyLog(e,{...baseLog,action:'request_fee',label:`索费·${tier.label}（成功）`,amount:targetAmt,
          payerId:partner.id,payeeId:actor.id,ok:true,note});
        n2().save();
        return {ok:true,action,variant:variant||'mid',paid:true,amount:targetAmt,log,msg:`【索费成功·${tier.label}】「${partner.name}」答应了你的要求，已入账 ¥${targetAmt}。`};
      }
      const prevAff=row.affection;
      row.affection=clamp100(prevAff-10,prevAff);
      const rapD=n2().adjustRapport?n2().adjustRapport(partner.id,-6):0;
      const note=`被拒绝 · 亲密 ${row.affection-prevAff}${rapD?' · 熟悉度 '+rapD:''}`;
      const log=appendThirdPartyLog(e,{...baseLog,action:'request_fee',label:`索费·${tier.label}（被拒）`,amount:0,ok:false,note});
      n2().save();
      return {ok:true,action,variant:variant||'mid',paid:false,amount:0,log,msg:`【索费被拒·${tier.label}】「${partner.name}」拒绝了你的资助要求。${note}`};
    }
    return bad('未知的第三者互动类型。');
  }
  function alreadyConfessedThirdParty(e,actorId,peerId,target){
    const ids=new Set((window.HouseholdRelations.profileOutsideCases(e,actorId)||[])
      .filter(c=>c.owner.id===peerId||c.row.person.id===peerId).map(c=>c.id));
    for(const r of window.HouseholdRelations.deskArchive(e,actorId))
      if(r.ownerId===peerId||r.thirdId===peerId)ids.add(r.id);
    return (e.state.relationshipDisclosures||[]).some(r=>r.kind==='outside'&&ids.has(r.incident)&&
      r.actorId===actorId&&r.partnerId===target.partner.id&&r.pairId===target.record.id);
  }
  function discloseThirdPartyToNewPartner(thirdPartyPeerId){
    const e=engine(),actor=n2().actor();
    if(!actor)return bad('请先选择个人主角。');
    if(!adult(actor))return bad('此操作仅限成年角色。');
    const target=findNewPartner(e,actor.id,thirdPartyPeerId);
    if(!target)return bad('暂无新伴侣可供告知。');
    const {kind,record,partner}=target;
    if(!adult(partner))return bad('新伴侣须年满 18 岁。');
    const relatedLogs=ensureThirdPartyLogs(e).filter(r=>r&&((r.actorId===actor.id&&r.partnerId===thirdPartyPeerId)||(r.actorId===thirdPartyPeerId&&r.partnerId===actor.id)));
    if(alreadyConfessedThirdParty(e,actor.id,thirdPartyPeerId,target)||
       relatedLogs.length&&relatedLogs.every(r=>Array.isArray(r.disclosedToPartnerIds)&&r.disclosedToPartnerIds.includes(partner.id))){
      return bad(`这段关系已告知过「${partner.name}」，无需重复告知。`);
    }
    const trait=partner.mainTrait||'';
    const strict=['jealous','upright','rigid','conservative'].includes(trait);
    const chill=['easygoing','open','pragmatic'].includes(trait);
    let impact='';
    if(kind==='marriage'){
      const satD=strict?-24:chill?-8:-16;
      const patD=strict?-26:chill?-10:-18;
      const prevSat=clamp100(record.satisfaction,60);
      record.satisfaction=clamp100(prevSat+satD,prevSat);
      const otherKey=record.male?.id===partner.id?'male':'female';
      const patObj=e.ensureMarriagePatience?e.ensureMarriagePatience(record):(record.spousePatience||={male:70,female:70});
      const prevPat=clamp100(patObj[otherKey],70);
      patObj[otherKey]=clamp100(prevPat+patD,prevPat);
      const rapD=n2().adjustRapport?n2().adjustRapport(partner.id,-10):0;
      impact=`满意度 ${record.satisfaction-prevSat} · 忍耐度 ${patObj[otherKey]-prevPat}${rapD?' · 熟悉度 '+rapD:''}`;
    }else{
      const affD=strict?-22:chill?-8:-15;
      const prevAff=clamp100(record.affection,60);
      record.affection=clamp100(prevAff+affD,prevAff);
      const rapD=n2().adjustRapport?n2().adjustRapport(partner.id,-8):0;
      impact=`感情度 ${record.affection-prevAff}${rapD?' · 熟悉度 '+rapD:''}`;
    }
    for(const r of relatedLogs){
      if(!Array.isArray(r.disclosedToPartnerIds))r.disclosedToPartnerIds=[];
      if(!r.disclosedToPartnerIds.includes(partner.id))r.disclosedToPartnerIds.push(partner.id);
    }
    const tpName=n2().lookup?.(thirdPartyPeerId)?.name||'前第三者对象';
    const tpCount=thirdPartyInteractionCountFor(e,actor.id,thirdPartyPeerId);
    const countText=`私下温存等共 ${tpCount} 次`;
    appendThirdPartyLog(e,{
      actorId:actor.id,actorName:actor.name,partnerId:thirdPartyPeerId,partnerName:tpName,
      marriageId:'',visibility:'open',action:'disclose',label:`已告知新伴侣 ${partner.name}（${countText}）`,
      amount:0,ok:true,note:`曾与 ${tpName} 保持第三者关系（${countText}） · ${impact}`,disclosedToPartnerIds:[partner.id]
    });
    n2().save();
    return {ok:true,partnerId:partner.id,partnerName:partner.name,interactionCount:tpCount,msg:`已向新伴侣「${partner.name}」坦白：曾与「${tpName}」保持第三者关系（${countText}）。${impact}`};
  }
  const confrontLines=[
    '把一直藏在暗处的话直接摊到了台面上，屋里的空气瞬间僵住了。',
    '没有绕弯子，直接挑明了与对方伴侣的真实关系，三个人都沉默了很久。',
    '一句平静的「我觉得你有权知道真相」，让这段原本维持着体面的婚姻裂开了缝。'
  ];
  function confrontSpouse(marriageId,peerId,{rng=Math.random}={}){
    const e=engine(),actor=n2().actor();
    if(!actor)return bad('请先选择个人主角。');
    if(!window.HouseholdRelations?.adults?.(e))return bad('请先开启成人关系与家庭剧情。');
    const rel=getThirdPartyRelation(actor.id,peerId);
    if(!rel||rel.m.id!==marriageId)return bad('未找到有效的第三者关系。');
    const {m,row,partner}=rel;
    const spouseKey=row.lead==='female'?'male':'female';
    const spouse=m[spouseKey];
    if(!spouse?.id||spouse.id===actor.id||spouse.id===partner.id)return bad('对方暂无在任伴侣。');
    if(![actor,partner,spouse].every(adult))return bad('此互动仅限涉事三方均满 18 岁。');
    if(Array.isArray(row.confrontedSpouseIds)&&row.confrontedSpouseIds.includes(spouse.id)){
      return bad(`你已经向「${spouse.name}」摊牌过，无需重复触发。`);
    }
    const wasHidden=row.state==='hidden';
    if(wasHidden){row.state='open';row.exposed=true;}
    row.exposureRisk=100;
    row.confrontedSpouseIds=[...(Array.isArray(row.confrontedSpouseIds)?row.confrontedSpouseIds:[]),spouse.id];
    const trait=spouse.mainTrait||'';
    const strict=['jealous','upright','rigid','conservative'].includes(trait);
    const chill=['easygoing','open','pragmatic'].includes(trait);
    const satD=strict?-25:chill?-12:-18;
    const compatD=strict?-10:chill?-5:-8;
    const patD=strict?-28:chill?-14:-22;
    const prevSat=clamp100(m.satisfaction,60);
    const prevCompat=clamp100(m.compatibility,60);
    m.satisfaction=clamp100(prevSat+satD,prevSat);
    m.compatibility=clamp100(prevCompat+compatD,prevCompat);
    const patObj=e.ensureMarriagePatience?e.ensureMarriagePatience(m):(m.spousePatience||={male:70,female:70});
    const prevPat=clamp100(patObj[spouseKey],70);
    patObj[spouseKey]=clamp100(prevPat+patD,prevPat);
    m.spouseGrievance||={male:'',female:''};
    m.spouseGrievance[spouseKey]='第三者主动上门摊牌，婚姻信任受创';
    const line=confrontLines[Math.min(confrontLines.length-1,Math.max(0,Math.floor((Number(rng())||0)*confrontLines.length)))];
    const risk=(m.satisfaction<=15||patObj[spouseKey]<=15)?'（警告：原配忍耐度或满意度已跌至危险阈值，冷战/离婚风险极高）':'';
    const note=`${wasHidden?'已转为公开曝光 · ':''}原配满意度 ${m.satisfaction-prevSat} · 契合度 ${m.compatibility-prevCompat} · 忍耐度 ${patObj[spouseKey]-prevPat}${risk}`;
    const log=appendThirdPartyLog(e,{
      actorId:actor.id,actorName:actor.name,partnerId:partner.id,partnerName:partner.name,
      marriageId:m.id,visibility:row.state,action:'confront_spouse',
      label:'已向对方伴侣摊牌 '+spouse.name,amount:0,ok:true,note
    });
    n2().save();
    return {ok:true,exposed:wasHidden,spouseId:spouse.id,spouseName:spouse.name,log,msg:`【主动摊牌】「${line}」${note}`};
  }
  function promotionContext(marriageId,peerId){
    const e=engine(),actor=n2().actor();
    if(!actor)return bad('请先选择个人主角。');
    if(!window.HouseholdRelations?.adults?.(e))return bad('请先开启成人关系与家庭剧情。');
    const rel=getThirdPartyRelation(actor.id,peerId);
    if(!rel||rel.m.id!==marriageId||rel.role!=='third')return bad('对方目前没有可解除的有效婚姻。');
    const {m,row,partner}=rel,spouse=m[row.lead==='female'?'male':'female'];
    if(!spouse?.id)return bad('对方暂无有效配偶。');
    if(![actor,partner,spouse].every(adult))return bad('此操作仅限涉事三方均满 18 岁。');
    const hits=(r,id)=>r?.male?.id===id||r?.female?.id===id;
    if(e.friendFormalConflict(actor.id)||(e.state.dating||[]).some(d=>hits(d,partner.id))||
      marriages(e).some(other=>other!==m&&hits(other,partner.id)))
      return bad('有人已有另一段正式交往或婚姻，不能直接转正。');
    if(window.FamilyLife.related(e,actor.id,partner.id))return bad('此组合有亲缘限制，不能进入正式交往。');
    const orientation=e.romanticPreferenceReason(partner,actor);
    if(orientation)return bad(orientation);
    if(row.coerced||row.consent?.lead===false||row.consent?.third===false)return bad('有一方尚未自愿继续，不能直接转为正式交往。');
    return {ok:true,e,actor,m,row,partner,spouse};
  }
  const savePromotion=(e,run)=>window.M3VenueInvites.saveAction(e,run,'存档未写入，婚姻、交往、余额和记录都未改变。');
  function promote(c,{source,note,payment=0,chance}){
    const {e,actor,m,row,partner,spouse}=c,model=n2();
    const walletSource=payment?model.walletMode(actor.id):null;
    const outcome=savePromotion(e,()=>{
      if(payment&&!model.pay(payment,actor.id,{source:walletSource}))return bad('余额不足，未扣款。');
      const div=e.adviseDivorce(m.id,{persist:false,promotion:{row,person:actor,source,note,
        affection:Math.max(60,clamp100(row.affection,55))}});
      if(!div?.ok)return bad(div?.msg||'离婚结算未完成，未变动关系。');
      const dating=div.dating;
      if(!dating||![dating.male.id,dating.female.id].includes(actor.id)||![dating.male.id,dating.female.id].includes(partner.id))
        return bad('正式交往未建立，未变动关系。');
      if(payment&&!model.credit(payment,spouse.id,{source:'personal',ledger:'settle75'}))return bad('无法将补偿转入原配个人钱包，未扣款。');
      const entry=appendThirdPartyLog(e,{
        actorId:actor.id,actorName:actor.name,partnerId:partner.id,partnerName:partner.name,
        marriageId:m.id,visibility:'open',action:payment?'pay_spouse_leave':'demand_divorce',
        label:payment?'付费要求对方伴侣离开':'要求离婚成功并顺位成为恋人',amount:-payment,ok:true,
        note:payment?`支付 -¥${payment} 补偿原配「${spouse.name}」并解除原婚，已顺位成为恋人`:
          `已解除原婚并自动顺位成为恋人（成功率 ${Math.round(chance*100)}%）`,
        ...(payment?{payerId:actor.id,payeeId:spouse.id}:{})
      });
      return {ok:true,divorced:true,chance,amount:-payment,spouseId:spouse.id,spouseName:spouse.name,
        log:entry,dating,spouses:div.spouses,msg:payment?`【付费请离成功】${entry.note}。`:
          `【转正成功】「${partner.name}」已与原配解除婚姻，你们已自动顺位成为恋人！`};
    });
    if(outcome.ok)e.emit('marriage_divorced',{spouses:outcome.spouses,marriage:m});
    return outcome;
  }
  function demandDivorceAndDate(marriageId,peerId,{rng=Math.random}={}){
    const c=promotionContext(marriageId,peerId);
    if(!c.ok)return c;
    const {e,actor,m,row,partner,spouse}=c;
    const aff=clamp100(row.affection,55),sat=clamp100(m.satisfaction,60);
    const exposed=row.state==='open'||row.exposed===true?0.15:0;
    const confronted=Array.isArray(row.confrontedSpouseIds)&&row.confrontedSpouseIds.includes(spouse.id)?0.15:0;
    const chance=Math.max(0.15,Math.min(0.92,0.20+aff*0.0045+(100-sat)*0.003+exposed+confronted));
    if(rng()>=chance)return savePromotion(e,()=>{
      const prevAff=row.affection;
      row.affection=clamp100(prevAff-6,prevAff);
      const note=`未获同意（成功率 ${Math.round(chance*100)}%） · 亲密 ${row.affection-prevAff}`;
      const log=appendThirdPartyLog(e,{
        actorId:actor.id,actorName:actor.name,partnerId:partner.id,partnerName:partner.name,
        marriageId:m.id,visibility:row.state,action:'demand_divorce',label:'要求离婚（被拒）',amount:0,ok:false,note
      });
      return {ok:true,divorced:false,chance,log,msg:`【要求离婚被拒】「${partner.name}」暂时没有下定决心离婚，原婚姻保留。${note}`};
    });
    return promote(c,{chance,source:'third_party_promoted',note:'原配离婚后自动顺位成为恋人。'});
  }
  const THIRD_PARTY_FORCE_LEAVE_FEE=5000;
  function paySpouseLeave(marriageId,peerId){
    const c=promotionContext(marriageId,peerId);
    if(!c.ok)return c;
    return promote(c,{payment:THIRD_PARTY_FORCE_LEAVE_FEE,source:'third_party_paid_leave',note:'付费补偿原配后顺位成为恋人。'});
  }
  function publicThirdParties(m){
    if(!m||!Array.isArray(m.outsideRelations))return [];
    return m.outsideRelations.filter(r=>r&&r.person?.id&&!r.promoted&&r.state!=='hidden'&&(r.state==='open'||r.state==='discovered'||r.state==='pressured'||r.exposed===true));
  }
  function isMemberOfHousehold(m,personId){
    if(!m||!personId)return false;
    return contains(m,personId)||publicThirdParties(m).some(r=>r.person.id===personId);
  }
  function secretThirdParties(m){
    if(!m||!Array.isArray(m.outsideRelations))return [];
    return m.outsideRelations.filter(r=>r&&r.person?.id&&!r.promoted&&r.state==='hidden');
  }
  function homeFamilyFor(e,personId,{includeSecret=false}={}){
    if(!e||!personId)return null;
    const list=marriages(e);
    const own=list.find(m=>contains(m,personId));
    if(own)return {marriage:own,role:'spouse'};
    const pub=list.find(m=>publicThirdParties(m).some(r=>r.person.id===personId));
    if(pub)return {marriage:pub,role:'public_third'};
    if(includeSecret){
      const sec=list.find(m=>secretThirdParties(m).some(r=>r.person.id===personId));
      if(sec)return {marriage:sec,role:'secret_third'};
    }
    return null;
  }
  const reward=1200, FORCE_PUBLIC_THIRD_FEE=1500, FORCE_SECRET_THIRD_FEE=2000;
  const bad=msg=>({ok:false,msg});
  const contains=(pair,id)=>pair?.male?.id===id||pair?.female?.id===id;
  const both=(pair,a,b)=>a!==b&&contains(pair,a)&&contains(pair,b);
  const adult=p=>p?.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&!['dead','deceased','arrested','archived','ordained'].includes(p.status);
  const engine=()=>window.GameEngine, n2=()=>window.N2;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const marriages=e=>(e.state.marriages||[]).filter(m=>m&&!e.isMarriageArchived(m));
  function resolve(id){
    const e=engine(), actor=n2().actor();
    const person=n2().lookup(id)||e.findCharacterTarget(id)?.char;
    if(!adult(actor)||!adult(person)||actor.id===id)return null;
    const friend=(e.state.friends||[]).find(p=>both(p,actor.id,id));
    const dating=(e.state.dating||[]).find(p=>both(p,actor.id,id));
    const family=marriages(e).find(p=>contains(p,id));
    const own=family&&contains(family,actor.id);
    return {e,actor,person,friend,dating,family,own};
  }
  function meets(ctx){return n2().known(ctx.person.id)||ctx.friend||ctx.dating||ctx.own;}
  function busy(e,id,{allowFriends=false}={}){
    return marriages(e).some(p=>contains(p,id)||(p.outsideRelations||[]).some(r=>r.person?.id===id))||
      (e.state.dating||[]).some(p=>contains(p,id))||(!allowFriends&&(e.state.friends||[]).some(p=>contains(p,id)));
  }
  const placeKey=spotId=>spotId==='park_walk'?'park':spotId;
  function relationship(id,kind,{confirmed=false,rng=Math.random,spotId=''}={}){
    const x=resolve(id);
    if(!x)return bad('未找到可互动的成年人物。');
    const {e,actor,person,friend,dating}=x;
    if(kind==='talk'){
      if(person.n2TalkPreference===false)return bad('对方暂时不想聊天。');
      return window.N2Talk.begin(id,'daily');
    }
    if(kind==='friend')return e.addPersonalFriend(id);
    if(!meets(x)||!confirmed)return bad('先认识对方，并分别确认这次邀请。');
    if(person.n2RelationshipPreference===false||actor.n2RelationshipPreference===false)return bad('有人拒绝推进这段关系。');
    if(window.FamilyLife.related(e,actor.id,id))return bad('存在亲缘限制，不能推进恋爱或结婚。');
    const preference=e.romanticPreferenceReason(actor,person);
    if(preference)return bad(preference);
    if(kind==='dating')return friend?e.promoteFriendToDating(friend.id,{personalActorId:actor.id}):bad('请先建立友谊。');
    if(kind==='friend_wedding'){
      if(!friend)return bad('请先建立友谊。');
      if((friend.familiarity||0)<72)return bad('朋友熟悉度需达到 72 才能直接结婚。');
      if(e.isWeddingConflict?.(actor,person))return bad('两位当前存在婚礼冲突，没有办理婚姻登记。');
      const result=e.promoteFriendToMarriage(friend.id,{personalActorId:actor.id});
      if(!result.ok)return result;
      const received=n2().credit(reward,actor.id,{ledger:'wedding75'});
      n2().save();
      return {...result,msg:'我们直接领证啦！'+(received?`${n2().walletLabel(actor.id)}收到婚礼礼金 +¥${reward.toLocaleString('zh-CN')}。`:'钱包已到上限，未入账。')};
    }
    if(!dating)return bad('此操作需要当前的正式交往记录。');
    if(kind==='date'){
      const spot=window.GAME_CONFIG.DATE_SPOTS.find(p=>p.id===spotId);
      if(spotId&&!spot)return bad('请选择有效的约会地点。');
      if([actor,person].some(p=>p.n2OutingPreference===false||p.n2TalkPreference===false))return bad('有一方现在不方便约会。');
      const charm=n2().effectiveStat(actor.id,'charm');
      if(rng()>=Math.min(.98,.52+charm*.004+(n2().rapport(id)||0)*.0007))
        return bad('对方没能赴约。未从个人钱包扣费。');
      const result=e.dateDatingCouple(dating.id,{personalPayerId:actor.id,spotId});
      if(!result.ok)return result;
      const before=dating.affection;
      dating.affection=Math.min(100,before+Math.min(8,Math.floor((n2().effectiveStat(actor.id,'charm'))/12)));
      if(spot){
        const s=e.state,entries=Array.isArray(s.n2Outings)?s.n2Outings:[];
        result.momentId='n2out_'+(e.uid++);
        s.n2Outings=[...entries.filter(r=>r?.day>=s.day-30),{
          id:result.momentId,from:actor.id,to:id,day:s.day,kind:'date',place:placeKey(spotId),
          created:s.day,status:'done',completed:s.day,attendance:[actor.id,id],source:n2().walletMode(actor.id)
        }];
      }
      n2().save();
      return {...result,msg:result.msg+(dating.affection>before?` 个人魅力额外增加 ${dating.affection-before} 点感情度。`:'')};
    }
    if(kind==='wedding'){
      if(e.isWeddingConflict?.(actor,person))return bad('两位当前存在婚礼冲突，没有办理婚姻登记。');
      if(!e.getDatingBreakupRisk(dating).canMarry)return bad('感情度需达到 72，或约会两次且感情度达到 65。');
      const result=e.promoteDatingToMarriage(dating.id,{personalActorId:actor.id});
      if(!result.ok)return result;
      const received=n2().credit(reward,actor.id,{ledger:'wedding75'});
      n2().save();
      return {...result,msg:'我们领证啦！'+(received?`${n2().walletLabel(actor.id)}收到婚礼礼金 +¥${reward.toLocaleString('zh-CN')}。`:'钱包已到上限，未入账。')};
    }
    return bad('请选择有效的互动。');
  }
  const personalGifts=Object.freeze({
    tea:{name:'茶点',cat:'日常心意',cost:40,gain:3,compat:0,traits:['honest','mama','guarded']},
    book:{name:'喜欢的书',cat:'日常心意',cost:100,gain:5,compat:0,traits:['guarded','insecure','honest']},
    flowers:{name:'时令花束',cat:'日常心意',cost:180,gain:8,compat:0,traits:['romantic','flirtatious','generous']},
    coffee:{name:'手冲咖啡礼盒',cat:'浪漫礼赠',cost:260,gain:10,compat:1,traits:['honest','guarded','generous']},
    candle:{name:'香薰蜡烛套装',cat:'浪漫礼赠',cost:380,gain:12,compat:1,traits:['romantic','insecure','mama']},
    scarf:{name:'真丝围巾',cat:'浪漫礼赠',cost:560,gain:15,compat:1,traits:['narcissist','romantic','generous']},
    ring:{name:'定制纪念对戒',cat:'浪漫礼赠',cost:1200,gain:20,compat:2,traits:['romantic','fiery','honest']},
    wine:{name:'微醺红酒礼盒',cat:'私密礼盒',cost:320,gain:11,compat:1,adultOnly:true,traits:['flirtatious','romantic','fiery']},
    robe:{name:'真丝睡袍',cat:'私密礼盒',cost:680,gain:16,compat:2,adultOnly:true,traits:['flirtatious','narcissist','romantic']},
    oil:{name:'香氛按摩精油礼盒',cat:'私密礼盒',cost:880,gain:18,compat:2,adultOnly:true,traits:['flirtatious','fiery','generous']},
    spa:{name:'双人私密温泉券',cat:'私密礼盒',cost:1500,gain:24,compat:3,adultOnly:true,traits:['romantic','flirtatious','generous','fiery']}
  });
  const giftFavorite=(g,person)=>Boolean(g&&person?.knownMainTrait&&Array.isArray(g.traits)&&g.traits.includes(person.mainTrait));
  const recentLimit=18, noteLimit=120;
  function journal(actorId,id,create=false){
    const p=n2().profile(actorId), key='r:'+id;
    if(!p||(!create&&!p.personalContacts))return {};
    if(create)p.personalContacts ||= {};
    if(create&&!Object.hasOwn(p.personalContacts,key))p.personalContacts[key]={};
    return p.personalContacts?.[key]||{};
  }
  function remember(x,label){
    const r=journal(x.actor.id,x.person.id,true);
    r.history=[{label,day:x.e.state.day},...(Array.isArray(r.history)?r.history:[])].slice(0,recentLimit);
    n2().save();
  }
  function personal(id,kind,{key,actorConfirmed=false,targetConfirmed=false,note=''}={}){
    const x=resolve(id);
    if(!x||!meets(x))return bad('请先认识对方。');
    const {actor,person,e,friend,dating,family,own}=x;
    if(kind==='note'){
      journal(actor.id,id,true).note=String(note).trim().slice(0,noteLimit);
      n2().save();
      return {ok:true,msg:'已保存本人私记，对方不会看到。'};
    }
    if(kind==='end'){
      if(!actorConfirmed||!targetConfirmed)return bad('解除记录前，需两位当事人分别确认。');
      if([actor,person].some(p=>p.n2EndPreference===false))return bad('双方尚未达成共同结束的约定。');
      const out=dating?e.breakupDating(dating.id,'双方自行结束交往',false):
        friend?e.returnFriendToRoster(friend.id):bad('只能结束本人的当前交往或友谊；婚姻请使用家庭协商。');
      if(out?.ok)remember(x,dating?'双方结束交往':'双方结束友谊');
      return out;
    }
    const pair=dating||friend||(own?family:null), stat=dating?'affection':friend?'familiarity':'satisfaction';
    if(!pair||pair.forced||[actor,person].some(p=>p.countyHouseholdPressure))return bad('只有当前自愿建立的关系可以执行此操作。');
    if(!actorConfirmed||!targetConfirmed)return bad('需要两位当事人分别确认这一次互动。');
    if([actor,person].some(p=>(kind==='gift'?p.n2GiftPreference:p.n2RepairPreference)===false))return bad('有一方不愿进行这项互动。');
    if(kind!=='gift'&&kind!=='repair')return bad('没有这项个人行动。');
    const gift=kind==='gift'&&Object.hasOwn(personalGifts,key)?personalGifts[key]:null;
    if(kind==='gift'&&!gift)return bad('请选择礼物。');
    if(gift?.adultOnly&&(!window.HouseholdRelations?.adults?.(e)||!adult(actor)||!adult(person)))return bad('该私密礼盒需开启成人剧情且双方满 18 岁。');
    const r=journal(actor.id,id), day=e.state.day;
    if(r[kind+'Day']===day)return bad('今天已经进行过这项互动，明天再来。');
    const before=Number.isFinite(pair[stat])?pair[stat]:50;
    const fav=gift?giftFavorite(gift,person):false;
    const rawGain=gift?(gift.gain+(fav?3:0)):4;
    const gain=Math.max(0,Math.min(100-before,rawGain));
    const compat=Number.isFinite(pair.compatibility)?pair.compatibility:55;
    const compatAdd=gift?(gift.compat||0):3;
    const compatGain=Math.max(0,Math.min(100-compat,compatAdd));
    if(!gain&&!compatGain)return bad('当前关系值已达上限，不扣款。');
    if(gift&&!n2().pay(gift.cost,actor.id))return bad('个人钱包余额不足，未扣款。');
    pair[stat]=before+gain;
    if(compatGain)pair.compatibility=compat+compatGain;
    journal(actor.id,id,true)[kind+'Day']=day;
    const label=gift?`送出「${gift.name}」${fav?'（投其所好）':''} · ${n2().walletLabel(actor.id)} −¥${gift.cost} · 关系 +${gain}${compatGain?' · 契合 +'+compatGain:''}`:`完成修复谈心 · 关系 +${gain} · 契合 +${compatGain}`;
    remember(x,label);
    return {ok:true,msg:label+'。'};
  }
  const pastimes={
    noodles:{name:'一起做手擀面',scene:'morning_alley',say:'案板上撒了薄薄的面粉。你擀面，我切葱，最后那一小团捏成了小刺猬。'},
    album:{name:'翻一翻老相册',scene:'old_town_lane',say:'看，江边那棵榕树还这么小！等下次路过，我们站在同一个位置再拍一张。'},
    garden:{name:'给阳台添点绿',scene:'park',say:'薄荷扦插好啦。过两天生了根就能分盆，等盛夏拿来泡柠檬茶。'},
    cards:{name:'围坐玩纸牌',scene:'teahouse',say:'谁都没想到，一手散牌竟也能翻盘。连隔壁都听见我们笑了。'}
  };
  // 在自己住所完成的活动也记在同一本相册里。
  const pastime=id=>Object.hasOwn(pastimes,id)?pastimes[id]:window.A5Home?.actName(id)?{name:window.A5Home.actName(id),scene:'old_town_lane',say:'在家里度过了安安静静的一段时光。'}:undefined;
  function visitLog(actor,m,create=false){
    const p=n2().profile(actor.id),key='home:'+m.id;
    if(create){
      p.visits ||= {};
      p.visits[key] ||= {};
    }
    return p.visits?.[key]||{};
  }
  function household(mid,kind,{lead,consentIds=[],rng=Math.random,activity}={}){
    const e=engine(), actor=n2().actor(), m=marriages(e).find(p=>p.id===mid);
    if(!adult(actor)||!m||![m.male,m.female].every(adult))return bad('未找到有效的成年家庭。');
    const spouseIds=[m.male.id,m.female.id];
    const own=contains(m,actor.id),visit=own||spouseIds.some(id=>n2().known(id));
    if(!visit)return bad('请先认识这户家庭的一位成员。');
    if(kind==='visit'){
      if([m.male,m.female].some(p=>p.n2VisitPreference===false))return bad('这户家庭现在不便接待。');
      [m.male,m.female].filter(p=>p.id!==actor.id).forEach(p=>n2().recognize(p));
      visitLog(actor,m,true).day=e.state.day;
      n2().personalProgress?.('visit');
      n2().save();
      return {ok:true,msg:own?'到家了，坐下来一起做点什么吧。':'拜访完成，已认识这户家庭的两位成员。'};
    }
    if(kind==='together'){
      if(!Object.hasOwn(pastimes,activity))return bad('请先选一件想做的事。');
      if(!own&&visitLog(actor,m).day!==e.state.day)return bad('先约好今天的拜访吧。');
      if(m.forced||[actor,m.male,m.female].some(p=>p.countyHouseholdPressure||p.n2TalkPreference===false||p.n2VisitPreference===false))
        return bad('今天不方便聚在一起，改天再来。');
      // The household shares one activity between spouses. Visitors only write to their own diary.
      const book=own?m:visitLog(actor,m,true);
      const log=Array.isArray(book.n2FamilyDays)?book.n2FamilyDays:[];
      if(log.some(entry=>entry.day===e.state.day))return bad('今天已经一起度过一段时光，明天再来吧。');
      const friends=[m.male,m.female].filter(p=>p.id!==actor.id);
      let message=friends.map(p=>p.name+' 熟悉度 +'+n2().gainRapport(p.id,4)).join(' · ');
      if(own){
        const score=Number.isFinite(m.satisfaction)?m.satisfaction:50;
        m.satisfaction=Math.min(100,score+3);
        message+=' · 家庭满意度 +'+(m.satisfaction-score);
      }
      book.n2FamilyDays=[{day:e.state.day,activity},...log].slice(0,12);
      n2().personalProgress('visit');n2().save();
      return {ok:true,msg:message};
    }
    const ids=new Set(consentIds);
    if(m.forced||[m.male,m.female].some(p=>p.countyHouseholdPressure)||!spouseIds.every(id=>ids.has(id)))
      return bad('需要夫妻两人分别同意，不接受受压确认。');
    if(kind==='birth'){
      if(!contains(m,actor.id))return bad('只可向自己的家庭提出子女计划。');
      const profiles=spouseIds.map(id=>n2().profile(id));
      if(profiles.some(p=>p?.sterile||(p?.unspokenSecrets||[]).some?.(x=>(x?.text||x)==='天生绝育')||p?.contraceptionUntil>e.state.day))return bad('有一方当前开启了避孕或永久避孕。');
      const mother=[m.male,m.female].find(p=>p.gender==='F');
      return mother?window.SpousePregnancy.start(e,mid,mother.id,{paid:false}):bad('这户家庭不满足当前生育机制。');
    }
    if(kind!=='apply'||contains(m,actor.id)||!ids.has(actor.id)||!['male','female'].includes(lead))return bad('请由本人及这户家庭两位成员分别确认。');
    if(!window.HouseholdRelations.adults(e))return bad('尚未开启成人关系与家庭剧情。');
    if(busy(e,actor.id)||actor.countyHouseholdPressure||[actor,m.male,m.female].some(p=>p.openRelationshipPreference===false||p.n2OutsidePreference===false))return bad('有一方明确拒绝、受到压力或申请人已有关系。');
    if(window.FamilyLife.related(e,actor.id,m.male.id)||window.FamilyLife.related(e,actor.id,m.female.id))return bad('存在亲缘限制。');
    const refusal=e.romanticPreferenceReason(actor,m[lead]);
    if(refusal)return bad(refusal);
    const appeal=n2().effectiveStat(actor.id,'appeal');
    // Appeal affects only whether the application gets a favourable reception,
    // not anybody's explicit answer or the existing invitation checks.
    if(rng()>=Math.min(.95,.25+appeal*.006))return bad('家庭暂未接受申请。没有新增关系或扣费。');
    return window.HouseholdRelations.inviteSecret(e,mid,lead,actor.id,'match',rng,{includeSameSex:true});
  }
  function syncPrivateAffinity(e,actorId,peerId){
    const rap=Number(n2().rapport(peerId))||0;
    if(rap<=0)return;
    const list=e.state.privateCompanionSocial ||= [];
    const pair=[actorId,peerId].sort();
    let row=list.find(r=>Array.isArray(r?.ids)&&r.ids.length===2&&r.ids.includes(actorId)&&r.ids.includes(peerId));
    if(!row){row={ids:pair,affinity:0,count:0,chatCount:0,giftCount:0};list.push(row);}
    if((Number(row.affinity)||0)<rap)row.affinity=Math.min(100,rap);
  }
  function proactiveAdult(id,action,{confirmed=false}={}){ 
    const x=resolve(id);
    if(!x)return bad('未找到可互动的成年人物。');
    const {e,actor,person,family,own}=x;
    if(!window.HouseholdRelations?.adults?.(e))return bad('请先开启成人关系与家庭剧情。');
    const ownMarriage=marriages(e).find(m=>contains(m,actor.id))||null;
    if(action==='pc_social'){
      syncPrivateAffinity(e,actor.id,person.id);
      const out=window.PrivateCompanion.social(e,actor.id,person.id,'topic','everyday');
      if(out.ok)n2().save();
      return out;
    }
    if(action==='pc_start'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      syncPrivateAffinity(e,actor.id,person.id);
      const out=window.PrivateCompanion.start(e,actor.id,person.id,{confirmed:true,source:'panel'});
      if(out.ok)n2().save();
      return out;
    }
    if(action==='pc_letter'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      syncPrivateAffinity(e,actor.id,person.id);
      const out=window.PrivateCompanionLetters.offer(e,actor.id,person.id);
      if(out.ok)n2().save();
      return out;
    }
    if(['third_public_apply','third_public_force','third_secret_apply','third_secret_force'].includes(action)){
      if(!family||own)return bad('对方目前没有可加入的已婚家庭。');
      const lead=family.male.id===person.id?'male':'female';
      const isPublic=action.startsWith('third_public');
      const isForce=action.endsWith('_force');
      const fee=isPublic?FORCE_PUBLIC_THIRD_FEE:FORCE_SECRET_THIRD_FEE;
      return joinThirdParty(family.id,lead,{visibility:isPublic?'open':'hidden',force:isForce,fee});
    }
    if(action==='third_join_them'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      if(!family||own)return bad('对方目前没有可申请加入的已婚家庭。');
      const lead=family.male.id===person.id?'male':'female';
      return household(family.id,'apply',{lead,consentIds:[family.male.id,family.female.id,actor.id]});
    }
    if(action==='third_invite_mine'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      if(!ownMarriage||contains(ownMarriage,person.id))return bad('需要本人已婚，且对方不在本人家庭中。');
      const lead=ownMarriage.male.id===actor.id?'male':'female';
      const out=window.HouseholdRelations.inviteSecret(e,ownMarriage.id,lead,person.id,'match',Math.random,{includeSameSex:true});
      if(out?.ok)n2().save();
      return out;
    }
    if(action==='neighbor_chat'){
      if(!ownMarriage||!family||ownMarriage.id===family.id)return bad('需要本人与对方分别处于不同已婚家庭，才能建立友邻往来。');
      const out=window.NeighborAffairs.interact(e,actor.id,person.id,'chat');
      if(out.ok){
        const entry=(e.state.neighborAffairs||[]).find(r=>r.id===out.id);
        const rap=Number(n2().rapport(person.id))||0;
        if(entry&&entry.status==='neighbor'&&rap>entry.affection)entry.affection=Math.min(100,rap);
        n2().save();
      }
      return out;
    }
    if(action==='neighbor_start'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      const entry=(e.state.neighborAffairs||[]).find(r=>Array.isArray(r?.participantIds)&&r.participantIds.includes(actor.id)&&r.participantIds.includes(person.id)&&!r.monasticClosed);
      if(!entry)return bad('请先点击「要求加入友邻」建立友邻联络。');
      const out=window.NeighborAffairs.start(e,entry.id);
      if(out.ok)n2().save();
      return out;
    }
    return bad('无效的邀约操作。');
  }
  function joinThirdParty(marriageId,lead,{visibility='open',force=false,fee=0,rng=Math.random}={}){
    const e=engine(),actor=n2().actor();
    const m=marriages(e).find(r=>r.id===marriageId);
    if(!actor||!m)return bad('未找到有效的已婚家庭。');
    const grown=p=>window.PrivateHistory?.grown?window.PrivateHistory.grown(p):adult(p);
    if(![actor,m.male,m.female].every(grown))return bad('第三者关系仅限涉事双方及配偶均可参加成人玩法。');
    if(!window.HouseholdRelations?.adults?.(e))return bad('请先开启成人关系与家庭剧情。');
    if(contains(m,actor.id))return bad('你已经是该家庭的配偶，不能作为第三者加入。');
    const role=lead==='female'?'female':'male';
    const target=m[role];
    if(!Array.isArray(m.outsideRelations))m.outsideRelations=[];
    const existing=m.outsideRelations.find(r=>r?.person?.id===actor.id);
    if(existing)return bad(`你已经是该家庭的${existing.state==='open'?'公开':'秘密'}第三者了。`);
    if(force){
      const bal=Number(n2().profile?.(actor.id)?.balance);
      if(!Number.isFinite(bal)||bal<fee)return bad(`余额不足，强行加入需要 ¥${fee.toLocaleString('zh-CN')}（当前 ¥${Number.isFinite(bal)?bal.toLocaleString('zh-CN'):0}），未扣款。`);
      if(!n2().pay(fee,actor.id))return bad('余额不足，未扣款。');
    }else{
      const house=window.HouseholdRelations;
      if(m.forced||actor.countyHouseholdPressure||target.countyHouseholdPressure||target.secretInvitationPreference===false||
         (visibility==='open'&&(target.openRelationshipPreference===false||house.openMode?.(target)==='no'))||
         window.FamilyLife?.related?.(e,actor.id,target.id)||e.romanticPreferenceReason?.(actor,target))
        return bad('对方不愿或目前不适合建立这段关系，未扣费。');
      const appeal=n2().effectiveStat(actor.id,'appeal');
      const rap=Math.min(100,Math.max(0,Number(n2().rapport(target.id))||0));
      const chance=Math.min(0.92,0.28+appeal*0.004+rap*0.004+(house.harmonyChanceBonus?.(e,m)||0));
      if(rng()>=chance)return bad(`${target.name} 暂时拒绝了你的${visibility==='open'?'公开':'秘密'}第三者申请，未扣费。`);
    }
    const row={
      id:'n2third_'+(e.uid++),
      lead:role,
      state:visibility==='open'?'open':'hidden',
      person:actor,
      sinceDay:e.state.day,
      affection:Math.max(55,Number(n2().rapport(target.id))||0),
      source:force?'personal_force':'personal_apply'
    };
    m.outsideRelations.push(row);
    appendThirdPartyLog(e,{
      actorId:actor.id,actorName:actor.name,partnerId:target.id,partnerName:target.name,
      marriageId:m.id,visibility:row.state,action:force?'join_force':'join_apply',
      label:(force?'付费强行成为':'申请成为')+(row.state==='open'?'公开第三者':'秘密第三者'),
      amount:force?-fee:0,ok:true,note:force?`支付 ¥${fee}`:'自愿申请通过'
    });
    n2().save();
    return {ok:true,row,msg:force?`已支付 ¥${fee.toLocaleString('zh-CN')}，强行成为「${target.name}」的${visibility==='open'?'公开':'秘密'}第三者。`:`申请成功！已成为「${target.name}」的${visibility==='open'?'公开':'秘密'}第三者。`};
  }
  const spouseConflictLines={
    argue:[
      '你每次都只顾着讲自己的道理，有没有听我说完？',
      '这点小事至于吗，话赶话说到最后俩人都上火。',
      '本来好好的心情，被你这么一呛声全没了。',
      '行行行，每次吵起来都是我的错，你高兴了吧？'
    ],
    unreasonable:[
      '我不管！你今天不顺着我来，这事就没完！',
      '你就是不够在乎我，连这点无理的要求都不肯答应！',
      '别跟我讲什么逻辑，我就觉得你变了，日子没法过了！',
      '东西一摔转身就走，留下一屋子冷场和沉默。'
    ]
  };
  function spouseConflict(marriageId,mode,{rng=Math.random}={}){
    const e=engine(),actor=n2().actor();
    if(!actor)return bad('请先选择个人主角。');
    const m=marriages(e).find(r=>r.id===marriageId);
    if(!m||!contains(m,actor.id))return bad('仅限当前已婚夫妻本人之间进行此互动。');
    if(!adult(m.male)||!adult(m.female))return bad('此互动仅限双方均满 18 岁的成年夫妻。');
    if(mode!=='argue'&&mode!=='unreasonable')return bad('未知的冲突类型。');
    const clamp=(v,fallback)=>{const n=Number(v);return Math.max(0,Math.min(100,Number.isFinite(n)?n:fallback));};
    const otherKey=m.male.id===actor.id?'female':'male';
    const spouse=m[otherKey];
    const spec=mode==='unreasonable'?{sat:-18,compat:-8,patience:-22,rap:-14,label:'无理取闹'}:{sat:-8,compat:-4,patience:-10,rap:-6,label:'吵架'};
    const prevSat=clamp(m.satisfaction,60);
    const prevCompat=clamp(m.compatibility,60);
    const patObj=e.ensureMarriagePatience?e.ensureMarriagePatience(m):(m.spousePatience||={male:70,female:70});
    const prevPat=clamp(patObj[otherKey],70);
    m.satisfaction=clamp(prevSat+spec.sat,prevSat);
    m.compatibility=clamp(prevCompat+spec.compat,prevCompat);
    patObj[otherKey]=clamp(prevPat+spec.patience,prevPat);
    m.spouseGrievance||={male:'',female:''};
    m.spouseGrievance[otherKey]=mode==='unreasonable'?'对方无理取闹，让人非常疲惫':'近期因琐事发生了争吵';
    const rapDelta=n2().adjustRapport?n2().adjustRapport(spouse.id,spec.rap):0;
    const lines=spouseConflictLines[mode];
    const pick=Math.min(lines.length-1,Math.max(0,Math.floor((Number(rng())||0)*lines.length)));
    const line=lines[pick];
    const risk=(patObj[otherKey]<=15||m.satisfaction<=15)?'（警告：对方忍耐度或满意度已跌至危险阈值，随时可能提出离婚）':'';
    n2().save();
    return {
      ok:true,mode,line,
      deltas:{satisfaction:m.satisfaction-prevSat,compatibility:m.compatibility-prevCompat,patience:patObj[otherKey]-prevPat,rapport:rapDelta},
      after:{satisfaction:m.satisfaction,compatibility:m.compatibility,patience:patObj[otherKey]},
      msg:`【${spec.label}】「${line}」满意度 ${m.satisfaction-prevSat} · 契合度 ${m.compatibility-prevCompat} · 对方忍耐度 ${patObj[otherKey]-prevPat}${rapDelta?' · 熟悉度 '+rapDelta:''}${risk}`
    };
  }
  function thirdInteractionData(e,actor,p){
    const activeThird=getThirdPartyRelation(actor.id,p.id);
    const receivingFee=activeThird?.role==='third';
    const feeRecipient=receivingFee?actor:p,feePayer=receivingFee?p:actor;
    const tpLogs=thirdPartyLogsFor(e,actor.id).filter(r=>r.partnerId===p.id||r.actorId===p.id);
    const recentTransfers=tpLogs.filter(r=>r.ok&&r.payerId&&r.payeeId&&r.marriageId===activeThird?.m.id).slice(0,5);
    const tpPairCount=thirdPartyInteractionCountFor(e,actor.id,p.id);
    const tpDivorceBonusPct=Math.round(thirdPartyDivorceBonus(tpPairCount)*100);
    const hasThirdHistory=Boolean(activeThird||tpLogs.length||tpPairCount>0);
    const newPartnerForDisclose=hasThirdHistory?findNewPartner(e,actor.id,p.id):null;
    const disclosedToCurrentNew=Boolean(newPartnerForDisclose&&(alreadyConfessedThirdParty(e,actor.id,p.id,newPartnerForDisclose)||
      tpLogs.length&&tpLogs.every(r=>Array.isArray(r.disclosedToPartnerIds)&&r.disclosedToPartnerIds.includes(newPartnerForDisclose.partner.id))));
    return {activeThird,receivingFee,feePayer,feeRecipient,tpPairCount,tpDivorceBonusPct,
      hasThirdHistory,newPartnerForDisclose,disclosedToCurrentNew,recentTransfers};
  }
  function thirdInteractionMarkup(ui,actor,p,data){
    const esc=ui.escapeAttr,{activeThird,receivingFee,feePayer,feeRecipient,tpPairCount,tpDivorceBonusPct,
      newPartnerForDisclose,disclosedToCurrentNew,recentTransfers}=data;
    return `<details class="county-plan" id="n2ThirdPartyPlay" open><summary>第三者互动与账本（${activeThird.row.state==='open'?'公开':'秘密'} · 互动 ${tpPairCount} 次 · 亲密 ${clamp100(activeThird.row.affection,55)} · 暴露风险 ${clamp100(activeThird.row.exposureRisk,15)}${tpDivorceBonusPct?' · 离婚风险加成 +'+tpDivorceBonusPct+'%':''}）</summary>
        ${tpDivorceBonusPct?`<p class="item-desc" style="margin:2px 0 6px;">当前因第三者互动 ${tpPairCount} 次带来<strong>离婚风险加成：+${tpDivorceBonusPct}%</strong>${tpPairCount>=10?'（高危：婚变风险大幅上升）':tpPairCount>=4?'（提醒：婚变风险上升）':'（影响轻微）'}</p>`:''}
        ${activeThird.row.state==='pressured'?'':window.M386ExperienceDetails?.activityMarkup(engine(),[actor,p])||''}
        <div data-m398-third-consent hidden>
          <label class="county-opt"><input type="checkbox" data-m398-third> ${esc(actor.name)} 同意本次选择</label>
          <label class="county-opt"><input type="checkbox" data-m398-third> ${esc(p.name)} 同意本次选择</label>
        </div>
        <div class="county-choices m342-couple-actions" aria-label="两人互动">
          <button type="button" class="btn-subtle" data-n2-tp-act="normal">私下温存</button>
          <button type="button" class="btn-subtle" data-n2-tp-act="quick">匆匆一聚</button>
          <button type="button" class="btn-jade" data-n2-tp-act="special">越界亲密</button>
          <button type="button" class="btn-primary" data-n2-tp-act="extreme">失控纠缠</button>
        </div>
        <details class="profile-fold county-plan m342-fees" open><summary>维持费与资助</summary>
        <div class="n2-pref-grid m342-fee-grid">
          <label class="n2-label">维持费 · ${receivingFee?'你收款':'你付款'}<select id="n2TpMaintainTier">
            <option value="gift">礼物安抚 · ¥500</option>
            <option value="steady" selected>稳固关系 · ¥800</option>
            <option value="seal">全面封口维稳 · ¥1,500</option>
          </select></label>
          <label class="n2-label">请求资助 · 你收款<select id="n2TpFeeTier">
             ${Object.entries(tpSubOptions.request_fee).map(([key,t])=>`<option value="${key}" ${key==='mid'?'selected':''}>${t.label} · ${gameCash(t.amount*(n2().hasSuccubusTraining?.(actor.id)?2:1))}</option>`).join('')}
          </select></label>
        </div>
        <p class="item-desc" id="n2TpFeeRoute">维持费：${esc(feePayer.name)} → ${esc(feeRecipient.name)} · ¥800。使用双方个人钱包，不走事务所经费。</p>
        <div class="county-choices m342-couple-actions">
          <button type="button" class="btn-subtle" data-n2-tp-act="maintain">${receivingFee?'收取':'支付'}维持费 · ¥800</button>
          <button type="button" class="btn-subtle" data-n2-tp-act="request_fee">向对方请求资助</button>
        </div></details>
        <details class="profile-fold county-plan m342-detail"><summary>关系处理</summary><div class="county-choices">
          ${disclosedToCurrentNew?`<span class="county-tag">✓ 已告知新伴侣「${esc(newPartnerForDisclose.partner.name)}」</span>`:`<button type="button" class="btn-danger-subtle" id="n2ThirdDiscloseNew">${newPartnerForDisclose?'将这段关系告知新伴侣（'+esc(newPartnerForDisclose.partner.name)+' · 共 '+tpPairCount+' 次）':'向新伴侣坦白（当前暂无新伴侣）'}</button>`}
          ${(()=>{const sp=activeThird.m[activeThird.row.lead==='female'?'male':'female'];const done=sp&&Array.isArray(activeThird.row.confrontedSpouseIds)&&activeThird.row.confrontedSpouseIds.includes(sp.id);return done?`<span class="county-tag">✓ 已向对方伴侣「${esc(sp.name)}」摊牌</span>`:`<button type="button" class="btn-danger-subtle" id="n2ThirdConfrontSpouse">${!sp?'主动找伴侣摊牌（对方暂无在任伴侣）':'主动找对方伴侣摊牌'}</button>`;})()}
          ${activeThird.role==='third'?`<button type="button" class="btn-danger-subtle" id="n2ThirdDemandDivorce">要求对方离婚</button><button type="button" class="btn-primary" id="n2ThirdPaySpouseLeave">付费要求对方伴侣离开（¥${THIRD_PARTY_FORCE_LEAVE_FEE}）</button>`:''}
        </div></details>
        ${recentTransfers.length?`<details class="profile-fold county-plan"><summary>最近收支 · ${recentTransfers.length} 笔</summary>
          <ul>${recentTransfers.map(r=>`<li>第 ${esc(r.day)} 天 · ${esc(r.label)} · ${r.payeeId===actor.id?'收入 +':'支出 −'}${gameCash(Math.abs(r.amount))}</li>`).join('')}</ul>
        </details>`:''}
      </details>`;
  }
  function bindThirdInteraction(ui,root,actor,p,data,reopen){
    const {activeThird,receivingFee,feePayer,feeRecipient,hasThirdHistory}=data;
    const active=()=>{
      if(n2().actor()?.id!==actor.id||!root.isConnected)return false;
      const link=getThirdPartyRelation(actor.id,p.id);
      return !activeThird||link?.row===activeThird.row&&link?.role===activeThird.role;
    };
    root.querySelector('#n2TpMaintainTier')?.addEventListener('change',ev=>{
      if(!active()||!activeThird)return;
      const fee=gameCash(feeTier('maintain',ev.target.value,'steady').fee);
      root.querySelector('#n2TpFeeRoute').textContent=`维持费：${feePayer.name} → ${feeRecipient.name} · ${fee}。使用双方个人钱包，不走事务所经费。`;
      root.querySelector('[data-n2-tp-act=maintain]').textContent=`${receivingFee?'收取':'支付'}维持费 · ${fee}`;
    });
    const thirdConsent=root.querySelector('[data-m398-third-consent]');
    window.M386ExperienceDetails?.bindActivity(root,()=>{
      if(!thirdConsent)return;
      thirdConsent.hidden=!window.M386ExperienceDetails.activitySelection(root).length;
      for(const box of thirdConsent.querySelectorAll('input'))box.checked=false;
    });
    root.querySelectorAll('[data-n2-tp-act]').forEach(btn=>btn.addEventListener('click',()=>{
      if(!active()||!activeThird)return;
      const act=btn.dataset.n2TpAct;
      const variant=act==='maintain'?(root.querySelector('#n2TpMaintainTier')?.value||'steady'):
        act==='request_fee'?(root.querySelector('#n2TpFeeTier')?.value||'mid'):'';
      const privateAct=['normal','quick','special','extreme'].includes(act),run=()=>thirdPartyAction(activeThird.m.id,p.id,act,{variant});
      if(privateAct&&thirdConsent&&!thirdConsent.hidden&&thirdConsent.querySelector('input:not(:checked)')){
        ui.toast?.('请双方分别确认本次选择。','warn');return;
      }
      const out=privateAct?window.M386ExperienceDetails.withActivity(engine(),[actor,p],root,run):run();
      ui.toast?.(out.msg,out.ok?(out.paid===false?'warn':'jade'):'warn');
      if(out.ok)ui.renderAll();
      reopen(out);
    }));
    root.querySelector('#n2ThirdPaySpouseLeave')?.addEventListener('click',()=>{
      if(!active()||!activeThird||activeThird.role!=='third')return;
      const out=paySpouseLeave(activeThird.m.id,p.id);
      ui.toast?.(out.msg,out.ok?'gold':'warn');
      if(out.ok)ui.renderAll();
      reopen(out);
    });
    root.querySelector('#n2ThirdDemandDivorce')?.addEventListener('click',ev=>{
      if(!active()||!activeThird||activeThird.role!=='third')return;
      const btn=ev.currentTarget;
      if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='确认要求对方离婚并顺位交往？';return;}
      const out=demandDivorceAndDate(activeThird.m.id,p.id);
      ui.toast?.(out.msg,out.ok?(out.divorced?'gold':'warn'):'warn');
      if(out.ok)ui.renderAll();
      reopen(out);
    });
    root.querySelector('#n2ThirdConfrontSpouse')?.addEventListener('click',()=>{
      if(!active()||!activeThird)return;
      const out=confrontSpouse(activeThird.m.id,p.id);
      ui.toast?.(out.msg,out.ok?'danger':'warn');
      if(out.ok)ui.renderAll();
      reopen(out);
    });
    root.querySelector('#n2ThirdDiscloseNew')?.addEventListener('click',()=>{
      if(!active()||!hasThirdHistory)return;
      const out=discloseThirdPartyToNewPartner(p.id);
      ui.toast?.(out.msg,out.ok?'gold':'warn');
      if(out.ok)ui.renderAll();
      reopen(out);
    });
  }
  function openThirdPartyPanel(ui,peerId,caseId,{onBack,feedback=''}={}){
    const e=engine(),actor=n2().actor(),p=n2().lookup(peerId);
    const current=adult(actor)&&adult(p)&&window.HouseholdRelations?.adults?.(e)&&getThirdPartyRelation(actor.id,p.id);
    if(!current||current.row.id!==caseId){
      if(onBack)onBack();else ui.closeModal();
      if(feedback)ui.toast?.(feedback,'jade');else ui.toast?.('这段关系已结束，或当前身份不能互动。','warn');
      return;
    }
    const data=thirdInteractionData(e,actor,p),esc=ui.escapeAttr;
    ui.openModal(`<section id="m342ThirdInteraction" class="n2-street-panel m341-action-panel">
      <header class="n2-street-top"><h2 class="section-heading">第三者互动</h2><button type="button" class="btn-subtle" id="m342ThirdBack">返回台账</button></header>
      <p class="item-desc">以 ${esc(actor.name)} 的身份 · 对方：${esc(p.name)}</p>
      <p role="status">${esc(feedback)}</p>
      ${thirdInteractionMarkup(ui,actor,p,data)}</section>`,'n2-street-modal m341-action-sheet m342-third-modal');
    const root=document.getElementById('m342ThirdInteraction');
    document.getElementById('modalSheet').scrollTop=0;
    root.querySelector('#m342ThirdBack').onclick=()=>onBack?onBack():ui.closeModal();
    bindThirdInteraction(ui,root,actor,p,data,out=>openThirdPartyPanel(ui,peerId,caseId,{onBack,feedback:out.msg}));
  }
  function open(ui,person,result={}){
    const onLeave=typeof result?.onLeave==='function'?result.onLeave:null;
    const reopen=(next={})=>open(ui,person,onLeave?{...next,onLeave}:next);
    const x=resolve(person?.id);
    if(!x){ui.toast?.('仅可互动当前有效的成年人物。','warn');return;}
    const {e,actor,friend,dating,family,own}=x, p=x.person;
    const wallet=n2().walletLabel(actor.id),actions=[];
    const privateRecord=journal(actor.id,p.id),shared=Boolean(friend||dating||own),known=Boolean(meets(x));
    if(known){
      if(dating)actions.push(['date','一起去约会'],['wedding','要求结婚领证']);
      else if(friend&&!own)actions.push(['dating','要求正式交往'],['friend_wedding','直接要求结婚']);
    }
    const alreadyFriend=e.isFriendPair(actor.id,p.id);
    const progressionBlock=friend&&e.friendProgressionReason(friend);
    const adultOn=window.HouseholdRelations?.adults?.(e)===true;
    const currentPartner=Boolean(dating||own),showOutsideRequests=!currentPartner;
    const anonAllowed=!currentPartner&&!window.AnonymousLedger?.registered(e,actor.id,p.id);
    const direct=dating&&adultOn?window.PrivateCompanion.datingCheck(e,actor.id,p.id):null;
    const ownMarriage=marriages(e).find(m=>contains(m,actor.id))||null;
    const canNeighbor=Boolean(ownMarriage&&family&&ownMarriage.id!==family.id);
    const neighborEntry=canNeighbor?(e.state.neighborAffairs||[]).find(r=>Array.isArray(r?.participantIds)&&r.participantIds.includes(actor.id)&&r.participantIds.includes(p.id)&&!r.monasticClosed):null;
    const pcThread=adultOn?(e.state.privateCompanionThreads||[]).find(t=>Array.isArray(t?.participantIds)&&t.participantIds.includes(actor.id)&&t.participantIds.includes(p.id)&&!t.monasticClosed&&!t.endedDay):null;
    const pcSocial=adultOn&&!own&&!dating&&window.PrivateCompanion?.socialView?window.PrivateCompanion.socialView(e,actor.id,p.id):null;
    const pcLinked=pcThread?window.PrivateCompanion.linked(e,actor.id).find(x=>x.thread.id===pcThread.id):null;
    const pcDisplayAffinity=Math.max(Number(pcLinked?.value)||0,Number(pcThread?.affinity)||0,Number(pcSocial?.affinity)||0,Number(n2().rapport(p.id))||0);
    const canJoinThemThird=Boolean(family&&!own);
    const canInviteMyThird=Boolean(ownMarriage&&!own&&!contains(ownMarriage,p.id));
    const tpData=thirdInteractionData(e,actor,p);
    const {activeThird,tpPairCount,hasThirdHistory,newPartnerForDisclose,disclosedToCurrentNew}=tpData;
    const talk=window.N2Talk,turn=talk.last(p.id);
    const ready=[actor,p].every(q=>q.n2TalkPreference!==false);
    const status=(dating?'交往中 · 感情 '+dating.affection:own?'伴侣 · 满意度 '+family.satisfaction:friend?'朋友 · 熟悉 '+friend.familiarity:pcThread?'私密伴侣 · 好感 '+pcDisplayAffinity:known?'已认识':'初次见面')+(alreadyFriend&&(dating||own||!friend)?' · 已是朋友':'');
    const greeting=own?'回来啦。今天有什么想跟我说的吗？':dating?'今天想怎么过？我听你的。':known?'又见面了，上次聊得挺开心。':'你好，我叫'+p.name+'。你也是来这边逛逛的？';
    ui.openModal(`<section id="n2RelationshipPanel">
      ${talk.stage(ui,p,{meta:p.age+' 岁 · '+window.N2Town.job(p,actor)+' · '+status,value:n2().rapport(p.id),
        ask:ready?turn?.ask:'',line:ready?turn?.say||greeting:'想自己静一静，今天先不聊了。',mood:turn?.fit?'heart':'calm',closeId:'n2RelativeClose'})}
      <div class="n2-dialogue-controls">
      <p class="n2-feedback" id="n2RelativeFeedback" role="status">${esc(result.msg)}</p>
      ${ready?talk.topicButtons(p.id):''}
      <div class="county-choices n2-related-links">
        <button type="button" class="btn-subtle" id="n2OpenPeerProfile">查看对方资料</button>
        <button type="button" class="btn-primary" id="n2OpenConversation">打探隐私 / 付费强制坦白</button>
        ${window.M3169IndustryStage?.canInvite(p)?'<button type="button" class="btn-jade" id="m3169PlayTogether">一起玩吧</button>':''}
        ${known&&ready?'<button type="button" class="btn-jade" id="n2PeerInvite">约 TA 出门</button>':''}
        ${!alreadyFriend&&!currentPartner?`<button type="button" class="btn-primary" id="n2QuickAddFriend">新增为朋友</button>`:''}
        ${alreadyFriend?`<span class="county-tag">✓ 已是朋友</span>`:''}
        ${currentPartner&&adultOn?`<button type="button" class="btn-subtle" id="m3142OpenCurrentPartner">伴侣私密邀约</button>`:''}
        ${dating?`<button type="button" class="btn-danger-subtle" id="n2ProactiveBreakup">主动要求分手</button>`:''}
        ${own&&adult(actor)&&adult(p)?`<button type="button" class="btn-subtle" id="n2SpouseArgue">吵架</button><button type="button" class="btn-danger-subtle" id="n2SpouseUnreasonable">无理取闹</button>`:''}
        ${own?`<button type="button" class="btn-danger-subtle" id="n2ProactiveDivorce">主动要求离婚</button>`:''}
        ${direct?`<button type="button" class="btn-jade" id="m3149DatingIntimacy" aria-controls="m3149DatingForm" aria-expanded="false" ${direct.reason?'aria-describedby="m3149DatingReason"':''}>交往恩爱</button>`:''}
        ${anonAllowed?`<button type="button" class="btn-subtle" id="n2QuickAnonTogether" aria-describedby="m3150AnonymousHint">${![actor,p].every(q=>window.PrivateHistory?.grown?window.PrivateHistory.grown(q):q?.age>=18)?'匿名者活动（需均可参加成人玩法）':'一起参与匿名者活动'}</button>`:''}
        ${family?`<button type="button" id="n2RelativeFamily" class="btn-subtle">${own?'回家看看':'拜访家庭'}</button>`:''}
      </div>
      ${anonAllowed?'<p class="m3150-anonymous-note" id="m3150AnonymousHint" role="status" tabindex="-1"></p>':''}
      ${window.RelationshipBackground?.bonus(actor,p)>0?'<p class="item-desc">符合你的背景偏好，聊天可多得熟悉度。</p>':''}
      ${direct?`<section class="county-plan m3149-dating" aria-label="交往恩爱">
        <p class="item-desc">本段交往恩爱 <strong id="m3149DatingCount">${window.PrivateHistory.datingCount(dating)}</strong> 次 · 与夫妻恩爱分开</p>
        ${direct.reason?`<p id="m3149DatingReason" class="item-desc">${esc(direct.reason)}</p>`:''}
        <form id="m3149DatingForm" hidden><fieldset><legend>两人分别确认这一次</legend>
          ${[actor,p].map(who=>`<label class="m3149-dating-check"><input type="checkbox" name="datingConsent" value="${esc(who.id)}"> ${esc(who.name)} · 本人同意</label>`).join('')}
          ${window.M386ExperienceDetails?.activityMarkup(e,[actor,p])||''}
          <div class="county-choices"><button type="submit" class="btn-primary" disabled>完成并记 1 次</button><button type="button" id="m3149DatingCancel" class="btn-subtle">取消</button></div>
        </fieldset></form><p class="item-desc n2-feedback" id="m3149DatingStatus" role="status" tabindex="-1"></p>
      </section>`:''}
      ${actions.length?`<details class="n2-words" id="n2Steps" open><summary>${dating?'主动推进：约会与结婚':friend?'主动推进：交往或结婚':'主动推进：成为朋友'}</summary>
        <p class="item-desc">${dating?'感情度达到 72，或约会至少两次且感情度达到 65，可要求结婚领证。':friend?'通过聊天深入：熟悉度 ≥ 50 可要求交往，熟悉度 ≥ 72 可直接要求结婚。':'添加朋友不要求熟悉度。'}</p>
        ${dating?`<label class="n2-label">约会地点 · ${wallet} ¥${n2().balance().toLocaleString()}<select id="n2DateSpot">
          ${window.GAME_CONFIG.DATE_SPOTS.map(spot=>`<option value="${spot.id}">${esc(spot.name)} · ${spot.cost?'¥'+spot.cost:'免费'}</option>`).join('')}
        </select></label><div id="n2DatePreview" aria-live="polite"></div>`:''}
        ${progressionBlock?'<p class="item-desc">暂不可进阶：'+esc(progressionBlock)+'</p>':''}
        <label><input type="checkbox" id="n2RelativeActor"> ${esc(actor.name)} 本人同意本次邀请</label>
        <label><input type="checkbox" id="n2RelativeTarget"> ${esc(p.name)} 本人同意本次邀请</label>
        <div class="county-choices">${actions.map(([key,label])=>`<button type="button" class="btn-subtle" data-n2-relative="${key}" ${(['dating','friend_wedding'].includes(key)&&(progressionBlock||(friend?.familiarity||0)<(key==='dating'?50:72)))?'disabled':''}>${label}</button>`).join('')}</div>
      </details>`:''}
      ${showOutsideRequests?`<details class="n2-words" id="n2AdultRequests" ${canNeighbor?'open':''}><summary>${ownMarriage?'关系邀约 · 友邻、私密伴侣、第三者':'关系邀约 · 私密伴侣、第三者'}</summary>
        ${!adultOn?'<p class="item-desc">尚未开启成人关系与家庭剧情。</p><button type="button" class="btn-primary" id="n2EnableAdultInline">一键开启成人关系与家庭剧情</button>':`
        <p class="item-desc">${canNeighbor?'双方均已结婚且分属不同家庭，可优先加入友邻往来。':'可在聊天深入后主动添加私密伴侣或加入第三者关系。'}</p>
        <label><input type="checkbox" id="n2AdultConsent"> 确认双方自愿发起本次关系邀约</label>
        ${canNeighbor?`<div class="county-plan"><strong>婚后友邻往来${neighborEntry?' · 当前好感 '+neighborEntry.affection+'/100（'+({neighbor:'友邻阶段',secret:'秘密友邻',exposed:'已公开'}[neighborEntry.status]||'已建立')+'）':''}</strong>
          <div class="county-choices">
            ${!neighborEntry||neighborEntry.status==='neighbor'?`<button type="button" class="btn-primary" data-n2-adult-act="neighbor_chat">${neighborEntry?'友邻聊天 · 加好感':'加入友邻'}</button>`:''}
            ${neighborEntry?.status==='neighbor'?`<button type="button" class="btn-jade" data-n2-adult-act="neighbor_start">发展秘密友邻${neighborEntry.affection<70?'（需好感70）':''}</button>`:''}
            <button type="button" class="btn-subtle" data-n2-adult-jump="neighbors">友邻台账</button>
          </div></div>`:''}
        ${!dating?`<div class="county-plan"><strong>私密伴侣${pcThread?' · 已建立':' · 好感 '+pcDisplayAffinity+'/60'}</strong>
          <div class="county-choices">
            ${pcThread?'<button type="button" class="btn-primary" data-n2-adult-jump="private-companion">私密伴侣台账</button>':`
              <button type="button" class="btn-subtle" data-n2-adult-act="pc_social">聊天加好感</button>
              <button type="button" class="btn-primary" data-n2-adult-act="pc_start">添加私密伴侣</button>
              <button type="button" class="btn-subtle" data-n2-adult-act="pc_letter">寄出邀请</button>`}
          </div></div>`:''}
        ${canJoinThemThird||canInviteMyThird?`<div class="county-plan"><strong>第三者关系邀约</strong>
          <div class="county-choices">
            ${canJoinThemThird&&!(activeThird?.role==='third'&&activeThird.row.state==='open')?`<button type="button" class="btn-subtle" data-n2-adult-act="third_public_apply">申请公开关系</button>
              <button type="button" class="btn-primary" data-n2-adult-act="third_public_force">付费强制公开关系<span class="n2-relation-price">¥${FORCE_PUBLIC_THIRD_FEE.toLocaleString()}</span></button>`:''}
            ${canJoinThemThird&&activeThird?.role==='third'&&activeThird.row.state==='open'?'<span class="county-tag">✓ 已是公开第三者</span>':''}
            ${canJoinThemThird&&!(activeThird?.role==='third'&&activeThird.row.state==='hidden')?`<button type="button" class="btn-subtle" data-n2-adult-act="third_secret_apply">申请秘密关系</button>
              <button type="button" class="btn-primary" data-n2-adult-act="third_secret_force">付费强制秘密关系<span class="n2-relation-price">¥${FORCE_SECRET_THIRD_FEE.toLocaleString()}</span></button>`:''}
            ${canJoinThemThird&&activeThird?.role==='third'&&activeThird.row.state==='hidden'?'<span class="county-tag">✓ 已是秘密第三者</span>':''}
            ${canInviteMyThird&&activeThird?.role!=='lead'?'<button type="button" class="btn-subtle" data-n2-adult-act="third_invite_mine">邀对方加入我家</button>':''}
            ${canInviteMyThird&&activeThird?.role==='lead'?'<span class="county-tag">✓ 对方已是你家第三者</span>':''}
            <button type="button" class="btn-subtle" data-n2-adult-jump="outside">第三者台账</button>
          </div></div>`:''}`}
      </details>`:''}
      ${known&&(shared||privateRecord.history?.length)?`<details class="county-plan" id="n2PersonalRelationTools"><summary>本人的礼物与谈心</summary>
      ${shared?`<label><input id="n2ToolsMe" type="checkbox"> ${esc(actor.name)} 本人同意本次操作</label>
      <label><input id="n2ToolsThem" type="checkbox"> ${esc(p.name)} 本人同意本次操作</label>
      <label>选择礼物 <select id="n2PersonalGift">${(()=>{
        const allowAdult=Boolean(window.HouseholdRelations?.adults?.(e)&&adult(actor)&&adult(p));
        const cats=['日常心意','浪漫礼赠',...(allowAdult?['私密礼盒']:[])];
        return cats.map(cat=>{
          const items=Object.entries(personalGifts).filter(([,g])=>g.cat===cat&&(!g.adultOnly||allowAdult));
          return `<optgroup label="${cat}${cat==='私密礼盒'?'（成人）':''}">${items.map(([key,g])=>{
            const fav=giftFavorite(g,p);
            const bonus=`关系+${g.gain+(fav?3:0)}${g.compat?'·契合+'+g.compat:''}`;
            return `<option value="${key}">${fav?'★ ':''}${g.name} · ¥${g.cost}（${bonus}${fav?' · 投其所好':''}）</option>`;
          }).join('')}</optgroup>`;
        }).join('');
      })()}</select></label>
      <div class="county-choices"><button type="button" class="btn-subtle" data-n2-tool="gift">送礼（${wallet}）</button>
      <button type="button" class="btn-subtle" data-n2-tool="repair">修复谈心（免费）</button>
      ${friend||dating?`<button type="button" class="btn-danger-subtle" data-n2-tool="end">${dating?'双方结束交往':'双方结束友谊'}</button>`:''}</div>`:''}
      <h3>本人的来往记录</h3>${privateRecord.history?.length?`<ol>${privateRecord.history.map(r=>`<li>第 ${r.day} 天 · ${esc(r.label)}</li>`).join('')}</ol>`:'<p>暂无个人记录。</p>'}
      </details>`:''}
      ${activeThird&&adult(actor)&&adult(p)?thirdInteractionMarkup(ui,actor,p,tpData):''}
      ${!activeThird&&hasThirdHistory&&adult(actor)&&adult(p)?`<details class="county-plan" id="n2ThirdPartyHistory" open><summary>过往第三者记录与坦白（累计互动 ${tpPairCount} 次）</summary>
        <p class="item-desc">原第三者关系已结束、转正或原配已离异，仍可向当前新伴侣坦白过往经历（共 ${tpPairCount} 次）。</p>
        <div class="county-choices">
          ${disclosedToCurrentNew?`<span class="county-tag">✓ 已告知新伴侣「${esc(newPartnerForDisclose.partner.name)}」</span>`:`<button type="button" class="btn-danger-subtle" id="n2ThirdDiscloseNew">${newPartnerForDisclose?'将这段过往关系告知新伴侣（'+esc(newPartnerForDisclose.partner.name)+' · 共 '+tpPairCount+' 次）':'向新伴侣坦白（当前暂无新伴侣）'}</button>`}
        </div>
      </details>`:''}
      ${talk.history(ui,p.id)}</div></section>`,'n2-dialogue-sheet');
    const root=document.getElementById('n2RelationshipPanel');
    talk.mount(ui,root,result.entry?'[data-n2-reply-line], [data-n2-say]':'',onLeave);
    talk.bindTopics(ui,root,p.id,out=>reopen(out));
    const active=()=>n2().actor()?.id===actor.id&&root.isConnected;
    const datingForm=root.querySelector('#m3149DatingForm'),datingTrigger=root.querySelector('#m3149DatingIntimacy');
    if(datingForm&&datingTrigger){
      const checks=[...datingForm.querySelectorAll('[name=datingConsent]')],submit=datingForm.querySelector('[type=submit]');
      const status=root.querySelector('#m3149DatingStatus');
      const show=msg=>{status.textContent=msg;status.focus({preventScroll:true});};
      const sync=()=>{submit.disabled=!checks.every(input=>input.checked);};
      let stamp;
      const close=()=>{
        datingForm.reset();datingForm.hidden=true;datingTrigger.setAttribute('aria-expanded','false');sync();
      };
      datingTrigger.onclick=()=>{
        if(!active())return;
        if(!datingForm.hidden){close();return;}
        const access=window.PrivateCompanion.datingCheck(e,actor.id,p.id);
        if(access.reason){show(access.reason);return;}
        stamp={day:e.state.day,pairId:access.context.pair.id,count:window.PrivateHistory.datingCount(access.context.pair)};
        datingForm.reset();datingForm.hidden=false;datingTrigger.setAttribute('aria-expanded','true');sync();checks[0].focus();
      };
      datingForm.addEventListener('change',sync);
      window.M386ExperienceDetails?.bindActivity(datingForm,()=>{for(const choice of checks)choice.checked=false;sync();});
      datingForm.querySelector('#m3149DatingCancel').onclick=()=>{close();datingTrigger.focus({preventScroll:true});};
      datingForm.onsubmit=event=>{
        event.preventDefault();
        if(!active()||datingForm.hidden||submit.disabled||!checks.every(input=>input.checked))return;
        submit.disabled=true;
        const run=()=>window.PrivateCompanion.completeDating(e,actor.id,p.id,checks.map(input=>input.value),stamp);
        const out=window.M386ExperienceDetails?window.M386ExperienceDetails.withActivity(e,[actor,p],datingForm,run):run();
        close();
        if(out.ok)root.querySelector('#m3149DatingCount').textContent=out.count;
        show(out.msg);
      };
    }
    const place=root.querySelector('#n2DateSpot');
    if(place){
      const show=()=>{
        if(!active())return;
        root.querySelectorAll('#n2Steps input').forEach(input=>input.checked=false);
        window.N2Life.preview(ui,root.querySelector('#n2DatePreview'),actor,p,placeKey(place.value));
        const spot=window.GAME_CONFIG.DATE_SPOTS.find(s=>s.id===place.value);
        root.querySelector('[data-n2-relative=date]').textContent='一起去约会 · '+(spot.cost?'¥'+spot.cost:'免费');
      };
      place.onchange=show;
      root.querySelector('#n2Steps').ontoggle=ev=>{if(ev.currentTarget.open)show();};
      show();
    }
    root.querySelectorAll('#n2Steps [data-n2-relative]').forEach(btn=>btn.onclick=()=>{
      if(!active())return;
      const out=relationship(p.id,btn.dataset.n2Relative,{spotId:place?.value,confirmed:root.querySelector('#n2RelativeActor').checked&&root.querySelector('#n2RelativeTarget').checked});
      if(out.ok){
        remember(x,out.momentId?place.selectedOptions[0].textContent:actions.find(([key])=>key===btn.dataset.n2Relative)?.[1]||'个人互动');
        ui.renderAll?.();
        if(out.momentId)return window.N2Moments.open(ui,out.momentId,out.msg);
        if(out.marriage)return window.N2Relations.family(ui,out.marriage,out.msg);
        reopen(out);
      }
      else for(const input of root.querySelectorAll('#n2Steps input'))input.checked=false;
      const feedback=document.getElementById('n2RelativeFeedback');if(feedback)feedback.textContent=out.msg;
    });
    root.querySelector('#n2EnableAdultInline')?.addEventListener('click',()=>{
      if(!active())return;
      window.CountyChronicle?.setAdults(e,true);ui.renderAll?.();reopen({msg:'已开启成人关系与家庭剧情。'});
      const d=document.getElementById('n2AdultRequests');if(d)d.open=true;
    });
    root.querySelectorAll('[data-n2-adult-act]').forEach(btn=>btn.onclick=()=>{
      if(!active())return;
      const out=proactiveAdult(p.id,btn.dataset.n2AdultAct,{confirmed:Boolean(root.querySelector('#n2AdultConsent')?.checked)});
      ui.toast?.(out.msg,out.ok?'jade':'warn');
      if(out.ok){ui.renderAll?.();reopen(out);const d=document.getElementById('n2AdultRequests');if(d)d.open=true;}
      else{
        const feedback=document.getElementById('n2RelativeFeedback');if(feedback)feedback.textContent=out.msg;
      }
    });
    root.querySelectorAll('[data-n2-adult-jump]').forEach(btn=>btn.onclick=()=>{
      if(!active())return;
      ui.closeModal();ui.manageSubTab=btn.dataset.n2AdultJump;ui.setTab('manage');
    });
    root.querySelectorAll('[data-n2-tool]').forEach(btn=>btn.onclick=()=>{
      if(!active())return;
      const out=personal(p.id,btn.dataset.n2Tool,{key:root.querySelector('#n2PersonalGift')?.value,
        note:root.querySelector('#n2PersonalNote')?.value,actorConfirmed:root.querySelector('#n2ToolsMe')?.checked,
        targetConfirmed:root.querySelector('#n2ToolsThem')?.checked});
      if(out?.ok){ui.renderAll?.();open(ui,p);const details=document.getElementById('n2PersonalRelationTools');if(details)details.open=true;}
      else if(out&&btn.dataset.n2Tool!=='note')for(const input of root.querySelectorAll('#n2ToolsMe,#n2ToolsThem'))input.checked=false;
      const feedback=document.getElementById('n2RelativeFeedback');if(feedback)feedback.textContent=out?.msg||'操作未完成。';
    });
    root.querySelector('#m3142OpenCurrentPartner')?.addEventListener('click',()=>{
      if(active()&&window.M3PartnerInvites?.view()?.other.id===p.id)
        window.M3PartnerInvites.open(ui,'',()=>reopen(),{backLabel:'返回对话'});
    });
    root.querySelector('#n2OpenPeerProfile')?.addEventListener('click',()=>active()&&n2().openPeerProfile?.(ui,p));
    root.querySelector('#n2OpenConversation').onclick=()=>active()&&window.N2Conversation.open(ui,p);
    root.querySelector('#m3169PlayTogether')?.addEventListener('click',()=>active()&&window.M3169IndustryStage.dialog(ui,p,()=>open(ui,p,result)));
    root.querySelector('#n2PeerInvite')?.addEventListener('click',()=>active()&&window.N2Life.open(ui,'invite','',p.id));
    root.querySelector('#n2QuickAddFriend')?.addEventListener('click',()=>{
      if(!active()||isCurrentPartner(p.id))return;
      const r=e.addPersonalFriend(p.id);
      if(r.ok){ui.renderAll();ui.toast?.(r.msg,'jade');}
      reopen(r);
    });
    root.querySelector('#n2QuickAnonTogether')?.addEventListener('click',()=>{
      if(!active())return;
      const show=msg=>{
        const note=root.querySelector('#m3150AnonymousHint');
        if(note){note.textContent=msg;note.scrollIntoView({block:'nearest'});note.focus({preventScroll:true});}
      };
      if(![actor,p].every(q=>window.PrivateHistory?.grown?window.PrivateHistory.grown(q):q?.age>=18))return show('匿名者活动仅限双方均可参加成人玩法。');
      if(window.HouseholdRelations?.adults?.(e)!==true)return show('请先开启成人关系与家庭剧情。');
      const r=window.AnonymousLedger?.chooseTogether?.(ui,e,p.id)||{ok:false,msg:'匿名者活动模块未就绪。'};
      if(!r.ok)show(r.msg);
    });
    root.querySelector('#n2ProactiveBreakup')?.addEventListener('click',ev=>{
      if(!active()||!dating)return;
      const btn=ev.currentTarget;
      if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='确认分手（记为前任）？';return;}
      const out=e.breakupDating(dating.id,'个人主角主动提出分手',true);
      if(out?.ok){e.saveGame?.();ui.renderAll();ui.toast?.(out.msg||'已分手并记录前任。','gold');ui.closeModal();}
      else ui.toast?.(out?.msg||'分手操作失败。','warn');
    });
    const runSpouseConflict=mode=>{
      if(!active()||!own||!family)return;
      const out=spouseConflict(family.id,mode);
      if(out?.ok){ui.renderAll();ui.toast?.(out.msg,mode==='unreasonable'?'danger':'warn');reopen(out);}
      else open(ui,p,out||{ok:false,msg:'当前无法执行该互动。'});
    };
    bindThirdInteraction(ui,root,actor,p,tpData,reopen);
    root.querySelector('#n2SpouseArgue')?.addEventListener('click',()=>runSpouseConflict('argue'));
    root.querySelector('#n2SpouseUnreasonable')?.addEventListener('click',()=>runSpouseConflict('unreasonable'));
    root.querySelector('#n2ProactiveDivorce')?.addEventListener('click',ev=>{
      if(!active()||!own||!family)return;
      const btn=ev.currentTarget;
      if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='确认离婚（记为前配偶）？';return;}
      const out=e.adviseDivorce(family.id);
      if(out?.ok){e.saveGame?.();ui.renderAll();ui.toast?.(out.msg||'已离婚并记录前配偶。','gold');ui.closeModal();}
      else ui.toast?.(out?.msg||'离婚操作失败。','warn');
    });
    const fam=root.querySelector('#n2RelativeFamily');if(fam)fam.onclick=()=>active()&&window.N2Relations.family(ui,family);
  }
  function family(ui,m,feedback=''){
    const e=engine(),actor=n2().actor();
    m=marriages(e).find(p=>p.id===m?.id);
    if(!m||!actor||![m.male,m.female].every(adult))return ui.toast('这户家庭现在不方便接待。','warn');
    const openThirds=publicThirdParties(m);
    const openThirdPeople=openThirds.map(r=>r.person).filter(Boolean);
    const own=contains(m,actor.id),isOpenThirdSelf=openThirdPeople.some(p=>p.id===actor.id);
    const isSecretThirdSelf=!own&&!isOpenThirdSelf&&secretThirdParties(m).some(r=>r.person.id===actor.id);
    const homeLike=own||isOpenThirdSelf||isSecretThirdSelf;
    const couple=[m.male,m.female],allMembers=[...couple,...openThirdPeople];
    const people=own?couple:[...couple,actor];
    const book=visitLog(actor,m),visited=book.day===e.state.day;
    const familiar=homeLike||couple.some(p=>n2().known(p.id));
    const log=(own?m:book).n2FamilyDays||[];
    const done=pastime(log.find(row=>row.day===e.state.day)?.activity);
    const showPlans=own||(!isOpenThirdSelf&&!isSecretThirdSelf&&familiar&&window.HouseholdRelations.adults(e));
    const thirdLabel=openThirdPeople.length?' · 公开第三者：'+openThirdPeople.map(p=>p.name).join('、'):'';
    const title=own?'我们的家':isOpenThirdSelf?'我的家（公开第三者）':isSecretThirdSelf?'我的家（秘密第三者）':m.male.name+'与'+m.female.name+'的家';
    const status=(own?'家庭满意度 '+Number(m.satisfaction||0)+'/100':isOpenThirdSelf?'我的原家庭 · 公开第三者':isSecretThirdSelf?'秘密往来家庭 · 仅本人可见':visited?'今天的客人 · '+actor.name:familiar?'街坊家门前':'初次见面')+thirdLabel;
    const say=done?done.say:homeLike?'今天难得都在家，你想一起做点什么？':visited?'快进来！正好烧了一壶水，咱们坐坐。':
      familiar?'来啦！今天有空的话，进屋坐一会儿吧。':'你好呀，咱们先在门口聊两句吧。';
    ui.openModal(`<section id="n2FamilyPanel">
      <div id="n2FamilyPhoto"></div><div class="n2-dialogue-controls">
      <p class="n2-speech">${esc(say)}</p>
      <p class="n2-feedback" id="n2FamilyFeedback" role="status">${esc(feedback)}</p>
      ${openThirdPeople.length?`<p class="item-desc">家庭公开成员：${esc(m.male.name)}、${esc(m.female.name)}、${openThirdPeople.map(p=>esc(p.name)+'（公开第三者）').join('、')}</p>`:''}
      <div class="n2-family-actions">
        ${own?'<button type="button" id="m3FamilyMarriage" class="btn-subtle">婚姻与隐情</button><button type="button" id="m34FamilyInvite" class="btn-subtle">伴侣私密邀约</button>':''}
        ${!homeLike&&familiar&&!visited?'<button type="button" id="n2FamilyVisit" class="btn-primary">进门拜访</button>':''}
        ${couple.filter(p=>p.id!==actor.id).map(p=>`<button type="button" class="btn-jade" data-n2-family-talk="${esc(p.id)}">和${esc(p.name)}聊聊</button>`).join('')}
        ${openThirdPeople.filter(p=>p.id!==actor.id).map(p=>`<button type="button" class="btn-subtle" data-n2-family-talk="${esc(p.id)}">和${esc(p.name)}聊聊（公开第三者）</button>`).join('')}
      </div>
      ${homeLike||visited?`<div class="n2-replies"><h3>${done?'今天一起做的事':'今天一起做些什么？'}</h3>
        ${done?`<strong>${done.name} · 明天再来</strong>`:Object.entries(pastimes).map(([id,x])=>`<button class="n2-choice" type="button" data-n2-together="${id}">${x.name}</button>`).join('')}
      </div>`:''}
      ${log.length?`<details class="n2-words"><summary>${own?'家庭相册':'我的拜访日记'} · ${log.length} 段回忆</summary>
        <ol>${log.map(row=>`<li><small>第 ${Number(row.day)} 天 · ${esc(pastime(row.activity)?.name)}</small><br>${esc(pastime(row.activity)?.say)}</li>`).join('')}</ol>
      </details>`:''}
      ${showPlans?`<details class="n2-words" id="n2FamilyPlans"><summary>${own?'商量家庭计划':'商量家庭关系'}</summary>
        ${people.map(p=>`<label><input type="checkbox" data-n2-family-consent="${esc(p.id)}"> ${esc(p.name)} 本人同意</label>`).join('')}
        ${own?'<div class="county-choices"><button type="button" id="n2FamilyBirth" class="btn-subtle">提出自愿子女计划</button><button type="button" id="n2FamilyDivorce" class="btn-danger-subtle">主动要求离婚</button></div>':
        `<label class="n2-label">申请与谁建立第三方关系<select id="n2FamilyLead"><option value="male">${esc(m.male.name)}</option><option value="female">${esc(m.female.name)}</option></select></label>
        <p class="item-desc">可普通申请或付费强行加入（仅限成年角色，公开 ¥${FORCE_PUBLIC_THIRD_FEE} / 秘密 ¥${FORCE_SECRET_THIRD_FEE}）。</p>
        <div class="county-choices">
          <button type="button" id="n2FamilyApply" class="btn-subtle">自愿申请</button>
          <button type="button" id="n2FamilyPublicApply" class="btn-subtle">要求成为公开第三者</button>
          <button type="button" id="n2FamilyPublicForce" class="btn-primary">付费强行公开第三者（¥${FORCE_PUBLIC_THIRD_FEE}）</button>
        </div>`}
      </details>`:''}
      <button id="n2FamilyClose" type="button" class="btn-subtle">离开</button></div></section>`,'n2-dialogue-sheet',{viewKey:'family:'+m.id});
    const pane=document.getElementById('n2FamilyPanel');
    const active=()=>pane.isConnected&&actor.id===n2().actor()?.id;
    pane.querySelector('#m3FamilyMarriage')?.addEventListener('click',()=>{if(active())window.M3Marriage.open(ui);});
    pane.querySelector('#m34FamilyInvite')?.addEventListener('click',()=>{if(active())window.M3PartnerInvites.open(ui);});
    window.N2Talk.postcard(ui,pane.querySelector('#n2FamilyPhoto'),{scene:done?.scene||'old_town_lane',people:couple,title,note:status,mood:own?'heart':'calm'});
    document.getElementById('modalSheet').scrollTop=0;
    const run=(kind,activity)=>{
      if(!active())return;
      const consentIds=[...pane.querySelectorAll('[data-n2-family-consent]:checked')].map(el=>el.dataset.n2FamilyConsent);
      const out=household(m.id,kind,{lead:pane.querySelector('#n2FamilyLead')?.value,consentIds,activity});
      if(out.ok){
        ui.renderAll();
        family(ui,m,out.msg);
      }else{
        const info=pane.querySelector('#n2FamilyFeedback');
        info.textContent=out.msg;
        info.scrollIntoView({block:'nearest'});
        pane.querySelectorAll('[data-n2-family-consent]').forEach(el=>{el.checked=false;});
      }
    };
    for(const [selector,kind] of [['#n2FamilyVisit','visit'],['#n2FamilyBirth','birth'],['#n2FamilyApply','apply']]){
      pane.querySelector(selector)?.addEventListener('click',()=>run(kind));
    }
    pane.querySelectorAll('[data-n2-together]').forEach(b=>b.onclick=()=>run('together',b.dataset.n2Together));
    pane.querySelectorAll('[data-n2-family-talk]').forEach(b=>b.onclick=()=>active()&&open(ui,n2().lookup(b.dataset.n2FamilyTalk)));
    pane.querySelector('#n2FamilyLead')?.addEventListener('change',()=>pane.querySelectorAll('input').forEach(el=>el.checked=false));
    pane.querySelector('#n2FamilyDivorce')?.addEventListener('click',ev=>{
      if(!active()||!own)return;
      const btn=ev.currentTarget;
      if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='确认离婚（记为前配偶）？';return;}
      const out=e.adviseDivorce(m.id);
      if(out?.ok){e.saveGame?.();ui.renderAll();ui.toast?.(out.msg||'已离婚并记录前配偶。','gold');ui.closeModal();}
      else ui.toast?.(out?.msg||'离婚操作失败。','warn');
    });
    pane.querySelector('#n2FamilyPublicApply')?.addEventListener('click',()=>{
      if(!active()||own)return;
      const out=joinThirdParty(m.id,pane.querySelector('#n2FamilyLead')?.value||'male',{visibility:'open',force:false,fee:0});
      ui.toast?.(out.msg,out.ok?'jade':'warn');
      if(out.ok){ui.renderAll();family(ui,m,out.msg);}
      else{const info=pane.querySelector('#n2FamilyFeedback');if(info)info.textContent=out.msg;}
    });
    pane.querySelector('#n2FamilyPublicForce')?.addEventListener('click',()=>{
      if(!active()||own)return;
      const out=joinThirdParty(m.id,pane.querySelector('#n2FamilyLead')?.value||'male',{visibility:'open',force:true,fee:FORCE_PUBLIC_THIRD_FEE});
      ui.toast?.(out.msg,out.ok?'jade':'warn');
      if(out.ok){ui.renderAll();family(ui,m,out.msg);}
      else{const info=pane.querySelector('#n2FamilyFeedback');if(info)info.textContent=out.msg;}
    });
    pane.querySelector('#n2FamilyClose').onclick=()=>ui.closeModal();
  }
  function datingVisit(ui,d,feedback=''){
    const e=engine(),actor=n2().actor();
    d=(e.state.dating||[]).find(p=>p.id===d?.id);
    if(!d||!actor||![d.male,d.female].every(adult))return ui.toast('这对交往中的街坊现在不便接待。','warn');
    const own=contains(d,actor.id),couple=[d.male,d.female];
    const p=n2().profile(actor.id);
    const key='dating:'+d.id;
    const book=p.visits?.[key]||{};
    const visited=book.day===e.state.day;
    const familiar=own||couple.some(q=>n2().known(q.id));
    const log=(own?d:book).n2DatingDays||[];
    const done=pastime(log.find(row=>row.day===e.state.day)?.activity);
    const title=own?'我们的二人时光':d.male.name+'与'+d.female.name+'（交往中）';
    const status=`交往中 · 感情 ${Number(d.affection||0)}/100 · 契合 ${Number(d.compatibility||0)}/100`;
    const say=done?done.say:own?'难得聚在一起，今天想一起做点什么？':visited?'快请坐！正好刚泡好茶，一块儿聊会儿。':
      familiar?'真巧呀，要不要一起坐下来聊两句？':'你好呀，我们正在这儿逛逛，有空打个招呼吧。';
    ui.openModal(`<section id="n2DatingVisitPanel">
      <div id="n2DatingVisitPhoto"></div><div class="n2-dialogue-controls">
      <p class="n2-speech">${esc(say)}</p>
      <p class="n2-feedback" id="n2DatingVisitFeedback" role="status">${esc(feedback)}</p>
      <div class="county-choices">
        ${own?'<button type="button" id="m34DatingInvite" class="btn-subtle">伴侣私密邀约</button>':''}
        ${!own&&familiar&&!visited?'<button type="button" id="n2DatingDoVisit" class="btn-primary">上门拜访</button>':''}
        ${couple.filter(q=>q.id!==actor.id).map(q=>`<button type="button" class="btn-jade" data-n2-dating-talk="${esc(q.id)}">和${esc(q.name)}聊聊</button>`).join('')}
        ${couple.filter(q=>q.id!==actor.id).map(q=>`<button type="button" class="btn-subtle" data-n2-dating-profile="${esc(q.id)}">查看${esc(q.name)}资料</button>`).join('')}
      </div>
      ${own||visited?`<div class="n2-replies"><h3>${done?'今天一起做的事':'今天一起做些什么？'}</h3>
        ${done?`<strong>${done.name} · 明天再来</strong>`:Object.entries(pastimes).map(([id,x])=>`<button class="n2-choice" type="button" data-n2-dating-together="${id}">${x.name}</button>`).join('')}
      </div>`:''}
      ${log.length?`<details class="n2-words"><summary>${own?'交往回忆录':'我的拜访日记'} · ${log.length} 段回忆</summary>
        <ol>${log.map(row=>`<li><small>第 ${Number(row.day)} 天 · ${esc(pastime(row.activity)?.name)}</small><br>${esc(pastime(row.activity)?.say)}</li>`).join('')}</ol>
      </details>`:''}
      <button id="n2DatingVisitClose" type="button" class="btn-subtle">离开</button></div></section>`,'n2-dialogue-sheet');
    const pane=document.getElementById('n2DatingVisitPanel');
    const active=()=>pane.isConnected&&actor.id===n2().actor()?.id;
    pane.querySelector('#m34DatingInvite')?.addEventListener('click',()=>{if(active())window.M3PartnerInvites.open(ui);});
    window.N2Talk.postcard(ui,pane.querySelector('#n2DatingVisitPhoto'),{scene:done?.scene||'park',people:couple,title,note:status,mood:own?'heart':'calm'});
    document.getElementById('modalSheet').scrollTop=0;
    pane.querySelector('#n2DatingDoVisit')?.addEventListener('click',()=>{
      if(!active())return;
      if([d.male,d.female].some(q=>q.n2VisitPreference===false))return datingVisit(ui,d,'这对情侣现在不便接待。');
      couple.filter(q=>q.id!==actor.id).forEach(q=>n2().recognize(q));
      p.visits ||= {};p.visits[key]={...(p.visits[key]||{}),day:e.state.day};
      n2().personalProgress?.('visit');n2().save();ui.renderAll();
      datingVisit(ui,d,'拜访完成，已认识这对交往中的两位成员。');
    });
    pane.querySelectorAll('[data-n2-dating-together]').forEach(b=>b.onclick=()=>{
      if(!active())return;
      const actId=b.dataset.n2DatingTogether;
      if(!Object.hasOwn(pastimes,actId))return;
      p.visits ||= {};p.visits[key] ||= {};
      const targetBook=own?d:p.visits[key];
      const list=Array.isArray(targetBook.n2DatingDays)?targetBook.n2DatingDays:[];
      if(list.some(entry=>entry.day===e.state.day))return datingVisit(ui,d,'今天已经一起度过一段时光，明天再来吧。');
      const peers=couple.filter(q=>q.id!==actor.id);
      let message=peers.map(q=>q.name+' 熟悉度 +'+n2().gainRapport(q.id,4)).join(' · ');
      if(own){
        const before=Number.isFinite(d.affection)?d.affection:50;
        d.affection=Math.min(100,before+3);
        message+=' · 感情度 +'+(d.affection-before);
      }
      targetBook.n2DatingDays=[{day:e.state.day,activity:actId},...list].slice(0,12);
      n2().personalProgress?.('visit');n2().save();ui.renderAll();
      datingVisit(ui,d,message);
    });
    pane.querySelectorAll('[data-n2-dating-talk]').forEach(b=>b.onclick=()=>active()&&open(ui,n2().lookup(b.dataset.n2DatingTalk)));
    pane.querySelectorAll('[data-n2-dating-profile]').forEach(b=>b.onclick=()=>active()&&n2().openPeerProfile?.(ui,n2().lookup(b.dataset.n2DatingProfile)));
    pane.querySelector('#n2DatingVisitClose').onclick=()=>ui.closeModal();
  }
  const isCurrentPartner=id=>{const x=resolve(id);return Boolean(x?.dating||x?.own);};
  window.N2Relations={open,isCurrentPartner,openThirdPartyPanel,family,datingVisit,relationship,household,personal,joinThirdParty,spouseConflict,thirdPartyAction,thirdPartyLogsFor,thirdPartyInteractionCountFor,thirdPartyDivorceBonus,discloseThirdPartyToNewPartner,confrontSpouse,demandDivorceAndDate,paySpouseLeave,getThirdPartyRelation,findNewPartner,publicThirdParties,isMemberOfHousehold,homeFamilyFor,THIRD_PARTY_MAINTAIN_FEE,THIRD_PARTY_REQUEST_FEE,THIRD_PARTY_FORCE_LEAVE_FEE};
})();
