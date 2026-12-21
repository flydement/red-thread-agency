'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2,D=()=>window.RelationshipDisclosure,R=()=>window.MarriageReconciliation;
  const adult=p=>p?.age>=18&&N().playable(p);
  const score=(value,fallback=60)=>Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):fallback;
  const cash=n=>'¥'+n.toLocaleString('zh-CN');
  const fail=msg=>({ok:false,msg});
  const steps=[
    {name:'听完彼此怎么想',note:'先听完，不急着解释。双方有权决定接下来要不要修复。',energy:5,sat:2,trust:2},
    {name:'兑现一件家务承诺',note:'把商量好的事情做完。忙不过来可以请人帮忙，不会得到更多信任。',energy:9,sat:4,trust:3},
    {name:'约好今后的边界',note:'明确哪些往来会越界、遇到问题该怎么开口，不会抹掉过去。',energy:6,sat:5,trust:5}
  ];
  function context(withDetails=true){
    const e=E(),a=N().actor();
    if(!adult(a))return null;
    const m=(e.state.marriages||[]).find(r=>r&&[r.male,r.female].every(adult)&&!e.isMarriageArchived(r)&&[r.male.id,r.female.id].includes(a.id));
    const mate=m&&[m.male,m.female].find(p=>p.id!==a.id);
    const day=e.state.day,enabled=window.HouseholdRelations.adults(e);
    const q=enabled&&withDetails?D().list(e,a.id):null,crisis=enabled&&m&&R().pending(e,m)?m.exposureChoice:null;
    const item=m?.m3Repair,progress=item&&Number.isInteger(item.step)&&item.step>=0&&item.step<=3&&Number.isSafeInteger(item.started)&&item.started>0&&item.started<=day?item:null;
    const recovering=progress&&progress.step<3&&day<=progress.started+6;
    const outside=enabled&&withDetails?(e.state.neighborAffairs||[]).filter(r=>r&&['secret','exposed'].includes(r.status)&&!r.monasticClosed&&r.participantIds?.includes(a.id))
      .map(r=>({id:r.id,name:N().lookup(r.participantIds.find(id=>id!==a.id))?.name,secret:r.status==='secret'})).filter(x=>x.name).slice(0,12):[];
    return {e,a,m,mate,day,enabled,q,crisis,progress,recovering,outside};
  }
  function repairBlock(c,start){
    if(!c?.m||!c.enabled)return '须开启成人关系剧情，且双方仍为成年夫妻。';
    if(c.crisis)return '先处理离婚协商，才能安排修复。';
    // Check both canonical spouse records on every action. The current N2
    // avatar can be a duplicate roster object, not the marital record.
    const spouses=[c.m.male,c.m.female];
    if(c.m.forced||spouses.some(p=>p?.countyHouseholdPressure))
      return '婚姻或当事人目前受到压力，不能开始或继续修复。';
    if(spouses.some(p=>p?.n2RepairPreference===false))
      return '有一方目前不愿修复；不推进计划，也不会扣费。';
    if(start){
      if(c.recovering)return '已有进行中的修复计划。';
      if(c.progress?.finished+7>c.day)return '上次计划刚结束，七天后再复盘。';
      if(score(c.m.satisfaction)>=75&&score(c.mate.trust)>=70)return '关系目前稳定，不需要启动修复。';
      if(score(c.m.satisfaction)<15||score(c.mate.trust)<15)return '关系太紧张，对方目前不愿一起制订计划。可以先回家谈心。';
    }else{
      if(!c.recovering)return '没有进行中的修复计划，或七天期限已到。';
      if(c.progress.last===c.day)return '今天已经完成一步，明天继续。';
      if(score(c.m.satisfaction)<15||score(c.mate.trust)<15)return '对方暂不愿继续。等关系缓和后再试。';
    }
    return '';
  }
  function start(){
    const c=context(),reason=repairBlock(c,true);
    if(reason)return fail(reason);
    c.m.m3Repair={step:0,started:c.day,last:0,promises:[]};
    N().save();return {ok:true,msg:'已一起订好计划。每个游戏日最多完成一步，七天内完成。'};
  }
  function doStep(useHelp=false){
    const c=context(),reason=repairBlock(c,false);
    if(reason)return fail(reason);
    const p=c.progress,s=steps[p.step],fee=useHelp&&p.step===1?260:0,energy=fee?3:s.energy;
    if(useHelp&&!fee)return fail('只有兑现家务承诺时才能请帮手。');
    if(N().getEnergy(c.a.id)<=energy)return fail('精力不足，先休息，不会扣钱。');
    if(fee&&!N().pay(fee,c.a.id,{source:'personal'}))return fail('个人钱包余额不足，未请帮手。');
    N().setEnergy(c.a.id,N().getEnergy(c.a.id)-energy);
    c.m.satisfaction=score(score(c.m.satisfaction)+s.sat);
    for(const member of [c.m.male,c.m.female])member.trust=score(score(member.trust)+s.trust);
    p.promises=[...(Array.isArray(p.promises)?p.promises:[]),{actor:c.a.id,day:c.day,step:p.step,fee}].slice(-3);
    p.last=c.day;p.step++;
    if(p.step===3){p.finished=c.day;c.m.compatibility=score(score(c.m.compatibility)+3);}
    N().save();
    return {ok:true,msg:s.name+'已完成：满意度 +'+s.sat+'，双方信任 +'+s.trust+'，本人精力 −'+energy+(fee?'，个人钱包 −'+cash(fee):'')+(p.step===3?'。本期完成，契合度 +3。':'。')};
  }
  const pacts=Object.freeze({
    home:{title:'把日子过稳',goals:{noodles:'一起做手擀面',garden:'给阳台添点绿'},
      desc:'做顿饭，再给窗边添一盆绿。两件事要分两天做，顺序不限。',reward:'双方信任各 +4',
      memory:'面粉擦净了，薄荷还在长。两个人开始重新相信，对方说过的小事真的会做。'},
    time:{title:'留一点时间给彼此',goals:{album:'翻一翻老相册',cards:'围坐玩纸牌'},
      desc:'找一天翻旧照片，另一天玩一局牌，把时间真正留给对方。',reward:'契合度 +4',
      memory:'谁也没赢得太多。洗好的几张旧照片，倒是又摆回了桌上。'}
  });
  function pactView(c){
    const m=c?.m,x=m?.m3Pact,now=c?.day;
    const valid=Boolean(x&&Object.hasOwn(pacts,x.kind)&&Number.isSafeInteger(x.from)&&x.from>0&&x.from<=now);
    const def=valid?pacts[x.kind]:null;
    const done=Object.fromEntries(Object.keys(def?.goals||{}).map(k=>[k,false]));
    const days=new Set();
    if(valid)for(const r of (Array.isArray(m.n2FamilyDays)?m.n2FamilyDays:[])){
      if(Object.hasOwn(done,r?.activity)&&Number.isSafeInteger(r.day)&&r.day>=x.from&&r.day<=Math.min(now,x.from+6)&&
        !days.has(r.day)&&!done[r.activity]&&!(r.day===x.from&&r.activity===x.before)){days.add(r.day);done[r.activity]=true;}
    }
    return {x:valid?x:null,def,done,count:Object.values(done).filter(Boolean).length,
      active:valid&&!x.ended&&!x.completed&&now<=x.from+6,expired:valid&&!x.ended&&!x.completed&&now>x.from+6};
  }
  function pactBlock(c){
    if(!c?.m||!c.enabled)return '须开启成人关系剧情，且双方仍为成年夫妻。';
    if(c.crisis||c.recovering)return '先处理婚姻危机或完成修复，再继续约定。';
    if(c.m.forced||[c.a,c.mate].some(p=>p.countyHouseholdPressure||p.n2TalkPreference===false||p.n2VisitPreference===false))
      return '至少一方今天不愿安排共同活动，可以改天再提。';
    if(score(c.mate.trust)<30||score(c.m.satisfaction)<35)
      return '关系仍紧张，暂不宜定新约。可以先谈心或修复。';
    return '';
  }
  function pactAct(act,kind){
    const c=context(false),v=pactView(c);
    if(act==='stop'&&v.active){v.x.ended=c.day;N().save();return {ok:true,msg:'已暂停约定，不扣任何关系数值。本期不能用暂停反复领取。'};}
    const block=pactBlock(c);
    if(block)return fail(block);
    if(act==='start'){
      if(!Object.hasOwn(pacts,kind)||v.active||v.x?.from+7>c.day)return fail('本期已经有过约定，等下一期再选。');
      const log=Array.isArray(c.m.n2FamilyDays)?c.m.n2FamilyDays:[];
      c.m.m3Pact={kind,from:c.day,before:log.find(r=>r?.day===c.day)?.activity||''};
      N().save();return {ok:true,msg:'两人已约好「'+pacts[kind].title+'」，第 '+(c.day+6)+' 天前可回顾。'};
    }
    if(act!=='claim'||!v.active||v.count<2)return fail('两件事还未做完、已经回顾，或约定已到期。');
    v.x.completed=c.day;
    const m=c.m;
    let message=v.def.reward+'。';
    if(v.x.kind==='home'){
      const people=[m.male,m.female], gains=people.map(member=>{const old=score(member.trust);member.trust=score(old+4);return member.trust-old;});
      message='双方实际信任 +' + gains.join(' / +')+'。';
    }else{const old=score(m.compatibility);m.compatibility=score(old+4);message='契合度 +'+(m.compatibility-old)+'。';}
    m.m3PactMemories=[{kind:v.x.kind,day:c.day},...(Array.isArray(m.m3PactMemories)?m.m3PactMemories:[])].slice(0,5);
    N().save();return {ok:true,msg:'已留下回忆。'+message};
  }
  function pactMarkup(c,esc){
    const v=pactView(c),x=v.x,block=pactBlock(c),mem=(Array.isArray(c.m.m3PactMemories)?c.m.m3PactMemories:[])
      .filter(r=>Object.hasOwn(pacts,r?.kind)&&Number.isSafeInteger(r.day)).slice(0,5);
    const available=!v.active&&!(x?.from+7>c.day), caution=block?'<p class="item-desc">'+esc(block)+'</p>':'';
    return `<article class="county-plan" id="m33Pact"><h3>七日生活约定</h3><p class="item-desc">修复完或日子平稳时都能约。不买好感，不清空旧事；只记这期实际在家一起做的事。</p>
      ${x?`<p>${v.def.title} · ${x.completed?'已留下回忆':x.ended?'已暂停':v.expired?'本期结束，未回顾':v.count+'/2 · 第 '+(x.from+6)+' 天截止'}</p>`:''}
      ${v.active?`<ul>${Object.entries(v.def.goals).map(([id,title])=>`<li>${v.done[id]?'已完成':'待完成'} · ${title}</li>`).join('')}</ul>
        <p>完成后回顾：${v.def.reward}</p>${caution}<div class="county-choices">
        <button type="button" class="btn-subtle" id="m33PactHome">回家做一件事</button><button type="button" class="btn-subtle" data-m33-pact="claim" ${block||v.count<2?'disabled':''}>一起回顾</button>
        <button type="button" class="btn-subtle" id="m33PactPause">暂停本期…</button></div>
        <div class="county-choices" id="m33PactPauseConfirm" hidden><p>暂停后，本期进度不能恢复。不会扣关系数值。</p>
        <button type="button" class="btn-subtle" data-m33-pact="stop">确认暂停</button><button type="button" class="btn-subtle" id="m33PactPauseCancel">返回</button></div>`:
        `${caution}${available?Object.entries(pacts).map(([id,def])=>`<div><h4>${def.title}</h4><p>${def.desc} 回顾：${def.reward}。</p>
          <button type="button" class="btn-subtle" data-m33-pact="start" data-m33-kind="${id}" ${block?'disabled':''}>选「${def.title}」</button></div>`).join(''):'<p class="item-desc">第 '+(x.from+7)+' 天可订下一期。</p>'}`}
      ${mem.length?`<details><summary>两人的相册 · ${mem.length} 段回忆</summary><ul>${mem.map(r=>`<li>第 ${r.day} 天 · ${pacts[r.kind].memory}</li>`).join('')}</ul></details>`:''}</article>`;
  }
  const status=()=>{
    const c=context(false);
    if(c?.crisis)return '有婚姻协商待处理';
    if(c?.recovering)return '修复中 '+c.progress.step+'/3';
    const v=pactView(c);
    if(c?.enabled&&v.active)return '生活约定 '+v.count+'/2';
    return c?.m?'经营婚姻、处理隐情':c?.enabled?'伴侣近况与坦白':'成人关系与家庭剧情';
  };
  function open(ui,feedback='',navigation={}){
    const c=context();if(!c)return ui.toast('请先选择成年角色。','warn');
    const state=c.e.state;
    const {m,mate,q,crisis,enabled,progress}=c,esc=ui.escapeAttr,option=q?.options||[];
    const related=(c.e.state.relationshipDisclosures||[]).filter(row=>row?.actorId===c.a.id||row?.partnerId===c.a.id).reverse();
    const history=related.filter((row,i)=>i<5||D().canForgive(c.e,c.a.id,row));
    const waiting=history.filter(row=>D().canForgive(c.e,c.a.id,row)).length;
    const canAsk=crisis&&crisis.partnerId!==c.a.id;
    const block=repairBlock(c,!c.recovering);
    const outside=enabled?(window.HouseholdRelations.profileOutsideCases?.(c.e,c.a.id)||[]).filter(x=>
      x.owner?.id===c.a.id||x.row?.person?.id===c.a.id):[];
    const privateCount=enabled?window.PrivateCompanion?.count?.(c.e,c.a.id)||0:0;
    const privateRows=enabled?(window.PrivateCompanion?.snapshot?.(c.e,c.a.id,{includeRoster:true})?.threads||[]).filter(row=>
      !row.ended&&row.participantIds?.includes(c.a.id)):[];
    const ledgers={
      outside:{title:'第三者',count:outside.length,records:outside.map(x=>({id:x.id,name:x.owner.id===c.a.id?x.row.person.name:x.owner.name}))},
      'private-companion':{title:'私密伴侣',count:privateCount,records:privateRows.map(row=>({id:row.id,
        name:row.people?.find(p=>p.id!==c.a.id)?.name||'既往联络人'}))}
    };
    const ledgerCard=(key,item)=>`<article>
      <button type="button" class="btn-subtle" data-m3123-marriage-ledger="${key}"><strong>${item.title}</strong>
        <small>本人参与 · ${item.count} 段</small><span>查看关系 ›</span></button>
      ${item.records.length?`<details class="m3124-end-options"><summary>结束往来</summary>
        ${item.records.map((x,i)=>`<div><span>${esc(x.name)}</span>
          <button type="button" class="btn-danger-subtle" data-m3124-end-type="${key}" data-m3124-end-index="${i}"
             aria-label="${esc('结束与 '+x.name+' 的'+item.title+'往来')}">结束往来</button></div>`).join('')}</details>`:''}
    </article>`;
    ui.openModal(`<section id="m3Marriage" class="n2-street-panel m341-action-panel">
      <header class="n2-street-top"><h2 class="section-heading">我的婚姻与隐情</h2><button type="button" class="btn-subtle" id="m3MarriageClose">${navigation.onBack?esc(navigation.backLabel||'返回伴侣邀约'):'关闭'}</button></header>
      <p class="item-desc">${esc(c.a.name)} · 个人钱包 ${cash(N().balance(c.a.id,'personal'))}</p>
      <p id="m3MarriageFeedback" role="status">${navigation.confession?'':esc(feedback)}</p>
      ${!enabled?`<article class="county-plan"><p>开启后可处理成年角色的婚姻危机、外遇坦白与伴侣关系。默认关闭。</p><button type="button" class="btn-primary" id="m3MarriageEnable">开启成人关系剧情</button></article>`:`
      ${m?`<article class="county-plan"><h3>与 ${esc(mate.name)} 的婚姻</h3><dl class="m3123-marriage-metrics" aria-label="婚姻指标">
        <div><dt>满意度</dt><dd>${score(m.satisfaction)}<small> / 100</small></dd></div>
        <div><dt>契合度</dt><dd>${score(m.compatibility)}<small> / 100</small></dd></div>
        <div><dt>伴侣信任</dt><dd>${score(mate.trust)}<small> / 100</small></dd></div>
        <div class="m3123-harmony-card"><dt>性和谐</dt><dd data-m3123-harmony>${score(window.M3123Harmony?.value(c.e,m),100)}<small> / 100</small></dd></div>
      </dl>
      <details class="m3123-harmony-rules"><summary>和谐度规则</summary>
        <p class="item-desc">每日 −10；夫妻实际亲密每次 +1；夫妻一方与在册第三者发生亲密，每次 −10。合乎条件的非操作夫妻可按共同偏好自动回升，不增加经历记录。</p>
        <p class="item-desc">连续 7 个游戏日低于 50，从第 8 天起提高寻找第三者、接受相关邀约，以及发现隐藏第三者关系后原谅的概率。明确拒绝和手动选择仍然有效。</p></details>
        <button type="button" class="btn-subtle" id="m3MarriageFamily">回家看看</button></article>`:q?.partner?`<article class="county-plan"><h3>与 ${esc(q.partner.name)} 交往中</h3><p>可以主动坦白；婚姻修复计划仅对夫妻开放。</p></article>`:'<p class="item-desc">目前没有现任伴侣。认识街坊、发展关系后，这里会显示伴侣近况。</p>'}
      <section class="m3123-related-ledgers" aria-label="本人的私密关系台账">
        ${Object.entries(ledgers).map(([key,item])=>ledgerCard(key,item)).join('')}
      </section>
      ${crisis?`<article class="county-plan"><h3>婚姻危机 · ${esc(R().sources[crisis.kind]||'关系曝光')}</h3>
        <p>${canAsk?'只能提出一次挽留。对方可以拒绝；成功也会留下关系损伤。付费失败仍会扣费。':'你是收到消息的一方。可以决定离婚，也可以先不作决定。'}</p>
        <div class="county-choices">${Object.entries(R().choices).filter(([k])=>canAsk||k==='divorce').map(([k,x])=>{
          const pct=k==='divorce'?null:Math.round(R().challenge(m,k)*100);
          return `<button type="button" class="btn-subtle" data-m3-crisis="${k}" ${pct===0?'disabled':''}>${x.label}${x.cost?' · '+cash(x.cost):''}${pct===null?'':pct===0?' · 对方不接受':' · '+pct+'%'}${k==='divorce'?'…':''}</button>`;}).join('')}</div>
        <div id="m3DivorceConfirm" class="county-choices" hidden><p>确定办理离婚？将结束当前婚姻。</p><button type="button" class="btn-danger-subtle" id="m3DivorceNow">确认离婚</button><button type="button" class="btn-subtle" id="m3DivorceCancel">取消</button></div></article>`:''}
      ${q?.partner?`<details class="county-plan m341-detail" id="m341Confession" ${option.length||navigation.confession?'open':''}><summary>主动坦白 ${option.length?'· '+option.length+' 条待告知':'· 暂无待告知'}</summary>${navigation.confession&&feedback?`<p class="n2-feedback" role="status">${esc(feedback)}</p>`:''}<p class="item-desc">只向当前伴侣披露本人的记录及关联家庭事实。按勾选事项逐项告知；金钱坦白按项扣个人钱包。若关系结束，未处理的事项不告知、不扣费。</p>
       ${option.length?`<fieldset class="m3122-disclosure-items"><legend>勾选要坦白的事项</legend><div class="m3122-disclosure-grid">
         ${option.map((x,i)=>`<label><input type="checkbox" data-m3122-incident="${i}"><span>${esc(x.label)}${x.subjectName?' · '+esc(x.subjectName):''}</span></label>`).join('')}
       </div></fieldset><p id="m3122Selection" class="item-desc" role="status">未选择事项。子女数需单独勾选。</p>
       <div class="county-choices m3122-disclosure-actions">${Object.entries(D().methods).map(([k,x])=>`<button type="button" class="btn-subtle" data-m3-confess="${k}" disabled>${x.label}${x.fee?' · '+cash(x.fee)+'/项':''}</button>`).join('')}</div>`:'<p>没有待告知的新记录。</p>'}</details>`:''}
      ${c.outside.length?`<article class="county-plan"><h3>我的友邻婚外关系</h3><p class="item-desc">可以结束本人的往来。历史和已登记的子女计划不会删除；尚未坦白的记录仍可选择告知。</p>
        ${c.outside.map((x,i)=>`<div class="county-choices m3122-outside-row"><p>${esc(x.name)} · ${x.secret?'未公开':'已公开'}</p><button class="btn-subtle" type="button" data-m3-end-affair="${i}">结束往来…</button></div>`).join('')}
        <div id="m3EndConfirm" class="county-choices" hidden><p>确定结束这段友邻往来？</p><button type="button" class="btn-danger-subtle" id="m3EndNow">确认结束</button><button type="button" class="btn-subtle" id="m3EndCancel">取消</button></div>
      </article>`:''}
      ${m?`<article class="county-plan"><h3>七日修复计划</h3>${c.recovering?`<progress class="m341-progress" value="${progress.step}" max="3" aria-label="婚姻修复进度"></progress>`: ''}<p class="item-desc">${c.recovering?'第 '+progress.started+'–'+(progress.started+6)+' 天 · '+progress.step+'/3 步':progress?.step===3?'上次完成于第 '+progress.finished+' 天':'每个游戏日最多一步。三步完成，满意度最多 +11、双方信任各 +10、契合度 +3。'}</p>
        ${block?`<p>${block}</p>`:''}
        ${c.recovering?`<h4>${steps[progress.step].name}</h4><p>${steps[progress.step].note}</p><div class="county-choices"><button type="button" class="btn-subtle" id="m3RepairStep" ${block?'disabled':''}>自己安排 · ${steps[progress.step].energy} 精力</button>
        ${progress.step===1?`<button type="button" class="btn-subtle" id="m3RepairHelp" ${block?'disabled':''}>请帮手 · ¥260 + 3 精力</button>`:''}</div>`:`<button type="button" class="btn-subtle" id="m3RepairStart" ${block?'disabled':''}>开始七日计划</button>`}</article>`:''}
      ${m?pactMarkup(c,esc):''}
      ${history.length?`<details class="county-plan m341-detail" id="m3144ConfessionHistory"><summary>最近坦白 · ${history.length} 条（仅当事人可见）</summary>
        ${waiting?'<p class="item-desc">只有收到坦白的一方可以选择原谅。不会补回关系数值或恢复已结束的关系。</p>':''}
        <p role="status" id="m3144ForgivenessResult" tabindex="-1"></p>
        <ul>${history.map((x,i)=>`<li>第 ${Number(x.day)} 天 · ${x.actorId===c.a.id?'本人坦白':'收到坦白'} · ${esc(D().labels[x.kind]||'关系记录')}${x.kind==='children'?'（'+Math.max(0,Number(x.quantity)||0)+' 位）':x.kind==='private'&&Number.isSafeInteger(x.privateCount139)?
        '（私密沟通 '+x.privateCount139.toLocaleString('zh-CN')+' 次）'+(x.subjectName?' · '+esc(x.subjectName):''):''} · <strong data-m3144-status>${x.kind==='performances'?'已告知 '+x.quantity.toLocaleString('zh-CN')+' 场':x.separated?'关系结束':x.forgiven?'已经原谅':'尚未原谅'}</strong>
        ${D().canForgive(c.e,c.a.id,x)?`<div class="m3144-forgive-row"><button type="button" class="btn-subtle" data-m3144-forgive="${i}" aria-label="${esc('原谅这条'+(D().labels[x.kind]||'坦白'))}">原谅这条</button></div>`:''}</li>`).join('')}</ul></details>`:''}`}

    </section>`,'n2-street-modal m341-action-sheet');
    const root=document.getElementById('m3Marriage'),sel=s=>root.querySelector(s);
    document.getElementById('modalSheet').scrollTop=0;
    if(navigation.confession||navigation.history){
      const entry=sel(navigation.history?'#m3144ConfessionHistory':'#m341Confession');
      if(entry)entry.open=true;
      entry?.scrollIntoView({block:'start'});
      entry?.querySelector('summary')?.focus({preventScroll:true});
    }
    const run=(fn,keepSection=false)=>{
      if(!root.isConnected||N().actor()?.id!==c.a.id)return;
      const out=fn();
      if(out.ok){
        ui.renderAll();open(ui,out.msg,navigation);
        if(keepSection&&!navigation.confession)document.getElementById('m3MarriageFeedback')?.scrollIntoView({block:'nearest'});
      }else (keepSection&&sel('#m3122Selection')||sel('#m3MarriageFeedback')).textContent=out.msg;
    };
    const bind=(id,fn)=>sel(id)?.addEventListener('click',fn);
    root.querySelectorAll('[data-m3144-forgive]').forEach(button=>button.onclick=()=>{
      if(!root.isConnected||E().state!==state||N().actor()?.id!==c.a.id)return;
      const row=history[Number(button.dataset.m3144Forgive)];
      const out=D().forgive(c.e,c.a.id,row);
      const status=sel('#m3144ForgivenessResult');
      status.textContent=out.msg;
      if(out.ok){
        const label=button.closest('li').querySelector('[data-m3144-status]');
        label.textContent='已经原谅';label.tabIndex=-1;
        label.focus({preventScroll:true});button.parentElement.remove();
      }
    });
    bind('#m3MarriageClose',()=>navigation.onBack?navigation.onBack():ui.closeModal());
    root.querySelectorAll('[data-m3123-marriage-ledger]').forEach(button=>button.onclick=()=>{
      const sub=button.dataset.m3123MarriageLedger;
      if(!root.isConnected||E().state!==state||N().actor()?.id!==c.a.id||
        !window.HouseholdRelations.adults(c.e)||!['outside','private-companion'].includes(sub))return;
      ui.closeModal();
      ui.manageSubTab=sub;
      ui.setTab('manage');
      const body=document.getElementById('deskBody');
      if(body)body.scrollTop=0;
      const target=document.querySelector('#pane-manage [data-n2-section="'+sub+'"]');
      target?.scrollIntoView({block:'nearest'});
      target?.focus({preventScroll:true});
    });
    root.querySelectorAll('[data-m3124-end-type]').forEach(button=>button.onclick=()=>{
      const type=button.dataset.m3124EndType,item=ledgers[type],row=item?.records[Number(button.dataset.m3124EndIndex)];
      const valid=()=>root.isConnected&&E().state===state&&N().actor()?.id===c.a.id&&window.HouseholdRelations.adults(c.e);
      if(!valid()||!row||root.querySelector('dialog'))return;
      const dialog=document.createElement('dialog');
      dialog.className='m344-purchase-dialog';
      dialog.setAttribute('aria-labelledby','m3124EndTitle');
      dialog.innerHTML=`<h3 id="m3124EndTitle">确认结束往来？</h3>
        <p>结束与 <strong>${esc(row.name)}</strong> 的${item.title}往来。只关闭这段关系，不收费；既有记录与子女计划保留。</p>
        <p class="item-desc" role="status"></p>
        <div class="county-choices"><button type="button" class="btn-subtle" data-m3124-end-cancel>取消</button>
          <button type="button" class="btn-danger-subtle" data-m3124-end-confirm>确认结束</button></div>`;
      root.append(dialog);
      const cancel=dialog.querySelector('[data-m3124-end-cancel]'),confirm=dialog.querySelector('[data-m3124-end-confirm]');
      const dismiss=()=>{dialog.close();dialog.remove();if(button.isConnected)button.focus({preventScroll:true});};
      cancel.onclick=dismiss;
      dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
      dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();}});
      confirm.onclick=()=>{
        if(!valid()||!dialog.open||confirm.disabled)return;
        confirm.disabled=true;
        const out=type==='outside'?window.HouseholdRelations.endByParticipant(c.e,row.id,c.a.id,{confirmed:true}):
          window.PrivateCompanion.end(c.e,row.id,c.a.id,{confirmed:true});
        if(!out.ok){dialog.querySelector('[role=status]').textContent=out.msg;confirm.disabled=false;return;}
        dismiss();ui.renderAll?.();open(ui,out.msg,navigation);
      };
      dialog.showModal();cancel.focus({preventScroll:true});
    });
    bind('#m3MarriageEnable',()=>run(()=>{window.CountyChronicle.setAdults(c.e,true);return {ok:true,msg:'已开启成人关系与家庭剧情。'};}));
    bind('#m3MarriageFamily',()=>{if(N().actor()?.id===c.a.id)window.N2Relations.family(ui,m);});
    bind('#m33PactHome',()=>{if(N().actor()?.id===c.a.id)window.N2Relations.family(ui,m);});
    bind('#m33PactPause',()=>{sel('#m33PactPauseConfirm').hidden=false;sel('[data-m33-pact=stop]').focus();});
    bind('#m33PactPauseCancel',()=>{sel('#m33PactPauseConfirm').hidden=true;sel('#m33PactPause').focus();});
    root.querySelectorAll('[data-m33-pact]').forEach(b=>b.onclick=()=>run(()=>pactAct(b.dataset.m33Pact,b.dataset.m33Kind)));
    bind('#m3RepairStart',()=>run(start));
    bind('#m3RepairStep',()=>run(()=>doStep(false)));
    bind('#m3RepairHelp',()=>run(()=>doStep(true)));
    const resolve=k=>run(()=>R().resolve(c.e,m.id,k,Math.random,{personalId:c.a.id}));
    root.querySelectorAll('[data-m3-crisis]').forEach(b=>b.onclick=()=>{
      if(b.dataset.m3Crisis==='divorce'){sel('#m3DivorceConfirm').hidden=false;sel('#m3DivorceNow').focus();}
      else resolve(b.dataset.m3Crisis);
    });
    bind('#m3DivorceNow',()=>resolve('divorce'));
    bind('#m3DivorceCancel',()=>{sel('#m3DivorceConfirm').hidden=true;sel('[data-m3-crisis=divorce]').focus();});
    let ending=null;
    root.querySelectorAll('[data-m3-end-affair]').forEach(b=>b.onclick=()=>{
      ending=c.outside[b.dataset.m3EndAffair];sel('#m3EndConfirm p').textContent='确定结束与 '+ending.name+' 的友邻往来？';
      sel('#m3EndConfirm').hidden=false;sel('#m3EndNow').focus();
    });
    bind('#m3EndCancel',()=>{sel('#m3EndConfirm').hidden=true;ending=null;});
    bind('#m3EndNow',()=>run(()=>ending?window.NeighborAffairs.end(c.e,ending.id,c.a.id):fail('先选一段关系。')));
    const boxes=[...root.querySelectorAll('[data-m3122-incident]')],actions=[...root.querySelectorAll('[data-m3-confess]')];
    const chosen=()=>boxes.filter(box=>box.checked).map(box=>option[Number(box.dataset.m3122Incident)]).filter(Boolean);
    function refreshChoices(){
      const length=chosen().length;
      const status=sel('#m3122Selection');
      if(status)status.textContent=length?'已选 '+length+' 项；金钱坦白合计 '+cash(D().methods.paid.fee*length)+'。':'未选择事项。子女数需单独勾选。';
      for(const button of actions){
        const method=D().methods[button.dataset.m3Confess];
        button.disabled=!length;
        button.textContent=method.label+(method.fee?' · '+cash(method.fee*(length||1))+(length?'':'/项'):'');
      }
    }
    for(const box of boxes)box.addEventListener('change',refreshChoices);
    for(const button of actions)button.onclick=()=>run(()=>D().discloseBatch(c.e,c.a.id,chosen(),button.dataset.m3Confess,Math.random,
      {personalId:c.a.id,expectedPair:q.pair.id,expectedPartner:q.partner.id}),true);
  }
  window.M3Marriage={open,status,start,doStep,pactAct};
})();
