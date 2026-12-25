'use strict';
(()=>{
  const E=()=>window.GameEngine;
  const N=()=>window.N2;
  const places=Object.freeze({
    park:{label:'公园散步',price:0,gain:12},
    teahouse:{label:'茶馆小聚',price:45,gain:18},
    book:{label:'书店读书会',price:70,gain:22},
    ...Object.fromEntries(window.GAME_CONFIG.DATE_SPOTS.filter(p=>p.id!=='park_walk')
      .map(p=>[p.id,{label:p.name,price:p.cost,gain:12+p.baseBonus}])),
  });
  const fail=msg=>({ok:false,msg});
  const success=msg=>({ok:true,msg});
  const saved=()=>{try{return N().save()!==false;}catch{return false;}};
  const remember=(obj,keys)=>{
    if(!obj)return ()=>{};
    const entries=keys.map(k=>[k,Object.getOwnPropertyDescriptor(obj,k)]);
    return ()=>{for(const [k,d] of entries){if(d)Object.defineProperty(obj,k,d);else delete obj[k];}};
  };
  function rememberOutingEconomy(state,profile,from,to){
    const pair=[from,to],key=JSON.stringify([...pair].sort());
    const matches=r=>pair.every(id=>[r.male?.id,r.female?.id].includes(id));
    const originals=[
      remember(profile,['personalBalance','memories52']),remember(state,['money']),remember(state.stats,['totalExpense']),
      remember(state.n2?.rapport,[key]),remember(state.friends?.find(matches),['familiarity']),
      remember(state.dating?.find(matches),['affection'])
    ];
    return ()=>originals.forEach(undo=>undo());
  }

  const today=()=>E().state.day;
  const person=id=>N().lookup(id);
  const rows=()=>Array.isArray(E().state.n2Outings)?E().state.n2Outings.filter(r=>r?.id&&r.from!==r.to&&Object.hasOwn(places,r.place)):[];
  const involves=(row,id)=>row?.from===id||row?.to===id;
  const active=row=>['invited','accepted'].includes(row?.status)&&row.day>=today();
  const other=(row,id)=>row.from===id?row.to:row.from;
  const assigned=(day,id,except='')=>Boolean(window.A5Trip?.awayOn(id,day))||rows().some(r=>r.id!==except&&r.day===day&&r.status==='accepted'&&involves(r,id));
  const availability=(initiator,guest)=>Boolean(initiator&&guest&&initiator.id!==guest.id&&
    [initiator,guest].every(p=>p.n2TalkPreference!==false&&p.n2OutingPreference!==false));
  const thriftyPlaces=new Set(['teahouse','book']);
  const thrifty=(id,place,source)=>source==='personal'&&thriftyPlaces.has(place)&&
    E().getUnspokenSecretEntries(id).some(entry=>entry.effect==='thrifty_outings');
  const fare=(place,discount)=>discount&&thriftyPlaces.has(place)?Math.ceil(places[place].price*4/5):places[place].price;
  const rowFare=row=>fare(row.place,row.thriftyFare===true&&row.source==='personal'&&row.kind!=='date'&&!row.forcedImmediate);
  const quickPlaces=new Set(['park','teahouse','book']);
  const mayQuickAccept=(a,b,place)=>quickPlaces.has(place)&&availability(a,b)&&b.n2OutingQuickOptIn===true&&
    [a,b].every(p=>p.age>=18&&N().playable(p)&&p.willingness!==0&&!p.needsParentConfirm&&!p.countyHouseholdPressure&&!N().isNearDeath(p.id))&&
    N().conversationKing(a);
  function send(targetId,place,day,{persist=true}={}){
    const a=N().actor(),b=person(targetId),offer=Object.hasOwn(places,place)?places[place]:null;
    if(!a||!availability(a,b)||!N().known(b.id))return fail('只能邀请已认识、愿意往来的成年人物。');
    if(!offer||!Number.isSafeInteger(day)||day<today()||day>today()+6)return fail('请从未来七天中选一天。');
    if(window.A5Memory?.block(b.id))return fail(window.A5Memory.block(b.id));
    if(window.A5Trip?.awayOn(a.id,day)||window.A5Trip?.awayOn(b.id,day))return fail('那天有人还在旅途中，请换一天。');
    if(assigned(day,a.id)||assigned(day,b.id))return fail('所选日期已有一场确认的个人活动。');
    if(rows().some(r=>active(r)&&involves(r,a.id)&&involves(r,b.id)))return fail('双方已有未完成的邀约，请先处理旧邀约。');
    if(rows().filter(r=>r.kind!=='date'&&r.created===today()&&r.from===a.id).length>=5)return fail('今日最多发送 5 封邀约。');
    const e=E(),state=e.state,before=state.n2Outings,priorUid=e.uid;
    const quick=mayQuickAccept(a,b,place),source=N().walletMode(a.id);
    const discount=thrifty(a.id,place,source),id='n2out_'+(e.uid++);
    state.n2Outings=[...rows().filter(r=>r.day>=today()-30),{
      id,from:a.id,to:b.id,place,day,status:quick?'accepted':'invited',created:today(),source,attendance:[],counts:true,...(discount?{thriftyFare:true}:{})
    }];
    if(persist&&!saved()){
      if(before===undefined)delete state.n2Outings;else state.n2Outings=before;
      e.uid=priorUid;
      return fail('未能保存，邀约没有寄出。');
    }
    return quick?{ok:true,id,quick,msg:'对方已开启快捷接约。行程已加入双方周历，仍需当天签到；现在不扣费。'}:
      {ok:true,id,msg:'邀约已寄出。可等待回信，也可在这里代对方答复；现在不扣费。'};
  }
  // 街坊主动来信：只寄给当前人物，须本人答复；同时最多一封，两天内不重复。
  function mayReceive(fromId,place,day){
    const a=N().actor(),b=person(fromId);
    return Boolean(a&&b&&N().profile(a.id).muteInvites!==true&&N().known(b.id)&&!window.A5Memory?.block(b.id)&&availability(b,a)&&Object.hasOwn(places,place)&&day>today()&&day<=today()+6&&
      !assigned(day,a.id)&&!assigned(day,b.id)&&!rows().some(r=>active(r)&&involves(r,a.id)&&involves(r,b.id))&&
      !rows().some(r=>r.auto===true&&r.to===a.id&&(r.status==='invited'&&active(r)||r.created>today()-2)));
  }
  function receive(fromId,place,day){
    if(!mayReceive(fromId,place,day))return fail('现在不能来信。');
    const e=E(),id='n2out_'+(e.uid++);
    e.state.n2Outings=[...rows().filter(r=>r.day>=today()-30),{id,from:fromId,to:N().actor().id,place,day,status:'invited',created:today(),source:'personal',attendance:[],auto:true,counts:true}];
    return {ok:true,id};
  }
  const letter=id=>{const r=rows().find(r=>r.auto===true&&r.to===id&&r.status==='invited'&&active(r));
    return r?{title:(person(r.from)?.name||'街坊')+'约你'+(r.day===today()?'今天':'第 '+r.day+' 天')+'去'+places[r.place].label,note:'去个人来信答复'}:null;};
  const forceDateExtraFee=300;
  const rushInvite=(a,b,place)=>rows().find(r=>ordinary(r)&&active(r)&&r.from===a.id&&r.to===b.id&&r.day===today()&&r.place===place);
  const rushBlock=(a,b,place,proxy=false)=>{
    if(!N().playable(a)||!N().playable(b)||a.id===b.id)return '请选择有效的成年对象。';
    if(!availability(a,b)||!proxyReady([a,b]))return '有一方不愿或暂时不能参加，未扣费。';
    if(window.A5Memory?.block(b.id))return window.A5Memory.block(b.id);
    const agreed=rushInvite(a,b,place);
    if([a.id,b.id].some(id=>assigned(today(),id,agreed?.id)))return '今天已有确认的个人活动，未扣费。';
    if(proxy&&!N().known(b.id))return '只能代已认识的对象确认普通活动。';
    if(b.n2OutingPreference!==true&&agreed?.status!=='accepted'&&!proxy)
      return '对方尚未明确同意。可勾选代对方同意本次普通活动，或等对方答复。';
    return '';
  };
  function forceDate(targetId,place,{proxy=false}={}){
    const a=N().actor(),b=person(targetId),offer=Object.hasOwn(places,place)?places[place]:null;
    if(!offer)return fail('请选择有效的普通活动场地。');
    const blocked=rushBlock(a,b,place,proxy===true);
    if(blocked)return fail(blocked);
    const totalCost=(Number(offer.price)||0)+forceDateExtraFee;
    const source=N().walletMode(a.id)==='shared'?'shared':'personal';
    const e=E(),state=e.state,p=N().profile(a.id), pending=rushInvite(a,b,place);
    const undoEconomy=rememberOutingEconomy(state,p,a.id,b.id),undoOutings=remember(state,['n2Outings']),priorUid=e.uid;
    if(!N().pay(totalCost,a.id,{source}))return fail(`当前钱包余额不足 ¥${totalCost.toLocaleString()}，未扣款。`);
    if(!N().known(b.id))N().recognize(b);
    const id=pending?.id||'n2out_'+(e.uid++);
    const boost=window.RelationshipBackground?.pair(a,b)||0;
    const gain=N().gainRapport(b.id,offer.gain+boost);
    window.A5Memory?.note(b.id,'kept');
    const entry={id,from:a.id,to:b.id,place,day:today(),status:'done',created:pending?.created??today(),completed:today(),source,
      attendance:[a.id,b.id],gain,forcedImmediate:true,...(proxy===true||pending?.replyOnBehalf?{replyOnBehalf:true}:{})};
    state.n2Outings=[...rows().filter(r=>r.id!==id&&r.day>=today()-30),entry];
    if(!saved()){
      e.uid=priorUid;undoOutings();undoEconomy();
      return fail('存档未写入，本次加急未完成、未扣费。');
    }
    return {ok:true,id,gain,msg:`已支付 ¥${totalCost.toLocaleString()}（场地费 + ¥${forceDateExtraFee} 加急费），立刻与 ${b.name} 完成「${offer.label}」！熟悉度 +${gain}。`};
  }
  const ordinary=row=>Boolean(row&&!row.kind&&!row.forcedImmediate);
  const proxyReady=participants=>participants.every(p=>p&&p.age>=18&&N().playable(p)&&p.willingness!==0&&
    !p.needsParentConfirm&&!p.countyHouseholdPressure&&!N().isNearDeath?.(p.id));
  const venueScene=r=>window.N2Moments?.scripts?.[r.place]?.scene;
  function recordOutingReply(r,kind,proxy=false){
    if(kind==='accept'){
      const initiator=person(r.from),guest=person(r.to);
      if(!availability(initiator,guest))return fail('有一方现在不愿往来。');
      if(proxy&&!proxyReady([initiator,guest]))return fail('有一方目前无法参加，未替对方确认。');
      if([r.from,r.to].some(id=>assigned(r.day,id,r.id)))return fail('所选日期已有确认活动。');
    }
    const state=E().state,before=state.n2Outings;
    const next={...r,status:kind==='accept'?'accepted':'declined',...(proxy?{replyOnBehalf:true}:{})};
    state.n2Outings=before.map(row=>row===r?next:row);
    if(!saved()){state.n2Outings=before;return fail('未能保存答复，邀约未变更。');}
    return success(kind==='accept'?(proxy?'已代对方接受。行程已加入双方周历，仍需当天分别签到，现在不扣费。':'邀约已接受，记入双方个人周历。'+(r.day===today()?'今天就可以赴约，点「前往签到地点」。':'第 '+r.day+' 天到「个人来信 · 待赴约」里点「前往签到地点」。')):
      (proxy?'已代对方谢绝，没有扣费。':'已谢绝邀约，没有扣费。'));
  }
  function decideOnBehalf(id,kind){
    const a=N().actor(),r=rows().find(row=>row.id===id);
    if(!a||!ordinary(r)||r.from!==a.id||r.status!=='invited'||!active(r)||!['accept','decline'].includes(kind))
      return fail('只能代答本人寄出的普通邀约，且须仍在等待回复。');
    return recordOutingReply(r,kind,true);
  }
  function attendOnBehalf(id){
    const a=N().actor(),r=rows().find(row=>row.id===id);
    if(!a||!ordinary(r)||r.from!==a.id||r.status!=='accepted')
      return fail('只能代替本人普通邀约的受邀者签到，且行程须已确认。');
    if(r.day!==today())return fail('只能在约定当天代签到。');
    const scene=venueScene(r);
    if(!scene||E().state.currentScene!==scene)return fail('请先到约定场地再代签到。');
    const initiator=person(r.from),guest=person(r.to);
    if(!proxyReady([initiator,guest]))return fail('有一方目前无法参加，未替对方签到。');
    return recordAttendance(a,r,r.to,initiator,guest,true);
  }
  function recordAttendance(a,r,attendee,initiator,guest,proxy=false){
    const offer=places[r.place];
    if(!availability(initiator,guest))return fail('有一方目前不愿参加。');
    const scene=venueScene(r);
    if(!scene||E().state.currentScene!==scene)return fail('请先到约定场地再签到。');
    const sign=new Set(Array.isArray(r.attendance)?r.attendance.filter(id=>involves(r,id)):[]);
    if(sign.has(attendee))return fail(proxy?'对方已签到。':'本人已签到。');
    sign.add(attendee);
    if(r.auto===true&&attendee===r.to)sign.add(r.from); // 主动邀约的街坊会按时到场
    if(sign.size<2){
      const before=r.attendance,historicalProxy=r.attendanceOnBehalf;
      r.attendance=[...sign];if(proxy)r.attendanceOnBehalf=true;
      if(!saved()){
        if(before===undefined)delete r.attendance;else r.attendance=before;
        if(historicalProxy===undefined)delete r.attendanceOnBehalf;else r.attendanceOnBehalf=historicalProxy;
        return fail('未能保存签到，行程未变更。');
      }
      return success(proxy?'已代对方签到，还需本人签到。':'已签到，等待另一位本人确认到场。');
    }
    const source=r.source==='shared'?'shared':'personal',cost=rowFare(r);
    const undoOuting=remember(r,['attendance','status','completed','attendanceOnBehalf','gain']);
    const undoEconomy=rememberOutingEconomy(E().state,N().profile(r.from),r.from,r.to),undoMemory=remember(N().profile(a.id),['memories52']);
    if(!N().pay(cost,r.from,{source}))return fail((source==='shared'?'共用':'发起人个人')+'钱包余额不足，未结算。');
    r.attendance=[...sign];r.status='done';r.completed=today();
    if(proxy)r.attendanceOnBehalf=true;
    const boost=window.RelationshipBackground?.pair(initiator,guest)||0;
    r.gain=N().gainRapport(other(r,a.id),offer.gain+boost);
    window.A5Memory?.note(other(r,a.id),'kept');
    if(!saved()){undoOuting();undoEconomy();undoMemory();return fail('未能保存，本次未扣费，签到和熟悉度仍为结算前状态。');}
    return success(`${proxy?'已代对方签到。':''}活动完成，熟悉度 +${r.gain}。 ${cost?`${source==='shared'?'共用钱包':'发起人的个人钱包'}支出 ¥${cost}。`:'没有扣费。'}`);
  }
  function decide(id,kind){
    const a=N().actor(),r=rows().find(r=>r.id===id);
    if(!a||!r||!involves(r,a.id)||!active(r))return fail('这封邀约不属于当前人物，或已过期。');
    const initiator=person(r.from),guest=person(r.to),offer=places[r.place];
    if(!offer)return fail('活动场地已失效。');
    if(kind==='accept'){
      if(r.to!==a.id||r.status!=='invited')return fail('只有收件人可以接受待处理的邀约。');
      return recordOutingReply(r,kind);
    }
    if(kind==='decline'||kind==='cancel'){
      if(kind==='decline'&&(r.to!==a.id||r.status!=='invited')||kind==='cancel'&&r.status==='invited'&&r.from!==a.id)
        return fail('当前身份不能处理这一状态。');
      if(kind==='decline')return recordOutingReply(r,kind);
      const undo=remember(r,['status']),undoMemory=remember(N().profile(a.id),['memories52']),late=r.status==='accepted'&&r.day===today()&&r.counts===true;r.status='canceled';
      if(late)window.A5Memory?.note(other(r,a.id),'cancel');
      if(!saved()){undo();undoMemory();return fail('未能保存，活动没有取消。');}
      return success('已取消活动，没有扣费。');
    }
    if(kind!=='attend'||r.status!=='accepted'||r.day!==today())return fail('必须在约定当天签到。');
    return recordAttendance(a,r,a.id,initiator,guest);
  }
  const status={invited:'待回信',accepted:'已约定',done:'已完成',declined:'已谢绝',canceled:'已取消',expired:'已过期'};
  function upcoming(id){
    if(N().actor()?.id!==id)return null;
    const plan=rows().filter(r=>involves(r,id)&&active(r)&&r.status==='accepted').sort((a,b)=>a.day-b.day)[0];
    if(!plan)return null;
    const when=plan.day===today()?(plan.attendance?.includes(id)?'今天 · 已签到':'今天 · 去签到'):'第 '+plan.day+' 天';
    return {title:when+' · '+places[plan.place].label,note:'和'+(person(other(plan,id))?.name||'街坊')+'的约定'};
  }
  // 今天还没赴的约：普通活动和今晚的茶馆预约。
  const dueToday=id=>N().actor()?.id===id?rows().filter(r=>involves(r,id)&&r.status==='accepted'&&r.day===today()&&!r.attendance?.includes(id)).length+(window.M3TeaEvenings?.waiting?.(id).length||0):0;
  function preview(ui,el,a,b,place){
    const spot=window.N2Moments.scripts[place],offer=places[place];
    if(!a||!b||!spot||!offer){el.replaceChildren();return;}
    const discount=thrifty(a.id,place,N().walletMode(a.id)),cost=fare(place,discount);
    window.N2Talk.postcard(ui,el,{scene:spot.scene,people:[a,b],title:spot.title,
      note:offer.label+' · '+(cost?N().walletLabel(a.id)+' ¥'+cost+(discount?' · 精打细算八折':''):'免费')});
  }
  function open(ui,section='calendar',feedback='',peerId='',draft={}){
    const a=N().actor();
    if(!a)return;
    const esc=ui.escapeAttr,day=today(),own=rows().filter(r=>involves(r,a.id));
    const name=id=>person(id)?.name||'不在册人物';
    const action=(id,key,label,disabled=false)=>`<button type="button" class="btn-subtle" data-n2-life-id="${esc(id)}" data-n2-life-act="${key}" ${disabled?'disabled':''}>${label}</button>`;
    const proxyButtons=r=>r.from===a.id&&r.status==='invited'&&active(r)&&ordinary(r)?
      `<button type="button" class="btn-jade" data-n2-life-proxy="accept" data-n2-life-proxy-id="${esc(r.id)}">代对方接受</button>
      <button type="button" class="btn-subtle" data-n2-life-proxy="decline" data-n2-life-proxy-id="${esc(r.id)}">代对方谢绝</button>`:'';
    const attendButtons=r=>{
      if(r.status!=='accepted'||r.day!==day)return '';
      const ownSigned=r.attendance?.includes(a.id),peerSigned=r.attendance?.includes(other(r,a.id)),fare=rowFare(r);
      const scene=venueScene(r),actual=Boolean(scene&&E().state.currentScene===scene);
      const canProxy=r.from===a.id&&ordinary(r)&&!r.attendance?.includes(r.to);
      const signIn=ownSigned?'':action(r.id,'attend',peerSigned?'本人签到并完成活动'+(fare?' · 结算 ¥'+fare:''):'本人签到',!actual);
      const proxyLabel=ownSigned?'代对方签到并完成活动'+(fare?' · 结算 ¥'+fare:''):'代对方签到';
      const go=scene&&!actual&&(!ownSigned||canProxy)?`<button type="button" class="btn-primary" data-n2-life-venue="${esc(scene)}">前往签到地点 · ${esc(window.GAME_CONFIG.SCENES[scene]?.name||places[r.place].label)}</button>`:'';
      return go+signIn+(canProxy?`<button type="button" class="btn-subtle" data-n2-life-proxy="attend" data-n2-life-proxy-id="${esc(r.id)}" ${actual?'':'disabled'}>${proxyLabel}</button>`:'');
    };
    const card=(r,buttons='')=>`<article class="county-plan n2-life-entry"><div><strong>${places[r.place].label} · ${esc(name(other(r,a.id)))}</strong>
      <p class="item-desc">第 ${Number(r.day)} 天 · ${status[active(r)||!['invited','accepted'].includes(r.status)?r.status:'expired']||'未登记'}
      ${r.status==='accepted'?` · 已签到 ${Number(r.attendance?.length)||0}/2`:''}
      ${places[r.place].price?' · '+(r.from===a.id?(r.source==='shared'?'共用钱包':'个人钱包'):'邀请人支付')+' ¥'+rowFare(r)+(r.thriftyFare===true?'（八折）':''):' · 免费'}</p></div>
      <div class="county-choices">${buttons}${r.status==='done'&&person(other(r,a.id))?
        `<button type="button" class="${r.memory?'btn-subtle':'btn-jade'}" data-n2-moment="${esc(r.id)}">${r.memory?'重温':'走进'}「${esc(window.N2Moments.scripts[r.place].title)}」</button>`:''}</div></article>`;
    const nav=`<nav class="county-choices" aria-label="个人日程入口">
      ${[['calendar','个人周历'],['inbox','个人来信'],['invite','安排邀约'],['journal','出行手账']].map(([id,label])=>
        `<button type="button" class="btn-subtle" data-n2-life-tab="${id}" aria-pressed="${id===section}">${label}</button>`).join('')}
      </nav>`;
    let view='',hotelLetters=[];
    if(section==='invite'){
      const known=N().people().filter(b=>b.id!==a.id&&N().known(b.id));
      const sent=own.find(r=>r.id===draft.sentId&&r.from===a.id);
      const receipt=sent?`<section class="n2-life-sent" aria-label="刚寄出的普通邀约">
        ${card(sent,proxyButtons(sent)+attendButtons(sent)+(sent.status==='accepted'?
          '<button type="button" class="btn-subtle" data-n2-life-tab="calendar">查看个人周历</button>':''))}
        ${sent.status==='invited'?'<p class="item-desc">代答只确认普通邀约，不会签到、扣款或确认其他活动。</p>':''}</section>`:'';
      view=known.length?`<div id="n2LifePreview" aria-live="polite"></div>
        <p class="item-desc">普通邀约需对方同意并按期签到。双方都愿意且可参加时，可付 ¥${forceDateExtraFee} 加急费另加场地费，当天完成普通活动。</p>
        <label class="n2-label">邀请对象<select id="n2LifePeer">${known.map(b=>`<option value="${esc(b.id)}" ${peerId===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label>
        <label class="n2-label">场地<select id="n2LifePlace">${Object.entries(places).map(([id,p])=>`<option value="${id}" ${draft.place===id?'selected':''}>${p.label} · ${p.price?'¥'+fare(id,thrifty(a.id,id,N().walletMode(a.id))):'免费'}</option>`).join('')}</select></label>
        <label class="n2-label">安排日期（普通邀约）<select id="n2LifeDay">${Array.from({length:7},(_,i)=>`<option value="${day+i}" ${draft.day===day+i?'selected':''}>第 ${day+i} 天${i===0?'（今天）':''}</option>`).join('')}</select></label>
        <p class="item-desc" id="n2LifeQuickHint" role="status" hidden></p>
        <label class="county-opt" id="n2LifeRushProxyLabel"><input type="checkbox" id="n2LifeRushProxy" aria-describedby="n2LifeRushProxyNote"> 代对方同意本次普通活动</label>
        <p class="item-desc" id="n2LifeRushProxyNote">仅用于这次加急，不修改对方设置。对方明确拒绝或当天不能参加时不可代选。</p>
        <p class="item-desc" id="n2LifeRushHint" role="status" hidden></p>
        <div class="county-choices"><button type="button" class="btn-subtle" id="n2LifeSend">寄出普通邀约</button>
        <button type="button" class="btn-primary" id="n2LifeForceDate">加急安排普通活动</button></div>${receipt}`:
        '<p class="county-plan">还没有可约的熟人。<button type="button" class="btn-jade" id="n2LifeMeet">去现场认识街坊</button></p>';
    }else if(section==='inbox'){
      const incoming=own.filter(r=>active(r)&&r.status==='invited'&&r.to===a.id);
      const outgoing=own.filter(r=>active(r)&&r.status==='invited'&&r.from===a.id);
      const pending=window.N2Conversation?.unread(a.id)||0;
      const partner=window.M3PartnerInvites?.view();
      const teaUnread=window.M3TeaEvenings?.unread(a.id)||0;
      const partnerUnread=window.M3PartnerInvites?.unread(a.id)||0;
      hotelLetters=window.M3Experience?.offers(a,{deliver:true})||[];
      // 接受以后不能从来信里消失：写明哪天、去哪、点哪里。
      const spotName=r=>window.GAME_CONFIG.SCENES[venueScene(r)]?.name||places[r.place].label;
      const agreed=own.filter(r=>active(r)&&r.status==='accepted').sort((x,y)=>x.day-y.day),teaDue=window.M3TeaEvenings?.waiting?.(a.id)||[];
      const finished=own.filter(r=>r.status==='done'&&r.day===day&&!r.memory&&!r.forcedImmediate).reverse().slice(0,3);
      const missed=own.filter(r=>r.status==='accepted'&&r.day<day&&r.day>=day-3).reverse().slice(0,3);
      const atTea=E().state.currentScene==='teahouse',steps=r=>r.day!==day?'第 '+r.day+' 天去「'+spotName(r)+'」签到，还有 '+(r.day-day)+' 天。':
        r.attendance?.includes(a.id)?'你已签到，等对方到场。':E().state.currentScene===venueScene(r)?'已到「'+spotName(r)+'」，点「本人签到」就算赴约。':'就是今天：先去「'+spotName(r)+'」，再点「本人签到」。';
      const dueCard=agreed.length||teaDue.length||finished.length||missed.length?`<section class="m3146-inbox-group is-due" id="n2LifeDue"><div><h3>待赴约</h3><span class="county-tag">${agreed.length+teaDue.length} 场</span></div>
        ${agreed.map(r=>`<p class="n2-life-step">${esc(steps(r))}</p>`+card(r,attendButtons(r)+action(r.id,'cancel','取消行程'))).join('')}
        ${teaDue.map(t=>`<article class="county-plan n2-life-entry"><div><strong>${esc(t.title)} · ${esc(t.names)}</strong><p class="item-desc">今天夜晚 · 老街茶馆。${atTea?(E().state.period===2?'打开预约，点「本人到场」。':'夜晚时段才能签到，先推进时段。'):'先去茶馆，夜晚时段签到。'}</p></div>
          <div class="county-choices">${atTea?'':'<button type="button" class="btn-primary" data-n2-life-venue="teahouse">前往老街茶馆</button>'}<button type="button" class="btn-subtle" data-n2-life-tea>打开茶馆预约</button></div></article>`).join('')}
        ${finished.map(r=>card(r)).join('')}
        ${missed.map(r=>card(r,person(other(r,a.id))?`<button type="button" class="btn-subtle" data-n2-life-again="${esc(other(r,a.id))}" data-n2-life-place="${esc(r.place)}">错过了 · 重新约</button>`:'')).join('')}</section>`:'';
      const hotelCard=hotelLetters.length?`<section id="m36HotelInbox"><h3>宜家酒店来信 · ${hotelLetters.length} 封待答复</h3>
        <p class="item-desc">每个时段最多 2 封，当天有效。不会自动入住或扣款。</p>
        ${hotelLetters.map((hotel,i)=>`<article class="county-plan m36HotelMail">
          <p><strong>${esc(hotel.name)}</strong>（${hotel.known?'熟人':'陌生人'}）邀请你到宜家酒店见面。<small> · ${esc(window.GAME_CONFIG.PERIODS[hotel.period]?.name)}</small></p>
          <div class="county-choices"><button type="button" class="btn-primary" data-m36-hotel-go="${i}">确认 · 前往宜家酒店</button>
          <button type="button" class="btn-subtle" data-m36-hotel-decline="${i}">谢绝</button></div></article>`).join('')}</section>`:'';
      const policy=window.RelationshipDisclosure;
      const canOpenCase=a.age>=18&&window.CountyChronicle.data(E().state).adults===true&&window.M3Marriage;
      const unresolved=canOpenCase?(E().state.relationshipDisclosures||[]).filter(row=>policy?.canForgive(E(),a.id,row)).length:0;
      const shortcut=(id,label,note,highlight=false)=>`<button type="button" id="${id}" class="btn-subtle ${highlight?'m3146-inbox-priority':''}">
        <strong>${label}</strong><small>${note}</small></button>`;
      const shortcuts=[
        canOpenCase?shortcut('n2LifeDisclosures','坦白与原谅',unresolved?'有 '+unresolved+' 条可原谅':'主动坦白 · 查看历史',Boolean(unresolved)):'',
        window.N2Conversation&&a.age>=18?shortcut('m3146DisclosureMail','资料来信',pending?'有 '+pending+' 封待答复':'读取或答复资料请求',Boolean(pending)):'',
        partner?shortcut('m34LifeInvites','伴侣私密邀约',partnerUnread?partnerUnread+' 封待答复':partner.followupWindow&&!partner.waiting?'可回访':'查看伴侣邀约',Boolean(partnerUnread)):'',
        window.M3TeaEvenings?.visible(a.id)?shortcut('m334TeaEveningsMail','茶馆晚间预约',teaUnread?teaUnread+' 封待答复':teaDue.length?'今晚有约 · 待签到':'查看预约',Boolean(teaUnread||teaDue.length)):''
      ].filter(Boolean);
      view=`<button type="button" class="btn-subtle" id="countyMail" aria-pressed="${!N().profile(a.id).muteInvites}">街坊主动邀约 · ${N().profile(a.id).muteInvites?'已关闭':'已开启'}</button><p class="item-desc">只控制新邀约，已收到的来信和行程保留。</p>${shortcuts.length?`<nav class="m3146-inbox-shortcuts" aria-label="来信分类">${shortcuts.join('')}</nav>`:''}${dueCard}${hotelCard}
        <section class="m3146-inbox-group"><div><h3>收到的邀约</h3><span class="county-tag">${incoming.length} 封</span></div>
        ${incoming.map(r=>card(r,action(r.id,'accept','接受')+action(r.id,'decline','谢绝'))).join('')||'<p class="item-desc">没有待答复的普通邀约。</p>'}</section>
        <section class="m3146-inbox-group"><div><h3>已寄出的邀约</h3><span class="county-tag">${outgoing.length} 封</span></div>
        ${outgoing.map(r=>card(r,proxyButtons(r)+action(r.id,'cancel','撤回'))).join('')||'<p class="item-desc">没有待对方回复的邀约。</p>'}</section>`;
    }else if(section==='journal'){
      view='<h3>最近 30 天的出行记录</h3>'+
        (own.filter(r=>!active(r)&&r.day>=day-30).reverse().sort((a,b)=>b.day-a.day).map(r=>card(r)).join('')||'<p>尚无已办结活动。</p>');
    }else{
      const ownEvents=N().personalEvents(a.id).filter(r=>r.stage&&r.stage!=='canceled'&&r.day>=day&&r.day<=day+6);
      view=`${own.filter(r=>r.day===day&&r.status==='done').reverse().map(r=>card(r)).join('')}
        <p class="item-desc">只显示本人的已确认行程和社区报名。活动当天可签到。</p>
        <ol class="n2-life-week">${Array.from({length:7},(_,i)=>{
          const d=day+i;
          const plans=own.filter(r=>active(r)&&r.status==='accepted'&&r.day===d);
          const community=ownEvents.filter(r=>r.day===d);
          return `<li><strong>第 ${d} 天${i===0?' · 今天':''}</strong>
            ${plans.map(r=>card(r,attendButtons(r)+action(r.id,'cancel','取消行程'))).join('')}
            ${community.map(r=>`<button type="button" class="btn-subtle" data-n2-life-community>社区 · ${esc(r.name)} · 去待办</button>`).join('')}
            ${plans.length||community.length?'':'<span class="item-desc">暂无安排</span>'}</li>`;
        }).join('')}</ol>`;
    }
    const headings={calendar:'个人周历',inbox:'个人来信',invite:'安排邀约',journal:'出行手账'};
    const heading=`<h2 class="section-heading">${headings[section]||headings.calendar}</h2>`;
    const who=`<p class="item-desc">当前身份：${esc(a.name)} · ${N().walletLabel(a.id)} ¥${N().profile(a.id).balance.toLocaleString()}</p>`;
    const close='<button type="button" class="btn-subtle" id="n2LifeClose">关闭</button>';
    const content=`${nav}<p class="item-desc" id="n2LifeFeedback" role="status">${esc(feedback)}</p>${view}`;
    if(section==='inbox'){
      ui.openModal(`<section class="n2-life m3146-inbox" id="n2Life"><header class="n2-street-head"><div class="n2-street-top">${heading}${close}</div>${who}</header>
        <div class="n2-street-body m3146-inbox-body">${content}</div></section>`,'n2-street-modal m3146-inbox-modal',{viewKey:'personal-inbox:'+a.id});
    }else ui.openModal(`<section class="n2-life" id="n2Life">${heading}${who}${content}${close}</section>`);
    const el=document.getElementById('n2Life'),sheet=document.getElementById('modalSheet');
    el.querySelector('#countyMail')?.addEventListener('click',()=>{
      if(N().actor()?.id!==a.id)return;
      const result=window.M3VenueInvites.saveAction(E(),()=>{
        const p=N().profile(a.id);p.muteInvites=!p.muteInvites;
        return {ok:true,msg:p.muteInvites?'已关闭街坊主动邀约。':'已恢复街坊主动邀约。'};
      });
      open(ui,'inbox',result.msg);
    });
    if(sheet&&Number.isFinite(draft.scrollTop))sheet.scrollTop=draft.scrollTop;
    const currentDraft=()=>({
      peer:el.querySelector('#n2LifePeer')?.value||peerId,
      place:el.querySelector('#n2LifePlace')?.value,
      day:Number(el.querySelector('#n2LifeDay')?.value),
      sentId:draft.sentId,
      scrollTop:sheet?.scrollTop
    });
    const respond=(r,next=section)=>{
      if(r.ok)ui.renderAll();
      if(!r.ok&&section==='invite'){el.querySelector('#n2LifeFeedback').textContent=r.msg;return;}
      const kept=currentDraft();
      open(ui,r.ok?next:section,r.msg,kept.peer,kept);
    };
    el.querySelectorAll('[data-n2-moment]').forEach(b=>b.onclick=()=>window.N2Moments.open(ui,b.dataset.n2Moment));
    el.querySelector('#n2LifeMeet')?.addEventListener('click',()=>{ui.closeModal();ui.setTab('dossiers');});
    el.querySelectorAll('[data-m36-hotel-go]').forEach(btn=>btn.addEventListener('click',()=>{
      if(!window.N2Street.openHotelInvite(ui,hotelLetters[btn.dataset.m36HotelGo]))open(ui,'inbox','这封邀约已不可用。');
    }));
    el.querySelectorAll('[data-m36-hotel-decline]').forEach(btn=>btn.addEventListener('click',()=>{
      const ok=window.M3Experience.dismiss(hotelLetters[btn.dataset.m36HotelDecline]);
      if(ok)ui.renderAll();
      open(ui,'inbox',ok?'已谢绝酒店邀约。':'这封邀约已不可用。');
    }));
    el.querySelector('#m334TeaEveningsMail')?.addEventListener('click',()=>window.M3TeaEvenings.open(ui,'',()=>open(ui,'inbox')));
    el.querySelector('#m34LifeInvites')?.addEventListener('click',()=>window.M3PartnerInvites.open(ui,'',()=>open(ui,'inbox')));
    el.querySelectorAll('[data-n2-life-tea]').forEach(b=>b.onclick=()=>window.M3TeaEvenings.open(ui,'',()=>open(ui,'inbox')));
    el.querySelectorAll('[data-n2-life-again]').forEach(b=>b.onclick=()=>open(ui,'invite','',b.dataset.n2LifeAgain,{place:b.dataset.n2LifePlace}));
    const returnInbox=()=>{
      const kept=currentDraft();
      return ()=>open(ui,'inbox','',kept.peer,kept);
    };
    el.querySelector('#n2LifeDisclosures')?.addEventListener('click',()=>{
      if(!el.isConnected||N().actor()?.id!==a.id)return;
      const hasPending=(E().state.relationshipDisclosures||[]).some(row=>window.RelationshipDisclosure?.canForgive(E(),a.id,row));
      window.M3Marriage.open(ui,'',{confession:!hasPending,history:hasPending,onBack:returnInbox(),backLabel:'返回个人来信'});
    });
    el.querySelector('#m3146DisclosureMail')?.addEventListener('click',()=>{
      if(el.isConnected&&N().actor()?.id===a.id)window.N2Conversation.mail(ui,'',returnInbox());
    });
    el.querySelectorAll('[data-n2-life-tab]').forEach(b=>b.onclick=()=>open(ui,b.dataset.n2LifeTab));
    el.querySelectorAll('[data-n2-life-proxy]').forEach(b=>b.onclick=()=>{
      if(!el.isConnected||N().actor()?.id!==a.id)return;
      const out=b.dataset.n2LifeProxy==='attend'?attendOnBehalf(b.dataset.n2LifeProxyId):
        decideOnBehalf(b.dataset.n2LifeProxyId,b.dataset.n2LifeProxy);
      if(!out.ok){el.querySelector('#n2LifeFeedback').textContent=out.msg;return;}
      const kept=currentDraft();
      ui.renderAll();
      open(ui,section,out.msg,kept.peer,kept);
    });
    el.querySelectorAll('[data-n2-life-venue]').forEach(b=>b.onclick=()=>{
      if(!el.isConnected||N().actor()?.id!==a.id)return;
      const kept=currentDraft();
      ui.travelAndEnterScene(b.dataset.n2LifeVenue);
      if(E().state.currentScene===b.dataset.n2LifeVenue)open(ui,section,'已到签到地点，可以分开签到。',kept.peer,kept);
      else el.querySelector('#n2LifeFeedback').textContent='现在去不了那里，换个时段再试。';
    });
    el.querySelectorAll('[data-n2-life-act]').forEach(b=>b.onclick=async()=>{
      if(N().actor()?.id!==a.id)return ui.closeModal();
      if(b.dataset.n2LifeAct==='cancel'){
        const ok=ui.confirmDialog?await ui.confirmDialog({title:'取消活动确认',message:'确认取消这场个人活动？',confirmLabel:'确认取消',cancelLabel:'保留'}):window.confirm('确认取消这场个人活动？');
        if(!ok)return;
      }
      respond(decide(b.dataset.n2LifeId,b.dataset.n2LifeAct));
    });
    el.querySelectorAll('[data-n2-life-community]').forEach(b=>b.onclick=()=>{ui.closeModal();ui.manageSubTab='todo';ui.setTab('manage');});
    const sendBtn=el.querySelector('#n2LifeSend');
    const forceBtn=el.querySelector('#n2LifeForceDate');
    const rushProxy=el.querySelector('#n2LifeRushProxy');
    if(sendBtn){
      const peer=el.querySelector('#n2LifePeer'),place=el.querySelector('#n2LifePlace');
      const draw=()=>{
        preview(ui,el.querySelector('#n2LifePreview'),a,person(peer.value),place.value);
        const quick=mayQuickAccept(a,person(peer.value),place.value);
        const hint=el.querySelector('#n2LifeQuickHint');
        hint.hidden=!quick;
        hint.textContent=quick?'对方允许这类普通邀约即时加入周历；不代表同意任何私密活动。':'';
        sendBtn.textContent=quick?'发送并加入周历':'寄出普通邀约';
        if(forceBtn){
          const fee=(Number(places[place.value]?.price)||0)+forceDateExtraFee;
          const b=person(peer.value),canProxy=N().known(b?.id)&&!rushBlock(a,b,place.value,true);
          rushProxy.disabled=!canProxy;
          if(!canProxy)rushProxy.checked=false;
          const reason=rushBlock(a,b,place.value,rushProxy.checked),hint=el.querySelector('#n2LifeRushHint');
          forceBtn.disabled=Boolean(reason);
          forceBtn.textContent=`加急安排普通活动 · ¥${fee}`;
          hint.hidden=!reason;
          hint.textContent=reason;
        }
      };
      peer.onchange=place.onchange=()=>{rushProxy.checked=false;draw();};
      rushProxy.onchange=draw;draw();
    }
    if(sendBtn)sendBtn.onclick=()=>{
      if(N().actor()?.id!==a.id)return ui.closeModal();
      const kept=currentDraft(),out=send(kept.peer,kept.place,kept.day);
      if(!out.ok){el.querySelector('#n2LifeFeedback').textContent=out.msg;return;}
      ui.renderAll();
      open(ui,'invite',out.msg,kept.peer,{...kept,sentId:out.id});
      if(!out.quick)document.querySelector('#n2Life .n2-life-sent')?.scrollIntoView({block:'nearest'});
    };
    if(forceBtn)forceBtn.onclick=()=>{
      if(N().actor()?.id!==a.id)return ui.closeModal();
      const out=forceDate(el.querySelector('#n2LifePeer').value,el.querySelector('#n2LifePlace').value,{proxy:rushProxy.checked});
      if(!out.ok){el.querySelector('#n2LifeFeedback').textContent=out.msg;return;}
      ui.renderAll();
      ui.toast?.(out.msg,'jade');
      if(out.id&&window.N2Moments?.open)return window.N2Moments.open(ui,out.id,out.msg);
      open(ui,'journal',out.msg);
    };
    el.querySelector('#n2LifeClose').onclick=()=>{ui.closeModal();ui.renderAll();};
  }
  const unread=id=>N().actor()?.id===id?rows().filter(r=>r.to===id&&r.status==='invited'&&active(r)).length+(window.M3PartnerInvites?.unread(id)||0)+(window.M3Experience?.unread(id)||0)+(window.M3TeaEvenings?.unread(id)||0):0;
  window.N2Life={dueToday,mayReceive,receive,letter,open,unread,send,forceDate,decide,decideOnBehalf,attendOnBehalf,places,upcoming,preview};
})();
