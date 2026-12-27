'use strict';
// Personal ordinary businesses: all purchases, staffing and daily openings are explicit saved actions.
// Auto mode (A5.34) is opt-in per shop: at the end of a day it restocks and opens shops that have staff and were not opened by hand.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2;
 const catalog=Object.freeze({
  stall:{name:'早点摊',scene:'market',price:2500,supply:'食材',unit:4,sale:9,capacity:45,demand:18,peak:0,wage:25,hire:120,upgrade:1200},
  tea:{name:'街坊茶馆',scene:'teahouse',price:6800,supply:'茶饮原料',unit:6,sale:16,capacity:60,demand:16,peak:1,wage:40,hire:220,upgrade:2500},
  store:{name:'便民便利店',scene:'office_plaza',price:12000,supply:'商品',unit:9,sale:15,capacity:100,demand:32,peak:2,wage:45,hire:280,upgrade:4200}
 });
 const cash=x=>'¥'+Number(x).toLocaleString('zh-CN'),integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 const validDay=x=>integer(x,1,Number.MAX_SAFE_INTEGER);
 const bounded=(v,lo,hi,fallback)=>integer(v,lo,hi)?v:fallback;
 const keyOK=k=>typeof k==='string'&&Object.hasOwn(catalog,k);
 const validRow=r=>r&&validDay(r.day)&&integer(r.sales,0,400)&&integer(r.revenue,0,10000)&&integer(r.wages,0,1000)&&integer(r.net,-1000,10000)&&r.net===r.revenue-r.wages;
 // A5.55 staff duties. Old shops have none, so every helper stays at the front and all numbers are unchanged.
 const dutyOf=(d,staff)=>{const buyer=d?.buyer===true&&staff>0,stocker=d?.stocker===true&&staff>(buyer?1:0);return {buyer,stocker};};
 const front=b=>b.staff-(b.duty?.buyer?1:0)-(b.duty?.stocker?1:0);
 const rate=b=>b.duty?.buyer?85:100;
 const goods=(d,b,n)=>Math.ceil(n*d.unit*rate(b)/100);
 const affordable=(d,b,money)=>Math.max(0,Math.floor(money*100/(d.unit*rate(b))));
 // All shops share one wallet, so the highest amount set by any self-running shop protects it.
 const reserve=all=>Math.max(0,...Object.values(all).filter(b=>b.auto.on||b.duty.stocker).map(b=>b.auto.keep));
 const read=p=>{
  const raw=p?.r4Enterprise87, result={};
  for(const [k,d] of Object.entries(catalog)){
   const b=raw?.[k];if(!b||!validDay(b.bought))continue;
   const level=bounded(b.level,1,3,1),staff=bounded(b.staff,0,3,0),capacity=d.capacity*level;
   result[k]={bought:b.bought,level,staff,stock:bounded(b.stock,0,capacity,0),lastDay:validDay(b.lastDay)?b.lastDay:null,
    invested:bounded(b.invested,d.price,1e9,d.price),gross:bounded(b.gross,0,1e9,0),wholesale:bounded(b.wholesale,0,1e9,0),wages:bounded(b.wages,0,1e9,0),
    duty:dutyOf(b.duty,staff),
    prepDay:validDay(b.prepDay)?b.prepDay:null,prepNote:String(b.prepNote||'').slice(0,40),
    auto:{on:b.auto?.on===true,keep:integer(b.auto?.keep,0,1e6)?b.auto.keep:500,day:validDay(b.auto?.day)?b.auto.day:null,note:String(b.auto?.note||'').slice(0,60)},
    rows:(Array.isArray(b.rows)?b.rows:[]).filter(validRow).slice(0,60)};
  }return result;
 };
 function context(){
  const e=E(),s=e.state,id=N().selectedId(),slot=e.saveSlot;
  return {id,s,valid:()=>Boolean(id&&N().selectedId()===id&&N().actor()?.id===id&&e.state===s&&e.saveSlot===slot)};
 }
 const fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 function forecast(k,b,e=E(),p=N().profile(N().selectedId()),period=e.state.period){
  const d=catalog[k],s=e.state;
  const sceneF=Number(p?.neighborhoods?.[d.scene]?.familiarity)||0;
  let demand=d.demand+8*(b.level-1)+front(b)*9+Math.floor(Math.max(0,Math.min(100,sceneF))/20);
  if(b.staff){
    const skill=p?.county65?.skill;
    if(Number.isInteger(skill)&&skill>0)demand+=Math.min(5,skill)+(Object.values(read(p)).filter(x=>x.staff).length>=2?2:0);
  }
  if(period===d.peak)demand+=Math.floor(d.demand*.35);
  if((s.day-1)%7>=5)demand+=k==='store'?4:6;
  demand+=window.A5Fair?.demand(d.scene,d.demand,e)||0;
  if(/rain|storm|snow/.test(s.weather))demand+=k==='stall'?-7:k==='tea'?5:-3;
  const sales=Math.max(0,Math.min(b.stock,Math.max(1,demand))),revenue=sales*d.sale,wages=b.staff*d.wage;
  return {demand,sales,revenue,wages,net:revenue-wages};
 }
 function analysis(k,b,f){
  const d=catalog[k],space=d.capacity*b.level-b.stock,shortage=Math.max(0,Math.min(d.capacity*b.level,f.demand)-b.stock);
  const restock=Math.max(0,Math.min(100,space,shortage)),costOfGoods=goods(d,b,f.sales),margin=f.revenue-f.wages-costOfGoods;
  return {restock,restockCost:goods(d,b,restock),costOfGoods,margin,breakEven:Math.ceil(f.wages/(d.sale-d.unit*rate(b)/100)),stockValue:goods(d,b,b.stock)};
 }
 function planning(k,b,e=E(),p=N().profile(N().selectedId())){
  const d=catalog[k],capacity=d.capacity*b.level,space=capacity-b.stock;
  const q=window.R4LivingBudget?.read(p),daily=q?.enabled?Object.values(q.costs).reduce((sum,v)=>sum+v,0):0;
  const wage=b.staff*d.wage,wallet=p.personalBalance,max=Math.max(0,Math.min(100,space,affordable(d,b,wallet)));
  const prudent=Math.max(0,Math.min(max,affordable(d,b,wallet-wage-daily)));
  const times=[0,1,2].map(period=>{const f=forecast(k,b,e,p,period),a=analysis(k,b,f);return {period,...f,margin:a.margin,restock:a.restock};});
  return {capacity,space,max,prudent,wage,daily,times};
 }
 // One day's opening. Returns an error text, or '' when the wallet and the shop were both settled.
 function settle(b,f,id,day){
  // Keep wages as a real operating cost, without crediting gross and deducting it again.
  // Require a wage reserve before opening; only net cash changes in this one saved transaction.
  if(N().balance(id,'personal')<f.wages)return '钱包不足以支付今日帮工工资，暂不开店。';
  if(!(f.net>=0?N().credit(f.net,id,{source:'personal',ledger:'enterprise_income'}):N().pay(-f.net,id,{source:'personal',ledger:'enterprise_cost'})))return '钱包无法结算。';
  b.stock-=f.sales;b.lastDay=day;b.gross=Math.min(1e9,b.gross+f.revenue);b.wages=Math.min(1e9,b.wages+f.wages);
  b.rows=[{day,sales:f.sales,revenue:f.revenue,wages:f.wages,net:f.net},...b.rows].slice(0,60);
  return '';
 }
 // Auto mode never gets the rush-hour bonus, so opening by hand at the right time still earns more.
 function autoOne(e,k,b,p,id,hold){
  const d=catalog[k],s=e.state,off=[0,1,2].find(x=>x!==d.peak),sales=x=>forecast(k,{...b,stock:x},e,p,off);
  if(!b.staff)return '没有帮工，未营业';
  const wages=b.staff*d.wage,wallet=N().balance(id,'personal'),capacity=d.capacity*b.level;
  if(wallet<wages)return '钱包不够付工资，未营业';
  const want=Math.max(0,Math.min(100,capacity,sales(capacity).demand)-b.stock);
  const qty=Math.max(0,Math.min(want,affordable(d,b,wallet-wages-hold)));
  const f=sales(b.stock+qty);
  if(!f.sales)return '没有库存，余额已到保留线，未补货';
  if(f.net-goods(d,b,f.sales)<=0)return '预计亏本，未营业';
  if(qty){
   const cost=goods(d,b,qty);if(!N().pay(cost,id,{source:'personal',ledger:'enterprise_cost'}))return '进货未成功，未营业';
   b.stock+=qty;b.invested=Math.min(1e9,b.invested+cost);
  }
  return settle(b,f,id,s.day)||'售出 '+f.sales+' 件，补货 '+qty+' 件，利润约 '+cash(f.net-goods(d,b,f.sales));
 }
 // A stocker prepares the next day's goods up to its busiest period, from money above the reserve.
 function prepare(e,k,b,p,id,hold){
  const d=catalog[k],capacity=d.capacity*b.level,want=Math.min(capacity,forecast(k,{...b,stock:capacity},{state:{...e.state,day:e.state.day+1}},p,d.peak).demand)-b.stock;
  const qty=Math.max(0,Math.min(100,want,affordable(d,b,N().balance(id,'personal')-b.staff*d.wage-hold))),cost=goods(d,b,qty);
  if(want<=0)return 0;
  if(!qty||!N().pay(cost,id,{source:'personal',ledger:'enterprise_cost'}))return -1;
  b.stock+=qty;b.invested=Math.min(1e9,b.invested+cost);return qty;
 }
 // Called by the engine just before the date changes; the engine saves the whole day afterwards.
 function autoDay(e){
  const s=e?.state;if(!validDay(s?.day))return null;
  let open=0,net=0,idle=0,stocked=0,playable;
  for(const [key,p] of Object.entries(s.n2?.profiles||{})){
   if(!p?.r4Enterprise87||!Object.values(p.r4Enterprise87).some(b=>b?.auto?.on===true||b?.duty?.stocker===true))continue;
   playable ||= new Set(N().people().map(x=>'p:'+x.id));if(!playable.has(key))continue;
   const all=read(p),before=p.personalBalance,hold=reserve(all);
   for(const [k,b] of Object.entries(all)){
    if(!b.auto.on||b.lastDay!==null&&b.lastDay>=s.day)continue;
    b.auto.note=autoOne(e,k,b,p,key.slice(2),hold);b.auto.day=s.day;
    if(b.lastDay===s.day)open++;else idle++;
   }
   for(const [k,b] of Object.entries(all)){
    if(!b.duty.stocker||b.prepDay===s.day)continue;
    const n=prepare(e,k,b,p,key.slice(2),hold);b.prepDay=s.day;b.prepNote=n>0?'备货 '+n+' 件':n<0?'余额已到保留线，未备货':'库存充足，无需备货';if(n>0)stocked++;
   }
   p.r4Enterprise87=all;net+=p.personalBalance-before;
  }
  if(stocked&&!open&&!idle)e.emit?.('toast',{type:'info',text:'理货员已为 '+stocked+' 家店备好明天的货，支出 '+cash(Math.max(0,-net))});
  if(open||idle)e.emit?.('toast',{type:open?'info':'warn',text:'自动经营：'+(open?open+' 家店已营业，钱包 '+(net<0?'−':'+')+cash(Math.abs(net)):'')+(idle?(open?'；':'')+idle+' 家未营业，请到「个人产业」查看原因':'')});
  return {open,idle,net,stocked};
 }
 function action(ctx,k,kind,amount,expectedDay){
  if(!ctx?.valid()||!keyOK(k)||!['buy','supply','hire','dismiss','upgrade','open','auto','keep','buyer','stocker'].includes(kind))return fail('角色或经营项目已变更。');
  const e=E(),s=e.state,id=ctx.id,d=catalog[k];
  if(!validDay(s.day)||expectedDay!==s.day)return fail('日期已变更，请重新打开经营面板。');
  const p=N().profile(id),all=read(p),b=all[k];
  const spend=x=>N().pay(x,id,{source:'personal',ledger:'enterprise_cost'});
  return window.M3VenueInvites.saveAction(e,()=>{
   if(!ctx.valid())return fail('角色或存档已切换。');
   if(kind==='buy'){
    if(b)return fail('已拥有该产业。');
    if(!spend(d.price))return fail('个人钱包余额不足，未购买。');
    all[k]={bought:s.day,level:1,staff:0,stock:0,lastDay:null,invested:d.price,gross:0,wholesale:0,wages:0,rows:[],auto:{on:false,keep:500,day:null,note:''}};
   }else{
    if(!b)return fail('请先购置产业。');
    if(kind==='supply'){
     if(!integer(amount,1,100)||b.stock+amount>d.capacity*b.level)return fail('进货数量超出库存空间。');
     const cost=goods(d,b,amount);if(!spend(cost))return fail('个人钱包余额不足，未进货。');
     b.stock+=amount;b.invested=Math.min(1e9,b.invested+cost);
    }else if(kind==='hire'){
     if(b.staff>=3)return fail('最多聘用三名帮工。');
     if(!spend(d.hire))return fail('个人钱包余额不足，未聘用。');
     b.staff++;b.invested=Math.min(1e9,b.invested+d.hire);
    }else if(kind==='auto'){
     if(!b.auto.on&&!b.staff)return fail('请先聘用至少一名帮工，再开启自动经营。');
     b.auto.on=!b.auto.on;
    }else if(kind==='keep'){
     if(!integer(amount,0,1e6))return fail('保留金额无效。');
     b.auto.keep=amount;
    }else if(kind==='dismiss'){
     if(!b.staff)return fail('没有帮工可解聘。');
     b.staff--;b.duty=dutyOf(b.duty,b.staff);
    }else if(kind==='buyer'||kind==='stocker'){
     if(!b.duty[kind]&&front(b)<1)return fail('没有空闲的前台帮工，请先聘用。');
     b.duty={...b.duty,[kind]:!b.duty[kind]};
    }else if(kind==='upgrade'){
     if(b.level>=3)return fail('已达到最高等级。');
     const cost=b.level*d.upgrade;if(!spend(cost))return fail('个人钱包余额不足，未升级。');
     b.level++;b.invested=Math.min(1e9,b.invested+cost);
    }else{
     if(b.lastDay!==null&&b.lastDay>=s.day)return fail('今天已营业结算，明日可再次开店。');
     if(!b.stock)return fail('没有库存，请先进货。');
     if(!b.staff&&s.currentScene!==d.scene)return fail('没有帮工，请亲自前往经营街区开店。');
     const f=forecast(k,b,e,p);
     const err=settle(b,f,id,s.day);if(err)return fail(err);
    }
   }
   p.r4Enterprise87=all;
   return ok(kind==='open'?'今日营业完成，个人钱包已结算营业净收入。':kind==='auto'?(b.auto.on?'已开启自动经营，每天结束时自动补货和营业。':'已关闭自动经营。'):'经营操作已保存。');
  },'存档未写入，本次产业操作及钱包均未改变。');
 }
  function openAll(ctx,expectedDay){
   if(!ctx?.valid())return fail('角色或存档已切换。');
   const e=E(),s=e.state,id=ctx.id;
   if(!validDay(s.day)||expectedDay!==s.day)return fail('日期已变更，请重新打开经营面板。');
   const p=N().profile(id),all=read(p);
   return window.M3VenueInvites.saveAction(e,()=>{
    if(!ctx.valid())return fail('角色或存档已切换。');
    let opened=0,restocked=0,netTotal=0,spentTotal=0;
    for(const [k,b] of Object.entries(all)){
     if(b.lastDay!==null&&b.lastDay>=s.day)continue;
     const d=catalog[k];
     if(!b.staff&&s.currentScene!==d.scene)continue;
     const f0=forecast(k,b,e,p),ins=analysis(k,b,f0);
     if(ins.restock>0){
      const buyQty=Math.min(ins.restock,affordable(d,b,Math.max(0,N().balance(id,'personal')-f0.wages)));
      if(buyQty>0){
       const cost=goods(d,b,buyQty);
       if(N().pay(cost,id,{source:'personal',ledger:'enterprise_cost'})){
        b.stock+=buyQty;b.invested=Math.min(1e9,b.invested+cost);restocked+=buyQty;spentTotal+=cost;
       }
      }
     }
     if(!b.stock)continue;
     const f=forecast(k,b,e,p);
     const err=settle(b,f,id,s.day);
     if(!err){opened++;netTotal+=f.net;}
    }
    if(!opened)return fail('当前没有可直接营业的店铺（请检查库存、帮工或余额）。');
    p.r4Enterprise87=all;
    const netText=(netTotal>=0?'+':'−')+cash(Math.abs(netTotal));
    return ok('已一键营业 '+opened+' 家店'+(restocked?'（补货 '+restocked+' 件，花费 '+cash(spentTotal)+'）':'')+'，营业净入账 '+netText+'。');
   },'存档未写入，本次批量营业及钱包均未改变。');
  }
  function render(body,ui,selection){
   const ctx=context();if(!ctx.valid())return;
   const e=E(),s=e.state,p=N().profile(ctx.id),all=read(p);
   const chosen=keyOK(selection)?selection:Object.keys(catalog)[0],d=catalog[chosen],b=all[chosen],f=b?forecast(chosen,b,e,p):null,hold=reserve(all),insight=b?analysis(chosen,b,f):null,settled=b?.lastDay===s.day?b.rows.find(r=>r.day===s.day):null,plan=b?planning(chosen,b,e,p):null;
   const button=(kind,label,disabled=false,num)=>`<button type="button" class="btn-subtle" data-r487-action="${kind}" ${num?'data-qty="'+num+'"':''} ${disabled?'disabled':''}>${label}</button>`;
   const selectedDay=s.day;
   const openableCount=Object.entries(all).filter(([k,x])=>(x.lastDay===null||x.lastDay<s.day)&&(x.staff>0||s.currentScene===catalog[k].scene)).length;
   body.innerHTML=`<section class="r487-enterprise"><h3>个人产业 · ${ui.escapeAttr(N().actor().name)}</h3>
    <p>个人钱包 <strong>${cash(p.personalBalance)}</strong> · 已拥有 ${Object.keys(all).length}/3</p>
    <p class="item-desc">各产业每天营业一次，可以手动，也可以开启自动经营；不会借款。进货、聘用及升级需支付费用；营业按库存实际卖出，先预留工资，流水只记营业净收入。不开店当天不支付帮工工资。市集订单独立计入营业额。</p>
    <div class="a5e-top-actions"><button type="button" class="btn-subtle" data-r489-market>查看今日市集订单</button>${openableCount>=2?`<button type="button" class="btn-primary" data-r487-open-all>一键补货并营业 (${openableCount} 家)</button>`:''}</div>
    ${Object.keys(all).length>1?`<div class="a5e-overview" aria-label="各店今日情况">${Object.entries(all).map(([k,x])=>{const row=x.rows.find(r=>r.day===s.day);const tag=row?'已结算':x.stock?'待营业':'缺货';const cls=row?'is-done':x.stock?'is-ready':'is-low';return `<button type="button" class="a5e-ov-card${k===chosen?' is-active':''}" data-r487-select="${k}"><strong>${catalog[k].name}<em class="a5e-ov-tag ${cls}">${tag}</em></strong><span>${row?'净入账 '+cash(row.net):'库存 '+x.stock+'/'+catalog[k].capacity*x.level}${x.auto.on?' · 自动':''}</span></button>`;}).join('')}</div>`:''}
    <div class="r487-chips">${Object.entries(catalog).map(([k,x])=>`<button class="btn-subtle" type="button" data-r487-select="${k}" aria-pressed="${k===chosen}">${x.name}${all[k]?' ✓':''}</button>`).join('')}</div>
   <article class="r487-card"><h4>${d.name}</h4><p class="item-desc">街区：${ui.escapeAttr(GAME_CONFIG.SCENES[d.scene]?.shortName||d.scene)} · 进货 ${cash(d.unit)}/件${b?.duty.buyer?'（采购员八五折）':''} · 售价 ${cash(d.sale)}/件 · ${['上午','下午','晚上'][d.peak]}客流更好。</p>
   ${!b?`<p>购置费用 <strong>${cash(d.price)}</strong> · 初始库存0，无雇员</p>${button('buy','购买产业 '+cash(d.price),p.personalBalance<d.price)}`:
   `<div class="r491-identity"><strong>${d.name} · ${settled?'今日已结算':'尚未营业'}</strong><progress value="${b.stock}" max="${d.capacity*b.level}" aria-label="库存占用"></progress><small>库存 ${b.stock}/${d.capacity*b.level} · 参考库存成本 ${cash(insight.stockValue)}</small></div><div class="r487-metrics"><div>等级 <strong>${b.level}/3</strong></div><div>库存 <strong>${b.stock}/${d.capacity*b.level}</strong></div><div>帮工 <strong>${b.staff}/3</strong></div></div>
   <div class="r491-insight"><h4>${settled?'今日经营结算':'营业预测'}</h4><div class="r487-metrics"><div>${settled?'实际售出':'预计需求'}<strong>${settled?settled.sales:f.demand}件</strong></div><div>${settled?'实收营业额':'当前库存可卖'}<strong>${settled?cash(settled.revenue):f.sales+'件'}</strong></div><div>工资<strong>${cash(settled?settled.wages:f.wages)}</strong></div><div>营业净入账<strong>${cash(settled?settled.net:f.net)}</strong></div><div>参考售出货品成本<strong>${cash(settled?goods(d,b,settled.sales):insight.costOfGoods)}</strong></div><div>参考经营利润<strong>${cash(settled?settled.net-goods(d,b,settled.sales):insight.margin)}</strong></div></div><small>参考利润包含货品进价，仅帮助判断经营效益，进货时已扣费，营业时不重复扣费。${settled?'':f.wages?' 按目前帮工工资，至少卖出 '+insight.breakEven+' 件可覆盖工资与对应进价。':' 当前没有帮工工资，每售出一件即可获得单件毛利。'}</small><small>累计现金净额 ${cash(b.gross-b.wages-b.invested)}</small></div>
   <section class="a5e-auto${b.auto.on?' is-on':''}"><header><div><strong>自动经营</strong><small>${b.auto.on?'已开启 · 今天没手动营业的话，过夜前自动补货并营业':b.staff?'开启后每天自动补货并营业':'需要至少一名帮工才能开启'}</small></div><button type="button" class="${b.auto.on?'btn-subtle':'btn-primary'}" data-r487-action="auto" aria-pressed="${b.auto.on}" ${!b.auto.on&&!b.staff?'disabled':''}>${b.auto.on?'关闭':'开启'}</button></header>
   <label>钱包至少保留<select data-a5e-keep>${[...new Set([0,500,2000,5000,20000,b.auto.keep])].sort((x,y)=>x-y).map(x=>`<option value="${x}" ${x===b.auto.keep?'selected':''}>${cash(x)}</option>`).join('')}</select></label>
   <small>${hold>b.auto.keep?'几家店共用一个钱包，现在按最高的 '+cash(hold)+' 保留。':''}补货不会动用保留的钱；预计亏本就不开门。自动经营没有高峰客流，手动在${['上午','下午','晚上'][d.peak]}营业赚得更多。</small>
   ${b.auto.day?`<small class="a5e-last">第 ${b.auto.day} 天：${ui.escapeAttr(b.auto.note)}</small>`:''}</section>
   <p class="item-desc">累计营业额 ${cash(b.gross)} · 工资 ${cash(b.wages)} · 购置/进货/招聘/升级 ${cash(b.invested)}。现金净额包含前期投入，不等于库存估值。</p>
   ${!settled?`<details class="r492-plan" data-r492-periods><summary>比较三个营业时段</summary><p class="item-desc">使用当前库存、街区熟悉度和今日天气推算。不消耗时间，不自动营业；已过去的时段仅供参考。</p><div class="r492-times">${plan.times.map(t=>`<article class="${t.period===s.period?'is-now':''}"><small>${['上午','下午','晚上'][t.period]}${t.period===s.period?' · 当前':t.period<s.period?' · 已过':t.period===d.peak?' · 高峰':''}</small><strong>${t.sales} 件</strong><span>净入账 ${cash(t.net)}</span><span>参考利润 ${cash(t.margin)}</span><small>需求 ${t.demand} 件</small></article>`).join('')}</div></details>`:''}
   <h4>库存 · ${d.supply}</h4>${!settled&&insight.restock>0?`<div class="r491-insight"><strong>本时段建议补货 ${insight.restock} 件</strong><small>依据当前客流及剩余库存，预计支出 ${cash(insight.restockCost)}；不会自动购买。</small><button type="button" class="btn-subtle" data-r491-restock ${p.personalBalance<insight.restockCost?'disabled':''}>按建议补货 ${cash(insight.restockCost)}</button></div>`:''}<div class="r487-chips">${[10,20,40].map(n=>button('supply','进货 '+n+' · '+cash(goods(d,b,n)),b.stock+n>d.capacity*b.level||p.personalBalance<goods(d,b,n),n)).join('')}</div>
   <details class="r492-plan" data-r492-custom><summary>自定义进货数量</summary><p class="item-desc">库存剩余空间 ${plan.space} 件 · 当前最多可买 ${plan.max} 件（单笔最多100）。若为日常预算和当前帮工工资预留资金，建议最多 ${plan.prudent} 件。预留只作提示，不锁定钱包。</p>
   <label for="r492-qty">进货件数</label><div class="r492-qty"><button type="button" class="btn-subtle" data-r492-minus aria-label="减少一件">−</button><input id="r492-qty" type="number" min="1" max="${Math.max(1,plan.max)}" step="1" value="${plan.max?Math.min(plan.max,Math.max(1,insight.restock)):0}" ${plan.max?'':'disabled'}><button type="button" class="btn-subtle" data-r492-plus aria-label="增加一件">+</button></div>
   <div class="r492-qty-presets"><button type="button" class="btn-subtle" data-r492-set="${plan.prudent}" ${plan.prudent?'':'disabled'}>预留预算后</button><button type="button" class="btn-subtle" data-r492-set="${plan.max}" ${plan.max?'':'disabled'}>可买上限</button></div>
   <div class="r492-quote" data-r492-quote aria-live="polite"></div><button type="button" class="btn-primary" data-r492-procure ${plan.max?'':'disabled'}>确认购买</button></details>
   <h4>员工与升级</h4><p class="item-desc">帮工每人每日营业工资 ${cash(d.wage)}；至少1名帮工才可远程营业。默认都在前台，每人增加9件需求。升级提升库存容量与客流。</p>
   <div class="r487-chips">${button('hire','聘用 '+cash(d.hire),b.staff===3||p.personalBalance<d.hire)}${button('dismiss','解聘一人',!b.staff)}${button('upgrade','升级 '+cash(b.level*d.upgrade),b.level===3||p.personalBalance<b.level*d.upgrade)}</div>
   <div class="a5e-duty" role="group" aria-label="帮工分工"><p class="item-desc">前台 ${front(b)} 人 · 可以调一人去采购，一人去理货，工资不变。</p>
   ${[['buyer','采购员','进货八五折，手动和自动都算'],['stocker','理货员','过夜前备好明天高峰的货，不动用保留的钱']].map(([id,name,text])=>`<button type="button" data-r487-action="${id}" aria-pressed="${b.duty[id]}" ${!b.duty[id]&&front(b)<1?'disabled':''}><strong>${name} · ${b.duty[id]?'在岗':'未安排'}</strong><small>${text}</small></button>`).join('')}
   ${b.duty.stocker&&b.prepDay?`<small>第 ${b.prepDay} 天：${ui.escapeAttr(b.prepNote)}</small>`:''}</div>
   <h4>营业</h4>${s.currentScene!==d.scene?'<button type="button" class="btn-subtle" data-r487-travel>前往经营街区</button>':''}<p class="item-desc">${b.lastDay>=s.day?'今天已结算':!b.stock?'无库存，请先进货':p.personalBalance<f.wages?'余额不足以支付工资':!b.staff&&s.currentScene!==d.scene?'无帮工，需亲自前往经营街区':'按当前客流进行一次营业'}</p>
   ${button('open','营业并结算',!b.stock||b.lastDay>=s.day||p.personalBalance<f.wages||!b.staff&&s.currentScene!==d.scene)}
   <p class="item-desc">市集订单累计收入 ${cash(b.wholesale||0)}</p><details><summary>最近营业记录（最多60日）</summary>${b.rows.map(r=>`<div class="r487-row">第 ${r.day} 天 · 售出 ${r.sales} 件 · 营业额 ${cash(r.revenue)} · 工资 ${cash(r.wages)} · 净入账 ${cash(r.net)}</div>`).join('')||'<p class="item-desc">尚未营业。</p>'}</details>`}</article></section>`;
  body.querySelector('[data-r489-market]')?.addEventListener('click',()=>{if(body.isConnected&&ctx.valid())window.M3Desk.open('week');});
  const travel=body.querySelector('[data-r487-travel]');if(travel)travel.onclick=()=>{
   if(!body.isConnected||!ctx.valid())return;
   const r=window.N2Town.travel(d.scene);
   if(!r.ok)return ui.toast(r.msg,'warn');
   window.M3Desk.open('enterprise');const next=document.querySelector('#m3Board [data-content]');if(next)render(next,ui,chosen);
  };
  body.querySelector('[data-r491-restock]')?.addEventListener('click',()=>{
   if(!body.isConnected||!ctx.valid())return;
   const current=read(p)[chosen],now=current?analysis(chosen,current,forecast(chosen,current,e,p)):null;
   if(s.day!==selectedDay||!now||now.restock!==insight.restock||now.restockCost!==insight.restockCost){ui.toast('库存或客流已变化，请重新确认补货。','warn');render(body,ui,chosen);return;}
   const r=action(ctx,chosen,'supply',now.restock,selectedDay);ui.toast(r.msg,r.ok?'jade':'warn');render(body,ui,chosen);
  });
  const qtyInput=body.querySelector('#r492-qty'),procure=body.querySelector('[data-r492-procure]');
  if(qtyInput&&procure){
   const quote=body.querySelector('[data-r492-quote]');
   const quantity=()=>qtyInput.valueAsNumber;
   const paint=()=>{const n=quantity(),valid=integer(n,1,plan.max),cost=valid?goods(d,b,n):0,left=p.personalBalance-cost;procure.disabled=!valid;procure.textContent=valid?'确认购买 '+cash(cost):'请输入有效件数';
    quote.textContent=valid?'购买后库存 '+(b.stock+n)+'/'+plan.capacity+' · 个人钱包 '+cash(left)+(left<plan.wage+plan.daily?' · 低于建议预留资金':''):'未达到购买条件。';};
   const set=n=>{if(plan.max>0){qtyInput.value=String(Math.max(1,Math.min(plan.max,n||1)));paint();}};
   qtyInput.oninput=paint;body.querySelector('[data-r492-minus]').onclick=()=>set(quantity()-1);body.querySelector('[data-r492-plus]').onclick=()=>set(quantity()+1);
   body.querySelectorAll('[data-r492-set]').forEach(btn=>btn.onclick=()=>set(Number(btn.dataset.r492Set)));
   procure.onclick=()=>{
    if(!body.isConnected||!ctx.valid())return;
    const current=read(p)[chosen],n=quantity(),now=current?planning(chosen,current,e,p):null;
    if(!now||s.day!==selectedDay||current.stock!==b.stock||current.level!==b.level||!integer(n,1,now.max)){ui.toast('日期、库存或余额已变化，请重新确认。','warn');render(body,ui,chosen);return;}
    const result=action(ctx,chosen,'supply',n,selectedDay);ui.toast(result.msg,result.ok?'jade':'warn');if(result.ok)render(body,ui,chosen);
   };paint();
  }
  for(const btn of body.querySelectorAll('[data-r487-select]'))btn.onclick=()=>{if(body.isConnected&&ctx.valid())render(body,ui,btn.dataset.r487Select);};
  const keep=body.querySelector('[data-a5e-keep]');if(keep)keep.onchange=()=>{
   if(!body.isConnected||!ctx.valid())return;
   const r=action(ctx,chosen,'keep',Number(keep.value),selectedDay);ui.toast(r.msg,r.ok?'ok':'warn');render(body,ui,chosen);
  };
  body.querySelector('[data-r487-open-all]')?.addEventListener('click',()=>{
   if(!body.isConnected||!ctx.valid())return;
   const r=openAll(ctx,selectedDay);
   ui.toast(r.msg,r.ok?'jade':'warn');
   if(r.ok||s.day!==selectedDay){ui.renderAll();render(body,ui,chosen);}
  });
  for(const btn of body.querySelectorAll('[data-r487-action]'))btn.onclick=()=>{
   if(!body.isConnected||!ctx.valid())return;
   const kind=btn.dataset.r487Action,qty=Number(btn.dataset.qty),r=action(ctx,chosen,kind,qty,selectedDay);
   ui.toast(r.msg,r.ok?'ok':'warn');if(r.ok||s.day!==selectedDay)render(body,ui,chosen);
  };
 }
 window.R4Enterprise={catalog,read,reserve,goods,front,forecast,analysis,planning,context,action,openAll,autoDay,render};
})();
