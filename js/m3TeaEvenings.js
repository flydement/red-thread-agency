'use strict';
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
 const labels=Object.freeze({
   tonight:'今晚约 · 两人小桌',double:'双伴侣约 · 两对同行',swap:'夫妻交换约 · 交换舞伴'
 });
 const desc=Object.freeze({
   tonight:'留一张小桌，聊聊今天最想说的话。',
   double:'两对现任伴侣一起赴约，先各讲一件这周最有趣的事。',
   swap:'仅交换当晚的聊天或舞伴，不交换婚姻、亲密关系或其他身份。'
 });
 const outcomes={pending:'待本人答复',accepted:'已约定',done:'已完成',refused:'有人谢绝',cancelled:'已撤回',expired:'已过期',changed:'参加条件已变化'};
 const fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 const ready=p=>Boolean(p?.age>=18&&N().playable(p)&&p.n2TalkPreference!==false&&p.n2OutingPreference!==false&&!p.countyHouseholdPressure&&!N().isNearDeath(p.id));
 const venue=()=>S().currentScene==='teahouse';
 const pair=(a,b)=>JSON.stringify([a,b].sort());
 const ids=r=>[r?.male?.id,r?.female?.id];
 const person=id=>N().lookup(id);
 const name=id=>person(id)?.name||'不在册人物';
 const rows=()=>Array.isArray(S().m334TeaEvenings)?S().m334TeaEvenings.filter(r=>r&&typeof r.id==='string'&&
  Object.hasOwn(labels,r.kind)&&Number.isSafeInteger(r.day)&&Array.isArray(r.ids)&&r.ids.every(id=>typeof id==='string')&&
  r.ids.length===(r.kind==='tonight'?2:4)&&new Set(r.ids).size===r.ids.length&&r.ids[0]===r.host&&Object.hasOwn(outcomes,r.status)):[];
 const member=(r,id)=>r.ids.includes(id);
 const acceptedIds=r=>r.ids.filter(id=>Array.isArray(r.accepted)&&r.accepted.includes(id));
 const checkedIds=r=>r.ids.filter(id=>Array.isArray(r.checked)&&r.checked.includes(id));
 function coupleList(kind){
   const e=E();
   const married=(S().marriages||[]).filter(r=>r&&!r.forced&&!e.isMarriageArchived(r)&&ids(r).every(id=>ready(person(id))));
   const dating=kind==='double'?(S().dating||[]).filter(r=>r&&!r.forced&&ids(r).every(id=>ready(person(id)))):[];
   const couples=new Map();
   for(const r of [...married,...dating]){
     const [a,b]=ids(r);
     if(a!==b&&!window.FamilyLife.related(e,a,b)&&!couples.has(pair(a,b)))couples.set(pair(a,b),[a,b]);
   }
   return couples;
 }
 function situation(r){
   const e=E(),[a,b,c,d]=r.ids;
   if(!r.ids.every(id=>ready(person(id))))return '有人已不便参加。';
   if(r.kind==='tonight'){
     if(window.FamilyLife.related(e,a,b))return '当前不能安排这场两人约。';
   }else{
     const couples=coupleList(r.kind);
     if(!couples.has(pair(a,b))||!couples.has(pair(c,d)))return '当前伴侣关系已变化，原预约失效。';
     if(r.kind==='swap'&&[ [a,d],[b,c] ].some(([x,y])=>window.FamilyLife.related(e,x,y)))return '当晚舞伴不能是亲属。';
   }
   return '';
 }
 const status=r=>['pending','accepted'].includes(r.status)?r.day!==S().day?'expired':situation(r)?'changed':r.status:r.status;
 const conflicts=(r,people= r.ids)=>rows().find(x=>x.id!==r.id&&x.day===r.day&&['accepted','done'].includes(status(x))&&people.some(id=>member(x,id)));
 function make(kind,other){const tx=window.M3VenueInvites?.saveAction;return tx?tx(E(),()=>makeDraft(kind,other),'存档未写入，本次茶叙预约未变动。'):fail('存档事务暂不可用。');}
 function makeDraft(kind,other){
   const a=N().actor(),day=S().day;
   if(!venue()||!ready(a))return fail('请用成年人物本人到老街茶馆发起。');
   if(!Object.hasOwn(labels,kind))return fail('请选择预约种类。');
   let idsNext;
   if(kind==='tonight'){
     if(a.id===other||!ready(person(other))||!N().known(other))return fail('请选择一位已认识且愿意往来的成年人。');
     idsNext=[a.id,other];
   }else{
     const cs=coupleList(kind),own=[...cs.values()].find(x=>x.includes(a.id)),target=cs.get(other);
     if(!own||!target||target.some(id=>own.includes(id)))return fail(kind==='swap'?'需从两对现任夫妻预约。':'需从两对现任伴侣预约。');
     idsNext=[a.id,own.find(id=>id!==a.id),...target];
   }
   const r={id:'tea-evening-'+day+'-'+encodeURIComponent(a.id)+'-'+(rows().filter(r=>r.host===a.id&&r.day===day).length+1),
      kind,day,ids:idsNext,host:a.id,status:'pending',accepted:[a.id],checked:[]};
   const blocked=situation(r);
   if(blocked)return fail(blocked);
   if(conflicts(r))return fail('有参加者已经约了今晚的其他茶馆活动。');
   const ownRows=rows().filter(x=>x.day===day&&x.host===a.id);
   if(ownRows.length>=3)return fail('今天最多发出三封预约。');
   if(rows().some(x=>x.day===day&&x.kind===kind&&x.ids.length===r.ids.length&&x.ids.every(id=>r.ids.includes(id))))
     return fail('这组人今天已收到过这类预约，不再重复发送。');
   window.M3StreetPlay?.migrateLegacy();
   S().m334TeaEvenings=[r,...rows().filter(x=>day-x.day<=14&&x.day<=day)].slice(0,180);
   return ok('已发出预约。可以在下方分别代入受邀者答复，也可从本人来信处理。');
 }
 function act(id,action,asId=''){const tx=window.M3VenueInvites?.saveAction;return tx?tx(E(),()=>mutate(id,action,asId),'存档未写入，本次茶叙预约未变动。'):fail('存档事务暂不可用。');}
 function mutate(id,action,asId=''){
   const a=N().actor(),r=rows().find(x=>x.id===id);
   if(!a||!r||!member(r,a.id))return fail('该预约不属于当前本人。');
   if(asId&&(!venue()||!ready(a)||a.id!==r.host||asId===a.id||!member(r,asId)||!['confirm','refuse','check'].includes(action)))
     return fail('只有在茶馆的预约发起人可代入受邀者答复或签到。');
   const answering=asId||a.id;
   const phase=status(r),confirmed=acceptedIds(r),here=checkedIds(r);
   if(!['pending','accepted'].includes(phase))return fail('这封预约已结束或已经过期。');
   if(action==='revoke'||action==='refuse'){
     if((action==='revoke')!==(answering===r.host))return fail('请使用有权作此操作的本人身份。');
     r.status=action==='revoke'?'cancelled':'refused';
     return ok(action==='revoke'?'发起人撤回了预约。':'已谢绝，整桌取消。不扣数值。');
   }
   if(action==='confirm'){
     if(phase!=='pending'||confirmed.includes(answering))return fail('本人已答复或预约已确认。');
     if(conflicts(r))return fail('参加者与今晚另一场预约冲突，未确认。');
     r.accepted=[...confirmed,answering];
     if(r.accepted.length===r.ids.length)r.status='accepted';
     return ok(r.status==='accepted'?'所有人已各自同意。今晚到老街茶馆签到，发起人也可逐位勾选。':'已记录本人同意，仍须等待其他人。');
   }
   if(action==='check'){
     if(phase!=='accepted'||confirmed.length!==r.ids.length||!venue()||S().period!==2)
       return fail('须全员确认，且当晚在茶馆才能签到。');
     if(here.includes(answering))return fail(asId?'这位受邀者已经签到。':'本人已经签到。');
     r.checked=[...here,answering];
     if(r.checked.length===r.ids.length){r.status='done';window.M3StreetPlay?.recordLegacy('teaEvening',r,r.ids);}
     return ok(r.status==='done'?'全员已签到，今晚的茶馆小聚已完成。':asId?name(asId)+' 已签到，等其他人到场。':'本人已签到，等其他人到场。');
   }
   return fail('无法识别此操作。');
 }
 const unread=id=>N().actor()?.id===id?rows().filter(r=>member(r,id)&&status(r)==='pending'&&!acceptedIds(r).includes(id)).length:0;
 // 今晚已全员同意、本人还没签到的预约。
 const waiting=id=>N().actor()?.id===id?rows().filter(r=>member(r,id)&&status(r)==='accepted'&&!checkedIds(r).includes(id))
   .map(r=>({title:labels[r.kind],names:r.ids.filter(x=>x!==id).map(name).join('、')})):[];
 const visible=id=>N().actor()?.id===id&&rows().some(r=>member(r,id)&&S().day-r.day<=2);
 function open(ui,feedback='',onBack,kind='tonight',selected=''){
   const a=N().actor();if(!a)return;
   const esc=ui.escapeAttr,hasVenue=venue();
   if(!Object.hasOwn(labels,kind))kind='tonight';
   const people=N().people().filter(p=>p.id!==a.id&&ready(p)&&N().known(p.id));
   const cs=coupleList(kind),own=[...cs.values()].find(x=>x.includes(a.id));
   const couples=own?[...cs].filter(([,x])=>x.every(id=>!own.includes(id))):[];
   const button=(action,label,id='',who='')=>`<button type="button" class="btn-subtle" data-m334-tea="${action}" data-m334-id="${esc(id)}"${who?` data-m339-tea-person="${esc(who)}"`: ''}>${label}</button>`;
   const cards=rows().filter(r=>member(r,a.id)).slice(0,5).map(r=>{
      const phase=status(r),yes=acceptedIds(r),checked=checkedIds(r),host=a.id===r.host;
      const canCheck=phase==='accepted'&&yes.length===r.ids.length&&hasVenue&&S().period===2;
      return `<article class="county-plan"><h3>${labels[r.kind]} · ${outcomes[phase]}</h3>
        <p>第 ${r.day} 天夜晚 · ${r.ids.map(id=>esc(name(id))).join('、')}</p>
        ${r.kind==='swap'?`<p>舞伴安排：${esc(name(r.ids[0]))} ↔ ${esc(name(r.ids[3]))}；${esc(name(r.ids[1]))} ↔ ${esc(name(r.ids[2]))}。仅当晚聊天和跳舞。</p>`:''}
        ${['pending','accepted'].includes(phase)?`<p>本人确认 ${yes.length}/${r.ids.length}${phase==='accepted'?' · 签到 '+checked.length+'/'+r.ids.length:''}</p>`:''}
        <div class="county-choices">${phase==='pending'&&!yes.includes(a.id)?button('confirm','本人同意',r.id):''}
        ${['pending','accepted'].includes(phase)?(host?button('revoke','撤回预约',r.id):button('refuse','谢绝整桌',r.id)):''}
        ${canCheck&&!checked.includes(a.id)?button('check','本人到场',r.id):''}</div>
        ${host&&hasVenue&&['pending','accepted'].includes(phase)?`<details class="m339-tea-answers" data-m339-tea-row="${esc(r.id)}">
          <summary>在这页分别答复</summary>
          <p class="item-desc">下列选择分别代表每位受邀者；同意不等于签到。任何人谢绝，整桌取消。</p>
          ${r.ids.filter(id=>id!==a.id).map(id=>`<div class="county-plan">
            <strong>${esc(name(id))} · ${yes.includes(id)?'已同意':'未答复'}</strong>
            <div class="county-choices">${!yes.includes(id)?button('confirmAs','同意预约',r.id,id):''}${button('refuseAs','谢绝预约',r.id,id)}</div>
          </div>`).join('')}
        </details>`:''}
        ${host&&hasVenue&&(phase==='accepted'||phase==='done'&&r.day===S().day)?`<section class="m345-tea-checklist county-plan" data-m345-tea-list="${esc(r.id)}" aria-label="受邀者签到名单">
          <h4>受邀者签到 · ${checked.filter(id=>id!==a.id).length}/${r.ids.length-1}</h4>
          <p class="item-desc">${phase==='done'?'已全部签到。':canCheck?'逐位勾选，立即记录；不需要切换人物。':'当晚在茶馆才可勾选。'}</p>
          ${r.ids.filter(id=>id!==a.id).map(id=>{
            const signed=checked.includes(id);
            return `<label class="m345-tea-check"><input type="checkbox" data-m345-tea-check="${esc(id)}" data-m334-id="${esc(r.id)}"
              ${signed?'checked':''} ${signed||!canCheck?'disabled':''}><span>${esc(name(id))} · ${signed?'已签到':'签到'}</span></label>`;
          }).join('')}
        </section>`:''}
        ${phase==='done'?'<p>'+desc[r.kind]+' 本次没有扣费，不改关系或数值。</p>':''}</article>`;
   }).join('');
   ui.openModal(`<section id="m334TeaEvenings" class="n2-street-panel"><header class="n2-street-top">
      <h2 class="section-heading">晚间预约</h2>${button('back',onBack?'返回':'关闭')}</header>
      <p class="item-desc">仅当日夜晚有效。所有参加者分别答复，任何人谢绝即取消。预约发出后可同页答复；全员同意后，发起人可在当晚的茶馆逐位勾选签到。</p>
      <p role="status">${esc(feedback)}</p>
      ${hasVenue?`<label class="n2-label" for="m334TeaKind">预约种类<select id="m334TeaKind">${Object.entries(labels).map(([key,label])=>`<option value="${key}" ${key===kind?'selected':''}>${label}</option>`).join('')}</select></label>
      <p class="item-desc">${desc[kind]}</p>
      ${kind==='tonight'&&people.length||kind!=='tonight'&&couples.length?`<label class="n2-label" for="m334TeaOther">${kind==='tonight'?'邀请对象':'邀请另一对'}<select id="m334TeaOther"><option value="">请选择</option>
        ${kind==='tonight'?people.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join(''):
          couples.map(([key,x])=>`<option value="${esc(key)}">${x.map(id=>esc(name(id))).join(' ＋ ')}</option>`).join('')}</select></label>
        <div id="m338TeaEveningPortraits" class="m338-venue-portraits"></div>
        ${kind==='swap'?'<p id="m334TeaPreview" class="item-desc" aria-live="polite">先选择另一对，核对舞伴安排。</p>':''}
        ${button('send','以本人身份发出预约')}`:'<p>目前没有符合这类预约的人选。</p>'}`:'<p class="item-desc">发起或签到请前往老街茶馆；本人可从这里答复。</p>'}
      <h3>我的预约</h3>${cards||'<p>暂时没有预约。</p>'}</section>`,'n2-street-modal');
   const pane=document.getElementById('m334TeaEvenings'),state=S();
   const active=()=>pane.isConnected&&S()===state&&N().actor()?.id===a.id;
   pane.querySelector('#m334TeaKind')?.addEventListener('change',ev=>{if(active())open(ui,'',onBack,ev.target.value);});
   const sel=pane.querySelector('#m334TeaOther'),preview=pane.querySelector('#m334TeaPreview');
   const portraits=pane.querySelector('#m338TeaEveningPortraits');
   const selection=()=>kind==='tonight'?people.filter(p=>p.id===sel?.value):
     (couples.find(([key])=>key===sel?.value)?.[1]||[]).map(person).filter(Boolean);
   const refresh=()=>{
      if(!active())return;
      if(portraits)portraits.innerHTML=selection().map(p=>window.M3VenuePortrait.card(ui,p)).join('');
      if(!preview)return;
      const target=cs.get(sel.value);
      preview.textContent=target?'舞伴安排：'+a.name+' ↔ '+name(target[1])+'；'+name(own.find(id=>id!==a.id))+' ↔ '+name(target[0])+'。':
        '先选择另一对，核对舞伴安排。';
   };
   if(sel){
      if([...sel.options].some(o=>o.value===selected))sel.value=selected;
      sel.addEventListener('change',refresh);refresh();
   }
   pane.addEventListener('click',ev=>{
      const button=ev.target.closest('[data-m338-venue-profile]');
      if(!button||!active()||!venue())return;
      const p=selection().find(p=>p.id===button.dataset.m338VenueProfile);
      const before=sel?.value||'';
      window.M3VenuePortrait.open(ui,p,'返回晚间预约',()=>{
        open(ui,feedback,onBack,kind,before);return document.getElementById('m334TeaEvenings');
      });
   });
   pane.querySelectorAll('[data-m345-tea-check]').forEach(input=>input.onchange=()=>{
      if(!active()||!input.checked||input.disabled)return;
      const out=act(input.dataset.m334Id,'check',input.dataset.m345TeaCheck);
      if(out.ok)ui.renderAll?.();
      open(ui,out.msg,onBack,kind,sel?.value);
      const updated=document.getElementById('m334TeaEvenings');
      const list=[...(updated?.querySelectorAll('[data-m345-tea-list]')||[])].find(el=>el.dataset.m345TeaList===input.dataset.m334Id);
      if(list)list.querySelector('input:not(:disabled)')?.focus({preventScroll:true});
      else updated?.querySelector('[role=status]')?.scrollIntoView({block:'nearest'});
   });
   pane.querySelectorAll('[data-m334-tea]').forEach(el=>el.onclick=()=>{
      if(!active())return;
      const action=el.dataset.m334Tea;
      if(action==='back')return onBack?onBack():ui.closeModal();
      const who=el.dataset.m339TeaPerson||'';
      const result=action==='send'?make(kind,sel?.value||''):
        act(el.dataset.m334Id,who?action==='confirmAs'?'confirm':'refuse':action,who);
      if(result.ok)ui.renderAll?.();
      open(ui,result.msg,onBack,kind,action==='send'&&result.ok?'':sel?.value);
      const updated=document.getElementById('m334TeaEvenings');
      const replies=who&&[...(updated?.querySelectorAll('[data-m339-tea-row]')||[])]
        .find(node=>node.dataset.m339TeaRow===el.dataset.m334Id);
      if(replies){replies.open=true;replies.querySelector('summary')?.focus();}
      else updated?.querySelector('[role=status]')?.scrollIntoView({block:'nearest'});
   });
 }
 window.M3TeaEvenings={waiting,open,unread,visible,make,act};
})();
