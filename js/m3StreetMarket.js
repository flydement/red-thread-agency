'use strict';
// Personal, optional market activities. Nothing advances the clock implicitly.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
 const key='streetMarket384',slot=()=>S().day*3+S().period;
 const cards={
  morning_alley:['早市进货','按预算配两种鲜货，晚上可带去夜市卖。'],
  nightmarket:['夜市摆摊','看天气和客流，挑售卖方式；没进货也能帮摊。'],
  station:['车站寄送','选急单或慢单，自己把货送到收货街景。'],
  creative_park:['文创小印铺','分配四张版纸，在定单与零售之间取舍。']
 };
 const vendors={
  grain:{name:'米糕',prices:[24,32,27,22],demand:[3,1,2,3]},
  fruit:{name:'水果杯',prices:[29,23,36,28],demand:[1,3,3,2]}
 };
 const shifts=['上午','下午','晚上'];
 const week=()=>Math.abs(S().day)%4;
 const weather=()=>E().getCurrentWeather().name;
 const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const money=n=>'¥'+n.toLocaleString('zh-CN');
 const name=id=>window.GAME_CONFIG.SCENES[id]?.shortName||id;
 const pstate=id=>S().n2?.profiles?.['p:'+id];
 const read=id=>pstate(id)?.[key]||{};
 const batches=(m,k)=>(Array.isArray(m.stock?.[k])?m.stock[k]:[])
   .filter(b=>int(b?.n,6)&&b.n>0&&Number.isSafeInteger(b.day)&&b.day>=S().day-1&&b.day<=S().day)
   .sort((a,b)=>a.day-b.day).slice(0,2);
 const stock=m=>Object.fromEntries(Object.keys(vendors).map(k=>[k,batches(m,k).reduce((n,b)=>Math.min(6,n+b.n),0)]));
 const consume=(lots,count)=>lots.map(b=>{
   const sold=Math.min(b.n,count);count-=sold;return {...b,n:b.n-sold};
 }).filter(b=>b.n>0);
 const stallDemand=(k,type,rain)=>{
   const d=vendors[k].demand[week()];
   return type==='street'?Math.max(1,d+(rain?-1:1)):Math.min(3,d+(rain?1:0));
 };
 const destination=m=>['nightmarket','creative_park'].includes(m.delivery?.target)&&Number.isSafeInteger(m.delivery.until)&&m.delivery.until>=slot()?m.delivery:null;
 const show=id=>Object.hasOwn(cards,id);
 function pending(id){
  const d=N().actor()?.id===id&&destination(read(id));
  if(!d)return null;
  return {target:d.target,title:'待交付 · '+name(d.target),note:'最晚第 '+Math.floor(d.until/3)+' 天'+shifts[d.until%3]+'结束前'};
 }
 const cashQuote=(label,info,cost,gross,stamina,familiar,apply)=>({label,info,cost,gross,stamina,familiar,apply});
 function offers(scene,id){
  const m=read(id),s=S(),day=s.day,fresh=stock(m),rows=[];
  const rain=s.weather==='rainy',weatherLabel=weather();
  const delivery=destination(m);
  if(delivery?.target===scene){
   const urgent=delivery.type==='express',reward=urgent?290:190;
   rows.push(['deliver',cashQuote('交付车站包裹','在约定街景交货，不用等到下一时段。',0,reward,5,5,out=>{out.delivery=null;})]);
  }
  if(scene==='morning_alley'&&s.period===0&&m.buyDay!==day){
   for(const [id,g,f] of [['buy-grain',4,0],['buy-mix',2,2],['buy-fruit',0,4],['buy-trial',1,1]]){
    if(fresh.grain+g>6||fresh.fruit+f>6)continue;
    const cost=g*vendors.grain.prices[week()]+f*vendors.fruit.prices[week()];
    rows.push([id,cashQuote('进货 '+[g&&'米糕×'+g,f&&'水果杯×'+f].filter(Boolean).join('、'),'库存可留到次日。在夜市选择摊位售卖。',cost,0,g+f,2,
     out=>{out.buyDay=day;out.stock={grain:[...batches(m,'grain'),...(g?[{n:g,day}]:[])],fruit:[...batches(m,'fruit'),...(f?[{n:f,day}]:[])]};})]);
   }
  }
  if(scene==='nightmarket'&&s.period===2&&m.sellDay!==day){
   if(!fresh.grain&&!fresh.fruit)
    rows.push(['help',cashQuote('替摊主跑一趟','没有库存也能赚工钱；会用掉今晚的摊位机会。',0,rain?86:68,8,3,out=>{out.sellDay=day;})]);
   for(const [which,label,stamina,fee] of [['street','沿江散客摊',12,0],['canopy','棚下熟客桌',8,16]]){
    const caps=Object.fromEntries(Object.keys(vendors).map(k=>[k,stallDemand(k,which,rain)]));
    const g=Math.min(fresh.grain,caps.grain),f=Math.min(fresh.fruit,caps.fruit);
    if(!g&&!f)continue;
    const prices=which==='street'?[58,72]:[52,62];
    rows.push(['sell-'+which,cashQuote(label,weatherLabel+' · 卖出米糕 '+g+' 份、水果杯 '+f+' 份；没卖完的留在库存。',
     fee,g*prices[0]+f*prices[1],stamina,which==='street'?3:5,out=>{
      out.sellDay=day;out.stock={grain:consume(batches(m,'grain'),g),fruit:consume(batches(m,'fruit'),f)};
     })]);
   }
  }
  if(scene==='station'&&!delivery&&m.shipDay!==day){
   if(s.period<2)
    rows.push(['express',cashQuote('接夜市加急件','今晚结束前送到滨江夜市，送达共得 ¥290。',0,0,8,2,
      out=>{out.shipDay=day;out.delivery={type:'express',target:'nightmarket',until:day*3+2};})]);
   rows.push(['regular',cashQuote('接文创补货件','明天结束前送到文创市集，送达共得 ¥190。',0,0,4,2,
     out=>{out.shipDay=day;out.delivery={type:'regular',target:'creative_park',until:(day+1)*3+2};})]);
  }
  if(scene==='creative_park'&&s.period>0&&m.printDay!==day){
   const demand=[1,3,2,4][week()],walkups=rain?3:week()===1?1:2;
   for(const orders of [0,1,2,3,4]){
    const retail=4-orders,filled=Math.min(orders,demand),sold=Math.min(retail,walkups);
    rows.push(['print-'+orders,cashQuote('定单 '+orders+' 张 / 零售 '+retail+' 张',
     '交付定单 '+filled+' 张、售出散客 '+sold+' 张。定单每张 ¥45，散客每张 ¥65，未售不计。',32,filled*45+sold*65,9,2+filled,
     out=>{out.printDay=day;})]);
   }
  }
  return rows;
 }
 function reason(id,q){
  if(N().getEnergy(id)<=0||N().getEnergy(id)<N().energyCost(id,q.stamina).cost)return '精力不够。';
  const balance=N().balance(id,'personal');
  if(balance<q.cost)return '个人钱包不足。';
  if(balance-q.cost+q.gross>1e9)return '个人钱包空间不足。';
  return '';
 }
 function settle(scene,id,choice,quotedSlot){
  const model=N(),s=S();
  if(!show(scene)||!id||model.actor()?.id!==id||s.currentScene!==scene||slot()!==quotedSlot)return {ok:false,msg:'人物、街景或时段已变动，请重新查看报价。'};
  const q=offers(scene,id).find(([k])=>k===choice)?.[1];
  if(!q)return {ok:false,msg:'这笔机会已结束，请重新查看菜单。'};
  const block=reason(id,q);
  if(block)return {ok:false,msg:block+' 未结算。'};
  const p=model.profile(id),m=read(id),changed={...m},oldHoods=p.neighborhoods;
  const local=oldHoods?.[scene]||{};
  const before=Math.max(0,Math.min(100,Number(local.familiarity)||0)),after=Math.min(100,before+q.familiar);
  const fields=['personalBalance','energy','staminaReserve347',key,'neighborhoods'];
  const beforeFields=fields.map(k=>[k,Object.hasOwn(p,k),p[k]]);
  q.apply(changed);
  p.personalBalance=p.personalBalance-q.cost+q.gross;
  const energy=model.spendEnergy(id,q.stamina,'街市委托');
  p[key]=changed;
  p.neighborhoods={...oldHoods,[scene]:{favor:0,...local,familiarity:after}};
  if(!model.save()){
   for(const [k,exists,v] of beforeFields){if(exists)p[k]=v;else delete p[k];}
   return {ok:false,msg:'存档未写入。钱包、精力和进度均未变动。'};
  }
  const net=q.gross-q.cost;
  return {ok:true,msg:q.label+' 已完成。'+(net?' 个人钱包 '+(net>0?'+':'−')+money(Math.abs(net))+'。':'')+
   ' '+energy.note+(after>before?' · 本地熟悉度 +'+(after-before):'')};
 }
 function advice(scene,m){
  const day=S().day,k=week(),f=stock(m),d=destination(m);
  const delivery=d?' 车站包裹：送往'+name(d.target)+'，最晚第 '+Math.floor(d.until/3)+' 天'+shifts[d.until%3]+'结束前。':
    m.delivery?' 上一单已过期，无罚款。':'';
  const texts={
   morning_alley:['今日进价：米糕 '+money(vendors.grain.prices[k])+' / 水果杯 '+money(vendors.fruit.prices[k])+'。按当前天气，今晚沿江摊预计可卖米糕 '+stallDemand('grain','street',S().weather==='rainy')+'、水果杯 '+stallDemand('fruit','street',S().weather==='rainy')+' 份。','只在上午进货。','今天已进货。',m.buyDay],
   nightmarket:['今日天气：'+weather()+'。沿江散客售价高，细雨时棚下更稳。','晚上开摊。','今晚已结过摊位。',m.sellDay],
   station:['领件不收押金。要亲自去收货地点，跨天请留意截单时间。','','今天已领取一件。',m.shipDay],
   creative_park:['定单需求 '+[1,3,2,4][k]+' 张，散客预计 '+(S().weather==='rainy'?3:k===1?1:2)+' 张；每次用四张纸。','下午和晚上开放印刷。','今天已完成一批。',m.printDay]
  };
  const [line,hours,done,last]=texts[scene];
  return line+' '+hours+(last===day?' '+done:'')+' 库存：米糕 '+f.grain+' · 水果杯 '+f.fruit+'。'+delivery;
 }
 function open(ui,back,msg=''){
  const id=N().actor()?.id,scene=S().currentScene,game=S(),now=slot(),esc=ui.escapeAttr;
  if(!id||!show(scene))return;
  const [title]=cards[scene],m=read(id),list=offers(scene,id);
  ui.openModal(`<section id="m384StreetMarket" class="relationship-desk">
   <header class="m384-market-head"><h2 class="section-heading">${esc(title)}</h2><button type="button" class="btn-subtle" data-m384-close>返回负责人</button></header>
   <p class="item-desc">第 ${game.day} 天 · ${shifts[game.period]} · 本人钱包 ${money(N().balance(id,'personal'))} · 精力 ${N().getEnergy(id)}</p>
   <p class="county-plan">${esc(advice(scene,m))}</p>
   <p class="n2-feedback" role="status">${esc(msg)}</p>
   <div class="m384-market-options">${list.map(([k,q])=>{
    const block=reason(id,q),energy=N().energyCost(id,q.stamina).cost;
    return `<article><strong>${esc(q.label)}</strong><small>${esc(q.info)}</small><small>${esc((q.cost?'支出 '+money(q.cost)+' · ':'')+
     (q.gross?'收款 '+money(q.gross)+' · ':'')+'精力 −'+energy+' · 本地熟悉 +'+q.familiar)}</small><button type="button" class="btn-jade" data-m384-action="${k}" ${block?'disabled':''}>${esc(block||'确认操作')}</button></article>`;
   }).join('')||'<p class="item-desc">这个时段暂无新交易，可返回参与街景的其他活动。</p>'}</div></section>`,'n2-dialogue-sheet');
  const root=document.getElementById('m384StreetMarket');
  root.querySelector('[data-m384-close]').onclick=()=>{if(N().actor()?.id===id&&S().currentScene===scene&&S()===game)back();else ui.closeModal();};
  root.querySelectorAll('[data-m384-action]').forEach(b=>b.onclick=()=>{
   if(S()!==game||N().actor()?.id!==id||S().currentScene!==scene||!root.isConnected)return ui.closeModal();
   const result=settle(scene,id,b.dataset.m384Action,now);
   if(result.ok)ui.renderAll?.();
   open(ui,back,result.msg);
   document.querySelector('#m384StreetMarket [role="status"]')?.scrollIntoView({block:'nearest'});
  });
 }
 window.M3StreetMarket=Object.freeze({cards,open,settle,pending});
})();
