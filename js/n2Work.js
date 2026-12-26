'use strict';
/* Career growth stays per person. Daily shifts use the selected wallet; monthly pay is personal. */
(function(){
  const grades=[
    {name:'新手',xp:0,bonus:0},
    {name:'熟练',xp:36,bonus:35},
    {name:'骨干',xp:96,bonus:75},
    {name:'资深',xp:180,bonus:125},
    {name:'大师',xp:300,bonus:190}
  ];
  const tracks={
    care:{name:'照护与教育',skill:'沟通与照护',wage:130,task:'整理工作记录、完成当天的照护或教学安排。'},
    operations:{name:'经营与行政',skill:'协调与经营',wage:125,task:'处理日常事务，推进当天的业务安排。'},
    trade:{name:'技术与运输',skill:'实务与协作',wage:125,task:'做好当天的技术或运输工作，核对交接。'},
    arts:{name:'文化与创作',skill:'表达与创作',wage:115,task:'完成当天的排练、制作或创作内容。'},
    service:{name:'餐饮与服务',skill:'服务与效率',wage:105,task:'接待顾客、整理台面并完成当天交班。'},
    general:{name:'日常与零工',skill:'实务与沟通',wage:85,task:'承接一项适合当前身份的临时差事或社区帮忙。'}
  };
  const rankLimits={xp:500,wage:800,monthly:6000,total:1e9,history:12};
  const xpWageBonus=xp=>Math.floor(capped(xp,rankLimits.xp)/10)*5;
  const model=()=>window.N2;
  const today=()=>window.GameEngine?.state?.day;
  const safe=(ui,text)=>ui.escapeAttr(String(text??''));
  const cash=n=>'¥'+n.toLocaleString('zh-CN');
  const capped=(value,max)=>Number.isSafeInteger(value)&&value>=0?Math.min(value,max):0;
  function route(job){
    const name=String(job||'');
    if(/^(无业游民|在读|退休)|学徒|学生|待业/.test(name))return 'general';
    if(/医生|护士|护工|看护|医师|药师|教师|老师|班主任|辅导员|幼儿园|教授|助教/.test(name))return 'care';
    if(/司机|电工|工程师|技师|装修|快递|骑手|物流|维修|汽修|制造|水暖|钳工|科研|自动化/.test(name))return 'trade';
    if(/摄影|导演|编导|制作|演员|舞|编辑|音乐|歌手|造型|美术|编剧|主播|乐队/.test(name))return 'arts';
    if(/经理|老板|贸易|律师|顾问|公[务职]|警|科员|财务|会计|投资|店主|银行|经纪人|行政|社工|主管|掌柜|网格员/.test(name))return 'operations';
    if(/烘焙|服务|导购|营业|厨师|厨|调酒|店员|餐饮|花艺|客服|旅店|保安|摆摊/.test(name))return 'service';
    return 'general';
  }
  function read(actor){
    const p=model().profile(actor.id),existing=p.work;
    return existing&&typeof existing==='object'&&!Array.isArray(existing)?existing:{};
  }
  const money=(api,id,source)=>Number(api.balance?api.balance(id,source):api.profile(id).balance)||0;
  const wallet=(api,id)=>api.walletLabel?.(id)||(api.walletMode?.(id)==='shared'?'共用钱包':'个人钱包');
  function monthlyRate(person,stored){
    const job=String(person?.job||'').trim();
    if(!job||/无业|待业|失业|未就业|退休|在读|在校|学生|未入职|全职照顾|全职妈妈|全职太太|全职主夫|社区书画爱好者|公园晨练领队|老街茶客/.test(job))
      return null;
    const key=route(job),xp=capped(stored.skills?.[key],rankLimits.xp);
    const grade=grades.findLast(row=>xp>=row.xp),expBonus=xpWageBonus(xp);
    const tier=[1,2,3,4].includes(person.wealthTier)?person.wealthTier:2;
    const factor={1:.85,2:1,3:1.15,4:1.3}[tier];
    const amount=Math.min(rankLimits.monthly,Math.max(1,Math.round(((tracks[key].wage+expBonus)*11+grade.bonus*6)*factor/10)*10));
    return {amount,tier,factor,job};
  }
  function payrollHistory(p){
    return Array.isArray(p?.salary?.history)?p.salary.history.filter(r=>r&&Number.isSafeInteger(r.year)&&r.year>=1&&
      Number.isSafeInteger(r.month)&&r.month>=1&&r.month<=12&&typeof r.job==='string'&&
      Number.isSafeInteger(r.amount)&&r.amount>0&&r.amount<=rankLimits.monthly).slice(0,rankLimits.history):[];
  }
  function monthly(){
    const api=model();
    // Payroll changes wallets and salary rows, never who belongs to the roster.
    return api?.withRoster?api.withRoster(payroll,{includeAgency:true}):payroll();
  }
  function payroll(){
    const api=model(),s=window.GameEngine?.state,year=s?.year,month=s?.month;
    if(!s||!api?.people||!Number.isSafeInteger(year)||year<1||!Number.isSafeInteger(month)||month<1||month>12)
      return {ok:false,paid:0,total:0};
    const period=year*12+month-1;
    if(!Number.isSafeInteger(period))return {ok:false,paid:0,total:0};
    if(Number.isSafeInteger(s.n2PayrollSettledPeriod)&&s.n2PayrollSettledPeriod>=period)
      return {ok:true,paid:0,total:0,period};
    // Settle only the month the game has reached. Never pay earlier missed months or a late hire retroactively.
    s.n2PayrollSettledPeriod=period;
    const seen=new Set();
    let paid=0,total=0;
    for(const person of api.people()){
      if(!person?.id||seen.has(person.id)||!Number.isFinite(person.age)||person.age<18||person.dead||person.deceased||person.arrested)continue;
      seen.add(person.id);
      const p=api.profile(person.id),rate=monthlyRate(person,read(person));
      if(!rate||Number.isSafeInteger(p.salary?.period)&&p.salary.period>=period)continue;
      if(!api.credit(rate.amount,person.id,{source:'personal',ledger:'salary'}))continue;
      p.salary={period,total:Math.min(rankLimits.total,capped(p.salary?.total,rankLimits.total)+rate.amount),
        history:[{year,month,job:rate.job,amount:rate.amount,tier:rate.tier},...payrollHistory(p)].slice(0,rankLimits.history)};
      paid++;total+=rate.amount;
    }
    api.save();
    return {ok:true,paid,total,period};
  }
  function snapshot(){
    const api=model(),actor=api?.actor(),day=today();
    if(!actor||!Number.isFinite(actor.age)||actor.age<18||!Number.isSafeInteger(day)||day<0)return null;
    const p=api.profile(actor.id),stored=read(actor),key=route(actor.job),track=tracks[key];
    const xp=capped(stored.skills?.[key],rankLimits.xp);
    const rank=grades.findLastIndex(row=>xp>=row.xp);
    const grade=grades[rank],next=grades[rank+1]||null;
    const earned=capped(stored.total,rankLimits.total),last=Number.isSafeInteger(stored.lastDay)?stored.lastDay:-1;
    const expBonus=xpWageBonus(xp),careerBonus=Math.max(0,Math.min(35,Number(window.R4CareerPath?.wageBonus(actor,p))||0)),wage=Math.min(rankLimits.wage,track.wage+grade.bonus+expBonus+careerBonus);
    const recent=Array.isArray(stored.history)?stored.history.filter(row=>
      row&&typeof row.job==='string'&&Number.isSafeInteger(row.day)&&row.day>=0&&
      Number.isSafeInteger(row.wage)&&row.wage>=0&&row.wage<=rankLimits.wage).slice(0,rankLimits.history):[];
    return {actor,day,job:actor.job||'临时零工',key,track,grade,rank:rank+1,next,xp,expBonus,careerBonus,wage,earned,last,recent,
      balance:money(api,actor.id),walletLabel:wallet(api,actor.id),monthlyRate:monthlyRate(actor,stored),salary:payrollHistory(p),
      salaryTotal:capped(p.salary?.total,rankLimits.total),done:last>=day,skillGain:Math.min(12+Math.max(0,Math.floor((p.lifeSkill-50)/5)),rankLimits.xp-xp),skills:Object.keys(tracks).flatMap(id=>{
        const total=capped(stored.skills?.[id],rankLimits.xp);
        return total?[{key:id,name:tracks[id].name,xp:total,grade:grades.findLast(g=>total>=g.xp).name}]:[];
      })};
  }
  function work(afterShift){
    const api=model(),view=snapshot();
    if(!view)return {ok:false,msg:'请先用成年人物进入个人模式。'};
    const trip=window.A5Trip?.block(view.actor.id);if(trip)return {ok:false,msg:trip};
    if(view.done)return {ok:false,msg:'今天已经结算过工作，换职业不会重置次数。'};
    const venue=window.M3VenueInvites;
    const commit=api.walletMode(view.actor.id)==='personal'&&window.GameEngine.fastForwarding
      ? venue.saveProfile.bind(venue,window.GameEngine,api.profile(view.actor.id))
      : venue.saveAction.bind(venue,window.GameEngine);
    const result=commit(()=>{
    if(!api.credit(view.wage,view.actor.id,{ledger:'work'}))return {ok:false,msg:'当前钱包余额已达上限，今天尚未结算。'};
    const p=api.profile(view.actor.id),old=read(view.actor);
    const skills=Object.fromEntries(Object.keys(tracks).map(name=>[name,capped(old.skills?.[name],rankLimits.xp)]));
    skills[view.key]=view.xp+view.skillGain;
    p.work={lastDay:view.day,total:Math.min(rankLimits.total,view.earned+view.wage),skills,
      history:[{day:view.day,job:view.job,wage:view.wage,xp:view.skillGain},...view.recent].slice(0,rankLimits.history)};
    if(typeof afterShift==='function')afterShift(p,view);
    return {ok:true};
    },'存档未写入，工作、工资与经验均未结算，可重试。');
    if(!result.ok)return result;
    const after=snapshot();
    const raise=after&&after.wage>view.wage?` · 经验涨薪！下次日薪升至 ${cash(after.wage)}`:'';
    return {ok:true,msg:'完成当日工作：'+view.walletLabel+' +'+cash(view.wage)+(view.skillGain?' · '+view.track.skill+' +'+view.skillGain:'')+
      (after&&after.rank>view.rank?' · 晋升'+after.grade.name:'')+raise,wage:view.wage,view:after};
  }
  function open(ui,{onBack}={},feedback){
    const v=snapshot();
    if(!v){ui.toast?.('请先用成年人物进入个人模式。','warn');return;}
    const recent=v.recent.length?'<ol class="relationship-notes n2-work-history">'+v.recent.map(row=>
      '<li><span>第 '+row.day+' 天 · '+safe(ui,row.job)+'</span><strong>+'+cash(row.wage)+'</strong></li>').join('')+'</ol>':
      '<p class="item-desc">还没有工资记录。</p>';
    const skills=v.skills.length?'<ul class="relationship-notes">'+v.skills.map(track=>'<li>'+safe(ui,track.name)+' · '+safe(ui,track.grade)+' · '+track.xp+' 经验</li>').join('')+'</ul>':
      '<p class="item-desc">完成第一份工作后会积累职业经验。</p>';
    const salary=v.salary.length?'<ol class="relationship-notes n2-work-history">'+v.salary.map(row=>
      '<li><span>第 '+row.year+' 年 '+row.month+' 月 · '+safe(ui,row.job)+'</span><strong>+'+cash(row.amount)+'</strong></li>').join('')+'</ol>':
      '<p class="item-desc">还没有月薪记录。</p>';
    const rate=v.monthlyRate;
    const enough=v.balance+v.wage<=rankLimits.total;
    ui.openModal('<section class="relationship-desk" id="n2WorkDesk" aria-labelledby="n2WorkTitle">'+
      '<header class="n2-street-head"><div class="n2-street-top"><h2 class="section-heading" id="n2WorkTitle" tabindex="-1">工作与工资</h2>'+
      '<button type="button" class="btn-subtle" id="n2WorkBack">'+(onBack?'返回劳务市场':'返回个人模式')+'</button></div>'+
      '<p class="n2-street-wallet"><span>'+safe(ui,v.walletLabel)+'</span><strong id="n2WorkWallet">'+cash(v.balance)+'</strong><small>当前收款钱包</small></p></header>'+
      (feedback?.msg?'<p class="n2-street-note'+(feedback.ok?'':' n2-street-note-warn')+'" id="n2WorkFeedback" role="status">'+safe(ui,feedback.msg)+'</p>':'')+
      '<div class="n2-street-body"><h3 class="section-heading">第 '+v.day+' 天 · '+safe(ui,v.job)+'</h3>'+
      '<p class="item-desc">'+safe(ui,v.track.task)+'</p>'+
      '<dl class="n2-cost-summary"><div><dt>职业等级</dt><dd>'+safe(ui,v.grade.name)+' · '+safe(ui,v.track.name)+'</dd></div>'+
      '<div><dt>当前日薪（含经验涨薪）</dt><dd>'+cash(v.wage)+'</dd></div></dl>'+
      '<p class="item-desc">薪资构成：基础 '+cash(v.track.wage)+' + 经验加薪 '+cash(v.expBonus)+'（每满 10 经验 +¥5）+ 职级补贴 '+cash(v.grade.bonus)+(v.careerBonus?' + 岗位晋升补贴 '+cash(v.careerBonus):'')+'。</p>'+
      '<div class="county-plan n2-work-progress"><strong>'+safe(ui,v.track.skill)+'</strong>'+
      '<span>'+v.xp+' 经验'+(v.next?' · 距'+safe(ui,v.next.name)+' '+(v.next.xp-v.xp)+' 点':' · 已达最高职级（经验仍可继续涨薪至 500 点）')+'</span></div>'+
      '<p class="item-desc">'+(v.done?'今天已结算，换工作也不能重复领取。':!enough?'当前钱包已达上限，暂时不能结算。':
      '点击后立即完成当天的工作并发放工资。每天最多一次，不收费、不推进时间。')+'</p>'+
      '<button type="button" class="btn-primary" id="n2WorkShift" '+(v.done||!enough?'disabled':'')+'>'+(v.done?'今日已结算':'完成今日工作 · '+cash(v.wage))+'</button>'+
      '<details class="profile-info-fold"><summary>日常工作工资 · 累计 '+cash(v.earned)+'</summary>'+recent+'</details>'+
      '<details class="profile-info-fold" id="n2WorkSalary"><summary>职业月薪 · 累计 '+cash(v.salaryTotal)+'</summary>'+
      '<p class="item-desc">'+(rate?'按当前职业、等级及家境第 '+rate.tier+' 档（×'+rate.factor+'）估算下次为 '+cash(rate.amount)+'。':
        '当前身份没有职业月薪，仍可参加日常零工。')+'月初自动结算至个人钱包，不随付款钱包设置变化；历史月份不补发。</p>'+
      salary+'</details>'+
      '<details class="profile-info-fold"><summary>各行业经验</summary><p class="item-desc">换职不会清掉经验；同类职业共用一条成长路线。</p>'+skills+'</details>'+
      '</div></section>','n2-street-modal');
    const root=document.getElementById('n2WorkDesk');
    const sheet=document.getElementById('modalSheet');
    if(sheet)sheet.scrollTop=0;
    root.querySelector('#n2WorkTitle')?.focus({preventScroll:true});
    root.querySelector('#n2WorkBack')?.addEventListener('click',()=>onBack?onBack():ui.closeModal());
    root.querySelector('#n2WorkShift')?.addEventListener('click',event=>{
      event.currentTarget.disabled=true;
      if(model()?.actor()?.id!==v.actor.id){ui.closeModal();return;}
      const out=work();
      if(out.ok)ui.renderAll();
      open(ui,{onBack},out);
    });
  }
  window.N2Work={open,snapshot,work,monthly};
})();
