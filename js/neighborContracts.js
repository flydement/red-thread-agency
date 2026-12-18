'use strict';

(function () {
  const dates='goal_dates', events='goal_events';
  const metrics={ [dates]:'完成约会', [events]:'处理事件或家庭回访' };
  const contracts=[
    {id:'tea',title:'茶馆见面计划',desc:'茶馆想知道年轻人喜欢什么样的见面安排。',days:3,fee:25,reward:100,rep:{reliable:1},goals:[{metric:dates,n:2}]},
    {id:'steps',title:'街坊关怀笔记',desc:'街道想收集近期的家事与回访记录。',days:4,fee:35,reward:135,rep:{conscience:1},goals:[{metric:events,n:2}]},
    {id:'radio',title:'县城电台专访',desc:'节目还缺一条约会见闻和一条家常故事。',days:3,fee:60,reward:205,rep:{prestige:1},goals:[{metric:dates,n:1},{metric:events,n:1}]},
    {id:'trail',title:'河畔相约路线',desc:'分三天验证路线，别把所有见面都挤到一天。',days:5,fee:80,reward:290,rep:{reliable:2},prereq:2,goals:[{metric:dates,n:3,distinct:true}]},
    {id:'market',title:'邻里联合观察',desc:'分天走访街坊，再安排两场见面，给下次联办活动做准备。',days:6,fee:110,reward:440,rep:{prestige:2,conscience:1},prereq:2,goals:[{metric:events,n:3,distinct:true},{metric:dates,n:2}]}
  ];
  const find=id=>contracts.find(c=>c.id===id);
  const day=eng=>Number(eng.state.day)||1;
  const empty=()=>({active:null,history:[],completed:0,lastSettledDay:0});
  const validData=raw=>raw&&typeof raw==='object'&&!Array.isArray(raw);
  const asNumber=value=>Math.max(0,Math.floor(Number(value)||0));
  const data=eng=>{
    if(!validData(eng.state.neighborContracts))eng.state.neighborContracts=empty();
    return eng.state.neighborContracts;
  };
  const view=eng=>validData(eng.state.neighborContracts)?eng.state.neighborContracts:empty();
  const history=d=>Array.isArray(d.history)?d.history:[];
  const countedDays=(active,metric)=>Array.isArray(active.days?.[metric])?active.days[metric]:[];
  const progress=(active,goal)=>Math.min(goal.n,goal.distinct?countedDays(active,goal.metric).length:asNumber(active.counts?.[goal.metric]));
  const phase=(active,eng)=>{
    if(active.ready===true)return 'ready';
    return day(eng)>asNumber(active.due)?'late':'running';
  };
  function offers(eng) {
    const d=view(eng), pools=contracts.filter(c=>(c.prereq||0)<=asNumber(d.completed));
    const offset=(day(eng)-1)%pools.length;
    return [...pools.slice(offset),...pools.slice(0,offset)].slice(0,3);
  }
  function checkOffer(eng,c) {
    if(find(view(eng).active?.id))return '当前已有在办委托。';
    if(view(eng).lastSettledDay===day(eng))return '今天已结案，明天再接新委托。';
    if(eng.state.money<c.fee)return '现金不足，不能支付准备费。';
    return '';
  }
  function accept(eng,id) {
    const c=offers(eng).find(c=>c.id===id);
    if(!c)return {ok:false,msg:'这项委托不在今日看板上。'};
    const reason=checkOffer(eng,c);
    if(reason)return {ok:false,msg:reason};
    eng.state.money-=c.fee;
    eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+c.fee;
    data(eng).active={id,start:day(eng),due:day(eng)+c.days-1,days:{},counts:{},ready:false};
    eng.saveGame();
    return {ok:true,msg:`已接下「${c.title}」，只统计接单后的进度。`};
  }
  function credit(eng,metric,amount) {
    const a=view(eng).active,c=a&&find(a.id),goal=c?.goals.find(g=>g.metric===metric);
    if(!goal||phase(a,eng)!=='running')return;
    const n=Math.floor(Number(amount)||0);
    if(n<1)return;
    if(goal.distinct){
      if(!validData(a.days))a.days={};
      const ds=a.days[metric]=countedDays(a,metric);
      if(ds.length<goal.n&&!ds.includes(day(eng)))ds.push(day(eng));
    }else{
      if(!validData(a.counts))a.counts={};
      a.counts[metric]=Math.min(goal.n,asNumber(a.counts[metric])+n);
    }
    a.ready=c.goals.every(g=>progress(a,g)>=g.n);
  }
  function settle(eng,action) {
    const d=view(eng),a=d.active,c=a&&find(a.id);
    if(!a||!c)return {ok:false,msg:'没有在办委托。'};
    const stage=phase(a,eng);
    if(action==='claim'&&stage!=='ready')return {ok:false,msg:'目标还未在期限内完成。'};
    if(action==='close'&&stage!=='late')return {ok:false,msg:'当前委托尚未逾期。'};
    if(action==='cancel'&&stage!=='running')return {ok:false,msg:'当前委托不可放弃。'};
    if(!['claim','close','cancel'].includes(action))return {ok:false,msg:'未知的委托操作。'};
    if(action==='claim'){
      eng.state.money+=c.reward;
      eng.state.stats.totalIncome=(eng.state.stats.totalIncome||0)+c.reward;
      eng.changeReputation(c.rep,'交付街坊协作委托');
      d.completed=asNumber(d.completed)+1;
    }
    d.history=[{id:c.id,day:day(eng),result:action},...history(d)].slice(0,6);
    d.lastSettledDay=day(eng);
    d.active=null;
    eng.saveGame();
    return {ok:true,msg:action==='claim'?`委托验收完成，收到 ¥${c.reward} 和口碑奖励。`:'委托已结案，准备费不退。明天可接新单。'};
  }
  const goalText=goal=>metrics[goal.metric]+(goal.distinct?`（分 ${goal.n} 天）`:` ×${goal.n}`);
  const repLabels={reliable:'靠谱',conscience:'良心',prestige:'名望'};
  const statusText={claim:'已完成',close:'逾期',cancel:'已放弃'};
  function render(eng) {
    const d=view(eng),a=d.active,c=a&&find(a.id),stage=c&&phase(a,eng);
    const closedToday=d.lastSettledDay===day(eng);
    const card=x=>{
      const reason=checkOffer(eng,x);
      return `<article class="list-item-row">
        <div class="item-main">
          <p class="item-title">${x.title}</p><p class="item-desc">${x.desc}</p>
          <p class="item-desc">${x.goals.map(goalText).join(' · ')} · 限 ${x.days} 天</p>
          <p class="item-desc">准备费 ¥${x.fee} · 验收 ¥${x.reward} · ${Object.entries(x.rep).map(([k,v])=>repLabels[k]+' +'+v).join('、')}</p>
          ${reason?`<p class="item-desc">${reason}</p>`:''}
        </div><button type="button" class="btn-subtle" data-neighbor-accept="${x.id}" ${reason?'disabled':''}>接单</button>
      </article>`;
    };
    return `<section id="neighborContracts" style="margin:12px 0;">
      <h2 class="section-heading">街坊协作委托</h2>
      <p class="item-desc">一次接一单，准备费先付。完成后手动验收；逾期或放弃不退费。已交付 <strong>${asNumber(d.completed)}</strong> 单。${asNumber(d.completed)<2?' 交付两单解锁长期委托。':''}</p>
      <p id="neighborContractStatus" class="item-desc" role="status" tabindex="-1"></p>
      ${c?`<article class="dating-card" aria-label="在办委托">
        <p class="item-title">${c.title} · ${stage==='ready'?'待验收':stage==='late'?'已逾期':`第 ${asNumber(a.due)} 天截止（含当天）`}</p>
        <ul>${c.goals.map(g=>`<li>${goalText(g)}：<strong>${progress(a,g)}/${g.n}</strong></li>`).join('')}</ul>
        <div class="dating-actions">
          ${stage==='ready'?'<button type="button" class="btn-primary" data-neighbor-settle="claim">验收领奖</button>':stage==='late'?'<button type="button" class="btn-subtle" data-neighbor-settle="close">关闭逾期委托</button>':'<button type="button" class="btn-subtle" data-neighbor-settle="cancel">放弃委托（不退款）</button>'}
        </div></article>`:closedToday?'<p class="item-desc">今日已结案，明天更换委托。</p>':offers(eng).map(card).join('')}
      ${history(d).length?`<details><summary>最近委托</summary><ul>${history(d).filter(h=>find(h?.id)&&Object.hasOwn(statusText,h.result)).map(h=>`<li>第 ${Number(h.day)||1} 天 · ${find(h.id).title} · ${statusText[h.result]}</li>`).join('')}</ul></details>`:''}
    </section>`;
  }
  function bind(ui,pane) {
    const section=pane.querySelector('#neighborContracts');
    if(!section)return;
    section.addEventListener('click',e=>{
      const button=e.target.closest('[data-neighbor-accept],[data-neighbor-settle]');
      if(!button||button.disabled)return;
      button.disabled=true;
      const eng=window.GameEngine;
      const result=button.dataset.neighborAccept?accept(eng,button.dataset.neighborAccept):settle(eng,button.dataset.neighborSettle);
      ui.renderAll();
      const status=pane.querySelector('#neighborContractStatus');
      if(status){status.textContent=result.msg;status.focus({preventScroll:true});}
    });
  }
  window.NeighborContracts={render,bind,credit,accept,settle};
})();
