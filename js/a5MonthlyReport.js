'use strict';
// 月度经营报告 (A5.34)：与经营流水同一口径，月末结算（房租、工资、婚变等）记入次月。
(()=>{
  const KEYS=['totalIncome','totalExpense','totalDeals','breakups','divorces'];
  const MAX_ROWS=24;
  const num=v=>Number.isFinite(Number(v))?Number(v):0;
  const esc=v=>window.GameUI.escapeAttr(String(v??''));
  const counters=s=>({...Object.fromEntries(KEYS.map(k=>[k,num(s.stats?.[k])])),
    dates:num(s.m3Activity?.dates),registers:num(s.m3Activity?.registers)});
  const fresh=(s,partial)=>({...counters(s),reasons:{},partial});
  const valid=m=>m&&typeof m==='object'&&m.base&&typeof m.base==='object';
  function ensure(s,partial=s.day>1){
    // 新游戏第一天是完整月份，旧档从升级当天开始统计。
    if(!valid(s.m3Monthly))s.m3Monthly={base:fresh(s,partial),rows:[]};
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
  function advice(r,live=true){
    const out=[];
    if(r.expense>r.income)out.push('本月入不敷出，先放缓装修和进修，多跟进快成的几对。');
    if(r.divorces)out.push('有 '+r.divorces+' 户离婚，优先回访满意度偏低的家庭，退费会吃掉利润。');
    if(r.risky)out.push(live?'目前有 '+r.risky+' 户满意度低于 45，建议尽快调解。':'当月末有 '+r.risky+' 户满意度低于 45。');
    if(r.breakups>r.deals)out.push('分手多于成单，牵线前先摸清脾性，并多看契合度。');
    if(r.dates<4)out.push('约会只有 '+r.dates+' 次，多挑风向带约会加成的日子安排见面。');
    if(!r.registers)out.push('没有新会员建档，可去街区寻访或在客流加成日开门接单。');
    return out.length?out.slice(0,3):['各项平稳，可以考虑升级门面或办一场专场活动。'];
  }
  const cash=n=>'¥'+Math.abs(n).toLocaleString('zh-CN');
  function sheet(r,live){
    const net=r.income-r.expense,top=Math.max(r.income,r.expense,1),reasons=Object.entries(r.reasons||{}).sort((a,b)=>b[1]-a[1]);
    const bar=(name,value,cls)=>'<div class="a5w-flow"><span>'+name+'</span><i role="presentation"><b class="'+cls+'" style="width:'+Math.round(value/top*100)+'%"></b></i><strong>'+cash(value)+'</strong></div>';
    const cell=(name,value,warn)=>'<div'+(warn?' class="is-warn"':'')+'><dt>'+name+'</dt><dd>'+value+'</dd></div>';
    return '<div class="a5w-month"><p class="a5w-net'+(net<0?' is-loss':'')+'"><small>'+(live?'本月迄今净额':'净额')+(r.partial?'（从中途开始统计）':'')+'</small><strong>'+(net<0?'−':'+')+cash(net)+'</strong></p>'+
      bar('收入',r.income,'')+bar('支出',r.expense,'is-cost')+
      '<dl class="a5w-cells">'+cell('成单',num(r.deals))+cell('成单率',r.rate===null?'—':num(r.rate)+'%')+cell('约会',num(r.dates))+cell('新会员',num(r.registers))+cell('分手',num(r.breakups),r.breakups)+cell('离婚',num(r.divorces),r.divorces)+'</dl>'+
      (reasons.length?'<p class="a5m-note">离婚原因：'+reasons.map(([k,n])=>esc(k)+' '+num(n)+' 户').join('、')+'</p>':'')+
      '<ul class="a5w-tips">'+advice(r,live).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></div>';
  }
  function markup(s){
    const rows=Array.isArray(s?.m3Monthly?.rows)?s.m3Monthly.rows.filter(r=>r&&Number.isFinite(r.year)&&Number.isFinite(r.month)):[];
    return '<section id="a5Monthly" class="a5m-wrap"><h3>'+esc(s.month)+' 月经营报告</h3>'+sheet(build(s,s),true)+
      rows.map(r=>'<details class="a5m-card"><summary>第 '+num(r.year)+' 年 '+num(r.month)+' 月 · '+(r.income===r.expense?'收支持平 ':r.income<r.expense?'亏 ':'赚 ')+cash(r.income-r.expense)+'</summary>'+sheet(r,false)+'</details>').join('')+
      '<p class="a5m-note">成单率 = 成单 ÷（成单＋交往分手）。月末结算的房租、工资和婚变记入次月。</p></section>';
  }
  window.M3MonthlyReport=Object.freeze({ensure,noteDivorce,build,close,advice,markup});
})();
