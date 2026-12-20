'use strict';
(function(){
  const BASE=500, MAX=1000;
  const parts=Object.freeze([
    {id:'head',label:'头',x:15,y:13}, {id:'hands',label:'手',x:15,y:49},
    {id:'chest',label:'胸部',x:85,y:28}, {id:'belly',label:'肚子',x:85,y:42},
    {id:'pelvis',label:'私密部位',x:85,y:58}, {id:'legs',label:'腿',x:15,y:73},
    {id:'feet',label:'脚',x:85,y:89}
  ].map(Object.freeze));
  const byId=new Map(parts.map(p=>[p.id,p]));
  const N=()=>window.N2,E=()=>window.GameEngine, I=()=>window.N2Items;
  const saved=(id,e=E())=>e?.state?.n2?.profiles?.['p:'+id]?.bodyCare;
  const bounded=v=>Number.isSafeInteger(v)?Math.min(MAX,Math.max(0,v)):BASE;
  const score=(id,e=E())=>bounded(saved(id,e)?.score);
  function benefits(id,e=E()){
    const bands=Math.max(0,Math.floor((score(id,e)-BASE)/100));
    return {overnight:50+bands*3,food:Math.floor(bands/2),work:bands,intimacy:bands};
  }
  function cost(id,raw,activity){
    const b=benefits(id);
    if(raw<=0||!['work','intimacy'].includes(activity))return raw;
    return Math.max(1,raw-b[activity]);
  }
  const history=id=>Array.isArray(saved(id)?.history)?saved(id).history.filter(r=>r&&byId.has(r.part)&&
    typeof r.item==='string'&&Number.isSafeInteger(r.day)&&Number.isSafeInteger(r.gain)&&r.gain>0).slice(0,100):[];
  const items=(id,part)=>I().listRegistry().filter(d=>Object.hasOwn(d.bodyEffects||{},part)).map(d=>
    ({id:d.id,name:d.name,points:d.bodyEffects[part],stock:I().getCount(d.id,id)}));
  function use(id,partId,itemId){
    const a=N().actor(),part=byId.get(partId),it=I().getItem(itemId);
    const fail=msg=>({ok:false,msg});
    if(!a||a.id!==id||a.age<18||!N().playable(a))return fail('请在成年主角本人的外观页使用道具。');
    if(!part||!Object.hasOwn(it?.bodyEffects||{},partId))return fail('这个道具不能用于该部位。');
    const before=score(id),next=Math.min(MAX,before+it.bodyEffects[partId]);
    const gain=next-before;
    if(!gain)return fail('身体值已满，不会消耗道具。');
    const rows=history(id);
    const stock=I().removeItem(itemId,1,id,{save:false});
    if(!stock.ok)return fail(stock.msg||'持有数量不足。');
    N().profile(id).bodyCare={score:next,history:[{part:partId,item:it.name,day:E().state.day,gain},...rows].slice(0,100)};
    N().save();
    return {ok:true,msg:'已用于'+part.label+'：'+it.name+'，身体值 +'+gain+'。'};
  }
  function shape(a){
    const palette=a.gender==='F'?['#527c72','#2e4d55','#faf0cf']:['#4d646f','#304252','#eadbb8'];
    return `<svg class="m310-figure" viewBox="0 0 300 390" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="m310Garment" x1="0" x2="1" y1="0" y2="1">
        <stop stop-color="${palette[0]}"/><stop offset="1" stop-color="${palette[1]}"/>
      </linearGradient></defs>
      <rect x="87" y="13" width="126" height="354" rx="62" fill="#e9e6d7"/>
      <path d="M150 10v358 M94 54h112 M94 111h112 M94 167h112 M94 223h112 M94 279h112 M94 335h112"
        stroke="#c4c1b2" opacity=".55" stroke-dasharray="3 6"/>
      <ellipse cx="150" cy="357" rx="48" ry="8" fill="#555348" opacity=".19"/>
      <path d="M127 208h46l-1 56-8 69h-15l2-62-2-32-3 33-2 61h-15l-5-68z" fill="${palette[1]}" stroke="#303c41" stroke-width="2" />
      <path d="M130 328h15v14q-4 11-21 11h-6q-5-5 4-12z M149 328h16l8 13q10 7 5 12h-22q-9 0-9-9z"
        fill="#393736" stroke="#303c41" stroke-width="2"/>
      <path d="M126 92q-14 4-19 17l-13 74 13 3 17-57z M174 92q14 4 19 17l13 74-13 3-17-57z"
        fill="url(#m310Garment)" stroke="#34474d" stroke-width="2"/>
      <path d="m94 181-3 12q0 12 9 11l7-7 1-12z M205 181l4 12q0 12-10 11l-7-7-1-12z" fill="#d7a486" stroke="#a77760"/>
      <path d="M136 83l-12 8-6 39 9 39-5 46q26 8 56 0l-5-46 9-39-6-39-13-8z"
        fill="url(#m310Garment)" stroke="#34474d" stroke-width="2"/>
      <path d="M137 84l13 17 13-17-3-12h-20z" fill="#d7a486" stroke="#a77760"/>
      <path d="M131 88l8-4 11 14 10-14 8 4-8 19-10-6-10 6z" fill="${palette[2]}" opacity=".9"/>
      <path d="M150 102v106m-22-50h12m20 0h12 M128 208h44" stroke="${palette[2]}" stroke-opacity=".52" fill="none"/>
      <ellipse cx="150" cy="54" rx="20" ry="25" fill="#d9a98d" stroke="#a77760"/>
      <path d="M130 55q-8-26 14-31 29-6 27 27l-5 13-3-19q-14 1-24-6l-6 19z" fill="#373336"/>
      <path d="M140 54h3m13 0h3m-13 11q4 3 8 0" stroke="#624a44" stroke-width="1.3" stroke-linecap="round" fill="none"/>
      <g stroke="#777e70" stroke-width="1.2" fill="none" opacity=".82">
        <path d="M78 51h54 M222 109h-47l-25 13 M222 164h-48l-24 3 M78 191h20 M222 226h-48l-24-5 M78 285h40l20-11 M222 347h-54"/>
      </g><g fill="#faf5e5" stroke="#5d6d60" stroke-width="1.6">
        <circle cx="132" cy="51" r="4"/><circle cx="150" cy="122" r="4"/><circle cx="150" cy="167" r="4"/>
        <circle cx="98" cy="191" r="4"/><circle cx="150" cy="221" r="4"/><circle cx="138" cy="274" r="4"/><circle cx="168" cy="347" r="4"/>
      </g></svg>`;
  }
  function open(ui,{selected='head',onBack,notice='',focus=false}={}){
    const a=N().actor();if(!a||!N().playable(a))return;
    const part=byId.get(selected)||parts[0],s=score(a.id),b=benefits(a.id),rows=history(a.id),esc=ui.escapeAttr;
    const choices=items(a.id,part.id);
    const log=r=>`<li><span>${esc(byId.get(r.part).label)} · ${esc(r.item)}</span><small>第 ${r.day} 天 · 身体值 +${r.gain}</small></li>`;
    const effects=[
      ['过夜恢复','+'+b.overnight+' 精力'],['用餐额外恢复','+'+b.food+' 精力'],
      ['兼职消耗','最多省 '+b.work+' 精力'],['自愿亲密活动','最多省 '+b.intimacy+' 精力']
    ];
    ui.openModal(`<section class="m310-body" id="m310Body">
      <header class="m310-head"><span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(a,{mode:'avatar',decorative:true})}</span>
        <div><p>个人档案 · ${esc(a.name)}</p><h2 class="section-heading">我的外观</h2></div>
        <button type="button" class="btn-subtle" id="m310Close">关闭</button></header>
      <div class="m310-score"><div><strong>身体值</strong><b id="m310Score">${s} / ${MAX}</b></div>
        <meter min="0" max="${MAX}" value="${s}" aria-label="当前身体值">${s} / ${MAX}</meter></div>
      <div class="m310-layout"><div class="m310-map" aria-label="全身示意图与部位">
        ${shape(a)}${parts.map(p=>`<button type="button" class="m310-part" data-m310-part="${p.id}"
          style="--mx:${p.x}%;--my:${p.y}%" aria-pressed="${part.id===p.id}">${p.label}</button>`).join('')}
        </div><section class="m310-side">
          <div class="m310-part-box"><h3 id="m310PartHeading">${part.label} · 可用道具</h3>
          ${choices.length?`<ul class="m310-items">${choices.map((d,i)=>`<li><div><strong>${esc(d.name)}</strong><small>身体值 +${d.points} · 持有 ${d.stock}</small></div>
            <button class="btn-subtle" type="button" data-m310-item="${i}" ${!d.stock||s===MAX?'disabled':''}>使用</button></li>`).join('')}</ul>`:
            '<p>这个部位还没有配置道具。配置后，持有的道具会在这里显示。</p>'}
          <p class="item-desc" id="m310Feedback" role="status">${esc(notice)}</p></div>
          <div class="m310-effects"><h3>当前身体值效果</h3><dl>${effects.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
            <details><summary>查看成长规则</summary><p>默认 500。超过 500 后，每满 100 点，过夜多恢复 3 点精力，指定兼职和自愿亲密活动少消耗 1 点（至少消耗 1 点）；每满 200 点，用餐额外恢复 1 点。不改变亲密意愿、成功率或生育规则；已耗尽或濒死仍需去诊所。</p></details>
          </div></section></div>
      <section class="m310-history"><h3>道具历史</h3>${rows.length?`<ol>${rows.slice(0,5).map(log).join('')}</ol>
        ${rows.length>5?`<details><summary>更早记录（${rows.length-5} 条）</summary><ol start="6">${rows.slice(5).map(log).join('')}</ol></details>`:''}`:'<p>还没有使用记录。</p>'}</section>
      <button type="button" class="btn-subtle" id="m310Back">返回我的档案</button></section>`,'m310-modal');
    const root=document.getElementById('m310Body');
    root.querySelector('#m310Close').onclick=()=>ui.closeModal();
    root.querySelector('#m310Back').onclick=()=>onBack?onBack():N().openOwnProfile(ui);
    const redraw=(p,notice)=>{if(root.isConnected&&N().actor()?.id===a.id)open(ui,{selected:p,onBack,notice,focus:true});};
    root.querySelectorAll('[data-m310-part]').forEach(btn=>btn.onclick=()=>redraw(btn.dataset.m310Part,''));
    root.querySelectorAll('[data-m310-item]').forEach(btn=>btn.onclick=()=>{
      if(!root.isConnected||N().actor()?.id!==a.id||btn.disabled)return;
      btn.disabled=true;
      const it=choices[btn.dataset.m310Item];
      const result=use(a.id,part.id,it?.id);
      if(result.ok)ui.renderAll?.();
      redraw(part.id,result.msg);
    });
    if(focus)root.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  window.M3Body=Object.freeze({score,benefits,cost,history,use,open,parts,MAX});
})();
