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
  const today=()=>E().state.day;
  const person=id=>N().lookup(id);
  const rows=()=>Array.isArray(E().state.n2Outings)?E().state.n2Outings.filter(r=>r?.id&&r.from!==r.to&&Object.hasOwn(places,r.place)):[];
  const involves=(row,id)=>row?.from===id||row?.to===id;
  const active=row=>['invited','accepted'].includes(row?.status)&&row.day>=today();
  const other=(row,id)=>row.from===id?row.to:row.from;
  const assigned=(day,id,except='')=>rows().some(r=>r.id!==except&&r.day===day&&r.status==='accepted'&&involves(r,id));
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
  function send(targetId,place,day){
    const a=N().actor(),b=person(targetId),offer=Object.hasOwn(places,place)?places[place]:null;
    if(!a||!availability(a,b)||!N().known(b.id))return fail('只能邀请已认识、愿意往来的成年人物。');
    if(!offer||!Number.isSafeInteger(day)||day<today()||day>today()+6)return fail('请从未来七天中选一天。');
    if(assigned(day,a.id)||assigned(day,b.id))return fail('所选日期已有一场确认的个人活动。');
    if(rows().some(r=>active(r)&&involves(r,a.id)&&involves(r,b.id)))return fail('双方已有未完成的邀约，请先处理旧邀约。');
    if(rows().filter(r=>r.kind!=='date'&&r.created===today()&&r.from===a.id).length>=5)return fail('今日最多发送 5 封邀约。');
    const state=E().state;
    const quick=mayQuickAccept(a,b,place),source=N().walletMode(a.id);
    const discount=thrifty(a.id,place,source);
    state.n2Outings=[...rows().filter(r=>r.day>=today()-30),{
      id:'n2out_'+(E().uid++),from:a.id,to:b.id,place,day,status:quick?'accepted':'invited',created:today(),source,attendance:[],...(discount?{thriftyFare:true}:{})
    }];
    N().save();return quick?{ok:true,quick,msg:'对方已开启快捷接约。行程已加入双方周历，仍需当天签到；现在不扣费。'}:success('邀约已寄出。对方须以本人身份回信，本次不扣费。');
  }
  const forceDateExtraFee=300;
  const rushBlock=(a,b)=>{
    if(!N().playable(a)||!N().playable(b)||a.id===b.id)return '请选择有效的成年对象。';
    if(!availability(a,b)||[a,b].some(p=>p.needsParentConfirm||p.willingness===0||
      p.countyHouseholdPressure||N().isNearDeath(p.id)))return '有一方不愿或暂时不能参加，未扣费。';
    if(b.n2OutingPreference!==true)return '对方尚未明确愿意出行，可先发送普通邀约。';
    if([a.id,b.id].some(id=>assigned(today(),id)))return '今天已有确认的个人活动，未扣费。';
    return '';
  };
  function forceDate(targetId,place){
    const a=N().actor(),b=person(targetId),offer=Object.hasOwn(places,place)?places[place]:null;
    if(!offer)return fail('请选择有效的普通活动场地。');
    const blocked=rushBlock(a,b);
    if(blocked)return fail(blocked);
    const totalCost=(Number(offer.price)||0)+forceDateExtraFee;
    const source=N().walletMode(a.id)==='shared'?'shared':'personal';
    if(!N().pay(totalCost,a.id,{source}))return fail(`当前钱包余额不足 ¥${totalCost.toLocaleString()}，未扣款。`);
    if(!N().known(b.id))N().recognize(b);
    const id='n2out_'+(E().uid++);
    const boost=window.RelationshipBackground?.pair(a,b)||0;
    const gain=N().gainRapport(b.id,offer.gain+boost);
    const state=E().state;
    const entry={id,from:a.id,to:b.id,place,day:today(),status:'done',created:today(),completed:today(),source,attendance:[a.id,b.id],gain,forcedImmediate:true};
    state.n2Outings=[...rows().filter(r=>r.day>=today()-30),entry];
    N().personalProgress?.('outing');
    N().save();
    return {ok:true,id,gain,msg:`已支付 ¥${totalCost.toLocaleString()}（场地费 + ¥${forceDateExtraFee} 加急费），立刻与 ${b.name} 完成「${offer.label}」！熟悉度 +${gain}。`};
  }
  function decide(id,kind){
    const a=N().actor(),r=rows().find(r=>r.id===id);
    if(!a||!r||!involves(r,a.id)||!active(r))return fail('这封邀约不属于当前人物，或已过期。');
    const initiator=person(r.from),guest=person(r.to),offer=places[r.place];
    if(!offer)return fail('活动场地已失效。');
    if(kind==='accept'){
      if(r.to!==a.id||r.status!=='invited')return fail('只有收件人可以接受待处理的邀约。');
      if(!availability(initiator,guest))return fail('有一方现在不愿往来。');
      if([r.from,r.to].some(id=>assigned(r.day,id,r.id)))return fail('所选日期已有确认活动。');
      r.status='accepted';N().save();return success('邀约已接受，记入双方个人周历。');
    }
    if(kind==='decline'||kind==='cancel'){
      if(kind==='decline'&&(r.to!==a.id||r.status!=='invited')||kind==='cancel'&&r.status==='invited'&&r.from!==a.id)
        return fail('当前身份不能处理这一状态。');
      r.status=kind==='decline'?'declined':'canceled';N().save();
      return success(kind==='decline'?'已谢绝邀约，没有扣费。':'已取消活动，没有扣费。');
    }
    if(kind!=='attend'||r.status!=='accepted'||r.day!==today())return fail('必须在约定当天签到。');
    if(!availability(initiator,guest))return fail('有一方目前不愿参加。');
    const sign=new Set(Array.isArray(r.attendance)?r.attendance.filter(id=>involves(r,id)):[]);
    if(sign.has(a.id))return fail('本人已签到。');
    sign.add(a.id);
    if(sign.size<2){
      r.attendance=[...sign];N().save();return success('已签到，等待另一位本人确认到场。');
    }
    const source=r.source==='shared'?'shared':'personal';
    const cost=rowFare(r);
    if(!N().pay(cost,r.from,{source}))return fail((source==='shared'?'共用':'发起人个人')+'钱包余额不足，未结算。');
    r.attendance=[...sign];r.status='done';r.completed=today();
    const boost=window.RelationshipBackground?.pair(initiator,guest)||0;
    r.gain=N().gainRapport(other(r,a.id),offer.gain+boost);
    N().save();return success(`活动完成，熟悉度 +${r.gain}。 ${cost?`${source==='shared'?'共用钱包':'发起人的个人钱包'}支出 ¥${cost}。`:'没有扣费。'}`);
  }
  const status={invited:'待回信',accepted:'已约定',done:'已完成',declined:'已谢绝',canceled:'已取消',expired:'已过期'};
  function upcoming(id){
    if(N().actor()?.id!==id)return null;
    const plan=rows().filter(r=>involves(r,id)&&active(r)&&r.status==='accepted').sort((a,b)=>a.day-b.day)[0];
    if(!plan)return null;
    const when=plan.day===today()?(plan.attendance?.includes(id)?'今天 · 已签到':'今天 · 去签到'):'第 '+plan.day+' 天';
    return {title:when+' · '+places[plan.place].label,note:'和'+(person(other(plan,id))?.name||'街坊')+'的约定'};
  }
  function preview(ui,el,a,b,place){
    const spot=window.N2Moments.scripts[place],offer=places[place];
    if(!a||!b||!spot||!offer){el.replaceChildren();return;}
    const discount=thrifty(a.id,place,N().walletMode(a.id)),cost=fare(place,discount);
    window.N2Talk.postcard(ui,el,{scene:spot.scene,people:[a,b],title:spot.title,
      note:offer.label+' · '+(cost?N().walletLabel(a.id)+' ¥'+cost+(discount?' · 精打细算八折':''):'免费')});
  }
  function open(ui,section='calendar',feedback='',peerId=''){
    const a=N().actor();
    if(!a)return;
    const esc=ui.escapeAttr,day=today(),own=rows().filter(r=>involves(r,a.id));
    const name=id=>person(id)?.name||'不在册人物';
    const action=(id,key,label)=>`<button type="button" class="btn-subtle" data-n2-life-id="${esc(id)}" data-n2-life-act="${key}">${label}</button>`;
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
      view=known.length?`<div id="n2LifePreview" aria-live="polite"></div>
        <p class="item-desc">普通邀约需对方同意并按期签到。双方都愿意且可参加时，可付 ¥${forceDateExtraFee} 加急费另加场地费，当天完成普通活动。</p>
        <label class="n2-label">邀请对象<select id="n2LifePeer">${known.map(b=>`<option value="${esc(b.id)}" ${peerId===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label>
        <label class="n2-label">场地<select id="n2LifePlace">${Object.entries(places).map(([id,p])=>`<option value="${id}">${p.label} · ${p.price?'¥'+fare(id,thrifty(a.id,id,N().walletMode(a.id))):'免费'}</option>`).join('')}</select></label>
        <label class="n2-label">安排日期（普通邀约）<select id="n2LifeDay">${Array.from({length:7},(_,i)=>`<option value="${day+i}">第 ${day+i} 天${i===0?'（今天）':''}</option>`).join('')}</select></label>
        <p class="item-desc" id="n2LifeQuickHint" role="status" hidden></p>
        <p class="item-desc" id="n2LifeRushHint" role="status" hidden></p>
        <div class="county-choices"><button type="button" class="btn-subtle" id="n2LifeSend">寄出普通邀约</button>
        <button type="button" class="btn-primary" id="n2LifeForceDate">加急安排普通活动</button></div>`:
        '<p class="county-plan">还没有可约的熟人。<button type="button" class="btn-jade" id="n2LifeMeet">去现场认识街坊</button></p>';
    }else if(section==='inbox'){
      const incoming=own.filter(r=>active(r)&&r.status==='invited'&&r.to===a.id);
      const outgoing=own.filter(r=>active(r)&&r.status==='invited'&&r.from===a.id);
      const pending=window.N2Conversation?.unread(a.id)||0;
      const partner=window.M3PartnerInvites?.view();
      const teaUnread=window.M3TeaEvenings?.unread(a.id)||0;
      const partnerUnread=window.M3PartnerInvites?.unread(a.id)||0;
      hotelLetters=window.M3Experience?.offers(a,{deliver:true})||[];
      const hotelCard=hotelLetters.length?`<section id="m36HotelInbox"><h3>宜家酒店来信 · ${hotelLetters.length} 封待答复</h3>
        <p class="item-desc">每个时段最多 2 封，当天有效。不会自动入住或扣款。</p>
        ${hotelLetters.map((hotel,i)=>`<article class="county-plan m36HotelMail">
          <p><strong>${esc(hotel.name)}</strong>（${hotel.known?'熟人':'陌生人'}）邀请你到宜家酒店见面。<small> · ${esc(window.GAME_CONFIG.PERIODS[hotel.period]?.name)}</small></p>
          <div class="county-choices"><button type="button" class="btn-primary" data-m36-hotel-go="${i}">确认 · 前往宜家酒店</button>
          <button type="button" class="btn-subtle" data-m36-hotel-decline="${i}">谢绝</button></div></article>`).join('')}</section>`:'';
      view=`${hotelCard}${window.N2Conversation?`<button type="button" id="n2LifeDisclosures" class="btn-subtle">坦白请求${pending?' · '+pending:''}</button>`:''}
        ${partner?`<button type="button" id="m34LifeInvites" class="btn-subtle">伴侣私密邀约${partnerUnread?' · '+partnerUnread+' 封待答复':partner.followupWindow&&!partner.waiting?' · 可回访':''}</button>`:''}
        ${window.M3TeaEvenings?.visible(a.id)?`<button type="button" id="m334TeaEveningsMail" class="btn-subtle">茶馆晚间预约${teaUnread?' · '+teaUnread+' 封待答复':''}</button>`:''}
        <h3>收到的邀约</h3>${incoming.map(r=>card(r,action(r.id,'accept','接受')+action(r.id,'decline','谢绝'))).join('')||'<p>没有待回信的邀约。</p>'}
        <h3>已寄出</h3>${outgoing.map(r=>card(r,action(r.id,'cancel','撤回'))).join('')||'<p>没有等待回复的邀约。</p>'}`;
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
            ${plans.map(r=>card(r,(i===0&&!r.attendance?.includes(a.id)?action(r.id,'attend','本人签到'):'')+action(r.id,'cancel','取消行程'))).join('')}
            ${community.map(r=>`<button type="button" class="btn-subtle" data-n2-life-community>社区 · ${esc(r.name)} · 去待办</button>`).join('')}
            ${plans.length||community.length?'':'<span class="item-desc">暂无安排</span>'}</li>`;
        }).join('')}</ol>`;
    }
    const headings={calendar:'个人周历',inbox:'个人来信',invite:'安排邀约',journal:'出行手账'};
    ui.openModal(`<section class="n2-life" id="n2Life"><h2 class="section-heading">${headings[section]||headings.calendar}</h2>
      <p class="item-desc">当前身份：${esc(a.name)} · ${N().walletLabel(a.id)} ¥${N().profile(a.id).balance.toLocaleString()}</p>
      ${nav}<p class="item-desc" id="n2LifeFeedback" role="status">${esc(feedback)}</p>${view}
      <button type="button" class="btn-subtle" id="n2LifeClose">关闭</button></section>`);
    const el=document.getElementById('n2Life');
    const respond=(r,next=section)=>{
      if(r.ok)ui.renderAll();
      if(!r.ok&&section==='invite'){el.querySelector('#n2LifeFeedback').textContent=r.msg;return;}
      open(ui,r.ok?next:section,r.msg);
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
    el.querySelector('#n2LifeDisclosures')?.addEventListener('click',()=>window.N2Conversation.mail(ui));
    el.querySelectorAll('[data-n2-life-tab]').forEach(b=>b.onclick=()=>open(ui,b.dataset.n2LifeTab));
    el.querySelectorAll('[data-n2-life-act]').forEach(b=>b.onclick=()=>{
      if(N().actor()?.id!==a.id)return ui.closeModal();
      if(b.dataset.n2LifeAct==='cancel'&&!window.confirm('确认取消这场个人活动？'))return;
      respond(decide(b.dataset.n2LifeId,b.dataset.n2LifeAct));
    });
    el.querySelectorAll('[data-n2-life-community]').forEach(b=>b.onclick=()=>{ui.closeModal();ui.manageSubTab='todo';ui.setTab('manage');});
    const sendBtn=el.querySelector('#n2LifeSend');
    const forceBtn=el.querySelector('#n2LifeForceDate');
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
          const reason=rushBlock(a,person(peer.value)),hint=el.querySelector('#n2LifeRushHint');
          forceBtn.disabled=Boolean(reason);
          forceBtn.textContent=`加急安排普通活动 · ¥${fee}`;
          hint.hidden=!reason;
          hint.textContent=reason;
        }
      };
      peer.onchange=place.onchange=draw;draw();
    }
    if(sendBtn)sendBtn.onclick=()=>{
      if(N().actor()?.id!==a.id)return ui.closeModal();
      const out=send(el.querySelector('#n2LifePeer').value,el.querySelector('#n2LifePlace').value,Number(el.querySelector('#n2LifeDay').value));
      respond(out,out.quick?'calendar':'inbox');
    };
    if(forceBtn)forceBtn.onclick=()=>{
      if(N().actor()?.id!==a.id)return ui.closeModal();
      const out=forceDate(el.querySelector('#n2LifePeer').value,el.querySelector('#n2LifePlace').value);
      if(!out.ok){el.querySelector('#n2LifeFeedback').textContent=out.msg;return;}
      ui.renderAll();
      ui.toast?.(out.msg,'jade');
      if(out.id&&window.N2Moments?.open)return window.N2Moments.open(ui,out.id,out.msg);
      open(ui,'journal',out.msg);
    };
    el.querySelector('#n2LifeClose').onclick=()=>{ui.closeModal();ui.renderAll();};
  }
  const unread=id=>N().actor()?.id===id?rows().filter(r=>r.to===id&&r.status==='invited'&&active(r)).length+(window.M3PartnerInvites?.unread(id)||0)+(window.M3Experience?.unread(id)||0)+(window.M3TeaEvenings?.unread(id)||0):0;
  window.N2Life={open,unread,send,forceDate,decide,places,upcoming,preview};
})();
