'use strict';
// A5.104 图文选单、并排选项和找人：自由场、夜聚、派对小游戏和居家共用。只拼页面，不碰存档。
(() => {
  const face=p=>window.A5Free?.face?.(p)||'';
  // 选项不多时直接并排显示。rows：[值, 名称, 说明, 头像]。
  function seg(attr,label,rows,value,esc){
    return '<div class="a5-seg" role="group"><p>'+label+'</p><div>'+rows.map(([id,name,note,pic])=>'<button type="button" '+attr+' data-freeplay-pick="'+esc(id)+'" aria-pressed="'+(id===value)+'">'+(pic||'')+'<span>'+esc(name)+(note?'<small>'+esc(note)+'</small>':'')+'</span></button>').join('')+'</div></div>';
  }
  const match=(p,word)=>!word||[p.name,p.job,p.nationality||'中国'].some(v=>String(v||'').toLowerCase().includes(word));
  // text 须先转义。
  const chars=char=>'<i class="a5-seal" aria-hidden="true">'+char+'</i>';
  const nowCard=(attr,char,label,name,text,open,verb)=>'<button type="button" class="a5-play-now" '+attr+' aria-expanded="'+open+'">'+chars(char)+'<span><small>'+label+'</small><strong>'+name+'</strong><small>'+text+'</small></span><em>'+(open?'收起':verb)+'</em></button>';
  const row=(attr,char,name,text,{on=false,off=false,tag=''}={})=>'<button type="button" '+attr+' aria-pressed="'+on+'" '+(off?'disabled':'')+'>'+chars(char)+'<span><strong>'+name+'</strong><small>'+text+'</small></span>'+(tag?'<em>'+tag+'</em>':'')+'</button>';
  const chosen=(attr,p,esc)=>'<button type="button" class="a5-chosen" '+attr+'="'+esc(p.id)+'" aria-label="取消选择'+esc(p.name)+'">'+face(p)+esc(p.name)+'<span aria-hidden="true">×</span></button>';
  // 搜索加翻页的头像卡。card(p) 画一张卡；turn 是翻页按钮的属性名；没结果时用 empty 或默认提示。
  function people({rows,find='',at=0,size=8,card,turn,esc,empty=''}){
    const word=find.trim(),hit=rows.filter(p=>match(p,word.toLowerCase())),pages=Math.max(1,Math.ceil(hit.length/size)),page=Math.min(at,pages-1);
    const go=(to,label,on)=>'<button type="button" class="btn-subtle" '+turn+'="'+to+'" '+(on?'':'disabled')+'>'+label+'</button>';
    if(!hit.length)return '<p class="item-desc">'+(empty||(word?'没有找到“'+esc(word)+'”，换个姓名或职业试试。':'没有符合条件的人。'))+'</p>';
    return '<div class="a5-free-guests">'+hit.slice(page*size,page*size+size).map(card).join('')+'</div>'+
      (pages>1?'<div class="a5-free-page">'+go(page-1,'上一页',page>0)+'<span>'+(page+1)+' / '+pages+' · 共 '+hit.length+' 人</span>'+go(page+1,'下一页',page<pages-1)+'</div>':'');
  }
  const search=(attr,find,esc,hint='搜姓名或职业')=>'<input type="search" '+attr+' value="'+esc(find)+'" placeholder="'+hint+'" aria-label="搜索人物">';
  // 长页面分标签：各块都在页面里，切换只改显示，不重画。rows：[值, 名称]；pane() 包住一块。
  const tabs=(rows,now)=>'<div class="a5-view-tabs" role="group" aria-label="页面分类">'+rows.map(([id,name])=>'<button type="button" data-view-tab="'+id+'" aria-pressed="'+(id===now)+'">'+name+'</button>').join('')+'</div>';
  const pane=(id,now,html)=>'<div data-view-pane="'+id+'" '+(id===now?'':'hidden')+'>'+html+'</div>';
  function bindTabs(root,keep){
    const all=root.querySelectorAll('[data-view-tab]');
    for(const b of all)b.onclick=()=>{
      keep(b.dataset.viewTab);
      for(const x of all)x.setAttribute('aria-pressed',String(x===b));
      for(const x of root.querySelectorAll('[data-view-pane]'))x.hidden=x.dataset.viewPane!==b.dataset.viewTab;
    };
  }
  window.A5Look=Object.freeze({tabs,pane,bindTabs,seg,match,nowCard,row,chosen,people,search});
})();
