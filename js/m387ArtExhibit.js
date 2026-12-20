'use strict';
// The works are public-domain Met collection images, served locally.
(()=>{
  const price=500, size=10;
  const headings={oil:'人体油画',photo:'人体摄影',form:'人体雕塑'};
  const quotas={oil:4,photo:3,form:3};
  const all=window.M387ArtCatalog||[],catalog=new Map(all.map(w=>[w.id,w]));
  function mix(list,rng){
    const result=list.slice();
    for(let i=result.length-1;i>0;i--){
      const j=Math.max(0,Math.min(i,Math.floor(rng()*(i+1))||0));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  function collection(previous=[],rng=Math.random){
    const chosen=[];
    for(const [kind,quota] of Object.entries(quotas)){
      const options=all.filter(w=>w.kind===kind);
      if(options.length<quota)return [];
      chosen.push(...mix(options,rng).slice(0,quota));
    }
    const prior=new Set(previous.map(w=>w?.id));
    if(chosen.every(w=>prior.has(w.id))){
      const change=all.filter(w=>!prior.has(w.id));
      const item=mix(change,rng)[0],which=item?chosen.findIndex(w=>w.kind===item.kind):-1;
      if(which>=0)chosen[which]=item;
    }
    return mix(chosen,rng);
  }
  function current(profile){
    const ids=profile?.m387ExhibitTour;
    if(!Array.isArray(ids)||ids.length!==size||new Set(ids).size!==size||!ids.every(id=>catalog.has(id)))return [];
    return ids.map(id=>catalog.get(id));
  }
  function ticket({model,actor,state,rng=Math.random}){
    if(model.actor()?.id!==actor?.id||!Number.isFinite(actor.age)||actor.age<18||
       window.GameEngine.state!==state)return {ok:false,msg:'当前角色或存档已切换，未扣款。'};
    if(model.isNearDeath?.(actor.id))return {ok:false,msg:'角色濒死，暂时不能入馆。'};
    const p=model.profile(actor.id),source='personal',tour=collection(current(p),rng);
    if(tour.length!==size)return {ok:false,msg:'展品暂未备齐，未扣款。'};
    const had=Object.hasOwn(p,'m387ExhibitTour'),previous=p.m387ExhibitTour,before=p.personalBalance;
    if(!model.pay(price,actor.id,{source}))return {ok:false,msg:'个人钱包不足 ¥500，未扣款。'};
    p.m387ExhibitTour=tour.map(w=>w.id);
    if(!model.save()){
      p.personalBalance=before;
      if(had)p.m387ExhibitTour=previous;
      else delete p.m387ExhibitTour;
      return {ok:false,msg:'存档没有写入，未扣款，也没有替换原展览。'};
    }
    return {ok:true,tour};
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
        '<small>大都会艺术博物馆藏 · 公有领域</small></figcaption></figure>').join('')+'</div>'+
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
  window.M387ArtExhibit=Object.freeze({price,size,collection,current,ticket,markup,bind});
})();
