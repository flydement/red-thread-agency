'use strict';
// 临江生活簿。只在点击操作时创建个人记录。
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const pages=[],jobs=[],commands=new Map();
  const button=(k,t)=>'<button type="button" class="btn-subtle" data-county="'+k+'">'+t+'</button>';
  const esc=t=>window.GameUI.escapeAttr(String(t));
  const cash=n=>'¥'+Number(n||0).toLocaleString('zh-CN');
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  function context(){
    const e=E(),s=e.state,a=N().actor();
    if(!a||!N().selectedId()||a.age<18||!N().playable(a))return null;
    const p=N().profile(a.id),r=p.county65||{};
    return {e,s,a,p,r,day:s.day};
  }
  function act(c,key){
    const now=context();
    if(!now||now.s!==c.s||now.a.id!==c.a.id||now.day!==c.day||!commands.has(key))return;
    const result=window.M3VenueInvites.saveAction(now.e,()=>{
      now.p.county65=now.r;
      const msg=commands.get(key)(now);
      return msg?{ok:true,msg}:{ok:false,msg:'条件已变化，未执行。'};
    });
    if(result.ok)window.GameUI.renderAll();
    return result.msg;
  }
  function open(){
    const c=context(),ui=window.GameUI;
    if(!c)return ui.toast('请切换到成年个人身份。','warn');
    ui.openModal('<section id="county65" class="county65"></section>','n2-street-modal');
    const root=document.getElementById('county65');
    function draw(note=''){
      const x=context();if(!x||x.a.id!==c.a.id||x.s!==c.s)return;
      const expanded=[...root.querySelectorAll('details[open]')].map(d=>d.dataset.page);
      root.innerHTML='<header><strong>临江生活簿 · '+esc(x.a.name)+'</strong><p>第 '+x.day+' 天 · 个人钱包 '+cash(x.p.personalBalance)+'</p></header>'+
        '<p role="status">'+esc(note)+'</p><nav>'+button('trip','出门旅行')+button('wallet','查流水')+button('growth','成长档案')+'</nav>'+
        pages.map(([name,fn],i)=>'<details data-page="'+i+'" '+(expanded.includes(String(i))||(!note&&!i)?'open':'')+'><summary>'+name+'</summary>'+fn(x)+'</details>').join('');
      root.onclick=ev=>{
        const key=ev.target.closest('[data-county]')?.dataset.county;
        if(!key)return;
        if(['trip','wallet','growth'].includes(key))return window.M3Desk.open(key);
        const msg=act(x,key);if(root.isConnected)draw(msg||'请重新打开生活簿。');
      };
    }
    draw();
  }
  const events=[],eachOwner=[];
  const list=x=>Array.isArray(x)?x:[];
  function record(s,text){
    s.countyNews=[{day:s.day,text},...list(s.countyNews)].slice(0,40);
  }
  function dawn(e){
    const s=e.state;
    if(s.countyDay===s.day)return;
    if(s.countyAuto===true&&!e.isSandbox()){
      s.countyDay=s.day;
      for(const run of events)run(e,s);
    }
    if(!eachOwner.length)return;
    for(const [key,p] of Object.entries(s.n2?.profiles||{})){
      const r=p?.county65;
      if(!key.startsWith('p:')||!r||typeof r!=='object'||r.day===s.day)continue;
      r.day=s.day;
      for(const run of eachOwner)run({e,s,p,r,id:key.slice(2),day:s.day});
    }
  }
  commands.set('toggle',({s,e})=>{
    if(e.isSandbox())return;
    s.countyAuto=s.countyAuto!==true;
    return s.countyAuto?'明早起街坊自主活动。':'已暂停，不影响已有记录。';
  });
  pages.push(['街坊生活',({s,e})=>e.isSandbox()?'沙盒请使用原有的「人物自主」设置。':
    '<p>全县共用 · 默认关闭。启用后每日安排街坊工作和往来，随时可暂停。</p>'+
    button('toggle',s.countyAuto?'暂停自主生活':'开启自主生活')+
    list(s.countyNews).slice(0,8).map(n=>'<p>第 '+count(n?.day)+' 天 · '+esc(n?.text)+'</p>').join('')]);
  window.A5County={open,dawn,act,context};
})();
