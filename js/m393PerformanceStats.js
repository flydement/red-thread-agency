'use strict';
// Kept independent of private interaction and disclosure ledgers.
// Activities explicitly submit completed performances; visits and bookings never count.
(()=>{
  const amount=v=>typeof v==='string'&&/^[0-9]+$/.test(v)?BigInt(v):
    Number.isSafeInteger(v)&&v>=0?BigInt(v):0n;
  const fmt=n=>n.toLocaleString('zh-CN');
  const dimensions={shows:['性表演次数','场'],audience:['仅观看人次','人次'],interactions:['实际互动次数','次']};
  const keys=Object.keys(dimensions);
  const validKey=k=>typeof k==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(k);
  const validLabel=s=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=40;
  const allowed=id=>{const p=window.N2?.actor?.();return p?.id===id&&p.age>=18&&window.N2.playable(p)&&window.M3Experience?.enabled();};
  const profileId=id=>'p:'+id;
  const own=(e,id)=>e.state.m393PerformanceStats?.[profileId(id)];
  const zeros=()=>Object.fromEntries(keys.map(k=>[k,0n]));
  function summary(e,id){
    const types=[], totals=zeros(), saved=own(e,id)?.types||{};
    for(const [id,row] of Object.entries(saved)){
      if(!validKey(id)||!validLabel(row?.label))continue;
      const values=Object.fromEntries(keys.map(k=>[k,amount(row[k])]));
      if(values.shows===0n)continue;
      for(const k of keys)totals[k]+=values[k];
      types.push({id,label:row.label,...values});
    }
    return {totals,types};
  }
  function nextState(old,{id,receipt,type,label,audience=0,interactions=0,completed=false}={}){
    if(typeof id!=='string'||!id||completed!==true||!validKey(receipt)||!validKey(type)||!validLabel(label)||
      ![audience,interactions].every(v=>Number.isSafeInteger(v)&&v>=0))return null;
    const actor=old?.[profileId(id)]||{},code='receipt:'+receipt;
    if(Object.hasOwn(actor.receipts||{},code))return null;
    const prev=Object.hasOwn(actor.types||{},type)?actor.types[type]:{};
    const next={label:label.trim(),shows:(amount(prev.shows)+1n).toString(),
      audience:(amount(prev.audience)+BigInt(audience)).toString(),
      interactions:(amount(prev.interactions)+BigInt(interactions)).toString()};
    return {...old,[profileId(id)]:{
      types:{...actor.types,[type]:next},receipts:{...actor.receipts,[code]:true}
    }};
  }
  function recordCompleted(entry={}){
    const e=window.GameEngine,n=window.N2;
    if(!allowed(entry.id))return false;
    const old=e.state.m393PerformanceStats,next=nextState(old,entry);
    if(!next)return false;
    e.state.m393PerformanceStats=next;
    if(n.save()===false){
      if(old===undefined)delete e.state.m393PerformanceStats;
      else e.state.m393PerformanceStats=old;
      return false;
    }
    return true;
  }
  function escape(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function metrics(values){
    return '<dl class="m386-metrics m386-three">'+keys.map(k=>
      '<div class="m386-metric" data-performance="'+k+'"><dt>'+dimensions[k][0]+'</dt><dd>'+
      fmt(values[k])+'<small> '+dimensions[k][1]+'</small></dd></div>').join('')+'</dl>';
  }
  function markup(e,id){
    if(!allowed(id))return '';
    const data=summary(e,id);
    return '<details id="m393PerformanceStats" class="m386-subfold">'+
      '<summary>性表演统计 <span>'+fmt(data.totals.shows)+' 场</span></summary>'+
      '<div class="m386-fold-content"><h4 class="m386-subhead">总次数统计</h4>'+metrics(data.totals)+
      '<p class="m386-caption">每完成一场计一次。仅观看不算互动；互动只记实际完成次数，不并入性经历总数。</p>'+
      '<h4 class="m393-performance-heading">按表演类型</h4>'+
      (data.types.length?data.types.map(row=>'<section class="m393-performance-type"><h5>'+escape(row.label)+'</h5>'+metrics(row)+'</section>').join(''):
        '<p class="m386-caption">还没有完成的表演记录。普通活动和旧档不会补算。</p>')+'</div></details>';
  }
  window.M393PerformanceStats=Object.freeze({summary,recordCompleted,markup,nextState});
})();
