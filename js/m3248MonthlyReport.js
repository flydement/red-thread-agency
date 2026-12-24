'use strict';
// 月度经营报告 (M3.248)：与经营流水同一口径，月末结算（房租、工资、婚变等）记入次月。
(()=>{
  const KEYS=['totalIncome','totalExpense','totalDeals','breakups','divorces'];
  const MAX_ROWS=24;
  const num=v=>Number.isFinite(Number(v))?Number(v):0;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const counters=s=>({...Object.fromEntries(KEYS.map(k=>[k,num(s.stats?.[k])])),
    dates:num(s.m3Activity?.dates),registers:num(s.m3Activity?.registers)});
  const fresh=(s,partial)=>({...counters(s),reasons:{},partial});
  const valid=m=>m&&typeof m==='object'&&m.base&&typeof m.base==='object';
  function ensure(s){
    // 新游戏第一天是完整月份，旧档从升级当天开始统计。
    if(!valid(s.m3Monthly))s.m3Monthly={base:fresh(s,s.day>1),rows:[]};
    if(!Array.isArray(s.m3Monthly.rows))s.m3Monthly.rows=[];
    return s.m3Monthly;
  }
  function noteDivorce(s,reason){
    if(!s)return;
    const base=ensure(s).base,key=String(reason||'满意度耗尽').slice(0,24);
    base.reasons={...base.reasons,[key]:num(base.reasons?.[key])+1};
  }
  function build(s,date){
    const base=valid(s.m3Monthly)?s.m3Monthly.base:fresh(s,true),now=counters(s);
    const d=Object.fromEntries(Object.keys(now).map(k=>[k,Math.max(0,now[k]-num(base[k]))]));
    const ended=d.totalDeals+d.breakups;
    return {year:date.year,month:date.month,partial:Boolean(base.partial),income:d.totalIncome,expense:d.totalExpense,
      deals:d.totalDeals,breakups:d.breakups,divorces:d.divorces,dates:d.dates,registers:d.registers,
      rate:ended?Math.round(d.totalDeals/ended*100):null,reasons:{...base.reasons},
      risky:(s.marriages||[]).filter(m=>num(m?.satisfaction??60)<45).length};
  }
  function close(s,date){
    const store=ensure(s),row=build(s,date);
    if(store.rows[0]?.year===date.year&&store.rows[0]?.month===date.month)return null;
    s.m3Monthly={base:fresh(s,false),rows:[row,...store.rows].slice(0,MAX_ROWS)};
    return row;
  }
  function advice(r){
    const out=[];
    if(r.expense>r.income)out.push('本月入不敷出，先放缓装修和进修，多跟进快成的几对。');
    if(r.divorces)out.push('有 '+r.divorces+' 户离婚，优先回访满意度偏低的家庭，退费会吃掉利润。');
    if(r.risky)out.push('目前有 '+r.risky+' 户满意度低于 45，建议尽快调解。');
    if(r.breakups>r.deals)out.push('分手多于成单，牵线前先摸清脾性，并多看契合度。');
    if(r.dates<4)out.push('约会只有 '+r.dates+' 次，多挑风向带约会加成的日子安排见面。');
    if(!r.registers)out.push('没有新会员建档，可去街区寻访或在客流加成日开门接单。');
    return out.length?out.slice(0,3):['各项平稳，可以考虑升级门面或办一场专场活动。'];
  }
  const cash=(n,sign='')=>(n?sign:'')+'¥'+Math.abs(n).toLocaleString();
  function rowMarkup(r,{open=false,live=false}={}){
    const net=r.income-r.expense,reasons=Object.entries(r.reasons||{}).sort((a,b)=>b[1]-a[1]);
    const card=(label,value,cls='')=>'<div class="m3-metric-card '+cls+'">'+label+'<strong>'+value+'</strong></div>';
    return '<details class="m3-common-fold m3248-month" data-m3248-month="'+esc(r.year+'-'+r.month)+'"'+(open?' open':'')+'><summary class="m3-common-fold-summary"><span class="m3-common-fold-title">第 '+esc(r.year)+' 年 '+esc(r.month)+' 月 · '+
      (live?'本月迄今':'净额 '+cash(net,net<0?'−':'+'))+(r.partial?'（部分）':'')+'</span></summary><div class="m3252-month-body"><div class="m3-metrics">'+
      card('收入',cash(r.income,'+'),'m3-metric--gain')+card('支出',cash(r.expense,'−'),'m3-metric--cost')+
      card('净额',cash(net,net<0?'−':'+'),net<0?'m3-metric--cost':'m3-metric--gain')+card('成单',num(r.deals))+
      card('成单率',r.rate===null?'—':num(r.rate)+'%')+card('约会',num(r.dates))+card('新会员',num(r.registers))+
      card('分手',num(r.breakups),r.breakups?'m3-metric--warn':'')+card('离婚',num(r.divorces),r.divorces?'m3-metric--warn':'')+'</div>'+
      (reasons.length?'<p class="item-desc">离婚原因：'+reasons.map(([k,n])=>esc(k)+' '+num(n)+' 户').join('、')+'</p>':'')+
      '<ul class="m3248-advice">'+advice(r).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></div></details>';
  }
  function markup(s){
    const rows=Array.isArray(s?.m3Monthly?.rows)?s.m3Monthly.rows.filter(r=>r&&Number.isFinite(r.year)&&Number.isFinite(r.month)):[];
    return '<section id="m3248Monthly"><h3>月度经营报告</h3><p class="item-desc">成单率按「成单 ÷（成单＋交往分手）」计算。月末结算的房租和婚变记入次月，与经营流水一致。</p>'+
      rowMarkup(build(s,s),{open:true,live:true})+rows.map(r=>rowMarkup(r)).join('')+'</section>';
  }
  window.M3MonthlyReport=Object.freeze({ensure,noteDivorce,build,close,advice,markup});
})();
