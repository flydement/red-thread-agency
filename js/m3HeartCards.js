'use strict';
(()=>{
  const N=()=>window.N2, invites=()=>window.M3PartnerInvites;
  const cards=Object.freeze({
    wink:{label:'一句俏皮话',note:'先聊喜欢怎样被逗笑，像一句只说给对方听的玩笑。',kind:'boundaries',option:''},
    outfit:{label:'换装惊喜',note:'各挑一件和平时不一样的衣服，约会后一起放松。',kind:'body',option:'unwind'},
    pace:{label:'聊聊亲密偏好',note:'聊聊两人都喜欢的相处节奏，想停时可以直说。',kind:'body',option:'pace'},
    tonight:{label:'把夜晚留给彼此',note:'自愿亲密邀约，另行确认后才记录。',kind:'closeness',option:'date'}
  });
  const words=Object.freeze({light:'窗边灯还亮着',song:'留一首歌给我',tea:'茶还温着'});
  const own=(object,key)=>Object.hasOwn(object||{},key);
  const safeKeys=x=>Array.isArray(x)?[...new Set(x.filter(k=>own(cards,k)))].slice(0,3):[];
  const fail=msg=>({ok:false,msg}), good=msg=>({ok:true,msg});
  function round(c){
    const r=c.pair.m332Cards;
    return r?.day===c.day&&r?.key===c.pairKey?r:null;
  }
  function signal(c){
    const r=c?.pair?.m332Signal;
    return r?.key===c?.pairKey&&own(words,r.code)&&[c.own.id,c.other.id].includes(r.by)&&
      ['pending','active'].includes(r.status)?r:null;
  }
  const activeSignal=c=>{const r=signal(c);return r?.status==='active'?r.code:'';};
  const signalText=k=>own(words,k)?words[k]:'';
  function view(c=invites().view()){
    if(!c)return null;
    const r=round(c),drafts=r?.sealed,me=c.own.id,them=c.other.id,code=signal(c);
    return {day:c.day,me:c.own.name,them:c.other.name,blocked:c.reasons.body,current:r?.state||'open',
      submitted:own(drafts,me),myCards:safeKeys(drafts?.[me]),otherSubmitted:own(drafts,them),
      matches:r?.state==='revealed'?safeKeys(r.matches):[],proposed:Boolean(r?.proposed),
      code:code?{label:words[code.code],key:code.code,status:code.status,mine:code.by===me}:null};
  }
  function act(action,value){
    const c=invites().view();
    if(!c)return fail('请使用现任成年伴侣的本人身份，并开启成人剧情。');
    const me=c.own.id,them=c.other.id,r=round(c),code=signal(c);
    const save=(msg)=>{N().save();return good(msg);};
    if(action==='unseal'){
      if(!r||r.state!=='open'||!own(r.sealed,me))return fail('现在没有可撤回的本人卡片。');
      delete r.sealed[me];return save('已撤回本人的卡片。');
    }
    if(action==='signalRemove'){
      if(code?.status!=='active')return fail('没有已约定的暗号。');
      delete c.pair.m332Signal;return save('已停用暗号。已发的来信仍可单独拒绝。');
    }
    if(action==='signalPass'){
      if(code?.status!=='pending')return fail('没有待答复的暗号。');
      delete c.pair.m332Signal;return save(code.by===me?'暗号提议已撤回。':'已谢绝暗号提议。');
    }
    if(action==='signalSend'){
      if(code?.status!=='active')return fail('先由双方共同约定暗号。');
      const choice=invites().signalChoices(c).find(item=>item.key===value);
      if(!choice)return fail('请先选择邀约方式。');
      return invites().act('send',choice.kind,choice.option,code.code);
    }
    if(c.reasons.body)return fail(c.reasons.body);
    if(action==='seal'){
      if(r&&(r.state!=='open'||own(r.sealed,me)))return fail('今天已提交，或已揭晓。');
      const keys=safeKeys(value);
      if(!Array.isArray(value)||keys.length!==value.length)return fail('最多选择三张不同的卡。');
      const sealed={...r?.sealed,[me]:keys};
      c.pair.m332Cards=own(sealed,them)?
        {day:c.day,key:c.pairKey,state:'revealed',matches:safeKeys(sealed[them]).filter(k=>keys.includes(k))}:
        {day:c.day,key:c.pairKey,state:'open',sealed};
      return save(own(sealed,them)?'只揭晓共同选中的卡。未自动寄出邀约。':'已封存本人的卡片，等对方提交。');
    }
    if(action==='propose'){
      if(!r||r.state!=='revealed'||!r.matches?.includes(value)||!own(cards,value)||r.proposed)return fail('没有可以寄出的共同卡片。');
      const card=cards[value],out=invites().act('send',card.kind,card.option);
      if(!out.ok)return out;
      r.proposed=true;
      return save('已按「'+card.label+'」寄出普通邀约。对方仍须本人答复。');
    }
    if(action==='signalOffer'){
      if(code)return fail('已有暗号或待答复的提议。');
      if(!own(words,value))return fail('请选择一个暗号。');
      c.pair.m332Signal={key:c.pairKey,code:value,by:me,status:'pending'};
      return save('已提出暗号，由对方以本人身份确认。');
    }
    if(action==='signalAccept'){
      if(code?.status!=='pending'||code.by===me)return fail('只有收到提议的一方能确认。');
      code.status='active';return save('暗号已约定。它只代表想发一封邀请。');
    }
    return fail('没有这项操作。');
  }
  function open(ui,feedback='',onBack,returnDraft){
    const c=invites().view(),v=view(c),a=N().actor();
    if(!v||!a)return ui.toast?.('双方均为成年现任伴侣、开启成人剧情后可使用。','warn');
    const esc=ui.escapeAttr;
    const button=(key,label,disabled=false)=>`<button type="button" class="btn-subtle" data-m332-action="${key}" ${disabled?'disabled':''}>${label}</button>`;
    const signalMethods=v.code?.status==='active'?invites().signalChoices(c):[];
    const signalMarkup=`<section class="county-plan m3142-heart-section" id="m3142SignalSection" aria-labelledby="m3142SignalTitle">
      <div class="m3142-heart-heading"><h3 id="m3142SignalTitle">只有我们懂的暗号</h3>
        <span>${v.code?.status==='active'?'已约定':v.code?.status==='pending'?(v.code.mine?'等待对方':'待本人回复'):'未约定'}</span></div>
      ${v.code?.status==='active'?`<p class="m3142-heart-callout">「${v.code.label}」</p>
        ${c.waiting?'<p>已有一封邀约待答复，处理后才能再寄出。</p>':
        `<fieldset class="m3142-heart-field"><legend>选择邀约方式</legend>
          <div class="m3142-signal-choices">${signalMethods.map(item=>`<label><input type="radio" name="m3142SignalMethod" value="${item.key}" ${item.block?'disabled':''}><span><strong>${item.label}</strong>${item.block?`<small>${esc(item.block)}</small>`:''}</span></label>`).join('')}</div>
        </fieldset>`}
        <div class="m3142-heart-actions">${button('signalSend','用暗号发来信',true)}${button('signalRemove','停用暗号')}</div>`:
        v.code?.status==='pending'?`<p class="m3142-heart-callout">${v.code.mine?'你提议':'对方提议'}用「${v.code.label}」做暗号。</p>
          <div class="m3142-heart-actions">${v.code.mine?'':button('signalAccept','本人同意约定',Boolean(v.blocked))}${button('signalPass',v.code.mine?'撤回提议':'谢绝')}</div>`:
        `<label class="n2-label">挑一句暗号<select id="m332SignalChoice">${Object.entries(words).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>
          <div class="m3142-heart-actions">${button('signalOffer','提议设为暗号',Boolean(v.blocked))}</div>`}
      <p class="item-desc">约定暗号不等于同意邀约。收件人仍须本人答复。</p>
    </section>`;
    const faceSvg=p=>{try{const svg=window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true})||'';return svg?'<span class="a5m-face" style="width:42px;height:42px">'+svg+'</span>':'';}catch{return '';}};
    const stateLabel=v.current==='revealed'?(v.matches.length?'命中 '+v.matches.length+' 张':'未命中'):v.submitted?'等对方提交':v.otherSubmitted?'对方已提交':'待选择';
    const heartHero=`<div class="a5-mood-hero" aria-label="双盲心动卡状态"><div class="a5-mood-peer">${faceSvg(c.own)}${faceSvg(c.other)}<div><h3>${esc(v.me)} ↔ ${esc(v.them)}</h3><small>仅双方可见 · ${v.code?.status==='active'?'暗号「'+v.code.label+'」生效中':'未启用暗号'}</small></div></div><span class="a5g-state${v.blocked?' is-off':''}">${stateLabel}</span></div>`;
    ui.openModal(`<section id="m332HeartCards" class="n2-street-panel">
      <header class="n2-street-head"><div class="n2-street-top m3142-heart-nav"><h2 class="section-heading">双盲心动卡</h2>${button('back','返回私密邀约')}</div></header>
      <div class="n2-street-body m3142-heart-body">
      ${heartHero}
      <p id="m332HeartFeedback" class="n2-feedback" role="status" tabindex="-1">${esc(feedback)}</p>
      ${v.blocked?`<p class="item-desc">${esc(v.blocked)}</p>`:''}
      ${v.code?signalMarkup:''}
      <section class="county-plan m3142-heart-section" aria-labelledby="m3142CardsTitle">
        <div class="m3142-heart-heading"><h3 id="m3142CardsTitle">先各自选，再一起揭晓</h3>
          <span id="m332PickCount">${v.current==='revealed'?'已揭晓':v.submitted?'已提交':'已选 0 / 3 张'}</span></div>
        <details class="m3142-heart-rules"><summary>心动卡规则</summary><p>每人可选 0–3 张，只揭晓共同选择。选中同一张卡不代表同意邀约。</p></details>
        ${v.current==='revealed'?(v.matches.length?`<ul class="m332-heart-matches">${v.matches.map(key=>`<li><strong>${cards[key].label}</strong><p>${cards[key].note}</p>
          <button type="button" class="btn-subtle" data-m332-action="propose" data-m332-card="${key}" ${v.proposed||v.blocked||c.waiting?'disabled':''}>${v.proposed?'已寄出':'寄出邀约'}</button></li>`).join('')}</ul>
          ${v.proposed?'<p class="item-desc">收件人可在伴侣私密邀约中答复。</p>':c.waiting?'<p class="item-desc">请先处理当前邀约。</p>':''}`:'<p>这次没有共同的卡。各自的选择不公开，明天可以再选。</p>'):
          v.submitted?`<p>等待对方。只显示你的卡：${v.myCards.map(k=>cards[k].label).join('、')||'未选卡片'}。</p><div class="m3142-heart-actions">${button('unseal','撤回本人的选择')}</div>`:
          `<p class="item-desc">${v.otherSubmitted?'对方已提交，尚未揭晓。':'对方还未提交。'}</p>
            <div class="m332-heart-choices">${Object.entries(cards).map(([key,card])=>`<label><input type="checkbox" value="${key}" ${v.blocked?'disabled':''}><span><strong>${card.label}</strong><small>${card.note}</small></span></label>`).join('')}</div>
            <div class="m3142-heart-actions">${button('seal','提交本人的选择',Boolean(v.blocked))}<button type="button" class="btn-subtle" id="m332PickClear" disabled>清空所选</button></div>`}
      </section>
      ${!v.code?signalMarkup:''}
      </div></section>`,'n2-street-modal m3142-heart-modal',{viewKey:'heart-cards:'+c.pairKey+':'+a.id});
    const root=document.getElementById('m332HeartCards');
    const method=()=>root.querySelector('[name=m3142SignalMethod]:checked')?.value;
    const send=root.querySelector('[data-m332-action=signalSend]');
    const feedbackEl=root.querySelector('#m332HeartFeedback');
    const cardInputs=[...root.querySelectorAll('.m332-heart-choices input')];
    const pickCountEl=root.querySelector('#m332PickCount'),pickClearBtn=root.querySelector('#m332PickClear');
    const syncCards=()=>{
      const count=cardInputs.filter(input=>input.checked).length,full=count>=3;
      cardInputs.forEach(input=>input.disabled=Boolean(v.blocked||full&&!input.checked));
      if(pickCountEl&&!v.submitted&&v.current!=='revealed')pickCountEl.textContent='已选 '+count+' / 3 张';
      if(pickClearBtn)pickClearBtn.disabled=count===0;
    };
    if(pickClearBtn)pickClearBtn.onclick=()=>{cardInputs.forEach(input=>{input.checked=false;});syncCards();};
    root.addEventListener('change',event=>{
      if(event.target.name==='m3142SignalMethod'&&send)send.disabled=!method();
      if(cardInputs.includes(event.target))syncCards();
    });
    root.querySelectorAll('[data-m332-action]').forEach(b=>b.onclick=()=>{
      if(!root.isConnected||b.disabled||N().actor()?.id!==a.id)return;
      const action=b.dataset.m332Action;
      if(action==='back')return invites().open(ui,'',onBack,returnDraft);
      const keys=[...root.querySelectorAll('.m332-heart-choices input:checked')].map(i=>i.value);
      const res=act(action,action==='seal'?keys:action==='signalOffer'?root.querySelector('#m332SignalChoice').value:action==='signalSend'?method():b.dataset.m332Card);
      if(res.ok){
        ui.renderAll();open(ui,res.msg,onBack,returnDraft);
        if(action.startsWith('signal'))document.getElementById('modalSheet').scrollTop=0;
        document.getElementById('m332HeartFeedback')?.focus({preventScroll:true});
      }
      else {feedbackEl.textContent=res.msg;feedbackEl.focus();}
    });
  }
  window.M3HeartCards={open,view,activeSignal,signalText,act};
})();
