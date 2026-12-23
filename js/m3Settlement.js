'use strict';
// Read the before/after *committed* saves and never change rewards or costs here.
(()=>{
  const frames=new WeakMap();
  const stat=(x,f=0)=>Number.isFinite(x)?x:f;
  const count=x=>typeof x==='string'&&/^\d+$/.test(x)?BigInt(x):Number.isSafeInteger(x)?BigInt(x):0n;
  const mapSum=(obj,key)=>Object.values(obj||{}).reduce((n,x)=>n+count(x?.[key]),0n);
  const person=(s,id)=>s.n2?.profiles?.['p:'+id]||{};
  const ledger=(s,id)=>s.m36Experience?.['p:'+id]||{};
  const read=raw=>{try{return JSON.parse(raw)||null;}catch{return null;}};
  const label=id=>window.N2Items?.getItem?.(id)?.name||'道具';
  const fmt=n=>n.toLocaleString('zh-CN');
  const stripParens=s=>String(s??'').replace(/[（(][^）)]*[）)]/g,'').trim();
  const actLabel=k=>{
    const d=window.M386ExperienceDetails;
    const raw=String(d?.actLabels?.[k]??d?.stageDetails?.[k]??k);
    return stripParens(raw)||raw;
  };
  function frame(e){
    if(!e?.state||!e.saveBaseline)return null;
    const old=frames.get(e);
    if(old&&old.state===e.state)return old;
    const value={state:e.state,key:e.currentSaveKey(),start:e.saveBaseline.get(e.currentSaveKey()),wallet:[],claim:null,success:false};
    frames.set(e,value);
    // Gameplay settles synchronously. Group all component records in this action, never carry them into a later click.
    queueMicrotask(()=>{if(frames.get(e)===value){frames.delete(e);deliver(e,value);}});
    return value;
  }
  function trace(e,id,source,delta){
    if(!Number.isSafeInteger(delta)||!delta)return;
    frame(e)?.wallet.push({id,source,delta});
  }
  function note(e,people,title='互动结算',stage=false,modal=false){
    const current=window.N2?.actor?.()?.id||'';
    if(current&&!people.some(p=>(p?.id??p)===current))return;
    const next=frame(e);
    if(!next)return;
    next.claim={current,title,stage,modal};
  }
  function report(before,after,id,how,wallet=[]){
    const a=person(before,id),b=person(after,id),x=ledger(before,id),y=ledger(after,id);
    const pa=before.m393PerformanceStats?.['p:'+id],pb=after.m393PerformanceStats?.['p:'+id];
    const gain=[],spent=[],score=[],warnings=[];
    function change(name,n,unit='',money=false){
      if(!n)return;
      const negative=n<0,value=negative?-n:n;
      (negative?spent:gain).push([name,(negative?'−':'+')+(money?'¥':'')+fmt(value)+unit]);
    }
    function money(kind,key,actual){
      const list=wallet.filter(r=>r.source===kind&&(kind==='shared'||r.id===id));
      const earned=list.reduce((sum,r)=>sum+Math.max(0,r.delta),0);
      const paid=list.reduce((sum,r)=>sum+Math.min(0,r.delta),0);
      // If a path rolls back money or changes it directly, don't report the unverified gross cash flow.
      if(earned+paid===actual){change(key,earned,'',true);change(key,paid,'',true);}
      else change(key,actual,'',true);
    }
    money('shared','共用经费',stat(after.money)-stat(before.money));
    if(id){
      if(Number.isFinite(a.personalBalance)&&Number.isFinite(b.personalBalance))
        money('personal','个人钱包',b.personalBalance-a.personalBalance);
      else if(wallet.some(r=>r.id===id&&r.source==='personal')){
        // Old saves may not have a first wallet field. Do not count its initialization as earnings.
        const p=window.N2?.lookup?.(id),starting=p?({1:10000,2:20000,3:35000,4:60000}[p.wealthTier]??20000):null;
        const prior=stat(a.personalBalance,stat(a.balance,stat(a.legacyBalance,starting)));
        if(Number.isFinite(prior)&&Number.isFinite(b.personalBalance))money('personal','个人钱包',b.personalBalance-prior);
      }
    }
    const acts=count(y.actual335)-count(x.actual335);
    const shows=(mapSum(pb?.types,'shows')-mapSum(pa?.types,'shows'));
    const watch=(mapSum(pb?.visits,'watch')-mapSum(pa?.visits,'watch'));
    const joined=(mapSum(pb?.visits,'joined')-mapSum(pa?.visits,'joined'));
    if(id){
      if(how.stage?!(shows>0n||watch>0n):acts<=0n)return null;
      change('互动记录',acts,' 次');
      // Unified per-category delta across all M3Settlement entries (bath cafe, old town, stages, club, etc.).
      const actsBefore=x.details386?.acts||{},actsAfter=y.details386?.acts||{};
      const catRows=[];
      for(const k of new Set([...Object.keys(actsBefore),...Object.keys(actsAfter)])){
        const diff=count(actsAfter[k])-count(actsBefore[k]);
        if(diff>0n)catRows.push([actLabel(k),diff]);
      }
      // Fallback for heritage-only saves where details386.acts had no delta (never double-count).
      if(!catRows.length){
        const ca=a.heritage3213?.clubActCounts||{},cb=b.heritage3213?.clubActCounts||{};
        for(const k of new Set([...Object.keys(ca),...Object.keys(cb)])){
          const diff=count(cb[k])-count(ca[k]);
          if(diff>0n)catRows.push([actLabel(k),diff]);
        }
      }
      catRows.sort((u,v)=>(v[1]>u[1]?1:v[1]<u[1]?-1:0));
      for(const [name,diff] of catRows)change(name,diff,' 次');
      change('经验指数',count(y.count)-count(x.count)+shows,' 点');
      change('登台记录',shows,' 场');change('观演记录',watch,' 场');change('演出互动',joined,' 场');
      if(shows>0n){
        const audience=mapSum(pb?.types,'audience')+mapSum(pb?.types,'interactions')-mapSum(pa?.types,'audience')-mapSum(pa?.types,'interactions');
        change('到场观众',audience,' 人次');
      }
      const reserve=window.N2?.energyCap?.(id)>100;
      const getEnergy=p=>stat(p.energy,100)+(reserve&&stat(p.energy,100)>0?stat(p.staminaReserve347,500):0);
      change('精力',getEnergy(b)-getEnergy(a),' 点');
      if(window.M3Body?.foundation)
        change('基础身体值',window.M3Body.foundation(id,{state:after})-window.M3Body.foundation(id,{state:before}),' 点');
      for(const k of Object.keys({...a.items,...b.items}))change(label(k),stat(b.items?.[k])-stat(a.items?.[k]),' 件');
      const reader=window.M3174ProfileHealth;
      if(reader){
        const from=reader.read({state:before},id),to=reader.read({state:after},id);
        change('个人健康度',to.overall-from.overall,' 点');change('个人整洁度',to.overallCleanliness-from.overallCleanliness,' 点');
        if(to.overall<20&&to.overall<from.overall)warnings.push('个人健康度');
        for(const [i,v] of to.parts.entries()){
          change(v.label+'健康度',v.value-from.parts[i].value,' 点');
          change(v.label+'整洁度',v.cleanliness-from.parts[i].cleanliness,' 点');
          if(v.value<20&&v.value<from.parts[i].value)warnings.push(v.label+'健康度');
        }
        if(!a.health174?.conditions?.stage_pelvic_injury&&b.health174?.conditions?.stage_pelvic_injury){
          spent.push(['特殊状态','新增伤情']);
          warnings.push('特殊状态');
        }
      }
      for(const mode of ['marriages','dating']){
        for(const row of after[mode]||[]){
          if(row.male?.id!==id&&row.female?.id!==id)continue;
          const old=(before[mode]||[]).find(item=>item.id===row.id);if(!old)continue;
          const k=mode==='dating'?'affection':'satisfaction';
          if(Number.isFinite(old[k])&&Number.isFinite(row[k]))change(mode==='dating'?'感情度':'婚姻满意度',row[k]-old[k],' 点');
          if(mode==='marriages'&&Number.isFinite(row.intimacyAffection))
            change('伴侣好感',row.intimacyAffection-stat(old.intimacyAffection,stat(old.satisfaction)),' 点');
          if(Number.isFinite(old.compatibility)&&Number.isFinite(row.compatibility))change('契合度',row.compatibility-old.compatibility,' 点');
          const role=row.male?.id===id?'male':'female';
          if(Number.isFinite(old[role]?.trust)&&Number.isFinite(row[role]?.trust))
            change('信任',row[role].trust-old[role].trust,' 点');
        }
      }
      const satisfaction=window.M3115IntimacyQuality;
      if(satisfaction){
        const old=satisfaction.totals({state:before},id),now=satisfaction.totals({state:after},id);
        const p0=satisfaction.pleasureTotals({state:before},id),p1=satisfaction.pleasureTotals({state:after},id);
        for(const [name,qty,sum] of [['互动满意度',now.size-old.size,now.sum-old.sum],['个人体验评分',p1.count-p0.count,p1.sum-p0.sum]])
          if(qty>0n&&sum>=0n)score.push([name,(Number(sum*10n/qty)/10).toFixed(1)+' 分']);
      }
    }else if(!gain.length&&!spent.length)return null;
    return {gain,spent,score,warnings};
  }
  function deliver(e,f){
    const c=f.claim;
    if(!c||!f.success||e.state!==f.state||e.currentSaveKey()!==f.key||(window.N2?.actor?.()?.id||'')!==c.current)return;
    const old=read(f.start),now=read(e.saveBaseline.get(f.key));
    if(!old||!now)return;
    const result=report(old,now,c.current,c,f.wallet);
    if(!result)return;
    show(c.title,result,c.current,c.modal);
  }
  function show(title,{gain,spent,score,warnings=[]},id,modal=false){
    const warnSet=new Set(warnings);
    document.getElementById('m3186Settlement')?.remove();
    const el=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
    const receipt=el(modal?'dialog':'aside');receipt.id='m3186Settlement';receipt.setAttribute('aria-label',title);
    const head=el('header'),status=el('h2',title),close=el('button','关闭');close.type='button';close.className='btn-subtle';
    status.setAttribute('role','status');
    const dismiss=()=>{if(modal&&receipt.open)receipt.close();receipt.remove();};
    close.onclick=dismiss;head.append(status,close);receipt.append(head);
    if(modal){
      receipt.classList.add('m3211-settlement-modal');
      receipt.addEventListener('cancel',ev=>{ev.preventDefault();dismiss();});
      receipt.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();dismiss();}});
    }
    const grid=el('div');grid.className='m3186-settlement-columns';
    for(const [title,rows] of [['获得',gain],['消耗',spent],['本次评分',score]]){
      if(title==='本次评分'&&!rows.length)continue;
      const col=el('section');col.append(el('h3',title));
      if(rows.length){
        const list=el('dl');
        for(const [k,v] of rows){
          const row=el('div');
          if(k==='个人钱包')row.dataset.rowKind='personal';
          else if(k==='共用经费')row.dataset.rowKind='shared';
          else if(warnSet.has(k)||k==='特殊状态')row.dataset.rowKind='warn';
          row.append(el('dt',k),el('dd',v));list.append(row);
        }
        col.append(list);
      }else col.append(el('p','无'));
      grid.append(col);
    }
    receipt.append(grid);
    const eRef=window.GameEngine,actorRef=id&&eRef?.state?.members?.find(m=>m?.id===id)||window.N2?.lookup?.(id);
    const isAdultActor=Boolean(actorRef&&Number(actorRef.age)>=18);
    const bonus=actorRef?window.M3225Bonus?.evaluate(eRef,actorRef):null;
    const brief=id?window.M3225DailyBrief?.scan(eRef,id):null;
    const rep=isAdultActor&&window.M3226AgencyPulse?.reputation?window.M3226AgencyPulse.reputation(eRef,actorRef):null;
    const trend=window.M3229MarketTrend?.today?.(eRef)||null;
    const trendMatched=Boolean(isAdultActor&&trend&&window.M3229MarketTrend?.isMatch?.(trend,eRef,actorRef));
    if((bonus&&bonus.note)||(brief&&(brief.treatable>0||brief.clinicPending>0||brief.zeroClean>0))||rep||trendMatched){
      const bar=el('div');bar.className='m3225-settlement-bar';
      if(rep||trendMatched){
        const meta=el('div');meta.className='m3231-settlement-meta';
        if(rep){
          const repText='口碑 · '+rep.tier+(rep.nextTier?' · 下一档 '+rep.progress+'%':' · 已达顶档');
          const repSpan=el('span',repText);repSpan.className='m3231-settlement-rep';
          repSpan.dataset.m3231Rep=rep.tier;
          meta.append(repSpan);
        }
        if(trendMatched){
          const matchPill=el('span','今日契合');matchPill.className='m3230-match-pill';
          matchPill.dataset.m3231SettlementMatch='1';
          meta.append(matchPill);
        }
        bar.append(meta);
      }
      if(bonus&&bonus.note){
        const tip=el('span',bonus.badge||bonus.note);
        tip.className=bonus.status==='peak'?'m3225-tip-peak':'m3225-tip-warn';
        tip.dataset.m3225Bonus=bonus.status;
        bar.append(tip);
      }
      if(brief&&(brief.treatable>0||brief.clinicPending>0)){
        const goClinic=el('button','去华佗问诊');goClinic.type='button';goClinic.className='btn-jade';
        goClinic.dataset.m3225SettlementClinic='true';
        goClinic.onclick=()=>{dismiss();if(window.M3225DailyBrief?.navigate)window.M3225DailyBrief.navigate('clinic');else window.N2Street?.openShop?.(window.GameUI,'clinic');};
        bar.append(goClinic);
      }
      if(brief&&brief.zeroClean>0){
        const goBath=el('button','去澡堂清洁');goBath.type='button';goBath.className='btn-subtle';
        goBath.dataset.m3225SettlementBath='true';
        goBath.onclick=()=>{dismiss();if(window.M3225DailyBrief?.navigate)window.M3225DailyBrief.navigate('bathhouse');else window.N2Street?.openShop?.(window.GameUI,'bathhouse');};
        bar.append(goBath);
      }
      receipt.append(bar);
    }
    const overlay=document.getElementById('modalOverlay'),sheet=document.getElementById('modalSheet');
    if(modal){
      if(sheet&&overlay&&!overlay.classList.contains('is-hidden'))sheet.append(receipt);
      else document.body.append(receipt);
      receipt.showModal();close.focus({preventScroll:true});
    }else if(sheet&&overlay&&!overlay.classList.contains('is-hidden')){
      close.textContent='收起';close.setAttribute('aria-label','收起结算');
      receipt.classList.add('m3186-settlement-inline');sheet.prepend(receipt);sheet.scrollTop=0;
    }else document.body.append(receipt);

    // Hide one character's settlement as soon as the player changes identity.
    const observer=new MutationObserver(()=>{
      if((window.N2?.actor?.()?.id||'')!==id||
        (modal?sheet?.contains(receipt)&&overlay?.classList.contains('is-hidden'):
          !receipt.classList.contains('m3186-settlement-inline')&&overlay&&!overlay.classList.contains('is-hidden')))receipt.remove();
      if(!receipt.isConnected)observer.disconnect();
    });
    observer.observe(document.body,{childList:true,subtree:true});
    if(overlay)observer.observe(overlay,{attributes:true,attributeFilter:['class']});
  }
  window.addEventListener('m349-save-state',ev=>{
    const e=window.GameEngine,f=frames.get(e);
    if(f?.claim&&e.state===f.state&&e.currentSaveKey()===f.key)f.success=ev.detail?.ok===true;
  });
  window.M3Settlement=Object.freeze({trace,note,report});
})();
