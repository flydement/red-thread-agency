'use strict';
// Owner-selected personal housing only. Rent is prepaid, never auto-renewed or financed.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2;
 const homes={
   room:{name:'独立单间',desc:'基础家具、独立休息空间',rent:210,buy:320000,comfort:12,energy:4},
   apartment:{name:'两居公寓',desc:'独立客厅和厨房，适合家庭日常生活',rent:420,buy:980000,comfort:26,energy:8},
   courtyard:{name:'小院住宅',desc:'宽敞起居区与独立庭院',rent:700,buy:2200000,comfort:42,energy:12}
 };
 // A home records what it cost. Homes bought before A5.34 have no record and count at the price of that time.
 const oldPrice={room:6500,apartment:18000,courtyard:42000};
 const tradeIn=h=>Math.floor(h.paid*.6);
 const furnitureCategories=[
   {id:'living',name:'起居寝卧'},
   {id:'dining',name:'厨卫生活'},
   {id:'leisure',name:'书房雅趣'}
 ];
 const furniture={
   bed:{name:'舒适床具',cat:'living',desc:'改善睡眠与休息',price:500,comfort:8,energy:5},
   sofa:{name:'客厅沙发',cat:'living',desc:'提升日常休息品质',price:800,comfort:10,energy:3},
   wardrobe:{name:'实木衣帽间',cat:'living',desc:'衣物收纳与换装搭配更从容',price:900,comfort:9,energy:2},
   kitchen:{name:'厨房设备',cat:'dining',desc:'更加便捷的居家生活',price:1200,comfort:12,energy:4},
   bath:{name:'暖水浴缸',cat:'dining',desc:'睡前泡澡放松解乏、保持清爽',price:1100,comfort:11,energy:4},
   teaBar:{name:'居家茶台',cat:'dining',desc:'随时煮茶静心、款待邻里',price:700,comfort:7,energy:2},
   study:{name:'书桌书架',cat:'leisure',desc:'灯下阅读记账、沉淀生活技能',price:850,comfort:8,energy:2},
   audio:{name:'黑胶唱片机',cat:'leisure',desc:'营造居家氛围、伴侣夜谈更有情调',price:1000,comfort:10,energy:3}
 };
 const maxLevel=3,maxTotalLevels=Object.keys(furniture).length*maxLevel,day=()=>E().state.day,money=n=>'¥'+Number(n||0).toLocaleString('zh-CN');
 const prefGet=(k,fb)=>{try{const v=localStorage.getItem(k);return v===null?fb:v;}catch{return fb;}};
 const prefSet=(k,v)=>{try{localStorage.setItem(k,String(v));}catch{}};
 let selectedFurnitureCat='all',furnitureFoldOpen=prefGet('a5.housing.furnitureOpen','0')==='1';
 const fail=msg=>({ok:false,msg});
 const validDay=v=>Number.isSafeInteger(v)&&v>=1;
 function read(p){
   const r=p?.r4Housing88;
   if(!r||!Object.hasOwn(homes,r.home)||!['rent','own'].includes(r.mode)||!validDay(r.start)||r.mode==='rent'&&(!validDay(r.until)||r.until<=r.start))return null;
   const decor=window.A5Home?.cleanDecor(r.decor,r.home);
   return {...(decor?{decor}:{}),home:r.home,mode:r.mode,start:r.start,until:r.mode==='rent'?r.until:null,
      paid:r.mode==='own'?(Number.isSafeInteger(r.paid)&&r.paid>0&&r.paid<=homes[r.home].buy?r.paid:oldPrice[r.home]):0,
      upgrades:Object.fromEntries(Object.keys(furniture).map(k=>[k,Number.isInteger(r.upgrades?.[k])?Math.min(maxLevel,Math.max(0,r.upgrades[k])):0])),
      lastRecovery:validDay(r.lastRecovery)?r.lastRecovery:0};
 }
 // The final paid rental night grants recovery when the next day starts.
 function active(p,t=day()){const h=read(p);return !!h&&t>=h.start&&(h.mode==='own'||t<h.until);}
 function benefits(h){
   if(!h)return {comfort:0,energy:0};
   const base=homes[h.home];
   return {comfort:base.comfort+Object.entries(h.upgrades).reduce((n,[k,l])=>n+furniture[k].comfort*l,0),
      energy:base.energy+Object.entries(h.upgrades).reduce((n,[k,l])=>n+furniture[k].energy*l,0)};
 }
 function recoverDay(e){
   const s=e?.state;if(!validDay(s?.day)||s.day<=1)return;
   let available;
   for(const [key,p] of Object.entries(s.n2?.profiles||{})){
     if(p)window.A5Rental?.settle(p,s.day);
     if(!p||!active(p,s.day-1))continue;
     const h=read(p);if(h.lastRecovery>=s.day)continue;
     available ||= new Set((N().people?.()||[]).map(x=>'p:'+x.id));
     // Do not heal exhaustion, severe conditions, or any health value; only
     // augment already-valid ordinary base energy recovery after existing daily recovery.
     if(!available.has(key)){p.r4Housing88={...h,lastRecovery:s.day};continue;}
     if(Number.isFinite(p.energy)&&p.energy>0&&p.energyDay===s.day)p.energy=Math.min(100,p.energy+benefits(h).energy+(window.A5Home?.nightEnergy(h,s.day-1)||0));
     const decor=window.A5Home?.settle(p,h,s.day,key.slice(2));
     p.r4Housing88={...h,...(decor?{decor}:{}),lastRecovery:s.day};
   }
 }
 function action(id,kind,key){
   const e=E(),s=e.state,a=N().actor();
   if(!a||N().selectedId()!==id||a.id!==id||!validDay(s.day)||!N().playable(a))return fail('当前角色不可用，请重新打开住所。');
   const p=N().profile(id),h=read(p),on=active(p,s.day);
   if(!['rent','buy','upgrade','upgradeAll','leave'].includes(kind))return fail('无效的住所操作。');
   const budget=window.R4LivingBudget?.read(p);
   if(['rent','buy'].includes(kind)&&budget?.enabled&&budget.costs.housing>0)return fail('请先将生活预算的住房支出设为 0，避免重复扣费。');
   if(kind==='leave'){
     if(!h||h.mode!=='rent')return fail('仅租住房可以提前退租，费用不退。');
     return window.M3VenueInvites.saveAction(e,()=>{delete p.r4Housing88;return {ok:true,msg:'已退租，剩余租金与升级不退款。'};},'保存失败，原住所未变。');
   }
   if(kind==='upgradeAll'){
     if(!h||!on)return fail('需有有效住所才能添置家具。');
     const nextUp={...h.upgrades};
     let budgetLeft=p.personalBalance,spent=0,steps=0;
     while(true){
       const cands=Object.entries(furniture).filter(([k])=>(nextUp[k]||0)<maxLevel)
         .map(([k,v])=>({k,cost:v.price*((nextUp[k]||0)+1)})).sort((a,b)=>a.cost-b.cost);
       if(!cands.length||cands[0].cost>budgetLeft)break;
       budgetLeft-=cands[0].cost;spent+=cands[0].cost;nextUp[cands[0].k]=(nextUp[cands[0].k]||0)+1;steps++;
     }
     if(!steps)return fail('当前余额不足以升级任意未满级家具，或全部家具已满级。');
     return window.M3VenueInvites.saveAction(e,()=>{
       if(!N().pay(spent,id,{source:'personal',ledger:'housing'}))return fail('支付失败。');
       p.r4Housing88={...h,upgrades:nextUp};
       return {ok:true,msg:'已一键升级 '+steps+' 级家具，共支出 '+money(spent)+'。'};
     },'保存失败，金额与家具均未变动。');
   }
   if(kind==='upgrade'){
     if(!h||!on||!Object.hasOwn(furniture,key))return fail('需有有效住所才能添置家具。');
     const level=h.upgrades[key],cost=furniture[key].price*(level+1);
     if(level>=maxLevel)return fail('该家具已满级。');
     if(p.personalBalance<cost)return fail('个人钱包余额不足。');
     return window.M3VenueInvites.saveProfile(e,p,()=>{
       if(!N().pay(cost,id,{source:'personal',ledger:'housing'}))return fail('支付失败。');
       p.r4Housing88={...h,upgrades:{...h.upgrades,[key]:level+1}};
       return {ok:true,msg:'家具升级成功。'};
     },'保存失败，金额与家具均未变动。');
   }
   if(!Object.hasOwn(homes,key))return fail('无效的住房选择。');
   if(h?.mode==='own'&&(kind!=='buy'||homes[key].buy<=homes[h.home].buy))return fail('永久住房只可置换至更高档住房，不支持现金出售。');
   if(on&&h?.mode==='rent'&&h.home!==key)return fail('当前租期仍有效，需先明确退租才能更换。');
   const home=homes[key],exchange=h?.mode==='own',cost=kind==='rent'?home.rent:home.buy-(exchange?tradeIn(h):0);
   if(p.personalBalance<cost)return fail('个人钱包余额不足。');
   return window.M3VenueInvites.saveAction(e,()=>{
     if(!N().pay(cost,id,{source:'personal',ledger:'housing'}))return fail('支付失败。');
     // Renewal or purchase of the same dwelling keeps furniture; a move starts anew.
     const keep=h?.home===key||exchange;
     p.r4Housing88={home:key,mode:kind==='rent'?'rent':'own',start:on?h.start:s.day,...(kind==='buy'?{paid:home.buy}:{}),
       until:kind==='rent'?(on?h.until:s.day)+7:null,
       upgrades:keep?h.upgrades:Object.fromEntries(Object.keys(furniture).map(k=>[k,0])),
       ...(h?.home===key&&h.decor?{decor:h.decor}:{}),lastRecovery:keep?h.lastRecovery:0};
     return {ok:true,msg:kind==='rent'?'已预付7天租金，无自动续租。':'已购入永久住房。'};
   },'保存失败，个人钱包及住所均未变动。');
 }
