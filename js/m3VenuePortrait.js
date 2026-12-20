'use strict';

(()=>{
  function card(ui,person){
    if(!person)return '';
    const esc=ui.escapeAttr,gender=person.gender==='F'?'女':person.gender==='M'?'男':'未登记';
    return `<button type="button" class="btn-subtle m337-night-portrait" data-m338-venue-profile="${esc(person.id)}" aria-label="${esc('查看 '+person.name+' 的人物资料')}">
      <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(person,{mode:'avatar',decorative:true})}</span>
      <span><strong>${esc(person.name)}</strong><small>${gender} · ${esc(person.age)} 岁 · 查看资料</small></span></button>`;
  }
  function open(ui,person,backLabel,restore){
    if(!person)return;
    window.N2.openPeerProfile(ui,person,{onClose:()=>{
      const pane=restore();
      [...(pane?.querySelectorAll('[data-m338-venue-profile]')||[])]
        .find(el=>el.dataset.m338VenueProfile===person.id)?.focus({preventScroll:true});
    }});
    const back=document.getElementById('n2ClosePeerProfile');
    if(!back)return;
    back.textContent=backLabel;
    const close=document.createElement('button');
    close.type='button';close.className='btn-subtle';close.textContent='关闭';
    close.onclick=()=>ui.closeModal();back.after(close);
  }
  window.M3VenuePortrait={card,open};
})();
