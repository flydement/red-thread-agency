'use strict';
(function(){
  const levels=Object.freeze([
    [0,'新茶待焙'],[1,'初火沾香'],[3,'新芽试露'],[5,'浅焙生香'],
    [10,'青盏初温'],[15,'玉叶藏香'],[20,'晨露润芽'],[30,'微火养韵'],
    [45,'回甘渐显'],[60,'流香入盏'],[80,'春焙有成'],[100,'熟香初成'],
    [150,'金蕊含香'],[225,'兰韵盈盏'],[325,'月露醇香'],[450,'云焙回甘'],
    [650,'琥珀凝香'],[900,'锦盏流韵'],[1200,'沉香漫席'],[1600,'千焙留香'],
    [2100,'玉炉凝韵'],[2800,'满庭藏香'],[3800,'御焙藏春'],[5000,'阴香皇茶']
  ].map(Object.freeze));
  const N=()=>window.N2, E=()=>window.GameEngine;
  const enabled=(e=E())=>Boolean(e?.state&&window.CountyChronicle?.data(e.state).adults);
  const adult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&
    !['archived','dead','deceased','ordained','arrested'].includes(p.status));
  const grown=p=>window.PrivateHistory?.grown?window.PrivateHistory.grown(p):adult(p);
  const entry=(e,id)=>e.state.m36Experience?.['p:'+id];
  function put(e,id,attrs){
    const old=e.state.m36Experience;
    if(!old||typeof old!=='object'||Array.isArray(old))e.state.m36Experience={};
    return e.state.m36Experience['p:'+id]={...entry(e,id),...attrs};
  }
  const cash=n=>'¥'+n.toLocaleString('zh-CN');
  const normalize=v=>typeof v==='string'&&/^\d+$/.test(v)?BigInt(v):
    Number.isSafeInteger(v)&&v>=0?BigInt(v):typeof v==='bigint'&&v>=0n?v:0n;
  const count=(e,id)=>normalize(entry(e,id)?.count);
  const trainingStats=(e,id)=>{
    const row=entry(e,id);
    return {points:normalize(row?.trainingPoints),courses:normalize(row?.trainingCourses)};
  };
  const performancePoints=(e,id)=>window.M393PerformanceStats?.summary(e,id).totals.shows??0n;
  const degreePoints=(e,id)=>normalize(entry(e,id)?.degreePoints83);
  const indexFor=(e,id)=>count(e,id)+trainingStats(e,id).points+performancePoints(e,id)+degreePoints(e,id);
  function awardDegree(e,id,tier){
    if(![4,5,6,7].includes(tier))return;
    const threshold=BigInt(levels[tier+14][0]),before=indexFor(e,id);
    if(before<threshold)put(e,id,{degreePoints83:(degreePoints(e,id)+threshold-before).toString()});
  }
  const trainingTiers=Object.freeze([10,50,100,250,500].map((points,i)=>Object.freeze({
    points,price:points*200,days:[1,2,3,5,7][i]
  })));
  function trainingCourse(e,id){
    const row=entry(e,id)?.trainingCourse;
    if(!row||!trainingTiers.some(t=>t.points===row.points)||!Number.isSafeInteger(row.due))return null;
    return {points:row.points*(row.fast===true?10:1),fast:row.fast===true,due:row.due,remaining:Math.max(0,row.due-e.state.day)};
  }
  function buyTraining(id,points,{source,quotedPrice}={}){
    const e=E(),model=N(),actor=model.actor();
    const tier=trainingTiers.find(t=>t.points===points);
    if(!tier||!enabled(e)||!adult(actor)||actor.id!==id||!model.playable(actor))return {ok:false,msg:'仅限当前成年主角购买有效的培训档位。'};
    if(trainingCourse(e,id))return {ok:false,msg:'已有一门未领取成果的培训，不能重复报名。'};
    if(source!==model.walletMode(id))return {ok:false,msg:'付款钱包已变更，请返回学校重新确认。'};
    const fee=model.adultFee?.(id,tier.price)??tier.price;
    if(quotedPrice!==undefined&&quotedPrice!==fee)return {ok:false,msg:'报名费用已变化，请重新确认。'};
    if(!model.pay(fee,id,{source}))return {ok:false,msg:'当前钱包余额不足，未扣款也未记录培训。'};
    const fast=!!window.A5Study?.fast(e,id,actor),due=e.state.day+(fast?1:tier.days);
    put(e,id,{trainingCourse:{points:tier.points,due,...(fast?{fast}: {})}});
    model.save();
    return {ok:true,msg:'已支付 '+cash(fee)+' 并报名。第 '+due+' 天起可回学校领取成果。'};
  }
  function finishTraining(id){
    const e=E(),model=N(),actor=model.actor();
    if(!enabled(e)||!adult(actor)||actor.id!==id||!model.playable(actor))return {ok:false,msg:'请以报名的成年角色身份领取。'};
    const course=trainingCourse(e,id);
    if(!course)return {ok:false,msg:'没有待领取的性知识培训。'};
    if(course.remaining>0)return {ok:false,msg:'还有 '+course.remaining+' 天，尚不能领取。'};
    const old=trainingStats(e,id);
    put(e,id,{trainingCourse:null,trainingPoints:(old.points+BigInt(course.points)).toString(),
      trainingCourses:(old.courses+1n).toString()});
    model.save();
    return {ok:true,msg:'已领取培训成果：性能力指数 +'+course.points+'，性知识培训 +1 次。'};
  }
  function rank(value){
    const n=normalize(value);
    let idx=levels.length-1;
    while(n<BigInt(levels[idx][0]))idx--;
    const level=idx+1;
    const next=levels[level];
    return {count:n,level,title:levels[idx][1],next:next?{at:next[0],title:next[1]}:null};
  }
  const forPerson=(e,p)=>rank(indexFor(e,p.id));
  const min=(a,b)=>a>b?b:a;
  const fmt=n=>n.toLocaleString('zh-CN');
  const savedValue=(d,id)=>d&&Object.hasOwn(d,'p:'+id)?normalize(d['p:'+id]):0n;
  const currentPartner=(e,id)=>window.RelationshipDisclosure?.currentPair(e,id)?.partner.id||'';
  function summary(e,id,partner=currentPartner(e,id)){
    const d=entry(e,id)||{};
    const actual=normalize(d.actual335),bulk=min(count(e,id),normalize(d.playCount));
    const rankedActual=min(min(count(e,id)-bulk,normalize(d.rankEvents335)),actual);
    // A pre-M3.46 contest saved its count, but not a draw or a guest list.
    const contests=normalize(d.contestCount),oldContests=contests-min(contests,normalize(d.countedContest346));
    const unclassified=count(e,id)-bulk-rankedActual+oldContests;
    const together=partner?min(actual,savedValue(d.shared335,partner)):null;
    const outside=partner?actual-together:null;
    const disclosed=partner?min(outside,savedValue(d.disclosed335,partner)):null;
    const rawTotal=actual+unclassified,ptFloor=window.M386ExperienceDetails?.personTimesFor?.(e,id)??0n;
    const total=rawTotal>=ptFloor?rawTotal:ptFloor,unprotected=min(actual,normalize(d.unprotected343));
    const protectedCount=total-unprotected;
    // Old versions did not record measures. Their existing totals stay intact.
    const sharedUnprotected=partner?min(min(together,unprotected),savedValue(d.sharedUnprotected343,partner)):0n;
    const outsideUnprotected=partner?min(outside,unprotected-sharedUnprotected):0n;
    const disclosedUnprotected=partner?min(min(outsideUnprotected,disclosed),savedValue(d.disclosedUnprotected343,partner)):0n;
    const unshared=partner?outside-disclosed:null;
    const unsharedUnprotected=partner?min(unshared,outsideUnprotected-disclosedUnprotected):0n;
    return {partner,total,together,disclosed,unshared,unclassified,protectedCount,unprotected,
      outsideUnprotected,disclosedUnprotected,unsharedUnprotected};
  }
  function prepareDisclosure(e,id,recipient){
    if(!enabled(e)||N()?.actor()?.id!==id||currentPartner(e,id)!==recipient)return null;
    const q=summary(e,id,recipient);
    if(q.unshared<=0n)return null;
    const covered=q.disclosed+q.unshared,unprotectedCovered=q.disclosedUnprotected+q.unsharedUnprotected;
    return {covered:covered.toString(),resetRevision117:window.M3117ArchiveReset?.revision(e,id)||0,unprotectedCovered:unprotectedCovered.toString(),snapshot:[
      {label:'所有性行为次数（游戏记录）',value:fmt(q.total)},
      {label:'使用安全措施',value:fmt(q.protectedCount)},
      {label:'未使用安全措施',value:fmt(q.unprotected)},
      {label:'其中与你共同参与（不计坦白）',value:fmt(q.together)},
      {label:'本次新坦白的次数',value:fmt(q.unshared)},
      {label:'本次新坦白中未使用安全措施',value:fmt(q.unsharedUnprotected)},
      {label:'接受后合计坦白次数',value:fmt(covered)}
    ]};
  }
  function finishDisclosure(e,id,recipient,data){
    if(!enabled(e)||N()?.actor()?.id!==recipient||currentPartner(e,recipient)!==id||currentPartner(e,id)!==recipient||
       typeof data?.covered!=='string'||!Array.isArray(data.snapshot)||
       (data.resetRevision117||0)!==(window.M3117ArchiveReset?.revision(e,id)||0))return null;
    const row=entry(e,id)||{},q=summary(e,id,recipient),prior=q.disclosed;
    const amount=min(normalize(data.covered),q.disclosed+q.unshared);
    if(amount>prior){
      const key='p:'+recipient;
      const extra=min(min(amount-prior,q.unsharedUnprotected),normalize(data.unprotectedCovered)>q.disclosedUnprotected?
        normalize(data.unprotectedCovered)-q.disclosedUnprotected:0n);
      put(e,id,{disclosed335:{...row.disclosed335,[key]:amount.toString()},
        disclosedUnprotected343:{...row.disclosedUnprotected343,[key]:(q.disclosedUnprotected+extra).toString()}});
    }
    return data.snapshot;
  }
  function disclosureMeasureRatio(e,id,recipient,data){
    // Called before applying the receipt. This uses only the frozen newly shared portion, not later activity.
    if(typeof data?.unprotectedCovered!=='string'||(data.resetRevision117||0)!==(window.M3117ArchiveReset?.revision(e,id)||0))return null;
    const q=summary(e,id,recipient),covered=min(normalize(data.covered),q.disclosed+q.unshared);
    if(covered<=q.disclosed)return null;
    const total=covered-q.disclosed,risk=min(min(normalize(data.unprotectedCovered),q.outsideUnprotected),covered);
    const unprotected=risk>q.disclosedUnprotected?min(total,risk-q.disclosedUnprotected):0n;
    return Number(unprotected*1000n/total)/1000;
  }
  function record(e,people,{countForRank=true,unprotected:asked,occurrences=1,perPeerOccurrences=occurrences,activity,groupSkipIds,clubActCounts,sessionPeers}={}){
    if(!enabled(e)||!Number.isSafeInteger(occurrences)||occurrences<1||occurrences>100)return;
    if(!Number.isSafeInteger(perPeerOccurrences)||perPeerOccurrences<1||perPeerOccurrences>occurrences)return;
    const unique=new Map();
    for(const p of people)if(adult(p)&&!unique.has(p.id))unique.set(p.id,p);
    if(unique.size!==new Set(people.map(p=>p?.id)).size)return;
    const participants=[...unique.values()];
    if(window.M386ExperienceDetails?.healthBlock?.(e,participants,{activity,clubActCounts,force:asked===true&&activity!=='club'}))return;
    // 累计互动次数与当场对象人数和勾选类型数联动：按 参与对象数 × 类型数 累计；性交人次仍按每人每笔 1 计
    const activeTypes=window.M386ExperienceDetails?.sceneTypes?.(e,participants)||[];
    const typeMult=activeTypes.length>1?activeTypes.length:1;
    // 大赛、五十度灰和人体盛宴每场次数固定，不随人数翻倍
    const fixedCount=['contest','fifty','feast'].includes(activity);
    const effectiveOccurrences=unique.size>1&&!fixedCount?Math.max(occurrences,perPeerOccurrences*(unique.size-1)*typeMult):occurrences;
    const increment=BigInt(effectiveOccurrences),peerIncrement=BigInt(perPeerOccurrences);
    const unprotected=window.A5Residents?window.A5Residents.unsafe(e,participants,asked):asked===true;
    const quality=window.M3115IntimacyQuality?.makeSession(e,participants,activity,occurrences);
    const harmonies=new Map();
    const onPair=(a,b,types,qty=1)=>{
      quality?.pair(a,b,types,qty);
      const key=JSON.stringify([a.id,b.id].sort());
      const row=harmonies.get(key)||{a,b,qty:0};
      row.qty+=qty;harmonies.set(key,row);
    };
    const prePt=new Map();
    for(const id of unique.keys())prePt.set(id,window.M386ExperienceDetails?.personTimesFor?.(e,id)??0n);
    const details=window.M386ExperienceDetails?.settled(e,participants,effectiveOccurrences,perPeerOccurrences,activity,groupSkipIds,clubActCounts,onPair,sessionPeers);
    const health=window.M3174ProfileHealth,wear=[];
    for(const id of unique.keys()){
      if(health&&!['club','industrial','bath_cafe','bath_scrub','old_town_shen','park_stage','old_town_heritage'].includes(activity)){
        const counts=window.M386ExperienceDetails?.deltaTypes(e,id,details?.get(id));
        wear.push([id,health.wearFor?health.wearFor({id},health.charges(counts,occurrences),participants):health.charges(counts,occurrences)]);
      }
      const row=entry(e,id)||{},shared={...row.shared335},unsafe={...row.sharedUnprotected343};
      for(const other of unique.keys())if(other!==id){
        const key='p:'+other;shared[key]=(savedValue(shared,other)+peerIncrement).toString();
        if(unprotected===true)unsafe[key]=(savedValue(unsafe,other)+peerIncrement).toString();
      }
      const curActual=normalize(row.actual335),ptBase=prePt.get(id)??0n;
      const baseActual=curActual>=ptBase?curActual:ptBase;
      put(e,id,{actual335:(baseActual+increment).toString(),shared335:shared,
        ...(details?.has(id)?{details386:details.get(id)}:{}),
        ...(quality?.fields(id,details?.get(id))||{}),
        ...(unprotected===true?{unprotected343:(normalize(row.unprotected343)+increment).toString(),sharedUnprotected343:unsafe}:{}),
        ...(countForRank?{count:(count(e,id)+increment).toString(),rankEvents335:(normalize(row.rankEvents335)+increment).toString()}:{})});
    }
    for(const [id,loss] of wear){
      const p=N()?.profile?.(id);if(p)health.applyWear(p,loss);
    }
    // Factory shows are a saved batch. Do not emit unrelated relationship and
    // quest effects before the entire stage settlement is successfully saved.
    if(!['industrial','bath_cafe','bath_scrub','old_town_shen','park_stage','old_town_heritage','desk'].includes(activity)){
      window.M3Settlement?.note(e,participants);
      for(const {a,b,qty} of harmonies.values())window.M3123Harmony?.encounter(e,a,b,qty);
      if(unique.size>1)window.N2Town?.noteRequestIntimacy?.(e,participants,activity);
      if(!e.fastForwarding)quality?.notify(); // 批量结算不逐次弹评分
    }
  }
  function contestStats(e,id){
    const row=entry(e,id);
    const contests=Number.isSafeInteger(row?.contestCount)&&row.contestCount>0?row.contestCount:0;
    return {contests,play:Number(normalize(row?.playCount)>BigInt(Number.MAX_SAFE_INTEGER)?BigInt(Number.MAX_SAFE_INTEGER):normalize(row?.playCount))};
  }
  function recordContest(e,p,party=[p]){
    if(!enabled(e)||!adult(p)||!Array.isArray(party)||party.length<1||party.length>5||party[0]?.id!==p.id||
       !party.every(adult)||new Set(party.map(person=>person.id)).size!==party.length)return 0;
    if(window.M386ExperienceDetails&&party.some(person=>!window.M386ExperienceDetails.allowsPreset(e,person,'contest')))return 0;
    const draw=100;
    if(!window.PrivateHistory?.recordMany(e,party,{count:false,actual:true,occurrences:draw,activity:'contest'}))return 0;
    const add=BigInt(draw);
    for(const person of party){
      const id=person.id,prior=entry(e,id),{contests}=contestStats(e,id);
      put(e,id,{count:(count(e,id)+add).toString(),
        contestCount:Math.min(Number.MAX_SAFE_INTEGER,contests+1),
        countedContest346:(normalize(prior?.countedContest346)+1n).toString(),
        playCount:(normalize(prior?.playCount)+add).toString()});
    }
    return draw;
  }
  function amount(value,p){
    const {level,count:n}=rank(value);
    if(level<12)return 0n;
    const base=level<24?BigInt(level)*100n:n/100n*50n;
    return p.job==='失足妇女'?base*2n:base;
  }
  function quote(p,next=false){
    if(!enabled()||!adult(p))return 0n;
    const base=amount(indexFor(E(),p.id)+(next?1n:0n),p);
    return N().adultRevenue?.(p.id,base)??base;
  }
  function settle(p){
    const value=quote(p);
    if(!value)return '';
    const limit=1000000000n, id=p.id;
    const amount=Number(value>limit?limit:value);
    const due=Number(N().balance(id,'personal'));
    // Existing wallet capacity is separate from the uncapped fee formula.
    const credit=Math.max(0,Math.min(amount,Math.floor(Number(limit)-due)));
    return credit&&N().credit(credit,id,{source:'personal',ledger:'exp75'})?
      p.name+' 经验酬金 +'+cash(credit)+(BigInt(credit)<value?'（已达钱包容量）':'')+'。':
      p.name+' 的个人钱包已满，经验酬金未入账。';
  }
  const opted=id=>entry(E(),id)?.mail===true;
  function setMail(value){
    const a=N().actor();
    if(!enabled()||!adult(a)||typeof value!=='boolean')return false;
    put(E(),a.id,{mail:value});N().save();return true;
  }
  function textFor(p){
    const r=forPerson(E(),p);
    return '性能力指数 '+r.count.toLocaleString('zh-CN')+' 点 · '+r.level+' 级「'+r.title+'」';
  }
  function profileMarkup(p){
    const r=forPerson(E(),p);
    const stats=summary(E(),p.id),trained=trainingStats(E(),p.id).points;
    const current=window.RelationshipDisclosure?.currentPair(E(),p.id);
    const currentName=String(current?.partner.name||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const details=window.M386ExperienceDetails;
    const report=details?.report(E(),p.id,stats.total);
    const metric=(name,value,key)=>'<div class="m386-metric" data-experience-metric="'+key+'"><dt>'+name+
      '</dt><dd>'+fmt(value)+'<small> 次</small></dd></div>';
    const curPts=BigInt(r.count||0n),prevAt=BigInt(levels[Math.max(0,r.level-1)]?.[0]||0),nextAt=BigInt(r.next?.at||0);
    const lvlPct=!r.next?100:nextAt>prevAt?Math.max(0,Math.min(100,Number(((curPts-prevAt)*100n)/(nextAt-prevAt)))):100;
    const remainPts=r.next&&nextAt>curPts?nextAt-curPts:0n;
    const expHero='<div class="a5-exp-hero"><div class="a5-exp-hero-head"><strong>Lv.'+r.level+' · '+r.title+'</strong><span>'+fmt(curPts)+(r.next?' / '+fmt(nextAt)+' 点':' 点 · 已满级')+'</span></div>'+
      '<i role="presentation"><b style="width:'+lvlPct+'%"></b></i>'+
      '<small>'+(r.next?'距下一级「'+r.next.title+'」还差 '+fmt(remainPts)+' 点':'已达最高显示等级，指数持续累计')+'</small></div>';
    const safetySum=BigInt(stats.protectedCount||0n)+BigInt(stats.unprotected||0n);
    const safePct=safetySum>0n?Number((BigInt(stats.protectedCount||0n)*100n)/safetySum):100;
    const safetyBar=safetySum>0n?'<div class="a5-exp-ratio" aria-label="安全措施占比"><div class="a5-exp-ratio-head"><span>安全防护率</span><strong>'+safePct+'%</strong></div><i role="presentation"><b style="width:'+safePct+'%"></b></i></div>':'';
    const audit='<section id="m335ExperienceStats" class="m386-stat-sheet" aria-labelledby="m386StatsTitle">'+
      '<h3 id="m386StatsTitle" class="m3108-stats-title">性经历统计</h3>'+
      expHero+
      '<dl class="m386-metrics m386-three m3108-stats-overview">'+
      '<div class="m386-metric" data-experience-metric="total"><dt>累计互动次数</dt><dd aria-label="所有性行为次数 '+
      fmt(stats.total)+' 次">'+fmt(stats.total)+' <small>次</small></dd></div>'+
      '<div class="m386-metric" data-experience-metric="people"><dt>性交人数</dt><dd>'+
      fmt(report?.agesByBand.total??0n)+' <small>人</small></dd></div>'+
      '<div class="m386-metric" data-experience-metric="personTimes"><dt>性交人次</dt><dd>'+
      fmt(report?.personTimes??0n)+' <small>人次</small></dd></div></dl>'+
      '<dl class="m386-metrics">'+metric('使用安全措施',stats.protectedCount,'protected')+
      metric('未使用安全措施',stats.unprotected,'unprotected')+'</dl>'+
      safetyBar+
      (stats.partner?'<h4 class="m386-subhead">对现任伴侣'+(currentName?' · '+currentName:'')+
        '（'+(current?.married?'已婚':'交往中')+'）</h4><dl class="m386-metrics m386-three">'+
        metric('已坦白',stats.disclosed,'disclosed')+metric('未坦白',stats.unshared,'unshared')+
        metric('共同参与',stats.together,'shared')+'</dl>':'<p class="m386-caption">没有现任伴侣，暂不区分已坦白与未坦白。</p>')+
      (stats.partner&&stats.unshared?'<button type="button" class="btn-subtle" id="m335DiscloseExperience">向现任伴侣分享次数</button>':'')+
      (details?.statsMarkup(E(),p.id,stats.total,report)||'')+
      (window.M393PerformanceStats?.personalMarkup(E(),p.id,'experience')||'')+
      (window.M393PerformanceStats?.markup(E(),p.id)||'')+
      '<details class="m386-subfold"><summary>统计说明</summary><div class="m386-fold-content">'+
      '<p>互动次数、性交人数与性交人次分开统计：人数同一对象只计 1 人；人次按每笔对象计，同一个人同一笔包含多种类型也只记 1 人次。五十度灰每场计 50 人/人次，人体盛宴每场计 5 人/人次；旧档缺少对象记录的不补猜。</p>'+
      '<p>培训不计人次。共同参与不等于坦白；旧档未注明安全措施时记作使用。</p>'+
      '<p>旧档按默认分类，原总次数保留。默认分类不改实际关系和坦白记录。</p></div></details></section>';
    return '<details class="profile-fold county-plan" id="m36Experience"><summary>'+textFor(p)+'</summary>'+
      audit+
      '<div class="m3119-profile-extras">'+
      '<section class="m3119-profile-card" aria-labelledby="m3119Progress"><h3 id="m3119Progress">加分与升级</h3>'+
      '<dl class="m386-metrics"><div class="m386-metric"><dt>性表演加分</dt><dd>'+fmt(performancePoints(E(),p.id))+' <small>点</small></dd></div>'+
      '<div class="m386-metric"><dt>性教育学历加分</dt><dd>'+fmt(degreePoints(E(),p.id))+' <small>点</small></dd></div>'+
      '<div class="m386-metric"><dt>性知识培训加分</dt><dd>'+fmt(trained)+' <small>点</small></dd></div></dl>'+
      '<p class="item-desc">每完成一场性表演加 1 点。'+(r.next?'下一级「'+r.next.title+'」需 '+r.next.at.toLocaleString('zh-CN')+' 点。':
        '已达最高显示等级，指数继续累计。')+'</p>'+
      '<details class="m386-subfold"><summary>查看全部 24 级</summary><div class="m386-fold-content">'+
      '<ol class="m3119-level-list">'+levels.map(([at,name])=>'<li>'+name+' · '+at.toLocaleString('zh-CN')+' 点</li>').join('')+'</ol></div></details></section>'+
      '<details class="m386-subfold"><summary>经验酬金说明</summary><div class="m386-fold-content">'+
      '<p>达到 12 级后，完成宜家酒店或金钱当铺的私密项目可另获经验酬金；每满 100 点，基础酬金增加 ¥50。</p>'+
      (quote(p)?'<p>按当前次数计算：<strong>'+cash(quote(p))+'</strong>。</p>':'')+'</div></details>'+
      '</div></details>';
  }
  function settingsMarkup(p){
    const r=forPerson(E(),p);
    return (window.M386ExperienceDetails?.settingsMarkup(E(),p.id)||'')+
      (window.M394Theatre?.settingsMarkup(E(),p.id)||'')+
      '<section class="m3119-profile-card" aria-label="来信设置"><label class="county-opt"><input type="checkbox" id="m36ReceiveHotel" '+
      (opted(p.id)?'checked':'')+'> 接收宜家酒店邀约来信</label>'+
      '<p class="item-desc" id="m36MailStatus" role="status">'+(r.level<12?'开关可提前保存，达到 12 级后生效。':'上午、下午、晚上各最多收 2 封；不代表同意入住。')+
      '</p></section>';
  }
  function allowed(e,a,b){
    return grown(a)&&grown(b)&&a.id!==b.id&&N().playable(a)&&N().playable(b)&&
      !window.FamilyLife.related(e,a.id,b.id)&&[a,b].every(p=>
        p.privateCompanionIntimacyPreference!==false&&p.n2HotelPreference!==false&&
        !p.countyHouseholdPressure&&!e.state.marriages?.some(m=>m.forced&&!e.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(p.id)));
  }
  const hash=s=>Array.from(s).reduce((n,c)=>(Math.imul(n,31)+c.codePointAt(0))>>>0,0);
  const maxPerPeriod=2;
  function offers(a=N().actor(),{deliver=false}={}){
    const e=E(),day=e.state.day,period=e.state.period;
    if(!enabled(e)||!adult(a)||a.id!==N().actor()?.id||!opted(a.id)||forPerson(e,a).level<12||
      !window.GAME_CONFIG.PERIODS.some(t=>t.id===period))return [];
    const saved=entry(e,a.id), mail=saved?.hotelMail;
    const periods=mail?.day===day&&mail.periods&&typeof mail.periods==='object'?mail.periods:{};
    const people=new Map(N().people().map(p=>[p.id,p]));
    const canSend=p=>allowed(e,a,p);
    let slot=periods[period];
    if(!Array.isArray(slot)){
      const list=[...people.values()].filter(canSend).sort((x,y)=>x.id.localeCompare(y.id));
      const offset=list.length?(hash(a.id)+day+2*period)%list.length:0;
      const cap=saved?.handledDay===day&&!Object.keys(periods).length?maxPerPeriod-1:maxPerPeriod;
      slot=[...list.slice(offset),...list.slice(0,offset)].slice(0,cap).map(p=>({from:p.id,handled:false}));
      // Lock the first delivered batch; reloading, declining and roster changes cannot refill it.
      if(deliver&&slot.length){
        put(e,a.id,{hotelMail:{day,periods:{...periods,[period]:slot}}});
        N().save();
      }
    }
    const out=[];
    for(let t=period;t>=0;t--){
      const rows=t===period?slot:periods[t];
      if(!Array.isArray(rows))continue;
      for(const row of rows.slice(0,maxPerPeriod)){
        if(!row||row.handled)continue;
        const p=people.get(row.from);
        if(canSend(p))out.push({to:a.id,from:p.id,name:p.name,day,period:t,known:N().known(p.id)});
      }
    }
    return out;
  }
  const same=(a,b)=>a.to===b.to&&a.from===b.from&&a.day===b.day&&a.period===b.period;
  function valid(invite){
    if(!invite||invite.to!==N().actor()?.id)return false;
    const mail=entry(E(),invite.to)?.hotelMail;
    return Boolean(mail?.day===invite.day&&mail.periods?.[invite.period]?.some?.(r=>r?.from===invite.from&&!r.handled)&&
      offers().some(r=>same(r,invite)));
  }
  function dismiss(invite,{save=true}={}){
    if(!valid(invite))return false;
    const e=E(),mail=entry(e,invite.to).hotelMail,periods=mail.periods;
    const next=periods[invite.period].map(r=>r?.from===invite.from?{...r,handled:true}:r);
    put(e,invite.to,{hotelMail:{...mail,periods:{...periods,[invite.period]:next}}});
    if(save)N().save();
    return true;
  }
  const unread=id=>N().actor()?.id===id?offers().length:0;
  window.M3Experience={awardDegree,enabled,levels,rank,count,forPerson,record,amount,quote,settle,setMail,profileMarkup,settingsMarkup,textFor,
    cash,offers,valid,dismiss,unread,maxPerPeriod,allowed,contestStats,recordContest,summary,currentPartner,prepareDisclosure,finishDisclosure,disclosureMeasureRatio,trainingStats,trainingTiers,trainingCourse,buyTraining,finishTraining,indexFor};
})();
