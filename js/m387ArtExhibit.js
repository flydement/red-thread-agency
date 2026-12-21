'use strict';
// Curated open-licensed works with source and license attribution.
(()=>{
  const price=500, size=10;
  const headings={oil:'人体油画',photo:'人体摄影',form:'人体雕塑'};
  const quotas={oil:4,photo:3,form:3};
  const halls=Object.freeze({mix:'随机混合',oil:'油画厅',photo:'人体摄影厅',form:'雕塑厅'});
  const galleryKinds=['oil','photo','form'];
  const all=window.M387ArtCatalog||[],catalog=new Map(all.map(w=>[w.id,w]));
  function mix(list,rng){
    const result=list.slice();
    for(let i=result.length-1;i>0;i--){
      const j=Math.max(0,Math.min(i,Math.floor(rng()*(i+1))||0));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  const scope=profile=>Object.hasOwn(halls,profile?.m391ExhibitHall)?profile.m391ExhibitHall:'mix';
  const pool=kind=>all.filter(w=>w.femaleSubject===true&&(kind==='mix'||w.kind===kind));
  const countFor=kind=>kind==='mix'?size:Math.min(size,pool(kind).length);
  function choose(kind,qty,rng){
    const works=pool(kind);
    if(kind!=='photo')return mix(works,rng).slice(0,qty);
    const recent=mix(works.filter(w=>w.modern),rng),earlier=mix(works.filter(w=>!w.modern),rng);
    const freshQuota=Math.min(recent.length,Math.ceil(qty*2/3));
    return [...recent.slice(0,freshQuota),...mix([...earlier,...recent.slice(freshQuota)],rng).slice(0,qty-freshQuota)];
  }
  function collection(previous=[],rng=Math.random,kind='mix'){
    if(!Object.hasOwn(halls,kind))return [];
    const chosen=[];
    if(kind==='mix'){
      for(const k of galleryKinds){
        if(pool(k).length<quotas[k])return [];
        chosen.push(...choose(k,quotas[k],rng));
      }
    }else chosen.push(...choose(kind,countFor(kind),rng));
    const prior=new Set(previous.map(w=>w?.id));
    if(chosen.length===prior.size&&chosen.every(w=>prior.has(w.id))){
      const change=pool(kind).filter(w=>!prior.has(w.id));
      const item=mix(change,rng)[0],which=item?chosen.findIndex(w=>w.kind===item.kind&&(!w.modern||item.modern)):-1;
      if(which>=0)chosen[which]=item;
    }
    return mix(chosen,rng);
  }
  function current(profile){
    const ids=profile?.m387ExhibitTour,kind=scope(profile);
    if(!Array.isArray(ids)||!ids.length||ids.length>size||new Set(ids).size!==ids.length||
      !ids.every(id=>catalog.has(id)&&(kind==='mix'||catalog.get(id).kind===kind)))return [];
    if(kind==='mix'&&(ids.length!==size||!galleryKinds.every(k=>ids.some(id=>catalog.get(id).kind===k))))return [];
    const saved=ids.map(id=>catalog.get(id));
    if(saved.every(w=>w.femaleSubject===true)&&saved.length===countFor(kind))return saved;
    const next=[];
    const keep=(k,n)=>{
      const eligible=saved.filter(w=>w.kind===k&&w.femaleSubject===true);
      next.push(...[...eligible,...pool(k).filter(w=>!eligible.includes(w))].slice(0,n));
    };
    if(kind==='mix')for(const k of galleryKinds)keep(k,quotas[k]);
    else keep(kind,countFor(kind));
    return next.length===countFor(kind)?next:[];
  }
  function ticket({model,actor,state,kind='mix',rng=Math.random}){
    if(model.actor()?.id!==actor?.id||!Number.isFinite(actor.age)||actor.age<18||
       window.GameEngine.state!==state)return {ok:false,msg:'当前角色或存档已切换，未扣款。'};
    if(model.isNearDeath?.(actor.id))return {ok:false,msg:'角色濒死，暂时不能入馆。'};
    if(!Object.hasOwn(halls,kind))return {ok:false,msg:'请先选择展厅，未扣款。'};
    const p=model.profile(actor.id),source='personal',tour=collection(current(p),rng,kind);
    if(!tour.length||tour.length!==countFor(kind))return {ok:false,msg:'展品暂未备齐，未扣款。'};
    const keys=['m387ExhibitTour','m391ExhibitHall','personalBalance'];
    const before=keys.map(k=>[k,Object.hasOwn(p,k),p[k]]);
    if(!model.pay(price,actor.id,{source}))return {ok:false,msg:'个人钱包不足 ¥500，未扣款。'};
    p.m387ExhibitTour=tour.map(w=>w.id);p.m391ExhibitHall=kind;
    if(!model.save()){
      for(const [k,had,v] of before){if(had)p[k]=v;else delete p[k];}
      return {ok:false,msg:'存档没有写入，未扣款，也没有替换原展览。'};
    }
    return {ok:true,tour,kind};
  }
  function markup(ui,tour){
    const esc=s=>ui.escapeAttr(String(s??''));
    return '<section class="m387-exhibit" aria-labelledby="m387ExhibitHelp">'+
      '<p class="m387-intro" id="m387ExhibitHelp">左右滑动看下一件，也可点箭头。只供展厅观赏。</p>'+
      '<div class="m387-exhibit-track" tabindex="0" aria-label="展品，方向键可翻页">'+tour.map((w,i)=>
        '<figure class="m387-exhibit-piece" aria-label="第 '+(i+1)+' 件：'+esc(w.title)+'">'+
        '<div class="m387-exhibit-frame"><img src="'+esc(w.asset)+'" draggable="false" '+(i>1?'loading="lazy" ':'')+
        'decoding="async" alt="'+esc(w.title)+'"><button type="button" class="btn-subtle m387-retry" hidden>重新加载</button></div>'+
        '<figcaption><span class="m387-exhibit-tag">'+headings[w.kind]+'</span>'+
        '<h3>《'+esc(w.title)+'》</h3><p>'+esc(w.artist)+(w.date?' · '+esc(w.date):'')+'</p>'+
        '<small>'+esc(w.institution||'大都会艺术博物馆藏')+' · '+esc(w.license||'公有领域')+
        (w.modern?' · <a href="'+esc(w.source)+'" target="_blank" rel="noopener noreferrer">原始作品</a>'+
          ' · <a href="'+esc(w.licenseUrl)+'" target="_blank" rel="noopener noreferrer">许可条款</a> · 展厅图已缩放':'')+
        '</small></figcaption></figure>').join('')+'</div>'+
      '<nav class="m387-exhibit-controls" aria-label="展品翻页">'+
      '<button type="button" class="btn-subtle" data-exhibit-prev>‹ 上一件</button>'+
      '<output class="m387-exhibit-progress" role="status" aria-live="polite">1 / '+tour.length+'</output>'+
      '<button type="button" class="btn-subtle" data-exhibit-next>下一件 ›</button></nav></section>';
  }
  function bind(root){
    const track=root.querySelector('.m387-exhibit-track'),slides=Array.from(track.children);
    const prev=root.querySelector('[data-exhibit-prev]'),next=root.querySelector('[data-exhibit-next]');
    const progress=root.querySelector('.m387-exhibit-progress');
    let index=0,pending=false,announced=-1,requested=null;
    const last=slides.length-1;
    const locate=()=>Math.max(0,Math.min(last,Math.round(track.scrollLeft/(track.clientWidth||1))));
    const paint=()=>{
      prev.disabled=index===0;next.disabled=index===last;
      if(announced!==index){progress.textContent=(index+1)+' / '+slides.length;announced=index;}
    };
    function go(to){
      requested=Math.max(0,Math.min(last,to));
      index=requested;paint();
      track.scrollTo({left:index*track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    function sync(){
      pending=false;
      const now=locate();
      if(requested!==null&&now!==requested)return;
      requested=null;index=now;paint();
    }
    prev.addEventListener('click',()=>go(index-1));
    next.addEventListener('click',()=>go(index+1));
    track.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(sync);}},{passive:true});
    track.addEventListener('scrollend',()=>{requested=null;sync();},{passive:true});
    for(const event of ['pointerdown','touchstart','wheel'])track.addEventListener(event,()=>{requested=null;},{passive:true});
    track.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();go(e.key==='Home'?0:e.key==='End'?last:index+(e.key==='ArrowLeft'?-1:1));
    });
    track.addEventListener('contextmenu',e=>{if(e.target.tagName==='IMG')e.preventDefault();});
    for(const slide of slides){
      const img=slide.querySelector('img'),retry=slide.querySelector('.m387-retry');
      img.addEventListener('error',()=>{img.hidden=true;retry.hidden=false;});
      img.addEventListener('load',()=>{img.hidden=false;retry.hidden=true;});
      if(img.complete&&!img.naturalWidth){img.hidden=true;retry.hidden=false;}
      retry.addEventListener('click',()=>{const original=img.getAttribute('src').split('?')[0];img.src=original+'?retry='+Date.now();});
    }
    paint();
  }
  window.M387ArtExhibit=Object.freeze({price,size,halls,scope,countFor,collection,current,ticket,markup,bind});
})();
