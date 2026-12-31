'use strict';
// The commercial street upgrades the active person and uses their selected wallet.
(function(){
  const api=()=>window.N2;
  const renameFee=500,districtFee=1000;
  const pawnFeastOccurrences=5,pawnFiftyOccurrences=50;
  const terms={
    temporary:{id:'temporary',label:'购买避孕药',price:45,info:'游戏内获得 7 天防护，可重复续期。'},
    permanent:{id:'permanent',label:'绝育（游戏设定）',price:250,info:'在当前游戏内长期有效，可在诊所恢复。'},
    restore:{id:'restore',label:'恢复绝育（游戏设定）',price:60,info:'恢复生育剧情资格，不会清除已记录剧情。'},
    terminatePregnancy:{id:'terminatePregnancy',label:'中止怀孕',price:10000,info:'仅限成年且当前处于怀孕状态的女性角色办理。清除当前所有来源的孕期记录，不影响已有子女。'},
    flirtUpgrade:{id:'flirtUpgrade',label:'魅力形象调理（风骚值 +5）',price:120,info:'仅限成年角色。风骚值 +5（上限 100）；达 80 起参与匿名活动/私密伴侣每次额外获 ¥500（每多 1 点 +¥50）。'},
    grooming:{id:'grooming',label:'购置护理用品',price:65,info:'性感值 +5。'},
    fashion:{id:'fashion',label:'选购搭配',price:85,info:'个人魅力 +5。'},
    patience:{id:'patience',label:'购买舒缓茶点',price:50,info:'耐心 +5。不改变个人意愿。'},
    social:{id:'social',label:'购买谈话练习册',price:90,info:'社交力 +5。每提高 5 点，日常聊天可多加 1 点熟悉度。'},
    life:{id:'life',label:'购买生活进阶手册',price:95,info:'生活力 +5。每提高 5 点，可多获得 1 点工作经验。'},
    pelvicRepair:{id:'pelvic-repair',label:'阴唇修复',price:200,walletSource:'personal'},
    recovery:{id:'recovery',label:'恢复大法',price:500},
    revive:{id:'revive',label:'起死回生',price:300000,info:'仅限濒死状态（精力 < 0）时办理，将精力恢复至 0 并解除濒死限制；之后仍需使用「恢复大法（¥500）」回满精力。'},
    hotel:{id:'hotel',label:'办理入住',price:120}
  };
  const cash=n=>'¥'+Math.max(0,Number(n)||0).toLocaleString('zh-CN');
  const safe=(ui,v)=>ui.escapeAttr(String(v??''));
  const day=()=>window.GameEngine?.state?.day??0;
  const adult=p=>p?.id&&Number.isFinite(p.age)&&p.age>=18;
  const grown=p=>window.PrivateHistory?.grown?window.PrivateHistory.grown(p):adult(p);
  const profile=person=>api().profile(person.id)||{};
  const sameActor=person=>Boolean(api()?.actor()?.id===person?.id);
  const NEAR_DEATH_MSG='当前处于濒死状态，请先前往医院（华佗诊所）进行起死回生。';
  const nearDeathReason=actor=>Boolean(actor?.id&&api()?.isNearDeath?.(actor.id))?NEAR_DEATH_MSG:'';
  const energyCap=id=>api().energyCap(id);
  const viewMemo=new WeakMap();
  function draft(actor){
    const state=window.GameEngine.state;
    let group=viewMemo.get(state);if(!group){group=new Map();viewMemo.set(state,group);}
    if(!group.has(actor.id))group.set(actor.id,{hotelQuery:'',hotelGuest:'',jobQuery:'',job:''});
    return group.get(actor.id);
  }
  const button=(id,label,primary=false)=>'<button type="button" data-n2-street="'+id+'" class="'+
    (primary?'btn-primary':'btn-subtle')+'">'+label+'</button>';
  const catalogSection=(id,label,contents)=>'<section class="m376-catalog-section" aria-labelledby="m376-'+id+'">'+
    '<h3 id="m376-'+id+'">'+label+'</h3>'+contents+'</section>';
  const shopKinds=Object.freeze([['outer','服饰鞋帽'],['accessories','饰品'],['inner','贴身衣物'],['care','身体护理'],['private','私密用品']]);
  const productKind=row=>row.adultOnly?'private':row.type==='consumable'?'care':
    ['head','upper','feet'].includes(row.part)?'outer':['chest','hips','legs'].includes(row.part)?'inner':'accessories';
  const actions=contents=>'<div class="relationship-actions n2-street-actions">'+contents+'</div>';
  const btnSelector=id=>'[data-n2-street="'+id+'"]';
  function listen(root,id,accept){root.querySelector(btnSelector(id))?.addEventListener('click',accept);}
  function hint(ui,notice){
    return notice?.msg?'<p class="n2-street-note'+(notice.ok?'':' n2-street-note-warn')+(notice.inlineReceipt?' m344-sr-receipt':'')+'" id="n2StreetFeedback" role="status">'+safe(ui,notice.msg)+'</p>':'';
  }
  function protection(p){
    const remaining=Math.max(0,(Number(p.contraceptionUntil)||0)-day());
    return (p.unspokenSecrets||[]).some?.(x=>(x?.text||x)==='天生绝育')?'天生绝育 · 不会怀孕':p.sterile?'长期防护已开启':remaining?'暂时防护 · 余 '+remaining+' 天':'未开启防护';
  }
  function canPay(actor,price){return Number(profile(actor).balance)>=price;}
  function checkout(ui,actor,price){
    const balance=Number(profile(actor).balance)||0;
    return '<dl class="n2-cost-summary"><div><dt>本次应付</dt><dd>'+cash(price)+'</dd></div>'+
      '<div><dt>'+(balance>=price?'支付后余额':'尚差')+'</dt><dd>'+cash(balance>=price?balance-price:price-balance)+'</dd></div></dl>';
  }
  // An item may refresh its panel after purchase; preserve its screen offset.
  function purchasePosition(trigger){
    const sheet=document.getElementById('modalSheet');
    return {scroll:sheet?.scrollTop??0,offset:trigger&&sheet?trigger.getBoundingClientRect().top-sheet.getBoundingClientRect().top:null};
  }
  function restorePurchase(root,selector,position){
    const sheet=document.getElementById('modalSheet'),target=root?.querySelector(selector);
    if(!sheet||!position)return;
    sheet.scrollTop=position.scroll;
    if(target&&position.offset!==null){
      sheet.scrollTop+=target.getBoundingClientRect().top-sheet.getBoundingClientRect().top-position.offset;
      const focus=target.disabled?target.closest('article'):target;
      if(focus){if(target.disabled)focus.tabIndex=-1;focus.focus({preventScroll:true});}
    }
  }
  function confirmPurchase(ui,actor,trigger,{title,cost,description='',extraHtml='',cancelId='cancel',confirmId='confirm',
      cancelLabel='取消',validate,onConfirm,onResult,setup}={}){
    const root=trigger?.closest('#n2StreetPanel,#n2Growth'),model=api();
    if(!root?.isConnected||!sameActor(actor)||root.querySelector('#m344PurchaseDialog')||
       !Number.isSafeInteger(cost)||cost<0)return;
    const state=window.GameEngine.state,source=model.walletMode(actor.id),position=purchasePosition(trigger);
    if(!setup){
      if(trigger.disabled)return;
      const failure=!canPay(actor,cost)?'钱包余额不足，未扣款。':validate?.();
      if(failure){ui.toast?.(failure,'warn');return;}
      trigger.disabled=true;
      const result=onConfirm(source);
      if(trigger.isConnected)trigger.disabled=false;
      if(onResult)onResult(result,position);
      if(result?.msg)ui.toast?.(result.msg,result.ok?'jade':'warn');
      return;
    }
    const dialog=document.createElement('dialog');
    dialog.id='m344PurchaseDialog';dialog.className='m344-purchase-dialog';
    dialog.setAttribute('aria-labelledby','m344PurchaseTitle');
    dialog.innerHTML='<h2 class="section-heading" id="m344PurchaseTitle">'+safe(ui,title)+'</h2>'+
      '<p class="item-desc">付款钱包：'+safe(ui,model.walletLabel(actor.id))+'</p>'+
      (description?'<p class="item-desc">'+safe(ui,description)+'</p>':'')+extraHtml+
      checkout(ui,actor,cost)+'<p class="item-desc" id="m344PurchaseFeedback" role="status"></p>'+
      actions(button(cancelId,cancelLabel)+button(confirmId,'确认付款',true));
    root.append(dialog);
    const submit=dialog.querySelector(btnSelector(confirmId));
    let done=false;
    const dismiss=()=>{
      if(done)return;done=true;dialog.close();dialog.remove();
      if(trigger.isConnected){trigger.focus({preventScroll:true});restorePurchase(root,btnSelector(trigger.dataset.n2Street||'') ,position);}
    };
    listen(dialog,cancelId,dismiss);
    dialog.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();dismiss();}});
    dialog.addEventListener('cancel',ev=>{ev.preventDefault();dismiss();});
    submit.disabled=!canPay(actor,cost);
    setup?.(dialog,submit);
    listen(dialog,confirmId,()=>{
      if(done||submit.disabled||!dialog.isConnected||!dialog.open)return;
      const failure=window.GameEngine.state!==state||!sameActor(actor)?'当前人物已更换，未扣款。':
        model.walletMode(actor.id)!==source?'付款钱包已更换，未扣款。':
        !canPay(actor,cost)?'钱包余额不足，未扣款。':validate?.();
      if(failure){dialog.querySelector('#m344PurchaseFeedback').textContent=failure;submit.disabled=true;return;}
      submit.disabled=true;
      const result=onConfirm(source);
      dismiss();
      if(onResult)onResult(result,position);
      if(result?.msg)ui.toast?.(result.msg,result.ok?'jade':'warn');
    });
    dialog.showModal();
    dialog.querySelector(btnSelector(cancelId))?.focus({preventScroll:true});
  }
  let releaseLabel=null;
  function openPanel(ui,title,actor,body,bind,{backTo,backLabel='返回商业街',notice,focus,walletSource}={}){
    releaseLabel?.();
    const personalWallet=walletSource==='personal';
    const oldPanel=document.getElementById('n2StreetPanel'),oldTitle=oldPanel?.querySelector('#n2StreetTitle')?.textContent;
    const currentSheet=document.getElementById('modalSheet'),currentOverlay=document.getElementById('modalOverlay');
    const keepScroll=oldTitle===title&&!currentOverlay?.classList.contains('is-hidden')?currentSheet?.scrollTop:null;
    ui.openModal('<section class="relationship-desk" id="n2StreetPanel" aria-labelledby="n2StreetTitle">'+
      '<header class="n2-street-head"><div class="n2-street-top"><h2 class="section-heading" id="n2StreetTitle" tabindex="-1">'+safe(ui,title)+'</h2>'+
      (backTo?button('back',backLabel):'')+'</div>'+
      '<p class="n2-street-wallet"><span>'+safe(ui,personalWallet?'个人钱包':api().walletLabel(actor.id))+'</span><strong id="n2StreetBalance">'+cash(personalWallet?api().balance(actor.id,'personal'):profile(actor).balance)+'</strong>'+
      '<small>'+(!personalWallet&&api().walletMode(actor.id)==='shared'?'与红娘共用':'与事务所资金分开')+'</small></p></header>'+hint(ui,notice)+'<div class="n2-street-body">'+body+'</div></section>','n2-street-modal');
    const root=document.getElementById('n2StreetPanel');
    const sheet=document.getElementById('modalSheet'),overlay=document.getElementById('modalOverlay');
    if(!root)return;
    if(sheet&&overlay){
      sheet.scrollTop=keepScroll??0;
      const old=overlay.getAttribute('aria-labelledby');
      overlay.setAttribute('aria-labelledby','n2StreetTitle');
      const stop=()=>{
        observer.disconnect();
        if(overlay.getAttribute('aria-labelledby')==='n2StreetTitle'){
          if(old===null)overlay.removeAttribute('aria-labelledby');else overlay.setAttribute('aria-labelledby',old);
        }
        if(releaseLabel===stop)releaseLabel=null;
      };
      const observer=new MutationObserver(()=>{if(!sheet.contains(root)||overlay.classList.contains('is-hidden'))stop();});
      observer.observe(overlay,{attributes:true,attributeFilter:['class']});
      observer.observe(sheet,{childList:true});
      releaseLabel=stop;
    }
    if(backTo)listen(root,'back',backTo);
    bind(root);
    (focus&&root.querySelector(focus)||root.querySelector('#n2StreetTitle'))?.focus({preventScroll:true});
  }
  const adultFee=(actor,price)=>api()?.adultFee?.(actor?.id,price)??price;
  const adultRevenue=(actor,price)=>api()?.adultRevenue?.(actor?.id,price)??price;
  const streetPosition=new WeakMap();
  function directoryPosition(actor,position){
    const state=window.GameEngine.state;
    if(!streetPosition.has(state))streetPosition.set(state,new Map());
    const perActor=streetPosition.get(state);
    if(position)perActor.set(actor.id,position);
    return perActor.get(actor.id);
  }
  // Read-only forecast shared by the daily panel, street and bathhouse.
  function bathAdvice(id,v){
    const h=window.M3174ProfileHealth,e=window.GameEngine;
    const dirty=v.parts.filter(p=>p.cleanliness<100);
    const needed=v.overallCleanliness<100||dirty.length>0;
    if(!needed)return {needed,free:false,text:'个人和各部位都已干净，无需付费。'};
    if(api().isNearDeath?.(id))return {needed,free:false,blocked:true,text:'请先前往诊所急救。'};
    if(!h.freeBathUsed(e,id)){
      const after=h.rinsedScore(v.overallCleanliness);
      const remaining=dirty.filter(p=>h.rinsedScore(p.cleanliness)<100).length;
      const result=after===100&&!remaining?'全部洗净，无需付费':remaining?'仍有 '+remaining+' 处部位未满':'各部位可洗净，个人整洁度仍未满';
      const target=v.overallCleanliness===100?'可清洁 '+dirty.length+' 处部位':'预计 '+v.overallCleanliness+' → '+after;
      return {needed,free:true,text:'免费冲洗'+target+'，'+result+'。'};
    }
    const missing=selfBathFee-api().balance(id,'personal');
    return {needed,free:false,text:'今天已冲洗，明天可免费再洗。自助清洁 '+cash(selfBathFee)+(missing>0?'，个人钱包还差 '+cash(missing):'，可全部洗净')+'。'};
  }
  function recoveryGuide(ui,actor){
    const e=window.GameEngine,h=window.M3174ProfileHealth;if(!h)return '';
    const id=actor.id,v=h.read(e,id),energy=api().getEnergy(id),cap=energyCap(id);
    const conditions=profile(actor).health174?.conditions||{},care=adult(actor)?h.clinicConsult?.(e,id):null;
    const low=v.parts.filter(p=>p.value<100),dirty=v.parts.filter(p=>p.cleanliness<100);
    const status=(label,score,max,hint,id)=>'<div class="r494-vital"><strong>'+safe(ui,label)+'</strong><b>'+score+'/'+max+'</b>'+
      '<progress value="'+Math.max(0,score)+'" max="'+max+'" aria-label="'+safe(ui,label)+'"></progress><small>'+safe(ui,hint)+'</small>'+
      button(id,id.startsWith('recovery-clinic')?'去诊所':id==='recovery-bath'?'去澡堂':'去饭店')+'</div>';
    const rows=v.parts.map(part=>{
      const blocked=part.value===0||h.untreated(conditions,part.id);
      return '<tr><th scope="row">'+safe(ui,part.label)+'</th><td>'+part.value+'</td><td>'+part.cleanliness+'</td><td>'+safe(ui,blocked?'诊所专项检查':part.value<100?'二楼保养':part.cleanliness<100?'澡堂清洁':'已满')+'</td></tr>';
    }).join('');
    return '<section class="r494-recovery" aria-labelledby="r494-recovery-title"><h3 id="r494-recovery-title">状态恢复指南</h3>'+
      '<div class="r494-vitals">'+status('精力',energy,cap,energy<0?'濒死：先到诊所办理起死回生 '+cash(terms.revive.price):energy===0?'吃饭和休息已无效，到诊所办理恢复大法 '+cash(terms.recovery.price):'饭店、休息或诊所',energy<=0?'recovery-clinic-energy':'recovery-food')+
      status('个人健康度',v.overall,100,v.overall===0?'先办理健康修复':v.overall===100?'个人健康度已满':'诊所全身调理','recovery-clinic')+
      status('个人整洁度',v.overallCleanliness,100,bathAdvice(id,v).text,'recovery-bath')+'</div>'+
      (care?.items.length?'<div class="county-plan r494-care"><strong>需要治疗 '+care.items.length+' 项</strong><p class="item-desc">'+safe(ui,care.items.map(x=>x.label+' 剩 '+x.remaining+(x.consecutive?' 天':' 次')).join('、'))+'</p><p class="item-desc">全部治好约 '+cash(care.estTotalCost)+'。</p>'+button('recovery-clinic-care','去诊所治疗',true)+'</div>':'')+
      '<details><summary>各部位状态 · 健康未满 '+low.length+' 处 · 整洁未满 '+dirty.length+' 处</summary>'+
      '<table class="r494-status-table"><thead><tr><th scope="col">部位</th><th scope="col">健康</th><th scope="col">整洁</th><th scope="col">建议</th></tr></thead><tbody>'+rows+'</tbody></table>'+
      '<p class="item-desc">部位健康归零或有特殊状态时，需要先走相应诊所流程；普通保养不代替治疗。</p></details></section>';
  }
  function open(ui,focus=''){
    const actor=api()?.actor();
    if(!actor){ui.toast?.('请先进入个人模式。','warn');return;}
    const p=profile(actor);
    const curTrait=((window.GAME_CONFIG.MAIN_TRAITS||{})[actor.mainTrait]?.name)||'未登记';
    const stores=[
      ['clinic','华佗诊所','全身调理 · 部位修复','个人健康度 '+(window.M3174ProfileHealth?.read(window.GameEngine,actor.id).overall??100)+'/100'],
      ['shop','华润商场','外观·属性·家境·生活','魅力 '+(Number(p.charm)||0)+' · 性感值 '+(Number(p.appeal)||0)],
      ['salon','名媛管理铺','付费修改性格','当前性格 · '+curTrait],
      ['hotel','宜家酒店','同行与休息','房费 '+cash(adultFee(actor,terms.hotel.price))+' · 双方确认'],
      ['careers','劳务市场','职业选择','当前 · '+(actor.job||'未登记')],
      ['school','临江进修学校','学历进修与知识培训',p.educationProgram?'进修中 · 第 '+p.educationProgram.due+' 天可结业':'当前 · '+(actor.edu||'未登记')],
      ['hongxing','红星饭店','恢复精力 · 每日限 5 次','当前精力 '+api().energyText(actor.id)],
      ['pawn','金钱当铺','精力换钱 · 成年限定','当前精力 '+api().energyText(actor.id)],
      ['beauty','美容医院','外观护理 · 成年限定','外观护理 · 可预览实际效果'],
      ['clothing','服装店','服装 · 配饰 · 身体护理','可试穿并比较装备加成'],
      ['gallery','艺术馆','展览与模特兼职','馆藏展览 · 时装走台 · 人体写生'],
      ['archive','档案管理局','改名 · 更改登记街区',cash(renameFee)+' 改名 · '+cash(districtFee)+' 改街区'],
      ['category-school','怡红院','分类经验培训','每项独立计费 · '+(window.M3125CategorySchool?.courses(window.GameEngine,actor.id).length||0)+'/3 项'],
      ['bathhouse','东北澡堂子','洗浴 · 恢复整洁度','个人整洁度 '+(window.M3174ProfileHealth?.read(window.GameEngine,actor.id).overallCleanliness??100)+'/100']
    ];
    const directory=[
      ['look','穿搭与形象',['shop','clothing','beauty','salon']],
      ['care','医疗与休息',['clinic','bathhouse','hongxing','hotel']],
      ['career','工作、进修与办事',['careers','school','pawn','gallery','archive','category-school']]
    ];
    const storefronts=Object.fromEntries(stores.map(([id,name,category,info],index)=>[id,
      '<button type="button" class="n2-storefront" data-n2-street="'+id+'"><canvas aria-hidden="true" data-store-art="'+index+'" width="128" height="182"></canvas>'+
      '<strong>'+safe(ui,name)+'</strong><i>'+safe(ui,category)+' ›</i><small>'+safe(ui,info)+'</small></button>']));
    const ndMsg=nearDeathReason(actor);
    const nightDoors=window.A5NightStreet?.section()||''; // A5.192 俱乐部门口和八家夜店，仅成年并开启成人剧情时出现
    openPanel(ui,'临江县商业街',actor,
      (ndMsg?'<p class="n2-street-note n2-street-note-warn" role="alert">'+safe(ui,ndMsg)+'</p>':'')+recoveryGuide(ui,actor)+
      directory.map(([id,label,keys])=>catalogSection('street-'+id,label,
        '<div class="n2-storefronts">'+keys.map(key=>storefronts[key]).join('')+'</div>'+(id==='look'?actions(button('red-workshop','红杏工坊 · 三套主题与每日委托',true)):''))).join('')+
      (nightDoors?catalogSection('street-night','夜色一条街',nightDoors):'')+
      actions(button('close','返回个人模式')),root=>{
        const saved=directoryPosition(actor);
        if(saved)restorePurchase(root,btnSelector(saved.item),saved);
        root.addEventListener('click',event=>{
          const card=event.target.closest('.n2-storefront[data-n2-street]');
          if(card&&sameActor(actor))directoryPosition(actor,{...purchasePosition(card),item:card.dataset.n2Street});
        },true);
        const street=window.SceneArt.getBakedScene('n2_shopping');
        root.querySelectorAll('.n2-storefront canvas').forEach(el=>{
          const ctx=el.getContext('2d');
          ctx.drawImage(street,128*Number(el.dataset.storeArt),0,128,182,0,0,128,182);
          if(window.GameEngine.state.period===2){ctx.fillStyle='#27204045';ctx.fillRect(0,0,128,182);}
        });
        const guardShop=fn=>()=>{
          const nd=nearDeathReason(actor);
          if(nd){ui.toast?.(nd,'warn');open(ui,'clinic');return;}
          fn();
        };
        const guideState=window.GameEngine.state,guideGuard=fn=>()=>{if(root.isConnected&&sameActor(actor)&&window.GameEngine.state===guideState)fn();};
        listen(root,'recovery-clinic',guideGuard(()=>clinic(ui)));
        listen(root,'recovery-clinic-care',guideGuard(()=>clinic(ui)));
        listen(root,'recovery-clinic-energy',guideGuard(()=>clinic(ui)));
        listen(root,'recovery-bath',guideGuard(guardShop(()=>bathhouse(ui))));
        listen(root,'recovery-food',guideGuard(guardShop(()=>hongxing(ui))));
        listen(root,'clinic',()=>clinic(ui));
        listen(root,'shop',guardShop(()=>shop(ui)));
        listen(root,'salon',guardShop(()=>salon(ui)));
        listen(root,'hotel',guardShop(()=>hotel(ui)));
        listen(root,'careers',guardShop(()=>careers(ui)));
        listen(root,'school',guardShop(()=>school(ui)));
        listen(root,'hongxing',guardShop(()=>hongxing(ui)));
        listen(root,'pawn',guardShop(()=>pawn(ui)));
        listen(root,'beauty',guardShop(()=>beauty(ui)));
        listen(root,'clothing',guardShop(()=>clothing(ui)));
        listen(root,'red-workshop',guardShop(()=>redWorkshop(ui)));
        listen(root,'gallery',guardShop(()=>gallery(ui)));
        listen(root,'archive',guardShop(()=>archive(ui)));
        listen(root,'bathhouse',guardShop(()=>bathhouse(ui)));
        listen(root,'category-school',guardShop(()=>categorySchool(ui)));
        window.A5NightStreet?.bind(root,fn=>guideGuard(guardShop(fn)));
        listen(root,'close',()=>ui.closeModal());
      },{focus:focus?btnSelector(focus):''});
  }
  function item(ui,actor,row,why=''){
    const balance=row.walletSource?api().balance(actor.id,row.walletSource):(Number(profile(actor).balance)||0);
    const unavailable=why||(balance<row.price?'余额不足，尚差 '+cash(row.price-balance)+'。':'');
    const priceText=row.hidePrice?'':(typeof row.priceLabel==='string'?row.priceLabel:cash(row.price));
    return '<article class="n2-street-item"><div class="n2-street-item-copy"><strong>'+safe(ui,row.label)+'</strong>'+
      (row.info?'<p class="item-desc">'+safe(ui,row.info)+'</p>':'')+(unavailable?'<p class="item-desc">'+safe(ui,unavailable)+'</p>':'')+'</div>'+
      '<div class="n2-street-item-price">'+(priceText?'<strong>'+safe(ui,priceText)+'</strong>':'')+
      '<button type="button" class="btn-subtle" data-n2-street="'+row.id+'"'+(unavailable?' disabled':'')+'>选择</button></div></article>';
  }
  const remember=(object,keys)=>{
    if(!object)return ()=>{};
    const before=keys.map(key=>[key,Object.getOwnPropertyDescriptor(object,key)]);
    return ()=>{for(const [key,descriptor] of before){
      if(descriptor)Object.defineProperty(object,key,descriptor);else delete object[key];
    }};
  };
  const restoreAll=undos=>{for(const undo of [...undos].reverse())undo();};
  function paidChange(actor,row,apply,{source,fields=[],snapshots=[]}={}){
    const model=api(),state=window.GameEngine.state,p=profile(actor);
    const wallet=source||row.walletSource||model.walletMode?.(actor.id)||'personal';
    const undo=[remember(p,[...new Set(['personalBalance',...fields])]),...snapshots];
    if(wallet==='shared')undo.push(remember(state,['money']),remember(state.stats,['totalExpense']));
    const cost=row.price;
    if(!model.pay(cost,actor.id,{source:wallet}))return {ok:false,msg:'当前钱包余额不足，本次没有扣款。'};
    try{
      apply(p);
      if(model.save()!==false)return {ok:true,msg:row.label+'已完成，已支付 '+cash(cost)+'。'};
    }catch{}
    restoreAll(undo);
    return {ok:false,msg:'存档失败，本次未扣款，改动已撤回。'};
  }
  function buy(ui,actor,row,apply,returnTo,options){
    if(!sameActor(actor)){open(ui);return;}
    const out=paidChange(actor,row,apply,options);
    if(out.ok)ui.renderAll?.();
    returnTo(out,row.id);
  }
  function isCurrentlyPregnant(eng,actor){
    if(!actor||actor.gender!=='F'||!adult(actor))return false;
    if(actor.isUnmarriedPregnant===true)return true;
    const adultOn=window.HouseholdRelations?.adults?.(eng)===true;
    const mar=(eng.state?.marriages||[]).find(m=>!eng.isMarriageArchived?.(m)&&[m.male,m.female].some(x=>x?.id===actor.id))||null;
    if(api()?.pregnancySummary?.(eng,actor,adultOn,mar)?.active)return true;
    if(window.FamilyLife?.pregnancyInfo?.(eng,actor,{includeAnonymous:true}))return true;
    if(window.SpousePregnancy?.activeForMother?.(eng,actor.id))return true;
    if(window.AnonymousLedger?.activeForMother?.(eng,actor.id))return true;
    if(window.HouseholdRelations?.hasActiveBirthForMother?.(eng,actor.id))return true;
    return false;
  }
  function terminatePregnancyFor(actor){
    const eng=window.GameEngine;
    if(!actor)return {ok:false,msg:'未找到当前角色。'};
    if(!adult(actor))return {ok:false,msg:'仅限年满 18 岁的成年角色办理。'};
    if(actor.gender!=='F')return {ok:false,msg:'仅限女性角色办理。'};
    if(!isCurrentlyPregnant(eng,actor))return {ok:false,msg:'当前未处于怀孕状态。'};
    const fee=terms.terminatePregnancy.price;
    const bal=Number(profile(actor)?.balance);
    if(!Number.isFinite(bal)||bal<fee)return {ok:false,msg:'余额不足，中止怀孕需要 '+cash(fee)+'（当前 '+cash(Number.isFinite(bal)?bal:0)+'），未扣款。'};
    const roster=window.FamilyLife?.roster?.(eng,{includeOrdained:true});
    const people=roster?.get?.(actor.id)||[actor];
    const marriages=eng.state.marriages||[];
    const undo=[remember(eng.state,['anonymousPregnancies','detachedSpousePregnancies','secretFamilyRecords']),
      ...[...people].map(c=>remember(c,['isUnmarriedPregnant','pregnancyDueDay','premaritalFather'])),
      ...marriages.map(m=>remember(m,['spousePregnancyPlan','familyChildPlan']))];
    const result=paidChange(actor,terms.terminatePregnancy,()=>{
      for(const c of people){
        c.isUnmarriedPregnant=false;
        delete c.pregnancyDueDay;
        delete c.premaritalFather;
      }
      if(Array.isArray(eng.state.anonymousPregnancies)){
        eng.state.anonymousPregnancies=eng.state.anonymousPregnancies.filter(r=>r?.motherId!==actor.id);
      }
      for(const m of marriages){
        if(m?.spousePregnancyPlan?.motherId===actor.id)delete m.spousePregnancyPlan;
        if(m?.familyChildPlan&&['birth','pressure_birth'].includes(m.familyChildPlan.kind)&&m.familyChildPlan.parentIds?.[0]===actor.id){
          delete m.familyChildPlan;
        }
      }
      if(Array.isArray(eng.state.detachedSpousePregnancies)){
        eng.state.detachedSpousePregnancies=eng.state.detachedSpousePregnancies.filter(r=>r?.motherId!==actor.id);
      }
      if(Array.isArray(eng.state.secretFamilyRecords)){
        eng.state.secretFamilyRecords=eng.state.secretFamilyRecords.filter(r=>!(r?.status==='pending'&&r.parentIds?.[0]===actor.id));
      }
    },{snapshots:undo});
    if(!result.ok)return result;
    return {ok:true,amount:-fee,msg:'已办理中止怀孕（支付 '+cash(fee)+'），当前所有来源的孕期记录已清除，已有子女不受影响。'};
  }
  function redWorkshop(ui,notice,focus,setId='red'){
    const n=api(),actor=n?.actor(),store=window.M3Clothing;
    if(!actor){open(ui);return;}
    const theme=store.workshopSets.find(set=>set.id===setId)||store.workshopSets[0],data=theme.rows,again=(notice,focus,id=theme.id)=>redWorkshop(ui,notice,focus,id);
    const price=row=>store.workshopPrice(actor.id,row),enabled=store.canView(data[0],actor),state=window.GameEngine.state,body=window.M3Body;
    const missing=data.filter(row=>!store.workshopOwned(actor.id,row));
    const total=missing.reduce((sum,row)=>sum+price(row),0),wallet=n.balance(actor.id,'personal');
    const stats=['charm','appeal','flirt'].map(k=>Math.min(store.workshopLimits[k],data.reduce((sum,row)=>sum+row.statEffects[k],0)));
    const equipped=body.slots(actor.id),worn=data.filter(row=>equipped[row.part]?.id===row.id).length;
    const supplyMarkup='<section class="county-plan m3219-workshop-summary"><h3>一次性道具</h3>'+store.workshopSupplies.map((supply,i)=>{
      const stock=window.N2Items.getCount(supply.id,actor.id),tail=i?'-'+supply.id:'';
      return '<article class="m314-product" id="'+(i?'a5Supply_'+supply.id:'m3219BodyToken')+'"><img class="m323-shop-thumb" src="'+safe(ui,supply.image)+'" alt="'+safe(ui,supply.name)+'">'+
      '<div><strong>'+safe(ui,supply.name)+'</strong><p>基础身体值 +'+supply.points+' · 消耗品</p><p class="item-desc">'+safe(ui,supply.desc)+'</p><small>持有 '+stock+' 个</small></div>'+
      '<button class="btn-subtle" type="button" data-n2-street="workshop-supply-buy'+tail+'" '+(!enabled||wallet<supply.price||stock>=999999?'disabled':'')+'>购买 · '+cash(supply.price)+'</button>'+
      '<button class="btn-subtle" type="button" data-n2-street="workshop-supply-use'+tail+'" '+(!enabled||!stock?'disabled':'')+'>前往使用</button></article>';
    }).join('')+'</section>';
    const themeTabs='<div class="a5k-tabs" role="group" aria-label="主题套装">'+store.workshopSets.map(set=>{
      const have=set.rows.filter(row=>store.workshopOwned(actor.id,row)).length;
      return '<button type="button" class="a5k-tab a5k-'+set.id+'" data-n2-street="workshop-set-'+set.id+'" aria-pressed="'+(set===theme)+'"><strong>'+set.name+'</strong><small>'+set.tone+' · '+have+'/12</small></button>';
    }).join('')+'</div>';
    const cards=data.map(row=>{
      const part=body.parts.find(p=>p.id===row.part),owned=store.workshopOwned(actor.id,row),wearing=equipped[row.part]?.id===row.id;
      const blocked=!enabled||owned||wallet<price(row);
      return '<article class="m314-product m3219-workshop-card" data-workshop-item="'+safe(ui,row.id)+'">'+
        '<img class="m323-shop-thumb" src="'+safe(ui,row.image)+'" alt="'+safe(ui,row.name)+'" loading="lazy">'+
        '<div><strong>'+safe(ui,row.name)+'</strong><p class="m321-kind">'+safe(ui,part.label)+' · 装备</p>'+
        '<p>身体值 +'+row.points+'</p><p class="item-desc">'+safe(ui,body.describeStats(row.statEffects))+'</p>'+
        '<small>'+safe(ui,wearing?'已装备':owned?'背包已拥有':'尚未定制')+'</small></div>'+
        '<button data-n2-street="workshop-buy-'+row.id+'" class="btn-subtle" type="button" '+(blocked?'disabled':'')+'>'+
        (wearing?'已装备':owned?'已拥有':'定制 · '+cash(price(row)))+'</button>'+
        button('workshop-preview-'+row.id,'装备预览')+'</article>';
    }).join('');
    openPanel(ui,'红杏工坊',actor,
      (window.A5Workshop?.markup(actor)||'')+themeTabs+
      '<section class="county-plan m3219-workshop-summary"><h3>'+theme.name+' · 主题套装</h3>'+
      '<p class="item-desc">共 '+data.length+' 件；每件对应独立装备槽。套装有效上限：身体值 '+Math.min(store.workshopLimits.body,data.reduce((s,r)=>s+r.points,0))+'、魅力 '+stats[0]+'、性感 '+stats[1]+'、风骚 '+stats[2]+'。</p>'+
      '<p>已拥有 '+(data.length-missing.length)+' / '+data.length+' · 已穿戴 '+worn+' / '+data.length+'</p>'+
      (()=>{const rx=store.workshopReaction?.(actor.id,'street');return rx?'<p class="item-desc">套装联动（'+rx.count+'/'+rx.total+'）：'+safe(ui,rx.text)+'</p>':'';})()+
      '<p class="item-desc">定制仅入背包，不会替换原装备。整套定制只收取尚未拥有的装备费用。三套共用同一组装备槽和属性上限，可以混搭。</p>'+
      (!enabled?'<p class="item-desc">仅开启成人剧情的成年角色可定制。</p>':'')+
      '<button type="button" class="btn-primary" data-n2-street="workshop-all" '+(!enabled||!missing.length||wallet<total?'disabled':'')+'>'+
      (missing.length?'定制缺少的 '+missing.length+' 件 · '+cash(total):'整套已拥有')+'</button>'+
      actions(button('workshop-body','前往我的外观'))+'</section>'+
      '<div class="m314-products m3219-workshop-grid">'+cards+'</div>'+supplyMarkup,root=>{
        root.classList.add('m3219-workshop');
        const goBody=()=>body.open(ui,{selected:'head',onBack:()=>again(),backLabel:'返回红杏工坊'});
        const order=(keys,buttonId)=>{
          if(!root.isConnected||!sameActor(actor)||state!==window.GameEngine.state)return;
          const result=store.orderWorkshop(actor.id,keys);
          if(result.ok)ui.renderAll?.();
          again(result,btnSelector(buttonId));
        };
        listen(root,'workshop-body',goBody);
        store.workshopSets.forEach(set=>listen(root,'workshop-set-'+set.id,()=>again(undefined,btnSelector('workshop-set-'+set.id),set.id)));
        window.A5Workshop?.bind(root,actor,(result,id)=>{ui.renderAll?.();again(result,id);});
        store.workshopSupplies.forEach((supply,i)=>{
          const tail=i?'-'+supply.id:'';
          listen(root,'workshop-supply-buy'+tail,()=>{
            if(!root.isConnected||!sameActor(actor)||state!==window.GameEngine.state)return;
            const result=store.orderWorkshopSupply(actor.id,supply.id);
            if(result.ok)ui.renderAll?.();
            again(result,btnSelector('workshop-supply-buy'+tail));
          });
          listen(root,'workshop-supply-use'+tail,()=>{
            if(!sameActor(actor)||state!==window.GameEngine.state)return;
            body.open(ui,{selected:supply.part,partFocus:true,onBack:()=>again(),backLabel:'返回红杏工坊'});
          });
        });
        listen(root,'workshop-all',()=>order(missing.map(row=>row.id),'workshop-all'));
        data.forEach(row=>{
          listen(root,'workshop-buy-'+row.id,()=>order([row.id],'workshop-buy-'+row.id));
          listen(root,'workshop-preview-'+row.id,event=>{
            const origin=event.currentTarget,pos=purchasePosition(origin),preview=body.preview(actor.id,row,value=>safe(ui,value));
            if(!preview){ui.toast?.('当前角色暂不可预览。','warn');return;}
            const d=document.createElement('dialog');d.className='m344-purchase-dialog';
            d.innerHTML='<h2 class="section-heading">'+safe(ui,row.name)+' · 装备预览</h2>'+
              '<p class="item-desc">身体值 '+preview.before+' → '+preview.after+'</p>'+
              '<p class="item-desc">'+safe(ui,preview.statChanges.join(' · '))+'</p>'+
              (preview.art||'<img class="m323-shop-thumb m3-catalog-preview-thumb" src="'+safe(ui,row.image)+'" alt="'+safe(ui,row.name)+'">')+
              actions(button('workshop-preview-close','返回工坊'));
            root.append(d);
            const close=()=>{d.close();d.remove();restorePurchase(root,btnSelector('workshop-preview-'+row.id),pos);};
            listen(d,'workshop-preview-close',close);d.addEventListener('cancel',e=>{e.preventDefault();close();});d.showModal();
          });
        });
      },{backTo:()=>open(ui,'red-workshop'),notice,focus,walletSource:'personal'});
  }
  function clothing(ui,notice,focus,{clothingPart='all',kind='all',itemType='all',productGroup='all',query='',lastBought=null,scroll=null,purchaseView=null,onBodyBack=null,onProfileBack=null}={}){
    const model=api(),actor=model?.actor(),store=window.M3Clothing, inv=window.N2Items;
    if(!actor){open(ui);return;}
    const allowed=store.catalog.filter(row=>store.canView(row,actor));
    const kinds=[['all','全部风格'],...Object.entries(store.kinds).filter(([id])=>allowed.some(row=>row.kind===id))];
    if(!kinds.some(([id])=>id===kind))kind='all';
    if(!store.categories.some(([id])=>id===clothingPart))clothingPart='all';
    const types=[['all','全部类型'],['equipment','装备'],['consumable','消耗品']];
    if(!types.some(([id])=>id===itemType))itemType='all';
    const groups=shopKinds.filter(([id])=>allowed.some(row=>productKind(row)===id));
    if(productGroup!=='all'&&!groups.some(([key])=>key===productGroup))productGroup='all';
    const state={clothingPart,kind,itemType,productGroup,query,onBodyBack,onProfileBack};
    const norm=v=>String(v??'').normalize('NFKC').toLowerCase().trim();
    const searchWords=norm(query).slice(0,40).split(/\s+/).filter(Boolean);
    const bought=lastBought&&allowed.find(row=>row.id===lastBought);
    const goBody=part=>onBodyBack?onBodyBack(part):window.M3Body.open(ui,{selected:part||clothingPart,partFocus:Boolean(part),onBack:()=>clothing(ui,null,null,state),
      onShop:next=>clothing(ui,null,'#m321ShopPart',{...state,query:'',clothingPart:next,kind:'all',itemType:'all',productGroup:'all'}),backLabel:'返回服装店'});
    const price=row=>store.quote(row,actor.id);
    const visible=allowed.filter(row=>(productGroup==='all'||productKind(row)===productGroup)&&(clothingPart==='all'||row.part===clothingPart)&&(kind==='all'||row.kind===kind)&&(itemType==='all'||row.type===itemType)&&
      searchWords.every(word=>norm(row.name+' '+store.categories.find(([key])=>key===row.part)?.[1]+' '+store.kinds[row.kind]+' '+shopKinds.find(([id])=>id===productKind(row))?.[1]).includes(word)));
    const select=(id,label,options,value)=>'<label for="'+id+'">'+label+'<select id="'+id+'">'+options.map(([key,title])=>
      '<option value="'+key+'" '+(key===value?'selected':'')+'>'+title+'</option>').join('')+'</select></label>';
    const cards=rows=>rows.slice().sort((a,b)=>price(a)-price(b)).map(row=>{
      const stock=inv.getCount(row.id,actor.id), cost=price(row), unavailable=!canPay(actor,cost);
      const stats=window.M3Body.describeStats(row.statEffects);
      return '<article class="m314-product"'+(row.artKey?' data-catalog-art="'+safe(ui,row.artKey)+'"':'')+'><img class="m323-shop-thumb" loading="lazy" decoding="async" src="'+safe(ui,row.image)+'" alt="'+safe(ui,row.name+'商品立绘')+'">'+
        '<div><strong>'+safe(ui,row.name)+'</strong><p class="m321-kind">'+store.kinds[row.kind]+' · '+(row.type==='equipment'?'装备':'消耗品')+'</p>'+
        '<p class="item-desc">身体值 +'+row.points+(stats?' · '+stats:'')+(stock?' · 背包 '+stock:'')+'</p>'+
        '<p class="item-desc">'+safe(ui,row.desc)+'</p></div>'+
        '<button type="button" data-n2-street="buy-'+row.id+'" class="btn-subtle" '+(unavailable?'disabled':'')+'>'+
        (unavailable?'余额不足 · ':'购买 · ')+cash(cost)+'</button>'+
        button('preview-'+row.id,row.type==='equipment'?(row.wearArt?'预览试穿':'查看装备预览'):'查看使用预估')+
        (bought?.id===row.id?button('clothing-new','前往'+window.M3Body.parts.find(p=>p.id===bought.part).label+(bought.type==='equipment'?'装备':'使用'),true):'')+'</article>';
    }).join('');
    const groupLinks='<div class="m376-tabs" role="group" aria-label="按商品用途筛选">'+[['all','全部商品'],...groups].map(([key,title])=>
      '<button type="button" class="btn-subtle" data-product-group="'+key+'" aria-pressed="'+(productGroup===key)+'">'+title+' <small>'+
      allowed.filter(row=>key==='all'||productKind(row)===key).length+'</small></button>').join('')+'</div>';
    openPanel(ui,'服装店',actor,'<p class="item-desc">先按用途找商品。同一用途内再按部位和价格排列；购买不自动装备。</p>'+groupLinks+
      '<form id="m327ShopSearch" class="m327-shop-search" role="search"><label for="m327ShopQuery">搜服装与道具</label>'+
      '<input id="m327ShopQuery" type="search" maxlength="40" placeholder="例如：鞋、颈饰" value="'+safe(ui,query)+'">'+
      '<button class="btn-subtle" type="submit">搜索</button></form>'+
      '<div class="m321-shop-filters">'+select('m321ShopPart','按部位',[['all','所有部位'],...store.categories],clothingPart)+
      select('m321ShopKind','按风格',kinds,kind)+select('m322ShopType','按类型',types,itemType)+'</div>'+
      actions(button('clothing-body',onBodyBack?'返回我的外观':'去我的外观')+button('clothing-bag','看我的物品')+button('red-workshop','红杏工坊')+(window.A5AdultDesk?.ageOk(actor)&&window.A5PlayRounds?.visible?.()?button('a5-cosplay','cosplay 回合 · 满 18 岁'):''))+
      '<p class="item-desc" aria-live="polite">'+(visible.length?'共 '+visible.length+' 件商品':'没有符合条件的商品。')+'</p>'+
      (query||productGroup!=='all'||clothingPart!=='all'||kind!=='all'||itemType!=='all'?actions(button('clothing-reset','清除筛选')):'')+
      groups.filter(([group])=>visible.some(row=>productKind(row)===group)).map(([group,label])=>{
        const list=visible.filter(row=>productKind(row)===group);
        return catalogSection('product-'+group,label+' <small>'+list.length+' 件</small>',
          store.categories.filter(([part])=>list.some(row=>row.part===part)).map(([part,name])=>
            '<div class="m314-category m376-catalog-slot"><h4>'+name+'</h4><div class="m314-products">'+cards(list.filter(row=>row.part===part))+'</div></div>').join(''));
      }).join(''),root=>{
        root.querySelectorAll('[data-product-group]').forEach(btn=>btn.onclick=()=>{
          const group=btn.dataset.productGroup;
          clothing(ui,null,'[data-product-group="'+group+'"]',{...state,productGroup:group,clothingPart:'all',kind:'all',itemType:'all',query:''});
        });
        root.querySelector('#m321ShopPart').onchange=ev=>clothing(ui,null,'#m321ShopPart',{...state,clothingPart:ev.target.value});
        root.querySelector('#m321ShopKind').onchange=ev=>clothing(ui,null,'#m321ShopKind',{...state,kind:ev.target.value});
        root.querySelector('#m322ShopType').onchange=ev=>clothing(ui,null,'#m322ShopType',{...state,itemType:ev.target.value});
        const sheet=document.getElementById('modalSheet');
        if(scroll!==null&&sheet)sheet.scrollTop=scroll;
        if(purchaseView&&focus)restorePurchase(root,focus,purchaseView);
        root.querySelector('#m327ShopSearch').onsubmit=ev=>{
          ev.preventDefault();clothing(ui,null,'#m327ShopQuery',{...state,query:root.querySelector('#m327ShopQuery').value.trim()});
        };
        listen(root,'clothing-reset',()=>clothing(ui,null,'#m327ShopQuery',{onBodyBack,onProfileBack}));
        listen(root,'clothing-body',()=>goBody());
        listen(root,'red-workshop',()=>redWorkshop(ui));
        listen(root,'a5-cosplay',()=>window.A5PlayRounds?.openCosplayFromShop?.());
        listen(root,'clothing-new',()=>goBody(bought.part));
        listen(root,'clothing-bag',()=>{
          const position=sheet?.scrollTop??0;
          inv.openListModal(ui,{onBack:()=>{if(sameActor(actor))clothing(ui,notice,btnSelector('clothing-bag'),{...state,lastBought,scroll:position});},backLabel:'返回服装店'});
        });
        for(const row of visible)listen(root,'preview-'+row.id,event=>{
          const origin=event.currentTarget,position=purchasePosition(origin);
          const preview=window.M3Body.preview?.(actor.id,row,value=>safe(ui,value));
          if(!preview)return;
          const dialog=document.createElement('dialog');dialog.className='m344-purchase-dialog';
          dialog.innerHTML='<h2 class="section-heading">'+safe(ui,row.name)+' · 预览</h2>'+
            '<p class="item-desc">身体值 '+preview.before+' / '+preview.beforeCapacity+' → '+preview.after+' / '+preview.afterCapacity+'</p>'+
            (preview.current?'<p class="item-desc">当前：'+safe(ui,preview.current)+'</p>':'')+
            (preview.statChanges?.length?'<p class="item-desc">'+preview.statChanges.join(' · ')+'</p>':'')+
            (preview.art||'<img class="m323-shop-thumb m3-catalog-preview-thumb" src="'+safe(ui,row.image)+'" alt="'+safe(ui,row.name+'商品立绘')+'">'+
              (row.type==='equipment'?'<p class="item-desc">装备后仅显示商品缩略图。</p>':''))+actions(button('close-item-preview','返回商品'));
          root.append(dialog);
          const close=()=>{dialog.close();dialog.remove();restorePurchase(root,btnSelector('preview-'+row.id),position);};
          listen(dialog,'close-item-preview',close);
          dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
          dialog.showModal();
        });
        for(const row of visible)listen(root,'buy-'+row.id,event=>{
          if(!sameActor(actor)){open(ui);return;}
          const cost=price(row);
          confirmPurchase(ui,actor,event.currentTarget,{cost,
            validate:()=>price(row)!==cost?'价格已变动，请重新确认。':'',
            onConfirm:source=>store.buy(actor.id,row.id,source),
            onResult:(result,pos)=>{
              if(result.ok)ui.renderAll?.();
              clothing(ui,{...result,inlineReceipt:true},btnSelector('buy-'+row.id),{...state,lastBought:result.ok?row.id:lastBought,purchaseView:pos});
            }});
        });
      },{backTo:onProfileBack||(()=>open(ui,'clothing')),backLabel:onProfileBack?'返回个人页':'返回商业街',notice,focus});
  }
  function makeoverCheckout(ui,actor,trigger,q,onResult){
    const service=window.M3Beauty,label=q.gender==='F'?'女士':'男士';
    const art=(id)=>service.makeoverArt(actor,id);
    let confirmedTemplate='';
    confirmPurchase(ui,actor,trigger,{title:'韩式整容 · '+label+'立绘',cost:q.row.price,
      description:'仅更换立绘。确认前可预览，不扣款。',
      extraHtml:'<label class="n2-label m370-look-select">选择'+label+'立绘<select id="m370LookChoice">'+
        '<option value="">请选择新立绘</option>'+q.candidates.map(p=>'<option value="'+safe(ui,p.id)+'">'+safe(ui,p.label.includes(p.code)?p.label:p.code+' · '+p.label)+'</option>').join('')+'</select></label>'+
        '<div class="county-choices" data-gallery><input aria-label="搜索立绘" placeholder="编号或名称，如 F044" type="search" style="width:100%;min-width:0">'+
        '<select aria-label="立绘分类"><option>全部</option><option>收藏</option><option>最近使用</option><option>眼镜</option><option>盘发</option><option>长发</option><option>暖色</option><option>冷色</option><option>深色</option><option>浅色</option></select>'+
        '<button type="button" class="btn-subtle" data-star disabled>收藏</button></div>'+
        '<div class="m370-look-pager" id="m370LookPager">'+
          '<div class="m370-look-thumbs" id="m370LookThumbs" role="listbox" aria-label="'+label+'立绘小图"></div>'+
          '<div class="m370-look-pagebar">'+
            '<button type="button" class="btn-subtle" id="m370LookPrev">上一页</button>'+
            '<span id="m370LookPageLabel">第 1 页</span>'+
            '<button type="button" class="btn-subtle" id="m370LookNext">下一页</button>'+
          '</div>'+
        '</div>'+
        '<div class="m370-look-preview"><figure>'+art(q.before)+'<figcaption>当前立绘</figcaption></figure>'+
        '<figure><div id="m370LookPreview" aria-live="polite"><span>选择后预览</span></div><figcaption>新立绘</figcaption></figure></div>',
      cancelId:'beauty-cancel',confirmId:'beauty-confirm',
      setup:(dialog,submit)=>{
        const select=dialog.querySelector('#m370LookChoice'),preview=dialog.querySelector('#m370LookPreview');
        const thumbs=dialog.querySelector('#m370LookThumbs'),pageLabel=dialog.querySelector('#m370LookPageLabel');
        const prevBtn=dialog.querySelector('#m370LookPrev'),nextBtn=dialog.querySelector('#m370LookNext');
        const pageSize=8;
        let page=0,revision=0;
        const gallery=dialog.querySelector('[data-gallery]'),search=gallery.querySelector('input'),filter=gallery.querySelector('select'),star=gallery.querySelector('button');
        const owner=profile(actor),recent=owner.recentLooks||[];
        let filtered=q.candidates;
        const pageCount=()=>Math.max(1,Math.ceil(filtered.length/pageSize));
        const renderThumbs=()=>{
          const pages=pageCount();
          page=Math.max(0,Math.min(page,pages-1));
          const slice=filtered.slice(page*pageSize,page*pageSize+pageSize);
          thumbs.replaceChildren(...slice.map(choice=>{
            const btn=document.createElement('button');
            btn.type='button';btn.className='m370-look-thumb';btn.dataset.makeoverThumb=choice.id;
            btn.setAttribute('role','option');
            btn.setAttribute('aria-selected',select.value===choice.id?'true':'false');
            const box=document.createElement('input');
            box.type='checkbox';box.tabIndex=-1;box.checked=select.value===choice.id;box.setAttribute('aria-hidden','true');
            const artBox=document.createElement('span');artBox.className='m370-look-thumb-art';artBox.innerHTML=art(choice.id);
            const name=document.createElement('span');name.className='m370-look-thumb-name';name.textContent=choice.label.includes(choice.code)?choice.label:choice.code+' · '+choice.label;
            btn.append(box,artBox,name);
            btn.addEventListener('click',()=>{
              select.value=choice.id;
              select.dispatchEvent(new Event('change'));
              renderThumbs();
            });
            return btn;
          }));
          pageLabel.textContent='第 '+(page+1)+' / '+pages+' 页 · 每页 '+pageSize+' 张 · 共 '+filtered.length+' 张';
          prevBtn.disabled=page<=0;nextBtn.disabled=page>=pages-1;
        };
        prevBtn.addEventListener('click',()=>{page-=1;renderThumbs();});
        nextBtn.addEventListener('click',()=>{page+=1;renderThumbs();});
        const showMessage=msg=>{
          const note=document.createElement('span');note.textContent=msg;preview.replaceChildren(note);
        };
        const update=async(retry=false)=>{
          const id=select.value, seq=++revision;
          const choice=q.candidates.find(p=>p.id===id);
          confirmedTemplate='';submit.disabled=true;
          if(!choice){showMessage('选择后预览');return;}
          const stillCurrent=()=>seq===revision&&select.value===id&&dialog.isConnected&&dialog.open;
          showMessage('正在加载所选立绘…');
          const url=await service.loadMakeoverArt(actor,id,retry).catch(()=>null);
          if(!stillCurrent())return;
          if(url){
            const img=new Image();
            img.className='char-svg char-svg-card';
            img.alt=choice.label;img.dataset.makeoverTemplate=id;img.draggable=false;img.src=url;
            try{
              await img.decode();
              if(!stillCurrent())return;
              preview.replaceChildren(img);confirmedTemplate=id;
              submit.disabled=!canPay(actor,q.row.price);
              return;
            }catch{if(!stillCurrent())return;}
          }
          showMessage('所选立绘未加载，无法付款。');
          const retryButton=document.createElement('button');
          retryButton.type='button';retryButton.className='btn-subtle';retryButton.textContent='重试加载';
          retryButton.addEventListener('click',()=>update(true));preview.append(retryButton);
        };
        function refresh(){
          const fav=owner.favoriteLooks||[],term=search.value.trim().toLowerCase();
          filtered=q.candidates.filter(x=>(x.code+' '+x.label).toLowerCase().includes(term)&&
            (filter.value==='全部'||filter.value===x.tone||
             ({收藏:fav.includes(x.id),最近使用:recent.includes(x.id),眼镜:x.glasses,盘发:x.hair==='bun',长发:x.hair==='long'})[filter.value]));
          if(filter.value==='最近使用')filtered.sort((x,y)=>recent.indexOf(x.id)-recent.indexOf(y.id));
          const visible=new Set(filtered.map(x=>x.id));
          for(const option of select.options)option.hidden=!!option.value&&!visible.has(option.value);
          star.disabled=!select.value;star.textContent=fav.includes(select.value)?'取消收藏':'收藏';
          page=Math.max(0,Math.floor(filtered.findIndex(x=>x.id===select.value)/pageSize));
          renderThumbs();
        }
        search.oninput=filter.onchange=()=>{select.value='';update();refresh();};
        star.onclick=()=>{
          if(!sameActor(actor)||profile(actor)!==owner||!select.value)return;
          const id=select.value,items=new Set(owner.favoriteLooks||[]);
          if(items.has(id))items.delete(id);else items.add(id);
          const result=window.M3VenueInvites.saveAction(window.GameEngine,()=>{
            owner.favoriteLooks=[...items];return {ok:true};
          },'收藏未保存。');
          if(!result.ok)ui.toast?.(result.msg,'warn');
          refresh();
        };
        select.addEventListener('change',()=>{update();refresh();});
        renderThumbs();update();
      },
      validate:()=>{const live=service.preview(actor,q.row.key);return !live.ok?live.msg:
        live.before!==q.before||!live.candidates.some(p=>p.id===confirmedTemplate)||
        document.getElementById('m370LookChoice')?.value!==confirmedTemplate?'立绘未加载或方案已变化，请重新确认。':'';},
      onConfirm:source=>service.buy(actor.id,q.row.key,source,{before:q.before,templateId:confirmedTemplate}),
      onResult
    });
  }
  function beauty(ui,notice,focus,position){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const service=window.M3Beauty, model=api(), p=profile(actor);
    const actual=q=>q.ok?(q.row.makeover?'可选 '+q.candidates.length+' 款'+(q.gender==='F'?'女士':'男士')+'立绘':q.row.selfDescription?'解锁经历自述 · 不改经历记录和次数':
      ['身体值 +'+q.body,...q.stats.map(stat=>stat.label+' +'+stat.gain)].join(' · ')):'';
    const blocked=q=>!q.ok?q.msg:!q.hasChange?'身体值和本项目关联的属性都已满。':'';
    const visible=service.catalog.filter(row=>!row.selfDescription||window.CountyChronicle.data(window.GameEngine.state).adults);
    const cards=rows=>rows.map(row=>{
      const q=service.preview(actor,row.key);
      return item(ui,actor,{id:'beauty-'+row.key,label:row.name,info:row.desc+' '+actual(q),price:row.price},blocked(q));
    }).join('');
    openPanel(ui,'美容医院',actor,
      '<p class="county-plan">身体值 '+window.M3Body.score(actor.id)+'/'+window.M3Body.capacity(actor.id)+' · 魅力 '+p.charm+' · 性感 '+p.appeal+' · 风骚 '+p.flirt+'</p>'+
      '<p class="item-desc">办理后立即生效，并记入「我的外观 → 道具历史」。只改变游戏属性，不产生背包物品、不占装备槽，也不改变生育或亲密意愿。</p>'+
      catalogSection('beauty-care','身体护理',cards(visible.filter(row=>!row.makeover&&!row.selfDescription)))+
      catalogSection('beauty-look','立绘焕新',cards(visible.filter(row=>row.makeover)))+
      (visible.some(row=>row.selfDescription)?catalogSection('beauty-record','档案服务',cards(visible.filter(row=>row.selfDescription))):'')+
      actions(button('beauty-history','查看道具历史')+(service.selfDescription(actor.id)?button('beauty-description','编辑经历自述'):'')),root=>{
        // The self-description editor lives in personal settings (私密档案), not on the profile page.
        listen(root,'beauty-description',()=>{if(sameActor(actor))(model.settings||model.openOwnProfile)(ui,{keepPrivateHistory:true});});
        listen(root,'beauty-history',()=>window.M3Body.open(ui,{onBack:()=>beauty(ui),backLabel:'返回美容医院',historyFocus:true}));
        if(position&&focus)restorePurchase(root,focus,position);
        for(const row of visible)listen(root,'beauty-'+row.key,event=>{
          const q=service.preview(actor,row.key),failure=blocked(q);
          if(failure){ui.toast?.(failure,'warn');return;}
          const onResult=(out,pos)=>{if(out.ok)ui.renderAll?.();beauty(ui,{...out,inlineReceipt:true},btnSelector('beauty-'+row.key),pos);};
          if(row.makeover)return makeoverCheckout(ui,actor,event.currentTarget,q,onResult);
          confirmPurchase(ui,actor,event.currentTarget,{title:'确认办理 · '+row.name,cost:row.price,
            description:row.selfDescription?row.desc:'加成以当前上限为准，取消不会扣款。',
            extraHtml:'<p class="county-plan">'+safe(ui,actual(q))+'</p>',cancelId:'beauty-cancel',confirmId:'beauty-confirm',
            validate:()=>{const live=service.preview(actor,row.key);return blocked(live)||(actual(live)!==actual(q)?'属性已变化，请重新核对加成。':'');},
            onConfirm:source=>service.buy(actor.id,row.key,source),
            onResult});
        });
      },{backTo:()=>open(ui,'beauty'),notice,focus});
  }
  function pelvicRepairReason(actor,e,health){
    if(!adult(actor)||actor.gender!=='F')return '仅限成年女性角色办理。';
    if(!health)return '部位健康系统暂不可用。';
    const zReason=health.specialRepairReason?.(e,actor.id,'pelvis');
    if(zReason)return zReason;
    if(health.pelvicScore(e,actor.id)>=60&&!health.pelvicInjury(e,actor.id))
      return '对应部位健康度已达 60，且没有撕裂状态。';
    return '';
  }
  function clinic(ui,notice,focus){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const p=profile(actor),ageReason=adult(actor)?'':'仅成年人物可办理。';
    const flirtVal=Number(p.flirt)||0;
    const flirtReason=ageReason||(flirtVal>=100?'风骚值已达上限 100。':'');
    const pregActive=isCurrentlyPregnant(window.GameEngine,actor);
    const termReason=ageReason||(actor.gender!=='F'?'仅限女性角色办理。':!pregActive?'当前未处于怀孕状态。':'');
    const curEnergy=api()?.getEnergy?api().getEnergy(actor.id):100;
    const isND=curEnergy<0,e=window.GameEngine,health=window.M3174ProfileHealth;
    const repairReason=pelvicRepairReason(actor,e,health);
    const currentHealth=health?.read(e,actor.id);
    // General wellness only changes the independent overall game value.
    // Zero health still uses the existing dedicated repair; no injury or part is cleared.
    const wholeScore=()=>health?.read(e,actor.id).overall??100;
    const wellnessReason=()=>ageReason||(!health?'健康系统暂不可用。':
      api().getEnergy(actor.id)<0?'请先办理急救。':wholeScore()===0?'个人健康度为 0，请先选择个人健康修复。':
      wholeScore()>=100?'个人健康度已满，不必付费。':'');
    const wellness={id:'whole-wellness',label:'全身调理',price:100,walletSource:'personal',
      info:'个人健康度 '+wholeScore()+' → '+Math.min(100,wholeScore()+20)+' / 100。仅恢复个人整体健康度，不改变部位、整洁度或特殊状态。'};
    const genericParts=[...(currentHealth?.overall===0?[{id:'overall',label:'个人',value:0}]:[]),...(currentHealth?.parts||[])].filter(part=>part.value===0&&(part.id!=='pelvis'||actor.gender!=='F')&&
      // 有专项疗程的部位只列在「特殊状态与疗程」里，不再放一个点不了的价格。
      (part.id==='overall'||!health?.specialRepairReason?.(e,actor.id,part.id)));
    const genericRows=genericParts.map(part=>({id:'repair-'+part.id,part:part.id,label:part.label+'健康修复',price:200,
      walletSource:'personal',info:'健康度 0 → 60。个人钱包支付，只恢复这一部位，不改变整洁度。'}));
    const genericReason=row=>ageReason||(health?.specialRepairReason?.(e,actor.id,row.part)||'')||
      ((row.part==='overall'?health.read(e,actor.id).overall:health.read(e,actor.id).parts.find(part=>part.id===row.part)?.value)===0?'':'这一部位不需要修复。');
    const clinicRows=(health?.clinicTreatments||[]).map(service=>({
      id:'clinic-treatment-'+service.id,serviceId:service.id,label:service.label,price:service.price,walletSource:'personal',
      priceLabel:service.price===0?'免费':cash(service.price)+(service.days>1?'/ 次':''),
      info:(health.clinicProgress(e,actor.id,service.id)||(service.days>1?'共 '+service.days+(service.consecutive?' 天，须连续治疗。':' 次。'):''))+
        (service.price&&service.days>1?'合计 '+cash(service.price*service.days)+'。':'')+health.clinicEffect(service.id)
    }));
    const clinicReason=row=>ageReason||health.clinicReason(e,actor.id,row.serviceId);
    const clinicOn=row=>Boolean(!ageReason&&health.clinicReason(e,actor.id,row.serviceId)!=='当前没有对应的特殊状态。');
    const clinicNeeded=clinicRows.filter(clinicOn),clinicIdle=clinicRows.filter(row=>!clinicOn(row));

    const consult=adult(actor)&&health?.clinicConsult?health.clinicConsult(e,actor.id):{items:[],toAdd:[],dailyCost:0,estTotalCost:0,maxDays:0};
    const activePlan=adult(actor)&&health?.activeClinicState?health.activeClinicState(e,actor.id):{items:[],count:0,maxRemaining:0,pendingToday:[],todayCost:0,doneToday:false};
    const consultSummaryHtml=consult.items.length
      ?'<ul class="item-desc" style="margin:6px 0;padding-left:18px;">'+consult.items.map(it=>'<li>'+safe(ui,it.label)+' · 剩 '+it.remaining+' / '+it.days+(it.consecutive||it.days===1?' 天 · ':' 次 · ')+(it.price===0?'免费':cash(it.price)+'/次')+(it.inQueue?'（已在疗程）':'')+'</li>').join('')+'</ul>'+
        '<p class="item-desc">最长疗程 '+consult.maxDays+' 天 · 单日预估 '+cash(consult.dailyCost)+' · 剩余总计约 '+cash(consult.estTotalCost)+'</p>'+
        (consult.toAdd.length?'<button type="button" class="btn-primary" data-clinic-submit-plan>一键提交治疗方案（'+consult.toAdd.length+' 项）</button>':'<p class="item-desc">匹配项目已全部在治疗队列中。</p>')+
        '<p class="item-desc">每项每天只收一次费'+(consult.items.some(x=>x.consecutive&&x.days>1)?'；连续疗程漏一天要从头开始':'')+'。</p>'
      :'<p class="item-desc">当前未检出需要华佗诊所疗程处理的特殊状态或归零部位。</p>';
    const autoConsultBox=adult(actor)?'<section class="county-plan" id="m32187ClinicFlow" style="display:flex;flex-direction:column;align-items:stretch;gap:8px;width:100%;box-sizing:border-box;">'+
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">'+
      '<button type="button" class="btn-subtle" data-clinic-consult>自动问诊'+(consult.items.length?' · '+consult.items.length+' 项待治':'')+'</button>'+
      (activePlan.count?'<button type="button" class="btn-primary" data-clinic-advance '+(activePlan.doneToday?'disabled':'')+'>治疗中 · '+activePlan.count+' 项 · 剩 '+activePlan.maxRemaining+' 天'+(activePlan.doneToday?'（今日已打卡）':' · 今日 '+cash(activePlan.todayCost))+'</button>':'')+
      '</div>'+
      '<div id="m32187ConsultResult" hidden>'+consultSummaryHtml+'</div></section>':'';
    const reviveReason=ageReason||(!isND?'当前未处于濒死状态（精力 '+curEnergy+'/'+energyCap(actor.id)+'）。':'');
    const recoveryReason=ageReason||(isND?'当前处于濒死状态，请先办理「起死回生（¥300,000）」。':curEnergy>=energyCap(actor.id)?'精力已满，无需恢复。':'');
    openPanel(ui,'华佗诊所',actor,
      '<p class="county-plan">精力 '+api().energyMarkup(actor.id)+' · '+safe(ui,protection(p))+(adult(actor)?' · 性感值 '+(Number(p.appeal)||0)+'/100 · 风骚值 '+flirtVal+'/100':'')+(pregActive?' · 怀孕中':'')+'</p><p class="item-desc">以下仅为游戏内设定，不代表医疗建议。</p>'+
      '<section class="r493-wellness"><div><strong>个人健康度 '+wholeScore()+'/100</strong><progress max="100" value="'+wholeScore()+'" aria-label="个人健康度"></progress></div>'+item(ui,actor,wellness,wellnessReason())+'</section>'+
      autoConsultBox+
      catalogSection('clinic-energy','急救与精力恢复',
        item(ui,actor,terms.revive,reviveReason)+item(ui,actor,{...terms.recovery,info:'精力 '+curEnergy+' → '+energyCap(actor.id)+'，一次回满。不改变健康度和特殊状态。'},recoveryReason))+
      (actor.gender==='F'||genericRows.length?catalogSection('clinic-parts','部位健康修复',
        (actor.gender==='F'?item(ui,actor,{...terms.pelvicRepair,info:'个人钱包支付。阴部健康度 '+(health?.pelvicScore(e,actor.id)??100)+
          '/100 → '+Math.max(60,health?.pelvicScore(e,actor.id)??100)+'/100，清除对应撕裂状态。不改变整洁度。'},repairReason):'')+
        genericRows.map(row=>item(ui,actor,row,genericReason(row))).join('')):'')+
      (clinicRows.length?catalogSection('clinic-treatments','特殊状态与疗程',
        (clinicNeeded.length?clinicNeeded.map(row=>item(ui,actor,row,clinicReason(row))).join(''):'<p class="item-desc">目前没有需要治疗的特殊状态。</p>')+
        (clinicIdle.length?'<details class="r494-idle"><summary>其他疗程价目 · '+clinicIdle.length+' 项（现在用不到）</summary>'+clinicIdle.map(row=>item(ui,actor,row,clinicReason(row))).join('')+'</details>':'')):'')+
      catalogSection('clinic-care','生育与防护',
      item(ui,actor,terms.temporary,ageReason||(p.sterile?'长期防护已经生效。':''))+
      item(ui,actor,p.sterile?terms.restore:terms.permanent,ageReason)+
      item(ui,actor,terms.terminatePregnancy,termReason))+
      catalogSection('clinic-adjust','形象调理',item(ui,actor,terms.flirtUpgrade,flirtReason)),root=>{
        if(!adult(actor))return;
        const again=(message,id)=>clinic(ui,message,id);
        const state=e.state,saved=model=>{try{return model.save()!==false;}catch{return false;}};
        const handleRepair=(row,reason,apply,success)=>listen(root,row.id,event=>{
          if(!root.isConnected||!sameActor(actor)||e.state!==state||event.currentTarget.disabled)return;
          const blocked=reason(),model=api();
          if(blocked){again({ok:false,msg:blocked},row.id);return;}
          const before=p.personalBalance;
          event.currentTarget.disabled=true;
          if(row.price>0&&!model.pay(row.price,actor.id,{source:'personal'})){
            again({ok:false,msg:'个人钱包余额不足，未扣款。'},row.id);return;
          }
          let undo,ok=false;
          try{undo=apply();if(row.id==='whole-wellness')window.R4DailyPanel?.note(p,before,p.personalBalance,'wellness');ok=typeof undo==='function'&&model.save()!==false;}catch{}
          if(!ok){
            undo?.();p.personalBalance=before;
            if(row.id==='whole-wellness')window.R4DailyPanel?.discardNote(p,before,before-row.price,'wellness');
            again({ok:false,msg:'存档失败，未扣款，也未改变健康状态。'},row.id);return;
          }
          ui.renderAll?.();
          again({ok:true,msg:(row.price?'已支付 '+cash(row.price)+'。':'已完成本次免费治疗。')+
            (typeof success==='function'?success():success)},row.id);
        });
        handleRepair(wellness,wellnessReason,()=>{
          const old=Object.getOwnPropertyDescriptor(p,'health174');
          p.health174={...p.health174,overall:Math.min(100,wholeScore()+20)};
          return ()=>{if(old)Object.defineProperty(p,'health174',old);else delete p.health174;};
        },()=> '全身调理完成，个人健康度 '+wholeScore()+'/100。');
        handleRepair(terms.pelvicRepair,()=>pelvicRepairReason(actor,e,health),()=>health.repairPelvic(p),
          '阴部健康度已修复至至少 60，已清除对应撕裂状态。');
        for(const row of genericRows)handleRepair(row,()=>genericReason(row),()=>health.repairPart(p,row.part),row.label+'完成，健康度恢复至 60。');
        root.querySelector('[data-clinic-consult]')?.addEventListener('click',()=>{
          const box=root.querySelector('#m32187ConsultResult');
          if(box)box.hidden=!box.hidden;
        });
        root.querySelector('[data-clinic-submit-plan]')?.addEventListener('click',event=>{
          if(!root.isConnected||!sameActor(actor)||e.state!==state||event.currentTarget.disabled)return;
          const model=api(),res=health.submitClinicPlan(e,p,consult.toAdd.map(x=>x.id));
          if(!res.added.length){again({ok:false,msg:'当前没有需要新增的治疗项目。'});return;}
          event.currentTarget.disabled=true;
          if(!saved(model)){res.undo();again({ok:false,msg:'存档失败，治疗方案未提交。'});return;}
          ui.renderAll?.();
          again({ok:true,msg:'已将 '+res.added.length+' 项疗程加入治疗队列。请按治疗天数每天点击「治疗中」推进。'});
        });
        root.querySelector('[data-clinic-advance]')?.addEventListener('click',event=>{
          if(!root.isConnected||!sameActor(actor)||e.state!==state||event.currentTarget.disabled)return;
          const model=api(),liveState=health.activeClinicState(e,actor.id);
          if(!liveState.pendingToday.length){again({ok:false,msg:'今日疗程已全部打卡，请下一游戏日再来。'});return;}
          const before=p.personalBalance;
          event.currentTarget.disabled=true;
          if(liveState.todayCost>0&&!model.pay(liveState.todayCost,actor.id,{source:'personal'})){
            again({ok:false,msg:'个人钱包余额不足（今日需 '+cash(liveState.todayCost)+'），未扣款、未推进疗程。'});return;
          }
          const res=health.advanceClinicDay(e,p,actor.id);
          if(!saved(model)){res.undo();p.personalBalance=before;again({ok:false,msg:'存档失败，今日疗程未推进、未扣款。'});return;}
          ui.renderAll?.();
          const msg='今日治疗完成'+(res.totalCost?'（支付 '+cash(res.totalCost)+'）':'')+'：'+
            (res.completed.length?'已痊愈解除 '+res.completed.join('、')+'。':'')+
            (res.advanced.length?'继续推进 '+res.advanced.join('、')+'（次日可再点击）。':'');
          again({ok:true,msg});
        });
        for(const row of clinicRows)handleRepair(row,()=>clinicReason(row),()=>health.clinicTreat(e,p,row.serviceId),
          ()=>health.clinicProgress(e,actor.id,row.serviceId)||row.label+'完成，已解除对应状态。');
        listen(root,'temporary',()=>buy(ui,actor,terms.temporary,q=>{
          q.contraceptionUntil=Math.max(day(),Number(q.contraceptionUntil)||0)+7;
        },again,{fields:['contraceptionUntil']}));
        listen(root,'permanent',()=>buy(ui,actor,terms.permanent,q=>{q.sterile=true;},again,{fields:['sterile']}));
        listen(root,'restore',()=>buy(ui,actor,terms.restore,q=>{q.sterile=false;},again,{fields:['sterile']}));
        listen(root,'revive',()=>{
          if(!sameActor(actor)){open(ui);return;}
          const curE=api()?.getEnergy?api().getEnergy(actor.id):100;
          if(curE>=0){again({ok:false,msg:'当前未处于濒死状态，无需办理起死回生。'},'revive');return;}
          buy(ui,actor,terms.revive,()=>api().setEnergy(actor.id,0),(result,id)=>again(
            result.ok?{ok:true,msg:'【起死回生】已扣除 ¥300,000，精力恢复至 0 并解除濒死限制。如需继续活动，请再使用「恢复大法（¥500）」。'}:result,id
          ),{fields:['energy','staminaReserve347']});
        });
        listen(root,'recovery',()=>{
          if(!sameActor(actor)){open(ui);return;}
          const curE=api()?.getEnergy?api().getEnergy(actor.id):100;
          if(curE<0){again({ok:false,msg:'当前处于濒死状态，请先办理「起死回生（¥300,000）」。'},'recovery');return;}
          if(curE>=energyCap(actor.id)){again({ok:false,msg:'当前精力已满，无需使用恢复大法。'},'recovery');return;}
          buy(ui,actor,terms.recovery,()=>{
            api()?.setEnergy?.(actor.id,energyCap(actor.id));
          },again,{fields:['energy','staminaReserve347']});
        });
        listen(root,'terminatePregnancy',()=>{
          if(!sameActor(actor)){open(ui);return;}
          const res=terminatePregnancyFor(actor);
          if(res.ok)ui.renderAll?.();
          ui.toast?.(res.msg,res.ok?'jade':'warn');
          again(res,'terminatePregnancy');
        });
        listen(root,'flirtUpgrade',()=>{
          const people=window.FamilyLife?.roster?.(window.GameEngine)?.get(actor.id)||[actor];
          buy(ui,actor,terms.flirtUpgrade,q=>{
            const next=Math.min(100,(Number(q.flirt)||0)+5);
            q.flirt=next;for(const c of people)c.flirt=next;
          },again,{fields:['flirt'],snapshots:[...people].map(c=>remember(c,['flirt']))});
        });
      },{backTo:()=>open(ui,'clinic'),notice,focus:focus?btnSelector(focus):''});
  }
  function shop(ui,notice,focus,position){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const p=profile(actor),atMax=v=>(Number(v)||0)>=100;
    openPanel(ui,'华润商场',actor,
      catalogSection('mall-look','形象护理',
      '<p class="county-plan">魅力 '+(Number(p.charm)||0)+'/100 · 性感值 '+(Number(p.appeal)||0)+'/100</p>'+
      item(ui,actor,terms.grooming,atMax(p.appeal)?'性感值已达上限。':'')+
      item(ui,actor,terms.fashion,atMax(p.charm)?'魅力已达上限。':''))+
      catalogSection('mall-skills','能力提升',
      '<p class="county-plan">耐心 '+(actor.patience??65)+'/100 · 社交力 '+p.socialSkill+'/100 · 生活力 '+p.lifeSkill+'/100</p>'+
      item(ui,actor,terms.patience,atMax(actor.patience)?'耐心已达上限。':'')+
      item(ui,actor,terms.social,atMax(p.socialSkill)?'社交力已达上限。':'')+
      item(ui,actor,terms.life,atMax(p.lifeSkill)?'生活力已达上限。':''))+
      catalogSection('mall-services','试衣与升级服务',
      actions(button('wardrobe','服装与配饰换装 · ¥120',true)+button('growth','升级外观 / 家境 / 生活 / 心事')+button('goto-salon','前往名媛管理铺（改性格）'))),root=>{
        if(position&&focus)restorePurchase(root,btnSelector(focus),position);
        const returnFrom=(id,event,next)=>{const pos=purchasePosition(event.currentTarget);next(()=>shop(ui,null,id,pos));};
        listen(root,'wardrobe',event=>returnFrom('wardrobe',event,onBack=>wardrobe(ui,null,{onBack})));
        listen(root,'growth',event=>returnFrom('growth',event,onBack=>window.N2Growth.open(ui,'','',{onBack})));
        listen(root,'goto-salon',()=>salon(ui));
        const current={
          grooming:()=>profile(actor).appeal,fashion:()=>profile(actor).charm,
          patience:()=>api().actor()?.patience??65,social:()=>profile(actor).socialSkill,life:()=>profile(actor).lifeSkill
        };
        for(const [id,get] of Object.entries(current))listen(root,id,event=>{
          const row=terms[id];
          confirmPurchase(ui,actor,event.currentTarget,{title:'确认购买 · '+row.label,cost:row.price,description:row.info,
            validate:()=>atMax(get())?'该属性已达上限，没有扣款。':'',
            onConfirm:source=>{
              const next=Math.min(100,(Number(get())||0)+5);
              const people=id==='patience'?window.FamilyLife.roster(window.GameEngine).get(actor.id)||[actor]:[];
              const field={grooming:'appeal',fashion:'charm',social:'socialSkill',life:'lifeSkill'}[id];
              return paidChange(actor,row,p=>{
                if(id==='patience'){for(const q of people)q.patience=next;}
                else p[field]=next;
              },{source,fields:field?[field]:[],snapshots:[...people].map(q=>remember(q,['patience']))});
            },
            onResult:(result,pos)=>{if(result.ok)ui.renderAll?.();shop(ui,{...result,inlineReceipt:true},id,pos);}});
        });
      },{backTo:()=>open(ui,'shop'),notice,focus:focus?btnSelector(focus):''});
  }
  function wardrobe(ui,notice,{onBack}={}){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const fee=120;
    openPanel(ui,'华润商场 · 服装与配饰试衣间',actor,
      '<p class="item-desc">与红娘面板六项衣橱（气质、色调、配饰、面料、妆发、配色）完全一致，可自由试穿预览，确认保存需支付 '+cash(fee)+'；保存后红娘与个人模式立绘同步生效。</p>'+
      '<div class="n2-fitting"><div class="profile-modal-portrait">'+window.PortraitEngine.renderPortraitSVG(actor,{mood:'calm',ignoreDivorce:true})+'</div>'+
      '<div id="portraitCloset">'+ui.wardrobeFields(actor)+'</div></div>',root=>{
        ui.bindWardrobe(actor,{},true,{fee,confirmPurchase:(trigger,apply)=>{
          confirmPurchase(ui,actor,trigger,{title:'确认保存试衣装扮',cost:fee,description:'保存当前预览。取消后仍可继续试穿，不扣款。',
            onConfirm:source=>apply(source)});
        },onSaved:()=>{
          const walletEl=root.querySelector('.n2-street-wallet strong');
          if(walletEl)walletEl.textContent=cash(Number(profile(actor).balance)||0);
        }});
      },{backTo:onBack||(()=>shop(ui,null,'wardrobe')),backLabel:'返回商场',notice});
  }
  function salon(ui,notice,focus){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const traits=window.GAME_CONFIG.MAIN_TRAITS||{};
    const adultOn=window.HouseholdRelations?.adults?.(window.GameEngine)===true;
    const cur=traits[actor.mainTrait];
    const fee=900;
    const trainingFee=adultFee(actor,20000),keyFee=adultFee(actor,1000);
    const rows=Object.entries(traits).filter(([id,t])=>id!==actor.mainTrait&&(!t.adultOnly||adultOn)).map(([id,t])=>({
      id:'trait-'+id,traitId:id,label:'重塑性格：'+t.name,price:fee,
      info:(t.desc||'改变核心性格特质')+(t.quote?' · 「'+t.quote+'」':'')
    }));
    openPanel(ui,'名媛管理铺 · 性格重塑',actor,
      (()=>{const rem=api()?.succubusTrainingRemainingDays?api().succubusTrainingRemainingDays(actor.id):0;const why=!adult(actor)?'仅限年满 18 岁的成年角色购买。':'';return item(ui,actor,{id:'succubus-training',label:'性奴魅魔培训',price:trainingFee,info:'限时 3 天：亲密类活动精力减半、收益翻倍；人体盛宴仅需 20 精力且免孕检拿奖。'+(rem>0?'（当前生效中 · 剩 '+rem+' 天，重复购买刷新为 3 天）':'')},why);})()+
      (()=>{const rem=api()?.succubusTrainingRemainingDays?api().succubusTrainingRemainingDays(actor.id):0;const bought=Boolean(profile(actor).sexKeyPurchasedForTraining);const keyWhy=!adult(actor)?'仅限年满 18 岁的成年角色购买。':rem<=0?'需先完成「性奴魅魔培训」（生效期内）后方可购买。':bought?'本轮培训已限购 1 次，重新进行「性奴魅魔培训」后可再次购买。':'';return item(ui,actor,{id:'buy-sex-key',label:'道具·性钥匙',price:keyFee,info:'用于解锁并参加金钱当铺「五十度灰」活动（每次培训周期限购 1 次）。购买后可在「我的生活 → 我的物品」查看并使用。'},keyWhy);})()+
      '<details class="county-plan profile-fold" id="m3114SalonTraits"'+(focus?.startsWith('trait-')?' open':'')+'>'+
      '<summary>性格 · '+safe(ui,cur?.name||'未登记')+'</summary>'+
      (cur?.desc?'<p class="item-desc">当前性格：'+safe(ui,cur.desc)+'</p>':'')+
      '<p class="item-desc">可付费修改本人的核心性格，确认后同步到人物档案。</p>'+
      rows.map(row=>item(ui,actor,row)).join('')+'</details>'+
      actions(button('salon-growth','外观 / 家境 / 生活 / 心事升级')),root=>{
        listen(root,'succubus-training',()=>{
          if(!sameActor(actor)){open(ui);return;}
          if(!adult(actor)){salon(ui,{ok:false,msg:'性奴魅魔培训仅限年满 18 岁的成年角色购买。'},'succubus-training');return;}
          if(!api().pay(trainingFee,actor.id)){salon(ui,{ok:false,msg:'余额不足，需要 '+cash(trainingFee)+'，未扣款。'},'succubus-training');return;}
          const act=api().activateSuccubusTraining?api().activateSuccubusTraining(actor.id,3):{ok:false,msg:'暂无法启用培训。'};
          ui.renderAll?.();
          salon(ui,{ok:act.ok,msg:'已购入「性奴魅魔培训」（-'+cash(trainingFee)+'）：'+(act.msg||'')},'succubus-training');
        });
        listen(root,'buy-sex-key',()=>{
          if(!sameActor(actor)){open(ui);return;}
          if(!adult(actor)){salon(ui,{ok:false,msg:'道具·性钥匙仅限年满 18 岁的成年角色购买。'},'buy-sex-key');return;}
          const rem=api()?.succubusTrainingRemainingDays?api().succubusTrainingRemainingDays(actor.id):0;
          if(rem<=0){salon(ui,{ok:false,msg:'需先完成「性奴魅魔培训」（生效期内）后方可购买「道具·性钥匙」。'},'buy-sex-key');return;}
          const prof=profile(actor);
          if(prof.sexKeyPurchasedForTraining===true){salon(ui,{ok:false,msg:'本轮培训已限购 1 次，重新进行「性奴魅魔培训」后可再次购买。'},'buy-sex-key');return;}
          if(!api().pay(keyFee,actor.id)){salon(ui,{ok:false,msg:'余额不足，需要 '+cash(keyFee)+'，未扣款。'},'buy-sex-key');return;}
          prof.sexKeyPurchasedForTraining=true;
          window.N2Items?.addItem?.('sex_key',1,actor.id);
          api()?.save?.();
          ui.renderAll?.();
          ui.toast?.('已购入「道具·性钥匙」×1，已放入「我的物品」。','jade');
          salon(ui,{ok:true,msg:'已购入「道具·性钥匙」×1（-'+cash(keyFee)+'）。可在「我的生活 → 我的物品」点击「去使用」前往金钱当铺。'},'buy-sex-key');
        });
        listen(root,'salon-growth',()=>window.N2Growth.open(ui));
        const again=(message,id)=>salon(ui,message,id);
        for(const row of rows)listen(root,row.id,()=>{
          const people=window.FamilyLife.roster(window.GameEngine).get(actor.id)||[actor];
          buy(ui,actor,row,()=>{for(const q of people){q.mainTrait=row.traitId;q.knownMainTrait=true;}},again,
            {snapshots:[...people].map(q=>remember(q,['mainTrait','knownMainTrait']))});
        });
      },{backTo:()=>open(ui,'salon'),notice,focus:focus?btnSelector(focus):''});
  }
  function school(ui,notice,focus,selected){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const fast=window.A5Study?.fast(window.GameEngine,actor.id,actor),duration=fast?1:7;
    const growth=window.N2Growth,course=profile(actor).educationProgram;
    const schoolProgress=(time,remaining,total)=>{
      const left=Math.max(0,Math.min(total,Number(remaining)||0));
      return '<div class="m3114-school-progress"><span>第 '+time+' 天起领取</span><strong>'+
        (left?'剩 '+left+' 天':'可以领取')+'</strong><progress max="'+total+'" value="'+(total-left)+'" aria-label="课程学习进度"></progress></div>';
    };
    growth.migrateLegacySubjects?.(window.GameEngine);
    const learner=profile(actor),certs=growth.certificates(learner);
    const subject=course?.subject||selected||learner.studySubject||actor.studySubject||growth.defaultSubject||'社会学';
    const disciplines='<label class="n2-label">进修学科<select data-study82 '+(course?'disabled':'')+'>'+
      growth.availableSubjects(actor).map(x=>'<option value="'+x+'" '+(x===subject?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
      '<p class="item-desc">未指定学科时默认归入「社会学」。转修其他学科从本科开始，主档保留最高学历。院士为游戏荣誉。'+(fast?' 快速学习 · 新课 1 天，培训点数 ×10。':'')+'</p>'+
      (subject==='性教育'?'<p class="item-desc">性教育独立进修。取得本科、硕士、博士、院士时，性能力指数分别补至 19、20、21、22 级。已有更高等级保留。</p>':'')+
      '<details><summary>学历证书 · '+certs.length+' 份</summary>'+certs.map(x=>'<p>'+safe(ui,x.subject+' · '+x.edu+' · '+x.date)+'</p>').join('')+'</details>';
    const current=disciplines+'<p class="m3114-school-level">当前学历 <strong>'+safe(ui,actor.edu||'未登记')+'</strong></p>';
    const rows=growth.options('education',subject).map((row,index)=>({...row,id:'school-course-'+index,key:row.id,
      info:'下一档学历 · 第 '+(day()+duration)+' 天起可办理结业。'}));
    const ready=course&&Number.isSafeInteger(course.due)&&day()>=course.due;
    const content=course?
      '<p class="m3114-school-course">在读 · <strong>'+safe(ui,course.from)+' → '+safe(ui,course.to)+'</strong></p>'+
      schoolProgress(safe(ui,course.due),Number(course.due)-day(),course.days||7)+
      (ready?actions(button('school-finish','免费办理结业',true)):''):
      rows.length?'<p class="item-desc">选择下一档学历。报名当天付款，学习满 '+duration+' 天后回学校结业；报名不立即改变学历。</p>'+
        rows.map(row=>item(ui,actor,row)).join(''):
        '<p class="item-desc">当前已达到进修学校可授予的最高学历。</p>';
    const xp=window.M3Experience,showTraining=adult(actor)&&xp?.enabled();
    const training=showTraining?xp.trainingCourse(window.GameEngine,actor.id):null;
    const knowledge=showTraining?'<section class="m3114-school-card"><details class="m3114-school-fold" id="m39SchoolTraining" '+(notice?.training||training?'open':'')+'>'+
      '<summary><strong>性知识培训</strong><small>'+(training?'已报名':'5 个档位')+'</small></summary>'+
      (training?'<p class="m3114-school-course">在读 · <strong>'+training.points+' 点档</strong></p>'+
        schoolProgress(training.due,training.remaining,training.fast?1:xp.trainingTiers.find(t=>t.points===training.points)?.days||7)+
        (!training.remaining?actions(button('trainingFinish','领取培训成果',true)):''):
        '<p class="item-desc">结业后增加性能力指数，不改变学历或实际性经历。</p>'+
        xp.trainingTiers.map(row=>item(ui,actor,{...row,price:adultFee(actor,row.price),id:'knowledge-'+row.points,label:(row.points*(fast?10:1))+' 点',
          info:'学习 '+(fast?1:row.days)+' 天后可结业。'})).join(''))+'</details></section>':'';
    openPanel(ui,'临江进修学校',actor,'<div class="m3114-school"><section class="m3114-school-card"><h3>学历进修</h3>'+current+content+'</section>'+knowledge+'</div>',root=>{
      const pick=root.querySelector('[data-study82]');
      if(pick)pick.onchange=()=>{if(sameActor(actor))school(ui,null,null,pick.value);};
      listen(root,'trainingFinish',event=>{
        if(!root.isConnected||!sameActor(actor))return;
        event.currentTarget.disabled=true;
        const r=xp.finishTraining(actor.id);
        if(r.ok)ui.renderAll?.();
        school(ui,{...r,training:true});
      });
      if(showTraining&&!training)for(const tier of xp.trainingTiers)listen(root,'knowledge-'+tier.points,()=>{
        if(!sameActor(actor))return open(ui);
        const source=api().walletMode(actor.id), price=adultFee(actor,tier.price);
        const r=xp.buyTraining(actor.id,tier.points,{source,quotedPrice:price});
        if(r.ok)ui.renderAll?.();
        school(ui,{...r,training:true},'knowledge-'+tier.points);
      });
      listen(root,'school-finish',event=>{
        if(!sameActor(actor)){open(ui);return;}
        event.currentTarget.disabled=true;
        school(ui,growth.finish());
      });
      for(const row of rows)listen(root,row.id,()=>{
        if(!sameActor(actor)){open(ui);return;}
        const source=api().walletMode(actor.id);
        openPanel(ui,'确认报名：'+(subject?subject+' · ':'')+row.label,actor,
          '<p class="item-desc">从'+safe(ui,api().walletLabel(actor.id))+'支付报名费。第 '+(day()+duration)+' 天起可免费办理结业。</p>'+
          checkout(ui,actor,row.price)+actions(button('cancel','返回学校')+button('confirm','确认报名并支付',true)),dialog=>{
            listen(dialog,'cancel',()=>school(ui,null,row.id,subject));
            listen(dialog,'confirm',event=>{
              if(!sameActor(actor)){open(ui);return;}
              event.currentTarget.disabled=true;
              school(ui,growth.apply('education',row.key,{source,subject}),null,subject);
            });
          });
      });
    },{backTo:()=>open(ui,'school'),notice,focus:focus?btnSelector(focus):''});
  }
  function picker(ui,id,queryId,queryTitle,title,query){
    return '<div class="n2-street-picker"><label class="relationship-peer" for="'+queryId+'">'+queryTitle+
      '<input id="'+queryId+'" type="search" maxlength="40" value="'+safe(ui,query)+'"></label>'+
      '<label class="relationship-peer" for="'+id+'">'+title+'<select id="'+id+'"></select></label>'+
      '<p class="item-desc" id="'+id+'Matches" role="status"></p></div>';
  }
  function bindPicker(ui,root,{items,queryId,selectId,action,value,text,draftState,queryKey,selectionKey,onPick}){
    const query=root.querySelector('#'+queryId),select=root.querySelector('#'+selectId),submit=root.querySelector(btnSelector(action));
    if(!query||!select||!submit)return;
    const paint=()=>{
      draftState[queryKey]=query.value;
      const needle=query.value.trim().toLocaleLowerCase(),matches=needle?
        items.filter(entry=>text(entry).toLocaleLowerCase().includes(needle)):items;
      select.replaceChildren(new Option(matches.length?'请选择':'没有符合条件的选项',''),
        ...matches.map(entry=>new Option(text(entry),value(entry))));
      if(matches.some(entry=>value(entry)===draftState[selectionKey]))select.value=draftState[selectionKey];
      else draftState[selectionKey]='';
      select.disabled=!matches.length;
      root.querySelector('#'+selectId+'Matches').textContent=matches.length+' / '+items.length+' 项';
      submit.disabled=!select.value;
    };
    query.addEventListener('input',paint);
    select.addEventListener('change',()=>{draftState[selectionKey]=select.value;submit.disabled=!select.value;});
    paint();
    listen(root,action,()=>{
      const chosen=items.find(entry=>value(entry)===select.value);
      if(chosen)onPick(chosen);
    });
  }
  const careerGroups=[
    ['office','教育文职',/教师|老师|学生|学校|园长|讲师|教授|编辑|编剧|审计|会计|行政|文员|助理|律师|法务|工程师|设计师|财务|主任|秘书|程序|档案|公务|村委|博士|研究|咨询/],
    ['care','医疗照护',/医师|医生|护士|药|理疗|护理|护工|月嫂|诊所|康复|兽医|心理/],
    ['food','餐饮零售',/餐|厨|茶|酒|咖啡|奶茶|糕|点心|店主|店员|摊|零售|超市|售货|导购|花店|收银|小卖|便利店/],
    ['transport','交通物流',/司机|骑手|快递|运输|出租|邮递|车站|物流|航运|航海|售票|乘务|送货|导游/],
    ['trade','农业工艺与制造',/农|建筑|工地|农民工|钳|焊|维修|装修|瓦工|木工|铁匠|电工|装配|工人|机械|厂|裁缝|制陶|纺|手艺|渔/],
    ['creative','文体与服务',/影|演员|明星|舞|模特|裸模|摄影|画|艺术|主播|音乐|歌|剪辑|体育|教练|保安|社区|保洁|美容|按摩|助教|讲解|主持|演出/],
    ['other','自由职业与其他',/.*/]
  ];
  const jobGroup=job=>careerGroups.find(x=>x[2].test(job));
  const normalizeJob=str=>String(str??'').normalize('NFKC').trim().toLocaleLowerCase('zh-CN');
  function careers(ui,notice,focus){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const model=api(),D=draft(actor),jobs=[...new Set(model.careers?.()||[])].filter(job=>typeof job==='string'&&job&&job!==actor.job);
    const catalog=jobs.map(name=>({name,group:jobGroup(name)})),pageSize=5;
    const activeTabs=[['all','全部'],...careerGroups.filter(([k])=>catalog.some(x=>x.group[0]===k))];
    const quotedSource=model.walletMode(actor.id),quotedFee=model.careerFee;
    openPanel(ui,'劳务市场',actor,'<p class="county-plan">当前职业：<strong>'+safe(ui,actor.job||'未登记')+'</strong></p>'+
      '<p class="item-desc">只显示符合当前人物条件的职业。换职手续费 '+cash(quotedFee)+'，从'+safe(ui,model.walletLabel(actor.id))+'扣除。</p>'+
      (window.N2Work?actions(button('work','工作与工资')):'')+
      (jobs.length?'<section class="m3127-career-picker"><label class="n2-label" for="n2CareerQuery">搜索职业'+
        '<input type="search" id="n2CareerQuery" value="'+safe(ui,D.jobQuery||'')+'" placeholder="按职业或分类搜索" autocomplete="off"></label>'+
        '<div class="county-choices m3127-career-tabs" aria-label="职业分类">'+activeTabs.map(([key,label])=>
          '<button type="button" class="btn-subtle" data-m3127-career-group="'+key+'" aria-pressed="false">'+label+'</button>').join('')+'</div>'+
        '<p class="item-desc" id="m3127CareerCount" role="status"></p><div id="m3127CareerRows" class="m3127-career-rows"></div>'+
        '<div class="county-choices m3127-career-pages">'+button('career-prev','上一页',true)+button('career-next','下一页',true)+'</div>'+
        '<p class="item-desc" id="m3127CareerSelected" role="status"></p>'+actions(button('apply','确认换工作',true))+'</section>':
        '<p class="county-plan">当前暂无其他可选职业。</p>'),root=>{
        listen(root,'work',()=>window.N2Work?.open(ui,{onBack:()=>careers(ui,null,btnSelector('work'))}));
        const query=root.querySelector('#n2CareerQuery'),list=root.querySelector('#m3127CareerRows');
        if(!query||!list)return;
        const prev=root.querySelector(btnSelector('career-prev')),next=root.querySelector(btnSelector('career-next'));
        const pageInfo=root.querySelector('#m3127CareerCount'),selected=root.querySelector('#m3127CareerSelected'),apply=root.querySelector(btnSelector('apply'));
        const tabs=[...root.querySelectorAll('[data-m3127-career-group]')];
        let group=activeTabs.some(([key])=>key===D.jobGroup)?D.jobGroup:'all',page=Number.isSafeInteger(D.jobPage)?D.jobPage:0;
        const filtered=()=>catalog.filter(row=>{
          const needle=normalizeJob(query.value);
          return (group==='all'||row.group[0]===group)&&(!needle||[row.name,row.group[1]].some(x=>normalizeJob(x).includes(needle)));
        });
        function refresh(preserveFocus=false){
          const oldFocus=preserveFocus?document.activeElement?.dataset?.m3127Job:'',matches=filtered();
          const pages=Math.max(1,Math.ceil(matches.length/pageSize));
          page=Math.max(0,Math.min(page,pages-1));D.jobPage=page;D.jobGroup=group;D.jobQuery=query.value;
          if(!matches.some(row=>row.name===D.job))D.job='';
          tabs.forEach(tab=>{const on=tab.dataset.m3127CareerGroup===group;tab.setAttribute('aria-pressed',String(on));tab.classList.toggle('btn-primary',on);tab.classList.toggle('btn-subtle',!on);});
          pageInfo.textContent=matches.length?'找到 '+matches.length+' 项 · 第 '+(page+1)+' / '+pages+' 页':'没有符合条件的职业。';
          list.innerHTML=matches.slice(page*pageSize,page*pageSize+pageSize).map(row=>
            '<button type="button" class="btn-subtle m3127-career-row" data-m3127-job="'+safe(ui,row.name)+'" aria-pressed="'+String(row.name===D.job)+'">'+
            '<strong>'+safe(ui,row.name)+'</strong><small>'+row.group[1]+'</small></button>').join('');
          prev.disabled=!page;next.disabled=page>=pages-1;
          selected.textContent=D.job?'已选：'+D.job+' · 办理费 '+cash(quotedFee):'还未选择职业。';
          apply.disabled=!D.job;
          if(oldFocus)[...list.querySelectorAll('[data-m3127-job]')].find(b=>b.dataset.m3127Job===oldFocus)?.focus({preventScroll:true});
        }
        query.addEventListener('input',()=>{page=0;refresh();});
        tabs.forEach(tab=>tab.addEventListener('click',()=>{group=tab.dataset.m3127CareerGroup;page=0;refresh();}));
        list.addEventListener('click',event=>{
          const b=event.target.closest('[data-m3127-job]');
          if(!b||!list.contains(b))return;
          D.job=b.dataset.m3127Job;refresh(true);
        });
        listen(root,'career-prev',()=>{page--;refresh();});
        listen(root,'career-next',()=>{page++;refresh();});
        listen(root,'apply',event=>{
          if(!root.isConnected||!sameActor(actor)||event.currentTarget.disabled)return;
          if(model.walletMode(actor.id)!==quotedSource||model.careerFee!==quotedFee){careers(ui,{ok:false,msg:'费用或钱包已变化，请重新确认。'});return;}
          if(!D.job||!filtered().some(row=>row.name===D.job))return;
          event.currentTarget.disabled=true;
          const out=model.setCareer?.(D.job);
          if(out?.ok){D.job='';D.jobQuery='';D.jobPage=0;}
          careers(ui,{ok:Boolean(out?.ok),msg:out?.msg||'无法更换，请检查当前人物及职业条件。'});
        });
        refresh();
      },{backTo:()=>open(ui,'careers'),notice,focus});
  }
  function eligibleHotel(a,b,model){
    return Boolean(grown(a)&&grown(b)&&a.id!==b.id&&model.known(b.id)&&
      !window.FamilyLife?.related?.(window.GameEngine,a.id,b.id)&&[a,b].every(p=>
        p.privateCompanionIntimacyPreference!==false&&p.n2HotelPreference!==false&&!p.countyHouseholdPressure));
  }
  const hongxingMeals=[
    {id:'porridge',label:'清粥温水',price:0,gain:5},
    {id:'stirfry',label:'家常小炒',price:25,gain:10},
    {id:'ribs',label:'红烧排骨套餐',price:60,gain:15},
    {id:'feast',label:'招牌滋补全席',price:100,gain:20}
  ];
  function hongxing(ui,notice,focus){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const ndHx=nearDeathReason(actor);if(ndHx){open(ui,'clinic');ui.toast?.(ndHx,'warn');return;}
    const p=profile(actor),curDay=day();
    if(p.hongxingDay!==curDay){p.hongxingDay=curDay;p.hongxingCount=0;}
    const used=Number(p.hongxingCount)||0;
    const curE=api()?.getEnergy?api().getEnergy(actor.id):100;
    const dailyReason=used>=5?'今日已在红星饭店用餐 5 次，请明天再来。':'';
    const zeroReason=curE<=0?'精力已耗尽，休息与进食均无法恢复，请前往华佗诊所使用恢复大法。':'';
    const fullReason=curE>=energyCap(actor.id)?'精力已满，无需进食恢复。':'';
    const food=window.M3Body?.benefits(actor.id).food||0;
    openPanel(ui,'红星饭店',actor,
      '<p class="county-plan">当前精力 '+api().energyMarkup(actor.id)+' · 今日已用餐 '+used+'/5 次</p>'+
      '<p class="item-desc">每份基础恢复 5–20 精力，每人每天最多 5 次（精力为 0 时无法通过进食恢复）。'+(food?' 当前身体值：每餐额外 +'+food+'。':'')+'</p>'+
      hongxingMeals.map(m=>item(ui,actor,{id:m.id,label:m.label,info:'恢复精力 +'+(m.gain+food),price:m.price},zeroReason||dailyReason||fullReason)).join(''),root=>{
        for(const meal of hongxingMeals){
          listen(root,meal.id,()=>{
            if(!sameActor(actor)){open(ui);return;}
            const prof=profile(actor);
            if(prof.hongxingDay!==day()){prof.hongxingDay=day();prof.hongxingCount=0;}
            const eNow=api()?.getEnergy?api().getEnergy(actor.id):100;
            if(eNow<=0){hongxing(ui,{ok:false,msg:'精力已耗尽，休息与进食均无法恢复，请前往华佗诊所使用恢复大法。'},btnSelector(meal.id));return;}
            if((Number(prof.hongxingCount)||0)>=5){hongxing(ui,{ok:false,msg:'今日已在红星饭店用餐 5 次，请明天再来。'},btnSelector(meal.id));return;}
            if(eNow>=energyCap(actor.id)){hongxing(ui,{ok:false,msg:'当前精力已满，无需进食恢复。'},btnSelector(meal.id));return;}
            // 付款、精力和用餐次数一起保存；存档失败全部退回。
            let r;
            const out=paidChange(actor,meal,q=>{
              r=api().restoreEnergy(actor.id,meal.gain+(window.M3Body?.benefits(actor.id).food||0));
              q.hongxingCount=(Number(q.hongxingCount)||0)+1;
            },{fields:['energy','staminaReserve347','hongxingCount','hongxingDay']});
            if(!out.ok){hongxing(ui,out.msg.startsWith('当前钱包')?{ok:false,msg:'余额不足，需要 '+cash(meal.price)+'。'}:out,btnSelector(meal.id));return;}
            ui.renderAll?.();
            hongxing(ui,{ok:true,msg:`享用了「${meal.label}」，精力 +${r.gained}（${r.after}/${energyCap(actor.id)}），今日 ${prof.hongxingCount}/5 次。`},btnSelector(meal.id));
          });
        }
      },{backTo:()=>open(ui,'hongxing'),notice,focus:focus||''});
  }
  function checkFiftyShades(eng,actor){
    const reasons=[],warnings=[];
    if(!actor?.id)return {ok:false,reasons:['未选择有效角色。'],warnings};
    const p=profile(actor);
    if(!adult(actor))reasons.push('需年满 18 岁');
    if(actor.gender!=='F')reasons.push('仅限女性角色');
    if(window.M386ExperienceDetails&&!window.M386ExperienceDetails.allowsPreset(eng,actor,'fifty'))
      reasons.push('自定义接受范围未包含本项目的全部八类');
    const statGate=(label,value)=>{
      const n=Number(value)||0;
      if(n===0)warnings.push(label+'当前为 0');
      else if(!(n>90))reasons.push(label+'需大于 90（当前 '+n+'）');
    };
    statGate('魅力值',p.charm);statGate('性感值',p.appeal);statGate('风骚值',p.flirt);
    const appTier=Number(actor.appTier ?? actor.appearance?.appTier ?? 0)||0;
    if(appTier<3)reasons.push('外观需达到「美丽」及以上');
    const pregNow=isCurrentlyPregnant(eng,actor);
    const sterileNow=p.sterile===true;
    const protNow=Boolean(api()?.protected?.(actor.id));
    if(!api()?.infertile?.(actor.id)&&(pregNow||sterileNow||protNow)){
      reasons.push(pregNow?'当前已怀孕（需处于可怀孕状态）':sterileNow?'当前已绝育（需处于可怀孕状态）':'当前处于避孕保护期（需处于可怀孕状态）');
    }
    const keyWaived=api()?.chosenWorker?.(actor.id)===true;
    const keyCount=keyWaived?0:window.N2Items?.getCount?.('sex_key',actor.id)||0;
    if(!keyWaived&&keyCount<1)reasons.push('需持有「道具·性钥匙」≥ 1');
    const energy=api()?.getEnergy?api().getEnergy(actor.id):100;
    if(energy<0)warnings.push('精力当前为 '+energy+'（濒死）');
    else if(energy===0)warnings.push('精力当前为 0');
    return {ok:reasons.length===0,reasons,warnings,keyWaived};
  }
  function calcFiftyShadesReward(eng,actor){
    const base=500000;
    const virgin=!Boolean(window.PrivateHistory?.isLocked?.(eng,actor));
    const nonWorker=!isSexWorker(actor);
    const virginBonus=virgin?20000:0;
    const nonWorkerBonus=nonWorker?80000:0;
    const subtotal=base+virginBonus+nonWorkerBonus;
    const buff=Boolean(api()?.hasSuccubusTraining?.(actor?.id));
    const total=adultRevenue(actor,buff?subtotal*2:subtotal);
    return {base,virgin,virginBonus,nonWorker,nonWorkerBonus,subtotal,buff,total};
  }
  function pawn(ui,notice,focus){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const p=profile(actor),curE=api()?.getEnergy?api().getEnergy(actor.id):100;
    const sell=Number(p.sellBodyCount)||0,feast=Number(p.bodyFeastCount)||0,fifty=Number(p.fiftyShadesCount)||0;
    const ndMsg=nearDeathReason(actor);
    if(ndMsg)ui.toast?.(ndMsg+' 这是提示，不阻止打开当铺。','warn');
    const ageReason=adult(actor)?'':'仅限年满 18 岁的成年角色办理。';
    const zeroReason=curE<=0?'精力已耗尽，休息与进食均无法恢复，请前往华佗诊所使用恢复大法。':'';
    const blk=ageReason||zeroReason;
    const fsCheck=checkFiftyShades(window.GameEngine,actor);
    const fsBlk=fsCheck.ok?'':'未满足：'+fsCheck.reasons.join('、')+'。';
    const fsWarn=fsCheck.warnings?.length?'提示：'+fsCheck.warnings.join('、')+'。仅提示，不阻拦。':'';
    const fsReward=calcFiftyShadesReward(window.GameEngine,actor);
    const xp=window.M3Experience, projected=xp?.quote(actor,true)||0n;
    const bonusLine=projected?'<p class="item-desc">完成下列私密项目时另有经验酬金 '+xp.cash(projected)+'（入个人钱包）；劳力换钱不计。</p>':'';
    openPanel(ui,'金钱当铺',actor,
      '<p class="county-plan">当前精力 '+api().energyMarkup(actor.id)+' · 卖身 <strong>'+sell+'</strong> 次 · 人体盛宴 <strong>'+feast+'</strong> 次 · 五十度灰 <strong>'+fifty+'</strong> 次</p>'+
      '<p class="item-desc">仅限成年角色以精力值换取酬金。精力为 0 时须去华佗诊所使用「恢复大法」；濒死（-100）须先办理「起死回生」。</p>'+
      bonusLine+item(ui,actor,{id:'pawnLabor',label:'劳力换钱',info:'精力 -70',price:0,priceLabel:'+¥500'},blk)+
      item(ui,actor,{id:'pawnBeauty',label:'美丽换钱',info:'精力 −'+api().energyCost(actor.id,10,{bodyActivity:'intimacy'}).cost+' · 卖身次数 +1',price:0,priceLabel:'+'+cash(adultRevenue(actor,api().hasSuccubusTraining(actor.id)?2000:1000))},blk)+
      item(ui,actor,{id:'pawnFeast',label:'人体盛宴',info:'精力直接归零；专属 5 人次随机分到国人、黑人、白人、同性；卖身次数 +5、人体盛宴场次 +1。仅未怀孕、未绝育且未避孕的成年女性可同时怀孕并获得酬金。'+(api().infertile?.(actor.id)?'天生绝育：不会怀孕，照常拿酬金。':''),price:0,priceLabel:'最高 +'+cash(adultRevenue(actor,api().hasSuccubusTraining(actor.id)?20000:10000))},blk)+
      item(ui,actor,{id:'pawnFiftyShades',label:'五十度灰',info:(fsCheck.keyWaived?'天选小姐之人：无需钥匙，不扣背包库存；':'消耗「道具·性钥匙」×1；')+'卖身 +50、五十度灰 +1；八种类型各 +50，背景白人 +50（项目固定设定）；精力降至 -100（濒死），六项属性归 0，'+(api().infertile?.(actor.id)?'天生绝育不会怀孕':'怀孕（父亲未知）')+'，性经历永久固定。无性经历或非失足妇女可享额外加成'+(fsReward.buff?'（当前魅魔培训生效：总收益 ×2）':'')+'。'+(fsWarn?' '+fsWarn:''),price:0,priceLabel:'+'+cash(fsReward.total)},fsBlk)+
      ((sell>0||feast>0||fifty>0)?actions(button('pawnDisclose','向当前伴侣坦白过往（有分手/离婚风险）')):''),root=>{
        listen(root,'pawnLabor',()=>{
          if(!sameActor(actor)){open(ui);return;}
          if(!adult(actor)){pawn(ui,{ok:false,msg:'仅限年满 18 岁的成年角色办理。'});return;}
          const ec=api().canSpendEnergy(actor.id,'劳力换钱');
          if(!ec.ok){pawn(ui,{ok:false,msg:ec.msg});return;}
          const sp=api().spendEnergy(actor.id,70,'劳力换钱');
          api().credit(500,actor.id,{ledger:'shop75'});
          api().save();ui.renderAll?.();
          pawn(ui,{ok:true,msg:`【劳力换钱】已入账 +¥500。${sp.note}`},btnSelector('pawnLabor'));
        });
        listen(root,'pawnBeauty',()=>{
          if(!sameActor(actor)){open(ui);return;}
          if(!adult(actor)){pawn(ui,{ok:false,msg:'仅限年满 18 岁的成年角色办理。'});return;}
          const healthBlock=window.M386ExperienceDetails?.healthBlock?.(window.GameEngine,[actor],{activity:'pawn',confirmLow:true});
          if(healthBlock){pawn(ui,{ok:false,msg:healthBlock});return;}
          const ec=api().canSpendEnergy(actor.id,'美丽换钱');
          if(!ec.ok){pawn(ui,{ok:false,msg:ec.msg});return;}
          const sp=api().spendEnergy(actor.id,10,'美丽换钱',{bodyActivity:'intimacy'});
          window.PrivateHistory?.recordOne?.(window.GameEngine,actor,{activity:'pawn'});
          const prof=profile(actor);
          prof.sellBodyCount=(Number(prof.sellBodyCount)||0)+1;
          const roster=window.FamilyLife?.roster?.(window.GameEngine);
          for(const c of roster?.get?.(actor.id)||[actor]){c.sellBodyCount=prof.sellBodyCount;c.prostitutionCount=prof.sellBodyCount;}
          const xpNote=xp?.settle(actor)||'';
          const buff=Boolean(api().hasSuccubusTraining?.(actor.id));
          const reward=adultRevenue(actor,buff?2000:1000);
          api().credit(reward,actor.id,{ledger:'shop75'});
          api().save();ui.renderAll?.();
          pawn(ui,{ok:true,msg:`【美丽换钱】已入账 +¥${reward.toLocaleString('zh-CN')}${buff?'（魅魔培训 ×2）':''}，卖身次数累计 ${prof.sellBodyCount} 次。${sp.note}${xpNote}`},btnSelector('pawnBeauty'));
        });
        listen(root,'pawnFeast',()=>{
          if(!sameActor(actor)){open(ui);return;}
          if(!adult(actor)){pawn(ui,{ok:false,msg:'仅限年满 18 岁的成年角色办理。'});return;}
          const healthBlock=window.M386ExperienceDetails?.healthBlock?.(window.GameEngine,[actor],{activity:'feast',occurrences:pawnFeastOccurrences,confirmLow:true});
          if(healthBlock){pawn(ui,{ok:false,msg:healthBlock});return;}
          const ec=api().canSpendEnergy(actor.id,'人体盛宴');
          if(!ec.ok){pawn(ui,{ok:false,msg:ec.msg});return;}
          const buff=Boolean(api().hasSuccubusTraining?.(actor.id));
          const prof=profile(actor);
          const eng=window.GameEngine;
          // 先记这一场，再加场次；反过来这场会被当成旧记录重复计入
          window.PrivateHistory?.recordOne?.(eng,actor,{occurrences:pawnFeastOccurrences,activity:'feast'});
          prof.sellBodyCount=(Number(prof.sellBodyCount)||0)+pawnFeastOccurrences;
          prof.bodyFeastCount=(Number(prof.bodyFeastCount)||0)+1;
          const roster=window.FamilyLife?.roster?.(window.GameEngine);
          for(const c of roster?.get?.(actor.id)||[actor]){c.sellBodyCount=prof.sellBodyCount;c.prostitutionCount=prof.sellBodyCount;c.bodyFeastCount=prof.bodyFeastCount;}
          const pregNow=isCurrentlyPregnant(eng,actor);
          const sterileNow=prof.sterile===true;
          const protNow=Boolean(api().protected?.(actor.id));
          const canPreg=actor.gender==='F'&&!pregNow&&!sterileNow&&!protNow;
          const xpNote=xp?.settle(actor)||'';
          if(buff){
            const sp=api().spendEnergy(actor.id,20,'人体盛宴',{skipSuccubusHalve:true,bodyActivity:'intimacy'});
            if(canPreg){
              actor.isUnmarriedPregnant=true;
              actor.pregnancyFatherId='';
              actor.pregnancyFatherName='未知';
              actor.pregnancyUnknownFather=true;
              actor.pregnancyDueDay=day()+270;
            }
            api().credit(adultRevenue(actor,20000),actor.id,{ledger:'shop75'});
            api().save();ui.renderAll?.();
            pawn(ui,{ok:true,msg:`【人体盛宴 · 魅魔培训】免孕检直接入账 +${cash(adultRevenue(actor,20000))}${canPreg?'，已进入怀孕状态（父亲未知）':''}，卖身 ${prof.sellBodyCount} 次 · 人体盛宴 ${prof.bodyFeastCount} 次。${sp.note}${xpNote}`},btnSelector('pawnFeast'));return;
          }
          api().setEnergy(actor.id,0);
          if(actor.gender==='F'&&api().infertile?.(actor.id)){
            api().credit(adultRevenue(actor,10000),actor.id,{ledger:'shop75'});
            api().save();ui.renderAll?.();
            pawn(ui,{ok:true,msg:`【人体盛宴】精力已归零，天生绝育，没有怀孕，入账 +${cash(adultRevenue(actor,10000))}，卖身 ${prof.sellBodyCount} 次 · 人体盛宴 ${prof.bodyFeastCount} 次。${xpNote}`},btnSelector('pawnFeast'));return;
          }
          if(actor.gender!=='F'){
            api().save();ui.renderAll?.();
            pawn(ui,{ok:false,msg:`【人体盛宴】精力已归零，无法通过休息或进食恢复。因角色非女性无法受孕，本次无基础酬金，但卖身次数 +5、人体盛宴次数 +1（卖身 ${prof.sellBodyCount} 次 · 人体盛宴 ${prof.bodyFeastCount} 次），请前往华佗诊所使用恢复大法（¥500）。${xpNote}`},btnSelector('pawnFeast'));return;
          }
          if(pregNow||sterileNow||protNow){
            const why=pregNow?'当前已怀孕':sterileNow?'当前已绝育':'当前处于避孕保护期';
            api().save();ui.renderAll?.();
            pawn(ui,{ok:false,msg:`【人体盛宴】精力已归零，无法通过休息或进食恢复。因${why}无法受孕，本次无基础酬金，但卖身次数 +5、人体盛宴次数 +1（卖身 ${prof.sellBodyCount} 次 · 人体盛宴 ${prof.bodyFeastCount} 次），请前往华佗诊所使用恢复大法（¥500）。${xpNote}`},btnSelector('pawnFeast'));return;
          }
          actor.isUnmarriedPregnant=true;
          actor.pregnancyFatherId='';
          actor.pregnancyFatherName='未知';
          actor.pregnancyUnknownFather=true;
          actor.pregnancyDueDay=day()+270;
          api().credit(adultRevenue(actor,10000),actor.id,{ledger:'shop75'});
          api().save();ui.renderAll?.();
          pawn(ui,{ok:true,msg:`【人体盛宴】精力已归零，已进入怀孕状态（父亲未知），入账 +${cash(adultRevenue(actor,10000))}，卖身 ${prof.sellBodyCount} 次 · 人体盛宴 ${prof.bodyFeastCount} 次。请前往华佗诊所使用恢复大法（¥500）。${xpNote}`},btnSelector('pawnFeast'));
        });
        listen(root,'pawnFiftyShades',()=>{
          if(!sameActor(actor)){open(ui);return;}
          const eng=window.GameEngine;
          const healthBlock=window.M386ExperienceDetails?.healthBlock?.(window.GameEngine,[actor],{activity:'fifty',occurrences:pawnFiftyOccurrences,confirmLow:true});
          if(healthBlock){pawn(ui,{ok:false,msg:healthBlock});return;}
          const energyNow=api().getEnergy(actor.id);
          if(energyNow<=0)ui.toast?.(energyNow<0?'当前精力为 '+energyNow+'（濒死）。这是提示，不阻止参加。':'当前精力为 0。这是提示，不阻止参加。','warn');
          else{
            const ec=api().canSpendEnergy(actor.id,'五十度灰');
            if(!ec.ok){pawn(ui,{ok:false,msg:ec.msg});return;}
          }
          const chk=checkFiftyShades(eng,actor);
          if(chk.warnings?.length)ui.toast?.('提示：'+chk.warnings.join('、')+'。仅提示，不阻拦。','warn');
          if(!chk.ok){pawn(ui,{ok:false,msg:'暂无法参加「五十度灰」：'+chk.reasons.join('、')+'。'},btnSelector('pawnFiftyShades'));return;}
          const rewardInfo=calcFiftyShadesReward(eng,actor);
          if(!chk.keyWaived){
            const rm=window.N2Items?.removeItem?.('sex_key',1,actor.id);
            if(!rm?.ok){pawn(ui,{ok:false,msg:'消耗「道具·性钥匙」失败，请确认背包数量。'},btnSelector('pawnFiftyShades'));return;}
          }
          // Record before raising fiftyShadesCount: the experience floor counts 50 per completed Fifty Shades,
          // so recording afterwards counted these 50 twice. Same order as 人体盛宴.
          window.PrivateHistory?.recordOne?.(eng,actor,{occurrences:pawnFiftyOccurrences,activity:'fifty'});
          const prof=profile(actor);
          prof.sellBodyCount=(Number(prof.sellBodyCount)||0)+pawnFiftyOccurrences;
          prof.fiftyShadesCount=(Number(prof.fiftyShadesCount)||0)+1;
          prof.charm=0;prof.flirt=0;prof.appeal=0;prof.lifeSkill=0;prof.socialSkill=0;
          const roster=window.FamilyLife?.roster?.(eng);
          for(const c of roster?.get?.(actor.id)||[actor]){
            c.sellBodyCount=prof.sellBodyCount;
            c.prostitutionCount=prof.sellBodyCount;
            c.fiftyShadesCount=prof.fiftyShadesCount;
            c.charm=0;c.flirt=0;c.appeal=0;c.patience=0;c.lifeSkill=0;c.socialSkill=0;
            if(!api().infertile?.(actor.id)){
              c.isUnmarriedPregnant=true;
              c.pregnancyFatherId='';
              c.pregnancyFatherName='未知';
              c.pregnancyUnknownFather=true;
              c.pregnancyDueDay=day()+270;
            }
          }
          api().setEnergy(actor.id,-100);
          api().credit(rewardInfo.total,actor.id,{ledger:'shop75'});
          const xpNote=xp?.settle(actor)||'';
          api().save();
          ui.renderAll?.();
          const detailParts=['基础 '+cash(rewardInfo.base)];
          if(rewardInfo.virginBonus)detailParts.push('无性经历 +'+cash(rewardInfo.virginBonus));
          if(rewardInfo.nonWorkerBonus)detailParts.push('非失足妇女 +'+cash(rewardInfo.nonWorkerBonus));
          if(rewardInfo.buff)detailParts.push('魅魔培训总收益 ×2');
          ui.toast?.(`已完成「五十度灰」，总次数 +${pawnFiftyOccurrences}，入账 +${cash(rewardInfo.total)}，当前处于濒死状态（-100/100）。${xpNote}`,'warn');
          open(ui,'clinic');
        });
        listen(root,'pawnDisclose',()=>{
          if(!sameActor(actor)){open(ui);return;}
          const out=api().resolvePawnDisclosure?.(actor.id)||{ok:false,msg:'暂无法坦白。'};
          ui.toast?.(out.msg,out.ok?(out.ended?'danger':'warn'):'warn');
          if(out.ok)ui.renderAll?.();
          pawn(ui,out,btnSelector('pawnDisclose'));
        });
      },{backTo:()=>open(ui,'pawn'),notice,focus:focus||''});
  }
  const HOTEL_RANDOM='__random__';
  const isSexWorker=p=>Boolean(p&&(p.job==='失足妇女'||p.rareOccName==='失足妇女'));
  const hotelGenderLabel=p=>p?.gender==='M'?'男':p?.gender==='F'?'女':'未登记';
  const hotelPersonLabel=p=>p.name+' · '+hotelGenderLabel(p)+' · '+p.age+' 岁'+(isSexWorker(p)?' · 失足妇女':'');
  function resolveHotelGuests(actor,picks,candidates,rng=Math.random){
    const eligible=(candidates||[]).filter(p=>p&&p.id&&p.id!==actor?.id&&adult(p));
    const byId=new Map(eligible.map(p=>[p.id,p]));
    const picked=new Map();
    const chosen=[];
    for(const raw of (picks||[])){
      if(!raw||raw===HOTEL_RANDOM)continue;
      const p=byId.get(raw);
      if(p&&!picked.has(p.id)){picked.set(p.id,p);chosen.push(p);}
    }
    const pool=eligible.filter(p=>!picked.has(p.id));
    for(const raw of (picks||[])){
      if(raw!==HOTEL_RANDOM||!pool.length)continue;
      const idx=Math.floor(rng()*pool.length)%pool.length;
      const [p]=pool.splice(idx,1);
      if(p&&!picked.has(p.id)){picked.set(p.id,p);chosen.push(p);}
    }
    return chosen;
  }
  const HOTEL_BARGAIN_TIERS=Object.freeze([
    {amount:0,label:'不讲价',extraEnergy:0,baseChance:1},
    {amount:800,label:'¥800（额外精力 +5）',extraEnergy:5,baseChance:0.35},
    {amount:1000,label:'¥1,000（额外精力 +10）',extraEnergy:10,baseChance:0.22},
    {amount:2000,label:'¥2,000（额外精力 +15）',extraEnergy:15,baseChance:0.08}
  ]);
  function calcHotelBargainChance(actor,amount,model){
    const tier=HOTEL_BARGAIN_TIERS.find(t=>t.amount===Number(amount))||HOTEL_BARGAIN_TIERS[0];
    if(tier.amount<=0)return 0;
    const rawFlirt=Number(model?.effectiveStat?.(actor?.id,'flirt')??(model?.profile?model.profile(actor?.id)?.flirt:null)??actor?.flirt??0);
    const flirt=Number.isFinite(rawFlirt)?Math.max(0,Math.round(rawFlirt)):0;
    return Math.max(0.05,Math.min(0.95,Math.round((tier.baseChance+flirt*0.006)*1000)/1000));
  }
  function resolveHotelBargain(actor,amount,model,rng=Math.random){
    const tier=HOTEL_BARGAIN_TIERS.find(t=>t.amount===Number(amount))||HOTEL_BARGAIN_TIERS[0];
    if(tier.amount<=0)return {requested:0,ok:false,bonus:0,extraEnergy:0,chance:0,note:''};
    const chance=calcHotelBargainChance(actor,tier.amount,model);
    const ok=rng()<chance;
    if(ok)return {requested:tier.amount,ok:true,bonus:tier.amount,extraEnergy:tier.extraEnergy,chance,
      note:`讲价成功（成功率 ${Math.round(chance*100)}%）：额外入账 +¥${tier.amount.toLocaleString('zh-CN')}，额外精力 -${tier.extraEnergy}。`};
    return {requested:tier.amount,ok:false,bonus:0,extraEnergy:0,chance,
      note:`讲价未成交（成功率 ${Math.round(chance*100)}%）：对方未接受 ¥${tier.amount.toLocaleString('zh-CN')}，不额外加钱也不扣额外精力。`};
  }
  function calcHotelOutcome(actor,guests,askFee,model,bargainBonus=0){
    const list=Array.isArray(guests)?guests:[guests].filter(Boolean);
    const totalPeople=1+list.length;
    const isSpecial=isSexWorker(actor);
    const maleGuests=list.filter(p=>p?.gender==='M').length;
    const multiMale=maleGuests>=2;
    const doubled=(isSpecial&&askFee)||multiMale;
    const energyCost=5*totalPeople*(doubled?2:1);
    const hasPeerSexWorker=list.some(isSexWorker);
    const trioBonus=isSpecial&&totalPeople>=3&&hasPeerSexWorker?1000:0;
    const svcFee=model?.calcHotelServiceFee?model.calcHotelServiceFee(actor,askFee):0;
    const baseFee=isSpecial?Math.min(1000,svcFee):0;
    const askFeeBonus=Math.max(0,svcFee-baseFee);
    const bBonus=Math.max(0,Math.floor(Number(bargainBonus)||0));
    const rawExtra=askFeeBonus+trioBonus+bBonus;
    const extraReward=multiMale?Math.round(rawExtra*1.8):rawExtra;
    const extraBoost=extraReward-rawExtra;
    return {totalPeople,isSpecial,maleGuests,multiMale,doubled,hasPeerSexWorker,energyCost,svcFee,baseFee,askFeeBonus,trioBonus,bargainBonus:bBonus,rawExtra,extraBoost,extraReward,totalReward:baseFee+extraReward};
  }
  function hotel(ui,notice,focus){
    const model=api(),actor=model?.actor();if(!actor){open(ui);return;}
    const D=draft(actor),people=(model.people()||[]).filter(p=>eligibleHotel(actor,p,model));
    const byId=new Map(people.map(p=>[p.id,p]));
    const mkOpts=(list,selected,allowEmpty)=>{
      const pinned=selected&&byId.has(selected)&&!list.some(p=>p.id===selected)?byId.get(selected):null;
      return (allowEmpty?'<option value="">无 / 不选</option>':'')+
        '<option value="'+HOTEL_RANDOM+'"'+(selected===HOTEL_RANDOM?' selected':'')+'>随机人选</option>'+
        (pinned?'<option value="'+safe(ui,pinned.id)+'" selected>'+safe(ui,hotelPersonLabel(pinned))+' · 已选（筛选外）</option>':'')+
        list.map(p=>'<option value="'+safe(ui,p.id)+'"'+(selected===p.id?' selected':'')+'>'+safe(ui,hotelPersonLabel(p))+'</option>').join('');
    };
    openPanel(ui,'宜家酒店',actor,
      (grown(actor)&&window.M3Experience?.enabled()?actions(button('contest','百人大赛 · '+cash(adultFee(actor,contestPrice)),true)):'')+
      '<p class="item-desc">房费 '+cash(adultFee(actor,terms.hotel.price))+'。最多可邀请 3 位已认识、可参加成人玩法的成年人；各选框均支持「随机人选」，精力按 5 × 参与人数计算。</p>'+
      (!grown(actor)?'<p class="county-plan">旅馆互动仅向可参加成人玩法的成年人开放。18–20 岁在读角色不能入住。</p>':!people.length?
        '<p class="county-plan">暂无符合条件的已认识成年人。</p>':
        '<div class="n2-street-picker">'+
        '<label for="n2HotelQuery">搜索同行人</label><input id="n2HotelQuery" type="search" placeholder="输入姓名或职业筛选" value="'+safe(ui,D.hotelQuery)+'">'+
        '<label for="n2HotelGender">性别</label><select id="n2HotelGender"><option value="">全部</option><option value="F"'+
          (D.hotelGender==='F'?' selected':'')+'>女</option><option value="M"'+(D.hotelGender==='M'?' selected':'')+'>男</option></select>'+
        '<label for="n2HotelGuest">入住对象（必选）</label><select id="n2HotelGuest">'+mkOpts(people,D.hotelGuest||'',true)+'</select>'+
        '<label for="n2HotelGuest2">第二同伴（可选）</label><select id="n2HotelGuest2">'+mkOpts(people,D.hotelGuest2||'',true)+'</select>'+
        '<label for="n2HotelGuest3">第三同伴（可选）</label><select id="n2HotelGuest3">'+mkOpts(people,D.hotelGuest3||'',true)+'</select>'+
        '</div>'+
        '<div class="n2-hotel-picked" id="n2HotelPicked" aria-label="已选同伴"></div>'+
        actions(button('continue','查看入住确认',true))),root=>{
        listen(root,'contest',()=>contest(ui));
        const qEl=root.querySelector('#n2HotelQuery'),gender=root.querySelector('#n2HotelGender');
        const s1=root.querySelector('#n2HotelGuest');
        const s2=root.querySelector('#n2HotelGuest2');
        const s3=root.querySelector('#n2HotelGuest3');
        const go=root.querySelector(btnSelector('continue'));
        const refresh=()=>{
          if(!s1)return;
          const kw=(qEl?.value||'').trim().toLowerCase();
          D.hotelQuery=qEl?.value||'';
          D.hotelGender=gender?.value||'';
          const filtered=people.filter(p=>(!D.hotelGender||p.gender===D.hotelGender)&&hotelPersonLabel(p).toLowerCase().includes(kw));
          const keep1=D.hotelGuest!==undefined?D.hotelGuest:(s1.value||'');
          const keep2=D.hotelGuest2!==undefined?D.hotelGuest2:(s2?.value||'');
          const keep3=D.hotelGuest3!==undefined?D.hotelGuest3:(s3?.value||'');
          s1.innerHTML=mkOpts(filtered,keep1,true);
          if(s2)s2.innerHTML=mkOpts(filtered,keep2,true);
          if(s3)s3.innerHTML=mkOpts(filtered,keep3,true);
        };
        const pickedEl=root.querySelector('#n2HotelPicked');
        const renderPicked=()=>{
          if(!pickedEl)return;
          const vals=[s1?.value||'',s2?.value||'',s3?.value||''];
          const seen=new Set();
          const cards=[];
          const mySvg=window.PortraitEngine?.renderPortraitSVG?window.PortraitEngine.renderPortraitSVG(actor,{mode:'avatar',decorative:true,ignoreDivorce:true}):'';
          cards.push('<button type="button" class="n2-hotel-avatar-btn is-self" data-n2-hotel-self="'+safe(ui,actor.id)+'" title="点击查看我的资料">'+
            '<span class="avatar-thumb">'+mySvg+'</span>'+
            '<span><strong>我 · '+safe(ui,actor.name)+'</strong><small>'+safe(ui,hotelGenderLabel(actor))+' · 查看资料</small></span></button>');
          vals.forEach((v,idx)=>{
            if(!v)return;
            if(v===HOTEL_RANDOM){
              cards.push('<span class="n2-hotel-rand-chip" aria-label="同伴'+(idx+1)+'：随机人选"><i>🎲</i><span><strong>随机人选</strong><small>入住时抽取</small></span></span>');
              return;
            }
            if(seen.has(v))return;
            const p=byId.get(v);if(!p)return;
            seen.add(v);
            const svg=window.PortraitEngine?.renderPortraitSVG?window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true,ignoreDivorce:true}):'';
            cards.push('<button type="button" class="n2-hotel-avatar-btn" data-n2-hotel-talk="'+safe(ui,p.id)+'" title="点击与'+safe(ui,p.name)+'对话">'+
              '<span class="avatar-thumb">'+svg+'</span>'+
              '<span><strong>'+safe(ui,p.name)+'</strong><small>'+safe(ui,hotelGenderLabel(p))+' · 点击对话</small></span></button>');
          });
          pickedEl.innerHTML=cards.join('');
          const backToHotel=()=>hotel(ui);
          pickedEl.querySelector('[data-n2-hotel-self]')?.addEventListener('click',()=>{
            window.N2?.openOwnProfile?.(ui,{onClose:backToHotel});
          });
          pickedEl.querySelectorAll('[data-n2-hotel-talk]').forEach(btn=>btn.addEventListener('click',()=>{
            const target=byId.get(btn.dataset.n2HotelTalk);
            if(!target)return;
            if(window.N2Relations?.open)window.N2Relations.open(ui,target,{onLeave:backToHotel});
            else window.N2?.openPeerProfile?.(ui,target,{onClose:backToHotel});
          }));
        };
        qEl?.addEventListener('input',()=>{refresh();renderPicked();});
        gender?.addEventListener('change',()=>{refresh();renderPicked();});
        s1?.addEventListener('change',()=>{D.hotelGuest=s1.value;renderPicked();});
        s2?.addEventListener('change',()=>{D.hotelGuest2=s2.value;renderPicked();});
        s3?.addEventListener('change',()=>{D.hotelGuest3=s3.value;renderPicked();});
        refresh();renderPicked();
        if(go)go.addEventListener('click',()=>{
          if(!sameActor(actor)){hotel(ui);return;}
          const picks=[s1?.value||'',s2?.value||'',s3?.value||''];
          const sex=gender?.value||'';
          // Retain explicit choices outside the filter; only new random choices use its gender.
          const pool=sex?people.filter(p=>p.gender===sex||picks.includes(p.id)):people;
          const guests=resolveHotelGuests(actor,picks,pool,Math.random);
          if(!guests.length){hotel(ui,{ok:false,msg:'请至少选择 1 位符合条件的成年同伴。'});return;}
          hotelConsent(ui,actor,guests);
        });
      },{backTo:()=>open(ui,'hotel'),notice,focus});
  }
  const contestPrice=500;
  function contestParty(actor,ids){
    const model=api(),xp=window.M3Experience,e=window.GameEngine;
    if(!sameActor(actor)||!grown(actor)||!xp?.enabled())return {msg:'仅限开启成人剧情、且可参加成人玩法的主角。'};
    if(ids.length>4||new Set(ids).size!==ids.length)return {msg:'最多选 4 位不同的成年同行人。'};
    const party=[model.actor(),...ids.map(id=>model.lookup(id))];
    if(!ids.length&&(party[0].privateCompanionIntimacyPreference===false||party[0].n2HotelPreference===false||
      party[0].countyHouseholdPressure))return {msg:'当前主角已拒绝此类活动，或暂不可参加。'};
    if(party.slice(1).some(p=>!p||!model.known(p.id)))return {msg:'同行人必须是当前可参加的成年熟人。'};
    for(let i=0;i<party.length;i++)for(let j=i+1;j<party.length;j++)
      if(!xp.allowed(e,party[i],party[j]))return {msg:'有人已拒绝、暂不可参加，或参与者之间有亲属限制。'};
    if(party.some(p=>model.isNearDeath(p.id)))return {msg:'当前有参与者处于濒死状态，无法参加。'};
    if(window.M386ExperienceDetails&&party.some(p=>!window.M386ExperienceDetails.allowsPreset(e,p,'contest')))
      return {msg:'有参与者的接受范围不包含阴交，未扣费或记次。'};
    return {party};
  }
  function contest(ui,keep=[],notice){
    const model=api(),actor=model.actor(),xp=window.M3Experience,e=window.GameEngine;
    if(!grown(actor)||!xp?.enabled())return hotel(ui);
    const people=model.people().filter(p=>model.known(p.id)&&xp.allowed(e,actor,p)&&!model.isNearDeath(p.id));
    const selector=i=>'m38ContestGuest'+i;
    openPanel(ui,'宜家酒店 · 百人大赛',actor,
      '<p class="item-desc">支持 1–5 人，主角固定第一位。不选同行人即可单独参加。每位确认参赛者固定记 100 人次：国人 50、黑人 50，类型仅阴交；参赛场次 +1。不触发生育，也不结算普通入住奖励。</p>'+
      '<p class="county-plan">第 1 位 · 主角：<strong>'+safe(ui,actor.name)+'</strong></p>'+
      (people.length?'<div class="n2-street-picker">'+Array.from({length:4},(_,i)=>
        '<label for="'+selector(i)+'">第 '+(i+2)+' 位 · 同行人</label><select id="'+selector(i)+'">'+
        '<option value="">不选择</option>'+people.map(p=>'<option value="'+safe(ui,p.id)+'"'+
          (keep[i]===p.id?' selected':'')+'>'+safe(ui,hotelPersonLabel(p))+'</option>').join('')+'</select>').join('')+'</div>':
        '<p class="item-desc">暂时没有可邀请的成年熟人，仍可单独参加。</p>')+
      actions(button('contestCancel','返回酒店')+button('contestReview','查看确认 · '+cash(adultFee(actor,contestPrice)),true)),root=>{
        listen(root,'contestCancel',()=>hotel(ui));
        listen(root,'contestReview',()=>{
          const selections=Array.from({length:4},(_,i)=>root.querySelector('#'+selector(i))?.value||'');
          const ids=selections.filter(Boolean),check=contestParty(actor,ids);
          if(!check.party)return contest(ui,selections,{ok:false,msg:check.msg});
          contestConfirm(ui,actor,ids,selections,check.party);
        });
      },{notice});
  }
  function contestConfirm(ui,actor,ids,selections,party){
    const model=api(),e=window.GameEngine,price=adultFee(actor,contestPrice);
    const back=(note)=>contest(ui,selections,note);
    openPanel(ui,'百人大赛 · 确认参加',actor,checkout(ui,actor,price)+
      '<p class="item-desc">'+(party.length===1?'模式：单独参加':'模式：同行 · '+party.length+' 人')+' · 固定 100 人次（国人 50、黑人 50；仅阴交）</p>'+
      '<fieldset class="n2-consent"><legend>'+(party.length===1?'主角本人确认':'每位参与者分别确认')+'</legend>'+
      party.map((p,i)=>'<label class="county-opt"><input type="checkbox" data-m38-agree="'+i+'"> '+safe(ui,p.name)+' 同意参加本次活动</label>').join('')+
      '</fieldset><p class="item-desc" id="m38ContestNotice" role="status"></p>'+
      actions(button('contestEdit','返回选择')+button('contestPay','支付 '+cash(price)+' 并完成',true)),root=>{
        const submit=root.querySelector(btnSelector('contestPay'));
        const checked=()=>[...root.querySelectorAll('[data-m38-agree]:checked')].length===party.length;
        const feedback=root.querySelector('#m38ContestNotice');
        const source=model.walletMode(actor.id);
        const sync=()=>{
          const funded=model.balance(actor.id,source)>=price;
          submit.disabled=!checked()||!funded;
          feedback.textContent=funded?'取消不会扣费或记次。':'当前钱包余额不足，尚未扣费。';
        };
        root.addEventListener('change',sync);sync();
        listen(root,'contestEdit',()=>back());
        listen(root,'contestPay',()=>{
          if(!root.isConnected||submit.disabled||!checked())return;
          const check=contestParty(actor,ids);
          if(!check.party)return back({ok:false,msg:check.msg});
          const healthBlock=window.M386ExperienceDetails?.healthBlock?.(e,check.party,{activity:'contest',occurrences:100,confirmLow:true});
          if(healthBlock)return back({ok:false,msg:healthBlock});
          if(price!==adultFee(actor,contestPrice))return back({ok:false,msg:'费用已变化，请重新确认。'});
          const a5contest=window.A5AdultDesk?.guardMain?.(actor,'contest');
          if(a5contest)return back({ok:false,msg:a5contest});
          submit.disabled=true;
          if(!model.pay(price,actor.id,{source})){sync();return;}
          const trips=window.M3Experience.recordContest(e,check.party[0],check.party);
          window.A5AdultDesk?.noteMain?.(actor,'contest');
          model.save();ui.renderAll?.();
          openPanel(ui,'百人大赛 · 已完成',actor,'<p class="n2-street-note" role="status">已支付 '+cash(price)+'。'+
            safe(ui,check.party.map(p=>p.name).join('、'))+'：每位总次数 +'+trips+'、百人大赛场次 +1。</p>'+
            actions(button('contestReturn','返回酒店')),dialog=>listen(dialog,'contestReturn',()=>hotel(ui)));
        });
      });
  }
  function openHotelInvite(ui,invite){
    if(!window.M3Experience?.valid(invite))return false;
    const model=api(),actor=model.actor(),guest=model.lookup(invite.from);
    if(!guest)return false;
    hotelConsent(ui,actor,[guest],invite);return true;
  }
  function hotelConsent(ui,actor,guestOrList,invite=null){
    const guests=Array.isArray(guestOrList)?guestOrList:[guestOrList].filter(Boolean);
    const participants=[actor,...guests];
    const model=api(),price=adultFee(actor,terms.hotel.price),protectedAny=participants.some(p=>model.protected(p.id)),xp=window.M3Experience;
    const bonusPreview=participants.map(p=>({person:p,amount:xp?.quote(p,true)||0n})).filter(x=>x.amount);
    const back=()=>invite?window.N2Life.open(ui,'inbox'):hotel(ui,null,'#n2HotelGuest');
    const available=()=>invite?xp.valid(invite):guests.every(g=>eligibleHotel(actor,g,model));
    const singleOpposite=guests.length===1&&actor.gender!==guests[0].gender;
    const showRisk=!protectedAny&&singleOpposite&&[actor,guests[0]].every(p=>p.childPlanPreference!==false);
    const opt=(id,text)=>'<label class="county-opt"><input type="checkbox" id="'+id+'">'+safe(ui,text)+'</label>';
    const multiMaleHint=guests.filter(p=>p?.gender==='M').length>=2?'（多名男顾客：精力翻倍 · 额外收益 +80%）':'';
    const trioHint=(isSexWorker(actor)&&participants.length>=3&&guests.some(isSexWorker)?'（含失足妇女同行三人行及以上：额外奖励 +¥1,000）':'')+multiMaleHint;
    openPanel(ui,'旅馆 · 确认入住（'+participants.length+' 人）',actor,checkout(ui,actor,price)+
      '<p class="item-desc">参与者：'+safe(ui,participants.map(p=>hotelPersonLabel(p)).join('、'))+'</p>'+
      '<p class="item-desc">精力预计消耗：<strong id="n2HotelEnergyPreview">'+(5*participants.length)+'</strong> 点'+safe(ui,trioHint)+'。任何一方不同意，可以返回且不扣费。</p>'+
      '<p class="item-desc" id="n2HotelEnergyWarning" role="status" hidden></p>'+
      (bonusPreview.length?'<p class="item-desc">完成后进个人钱包的经验酬金：'+safe(ui,bonusPreview.map(x=>x.person.name+' +'+xp.cash(x.amount)).join('、'))+'。</p>':'')+
      (window.M386ExperienceDetails?.activityMarkup(window.GameEngine,participants)||'')+
      '<fieldset class="n2-consent"><legend>入住确认</legend>'+
      opt('n2HotelActorAgree',actor.name+' 同意本次入住及私密剧情')+
      guests.map((g,i)=>opt('n2HotelGuestAgree_'+i,g.name+' 同意本次入住及私密剧情')).join('')+
      opt('n2HotelAskServiceFee','是否索取服务费（男女同理：普通职业勾选 +¥500；失足妇女基础 +¥1,000，勾选另 +¥500 且精力消耗翻倍）')+
      '<label class="n2-label" for="n2HotelBargain" style="margin-top:6px;">讲价档位（可与服务费叠加）<select id="n2HotelBargain">'+
      HOTEL_BARGAIN_TIERS.map(t=>'<option value="'+t.amount+'">'+safe(ui,t.label)+'</option>').join('')+
      '</select></label><p class="item-desc" id="n2HotelBargainPreview" role="status"></p></fieldset>'+
      (showRisk?'<details class="n2-risk-options"><summary>生育剧情选项（可不选）</summary>'+
        opt('n2HotelActorRisk',actor.name+' 同意本次可能出现生育剧情')+
        opt('n2HotelGuestRisk',guests[0].name+' 同意本次可能出现生育剧情')+'<p class="item-desc">满足条件时：'+Math.round((model.ordinaryPregnancyRisk?.(participants.find(p=>p.gender==='F'),.2)??.2)*100)+'% 概率。</p></details>':
        '<p class="item-desc">'+(protectedAny?'至少一人已有防护，本次不会触发生育剧情。':'本次不会触发生育剧情。')+'</p>')+
      actions(button('cancel',invite?'返回来信':'返回选择')+button('checkin','支付 '+cash(price)+' 并入住',true)),root=>{
        const checked=id=>Boolean(root.querySelector('#'+id)?.checked);
        const mutual=()=>checked('n2HotelActorAgree')&&guests.every((_,i)=>checked('n2HotelGuestAgree_'+i));
        const submit=root.querySelector(btnSelector('checkin'));
        const ePreview=root.querySelector('#n2HotelEnergyPreview');
        const eWarning=root.querySelector('#n2HotelEnergyWarning');
        const bSel=root.querySelector('#n2HotelBargain');
        const bPreview=root.querySelector('#n2HotelBargainPreview');
        const categoryItems=()=>{
          const details=window.M386ExperienceDetails;
          return details?.itemCount(details.billableActivity(window.GameEngine,participants,root))??1;
        };
        function energyQuote(){
          const askFee=checked('n2HotelAskServiceFee'),bargainAmt=Number(bSel?.value)||0;
          const outcome=calcHotelOutcome(actor,guests,askFee,model);
          const tier=HOTEL_BARGAIN_TIERS.find(t=>t.amount===bargainAmt)||HOTEL_BARGAIN_TIERS[0];
          const options={bodyActivity:'intimacy',intimacyPartners:guests,categoryItems:categoryItems()};
          const base=model.energyCost(actor.id,outcome.energyCost,options).cost;
          const success=model.energyCost(actor.id,outcome.energyCost+tier.extraEnergy,options).cost;
          const current=model.getEnergy(actor.id);
          const reason=current<success?'精力不足：当前 '+current+' 点，本次需 '+success+' 点'+
            (tier.extraEnergy&&success>base?'（含讲价成功可能增加的消耗，可取消讲价）。':'。'):'';
          return {askFee,bargainAmt,outcome,tier,options,base,success,reason};
        }
        const sync=()=>{
          const quote=energyQuote(),bAmt=quote.bargainAmt,bTier=quote.tier;
          if(ePreview)ePreview.textContent=String(quote.base)+(bTier.extraEnergy?'（若讲价成功共 '+quote.success+'）':'');
          if(eWarning){eWarning.hidden=!quote.reason;eWarning.textContent=quote.reason;}
          if(bPreview){
            if(bAmt>0){
              const ch=calcHotelBargainChance(actor,bAmt,model);
              const fl=Math.max(0,Math.round(Number(model?.effectiveStat?.(actor.id,'flirt')??actor.flirt??0)||0));
              bPreview.textContent=`当前风骚值 ${fl}，讲价 ¥${bAmt.toLocaleString('zh-CN')} 成功率约 ${Math.round(ch*100)}%；成功后额外入账 +¥${bAmt.toLocaleString('zh-CN')} 并额外扣除精力 ${bTier.extraEnergy} 点。`;
            }else{
              bPreview.textContent='当前不讲价，无额外收益与额外精力消耗。';
            }
          }
          submit.disabled=!mutual()||!canPay(actor,price)||Boolean(quote.reason);
        };
        root.addEventListener('change',sync);sync();
        window.M386ExperienceDetails?.bindActivity(root,()=>{
          for(const box of root.querySelectorAll('[id^=n2HotelActorAgree],[id^=n2HotelGuestAgree]'))box.checked=false;
          sync();
        });
        listen(root,'cancel',back);
        listen(root,'checkin',()=>{
          if(!root.isConnected||!mutual()||!sameActor(actor)||!available()){back();return;}
          const eCheck=model.canSpendEnergy?model.canSpendEnergy(actor.id,'宜家酒店开房'):{ok:true};
          if(!eCheck.ok){if(invite)ui.toast?.(eCheck.msg,'warn');else hotel(ui,{ok:false,msg:eCheck.msg});return;}
          const agreedRisk=showRisk&&checked('n2HotelActorRisk')&&checked('n2HotelGuestRisk');
          const picks=window.M386ExperienceDetails?.activitySelection(root)||[];
          const healthBlock=window.M386ExperienceDetails?.healthBlock?.(window.GameEngine,participants,
            {types:picks.length?picks:undefined,force:agreedRisk,confirmLow:true});
          if(healthBlock){ui.toast?.(healthBlock,'warn');return;}
          const energy=energyQuote();
          if(energy.reason){sync();ui.toast?.(energy.reason,'warn');return;}
          if(price!==adultFee(actor,terms.hotel.price))return hotelConsent(ui,actor,guests,invite);
          const a5hotel=window.A5AdultDesk?.guardMain?.(actor,'hotel');
          if(a5hotel){ui.toast?.(a5hotel,'warn');return;}
          if(participants.some(p=>!grown(p))){ui.toast?.('旅馆互动仅向可参加成人玩法的成年人开放。','warn');return;}
          submit.disabled=true;
          const settled=window.M3VenueInvites.saveAction(window.GameEngine,()=>{
            if(!model.pay(price))return {ok:false,msg:'当前钱包余额不足，本次没有扣款。'};
            if(invite)xp.dismiss(invite,{save:false});
            const liveProtection=participants.some(p=>model.protected(p.id));
            let note='';
            if(!liveProtection&&agreedRisk){
              note=model.hotelPregnancy?.(actor,guests[0],[actor.id,guests[0].id])?.msg||'本次未触发生育剧情。';
            }
            model.recordHotelCheckin?.(participants,'宜家酒店');
            window.A5AdultDesk?.noteMain?.(actor,'hotel');
            const recorded=window.M386ExperienceDetails.withActivity(window.GameEngine,participants,root,()=>
              window.PrivateHistory?.recordMany?.(window.GameEngine,participants,{unprotected:agreedRisk,activity:'hotel'}));
            if(recorded===false||recorded?.ok===false||recorded==null)return {ok:false,msg:recorded?.msg||'这次没有记录成功，房费、经历和精力都未变动。'};
            const xpNote=participants.map(p=>xp?.settle(p)||'').filter(Boolean).join(' ');
            const bargain=resolveHotelBargain(actor,energy.bargainAmt,model,Math.random);
            const outcome=calcHotelOutcome(actor,guests,energy.askFee,model,bargain.bonus);
            const succubusOn=Boolean(model.hasSuccubusTraining?.(actor.id));
            const totalEnergyCost=energy.outcome.energyCost+bargain.extraEnergy;
            const totalReward=adultRevenue(actor,succubusOn?outcome.totalReward*2:outcome.totalReward);
            const eSpent=model.spendEnergy?model.spendEnergy(actor.id,totalEnergyCost,'宜家酒店开房',energy.options):null;
            let feeNote='';
            if(totalReward>0){
              const credited=model.credit(totalReward,actor.id,{ledger:'shop75'});
              const parts=[];
              if(outcome.baseFee>0)parts.push('失足妇女基础 ¥'+outcome.baseFee.toLocaleString('zh-CN'));
              if(outcome.askFeeBonus>0)parts.push('索取服务费 ¥'+outcome.askFeeBonus.toLocaleString('zh-CN'));
              if(outcome.trioBonus>0)parts.push('三人行同行额外奖励 +¥1,000');
              if(bargain.bonus>0)parts.push('讲价成功 +¥'+bargain.bonus.toLocaleString('zh-CN'));
              if(outcome.multiMale)parts.push('多名男顾客：额外收益 +80% · 精力翻倍'+(outcome.extraBoost>0?'（加成 +¥'+outcome.extraBoost.toLocaleString('zh-CN')+'）':''));
              if(succubusOn)parts.push('性奴魅魔培训：收益 ×2');
              if(model.chosenWorker?.(actor.id))parts.push('职业秘密：收益 ×2');
              feeNote=credited?actor.name+' 已入账 +'+cash(totalReward)+'（'+parts.join(' + ')+'）。':'奖励计算为 '+cash(totalReward)+'，但钱包已达上限未入账。';
            }
            const myHotelCount=Number(model.profile(actor.id)?.hotelCount)||0;
            const D=draft(actor);
            D.hotelQuery='';
            D.hotelGuest='';
            D.hotelGuest2='';
            D.hotelGuest3='';
            return {ok:true,note,xpNote,bargain,eSpent,feeNote,myHotelCount};
          },'存档未写入，房费、经历和精力均未变动。');
          if(!settled.ok){ui.toast?.(settled.msg,'warn');sync();return;}
          ui.renderAll?.();
          openPanel(ui,'旅馆 · 已入住（'+participants.length+' 人）',actor,'<p class="n2-street-note" role="status">全体参与者分别同意，剧情在这里淡出。已支付 '+cash(price)+'（'+safe(ui,participants.map(p=>p.name).join('、'))+'）。开房次数累计 '+settled.myHotelCount+' 次（全员各 +1）。</p>'+
            (settled.bargain?.note?'<p class="n2-street-note">'+safe(ui,settled.bargain.note)+'</p>':'')+
            (settled.eSpent?'<p class="n2-street-note">'+safe(ui,settled.eSpent.note)+'</p>':'')+
            (settled.feeNote?'<p class="n2-street-note">'+safe(ui,settled.feeNote)+'</p>':'')+
            (settled.xpNote?'<p class="n2-street-note" id="m36HotelExperience">'+safe(ui,settled.xpNote)+'</p>':'')+
            (settled.note?'<p class="item-desc">'+safe(ui,settled.note)+'</p>':''),()=>{},{backTo:back});
        });
      });
  }
  const artJobs=[
    {id:'fashion-model',label:'充当模特',reward:500,energy:25,description:'为艺术馆的服装展示摆姿势。'},
    {id:'figure-model',label:'充当裸模',reward:2000,energy:80,description:'为艺术馆人体写生课担任模特。工作经历公开，不公开照片或画稿。'}
  ];
  const artEnergyOptions={skipSuccubusHalve:true};
  const figureCount=p=>Number.isSafeInteger(p?.artFigureModelCount)&&p.artFigureModelCount>=0?p.artFigureModelCount:0;
  // Capture only transaction-owned fields; preserve absent fields in older saves.
  function galleryRollback(target,...keys){
    const before=keys.map(key=>[key,Object.hasOwn(target,key),target[key]]);
    return ()=>{for(const [key,existed,value] of before){if(existed)target[key]=value;else delete target[key];}};
  }
  function gallery(ui,notice){
    const model=api(),actor=model?.actor(),state=window.GameEngine.state;
    if(!adult(actor)){ui.toast?.('艺术馆兼职仅限成年角色。','warn');return;}
    const isModel=()=>model.actor()?.job==='裸模';
    const baseEnergy=job=>Math.ceil(job.energy/(isModel()?2:1));
    const cost=job=>model.energyCost(actor.id,baseEnergy(job),artEnergyOptions).cost;
    const reward=job=>job.reward*(isModel()?2:1);
    const art=window.M3ArtGallery,exhibit=window.M387ArtExhibit;
    const currentTour=exhibit?.current(profile(actor))||[];
    const commissionCards=art.services.map(service=>'<article class="n2-street-item"><div class="n2-street-item-copy"><strong>'+
      safe(ui,service.label)+' · '+cash(service.price)+'</strong><p class="item-desc">'+safe(ui,service.description)+'</p></div>'+
      actions(button('buy-'+service.id,'购买并生成')+(art.latest(profile(actor),service)?button('view-'+service.id,'查看已购'):''))+'</article>').join('');
    const why=job=>!adult(model.actor())||!sameActor(actor)||window.GameEngine.state!==state?'当前人物或存档已切换，未结算。':
      nearDeathReason(actor)||
      (model.getEnergy(actor.id)<=0||model.getEnergy(actor.id)<cost(job)?'精力不足，本场需要 '+cost(job)+' 点。':
        model.balance(actor.id,'personal')+reward(job)>1e9?'个人钱包空间不足，无法领取这笔报酬。':'');
    const artPartner=art.currentPartner(window.GameEngine,actor.id);
    const artRisk=artPartner?'当前伴侣有 '+Math.round(art.reactionChance*100)+'% 概率介意，可能降低'+artPartner.label+'。':'';
    const jobCard=job=>{
      const reason=why(job);
      const infos=job.id==='figure-model'?'完成后，「艺术献身」的裸体模特次数 +1。'+artRisk:'不计入「艺术献身」。';
      return '<article class="n2-street-item"><div class="n2-street-item-copy"><strong>'+safe(ui,job.label)+' · +'+cash(reward(job))+'</strong>'+
        '<p class="item-desc">'+safe(ui,job.description)+' 消耗 '+cost(job)+' 点精力。'+infos+'</p>'+
        (reason?'<p class="item-desc">'+safe(ui,reason)+'</p>':'')+'</div>'+
        '<button type="button" class="btn-subtle" data-n2-street="'+job.id+'" '+(reason?'disabled':'')+'>选择</button></article>';
    };
    openPanel(ui,'临江艺术馆',actor,
      (exhibit?catalogSection('gallery-exhibit','展馆',
        '<article class="n2-street-item m387-exhibit-offer"><div class="n2-street-item-copy"><strong>逛展馆 · '+cash(exhibit.price)+'</strong>'+
        '<p class="item-desc">油画、摄影与雕塑均为成年女性题材。混合展含 10 件作品，只供展厅观赏。</p></div>'+
        actions(button('exhibit-buy',currentTour.length?'换一期展览':'购票逛展',true)+
          (currentTour.length?button('exhibit-resume','继续看已购展览'):''))+'</article>'):'')+
      '<p class="item-desc">兼职报酬结入本人钱包，只在本人确认并完成后结算。</p>'+
      catalogSection('gallery-work','模特兼职',
        '<p class="item-desc">裸模职业：兼职报酬 ×2、基础精力减半（向上取整）。'+(isModel()?' 当前已生效。':' 可到劳务市场换职。')+'</p>'+artJobs.map(jobCard).join(''))+
      catalogSection('gallery-commissions','付费委托',
        '<p class="item-desc">作品生成成功后才扣费。每种保留最近一份，可随时回看或下载。</p>'+commissionCards)+
      '<p class="county-plan">艺术献身 · 裸体模特 <strong id="m380FigureCount">'+figureCount(profile(actor)).toLocaleString('zh-CN')+'</strong> 次</p>',
      root=>{
        listen(root,'exhibit-buy',()=>galleryAdmission(ui,actor));
        listen(root,'exhibit-resume',()=>{
          if(sameActor(actor)&&adult(model.actor())&&currentTour.length)galleryTour(ui,actor,currentTour,exhibit.scope(profile(actor)));
        });
        for(const service of art.services){
          listen(root,'buy-'+service.id,e=>galleryCommission(ui,actor,service,e.currentTarget));
          listen(root,'view-'+service.id,e=>galleryCommission(ui,actor,service,e.currentTarget,true));
        }
        artJobs.forEach(job=>listen(root,job.id,event=>{
        const origin=event.currentTarget;
        if(!root.isConnected||why(job)||root.querySelector('#m380ArtConfirm'))return;
        const position=purchasePosition(origin),dialog=document.createElement('dialog');
        dialog.id='m380ArtConfirm';dialog.className='m344-purchase-dialog';
        dialog.setAttribute('aria-labelledby','m380ArtTitle');
        dialog.innerHTML='<h2 class="section-heading" id="m380ArtTitle">'+safe(ui,job.label)+'</h2>'+
          '<p class="item-desc">'+safe(ui,job.description)+' 本场报酬 '+cash(reward(job))+'，完成扣 '+cost(job)+' 点精力。'+(job.id==='figure-model'?artRisk:'')+'</p>'+
          '<p id="m380ArtStatus" class="item-desc" role="status"></p>'+
          actions(button('art-cancel','取消')+button('art-confirm','确认并完成',true));
        root.append(dialog);
        let settled=false;
        const dismiss=()=>{
          settled=true;dialog.close();dialog.remove();restorePurchase(root,btnSelector(job.id),position);
        };
        listen(dialog,'art-cancel',dismiss);
        dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
        dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();}});
        listen(dialog,'art-confirm',()=>{
          if(settled||!root.isConnected||!dialog.open)return;
          const reason=why(job);
          const status=dialog.querySelector('#m380ArtStatus');
          if(reason){status.textContent=reason;return;}
          const p=profile(actor);
          const restore=galleryRollback(p,'personalBalance','energy','staminaReserve347','artFigureModelCount');
          if(!model.credit(reward(job),actor.id,{source:'personal',ledger:'gallery75'})){
            status.textContent='报酬无法入账，未扣精力。';
            return;
          }
          const energy=model.spendEnergy(actor.id,baseEnergy(job),'艺术馆兼职',artEnergyOptions);
          let reaction='',restorePartner;
          if(job.id==='figure-model'){
            const partner=art.currentPartner(window.GameEngine,actor.id);
            if(partner)restorePartner=galleryRollback(partner.pair,partner.field);
            p.artFigureModelCount=Math.min(Number.MAX_SAFE_INTEGER,figureCount(p)+1);
            reaction=art.reactToFigureWork(window.GameEngine,actor.id);
          }
          if(!model.save()){
            restore();restorePartner?.();
            status.textContent='存档未写入，本次未结算。精力、报酬和履历均未变动。';
            return;
          }
          dismiss();
          ui.renderAll?.();
          gallery(ui,{ok:true,msg:'已完成'+job.label+'，个人钱包 +'+cash(reward(job))+'。 '+energy.note+reaction,inlineReceipt:true});
          restorePurchase(document.getElementById('n2StreetPanel'),btnSelector(job.id),position);
        });
        dialog.showModal();
        dialog.querySelector(btnSelector('art-cancel'))?.focus({preventScroll:true});
        }));
      },{notice,backTo:()=>open(ui,'gallery'),walletSource:'personal'});
  }
  function galleryAdmission(ui,actor){
    const model=api(),exhibit=window.M387ArtExhibit,state=window.GameEngine.state;
    if(!sameActor(actor)||!adult(model.actor())||!exhibit)return;
    const cost=exhibit.price,already=exhibit.current(profile(actor)).length>0;
    const amount=model.balance(actor.id,'personal');
    openPanel(ui,'临江艺术馆 · 购票',actor,
      '<p class="item-desc">从个人钱包支付 '+cash(cost)+'。'+
      (already?'确认购票后会替换上一期，取消则保留原展。':'购票后可免费回看本期。')+'</p>'+
      '<fieldset class="m391-gallery-halls"><legend>选择展厅</legend>'+
        Object.entries(exhibit.halls).map(([id,label])=>'<label><input type="radio" name="m391Hall" value="'+id+'" '+(id==='mix'?'checked':'')+
          '><span><strong>'+safe(ui,label)+'</strong><small>'+exhibit.countFor(id)+' 件'+(id==='mix'?' · 三种展厅都会出现':'')+'</small></span></label>').join('')+
      '</fieldset>'+
      '<dl class="n2-cost-summary"><div><dt>本次应付</dt><dd>'+cash(cost)+'</dd></div><div><dt>'+
      (amount>=cost?'支付后余额':'尚差')+'</dt><dd>'+cash(Math.abs(amount-cost))+'</dd></div></dl>'+
      '<p id="m387TicketFeedback" class="item-desc" role="status"></p>'+
      actions(button('exhibit-confirm','支付 '+cash(cost)+' 并入馆',true)),root=>{
        const submit=root.querySelector(btnSelector('exhibit-confirm'));
        const feedback=root.querySelector('#m387TicketFeedback');
        submit.disabled=amount<cost||Boolean(nearDeathReason(actor));
        if(submit.disabled)feedback.textContent=nearDeathReason(actor)||'个人钱包余额不足。';
        submit.addEventListener('click',()=>{
          if(submit.disabled||!root.isConnected)return;
          submit.disabled=true;
          const kind=root.querySelector('input[name=m391Hall]:checked')?.value;
          const result=exhibit.ticket({model,actor,state,kind});
          if(!result.ok){
            submit.disabled=!(sameActor(actor)&&window.GameEngine.state===state&&model.balance(actor.id,'personal')>=cost);
            feedback.textContent=result.msg;return;
          }
          ui.renderAll?.();
          galleryTour(ui,actor,result.tour,result.kind);
        });
      },{walletSource:'personal',backTo:()=>gallery(ui),backLabel:'返回艺术馆'});
  }
  function galleryTour(ui,actor,tour,kind){
    if(!sameActor(actor)||!adult(api().actor())||!tour?.length)return;
    const exhibit=window.M387ArtExhibit;
    openPanel(ui,'临江艺术馆 · '+(exhibit.halls[kind]||exhibit.halls.mix),actor,exhibit.markup(ui,tour),exhibit.bind,
      {walletSource:'personal',backTo:()=>gallery(ui),backLabel:'退出展厅'});
  }
  function galleryCommission(ui,actor,service,origin,owned=false){
    const root=origin?.closest('#n2StreetPanel'),model=api(),art=window.M3ArtGallery,state=window.GameEngine.state;
    if(!root?.isConnected||!sameActor(actor)||!adult(model.actor())||root.querySelector('dialog'))return;
    const p=profile(actor),recipe=owned?art.latest(p,service):art.recipe(actor,service);
    if(!recipe)return;
    const position=purchasePosition(origin),dialog=document.createElement('dialog');
    dialog.id='m381Commission';dialog.className='m344-purchase-dialog';
    dialog.setAttribute('aria-labelledby','m381CommissionTitle');
    dialog.innerHTML='<h2 class="section-heading" id="m381CommissionTitle">'+safe(ui,service.label)+'</h2>'+
      '<p class="item-desc">'+(owned?'已购作品 · 重新查看不扣款':'作品生成成功后从个人钱包支付 '+cash(service.price))+'</p>'+
      (service.artwork?'<p class="item-desc"><a href="'+service.artwork.source+'" target="_blank" rel="noopener noreferrer">大都会艺术博物馆藏品 · 公有领域</a></p>':'')+
      '<div class="m381-art-preview"></div><p class="item-desc" id="m381CommissionStatus" role="status">正在加载图片…</p>'+
      actions(button('art-view-close','返回艺术馆')+
        '<button type="button" class="btn-jade" data-n2-street="art-download" hidden>下载 JPG</button>');
    root.append(dialog);
    const download=dialog.querySelector(btnSelector('art-download'));
    const status=dialog.querySelector('#m381CommissionStatus');
    let work=null,paid=owned,changed=false;
    const active=()=>root.isConnected&&dialog.open&&window.GameEngine.state===state&&sameActor(actor)&&adult(model.actor());
    const close=()=>{
      dialog.close();dialog.remove();art.revoke(work);
      if(changed&&sameActor(actor)&&window.GameEngine.state===state)gallery(ui,{ok:true,msg:'已完成 '+service.label+' 委托，个人钱包支付 '+cash(service.price)+'。',inlineReceipt:true});
      restorePurchase(document.getElementById('n2StreetPanel'),btnSelector(origin.dataset.n2Street),position);
    };
    listen(dialog,'art-view-close',close);
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});
    const purchaseWork=()=>{
      if(!active()||!work||paid)return;
      const restore=galleryRollback(p,'personalBalance','artCommissions');
      if(!model.pay(service.price,actor.id,{source:'personal'})){status.textContent='个人钱包余额不足，未扣款。';return;}
      p.artCommissions={...p.artCommissions,[service.id]:recipe};
      if(!model.save()){
        restore();
        status.textContent='存档未写入，未扣款。可继续预览，作品尚未购买。';
        return;
      }
      paid=true;changed=true;
      root.querySelector('#n2StreetBalance').textContent=cash(model.balance(actor.id,'personal'));
      status.textContent='已付款。作品已留在艺术馆，可下载，也可直接返回。';
      download.hidden=false;
    };
    listen(dialog,'art-download',()=>{if(active()&&paid&&work)art.download(work);});
    dialog.showModal();
    dialog.querySelector(btnSelector('art-view-close'))?.focus({preventScroll:true});
    art.render(recipe).then(asset=>{
      if(!active()){art.revoke(asset);return;}
      work=asset;
      const observer=new MutationObserver(()=>{if(!dialog.isConnected||!dialog.open){art.revoke(asset);observer.disconnect();}});
      observer.observe(root,{childList:true});
      observer.observe(dialog,{attributes:true,attributeFilter:['open']});
      const sheet=root.parentElement;if(sheet)observer.observe(sheet,{childList:true});
      dialog.querySelector('.m381-art-preview').replaceChildren(asset.preview);
      if(owned)status.textContent='已购作品，可再次下载。';else purchaseWork();
      download.hidden=!paid;
    }).catch(()=>{
      if(active())status.textContent=owned?'暂时无法重新生成，请返回后重试。':'暂时无法生成作品，请返回后重试。未扣款。';
    });
  }
  const districtGroups=[
    ['travel','交通与产业',/汽车站|车站|码头|开发区|工业|物流|交通|工厂/],
    ['shops','商业与夜生活',/商业|夜市|夜店|夜巷|商圈|商务|步行街|市场|金碧/],
    ['culture','文化与休闲',/古城|公园|绿道|湖|艺术|创意|运动|滨江|河边|茶馆|影城/],
    ['home','老街与社区',/.*/]
  ];
  function archiveDistrictCatalog(){
    const places=new Map();
    for(const scene of Object.values(window.GAME_CONFIG.SCENES||{})){
      const name=typeof scene.district==='string'?scene.district.trim():'';
      if(!name)continue;
      const row=places.get(name)||{name,places:new Set()};
      for(const place of [scene.name,scene.shortName])if(typeof place==='string'&&place.trim()&&place!==name)row.places.add(place.trim());
      places.set(name,row);
    }
    return [...places.values()].map(row=>({...row,places:[...row.places],
      group:districtGroups.find(g=>g[2].test([row.name,...row.places].join(' ')))}));
  }
  const archiveDistricts=()=>archiveDistrictCatalog().map(row=>row.name);
  function districtPicker(ui,rows){
    if(!rows.length)return '';
    const tabs=[['all','全部'],...districtGroups.filter(([id])=>rows.some(row=>row.group[0]===id))];
    return '<section class="m3127-career-picker" id="m3127DistrictPicker"><label class="n2-label" for="m3127DistrictQuery">搜索街区'+
      '<input id="m3127DistrictQuery" type="search" placeholder="街区名或地名，如汽车站" autocomplete="off"></label>'+
      '<div class="county-choices m3127-career-tabs" aria-label="街区分类">'+tabs.map(([id,label])=>
        '<button type="button" class="btn-subtle" data-m3127-district-group="'+id+'" aria-pressed="false">'+label+'</button>').join('')+'</div>'+
      '<p class="item-desc" id="m3127DistrictCount" role="status"></p><div id="m3127DistrictRows" class="m3127-career-rows"></div>'+
      '<div class="county-choices m3127-career-pages">'+button('district-prev','上一页',true)+button('district-next','下一页',true)+'</div>'+
      '<p class="item-desc" id="m3127DistrictSelected" role="status"></p></section>';
  }
  function bindDistrictPicker(ui,root,catalog,affordable){
    const section=root.querySelector('#m3127DistrictPicker');
    if(!section)return;
    const form=section.closest('form'),input=form.elements.registrationValue,submit=form.querySelector('[type=submit]');
    const query=section.querySelector('#m3127DistrictQuery'),list=section.querySelector('#m3127DistrictRows'),status=section.querySelector('#m3127DistrictCount');
    const selected=section.querySelector('#m3127DistrictSelected'),prev=section.querySelector(btnSelector('district-prev')),next=section.querySelector(btnSelector('district-next'));
    const tabs=[...section.querySelectorAll('[data-m3127-district-group]')];
    let group='all',page=0;
    function refresh(focus=false){
      const word=normalizeJob(query.value),matches=catalog.filter(row=>(group==='all'||row.group[0]===group)&&
        (!word||[row.name,row.group[1],...row.places].some(s=>normalizeJob(s).includes(word))));
      const pages=Math.max(1,Math.ceil(matches.length/5));
      page=Math.max(0,Math.min(page,pages-1));
      if(!matches.some(row=>row.name===input.value))input.value='';
      for(const tab of tabs){
        const on=tab.dataset.m3127DistrictGroup===group;
        tab.setAttribute('aria-pressed',String(on));tab.classList.toggle('btn-primary',on);tab.classList.toggle('btn-subtle',!on);
      }
      status.textContent=matches.length?'找到 '+matches.length+' 个街区 · 第 '+(page+1)+' / '+pages+' 页':'没有符合条件的街区。';
      list.innerHTML=matches.slice(page*5,page*5+5).map(row=>
        '<button type="button" class="btn-subtle m3127-career-row" data-m3127-district="'+safe(ui,row.name)+'" aria-pressed="'+String(row.name===input.value)+'">'+
        '<strong>'+safe(ui,row.name)+'</strong><small>'+safe(ui,row.places[0]||row.group[1])+'</small></button>').join('');
      selected.textContent=input.value?'已选新街区：'+input.value:'还未选择新街区。';
      submit.disabled=!input.value||!affordable;prev.disabled=!page;next.disabled=page>=pages-1;
      if(focus)[...list.querySelectorAll('[data-m3127-district]')].find(b=>b.dataset.m3127District===input.value)?.focus({preventScroll:true});
    }
    query.addEventListener('input',()=>{page=0;refresh();});
    tabs.forEach(tab=>tab.addEventListener('click',()=>{group=tab.dataset.m3127DistrictGroup;page=0;refresh();}));
    list.addEventListener('click',event=>{
      const b=event.target.closest('[data-m3127-district]');if(!b||!list.contains(b))return;
      input.value=b.dataset.m3127District;refresh(true);
    });
    listen(section,'district-prev',()=>{page--;refresh();});listen(section,'district-next',()=>{page++;refresh();});
    refresh();
  }
  function archive(ui,notice){
    const model=api(),engine=window.GameEngine,actor=model?.actor();
    if(!actor||!model.playable(actor)){ui.toast?.('请先进入个人模式。','warn');return;}
    const blocked=nearDeathReason(actor);
    if(blocked){ui.toast?.(blocked,'warn');open(ui,'clinic');return;}
    const state=engine.state,balance=model.balance(actor.id,'personal'),districts=archiveDistrictCatalog().filter(row=>row.name!==actor.district);
    const reset=window.M3117ArchiveReset,resetReason=reset?.reason(engine,actor.id);
    const resetCard=reset?'<section class="m3114-school-card"><h3>销声匿迹</h3>'+
      '<p class="item-desc">清零本人的性行为统计，把性经历设为「无」。伴侣、家庭和人际关系均保留。</p>'+
      (resetReason?'<p class="item-desc">'+safe(ui,resetReason)+'</p>':'')+
      actions('<button type="button" class="btn-subtle" data-n2-street="archive-reset"'+(resetReason?' disabled':'')+
        '>查看办理详情 · '+cash(reset.price)+'</button>')+'</section>':'';
    const fees=(fee,help,candidate=true)=>'<p class="item-desc" id="'+help+'">从个人钱包扣除 '+cash(fee)+'。'+
      (balance>=fee?'办理后余额 '+cash(balance-fee)+'。':'余额不足，尚差 '+cash(fee-balance)+'。')+
      (!candidate?' 暂无其他可办理的街区。':'')+'</p>';
    const submitButton=(fee,text,candidate=true)=>actions('<button type="submit" class="btn-primary"'+
      (balance<fee||!candidate?' disabled':'')+'>支付 '+cash(fee)+' 并'+text+'</button>');
    const statusLine=id=>'<p class="item-desc" id="'+id+'" role="status" hidden></p>';
    openPanel(ui,'档案管理局',actor,
      '<div class="m3114-school"><form class="m3114-school-card" id="m3115Rename">'+
      '<h3>个人姓名变更</h3><p class="item-desc">当前姓名：<strong>'+safe(ui,actor.name)+'</strong></p>'+
      '<p class="item-desc">只修改当前角色的姓名。人物身份、关系和已有记录保留。</p>'+
      '<label class="n2-label" for="m3115NewName">新姓名'+
      '<input id="m3115NewName" name="registrationValue" type="text" placeholder="输入 1–20 个字符" autocomplete="off" maxlength="80" required aria-describedby="m3115RenameHelp"></label>'+
      fees(renameFee,'m3115RenameHelp')+statusLine('m3115RenameStatus')+submitButton(renameFee,'改名')+
      '</form><form class="m3114-school-card" id="m3115District">'+
      '<h3>更改登记街区</h3><p class="item-desc">当前登记：<strong>'+safe(ui,actor.district||'未登记')+'</strong></p>'+
      '<p class="item-desc">只更新当前角色的街区档案，不改变当前位置、住房或家庭成员的街区。</p>'+
      '<input type="hidden" id="m3115NewDistrict" name="registrationValue">'+districtPicker(ui,districts)+
      fees(districtFee,'m3115DistrictHelp',districts.length>0)+statusLine('m3115DistrictStatus')+
      submitButton(districtFee,'更改街区',districts.length>0)+'</form>'+resetCard+'</div>',root=>{
        function bind(formId,statusId,field,fee){
          const form=root.querySelector(formId),input=form.elements.registrationValue;
          const status=root.querySelector(statusId),submit=form.querySelector('[type="submit"]');
          const feedback=msg=>{status.hidden=false;status.textContent=msg;};
          form.addEventListener('submit',event=>{
            event.preventDefault();
            const current=model.actor();
            if(submit.disabled||!root.isConnected)return;
            if(engine.state!==state||current?.id!==actor.id||!model.playable(current)){
              feedback('当前人物或存档已切换，未扣款。');return;
            }
            const locked=nearDeathReason(current);
            if(locked){feedback(locked);return;}
            const value=input.value.trim().normalize('NFC'),oldValue=String(current[field]??'').trim().normalize('NFC');
            if(field==='name'&&(Array.from(value).length>20||!/^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}’'· .-]*[\p{L}\p{M}\p{N}])?$/u.test(value))){
              feedback('请输入 1–20 个字符。可用字母、文字、数字，以及姓名中间的空格、撇号、中点、句点或连字符。');
              input.focus();return;
            }
            if(field==='district'&&!archiveDistricts().includes(value)){feedback('请选择有效的街区，未扣款。');form.querySelector('[type=search]')?.focus();return;}
            if(value===oldValue){feedback(field==='name'?'新姓名与原姓名相同，未扣款。':'新街区与当前登记相同，未扣款。');return;}
            const copies=new Set([current,...(window.FamilyLife.roster(engine).get(current.id)||[])]);
            const previous=[...copies].map(person=>[person,Object.hasOwn(person,field),person[field]]);
            const p=model.profile(current.id),originalBalance=p.personalBalance;
            submit.disabled=true;
            if(!model.pay(fee,current.id,{source:'personal'})){
              submit.disabled=false;feedback('个人钱包余额不足，未扣款。');return;
            }
            for(const person of copies)person[field]=value;
            if(!model.save()){
              for(const [person,exists,old] of previous){if(exists)person[field]=old;else delete person[field];}
              p.personalBalance=originalBalance;
              submit.disabled=false;feedback('存档未写入，档案和余额均未变动。');return;
            }
            ui.renderAll?.();
            archive(ui,{ok:true,msg:(field==='name'?'已改名为「':'登记街区已更改为「')+value+'」，个人钱包支付 '+cash(fee)+'。',inlineReceipt:true});
          });
        }
        bind('#m3115Rename','#m3115RenameStatus','name',renameFee);
        bind('#m3115District','#m3115DistrictStatus','district',districtFee);
        bindDistrictPicker(ui,root,districts,balance>=districtFee);
        listen(root,'archive-reset',event=>archiveResetConfirmation(ui,actor,event.currentTarget));
      },{notice,walletSource:'personal',backTo:()=>open(ui,'archive')});
  }
  function archiveResetConfirmation(ui,actor,trigger){
    const root=trigger?.closest('#n2StreetPanel'),reset=window.M3117ArchiveReset,e=window.GameEngine;
    if(!root?.isConnected||root.querySelector('dialog')||!sameActor(actor)||!reset||reset.reason(e,actor.id))return;
    const expectedState=e.state,expectedRevision=reset.revision(e,actor.id),position=purchasePosition(trigger);
    const dialog=document.createElement('dialog');
    dialog.className='m344-purchase-dialog';dialog.setAttribute('aria-labelledby','m3117ResetTitle');
    dialog.innerHTML='<form id="m3117ResetForm"><h2 class="section-heading" id="m3117ResetTitle">销声匿迹 · 确认办理</h2>'+
      '<p class="item-desc">当前人物：<strong>'+safe(ui,actor.name)+'</strong>。个人钱包一次支付 '+cash(reset.price)+'（游戏币），办妥后不可撤销。</p>'+
      '<p>本人性经历设为「无」，已记录的次数、对象人数、分类经验和满意度清零。以后实际发生的新经历照常计入。</p>'+
      '<p>伴侣、家庭和人际关系均保留。其他人物的记录、历史事件、子女、培训、偏好、身体值及已领取报酬不变。</p>'+
      '<label class="n2-label" for="m3117ResetWords">输入「销声匿迹」确认'+
      '<input id="m3117ResetWords" type="text" maxlength="12" autocomplete="off" required></label>'+
      '<p id="m3117ResetStatus" role="status"></p>'+
      actions(button('archive-reset-cancel','取消')+
        '<button type="submit" class="btn-primary" disabled>确认支付并清零</button>')+'</form>';
    root.append(dialog);
    const form=dialog.querySelector('form'),input=dialog.querySelector('input'),submit=dialog.querySelector('[type="submit"]');
    const status=dialog.querySelector('#m3117ResetStatus');
    const dismiss=()=>{
      dialog.close();dialog.remove();
      restorePurchase(root,btnSelector('archive-reset'),position);
    };
    input.addEventListener('input',()=>{submit.disabled=input.value.trim()!=='销声匿迹';});
    listen(dialog,'archive-reset-cancel',dismiss);
    dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
    dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dismiss();}});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!root.isConnected||!dialog.open||submit.disabled)return;
      submit.disabled=true;
      const result=reset.administer(e,actor.id,{phrase:input.value.trim(),expectedState,expectedRevision});
      if(!result.ok){status.textContent=result.msg;submit.disabled=false;return;}
      dismiss();ui.renderAll?.();archive(ui,{...result,inlineReceipt:true});
    });
    dialog.showModal();
    dialog.querySelector(btnSelector('archive-reset-cancel')).focus({preventScroll:true});
  }
  function categorySchool(ui,notice){
    const actor=api()?.actor(),e=window.GameEngine,school=window.M3125CategorySchool;
    if(!actor||!school)return ui.toast?.('请先进入个人模式。','warn');
    const why=nearDeathReason(actor);
    if(why){ui.toast?.(why,'warn');open(ui,'clinic');return;}
    openPanel(ui,'怡红院',actor,school.markup(ui,e,actor.id),root=>
      school.bind(ui,e,actor.id,root,result=>categorySchool(ui,{...result,inlineReceipt:true})),
      {notice,walletSource:'personal',backTo:()=>open(ui,'category-school')});
  }
  const bathMasterPath='assets/portraits/unified/bath-attendant-m3186.webp';
  const bathTopics=[
    ['daily','打声招呼','你好。外头冷，进了这儿总算能歇歇脚。'],
    ['leisure','周末怎么过','我打算早点来泡一会儿，出门再喝碗热汤。'],
    ['hometown','聊聊临江','早市的豆腐摊来得最早，下次路过可以去看看。']
  ];
  function bathGuests(e,actor,rng=Math.random){
    const unit=()=>Math.max(0,Math.min(.999999,Number(rng())||0));
    const amount=2+Math.floor(unit()*9),out=[];
    const olderMan=p=>p.gender==='M'&&Number(p.age)>=45;
    const buckets={older:{known:[],unknown:[]},other:{known:[],unknown:[]}};
    for(const person of api().people()){
      if(person.id===actor.id||!adult(person)||!api().playable(person))continue;
      buckets[olderMan(person)?'older':'other'][api().known(person.id)?'known':'unknown'].push(person);
    }
    const olderCount=amount===2?2:Math.min(amount-1,Math.ceil(amount*2/3));
    const guest=key=>({...e.generateRandomCharacter('park',{gender:key==='older'||unit()>=.5?'M':'F',
        forceRandom:true,bathGuest:key}),
      id:'bath-visitor-'+e.state.day+'-'+actor.id+'-'+out.length});
    const remaining={older:olderCount,other:amount-olderCount};
    const take=(key,familiar)=>{
      const list=buckets[key][familiar?'known':'unknown'];
      if(!list.length)return false;
      out.push({person:list.splice(Math.floor(unit()*list.length),1)[0],familiar});
      remaining[key]--;return true;
    };
    // Preserve opportunities to see a familiar face and a new face without changing the age mix.
    const keys=['older','other'];
    keys.some(key=>remaining[key]>0&&take(key,true));
    if(!keys.some(key=>remaining[key]>0&&take(key,false))){
      const key=keys.find(key=>remaining[key]>0);
      if(key){out.push({person:guest(key),familiar:false});remaining[key]--;}
    }
    for(const key of keys){
      while(remaining[key]>0){
        const familiar=unit()<.5;
        if(!take(key,familiar)&&!take(key,!familiar)){
          out.push({person:guest(key),familiar:false});remaining[key]--;
        }
      }
    }
    // Randomize seat order without changing the number of familiar or new guests.
    for(let i=out.length-1;i>0;i--){const j=Math.floor(unit()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  const bathScrubFee=30,fullScrubFee=120,selfBathFee=60;
  const scrubChoices=Object.freeze({mouth:'oral',feet:'foot',hands:'hand',chest:'chest',pelvis:'vaginal',anus:'anal'});
  const bathAttendant=Object.freeze({id:'bath-attendant-m3186',name:'搓澡师傅',age:55,gender:'M',status:'single',orientation:'bisexual'});
  function bathScrubOffer(e,actor,ids,full=false,rng=Math.random){
    const types=Object.entries(scrubChoices).filter(([id,type])=>full?
      ['oral','foot','hand','chest'].includes(type)&&!window.M386ExperienceDetails?.healthBlock(e,[actor,bathAttendant],{types:[type],activity:'bath_scrub'})&&
      !window.M3174ProfileHealth?.checkWear(e,[[actor,window.M3174ProfileHealth.charges({[type]:2},2)]])
      :ids.includes(id)).map(([,type])=>type);
    const chance=full?(types.length ? .50 : 0):types.includes('vaginal')||types.includes('anal') ? .80 : types.length ? .35 : 0;
    if(!chance||!window.M3Experience?.enabled(e)||!window.M3Experience.allowed(e,actor,bathAttendant)||
      !window.RelationshipOrientation?.mutual(actor,bathAttendant)||actor.privateDailyIntimacyPreference===false)return null;
    if(rng()>=chance)return null;
    return types[Math.floor(rng()*types.length)];
  }
  const bathScrubDelta=(before,after)=>after===before?'无变化':(after>before?'+':'−')+Math.abs(after-before)+'（'+before+' → '+after+'）';
  function bathScrubReceipt(ui,receipt){
    const {before,after,cost}=receipt;
    const row=(label,value)=>'<dt>'+safe(ui,label)+'</dt><dd>'+safe(ui,value)+'</dd>';
    const append=(key,overall,partField)=>row('个人'+key,bathScrubDelta(before.health[overall],after.health[overall]))+
      before.health.parts.map((p,i)=>p[partField]===after.health.parts[i][partField]?'':row(p.label+key,bathScrubDelta(p[partField],after.health.parts[i][partField]))).join('');
    return '<dialog id="m3202ScrubReceipt" class="m344-purchase-dialog m3202-scrub-block" aria-labelledby="m3202ScrubReceiptTitle">'+
      '<h3 id="m3202ScrubReceiptTitle" class="section-heading">搓澡结算明细</h3><dl>'+
      row('收入',cash(0))+row('支出',cash(cost))+row('精力',bathScrubDelta(before.energy,after.energy))+
      append('健康度','overall','value')+append('整洁度','overallCleanliness','cleanliness')+'</dl>'+
      '<div class="m3202-scrub-actions"><button type="button" class="btn-primary" data-scrub-close>完成</button></div></dialog>';
  }
  function bathhouse(ui,notice=null,tab='hall',visit=null,guestIndex=-1){
    const actor=api()?.actor();if(!actor){open(ui);return;}
    const e=window.GameEngine,state=e.state,health=window.M3174ProfileHealth;
    if(!health)return;
    if(tab==='cafe'&&window.M3188BathCafe)return window.M3188BathCafe.open(ui,()=>bathhouse(ui));
    if((tab==='pool'||tab==='guest')&&(!visit||visit.actor!==actor.id||visit.state!==state||visit.day!==state.day)){
      tab='pool';visit={actor:actor.id,state,day:state.day,guests:bathGuests(e,actor),lines:new Map(),recent:[]};
    }
    const guest=visit?.guests?.[guestIndex];
    if(tab==='guest'&&!guest)tab='pool';
    const duoIds=tab==='guest'&&visit.recent[0]===guestIndex&&visit.recent.length===2?
      visit.recent.map(i=>visit.guests[i].person.id):null;
    const isKnown=g=>g.familiar||Boolean(api().lookup(g.person.id)&&api().known(g.person.id));
    const guestLabel=(g,i)=>isKnown(g)?g.person.name:'生面孔 '+(i+1);
    const dirty=()=>{
      const values=health.read(e,actor.id);
      return values.overallCleanliness<100||values.parts.some(p=>p.cleanliness<100);
    };
    const value=health.read(e,actor.id);
    const low=value.parts.filter(p=>p.cleanliness<100).length,advice=bathAdvice(actor.id,value);
    const title='东北澡堂子'+(tab==='guest'?' · 池边闲聊':tab==='pool'?' · 大汤池子':tab==='master'?' · 搓澡师傅':tab==='cafe'?' · 二楼小馆':'');
    const portrait=p=>window.PortraitEngine?.renderPortraitSVG({...p,look:p.look?{...p.look}:undefined},{mode:'avatar',decorative:true})||'';
    const wash='<div class="county-plan"><strong>免费冲洗</strong><p class="item-desc">每天一次，个人和各部位整洁度 +50，上限 100。</p>'+
      '<p class="item-desc" data-bath-advice>'+safe(ui,advice.text)+'</p>'+
      (advice.free?actions(button('bath-wash','冲洗 · 免费',true)):'')+'</div>';
    const selfBath='<section class="r493-wellness"><div><strong>独立淋浴间</strong><p class="item-desc">自助清洁，无需约人，一次恢复个人及各部位整洁度至 100，不改变健康、特殊状态或精力。</p></div>'+
      '<p class="item-desc">'+safe(ui,dirty()?'本次恢复 '+(100-value.overallCleanliness)+' 点个人整洁度及 '+low+' 处未满部位。':'所有整洁度已满，不必付费。')+'</p>'+
      '<button type="button" class="btn-primary" data-n2-street="bath-self"'+(!advice.needed||advice.blocked||api().balance(actor.id,'personal')<selfBathFee?' disabled':'')+'>自助清洁 · '+cash(selfBathFee)+'</button>'+
      (advice.free&&api().balance(actor.id,'personal')<selfBathFee?'<p class="item-desc">个人钱包余额不足。</p>':'')+'</section>';
    let body='';
    if(tab==='pool'){
      const crowd=visit.guests;
      body='<h3 class="section-heading">大汤池子</h3><p class="item-desc">池边有 '+crowd.length+' 位客人 · 熟人 '+crowd.filter(isKnown).length+' 位。点客人即可聊天。</p>'+
        actions(button('bath-refresh','刷新人物'))+
        '<div class="m3181-bath-guests">'+crowd.map((g,i)=>'<article data-m3181-guest="'+safe(ui,g.person.id)+'" data-familiar="'+(isKnown(g)?'yes':'no')+'">'+
          '<button type="button" class="btn-subtle m3186-bath-chat-entry" data-bath-guest="'+i+'"><span class="m3181-bath-portrait">'+portrait(g.person)+'</span>'+
          '<span><strong>'+safe(ui,guestLabel(g,i))+'</strong><small>'+(isKnown(g)?'熟人':'不认识')+' · 聊天</small></span></button></article>').join('')+'</div>'+
        actions(button('bath-cafe','去二楼小馆'))+wash;
    }else if(tab==='guest'){
      const name=guestLabel(guest,guestIndex),line=visit.lines.get(guestIndex);
      const duo=duoIds?window.M3188BathCafe?.poolDuoInfo(duoIds):null;
      const solo=line?.chatted?window.M3188BathCafe?.poolSoloInfo(guest.person.id):null;
      body='<section class="county-plan" id="m3186BathGuest"><div class="m3181-bath-npc"><span class="m3181-bath-portrait">'+portrait(guest.person)+'</span>'+
        '<h3 class="section-heading">'+safe(ui,name)+'</h3></div><p class="item-desc" role="status">'+
        safe(ui,line?.say||(isKnown(guest)?'这边还有空位，来坐坐。':'客人点点头，等你开口。'))+'</p>'+
        (line?.note?'<p class="item-desc">'+safe(ui,line.note)+'</p>':'')+
        actions(bathTopics.map(([key,label])=>button('bath-topic-'+key,label)).join(''))+
        (solo?.ok?actions(button('bath-solo','就在池边一对一',true))+
          '<p class="item-desc">只邀请这位客人，不去二楼抽人；完成每项到账 ¥30。</p>':
          (solo?.msg?'<p class="item-desc">'+safe(ui,solo.msg)+'</p>':''))+
        (duo?.ok?actions(button('bath-duo','就在池边二对一',true))+
          '<p class="item-desc">最近聊过：'+safe(ui,duo.guests.map(row=>row.p.name).join('、'))+'。三人分别确认。</p>':
          (duo?.msg?'<p class="item-desc">'+safe(ui,duo.msg)+'</p>':''))+'</section>';
    }else if(tab==='master'){
      body='<div class="county-plan m3181-bath-npc" id="m3181BathMaster"><span class="m3181-bath-portrait m3186-bath-master-face">'+
        '<img width="60" height="60" src="'+bathMasterPath+'" alt="搓澡师傅"></span>'+
        '<div><h3 class="section-heading">搓澡师傅 · 55 岁</h3><p class="item-desc">「衣物先放柜里。大汤池子在一楼，热水已经备好了。」</p></div></div>'+
        (notice?.scrubReceipt?bathScrubReceipt(ui,notice.scrubReceipt):'')+
        '<form id="m3183BathScrub" class="county-plan"><h3 class="section-heading">指定部位清洁</h3>'+
        '<p class="item-desc">可多选，'+cash(bathScrubFee)+'/处。所选部位整洁度回满，不改变个人整洁度或健康度。</p>'+
        '<div class="m3183-bath-parts">'+value.parts.map(p=>'<label><input type="checkbox" name="part" value="'+p.id+'"'+
          (p.cleanliness===100?' disabled':'')+'><span><strong>'+p.label+'</strong><small>整洁度 '+p.cleanliness+'/100'+
          (p.cleanliness===100?' · 已干净':'')+'</small></span></label>').join('')+'</div>'+
        '<p id="m3183BathQuote" class="item-desc" role="status"></p><button type="submit" class="btn-primary" disabled>付费清洁</button>'+
        '</form><div class="county-plan"><h3 class="section-heading">全身清洁</h3>'+
        '<p class="item-desc">'+(dirty()?safe(ui,[{label:'个人',cleanliness:value.overallCleanliness},...value.parts].filter(p=>p.cleanliness<100).map(p=>p.label+' '+p.cleanliness+'→100').join('；')):'个人和各部位整洁度已满。')+'</p>'+
        '<p class="item-desc">一次恢复个人和所有部位整洁度。符合条件时有 50% 概率收到两次同类额外请求。</p>'+
        '<button type="button" class="btn-primary" data-scrub-full'+(!dirty()||api().balance(actor.id,'personal')<fullScrubFee?' disabled':'')+'>全身清洁 · '+cash(fullScrubFee)+'</button></div><dialog id="m3202ScrubRequest" class="m344-purchase-dialog m3202-scrub-block" aria-labelledby="m3202ScrubRequestTitle">'+
        '<h4 id="m3202ScrubRequestTitle" tabindex="-1">搓澡师傅的额外请求</h4>'+
        '<p data-scrub-detail></p><p data-scrub-health></p><p class="item-desc">拒绝会取消本次搓澡，不扣款。</p>'+
        '<div class="m3202-scrub-actions"><button type="button" class="btn-primary" data-scrub-accept>同意并继续</button>'+
        '<button type="button" class="btn-subtle" data-scrub-decline>拒绝并取消</button></div></dialog>'+
        actions(button('bath-pool','去大汤池子'));
    }else if(tab==='cafe'){
      body='<div class="county-plan"><h3 class="section-heading">二楼小馆</h3><p id="m3181BathCafe">装修中</p><p class="item-desc">暂未营业。</p></div>';
    }else{
      const entry=(id,label,sub)=>'<button type="button" class="btn-subtle m3181-bath-entry" data-n2-street="'+id+'"><strong>'+label+'</strong><small>'+sub+'</small></button>';
      body='<div class="county-plan"><strong>澡堂菜单</strong><div class="m3181-bath-menu">'+
        entry('bath-pool','大汤池子','随机遇到 2–10 位客人 · 以 45 岁以上男性为主')+entry('bath-master','搓澡师傅','指定部位清洁 · 可多选')+
        entry('bath-cafe','二楼小馆','活动与保养')+'</div></div>'+wash+selfBath;
    }
    openPanel(ui,title,actor,
      '<p class="county-plan">个人整洁度 <strong>'+value.overallCleanliness+'/100</strong> · 需清洁部位 '+low+' 处</p>'+body,
      root=>{
        const active=()=>root.isConnected&&e.state===state&&sameActor(actor);
        for(const item of ['pool','master','cafe'])listen(root,'bath-'+item,()=>{if(active())bathhouse(ui,null,item);});
        listen(root,'bath-refresh',()=>{
          if(!active()||tab!=='pool'||state.day!==visit.day)return;
          const signature=guests=>guests.map(g=>g.person.id).sort().join('|');
          const old=signature(visit.guests);
          let guests;
          for(let i=0;i<4;i++){
            guests=bathGuests(e,actor);
            if(signature(guests)!==old)break;
          }
          bathhouse(ui,{ok:true,msg:'已刷新池边人物。'},'pool',{...visit,guests,lines:new Map(),recent:[]});
        });
        const model=api(),persist=()=>{
          try{return model.save()!==false;}catch{return false;}
        };
        for(const entry of root.querySelectorAll('[data-bath-guest]'))entry.onclick=()=>{
          if(active())bathhouse(ui,null,'guest',visit,Number(entry.dataset.bathGuest));
        };
        if(tab==='guest')for(const [key,,say] of bathTopics)listen(root,'bath-topic-'+key,()=>{
          if(!active()||!guest)return;
          const person=model.lookup(guest.person.id);
          const result=person?window.N2Talk?.begin(person.id,key):null;
          if(result?.ok&&result.entry)window.M3188BathCafe?.rememberPoolContact?.(person.id);
          if(person){
            visit.lines.set(guestIndex,{say:result?.entry?.say||result?.msg||'这会儿不方便聊天。',note:result?.entry?result.msg:'',
              chatted:Boolean(visit.lines.get(guestIndex)?.chatted||result?.ok&&result.entry)});
          }else{
            const canTalk=actor.n2TalkPreference!==false&&guest.person.n2TalkPreference!==false;
            visit.lines.set(guestIndex,{say:canTalk?say:'这会儿想安静歇一会儿，下回再聊吧。',
              chatted:canTalk||Boolean(visit.lines.get(guestIndex)?.chatted)});
          }
          if(person?Boolean(result?.ok&&result.entry):actor.n2TalkPreference!==false&&guest.person.n2TalkPreference!==false)
            visit.recent=[guestIndex,...visit.recent.filter(i=>i!==guestIndex)].slice(0,2);
          bathhouse(ui,null,'guest',visit,guestIndex);
        });
        listen(root,'bath-solo',()=>{
          if(!active()||tab!=='guest'||visit?.day!==state.day||!visit.lines.get(guestIndex)?.chatted)return;
          window.M3188BathCafe?.openPoolSolo(ui,guest.person.id,notice=>bathhouse(ui,notice,'guest',visit,guestIndex));
        });
        listen(root,'bath-duo',()=>{
          if(!active()||!duoIds||visit.day!==state.day)return;
          window.M3188BathCafe?.openPoolDuo(ui,duoIds,notice=>bathhouse(ui,notice,'guest',visit,guestIndex));
        });
        listen(root,'bath-wash',event=>{
          if(!active()||nearDeathReason(actor)||!dirty()||health.freeBathUsed(e,actor.id))return;
          event.currentTarget.disabled=true;
          const undo=health.cleanUp(profile(actor),{freeDay:state.day});
          if(!persist()){undo();bathhouse(ui,{ok:false,msg:'存档未写入，整洁度未改变。'},tab,visit);return;}
          ui.renderAll?.();bathhouse(ui,{ok:true,msg:'免费冲洗完成，个人和各部位整洁度各恢复 50 点，上限 100。'},tab,visit);
        });
        listen(root,'bath-self',event=>{
          if(!active()||tab!=='hall'||event.currentTarget.disabled||!dirty()||nearDeathReason(actor))return;
          event.currentTarget.disabled=true;
          const p=profile(actor),before=health.read(e,actor.id),wallet=p.personalBalance;
          if(!model.pay(selfBathFee,actor.id,{source:'personal',ledger:'bath_self'})){
            bathhouse(ui,{ok:false,msg:'个人钱包余额不足，未扣款。'});return;
          }
          const undo=health.cleanUp(p,{full:true});
          if(!persist()){undo();p.personalBalance=wallet;window.R4DailyPanel?.discardNote(p,wallet,wallet-selfBathFee,'bath_self');bathhouse(ui,{ok:false,msg:'存档未写入，未扣款、未改变整洁度。'});return;}
          ui.renderAll?.();bathhouse(ui,{ok:true,msg:'自助清洁完成：支出 '+cash(selfBathFee)+'，个人整洁度 '+before.overallCleanliness+'→100，'+before.parts.filter(x=>x.cleanliness<100).length+' 处部位整洁度已恢复。健康、精力和专项治疗状态未改变。'});
        });
        const form=root.querySelector('#m3183BathScrub');
        if(!form)return;
        const submit=form.querySelector('[type=submit]'),quote=form.querySelector('#m3183BathQuote'),
          request=root.querySelector('#m3202ScrubRequest'),requestTitle=request.querySelector('h4'),
          receipt=root.querySelector('#m3202ScrubReceipt'),fullButton=root.querySelector('[data-scrub-full]');
        function cancelDialog(dialog,onCancel){
          dialog.addEventListener('cancel',event=>{event.preventDefault();onCancel();});
          dialog.addEventListener('keydown',event=>{
            if(event.key!=='Escape')return;
            event.preventDefault();event.stopPropagation();onCancel();
          });
        }
        if(receipt){
          const close=()=>{
            if(!receipt.open)return;
            receipt.close();root.querySelector('#n2StreetTitle')?.focus({preventScroll:true});
          };
          receipt.querySelector('[data-scrub-close]').onclick=close;
          cancelDialog(receipt,close);
          receipt.showModal();
          receipt.querySelector('[data-scrub-close]').focus({preventScroll:true});
        }
        const chosen=()=>Array.from(form.querySelectorAll('input[name=part]:checked:not(:disabled)'),el=>el.value);
        const current=()=>({health:health.read(e,actor.id),energy:model.getEnergy(actor.id),wallet:model.balance(actor.id,'personal')});
        const signature=ids=>ids.join('|');
        const eligibility=()=>JSON.stringify([actor.age,actor.gender,actor.status,actor.orientation,
          actor.privateDailyIntimacyPreference,window.M3Experience?.enabled(e),window.M3Experience?.allowed(e,actor,bathAttendant)]);
        const validIds=()=>{const selected=new Set(chosen());return health.read(e,actor.id).parts.filter(p=>selected.has(p.id)&&p.cleanliness<100).map(p=>p.id);};
        let pending=null;
        const refresh=()=>{
          const count=chosen().length,total=count*bathScrubFee,balance=model.balance(actor.id,'personal');
          submit.hidden=Boolean(pending);
          submit.disabled=Boolean(pending)||!count||balance<total;
          fullButton.disabled=Boolean(pending)||!dirty()||balance<fullScrubFee;
          if(!pending&&request.open)request.close();
          quote.textContent=count?'已选 '+count+' 处 · 合计 '+cash(total)+(balance<total?' · 个人钱包余额不足':''):
            low?'请至少勾选一处。':'各部位都已干净，无需付费。';
        };
        const fail=msg=>{pending=null;refresh();quote.textContent=msg;};
        refresh();form.addEventListener('change',()=>{
          if(pending)return fail('勾选已变化，先前的请求已取消，未扣款。');
          refresh();
        });
        const decline=()=>{
          if(!pending||!active())return;
          const trigger=pending.full?fullButton:submit;
          fail('已拒绝额外请求，本次搓澡取消，未扣款。');(trigger||submit).focus({preventScroll:true});
        };
        request.querySelector('[data-scrub-decline]').onclick=decline;
        cancelDialog(request,decline);
        request.querySelector('[data-scrub-accept]').onclick=()=>{
          const plan=pending;if(!plan||!active())return;
          if(dayChanged(plan)||(!plan.full&&signature(validIds())!==signature(plan.ids))||
            JSON.stringify(current())!==JSON.stringify(plan.before)||eligibility()!==plan.eligibility)
            return fail('当前状态已变化，请重新提交，未扣款。');
          settle(plan);
        };
        const dayChanged=plan=>state.day!==plan.day;
        function order(full){
          if(!active()||pending||(full?fullButton:submit).disabled)return;
          const ids=validIds(),count=full?2:1;
          if(!full&&(!ids.length||ids.length!==chosen().length))return fail('整洁度已变化，请重新选择，未扣款。');
          const cost=full?fullScrubFee:ids.length*bathScrubFee,before=current();
          const key=bathScrubOffer(e,actor,ids,full),attendant={...bathAttendant};
          const plan={ids,key,count,full,attendant,day:state.day,cost,before,eligibility:eligibility(),wear:null,energy:0};
          if(!key)return settle(plan);
          const activityLabel=window.M386ExperienceDetails?.actLabels?.[key]||'亲密互动';
          const wear=health.charges({[key]:count},count);
          wear.overall.clean=0;
          for(const loss of Object.values(wear.parts))loss.clean=0;
          plan.wear=wear;plan.energy=model.energyCost(actor.id,5,{bodyActivity:'intimacy',intimacyPartners:[actor,attendant],categoryItems:count}).cost;
          const restriction=window.M386ExperienceDetails?.healthBlock(e,[actor,attendant],{types:[key],activity:'bath_scrub'})||
            health.treatmentBlock(e,[actor],[key])||health.checkWear(e,[[actor,wear]]);
          if(restriction||before.energy<=0||before.energy<plan.energy){
            // Cleaning is never blocked by low health or low energy; skip only the optional extra offer.
            plan.key=null;plan.wear=null;plan.energy=0;
            return settle(plan);
          }
          const risk=[{label:'个人',value:before.health.overall,loss:wear.overall.health},
            ...before.health.parts.map(p=>({...p,loss:wear.parts[p.id]?.health||0}))]
            .filter(p=>p.loss>0&&p.value-p.loss<=20);
          request.querySelector('[data-scrub-detail]').textContent='完成 '+count+' 次「'+activityLabel+'」才继续搓澡。额外互动不扣整洁度。确认后支付 '+cash(cost)+'。';
          const scrubBox=request.querySelector('[data-scrub-health]');
          const scrubText=health.describeWear(e,[[actor,wear]]);
          const escScrub=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
          const lowNote=risk.length?'。健康度提醒：有部位将降至 20 或以下，同意即确认继续。':'';
          scrubBox.innerHTML='<div>预计消耗精力 −'+plan.energy+' 点'+(risk.length?' · <span class="m32189-wear-low">健康度提醒</span>':'')+'</div>'+
            (scrubText?'<details class="m32189-wear-fold"'+(risk.length?' open':'')+' style="margin-top:6px;"><summary class="m32189-wear-summary"><span class="m32189-wear-title">扣减预览 · 合并</span><span class="m32189-wear-meta">'+(risk.length?'<span class="m32189-wear-low">健康度提醒</span>':'展开查看明细')+'</span></summary><div class="m32189-wear-body"><p class="item-desc" style="margin:0;">'+escScrub(scrubText+lowNote)+'</p></div></details>':'');
          pending=plan;refresh();request.showModal();requestTitle.focus({preventScroll:true});
        }
        form.addEventListener('submit',event=>{event.preventDefault();order(false);});
        fullButton.onclick=()=>order(true);
        function settle({ids,key,count,full,attendant,day,cost,before,wear,energy}){
          if(!active()||state.day!==day)return;
          pending=null;submit.disabled=true;
          if(request.open)request.close();
          const p=profile(actor);
          const remember=(o,fields)=>fields.map(k=>[o,k,Object.hasOwn(o,k),o[k]]);
          const people=key?[...new Set([actor,...(window.FamilyLife?.roster?.(e)?.get(actor.id)||[])])]:[];
          const prior=[...remember(p,['personalBalance','energy','staminaReserve347','health174']),...remember(state,['m36Experience']),
            ...people.flatMap(person=>remember(person,['intimacyStatus','intimacyConfirmed','sexualHistoryLocked']))];
          const rollback=()=>{for(const [o,k,had,v] of prior)if(had)o[k]=v;else delete o[k];};
          if(!model.pay(cost,actor.id,{source:'personal'}))return fail('个人钱包余额不足，未扣款。');
          if(key){
            state.m36Experience={...state.m36Experience};
            if(!window.PrivateHistory?.recordMany(e,[actor,attendant],{activity:'bath_scrub',clubActCounts:{[key]:count},occurrences:count})){
              rollback();return fail('额外请求未完成，本次搓澡未扣款。');
            }
            delete state.m36Experience['p:'+attendant.id];
            health.applyWear(p,wear);
            if(energy)model.setEnergy(actor.id,model.getEnergy(actor.id)-energy);
          }
          health.cleanUp(p,{parts:ids,full});
          if(!persist()){rollback();return fail('存档未写入，未扣款，整洁度和活动记录均未改变。');}
          const extra=key?'额外互动已记录 '+count+' 次，不扣整洁度。':'';
          const after=current();
          ui.renderAll?.();bathhouse(ui,{ok:true,msg:extra+(full?'全身清洁完成，个人和所有部位整洁度恢复到 100。':'已清洁 '+ids.length+' 处，所选部位整洁度恢复到 100。'),scrubReceipt:{before,after,cost}},tab,visit);
        }
      },{notice,focus:tab==='pool'&&notice?.msg==='已刷新池边人物。'?btnSelector('bath-refresh'):undefined,walletSource:'personal',backTo:()=>tab==='guest'?bathhouse(ui,null,'pool',visit):tab==='hall'?open(ui,'bathhouse'):bathhouse(ui),
        backLabel:tab==='guest'?'返回大汤池子':tab==='hall'?'返回商业街':'返回澡堂菜单'});
  }
  function openShop(ui,shopId,options){if(shopId==='red-workshop')return redWorkshop(ui);if(shopId==='bathhouse')return bathhouse(ui);if(shopId==='category-school')return categorySchool(ui);if(shopId==='archive')return archive(ui);if(shopId==='gallery')return gallery(ui);if(shopId==='clinic')return clinic(ui);if(shopId==='beauty')return beauty(ui);if(shopId==='clothing')return clothing(ui,null,null,options);if(shopId==='pawn')return pawn(ui);if(shopId==='salon')return salon(ui);if(shopId==='shop')return shop(ui);if(shopId==='hotel')return hotel(ui);if(shopId==='careers')return careers(ui);if(shopId==='school')return school(ui);if(shopId==='hongxing')return hongxing(ui);return open(ui,shopId);}
  window.N2Street={bathAdvice,confirmPurchase,restorePurchase,terminatePregnancyFor,isCurrentlyPregnant,open,openShop,clinic,shop,wardrobe,salon,hotel,careers,school,checkFiftyShades,calcFiftyShadesReward,hotelPersonLabel,resolveHotelGuests,HOTEL_BARGAIN_TIERS,calcHotelBargainChance,resolveHotelBargain,calcHotelOutcome,openHotelInvite};
})();
