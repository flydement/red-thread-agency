'use strict';
// N2 business street is a personal-mode view. It never charges the agency.
(function(){
  const uiApi=()=>window.N2;
  const terms={
    temporary:{id:'temporary',label:'购买避孕药',price:45,info:'游戏内获得 7 天防护，可重复续期。'},
    permanent:{id:'permanent',label:'绝育（游戏设定）',price:250,info:'在当前游戏内长期有效，可在诊所取消。'},
    restore:{id:'restore',label:'恢复绝育（游戏设定）',price:60,info:'只更改游戏内长期设定，不会清除已记录剧情。'},
    grooming:{id:'grooming',label:'购置护理用品',price:65,info:'性感值 +5。'},
    fashion:{id:'fashion',label:'选购搭配',price:85,info:'个人魅力 +5。'},
    hotel:{id:'hotel',label:'办理入住',price:120}
  };
  const cash=n=>'¥'+Math.max(0,Number(n)||0).toLocaleString('zh-CN');
  const safe=(ui,v)=>ui.escapeAttr(String(v??''));
  const currentDay=()=>window.GameEngine?.state?.day??0;
  const adult=p=>p?.id&&Number.isFinite(p.age)&&p.age>=18;
  const profile=(person)=>uiApi().profile(person.id)||{};
  function finance(ui,actor){
    const p=profile(actor);
    return '<p class="item-desc">个人余额 <strong>'+cash(p.balance)+'</strong> · 商业街费用不从事务所扣除。</p>';
  }
  function openPanel(ui,title,body,bind){
    ui.openModal('<section class="relationship-desk" id="n2StreetPanel" aria-labelledby="n2StreetTitle">'+
      '<h2 class="section-heading" id="n2StreetTitle" tabindex="-1">'+safe(ui,title)+'</h2>'+body+'</section>');
    const root=document.getElementById('n2StreetPanel');
    bind(root);
    root.querySelector('#n2StreetTitle')?.focus({preventScroll:true});
    return root;
  }
  const button=(id,label,primary=false)=>'<button type="button" data-n2-street="'+id+'" class="'+
    (primary?'btn-primary':'btn-subtle')+'">'+label+'</button>';
  function listen(root,id,accept){
    root.querySelector('[data-n2-street="'+id+'"]')?.addEventListener('click',accept);
  }
  function back(root,ui){
    listen(root,'back',()=>open(ui));
  }
  function feedback(ui,text,ok=true){
    ui.toast?.(text,ok?'jade':'warn');
  }
  function sameActor(actor){
    return Boolean(actor?.id&&uiApi()?.actor()?.id===actor.id);
  }
  function open(ui){
    const actor=uiApi()?.actor();
    if(!actor){feedback(ui,'请先进入个人模式。',false);return;}
    openPanel(ui,'临江县商业街',finance(ui,actor)+
      '<p class="item-desc">逛诊所、商店、旅馆和劳务市场。办理业务前可先查看游戏效果。</p>'+
      '<div class="n2-storefronts" aria-label="商业街店铺">'+
        [['clinic','华佗诊所','避孕与生育保护','✚'],['shop','华润商场','购置魅力与性感道具','✦'],
          ['hotel','宜家酒店','和已认识的人休息','▣'],['careers','劳务市场','查看岗位与自主换职','⚒']]
          .map(([id,name,description,sign])=>'<button type="button" class="n2-storefront" data-n2-street="'+id+'"><span aria-hidden="true">'+sign+'</span><strong>'+name+'</strong><small>'+description+'</small></button>').join('')+'</div>'+
      '<p class="item-desc">这些选项只影响游戏存档。</p><div class="relationship-actions">'+button('close','返回个人模式')+'</div>',root=>{
        listen(root,'clinic',()=>clinic(ui));
        listen(root,'shop',()=>shop(ui));
        listen(root,'hotel',()=>hotel(ui));
        listen(root,'careers',()=>careers(ui));
        listen(root,'close',()=>ui.closeModal());
      });
  }
  function item(ui,row,off=false,why=''){
    return '<div class="dating-card"><strong>'+safe(ui,row.label)+' · '+cash(row.price)+'</strong>'+
      '<p class="item-desc">'+safe(ui,why||row.info)+'</p>'+
      '<button type="button" class="btn-subtle" data-n2-street="'+row.id+'"'+(off?' disabled':'')+'>选择</button></div>';
  }
  function buy(ui,actor,row,apply,returnTo){
    openPanel(ui,'确认：'+row.label,'<p class="item-desc">'+safe(ui,row.info)+'</p><p class="item-desc">将从'+
      safe(ui,actor.name)+'的个人余额扣除 '+cash(row.price)+'。</p><div class="relationship-actions">'+
      button('confirm','确认支付',true)+button('cancel','取消')+'</div>',root=>{
        listen(root,'cancel',returnTo);
        listen(root,'confirm',event=>{
          const api=uiApi();
          if(!sameActor(actor)){feedback(ui,'操作人物已变更。',false);open(ui);return;}
          event.currentTarget.disabled=true;
          if(!api.pay(row.price)){feedback(ui,'个人余额不足。',false);returnTo();return;}
          apply(profile(actor));
          api.save();
          returnTo();
          feedback(ui,row.label+'已完成。');
        });
      });
  }
  function clinic(ui){
    const actor=uiApi()?.actor();
    if(!actor){open(ui);return;}
    const p=profile(actor),until=Number(p.contraceptionUntil)||0;
    const state=p.sterile?'已登记长期不生育':until>currentDay()?'防护至第 '+until+' 天':'当前没有防护设定';
    openPanel(ui,'商业街 · 华佗诊所',finance(ui,actor)+'<p class="county-plan">'+safe(ui,state)+'</p>'+
      '<p class="item-desc">仅为游戏内生育设定，不代表医疗建议。</p>'+
      item(ui,terms.temporary,!adult(actor)||p.sterile)+
      item(ui,p.sterile?terms.restore:terms.permanent,!adult(actor))+
      '<div class="relationship-actions">'+button('back','返回商业街')+'</div>',root=>{
        back(root,ui);
        if(!adult(actor))return;
        listen(root,'temporary',()=>buy(ui,actor,terms.temporary,q=>{
          q.contraceptionUntil=Math.max(currentDay(),Number(q.contraceptionUntil)||0)+7;
        },()=>clinic(ui)));
        listen(root,'permanent',()=>buy(ui,actor,terms.permanent,q=>{q.sterile=true;},()=>clinic(ui)));
        listen(root,'restore',()=>buy(ui,actor,terms.restore,q=>{q.sterile=false;},()=>clinic(ui)));
      });
  }
  function shop(ui){
    const actor=uiApi()?.actor();
    if(!actor){open(ui);return;}
    const p=profile(actor),atMax=v=>(Number(v)||0)>=100;
    openPanel(ui,'商业街 · 华润商场',finance(ui,actor)+
      '<p class="item-desc">魅力 '+(Number(p.charm)||0)+'/100 · 性感值 '+(Number(p.appeal)||0)+'/100</p>'+
      item(ui,terms.grooming,atMax(p.appeal),atMax(p.appeal)?'性感值已达上限。':'')+
      item(ui,terms.fashion,atMax(p.charm),atMax(p.charm)?'魅力已达上限。':'')+
      '<div class="relationship-actions">'+button('back','返回商业街')+'</div>',root=>{
        back(root,ui);
        listen(root,'grooming',()=>buy(ui,actor,terms.grooming,q=>{
          q.appeal=Math.min(100,(Number(q.appeal)||0)+5);
        },()=>shop(ui)));
        listen(root,'fashion',()=>buy(ui,actor,terms.fashion,q=>{
          q.charm=Math.min(100,(Number(q.charm)||0)+5);
        },()=>shop(ui)));
      });
  }
  function careers(ui){
    const api=uiApi(),actor=api?.actor();
    if(!actor){open(ui);return;}
    const jobs=[...new Set(api.careers?.()||[])].filter(job=>typeof job==='string'&&job&&job!==actor.job);
    openPanel(ui,'商业街 · 劳务市场',finance(ui,actor)+
      '<p class="item-desc">当前职业：<strong>'+safe(ui,actor.job||'未登记')+'</strong>。可浏览符合人物条件的职业，原有的年龄、身份等职业限制仍适用。</p>'+
      (jobs.length?'<label class="relationship-peer" for="n2CareerQuery">搜索职业<input id="n2CareerQuery" type="search" placeholder="输入职业名称"></label>'+
        '<label class="relationship-peer" for="n2CareerJob">想更换的职业<select id="n2CareerJob"></select></label>'+
        '<div class="relationship-actions">'+button('apply','确认换工作',true)+'</div>':
        '<p class="county-plan">当前暂无其他可选职业。</p>')+
      '<div class="relationship-actions">'+button('back','返回商业街')+'</div>',root=>{
        back(root,ui);
        const query=root.querySelector('#n2CareerQuery'),select=root.querySelector('#n2CareerJob'),apply=root.querySelector('[data-n2-street=apply]');
        if(!query||!select||!apply)return;
        const paint=()=>{
          const term=query.value.trim().toLocaleLowerCase(),old=select.value;
          const matches=term?jobs.filter(j=>j.toLocaleLowerCase().includes(term)):jobs;
          select.innerHTML='<option value="">'+(matches.length?'请选择':'未找到符合条件的职业')+'</option>'+
            matches.map(job=>'<option value="'+safe(ui,job)+'">'+safe(ui,job)+'</option>').join('');
          if(matches.includes(old))select.value=old;
          apply.disabled=!select.value;
        };
        query.addEventListener('input',paint);
        select.addEventListener('change',()=>{apply.disabled=!select.value;});
        paint();
        listen(root,'apply',()=>{
          const job=select.value;
          if(!sameActor(actor)||!jobs.includes(job)){careers(ui);return;}
          openPanel(ui,'确认更换职业','<p class="item-desc">将'+safe(ui,actor.name)+'的职业从「'+safe(ui,actor.job||'未登记')+'」改为「'+safe(ui,job)+'」。</p>'+
            '<div class="relationship-actions">'+button('confirm','确认更换',true)+button('cancel','取消')+'</div>',dialog=>{
              listen(dialog,'cancel',()=>careers(ui));
              listen(dialog,'confirm',event=>{
                event.currentTarget.disabled=true;
                const result=sameActor(actor)?api.setCareer?.(job):null;
                careers(ui);
                feedback(ui,result?.msg||'无法更换，请检查当前人物及职业条件。',Boolean(result?.ok));
              });
            });
        });
      });
  }
  function eligibleHotel(a,b,api){
    const eng=window.GameEngine;
    return Boolean(adult(a)&&adult(b)&&a.id!==b.id&&api.known(b.id)&&
      !window.FamilyLife?.related?.(eng,a.id,b.id)&&[a,b].every(p=>
        p.privateCompanionIntimacyPreference!==false&&p.n2HotelPreference!==false&&!p.countyHouseholdPressure));
  }
  function hotel(ui){
    const api=uiApi(),actor=api?.actor();
    if(!actor){open(ui);return;}
    const people=(api.people()||[]).filter(p=>eligibleHotel(actor,p,api));
    openPanel(ui,'商业街 · 宜家酒店',finance(ui,actor)+
      '<p class="item-desc">房费 '+cash(terms.hotel.price)+'。只可邀请已认识的成年人，双方分别确认后才会扣费并进入剧情淡出。</p>'+
      (!adult(actor)?'<p class="county-plan">旅馆互动仅对年满 18 岁的人物开放。</p>':!people.length?
        '<p class="county-plan">暂无符合条件的已认识成年人。</p>':
        '<label class="relationship-peer" for="n2HotelGuest">入住对象<select id="n2HotelGuest"><option value="">请选择</option>'+
        people.map(p=>'<option value="'+safe(ui,p.id)+'">'+safe(ui,p.name)+' · '+p.age+' 岁</option>').join('')+'</select></label>'+
        '<div class="relationship-actions">'+button('continue','查看双方确认',true)+'</div>')+
      '<div class="relationship-actions">'+button('back','返回商业街')+'</div>',root=>{
        back(root,ui);
        const guest=root.querySelector('#n2HotelGuest'),next=root.querySelector('[data-n2-street=continue]');
        if(!guest||!next)return;
        next.disabled=true;
        guest.addEventListener('change',()=>{next.disabled=!guest.value;});
        listen(root,'continue',()=>{
          const other=people.find(p=>p.id===guest.value);
          if(!sameActor(actor)||!eligibleHotel(actor,other,api)){hotel(ui);return;}
          hotelConsent(ui,actor,other);
        });
      });
  }
  function hotelConsent(ui,actor,other){
    const api=uiApi(),protectedPair=api.protected(actor.id)||api.protected(other.id);
    const showRisk=!protectedPair&&actor.gender!==other.gender&&[actor,other].every(p=>p.childPlanPreference!==false);
    const opt=(id,text)=>'<label class="county-opt"><input type="checkbox" id="'+id+'">'+safe(ui,text)+'</label>';
    openPanel(ui,'旅馆 · 双方分别确认',finance(ui,actor)+
      '<p class="item-desc">任何一方不同意，请返回，不扣费。</p>'+
      opt('n2HotelActorAgree',actor.name+' 同意本次入住及私密剧情')+
      opt('n2HotelGuestAgree',other.name+' 同意本次入住及私密剧情')+
      (showRisk?'<details class="county-plan"><summary>生育剧情选项（可不选）</summary>'+
        opt('n2HotelActorRisk',actor.name+' 同意本次可能出现生育剧情')+
        opt('n2HotelGuestRisk',other.name+' 同意本次可能出现生育剧情')+'</details>':
        '<p class="item-desc">本次不会触发生育剧情。</p>')+
      '<div class="relationship-actions">'+button('checkin','确认支付 '+cash(terms.hotel.price),true)+
      button('cancel','返回，不付款')+'</div>',root=>{
        const checked=id=>Boolean(root.querySelector('#'+id)?.checked);
        const mutual=()=>checked('n2HotelActorAgree')&&checked('n2HotelGuestAgree');
        const submit=root.querySelector('[data-n2-street=checkin]');
        const sync=()=>{submit.disabled=!mutual();};
        root.addEventListener('change',sync);sync();
        listen(root,'cancel',()=>hotel(ui));
        listen(root,'checkin',()=>{
          if(!mutual()||!sameActor(actor)||!eligibleHotel(actor,other,api)){hotel(ui);return;}
          submit.disabled=true;
          if(!api.pay(terms.hotel.price)){feedback(ui,'个人余额不足。',false);hotel(ui);return;}
          const liveProtection=api.protected(actor.id)||api.protected(other.id);
          let note='';
          if(!liveProtection&&showRisk&&checked('n2HotelActorRisk')&&checked('n2HotelGuestRisk')){
            const result=api.hotelPregnancy?.(actor,other,[actor.id,other.id]);
            note=result?.msg||'本次未触发生育剧情。';
          }
          api.save();
          openPanel(ui,'旅馆 · 已入住','<p class="county-plan">双方分别同意，剧情在这里淡出。</p>'+
            (note?'<p class="item-desc">'+safe(ui,note)+'</p>':'')+
            finance(ui,actor)+'<div class="relationship-actions">'+button('back','返回商业街',true)+'</div>',result=>back(result,ui));
        });
      });
  }
  window.N2Street={open,clinic,shop,hotel,careers};
})();