let houseTab='home';
 function render(body,ui,note=''){
   if(!body||!N().actor())return;const a=N().actor(),s=E().state,id=a.id,p=N().profile(id),h=read(p),on=active(p,s.day),b=benefits(on?h:null);
   const budget=window.R4LivingBudget?.read(p),blocked=!!budget?.enabled&&budget.costs.housing>0;
   const renderedDay=s.day,valid=()=>body.isConnected&&E().state===s&&N().selectedId()===id&&s.day===renderedDay;
   const btn=(kind,key,label,disabled=false)=>'<button type="button" class="btn-subtle" data-r488-action="'+kind+'" data-r488-key="'+key+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
   const owned=Boolean(on&&h?.mode==='own');
   const canUpgradeHome=owned&&Object.values(homes).some(v=>v.buy>homes[h.home].buy);
   const marketSummary=owned
     ?`租赁与购房 · 已购「${homes[h.home].name}」（${canUpgradeHome?'展开可置换更高档':'已达最高档'}）`
     :'租赁与购房';
   const totalFurnitureLv=on?Object.values(h.upgrades).reduce((n,v)=>n+v,0):0;
   const activeCat=selectedFurnitureCat==='all'||furnitureCategories.some(c=>c.id===selectedFurnitureCat)?selectedFurnitureCat:'all';
   const catStats=catId=>{
     const keys=Object.keys(furniture).filter(k=>furniture[k].cat===catId);
     const cur=on?keys.reduce((n,k)=>n+(h.upgrades[k]||0),0):0;
     return `${cur}/${keys.length*maxLevel}`;
   };
   const renderFurnitureCard=([key,v])=>{
     const level=h?.upgrades[key]||0;
     return `<article><strong>${v.name} · ${level}/${maxLevel}</strong><small>${v.desc}</small><progress value="${level}" max="${maxLevel}" aria-label="家具等级"></progress><small>每级舒适度 +${v.comfort} · 夜间精力 +${v.energy}</small>${btn('upgrade',key,level>=maxLevel?'满级':'升级 '+money(v.price*(level+1)),!on||level>=maxLevel||p.personalBalance<v.price*(level+1))}</article>`;
   };
   const visibleCats=activeCat==='all'?furnitureCategories:furnitureCategories.filter(c=>c.id===activeCat);
   const furnitureSections=visibleCats.map(cat=>{
     const entries=Object.entries(furniture).filter(([,v])=>v.cat===cat.id);
     return `<div class="r488-fcat-group" data-r488-fcat-group="${cat.id}"><h5 class="r488-fcat-title">${cat.name} <span>${catStats(cat.id)}</span></h5><div class="r488-grid">${entries.map(renderFurnitureCard).join('')}</div></div>`;
   }).join('');
   const furnitureTabs=`<div class="r488-cat-tabs" role="tablist" aria-label="家具分类"><button type="button" class="btn-subtle" data-r488-fcat="all" aria-pressed="${activeCat==='all'}">全部 (${totalFurnitureLv}/${maxTotalLevels})</button>${furnitureCategories.map(cat=>`<button type="button" class="btn-subtle" data-r488-fcat="${cat.id}" aria-pressed="${activeCat===cat.id}">${cat.name} (${catStats(cat.id)})</button>`).join('')}</div>`;
   const comfortRank=c=>c>=120?'临江豪邸':c>=70?'惬意名宅':c>=30?'温馨雅居':'初安小窝';
   const bulkPlan=(()=>{
     if(!on)return {steps:0,spent:0};
     const sim={...h.upgrades};let bal=p.personalBalance,spent=0,steps=0;
     while(true){
       const cands=Object.entries(furniture).filter(([k])=>(sim[k]||0)<maxLevel)
         .map(([k,v])=>({k,cost:v.price*((sim[k]||0)+1)})).sort((a,b)=>a.cost-b.cost);
       if(!cands.length||cands[0].cost>bal)break;
       bal-=cands[0].cost;spent+=cands[0].cost;sim[cands[0].k]=(sim[cands[0].k]||0)+1;steps++;
     }
     return {steps,spent};
   })();
   const bulkBar=bulkPlan.steps?`<div class="county-choices"><button type="button" class="btn-primary" data-r488-bulk="${bulkPlan.steps}" data-r488-bulk-cost="${bulkPlan.spent}">一键升级全部可买家具（+${bulkPlan.steps} 级 · ${money(bulkPlan.spent)}）</button></div>`:'';
   const L=window.A5Look,tab=!on?'market':houseTab,homeParts=window.A5Home?.parts(ui,note)||{msg:'',home:'',decor:''};
   body.innerHTML=`<section class="r488-housing"><h3>我的住所 · ${ui.escapeAttr(a.name)}</h3>
   <div class="r488-current r491-identity"><strong>${on?homes[h.home].name:h?'租期结束':'暂无已配置住所'}</strong><span>${on?(h.mode==='own'?'永久拥有':'剩余 '+(h.until-s.day)+' 天')+' · '+comfortRank(b.comfort):'不改变原存档状态或原有生活恢复'}</span><div class="r491-summary"><div><small>舒适度</small><b>${b.comfort}</b></div><div><small>夜间额外精力</small><b>+${b.energy+(on&&window.A5Home?.nightEnergy(h,s.day)||0)}</b></div><div><small>家具等级合计</small><b>${totalFurnitureLv}/${maxTotalLevels}</b></div></div><small>基础精力上限100，不治疗损伤或恢复耗尽状态。${on&&h.mode==='rent'?' 租期至第 '+(h.until-1)+' 天，续租7天 '+money(homes[h.home].rent)+'，不会自动扣费。':''}</small>${h?.mode==='rent'&&on?btn('leave','', '提前退租（不退款）'):''}</div>
   ${blocked?'<p class="r488-warn">已开启生活预算的住房支出。请先设为 0，避免重复扣费。</p><button class="btn-subtle" data-r488-budget>去生活预算</button>':'<p class="item-desc">已配置住所时，生活预算的住房项须为0；交通和饮食预算照常运行。</p>'}
   ${homeParts.msg}${L.tabs([['home','在家'],['decor','装修家具'],['market','买房出租']],tab)}
   ${L.pane('home',tab,homeParts.home)}
   ${L.pane('decor',tab,homeParts.decor+`<details class="r488-fold" id="r488FurnitureFold" ${furnitureFoldOpen?'open':''}><summary>添置家具 · ${totalFurnitureLv}/${maxTotalLevels}（${totalFurnitureLv>=maxTotalLevels?'已全部满级，展开查看':on?'点击展开选购与升级':'需先租住或购房'}）</summary><div class="r488-furniture-body">${bulkBar}${furnitureTabs}${furnitureSections}</div></details>`)}
   ${L.pane('market',tab,`<p class="item-desc">个人钱包 · ${money(p.personalBalance)}。租住一次预付 7 天，不自动续租或借款；买房一次付款永久拥有，向更高档住房置换时按当时买入价的60%抵扣，家具随迁（不支持现金出售）。当前租住房可续租或购入同址，提前退租不退款。</p><details class="r488-fold" id="r488MarketFold" ${owned?'':'open'}><summary>${marketSummary}</summary><div class="r488-grid">${Object.entries(homes).map(([key,v])=>`<article><strong>${v.name}</strong><small>${v.desc}</small><small>舒适度 +${v.comfort} · 夜间精力 +${v.energy} · 日均租金 ${money(v.rent/7)} · 房价约合 ${(v.buy/(v.rent/7)/360).toFixed(0)} 年租金</small>${btn('rent',key,on&&h?.home===key?'续租7天 '+money(v.rent):'租7天 '+money(v.rent),blocked||h?.mode==='own'||on&&h.home!==key||p.personalBalance<v.rent)}${btn('buy',key,h?.mode==='own'&&v.buy>homes[h.home].buy?'置换补差 '+money(v.buy-tradeIn(h)):'买房 '+money(v.buy),blocked||(h?.mode==='own'?v.buy<=homes[h.home].buy:on&&h.home!==key)||p.personalBalance<v.buy-(h?.mode==='own'?tradeIn(h):0))}</article>`).join('')}</div></details>${a.age>=18?window.A5Rental?.markup(p,s.day)||"":""}`)}</section>`;
   L.bindTabs(body,id=>{houseTab=id;});
   window.A5Rental?.bind(body,ui,p,s.day,valid,msg=>render(body,ui,msg));
   window.A5Home?.bind(body,ui,valid,msg=>render(body,ui,msg));
   body.querySelector('[data-r488-budget]')?.addEventListener('click',()=>{if(valid())window.M3Desk.open('budget');});
   const fFold=body.querySelector('#r488FurnitureFold');
   fFold?.addEventListener('toggle',()=>{furnitureFoldOpen=fFold.open;prefSet('a5.housing.furnitureOpen',furnitureFoldOpen?'1':'0');});
   const bulkBtn=body.querySelector('[data-r488-bulk]');
   if(bulkBtn)bulkBtn.onclick=async()=>{
     if(!valid())return;
     const steps=bulkBtn.dataset.r488Bulk,spent=Number(bulkBtn.dataset.r488BulkCost)||0;
     if(ui.confirmDialog&&!await ui.confirmDialog({title:'确认一键升级家具',message:`按价格从低到高批量升级 ${steps} 级家具，共支出 ${money(spent)}（使用个人钱包）。`}))return;
     if(!valid())return;
     bulkBtn.disabled=true;furnitureFoldOpen=true;prefSet('a5.housing.furnitureOpen','1');
     const r=action(id,'upgradeAll','');ui.toast(r.msg,r.ok?'jade':'warn');if(valid())render(body,ui);
   };
   for(const tab of body.querySelectorAll('[data-r488-fcat]'))tab.onclick=()=>{if(!valid())return;furnitureFoldOpen=true;prefSet('a5.housing.furnitureOpen','1');selectedFurnitureCat=tab.dataset.r488Fcat;render(body,ui,note);};
   for(const b of body.querySelectorAll('[data-r488-action]'))b.onclick=()=>{if(!valid())return;b.disabled=true;if(b.dataset.r488Action==='upgrade'){furnitureFoldOpen=true;prefSet('a5.housing.furnitureOpen','1');}const r=action(id,b.dataset.r488Action,b.dataset.r488Key);ui.toast(r.msg,r.ok?'jade':'warn');if(valid())render(body,ui);};
 }
 window.R4Housing={homes,furniture,furnitureCategories,read,active,benefits,recoverDay,action,render};
})();
