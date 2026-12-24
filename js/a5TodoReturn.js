'use strict';
// A5.49 待办跳转后可一键回到原处：页签、滚动位置、筛选和那一条待办。只存在内存里，不进存档。
(()=>{
  const $=id=>document.getElementById(id),desk=document.querySelector('.desk-panel');
  if(!desk)return;
  const source='#manageTodoPage,.focus-strip,#m3128PersonalTodo,[data-todo-bucket],.a5-step';
  const pill=document.createElement('div');
  pill.id='a5TodoReturn';pill.hidden=true;
  pill.innerHTML='<button type="button" class="btn-primary" data-back>‹ 返回待办</button><button type="button" class="btn-subtle" data-stay aria-label="不返回，留在这里">×</button>';
  document.body.append(pill);
  const ui=()=>window.GameUI,state=()=>window.GameEngine?.state,actor=()=>window.N2?.selectedId?.()||'';
  const body=()=>$('deskBody');
  // 街景上方的内容会增减，所以记相对位置，不记整页滚动值。
  const deskY=()=>desk.getBoundingClientRect().top+window.scrollY;
  let from=null;
  const forget=()=>{from=null;pill.hidden=true;};
  const same=s=>s.state===state()&&s.actor===actor();
  // 首页的「下一步」会切到待办页，那里就是目的地。
  const away=s=>ui().activeTab!==s.tab||(s.tab==='manage'&&ui().manageSubTab!==s.sub);
  const snap=el=>({state:state(),actor:actor(),tab:ui().activeTab,sub:ui().manageSubTab,off:window.scrollY-deskY(),row:el.closest('.focus-todo-row')?.querySelector('.focus-todo-main')?.getBoundingClientRect().top,list:el.closest('.focus-todo-list')?.scrollTop||0,inner:body()?.scrollTop||0,
    board:Boolean(el.closest('[data-todo-bucket]')),filter:ui().dossierFilter,search:ui().dossierSearch,
    id:el.closest('[data-todo-id]')?.dataset.todoId||el.closest('.focus-todo-row')?.querySelector('[data-todo-id]')?.dataset.todoId||''});
  document.addEventListener('click',event=>{
    if(!ui()||!state()||!(event.target instanceof Element)||pill.contains(event.target))return;
    const root=event.target.closest(source),el=event.target.closest('button,[role=button]'),shot=root&&el?snap(el):null;
    // 按钮自己的处理跑完就在同一次点击里判断；点击被拦下、没有冒泡上来时，下一步再补判。
    let judged=false;
    const judge=()=>{
      if(judged)return;judged=true;window.removeEventListener('click',judge);
      if(!ui()||!state())return;
      if(shot&&same(shot)&&away(shot)){
        from=shot;pill.hidden=false;
        // 人物或家庭卡会自己滚到位；其他情况回到案头顶部，避免停在半截。
        setTimeout(()=>{
          if(from!==shot||document.querySelector('.jump-highlight-pulse')||!window.matchMedia('(max-width:1100px)').matches)return;
          window.scrollTo({top:Math.max(0,desk.getBoundingClientRect().top+window.scrollY-56),behavior:'instant'});
        },70);
      }else if(from&&(!same(from)||!away(from)))forget();
    };
    window.addEventListener('click',judge);setTimeout(judge,0);
  },true);
  pill.querySelector('[data-stay]').onclick=forget;
  pill.querySelector('[data-back]').onclick=()=>{
    const s=from;forget();
    if(!s||!same(s)){ui().toast?.('人物或存档已切换，无法返回原来的待办。','warn');return;}
    ui().closeModal?.();
    ui().dossierFilter=s.filter;ui().dossierSearch=s.search;
    ui().manageSubTab=s.sub;ui().setTab(s.tab);
    if(s.board){window.M3Desk.open('tasks');return;}
    requestAnimationFrame(()=>{
      if(!same(s))return;
      if(body())body().scrollTop=s.inner;
      window.scrollTo({top:Math.max(0,deskY()+s.off),behavior:'instant'});
      const row=[...document.querySelectorAll('.focus-todo-main[data-todo-id]')].find(x=>s.id&&x.dataset.todoId===s.id&&x.offsetParent);
      const card=row?.closest('.focus-todo-row');
      const list=card?.parentElement;if(list)list.scrollTop=s.list;
      // 那一条还在：让它回到点击时的屏幕高度。
      if(row){
        const gap=row.getBoundingClientRect().top-s.row;
        if(Number.isFinite(gap)&&Math.abs(gap)>1){if(body())body().scrollTop+=gap;window.scrollBy({top:row.getBoundingClientRect().top-s.row,behavior:'instant'});}
      }
      if(card){card.classList.add('a5-back-row');setTimeout(()=>card.classList.remove('a5-back-row'),2200);row.focus({preventScroll:true});}
    });
  };
  window.A5TodoReturn={active:()=>Boolean(from),forget};
})();
