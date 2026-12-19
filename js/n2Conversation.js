'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fields={private:'私密互动次数',children:'未公开子女人数'};
  const topics={chat:{label:'聊聊近况',threshold:0},deepen:{label:'深入了解',threshold:20},follow:{label:'继续追问普通资料',threshold:40}};
  const fail=msg=>({ok:false,msg}), ok=msg=>({ok:true,msg});
  const adult=p=>Boolean(p?.id&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&!['archived','dead','deceased','arrested','ordained'].includes(p.status));
  const person=id=>N()?.lookup(id);
  const pair=(a,b)=>JSON.stringify([a,b]);
  const rows=()=>Array.isArray(E().state.n2Conversation?.requests)?E().state.n2Conversation.requests:[];
  const ordered=()=>E().state.n2Conversation?.ordinary||{};
  const mode=()=>window.HouseholdRelations?.adults(E())===true;
  function data(){
    const s=E().state;
    if(!s.n2Conversation||typeof s.n2Conversation!=='object'||Array.isArray(s.n2Conversation))s.n2Conversation={};
    const d=s.n2Conversation;
    if(!Array.isArray(d.requests))d.requests=[];
    if(!d.ordinary||typeof d.ordinary!=='object'||Array.isArray(d.ordinary))d.ordinary={};
    if(!Number.isSafeInteger(d.next)||d.next<1)d.next=1;
    return d;
  }
  function context(id){
    const a=N()?.actor(),b=person(id);
    return adult(a)&&adult(b)&&a.id!==b.id?{a,b}:null;
  }
  function privateReason(a,b,kind){
    if(!Object.hasOwn(fields,kind))return '请选择有效的请求项目。';
    if(!mode())return '需先用红娘身份去「县城来信」开启成人关系与家庭剧情。';
    if(window.FamilyLife?.related(E(),a.id,b.id))return '此请求不适用于这两位人物。';
    if(b.n2DisclosurePreference===false)return '对方不接受此类资料请求。';
    if(kind==='private'&&!window.ProfileActivityStats?.forPerson)return '私密统计暂不可用。';
    if(kind==='children'&&!window.SecretFamily?.forPerson)return '家庭资料暂不可用。';
    return '';
  }
  function view(id){
    const x=context(id);if(!x)return null;
    const {a,b}=x, rapport=Number(N().rapport(id))||0, stage=Number(ordered()[pair(a.id,id)]?.stage)||0;
    const correspondence=rows();
    const found=correspondence.filter(r=>r.senderId===a.id&&r.recipientId===id&&r.direction!=='offer');
    const offered=correspondence.filter(r=>r.senderId===a.id&&r.recipientId===id&&r.direction==='offer');
    const received=correspondence.filter(r=>r.senderId===id&&r.recipientId===a.id&&r.direction==='offer');
    const permitted=mode()&&!window.FamilyLife?.related(E(),a.id,b.id);
    const career=window.CareerDisclosure?.known(E(),b,a);
    return {name:b.name,age:b.age,job:career?.state==='hidden'?'暂未公开':b.job,rapport,stage,education:stage>=1?(b.edu||b.education||'未登记'):null,
      district:stage>=2?(b.district||'未登记'):null,
      topics:Object.entries(topics).map(([kind,topic])=>({kind,...topic,reason:kind==='follow'&&stage<1?'先完成深入了解。':rapport<topic.threshold?`熟悉度需达到 ${topic.threshold}。`:''})),
      offers:Object.entries(fields).map(([kind,label])=>{
        const own=offered.findLast(r=>r.kind===kind), other=received.findLast(r=>r.kind===kind);
        return {kind,label,status:own?.status||'',receivedStatus:other?.status||'',
          reason:privateReason(b,a,kind)||(!N().known(id)?'请先认识对方。':''),
          snapshot:permitted&&other?.status==='accepted'?other.snapshot:null};
      }),
      requests:Object.entries(fields).map(([kind,label])=>{
        const record=found.findLast(r=>r.kind===kind);
        return {kind,label,status:record?.status||'',reason:privateReason(a,b,kind)||(!N().known(id)||rapport<60||stage<2?'需完成普通资料追问，且熟悉度达到 60。':''),
          snapshot:permitted&&record?.status==='accepted'?record.snapshot:null};
      })};
  }
  function interact(id,kind){
    const x=context(id),t=Object.hasOwn(topics,kind)?topics[kind]:null;
    if(!x||!t)return fail('请选择有效的交流。');
    const check=view(id).topics.find(r=>r.kind===kind);
    if(check.reason)return fail(check.reason);
    if([x.a,x.b].some(p=>p.n2TalkPreference===false)||(kind!=='chat'&&x.b.n2FollowupPreference===false))return fail('暂时不方便谈这个话题。');
    if(kind==='chat')return window.N2Talk.begin(id,'daily');
    const d=data(),key=pair(x.a.id,id),stage=d.ordinary[key]?.stage||0,desired=kind==='deepen'?1:2;
    if(stage>=desired)return fail('这个普通话题已聊过，可继续日常交流。');
    d.ordinary[key]={stage:desired};
    const gain=N().gainRapport(id,kind==='deepen'?5:3);
    N().personalProgress('chat');
    window.N2Talk.ordinary(id,kind);
    return ok('已记下'+(kind==='deepen'?'学历':'生活片区')+(gain?' · 熟悉度 +'+gain:''));
  }
  function request(id,kind){
    const x=context(id);if(!x)return fail('请选择有效的成年收件人。');
    const item=view(id).requests.find(r=>r.kind===kind);
    if(!item||item.reason)return fail(item?.reason||'请选择有效的请求。');
    if(item.status)return fail('这项已发送，不能重复请求。');
    return send(x,kind,'request');
  }
  function offer(id,kind,{confirmed=false}={}){
    const x=context(id);if(!x)return fail('请选择可联系的成年收件人。');
    if(confirmed!==true)return fail('请先确认只主动分享本人的统计。');
    const item=view(id).offers.find(r=>r.kind===kind);
    if(!item||item.reason)return fail(item?.reason||'请选择有效的坦白项目。');
    if(item.status)return fail('这项坦白已发送，不会重复打扰对方。');
    if(x.b.n2HearDisclosurePreference===false)return fail('对方不愿接收此类坦白。');
    return send(x,kind,'offer');
  }
  function send(x,kind,direction){
    const d=data();
    if(d.requests.length>=1000)return fail('资料来信已达上限。');
    let rid;
    do{rid='n2_disclosure_'+d.next++;}while(d.requests.some(r=>r.id===rid));
    d.requests.push({id:rid,senderId:x.a.id,recipientId:x.b.id,kind,direction,status:'pending',day:E().state.day});
    N().save();
    return ok(direction==='offer'?'已发出本人的自愿坦白邀请。对方同意听取前，不会看到任何统计。':
      '已发出资料请求；对方自愿授权前不会显示任何相关数据。');
  }
  function capture(kind,p){
    if(kind==='children'){
      const count=new Set(window.SecretFamily.forPerson(E(),p.id).filter(r=>r.status==='born'&&!r.exposed&&r.parentIds?.includes(p.id)).map(r=>r.child?.id||r.childId||r.id).filter(Boolean)).size;
      return [{label:'未公开子女人数',value:count}];
    }
    const groups=window.ProfileActivityStats.forPerson(E(),p.id);
    const items=groups.find(r=>r.id==='private')?.items||[];
    const labels={anonymous:'匿名交流次数','companion-chat':'私密台账聊天次数','companion-gifts':'私密台账礼物次数','companion-intimate':'私密沟通次数'};
    return Object.entries(labels).map(([id,label])=>({label,value:Number(items.find(r=>r.id===id)?.count)||0}));
  }
  function respond(requestId,accept){
    const a=N()?.actor(),r=rows().find(row=>row.id===requestId);
    if(!adult(a)||!r||r.recipientId!==a.id||r.status!=='pending'||typeof accept!=='boolean')return fail('只有当前收件人可答复自己的待处理来信。');
    if(accept){
      const sender=person(r.senderId);
      if(!adult(sender))return fail('原请求人已不可用。');
      const isOffer=r.direction==='offer', reader=isOffer?a:sender, subject=isOffer?sender:a;
      const reason=privateReason(reader,subject,r.kind);
      if(reason)return fail(reason);
      if(isOffer&&a.n2HearDisclosurePreference===false)return fail('当前收件人已表示不愿听取。');
      r.snapshot=capture(r.kind,subject);
    }
    r.status=accept?'accepted':'declined';r.repliedDay=E().state.day;N().save();
    return ok(accept?(r.direction==='offer'?'已同意听取。仅自己会看到对方主动分享的统计快照。':
      '已只向这位请求人公开这一次的统计快照。'):'已拒绝。不会披露任何相关资料。');
  }
  const unread=id=>N()?.actor()?.id===id?rows().filter(r=>r.recipientId===id&&r.status==='pending').length:0;
  const snapshots=rows=>Array.isArray(rows)?`<ul>${rows.map(row=>`<li>${esc(row.label)}：${esc(row.value)}</li>`).join('')}</ul>`:'';
  function open(ui,p,feedback=''){
    const v=view(p?.id),who=N()?.actor()?.id;
    if(!v)return ui.toast?.('请选择另一位当前可联系的成年人物。','warn');
    p=person(p.id);
    const talk=window.N2Talk,turn=talk.last(p.id),ready=[N().actor(),p].every(q=>q.n2TalkPreference!==false);
    ui.openModal(`<section id="n2Conversation">
      ${talk.stage(ui,p,{title:'与 '+v.name+' 聊天',meta:v.age+' 岁 · '+(v.job||'职业未登记'),value:v.rapport,
        ask:ready?turn?.ask:'',line:ready?turn?.say||'可以先从轻松的话题聊起。你想了解什么？':'今天先不聊了，改天见吧。'})}
      <div class="n2-dialogue-controls">
      <p class="n2-feedback" id="n2ConversationFeedback" role="status">${esc(feedback)}</p>
      ${v.stage>=1?`<p>学历 · ${esc(v.education)}${v.stage>=2?'　生活片区 · '+esc(v.district):''}</p>`:''}
      <div class="county-choices">${v.topics.map((t,i)=>`<button class="btn-subtle" type="button" data-n2-topic="${t.kind}" ${!ready||t.reason||(i>0&&v.stage>=i)?'disabled':''}>${t.label}${i>0&&v.stage>=i?' ✓':''}</button>`).join('')}</div>
      <p class="item-desc">熟悉度 20 可深入了解，40 可追问普通资料。熟悉度不会直接公开受保护的资料。</p>
      <button type="button" id="n2ConversationBack" class="btn-jade">回到交谈 · 接着聊</button>
      <details class="n2-words" ${mode()?'open':''}><summary>自愿分享与坦白</summary>
      <h3>向对方询问私密资料</h3>
      ${v.requests.map(item=>`<article class="county-plan"><strong>${item.label}</strong>
       ${item.status==='accepted'?(item.snapshot?`<p>对方此前同意分享：</p>${snapshots(item.snapshot)}`:'<p>目前不显示该快照。</p>'):item.status==='declined'?'<p>对方已拒绝。</p>':
        item.status==='pending'?'<p>等待对方决定。</p>':
        `<button class="btn-subtle" type="button" data-n2-disclosure="${item.kind}" ${item.reason?'disabled':''}>发送自愿披露请求</button>${item.reason?`<p class="item-desc">${esc(item.reason)}</p>`:''}`}</article>`).join('')}
      <h3>主动坦白自己的资料</h3>
      <label><input type="checkbox" id="n2ConfessionConfirm"> 我自愿提出分享本人的统计</label>
      ${v.offers.map(item=>`<article class="county-plan"><strong>${item.label}</strong>
        ${item.status?`<p>${{pending:'已邀请，等待对方决定。',accepted:'对方已同意听取。',declined:'对方不愿听取。'}[item.status]||''}</p>`:
          `<button class="btn-subtle" type="button" data-n2-confess="${item.kind}" ${item.reason?'disabled':''}>提出主动坦白</button>${item.reason?`<p class="item-desc">${esc(item.reason)}</p>`:''}`}
        ${item.snapshot?`<p>对方主动分享给你的资料：</p>${snapshots(item.snapshot)}`:item.receivedStatus==='pending'?'<p>对方提出主动坦白，请到资料来信决定是否听取。</p>':''}</article>`).join('')}
      </details>
      <div class="county-choices"><button class="btn-subtle" type="button" id="n2ConversationMail">我的资料来信</button>
      <button class="btn-primary" type="button" id="n2ConversationClose">关闭</button></div></div></section>`,'n2-dialogue-sheet');
    const pane=document.getElementById('n2Conversation');
    talk.mount(ui,pane);
    const run=fn=>{
      if(N()?.actor()?.id!==who||!pane.isConnected)return;
      const out=fn();
      if(out.ok)ui.renderAll();
      open(ui,p,out.msg);
    };
    pane.querySelector('#n2ConversationBack').onclick=()=>{if(N()?.actor()?.id===who)N().contact(ui,p);};
    pane.querySelectorAll('[data-n2-topic]').forEach(btn=>btn.onclick=()=>run(()=>interact(p.id,btn.dataset.n2Topic)));
    pane.querySelectorAll('[data-n2-disclosure]').forEach(btn=>btn.onclick=()=>run(()=>request(p.id,btn.dataset.n2Disclosure)));
    pane.querySelectorAll('[data-n2-confess]').forEach(btn=>btn.onclick=()=>run(()=>offer(p.id,btn.dataset.n2Confess,{confirmed:pane.querySelector('#n2ConfessionConfirm').checked})));
    pane.querySelector('#n2ConversationMail').onclick=()=>{if(N()?.actor()?.id===who)mail(ui);};
    pane.querySelector('#n2ConversationClose').onclick=()=>ui.closeModal();
  }
  function mail(ui,feedback=''){
    const a=N()?.actor();if(!adult(a))return;
    const incoming=rows().filter(r=>r.recipientId===a.id&&Object.hasOwn(fields,r.kind)).slice().reverse();
    const sent=rows().filter(r=>r.senderId===a.id&&Object.hasOwn(fields,r.kind)).slice().reverse();
    const label={pending:'待答复',accepted:'已同意',declined:'已拒绝'};
    ui.openModal(`<section id="n2DisclosureMail"><h2>${esc(a.name)}的资料来信</h2>
      <p class="item-desc">同意后只向请求人显示当前这次的对应统计。不公开姓名、身份或持续更新。</p>
      <h3>我收到的资料来信</h3>${incoming.map(r=>{
        const isOffer=r.direction==='offer', v=isOffer?view(r.senderId)?.offers.find(item=>item.kind===r.kind):null;
        return `<article class="county-plan"><strong>${esc(person(r.senderId)?.name||'已离开人物')} · ${isOffer?'主动坦白':'询问'} · ${fields[r.kind]}</strong><p>${label[r.status]||''}</p>
        ${r.status==='pending'?`<div class="county-choices"><button type="button" class="btn-subtle" data-n2-reply="${esc(r.id)}" data-n2-answer="yes">${isOffer?'我愿意听取':'我自愿披露'}</button>
        <button type="button" class="btn-subtle" data-n2-reply="${esc(r.id)}" data-n2-answer="no">${isOffer?'不听取':'不披露'}</button></div>`:isOffer&&r.status==='accepted'?snapshots(v?.snapshot):''}</article>`;
      }).join('')||'<p>没有资料来信。</p>'}
      <h3>我发出的资料来信</h3>${sent.map(r=>{
        const isOffer=r.direction==='offer';
        const v=isOffer?null:view(r.recipientId)?.requests.find(item=>item.kind===r.kind);
        return `<article class="county-plan"><strong>${esc(person(r.recipientId)?.name||'已离开人物')} · ${isOffer?'主动坦白':'询问'} · ${fields[r.kind]}</strong><p>${label[r.status]||''}</p>
          ${r.status==='accepted'&&!isOffer?snapshots(v?.snapshot):''}</article>`;
      }).join('')||'<p>还没发送资料来信。</p>'}
      <p id="n2DisclosureFeedback" role="status">${esc(feedback)}</p><button class="btn-primary" type="button" id="n2DisclosureClose">关闭</button></section>`);
    const pane=document.getElementById('n2DisclosureMail');
    pane.querySelectorAll('[data-n2-reply]').forEach(btn=>btn.onclick=()=>{
      if(N()?.actor()?.id===a.id){const result=respond(btn.dataset.n2Reply,btn.dataset.n2Answer==='yes');if(result.ok)ui.renderAll();mail(ui,result.msg);}
    });
    pane.querySelector('#n2DisclosureClose').onclick=()=>ui.closeModal();
  }
  window.N2Conversation={open,mail,unread,view,interact,request,offer,respond};
})();
