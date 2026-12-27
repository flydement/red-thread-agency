'use strict';
(()=>{
  const cash=n=>'¥'+n.toLocaleString('zh-CN'),MAX=6;
  const homes=()=>window.R4Housing.homes;
  const read=p=>(Array.isArray(p.rental75)?p.rental75:[]).filter(h=>h&&Object.hasOwn(homes(),h.type)&&
    h.paid===homes()[h.type].buy&&Number.isSafeInteger(h.id)&&h.id>0&&Number.isSafeInteger(h.net)&&h.net>=0&&
    Number.isSafeInteger(h.start)&&h.start>=0).slice(0,MAX);
  const rent=h=>Math.floor(homes()[h.type].rent*.9);
  function settle(p,day){
    if(!Array.isArray(p.rental75)||!Number.isSafeInteger(p.personalBalance))return;
    for(const h of read(p)){
      if(!h.start||day<h.start+7)continue;
      const periods=Math.min(h.end?1:Math.floor((day-h.start)/7),Math.floor((1e9-p.personalBalance)/rent(h)));
      if(periods<1)continue;
      const before=p.personalBalance;
      p.personalBalance+=periods*rent(h);h.net+=periods*rent(h);
      h.start=h.end?0:h.start+periods*7;h.end=false;
      window.R4DailyPanel?.note(p,before,p.personalBalance,'rent75');
    }
  }
  function trade(p,day,kind,key){
    const rows=read(p),h=rows.find(x=>String(x.id)===key),before=p.personalBalance;
    if(!Number.isSafeInteger(before)||before<0)return '';
    let msg='';
    if(kind==='listAll'){
      const vacant=rows.filter(x=>!x.start);
      if(!vacant.length)return '';
      for(const u of vacant)u.start=day+1;
      msg='已将 '+vacant.length+' 套空置房一键挂牌，明日入住。';
    }else if(kind==='buy'){
      if(!Object.hasOwn(homes(),key)||rows.length>=MAX||before<homes()[key].buy)return '';
      const paid=homes()[key].buy,id=Math.max(0,...rows.map(x=>x.id))+1;
      p.personalBalance-=paid;p.rental75=[...rows,{id,type:key,paid,net:0,start:0,end:false}];
      msg='买入成功，挂牌后次日入住。';
    }else if(!h)return '';
    else if(kind==='list'&&!h.start){h.start=day+1;msg='已挂牌，明日入住。';}
    else if(kind==='cancel'&&h.start>day){h.start=0;msg='已撤牌。';}
    else if(kind==='renew'&&h.start&&h.start<=day&&day<h.start+7){h.end=!h.end;msg=h.end?'到期收回。':'到期自动续租。';}
    else if(kind==='sell'&&!h.start&&before+Math.floor(h.paid*.9)<=1e9){
      p.personalBalance+=Math.floor(h.paid*.9);p.rental75=rows.filter(x=>x!==h);msg='售房款已入账。';
    }
    if(before!==p.personalBalance)window.R4DailyPanel?.note(p,before,p.personalBalance,'property75');
    return msg;
  }
  function markup(p,day){
    const rows=read(p),vacantCount=rows.filter(h=>!h.start).length,totalNet=rows.reduce((n,h)=>n+h.net,0);
    const activeRows=rows.filter(h=>h.start&&h.start<=day);
    const monthlyEst=Math.round(activeRows.reduce((n,h)=>n+rent(h),0)*30/7);
    const btn=(k,id,label,off=false)=>'<button type="button" class="btn-subtle" data-rent75="'+k+'" data-unit="'+id+'" '+(off?'disabled':'')+'>'+label+'</button>';
    return '<details id="rental75"><summary>购房出租 · '+rows.length+' / 6 套 · 在租 '+activeRows.length+' 套'+(vacantCount?' · 空置 '+vacantCount+' 套':'')+(monthlyEst?' · 预估月净租 '+cash(monthlyEst):'')+(totalNet?' · 累计 '+cash(totalNet):'')+'</summary>'+
      '<p class="item-desc">独立于自住房，只用个人钱包。挂牌次日入住，满 7 天收租，扣 10% 维护费。默认续租，空置可按原价九折出售。'+(monthlyEst?' 当前在租房产预估月净收入 '+cash(monthlyEst)+'。':'')+(vacantCount?' 有 '+vacantCount+' 套空置房尚未挂牌。':'')+'</p>'+
      (vacantCount>=2?'<div class="county-choices" style="margin:4px 0 6px">'+btn('listAll','','一键挂牌全部空置（'+vacantCount+' 套）')+'</div>':'')+
      '<div class="r488-grid">'+rows.map(h=>{
        const status=!h.start?'空置':h.start>day?'挂牌中':day>=h.start+7?'钱包空间不足，留足额度后次日补结':'第 '+(h.start+7)+' 天收租 · '+(h.end?'到期收回':'自动续租');
        return '<article><strong>'+homes()[h.type].name+' #'+h.id+' · '+status+'</strong><small>七天净租 '+cash(rent(h))+' · 累计 '+cash(h.net)+'</small>'+
          (!h.start?btn('list',h.id,'挂牌招租')+btn('sell',h.id,'出售 '+cash(Math.floor(h.paid*.9))):h.start>day?btn('cancel',h.id,'撤牌'):btn('renew',h.id,h.end?'恢复续租':'到期收回',day>=h.start+7))+'</article>';
      }).join('')+'</div><div class="r488-grid">'+Object.entries(homes()).map(([key,v])=>'<article><strong>'+v.name+'</strong><small>每七天租金 '+cash(v.rent)+' · 净收 '+cash(Math.floor(v.rent*.9))+'</small>'+btn('buy',key,'全款买入 '+cash(v.buy),rows.length>=MAX||p.personalBalance<v.buy)+'</article>').join('')+'</div></details>';
  }
  function bind(body,ui,p,day,valid,refresh){
    for(const b of body.querySelectorAll('[data-rent75]'))b.onclick=async()=>{
      if(!valid())return;
      const k=b.dataset.rent75;
      b.disabled=true;
      try{
        if(['sell','buy'].includes(k)&&!await ui.confirmDialog({title:'确认房产交易',message:b.closest('article').querySelector('strong').textContent+' · '+b.textContent+'，使用个人钱包。'}))return;
        if(!valid()||!b.isConnected)return;
        const out=window.M3VenueInvites.saveAction(window.GameEngine,()=>{
          const msg=trade(p,day,k,b.dataset.unit);
          return {ok:!!msg,msg:msg||'交易条件变化，请检查钱包和租约。'};
        },'保存失败，房产和钱包已恢复。');
        refresh(out.msg);const box=body.querySelector('#rental75');if(box)box.open=true;
        ui.toast(out.msg,out.ok?'jade':'warn');
      }finally{b.disabled=false;}
    };
  }
  window.A5Rental={markup,bind,settle,trade,read,MAX};
})();
