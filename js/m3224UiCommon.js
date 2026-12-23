'use strict';
(()=>{
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function pendingClinicCount(e,actorId){
    if(!e||!actorId||!window.M3174ProfileHealth?.activeClinicState)return 0;
    const st=window.M3174ProfileHealth.activeClinicState(e,actorId);
    return Number(st?.pendingToday?.length)||0;
  }
  function renderBadge(label,cls=''){
    return '<span class="m3-common-badge'+(cls?' '+esc(cls):'')+'">'+esc(label)+'</span>';
  }
  function renderFold({title='',meta='',body='',open=false,cls='',id=''}={}){
    return '<details'+(id?' id="'+esc(id)+'"':'')+' class="m3-common-fold'+(cls?' '+esc(cls):'')+'"'+(open?' open':'')+'>'+
      '<summary class="m3-common-fold-summary"><span class="m3-common-fold-title">'+esc(title)+'</span>'+
      (meta?'<span class="m32189-wear-meta">'+meta+'</span>':'')+'</summary>'+
      '<div class="m32189-wear-body">'+body+'</div></details>';
  }
  window.M3UiCommon=Object.freeze({esc,pendingClinicCount,renderBadge,renderFold});
})();
