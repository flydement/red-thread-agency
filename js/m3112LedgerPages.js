'use strict';
(()=>{
  const settings=Object.freeze({
    friends:{selector:'[data-friend-card]',title:'朋友台账'},
    dating:{selector:'[data-dating-card]',title:'交往台账'},
    married:{selector:'.dating-card:has([data-mar-profile])',title:'结婚台账'},
    outside:{selector:'#officeResults .relationship-case',title:'第三者台账',groups:'#officeResults .relationship-group',end:'#officeResults'},
    neighbors:{selector:'#neighborAffairResults [data-neighbor-affair-thread]',title:'友邻台账',end:'#neighborAffairResults'},
    'private-companion':{selector:'[data-pc-thread-row]',title:'私密伴侣台账',end:'.pc-thread-list'},
    monastic:{selector:'[data-monastic-row]',title:'出家台账',end:'.monastic-records'},
    anonymous:{selector:'#anonymousCompletedFriends [data-anonymous-completed-friend]',title:'匿名者台账',end:'#anonymousCompletedFriends'},
    inbox:{selector:'#county-inbox .task-list-row',title:'县城来信',end:'#county-inbox .county-grid:last-of-type'}
  });
  const pageBySave=new WeakMap(),perPage=6,hidden='m3112-ledger-hidden';
  const ownPage=(state,t)=>{
    if(!pageBySave.has(state))pageBySave.set(state,new Map());
    return pageBySave.get(state);
  };
  function refresh(root,ui,engine){
    const tab=ui?.manageSubTab,config=settings[tab],role=window.N2?.selectedId?.();
    const old=root.querySelector('.m3112-ledger-pager');
    const state=engine?.state;
    if(!config||role||ui?.activeTab!=='manage'||!state){
      old?.remove();root.querySelectorAll('.'+hidden).forEach(el=>el.classList.remove(hidden));return;
    }
    const items=[...root.querySelectorAll(config.selector)].filter(el=>!el.hidden&&!el.closest('[hidden]'));
    const pages=Math.ceil(items.length/perPage),map=ownPage(state,tab);
    const current=Math.min(map.get(tab)||0,Math.max(0,pages-1));map.set(tab,current);
    const shown=new Set(items.slice(current*perPage,(current+1)*perPage));
    for(const item of items)item.classList.toggle(hidden,!shown.has(item));
    if(config.groups)for(const group of root.querySelectorAll(config.groups))
      group.classList.toggle(hidden,![...shown].some(row=>group.contains(row)));
    if(pages<=1){old?.remove();return;}
    let nav=old;
    const host=(config.end&&root.querySelector(config.end))||items.at(-1);
    if(!host)return;
    if(!nav||nav.dataset.tab!==tab){
      nav?.remove();nav=document.createElement('nav');nav.className='m3112-contact-pager m3112-ledger-pager';
      nav.dataset.tab=tab;nav.setAttribute('aria-label',config.title+'分页');
      nav.innerHTML='<button type="button" class="btn-subtle" data-ledger-step="-1">上一页</button><span role="status"></span><button type="button" class="btn-subtle" data-ledger-step="1">下一页</button>';
      nav.onclick=event=>{
        const button=event.target.closest('[data-ledger-step]');
        if(!button||button.disabled||ui.activeTab!=='manage'||ui.manageSubTab!==tab||window.N2?.selectedId?.())return;
        map.set(tab,Math.max(0,(map.get(tab)||0)+Number(button.dataset.ledgerStep)));
        refresh(root,ui,engine);
        items.find(el=>!el.classList.contains(hidden))?.scrollIntoView({block:'nearest'});
      };
    }
    if(host.nextElementSibling!==nav)host.after(nav);
    const status=nav.querySelector('[role=status]'),text='第 '+(current+1)+' / '+pages+' 页 · 共 '+items.length+' 条';
    if(status.textContent!==text)status.textContent=text;
    nav.firstElementChild.disabled=current===0;nav.lastElementChild.disabled=current+1>=pages;
  }
  function start(){
    const root=document.getElementById('deskBody');
    if(!root)return;
    const render=()=>refresh(root,window.GameUI,window.GameEngine);
    new MutationObserver(render).observe(root,{childList:true,subtree:true});
    const reset=event=>{
      if(event.target.closest('.m3112-ledger-pager'))return;
      const state=window.GameEngine?.state;
      if(state&&settings[window.GameUI?.manageSubTab])ownPage(state).delete(window.GameUI.manageSubTab);
    };
    root.addEventListener('input',reset,true);root.addEventListener('change',reset,true);
    render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
