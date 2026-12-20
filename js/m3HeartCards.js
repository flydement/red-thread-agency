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
    if(action==='signalSend'){
      if(code?.status!=='active')return fail('先由双方共同约定暗号。');
      return invites().act('send','closeness','',code.code);
    }
    return fail('没有这项操作。');
  }
  function open(ui,feedback='',onBack){
    const v=view(),a=N().actor();
    if(!v||!a)return ui.toast?.('双方均为成年现任伴侣、开启成人剧情后可使用。','warn');
    const esc=ui.escapeAttr;
    const button=(key,label,disabled=false)=>`<button type="button" class="btn-subtle" data-m332-action="${key}" ${disabled?'disabled':''}>${label}</button>`;
    ui.openModal(`<section id="m332HeartCards" class="n2-street-panel">
      <header class="n2-street-top"><h2 class="section-heading">双盲心动卡</h2>${button('back','返回私密邀约')}</header>
      <p class="item-desc">${esc(v.me)} ↔ ${esc(v.them)} · 仅在双方游戏界面可见</p>
      <p id="m332HeartFeedback" class="n2-feedback" role="status" tabindex="-1">${esc(feedback)}</p>
      ${v.blocked?`<p class="item-desc">${esc(v.blocked)}</p>`:''}
      <section class="county-plan"><h3>先各自选，再一起揭晓</h3><p>每人可选 0–3 张。提交后只揭晓共同选择，未匹配的卡不进入历史。共同选择不是对邀约的同意。</p>
      ${v.current==='revealed'?(v.matches.length?`<ul class="m332-heart-matches">${v.matches.map(key=>`<li><strong>${cards[key].label}</strong><p>${cards[key].note}</p>
        <button type="button" class="btn-subtle" data-m332-action="propose" data-m332-card="${key}" ${v.proposed||v.blocked?'disabled':''}>寄出邀约</button></li>`).join('')}</ul>
        ${v.proposed?'<p class="item-desc">已寄出一封；请在伴侣私密邀约里答复。</p>':''}`:'<p>这次没有共同的卡。不会显示各自选过什么，明天可以再选。</p>'):
        v.submitted?`<p>本人已提交，等待对方。只显示你的卡：${v.myCards.map(k=>cards[k].label).join('、')||'未选卡片'}。</p>${button('unseal','撤回本人的选择')}`:
        `<p>${v.otherSubmitted?'对方已提交，尚未揭晓。':'对方还未提交。'}</p>
          <div class="m332-heart-choices">${Object.entries(cards).map(([key,card])=>`<label><input type="checkbox" value="${key}" ${v.blocked?'disabled':''}><span><strong>${card.label}</strong><small>${card.note}</small></span></label>`).join('')}</div>
          ${button('seal','提交本人的选择',Boolean(v.blocked))}`}
      </section>
      <section class="county-plan"><h3>只有我们懂的暗号</h3><p>暗号只发出邀约，不代表同意；收件人仍需本人答复。</p>
      ${v.code?.status==='active'?`<p>双方已约定：「${v.code.label}」</p><div class="county-choices">${button('signalSend','用暗号发来信',Boolean(v.blocked))}${button('signalRemove','停用暗号')}</div>`:
        v.code?.status==='pending'?`<p>${v.code.mine?'你提议':'对方提议'}用「${v.code.label}」做暗号。</p><div class="county-choices">${v.code.mine?'':button('signalAccept','本人同意约定',Boolean(v.blocked))}${button('signalPass',v.code.mine?'撤回':'谢绝')}</div>`:
        `<label class="n2-label">挑一句暗号<select id="m332SignalChoice">${Object.entries(words).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>
          ${button('signalOffer','提议设为暗号',Boolean(v.blocked))}`}
      </section></section>`,'n2-street-modal');
    const root=document.getElementById('m332HeartCards');
    root.querySelectorAll('[data-m332-action]').forEach(b=>b.onclick=()=>{
      if(!root.isConnected||b.disabled||N().actor()?.id!==a.id)return;
      const action=b.dataset.m332Action;
      if(action==='back')return invites().open(ui,'',onBack);
      const keys=[...root.querySelectorAll('.m332-heart-choices input:checked')].map(i=>i.value);
      const res=act(action,action==='seal'?keys:action==='signalOffer'?root.querySelector('#m332SignalChoice').value:b.dataset.m332Card);
      if(res.ok){ui.renderAll();open(ui,res.msg,onBack);document.getElementById('m332HeartFeedback')?.focus({preventScroll:true});}
      else root.querySelector('#m332HeartFeedback').textContent=res.msg;
    });
  }
  window.M3HeartCards={open,view,activeSignal,signalText,act};
})();
