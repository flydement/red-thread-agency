'use strict';
// A view represents one actor in one save at a particular period. Never keep a
// discarded save alive through a selected tab, an old result or a UI draft.
(()=>{
  const identities=new WeakMap(),resets=new Set(),guards=new WeakMap();
  let owner;
  function sync(){
    const e=window.GameEngine,s=e?.state;
    if(!s)return;
    if(!identities.has(s))identities.set(s,{});
    const key=identities.get(s),slot=e.saveSlot,id=window.N2?.selectedId?.()||'';
    const adults=window.HouseholdRelations?.adults?.(e)===true;
    if(owner?.key===key&&owner.slot===slot&&owner.id===id&&owner.adults===adults)return owner;
    const changed=!!owner;
    owner={key,slot,id,adults};
    if(changed)for(const reset of resets)reset();
    return owner;
  }
  function capture(){
    const identity=sync(),{day,period}=window.GameEngine.state;
    return (anyTime=false)=>{
      const s=window.GameEngine.state;
      return !!s&&identity===sync()&&(anyTime||s.day===day&&s.period===period);
    };
  }
  function stale(root){
    const ui=window.GameUI;
    if(!root.isConnected)return;
    if(root.closest('#modalSheet'))ui.closeModal();
    else ui.renderAll();
    ui.toast('人物、时段或玩法设置已变化，请重新选择。','warn');
  }
  // Panels with many independently bound actions check once in the capture
  // phase. Repainting an existing panel replaces the check, not its listeners.
  function guard(root,eligible,navigate){
    const first=!guards.has(root),current=capture(),initial=owner;
    guards.set(root,{valid:()=>current()&&eligible(),reopen:event=>{
      const now=sync();
      return navigate&&now?.id===initial.id&&now.slot===initial.slot&&eligible()&&navigate(event);
    }});
    if(!first)return;
    const check=event=>{
      const panel=guards.get(root);
      if(root.isConnected&&panel.valid())return;
      event.preventDefault();
      event.stopImmediatePropagation();
      // A plain page switch can be rebuilt from fresh data. Never replay an action.
      if(root.isConnected&&panel.reopen(event))return;
      stale(root);
    };
    for(const type of ['click','change','input','submit'])root.addEventListener(type,check,true);
  }
  function controls(body,eligible){
    const current=capture();
    return (selector,event,fn)=>{
      for(const el of body.querySelectorAll(selector))el[event]=()=>{
        if(!body.isConnected||!body.contains(el))return;
        if(current()&&eligible())fn(el);
        else stale(body);
      };
    };
  }
  window.A5View=Object.freeze({sync,capture,guard,controls,onChange:reset=>resets.add(reset)});
})();
