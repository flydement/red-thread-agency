'use strict';
(()=>{
  const tiers=Object.freeze([
    {price:500,days:1,points:1},{price:2000,days:3,points:5},{price:5000,days:3,points:10},{price:10000,days:7,points:50}
  ].map(Object.freeze));
  const maximum=3;
  const tier=id=>tiers.find(x=>x.price===Number(id));
  const labels=()=>window.M386ExperienceDetails?.preferenceLabels||window.M386ExperienceDetails?.actLabels||{};
  const known=id=>typeof id==='string'&&Object.hasOwn(labels(),id);
  const label=id=>String(labels()[id]||'').replace(/（[^（）]*）$/,'');
  const profile=(e,id)=>e.state.n2?.profiles?.['p:'+id];
  const entry=(e,id)=>e.state.m36Experience?.['p:'+id];
  const cash=n=>'¥'+n.toLocaleString('zh-CN');
  const own=(e,id)=>e===window.GameEngine&&window.N2?.actor?.()?.id===id;
  const err=msg=>({ok:false,msg});
  function allowed(e,id){
    const actor=window.N2?.actor?.();
    return own(e,id)&&window.M3Experience?.enabled(e)&&window.PrivateHistory?.adult(actor)&&
      window.N2.playable(actor)&&!window.N2.isNearDeath?.(id);
  }
  function learned(e,id,category){
    const points=entry(e,id)?.classTraining125?.[category];
    return known(category)&&Number.isSafeInteger(points)&&points>=0?Math.min(100,points):0;
  }
  function level(e,id,category){
    return window.M3115IntimacyQuality?.level(e,id,category,learned(e,id,category))??learned(e,id,category);
  }
  function courses(e,id){
    const saved=profile(e,id)?.categoryTraining125,seen=new Set();
    return (Array.isArray(saved)?saved:[]).filter(c=>{
      if(!known(c?.category)||seen.has(c.category)||!tier(c.price)||!Number.isSafeInteger(c.from)||
        !Number.isSafeInteger(c.due)||c.from<1||c.from>e.state.day||c.due!==c.from+(c.fast===true?1:tier(c.price).days))return false;
      seen.add(c.category);return true;
    }).slice(0,maximum);
  }
  function quote(e,id,items){
    if(!allowed(e,id))return err('仅限当前可行动的成年主角，且须开启成人剧情。');
    if(!Array.isArray(items)||!items.length||items.length>maximum)return err('每批须选择 1–3 项培训。');
    const active=courses(e,id);
    if(active.length+items.length>maximum)return err('同时最多登记 3 项培训，请先领取已到期成果。');
    const fast=!!window.A5Study?.fast(e,id,window.N2.actor());
    const busy=new Set(active.map(c=>c.category)),plan=[];
    for(const item of items){
      const category=item?.category,grade=tier(item?.price);
      if(!known(category)||!grade)return err('每项都要选择有效分类及档位。');
      if(busy.has(category))return err('同一分类不能重复报名。');
      const current=level(e,id,category);
      if(current>=100)return err('「'+label(category)+'」已达到 100，不需要重复培训。');
      busy.add(category);
      plan.push({category,price:grade.price,from:e.state.day,due:e.state.day+(fast?1:grade.days),...(fast?{fast}:{}),gain:Math.min(grade.points*(fast?10:1),100-current)});
    }
    return {ok:true,plan,total:plan.reduce((sum,c)=>sum+c.price,0)};
  }
  function restore(o,k){
    const prev=Object.getOwnPropertyDescriptor(o,k);
    return ()=>{if(prev)Object.defineProperty(o,k,prev);else delete o[k];};
  }
  function enroll(e,id,items,{state,quotedTotal}={}){
    if(!e?.state||e.state!==state)return err('当前存档已更换，未扣款。');
    const preview=quote(e,id,items);
    if(!preview.ok)return preview;
    if(quotedTotal!==preview.total)return err('报名费用已变化，未扣款。');
    const model=window.N2,p=model.profile(id),prev=courses(e,id);
    const resetBalance=restore(p,'personalBalance'),resetCourses=restore(p,'categoryTraining125');
    if(!model.pay(preview.total,id,{source:'personal'}))return err('个人钱包余额不足，未扣款。');
    try{
      p.categoryTraining125=[...prev,...preview.plan.map(({gain,...course})=>course)];
      if(!model.save())throw Error('not saved');
    }catch{
      resetBalance();resetCourses();return err('存档未写入，未扣款或报名。');
    }
    return {ok:true,msg:'已报名 '+preview.plan.length+' 项，个人钱包支付 '+cash(preview.total)+'。到期请回怡红院领取。'};
  }
  function collect(e,id,category,{state,quotedDue}={}){
    if(!e?.state||state!==e.state||!allowed(e,id))return err('当前人物或存档已变化，未领取。');
    const pending=courses(e,id),course=pending.find(c=>c.category===category);
    if(!course||course.due!==quotedDue)return err('找不到待领取的培训，请刷新课程。');
    if(e.state.day<course.due)return err('第 '+course.due+' 天起可领取，暂未到期。');
    const model=window.N2,p=model.profile(id),key='p:'+id,row=entry(e,id);
    const resetLedger=restore(e.state,'m36Experience'),resetCourses=restore(p,'categoryTraining125');
    const gain=Math.min(tier(course.price).points*(course.fast===true?10:1),100-level(e,id,category));
    try{
      e.state.m36Experience={...e.state.m36Experience,[key]:{...row,
        classTraining125:{...row?.classTraining125,[category]:learned(e,id,category)+gain}}};
      p.categoryTraining125=pending.filter(c=>c!==course);
      if(!model.save())throw Error('not saved');
    }catch{resetLedger();resetCourses();return err('存档未写入，成果尚未领取。');}
    return {ok:true,msg:'已领取「'+label(category)+'」培训成果：分类经验 '+(gain?'+'+gain:'已满 100，本次不再增加')+'。'};
  }
  function markup(ui,e,id){
    const esc=s=>ui.escapeAttr(String(s)),list=courses(e,id),open=maximum-list.length;
    const fast=window.A5Study?.fast(e,id,window.N2.actor());
    const blocked=!allowed(e,id),busy=new Set(list.map(c=>c.category));
    const allKeys=Object.keys(labels()),maxedCount=allKeys.filter(k=>level(e,id,k)>=100).length;
    const dueList=list.filter(c=>e.state.day>=c.due);
    const options=allKeys.filter(k=>!busy.has(k)&&level(e,id,k)<100);
    const levelLine=(category)=>esc(label(category))+' · '+level(e,id,category)+'/100';
    const track=(c)=>{
      const grade=tier(c.price),left=Math.max(0,c.due-e.state.day);
      return '<article class="m3125-active-course"><header><strong>'+esc(label(c.category))+'</strong><small>'+cash(grade.price)+' · 分类经验 +'+Math.min(100-level(e,id,c.category),grade.points*(c.fast?10:1))+'</small></header>'+
        '<div class="m3114-school-progress"><strong>'+(left?'学习中 · 剩 '+left+' 天':'已到期 · 可领取')+'</strong><small>第 '+c.due+' 天起</small>'+
        '<progress aria-label="'+esc(label(c.category)+' 培训进度')+'" max="'+(c.due-c.from)+'" value="'+(c.due-c.from-left)+'"></progress></div>'+
        (!left?'<button type="button" class="btn-subtle" data-m3125-collect="'+esc(c.category)+'" data-m3125-due="'+c.due+'"'+(blocked?' disabled':'')+'>领取成果</button>':'')+'</article>';
    };
    const choices='<div class="m3126-training-picks" role="group" aria-label="勾选培训分类">'+
      allKeys.map(k=>{
        const unavailable=busy.has(k)||level(e,id,k)>=100;
        return '<label><input type="checkbox" data-m3125-category value="'+esc(k)+'"'+(unavailable?' disabled':'')+'>'+
          '<span><strong>'+esc(label(k))+'</strong><small>'+level(e,id,k)+'/100'+(busy.has(k)?' · 在学':level(e,id,k)>=100?' · 已满级':'')+'</small></span></label>';
      }).join('')+'</div><div class="m3126-selected-training">'+options.map(k=>
      '<fieldset class="m3125-course-choice" data-m3125-choice="'+esc(k)+'" hidden><legend>'+levelLine(k)+' · 选择档位</legend><div class="m3126-training-tiers">'+
      tiers.map(g=>'<label><input type="radio" data-m3125-tier name="category-'+esc(k)+'" value="'+g.price+'" disabled>'+
        '<span><strong>'+cash(g.price)+'</strong><small>'+(fast?1:g.days)+' 天 · +'+Math.min(100,g.points*(fast?10:1))+'</small></span></label>').join('')+'</div></fieldset>').join('')+'</div>';
    const kpis='<div class="a5-ledger-kpis" aria-label="分类培训概览">'+
      '<div><span>个人钱包</span><strong>'+cash(window.N2?.balance?.(id,'personal')||0)+'</strong></div>'+
      '<div class="'+(dueList.length?'is-hi':'')+'"><span>在学 / 可领</span><strong>'+list.length+'/'+maximum+(dueList.length?' · 可领'+dueList.length:'')+'</strong></div>'+
      '<div><span>满级分类</span><strong>'+maxedCount+' / '+allKeys.length+'</strong></div></div>';
    return '<div class="m3114-school m3125-category-school">'+kpis+'<section class="m3114-school-card"><h3>分类培训 · '+list.length+' / '+maximum+' 项</h3>'+
      '<p class="item-desc">课程按分类单独计费，最多同时学习 3 项。到期回这里领取分类经验，合计上限 100；培训不记实际经历或性能力指数。</p>'+
      (dueList.length>1&&!blocked?'<div class="a5g-quick" style="margin:6px 0"><button type="button" class="btn-primary" data-m3125-collect-all>一键领取全部到期成果 ('+dueList.length+')</button></div>':'')+
      (list.length?list.map(track).join(''):'<p class="item-desc">还没有在学课程。</p>')+'</section>'+
      (blocked?'<p class="item-desc">仅限当前可行动的成年主角办理，须开启成人剧情。</p>':
      !open?'<p class="item-desc">当前课程已满，请先领取到期成果。</p>':
      !options.length?'<p class="item-desc">可选分类均已满级或正在学习。</p>':
      '<form class="m3114-school-card" id="m3125Enroll"><h3>勾选培训分类与档位</h3><p class="item-desc">还能选 '+open+' 项。勾选分类后分别点选档位。</p>'+
        '<div class="a5g-quick" style="margin:6px 0"><button type="button" class="btn-subtle" id="m3125AutoFill">一键选最低级 ('+Math.min(open,options.length)+' 项)</button><button type="button" class="btn-subtle" id="m3125AutoClear">清空选择</button></div>'+
        choices+
        '<p class="item-desc">已接近满级时，实际增加值按剩余空间计算，报名费不变。</p>'+
        '<dl class="m3125-training-total"><div><dt>本次合计</dt><dd data-m3125-total>¥0</dd></div></dl>'+
        '<p role="status" class="item-desc" data-m3125-quote></p><button type="submit" class="btn-primary" disabled>报名并支付</button></form>')+
      '<p role="status" class="item-desc" data-m3125-message></p></div>';
  }
  function bind(ui,e,id,root,reopen){
    const state=e.state,alive=()=>root.isConnected&&state===e.state&&own(e,id);
    const status=root.querySelector('[data-m3125-message]');
    const show=result=>{if(result.ok){ui.renderAll?.();reopen(result);}else status.textContent=result.msg;};
    root.querySelector('[data-m3125-collect-all]')?.addEventListener('click',ev=>{
      const btn=ev.currentTarget;
      if(!alive()||btn.disabled)return;
      btn.disabled=true;
      const due=courses(e,id).filter(c=>e.state.day>=c.due);
      let okCount=0,lastErr='';
      for(const c of due){
        const r=collect(e,id,c.category,{state,quotedDue:c.due});
        if(r.ok)okCount++;else lastErr=r.msg;
      }
      show(okCount?{ok:true,msg:'已一键领取 '+okCount+' 项到期培训成果。'}:{ok:false,msg:lastErr||'暂无可领取的课程。'});
    });
    root.querySelectorAll('[data-m3125-collect]').forEach(button=>button.onclick=()=>{
      if(!alive()||button.disabled)return;
      button.disabled=true;
      const failure=collect(e,id,button.dataset.m3125Collect,{state,quotedDue:Number(button.dataset.m3125Due)});
      if(!failure.ok)button.disabled=false;
      show(failure);
    });
    const form=root.querySelector('#m3125Enroll');
    if(!form)return;
    const options=[...form.querySelectorAll('[data-m3125-category]')];
    const choices=new Map([...form.querySelectorAll('[data-m3125-choice]')].map(row=>[row.dataset.m3125Choice,row]));
    const total=form.querySelector('[data-m3125-total]'),note=form.querySelector('[data-m3125-quote]'),submit=form.querySelector('[type=submit]');
    const rooms=maximum-courses(e,id).length;
    function refresh(){
      const selected=options.filter(x=>x.checked&&choices.has(x.value)).map(x=>x.value);
      for(const box of options)box.disabled=!choices.has(box.value)||!box.checked&&selected.length>=rooms;
      for(const [category,card] of choices){
        const active=selected.includes(category);
        card.hidden=!active;
        for(const grade of card.querySelectorAll('[data-m3125-tier]')){
          grade.disabled=!active;
          if(!active)grade.checked=false;
        }
      }
      const items=selected.map(category=>({category,price:choices.get(category).querySelector('[data-m3125-tier]:checked')?.value||''}));
      const partial=items.reduce((sum,item)=>sum+(tier(item.price)?.price||0),0);
      total.textContent=cash(partial);
      const preview=items.length?quote(e,id,items):null,affordable=preview?.ok&&window.N2.balance(id,'personal')>=preview.total;
      note.textContent=!items.length?'':!preview.ok?preview.msg:!affordable?'个人钱包余额不足。':
        preview.plan.map(c=>label(c.category)+' +'+c.gain+'（第 '+c.due+' 天起）').join(' · ');
      submit.disabled=!preview?.ok||!affordable;
      return {items,preview};
    }
    form.querySelector('#m3125AutoFill')?.addEventListener('click',()=>{
      const sorted=options.filter(x=>choices.has(x.value)).sort((a,b)=>level(e,id,a.value)-level(e,id,b.value));
      for(const box of options)box.checked=false;
      for(const box of sorted.slice(0,rooms))box.checked=true;
      refresh();
      for(const box of sorted.slice(0,rooms)){
        const card=choices.get(box.value),firstTier=card?.querySelector('[data-m3125-tier]:not(:disabled)');
        if(firstTier)firstTier.checked=true;
      }
      refresh();
    });
    form.querySelector('#m3125AutoClear')?.addEventListener('click',()=>{
      for(const box of options)box.checked=false;
      refresh();
    });
    form.addEventListener('change',refresh);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!alive()||submit.disabled)return;
      const {items,preview}=refresh();
      if(!preview?.ok||submit.disabled)return;
      submit.disabled=true;
      const result=enroll(e,id,items,{state,quotedTotal:preview.total});
      if(!result.ok)refresh();
      show(result);
    });
    refresh();
  }
  window.M3125CategorySchool=Object.freeze({tiers,maximum,learned,level,courses,quote,enroll,collect,markup,bind});
})();
