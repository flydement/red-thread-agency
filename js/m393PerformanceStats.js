'use strict';
// Kept independent of private interaction and disclosure ledgers.
// Activities explicitly submit completed performances; visits and bookings never count.
(()=>{
  const amount=v=>typeof v==='string'&&/^[0-9]+$/.test(v)?BigInt(v):
    Number.isSafeInteger(v)&&v>=0?BigInt(v):0n;
  const fmt=n=>n.toLocaleString('zh-CN');
  const dimensions={shows:['性表演次数','场'],audience:['观看次数','人次'],interactions:['互动次数','次']};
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
    return {...old,[profileId(id)]:{...actor,
      types:{...actor.types,[type]:next},receipts:{...actor.receipts,[code]:true}
    }};
  }
  function nextVisitorState(old,{id,type,label,interacted=false}={}){
    if(typeof id!=='string'||!id||!validKey(type)||!validLabel(label))return null;
    const key=profileId(id),actor=old?.[key]||{},prior=Object.hasOwn(actor.visits||{},type)?actor.visits[type]:{};
    const row={label:label.trim(),watch:(amount(prior.watch)+1n).toString(),
      joined:(amount(prior.joined)+(interacted?1n:0n)).toString()};
    return {...old,[key]:{...actor,visits:{...actor.visits,[type]:row}}};
  }
  function personalSummary(e,id){
    const data=summary(e,id),byType=new Map(data.types.map(row=>[row.id,{id:row.id,label:row.label,shows:row.shows,watch:0n,joined:0n}]));
    const totals={shows:data.totals.shows,watch:0n,joined:0n};
    for(const [key,value] of Object.entries(own(e,id)?.visits||{})){
      if(!validKey(key)||!validLabel(value?.label))continue;
      const watch=amount(value.watch),joined=amount(value.joined);
      if(!(watch||joined))continue;
      const row=byType.get(key)||{id:key,label:value.label,shows:0n};
      byType.set(key,{...row,watch,joined});totals.watch+=watch;totals.joined+=joined;
    }
    return {totals,types:[...byType.values()]};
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
  function metrics(values,labels=dimensions){
    return '<dl class="m386-metrics m386-three">'+Object.keys(labels).map(k=>
      '<div class="m386-metric" data-performance="'+k+'"><dt>'+labels[k][0]+'</dt><dd>'+
      fmt(values[k])+'<small> '+labels[k][1]+'</small></dd></div>').join('')+'</dl>';
  }
  const attendance=values=>({...values,audience:values.audience+values.interactions});
  function heritageMarkup(e,id){
    const markup=window.M3213HeritageTheatre?.profileMarkup(e,id)||'';
    return markup?'<div id="m3220HeritageStats">'+markup+'</div>':'';
  }
  function storyOnlyMarkup(e,id){
    const p=window.N2?.actor?.();
    if(!p||p.id!==id)return '';
    const content=heritageMarkup(e,id);
    return content?'<details id="m393PerformanceStats" class="profile-fold"><summary>登台表演</summary>'+content+'</details>':'';
  }
  function markup(e,id){
    if(!allowed(id))return '';
    const data=summary(e,id),storyCount=window.M3213HeritageTheatre?.summary(e,id)?.shows||0;
    return '<details id="m393PerformanceStats" class="m386-subfold">'+
      '<summary>登台表演 · 到场观众 <span>其他节目 '+fmt(data.totals.shows)+' 场 · 故事汇 '+storyCount+' 场</span></summary>'+
      '<div class="m386-fold-content"><h4 class="m386-subhead">本人的演出场次与观众人次</h4>'+metrics(attendance(data.totals))+
      '<p class="m386-caption">每完成一场计一次。互动者也计入观看；只记已完成场次，不并入性经历总数。</p>'+
      '<h4 class="m393-performance-heading">按表演类型</h4>'+
      (data.types.length?data.types.map(row=>'<section class="m393-performance-type"><h5>'+escape(row.label)+'</h5>'+metrics(attendance(row))+'</section>').join(''):
        '<p class="m386-caption">还没有完成的表演记录。普通活动和旧档不会补算。</p>')+heritageMarkup(e,id)+'</div></details>';
  }
  const personalLabels={shows:['登台场次','场'],watch:['观看次数','次'],joined:['互动次数','次']};
  function personalRows(values){
    return '<dl class="m399-performance-list">'+Object.keys(personalLabels).map(k=>
      '<div data-performance="'+k+'"><dt>'+personalLabels[k][0]+'</dt><dd>'+fmt(values[k])+
      ' <small>'+personalLabels[k][1]+'</small></dd></div>').join('')+'</dl>';
  }
  function personalMarkup(e,id,location='details'){
    if(!allowed(id))return '';
    const data=personalSummary(e,id);
    return '<details id="'+(location==='experience'?'m3145OwnViewing':'m399PersonalPerformance')+'" class="m386-subfold m399-performance"><summary>本人观演统计 · 观看 '+fmt(data.totals.watch)+' 次</summary>'+
      '<div class="m386-fold-content"><h4 class="m386-subhead">总计</h4>'+personalRows(data.totals)+
      '<h4 class="m393-performance-heading">按节目分类</h4>'+
      (data.types.length?data.types.map(row=>'<section class="m393-performance-type"><h5>'+escape(row.label)+'</h5>'+personalRows(row)+'</section>').join(''):
      '<p class="m386-caption">当前没有记录。</p>')+
      '<p class="m386-caption">每完成一个节目记一次观看。这里记录的是本人登台、观看或互动。发生互动也计入同场观看次数。旧档未记录个人观演明细的场次不补算。</p></div></details>';
  }
  window.M393PerformanceStats=Object.freeze({summary,recordCompleted,markup,nextState,nextVisitorState,personalSummary,personalMarkup,storyOnlyMarkup});
})();
