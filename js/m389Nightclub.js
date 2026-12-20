'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2,D=()=>window.M386ExperienceDetails;
  const price=500,fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
  const adult=p=>Number.isFinite(p?.age)&&p.age>=18&&N().playable(p)&&!N().isNearDeath(p.id);
  const pref=p=>p.privateDailyIntimacyPreference!==false&&p.n2OutingPreference!==false;
  const key='m389Club';
  function context(){
    const e=E(),a=N().actor();
    if(e.state.currentScene!=='nightclub'||e.state.period!==2||!adult(a)||!window.M3Experience?.enabled(e))return null;
    const p=N().profile(a.id),old=p[key];
    return {e,a,p,day:e.state.day,row:old?.day===e.state.day?old:null};
  }
  function allowed(c,b){
    return adult(b)&&b.id!==c.a.id&&pref(c.a)&&pref(b)&&window.M3Experience.allowed(c.e,c.a,b)&&
      window.RelationshipOrientation.mutual(c.a,b)&&D().clubRange(c.e,c.a,b).length>=5;
  }
  const pick=(a,rng)=>a[Math.max(0,Math.min(a.length-1,Math.floor(rng()*a.length)||0))];
  function candidate(c,rng){
    const all=N().people().filter(b=>allowed(c,b)),local=all.filter(b=>['local','unknown'].includes(D().background(b)));
    const rest=all.filter(b=>!local.includes(b));
    return pick(local.length&&(rng()<.72||!rest.length)?local:rest.length?rest:all,rng);
  }
  function saveRow(c,row){
    const prev=c.p[key],had=Object.hasOwn(c.p,key);c.p[key]=row;
    if(N().save()!==false)return true;
    if(had)c.p[key]=prev;else delete c.p[key];
    return false;
  }
  function pay(){
    const c=context();
    if(!c||['social','offered'].includes(c.row?.stage))return fail('当前门票还在使用中，不用重复付款。');
    const balance=c.p.personalBalance;
    if(!N().pay(price,c.a.id,{source:'personal'}))return fail('个人钱包不足 ¥500。');
    if(!saveRow(c,{day:c.day,ticket:(Number.isSafeInteger(c.row?.ticket)?c.row.ticket:0)+1,stage:'social'})){c.p.personalBalance=balance;return fail('存档失败，未扣款。');}
    return ok('已支付 ¥500。今晚先小酌聊天，尚未登记亲密经历。');
  }
  function invite({sober=false,rng=Math.random}={}){
    const c=context();
    if(!c||c.row?.stage!=='social')return fail('没有可用的入场记录。');
    if(sober!==true)return fail('请本人先确认清醒并愿意主动发起。');
    const b=candidate(c,rng);
    if(!b)return fail('今晚没有共同勾选至少 5 类、且可以接受邀请的成年对象。未计次。');
    const occurrences=1+Math.max(0,Math.min(4,Math.floor(rng()*5)||0));
    if(!saveRow(c,{...c.row,stage:'offered',peer:b.id,occurrences}))return fail('存档失败，邀约尚未发起。');
    return ok('已随机匹配 1 位对象，尚未结算。');
  }
  function stop(){
    const c=context();
    if(!c||!['social','offered'].includes(c.row?.stage))return fail('今晚已结束。');
    return saveRow(c,{...c.row,stage:'closed'})?ok('今晚只到这里，没有新增经历。'):fail('存档失败，请重试。');
  }
  function finish(ids,view){
    const c=context(),r=c?.row;
    if(!c||r?.stage!=='offered'||view?.day!==c.day||view.actor!==c.a.id||view.peer!==r.peer||view.ticket!==r.ticket)return fail('这场邀约已变更或已经处理。');
    const b=N().lookup(r.peer),validCount=Number.isSafeInteger(r.occurrences)&&r.occurrences>=1&&r.occurrences<=5;
    if(!validCount||!allowed(c,b))return fail('对象或双方的接受范围已变化，未计次。');
    if(!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||!ids.includes(c.a.id)||!ids.includes(b.id))
      return fail('须两位角色分别确认清醒、自愿，未计次。');
    const before=c.e.state.m36Experience,roster=window.FamilyLife.roster(c.e);
    const copies=new Set([c.a,b,...(roster.get(c.a.id)||[]),...(roster.get(b.id)||[])]);
    const fields=['intimacyStatus','intimacyConfirmed','sexualHistoryLocked'];
    const peopleState=[...copies].map(p=>[p,fields.map(k=>[k,Object.hasOwn(p,k),p[k]])]);
    c.e.state.m36Experience={...before};
    const unprotected=view.usingProtection===false;
    if(!window.PrivateHistory.recordMany(c.e,[c.a,b],{occurrences:r.occurrences,activity:'club',unprotected})||
        !saveRow(c,{...r,stage:'done',unprotected})){
      c.e.state.m36Experience=before;
      for(const [p,previous] of peopleState)for(const [f,had,v] of previous){
        if(had)p[f]=v;else delete p[f];
      }
      return fail('这次没有写入存档，经历次数未增加。');
    }
    return ok('双方已确认，各记 '+r.occurrences+' 次互动。');
  }
  function open(ui,back,result=null,inputs={}){
    const c=context();
    if(!c){
      ui.openModal('<section class="n2-street-panel"><h2 class="section-heading">夜店小酌 · 散场再约</h2>'+
        '<p>限成年角色开启成人剧情后，在晚上的幻彩夜店参加。</p><button type="button" id="m389ClubBack" class="btn-subtle">返回负责人</button></section>','n2-street-modal');
      document.getElementById('m389ClubBack')?.addEventListener('click',back);return;
    }
    const esc=ui.escapeAttr,r=c.row,peer=r?.peer?N().lookup(r.peer):null;
    const button=(id,label,cl='btn-subtle')=>'<button type="button" id="'+id+'" class="'+cl+'">'+label+'</button>';
    const actions=(contents,solo=false)=>'<div class="m390-club-actions'+(solo?' m390-club-single':'')+'">'+contents+'</div>';
    const ticket=r?.stage||'entry',offered=ticket==='offered',done=ticket==='done';
    const count=Number.isSafeInteger(r?.occurrences)&&r.occurrences>=1&&r.occurrences<=5?r.occurrences:'—';
    const protection=inputs.usingProtection!==false;
    const proof=(p)=>'<label class="m390-club-check"><input type="checkbox" data-m389-clear="'+esc(p.id)+'" '+
      (inputs.ids?.includes(p.id)?'checked':'')+'><span><strong>'+esc(p.name)+(p.id===c.a.id?' · 我':'')+
      '</strong><small>我已清醒，自愿同意本次邀约和上面的安全措施选项。</small></span></label>';
    const numbers='<dl class="m390-club-numbers"><div><dt>邀约对象</dt><dd>1 <small>位</small></dd></div>'+
      '<div><dt>'+(done?'实际互动':'预计互动')+'</dt><dd>'+count+' <small>次</small></dd></div></dl>';
    const who='<p class="m390-club-matched"><span>对象</span><strong>'+esc(peer?.name||'已记录对象')+'</strong></p>';
    const unit=done?'共 2 位参与者；与同一位对象互动 '+count+' 次，双方各记 '+count+' 次。':
      '共 2 位参与者；预计与同一位对象互动 '+count+' 次。互动次数不是对象人数。';
    let body,tag;
    if(!r){
      tag='尚未入场';
      body='<p>门票从个人钱包支付。买票、小酌或聊天，不计亲密互动。</p>'+
        '<p class="m390-club-matched"><span>个人钱包</span><strong>¥'+N().balance(c.a.id,'personal').toLocaleString('zh-CN')+'</strong></p>'+
        actions(button('m389ClubPay','支付 ¥500 入场','btn-primary'),true);
    }else if(ticket==='social'){
      tag='已入场';
      body='<p>想继续时，随机邀约 <strong>1 位</strong>符合条件的成年对象。也可以只聊天，不记互动次数。</p>'+
        '<label class="m390-club-check"><input type="checkbox" id="m389ClubSober" '+(inputs.sober?'checked':'')+
        '><span>我现在清醒，愿意主动发起邀约。</span></label>'+
        actions(button('m389ClubInvite','随机邀 1 位','btn-primary')+button('m389ClubStop','只聊天'));
    }else if(offered&&peer){
      tag='待双方确认';
      body=who+numbers+'<p class="m390-club-note">'+unit+'</p>'+
        '<label class="m390-club-check m390-club-protection"><input type="checkbox" id="m390Protection" '+
          (protection?'checked':'')+'><span><strong>使用安全措施</strong><small id="m390ProtectionStatus">'+
          (protection?'本场计入「使用安全措施」。':'本场计入「未使用安全措施」。')+'仅影响次数统计。</small></span></label>'+
        '<fieldset class="m390-club-confirm"><legend>两位分别确认</legend>'+[c.a,peer].map(proof).join('')+'</fieldset>'+
        actions(button('m389ClubFinish','确认并结算','btn-primary')+button('m389ClubStop','不继续'));
    }else if(offered){
      tag='对象暂不可用';
      body='<p>对象已不在当前名册，无法结算这张票。</p>'+actions(button('m389ClubStop','结束本次邀约'),true);
    }else if(done){
      tag='已结算';
      body=who+numbers+'<p class="m390-club-note">'+unit+'</p>'+
        '<p class="m390-club-receipt"><strong>'+(r.unprotected===true?'未使用安全措施':'使用安全措施')+
        '</strong><span>本张票不会重复记次。</span></p>'+actions(button('m389ClubPay','再买一张 · ¥500','btn-primary'),true);
    }else{
      tag='已结束';
      body='<p>没有新增互动记录。</p>'+actions(button('m389ClubPay','再买一张 · ¥500','btn-primary'),true);
    }
    const feedback=result?.msg&&!(done&&result.ok)?'<p class="m390-club-feedback'+(result.ok?'':' m390-club-warning')+
      '" role="status">'+esc(result.msg)+'</p>':'';
    ui.openModal('<section id="m389Club" class="n2-street-panel m390-club" aria-labelledby="m389ClubTitle">'+
      '<header class="m390-club-head"><div><span class="m390-club-tag">'+tag+'</span>'+
      '<h2 class="section-heading" id="m389ClubTitle">夜店小酌 · 散场再约</h2></div>'+
      button('m389ClubBack','返回负责人')+'</header><div class="m390-club-body">'+body+feedback+'</div></section>','n2-street-modal');
    const root=document.getElementById('m389Club'),at=id=>root.querySelector('#'+id);
    const checks=()=>[...root.querySelectorAll('[data-m389-clear]')];
    const values=()=>checks().filter(x=>x.checked).map(x=>x.dataset.m389Clear);
    const snapshot=()=>({ids:values(),usingProtection:at('m390Protection')?.checked,sober:at('m389ClubSober')?.checked});
    const act=(id,fn)=>at(id)?.addEventListener('click',()=>{
      if(!root.isConnected||context()?.a?.id!==c.a.id)return;
      const old=snapshot(),res=fn(old);open(ui,back,res,res.ok?{}:old);
    });
    const sync=()=>{
      if(at('m389ClubInvite'))at('m389ClubInvite').disabled=!at('m389ClubSober').checked;
      if(at('m389ClubFinish'))at('m389ClubFinish').disabled=values().length!==2;
    };
    root.addEventListener('change',e=>{
      if(e.target===at('m390Protection')){
        for(const input of checks())input.checked=false;
        at('m390ProtectionStatus').textContent=(e.target.checked?'本场计入「使用安全措施」。':'本场计入「未使用安全措施」。')+
          '选项已变更，请两位重新确认。';
      }
      sync();
    });
    sync();
    at('m389ClubBack').addEventListener('click',back);
    act('m389ClubPay',pay);act('m389ClubStop',stop);
    act('m389ClubInvite',v=>invite({sober:v.sober}));
    act('m389ClubFinish',v=>finish(v.ids,{day:c.day,actor:c.a.id,peer:r?.peer,ticket:r?.ticket,usingProtection:v.usingProtection}));
  }
  window.M389Nightclub=Object.freeze({open,context,pay,invite,stop,finish});
})();
