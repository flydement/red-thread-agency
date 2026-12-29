'use strict';
// A5.190 四个独立的成人页面共用的外壳：午夜俱乐部、心动信号、深夜信箱、五夜私奔。
// 对象不限伴侣，凡是年满 18 岁、不在读、非亲属、愿意往来的人都可以；规则、逐人确认和原子保存仍用自由场的 core。
(() => {
  const N=()=>window.N2,{view,core}=window.A5FreePlay.desk,K=window.A5FreeMore.kit;
  const available=()=>Boolean(view());
  const saved=(c,key)=>{const r=c.p[key];return r&&typeof r==='object'&&!Array.isArray(r)?r:null;};
  const int=(n,lo=0,hi=1e9)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
  const pool=c=>N().people().filter(p=>p.id!==c.a.id&&!core.block(c,p,true)).sort((x,y)=>x.id<y.id?-1:1);
  const shuffle=(rows,seed)=>[...rows].sort((x,y)=>K.hash(seed+(x.id||x))-K.hash(seed+(y.id||y)));
  const write=(c,run,err='保存失败，这一步没有生效。')=>window.M3VenueInvites.saveAction(c.e,run,err);
  const face=(p,esc,text='')=>'<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><span style="width:44px;flex:none">'+(window.A5Free?.face?.(p)||'')+'</span><span>'+esc(p.name)+(text?'<small style="display:block">'+text+'</small>':'')+'</span></div>';
  const dots=(done,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<done?'is-done':i===done?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';
  const checks=(rows,mine,max,esc)=>'<div class="a5-free-guests">'+rows.map(p=>'<label class="county-opt"><input type="checkbox" data-more-mine="'+esc(p.id)+'" '+(mine.includes(p.id)?'checked':'')+' '+(mine.length>=max&&!mine.includes(p.id)?'disabled':'')+'><span>'+esc(p.name)+'</span></label>').join('')+'</div>';
  // def：id、intro、panel(c,st,esc)、press(c,st,key,v)、run(c,extra,consent)
  function page(def){
    const finish=(extra,consent=[])=>{const c=view();return c?def.run(c,extra||{},consent):{ok:false,msg:'须年满 18 岁、开启成人剧情，并选择本人。'};};
    function render(body,ui,note='',st={}){return N().withRoster(()=>draw(body,ui,note,st));}
    function draw(body,ui,note,st){
      const c=view(),esc=ui.escapeAttr;
      if(!c){body.innerHTML='<p>须本人年满 18 岁、开启成人剧情，并且可以参加成人玩法。</p>';return;}
      body.innerHTML='<section class="a5-freeplay a5-program" data-program="'+def.id+'"><p class="item-desc">'+def.intro+'</p><p role="status" data-freeplay-msg>'+esc(note)+'</p>'+def.panel(c,st,esc)+'</section>';
      const bind=window.A5View.controls(body,available),up=()=>{const box=body.closest('.r4-standard-modal-body'),m=body.querySelector('.a5-program');if(box&&m)box.scrollTop+=m.getBoundingClientRect().top-box.getBoundingClientRect().top-10;};
      bind('[data-more]','onclick',x=>{
        const next=def.press(view(),st,x.dataset.more,x.dataset.v);
        if(next.go){next.go(ui);return;}
        if(next.more){render(body,ui,next.msg||'',next.more);up();return;}
        const r=N().withRoster(()=>finish(next.extra,[c.a.id,...(next.who||[])]));
        if(r.ok)ui.renderAll();
        render(body,ui,r.msg,r.ok?(next.keep||{}):st);up();
      });
      bind('[data-more-set]','onclick',x=>render(body,ui,'',{...st,[x.dataset.moreSet]:x.dataset.freeplayPick}));
      bind('[data-more-mine]','onchange',x=>{const id=x.dataset.moreMine,mine=(st.mine||[]).filter(v=>v!==id);render(body,ui,'',{...st,mine:x.checked?[...mine,id]:mine});});
    }
    return Object.freeze({available,render,finish,...def.expose});
  }
  window.A5Programs=Object.freeze({page,pool,saved,int,shuffle,write,face,dots,checks,core,K});
})();
