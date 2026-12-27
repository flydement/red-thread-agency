'use strict';
// A5.58 人生成就：只看已有的真实记录。领过的记在 a5Goals，之后条件变化也不会收回，更不会再发。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg}),num=v=>Number.isFinite(v)?v:0;
  const homes=x=>window.R4Housing?.read(x.p),owned=x=>homes(x)?.mode==='own';
  const shops=x=>Object.values(window.R4Enterprise?.read(x.p)||{});
  const GOALS=[
    ['work','领到第一份工资','上一天班',100,x=>[num(x.p.work?.total)>0?1:0,1]],
    ['earn','踏实打拼','工资累计 ¥10,000',300,x=>[num(x.p.work?.total),10000]],
    ['career','转正了','职业生涯升为正式员工',200,x=>[(window.R4CareerPath?.read(x.p)?.history||[]).some(h=>h.kind==='promote')?1:0,1]],
    ['save','小有积蓄','个人钱包达到 ¥100,000',200,x=>[num(x.p.personalBalance),100000]],
    ['shop','开张大吉','拥有一家店',200,x=>[shops(x).length,1]],
    ['shops','三家掌柜','同时拥有三家店',500,x=>[shops(x).length,3]],
    ['home','有了自己的家','买下一处住房',500,x=>[owned(x)?1:0,1]],
    ['decor','亲手布置','给住处装修一次',100,x=>[homes(x)?.decor?1:0,1]],
    ['friend','知己','和一位熟人熟悉度到 60',100,x=>[x.bonds[0]||0,60]],
    ['friends','高朋满座','和五位熟人熟悉度到 40',300,x=>[x.bonds.filter(v=>v>=40).length,5]],
    ['love','心有所属','开始一段正式关系',100,x=>[x.pair?1:0,1]],
    ['wed','执手','和伴侣成婚',300,x=>[x.married?1:0,1]],
    ['mark','记得那一天','一起过一次纪念日',200,x=>[x.album.some(r=>r?.kind==='mark')?1:0,1]],
    ['dates','六场约会','走完六场专属约会',500,x=>[Object.keys(x.pair?.a5Together?.dates||{}).length,6]],
    ['child','为人父母','家里有了孩子',200,x=>[x.kids,1]],
    ['trip','第一次远行','完成一次旅行',100,x=>[x.trips.length,1]],
    ['trips','走遍四方','四处目的地都去过',500,x=>[new Set(x.trips.map(t=>t.to)).size,4]],
    ['pot','百发百中','节会投壶三投三中',100,x=>[num(x.p.a5Fair?.wins),1]]
  ].map(([id,name,desc,reward,test])=>Object.freeze({id,name,desc,reward,test}));
  const day=()=>E().state.day;
  const got=p=>Object.fromEntries(Object.entries(p?.a5Goals&&typeof p.a5Goals==='object'?p.a5Goals:{}).filter(([id,d])=>GOALS.some(g=>g.id===id)&&Number.isSafeInteger(d)&&d>=1));
  function pairOf(id){
    const e=E(),has=r=>r&&[r.male?.id,r.female?.id].includes(id),m=e.state.marriages.find(r=>has(r)&&!e.isMarriageArchived(r));
    return {pair:m||e.state.dating.find(has)||null,married:Boolean(m)};
  }
  function facts(){
    const a=N()?.actor();if(!a||!N().selectedId()||!(a.age>=18))return null;const p=N().profile(a.id),{pair,married}=pairOf(a.id);
    const bonds=[];for(const [k,v] of Object.entries(E().state.n2?.rapport||{})){if(!k.includes(a.id))continue;try{if(JSON.parse(k).includes(a.id))bonds.push(num(v));}catch{ /* 旧键忽略 */ }}
    return {a,p,pair,married,bonds:bonds.sort((x,y)=>y-x),album:Array.isArray(pair?.a5Together?.album)?pair.a5Together.album:[],kids:married&&Array.isArray(pair.children)?pair.children.filter(Boolean).length:0,trips:window.A5Trip?.history(p)||[]};
  }
  function list(){
    const x=facts();if(!x)return [];const g=got(x.p);
    return GOALS.map(o=>{const [n,need]=o.test(x),d=g[o.id];return {...o,n:Math.min(n,need),need,day:d||0,ready:!d&&n>=need};});
  }
  function claim(id){
    const g=list().find(o=>o.id===id);if(!g)return fail('没有这项成就。');if(g.day)return fail('这项奖励已经领过了。');if(!g.ready)return fail('还没有达成。');
    const a=N().actor(),p=N().profile(a.id);
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(!N().credit(g.reward,a.id,{source:'personal',ledger:'goal'}))return fail('个人钱包余额已达上限。');
      p.a5Goals={...got(p),[id]:day()};return {ok:true,msg:'「'+g.name+'」已收入档案，奖励 ¥'+g.reward+'。'};
    },'保存失败，奖励未发放。');
  }
  function claimAll(){
    const open=list().filter(g=>g.ready);if(!open.length)return fail('当前没有可领取的成就。');
    const a=N().actor(),p=N().profile(a.id);
    return window.M3VenueInvites.saveAction(E(),()=>{
      let total=0,count=0;const next={...got(p)};
      for(const g of open){
        if(!N().credit(g.reward,a.id,{source:'personal',ledger:'goal'}))break;
        next[g.id]=day();total+=g.reward;count++;
      }
      if(!count)return fail('个人钱包余额已达上限。');
      p.a5Goals=next;
      return {ok:true,msg:'已一键领取 '+count+' 项成就，共奖励 ¥'+total.toLocaleString('zh-CN')+'。'};
    },'保存失败，奖励未发放。');
  }
  const summary=()=>{const l=list(),r=l.filter(g=>g.ready).length;return l.length?(r?r+' 项可领取':'成就 '+l.filter(g=>g.day).length+' / '+l.length):'';};
  // 给人生时间轴用的旅行、约会、纪念日和成就记录。
  function events(id,p){
    const rows=[],{pair}=pairOf(id),s=day(),P=window.A5Trip?.PLACES||{};
    for(const [k,d] of Object.entries(got(p)))if(d<=s)rows.push({key:'goal:'+k,day:d,kind:'goal',detail:GOALS.find(g=>g.id===k).name});
    for(const t of window.A5Trip?.history(p)||[])if(t.back<=s)rows.push({key:'trip:'+t.from+':'+t.to,day:t.from,kind:'trip',detail:P[t.to].name+(t.mate?' · 和'+String(t.mate).slice(0,30):'')});
    for(const r of Array.isArray(pair?.a5Together?.album)?pair.a5Together.album:[])if(Number.isSafeInteger(r?.day)&&r.day>=1&&r.day<=s)
      rows.push({key:'love:'+r.day+':'+String(r.text).slice(0,30),day:r.day,kind:'love',detail:(String(r.text||'约会')+(r.keep?' · '+r.keep:'')).slice(0,80)});
    return rows;
  }
  function markup(esc,note=''){
    const l=list();if(!l.length)return '';const open=l.filter(g=>g.ready),done=l.filter(g=>g.day),rest=l.filter(g=>!g.day&&!g.ready);
    const pct=Math.round(done.length/l.length*100),openSum=open.reduce((s,g)=>s+g.reward,0);
    const row=g=>{
      const bar=!g.day&&g.need>1?'<i class="a5-goal-bar"><b style="width:'+Math.min(100,Math.round(g.n/g.need*100))+'%"></b></i>':'';
      return '<li class="'+(g.day?'is-done':g.ready?'is-ready':'')+'"><div><strong>'+g.name+'</strong><small>'+g.desc+(g.day?' · 第 '+g.day+' 天':g.need>1?' · '+Math.floor(g.n).toLocaleString()+' / '+g.need.toLocaleString():'')+'</small>'+bar+'</div>'+(g.ready?'<button type="button" class="btn-primary" data-goal="'+g.id+'">领 ¥'+g.reward+'</button>':'<span>'+(g.day?'已收藏':'¥'+g.reward)+'</span>')+'</li>';
    };
    return '<div class="a5-goals-head"><div><h4>人生成就 · '+done.length+' / '+l.length+'</h4><small>收集进度 '+pct+'%</small></div>'+(open.length>=2?'<button type="button" class="btn-primary" data-goal-all>一键领完 '+open.length+' 项 · ¥'+openSum.toLocaleString('zh-CN')+'</button>':'')+'</div>'+
      '<i class="a5-goal-bar is-total"><b style="width:'+pct+'%"></b></i>'+
      '<p role="status" data-goal-msg>'+esc(note)+'</p>'+(open.length?'<ul class="a5-goals">'+open.map(row).join('')+'</ul>':'')+
      '<details '+(open.length?'':'open')+'><summary>还在努力 · '+rest.length+'</summary><ul class="a5-goals">'+rest.map(row).join('')+'</ul></details>'+(done.length?'<details><summary>已收藏 · '+done.length+'</summary><ul class="a5-goals">'+done.map(row).join('')+'</ul></details>':'');
  }
  function bind(body,ui,valid,redraw){
    for(const b of body.querySelectorAll('[data-goal]'))b.onclick=()=>{if(!valid())return;b.disabled=true;const r=claim(b.dataset.goal);if(r.ok)ui.renderAll();redraw(r.msg);};
    const allBtn=body.querySelector('[data-goal-all]');
    if(allBtn)allBtn.onclick=()=>{if(!valid())return;allBtn.disabled=true;const r=claimAll();if(r.ok)ui.renderAll();redraw(r.msg);};
  }
  window.A5Goals=Object.freeze({GOALS,list,claim,claimAll,summary,events,markup,bind});
})();
