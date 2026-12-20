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
    return ok('已提出邀请，尚未结算。');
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
    if(!window.PrivateHistory.recordMany(c.e,[c.a,b],{occurrences:r.occurrences,activity:'club'})||
        !saveRow(c,{...r,stage:'done'})){
      c.e.state.m36Experience=before;
      for(const [p,previous] of peopleState)for(const [f,had,v] of previous){
        if(had)p[f]=v;else delete p[f];
      }
      return fail('这次没有写入存档，经历次数未增加。');
    }
    return ok('双方清醒并确认，已为各自记 '+r.occurrences+' 人次；新增至少 5 个双方共同勾选的类型。');
  }
  function open(ui,back,notice=''){
    const c=context();
    if(!c){
      ui.openModal('<section class="n2-street-panel"><h2 class="section-heading">夜店小酌 · 散场再约</h2>'+
        '<p>限成年角色开启成人剧情后，在晚上的幻彩夜店参加。</p><button type="button" id="m389ClubBack" class="btn-subtle">返回负责人</button></section>','n2-street-modal');
      document.getElementById('m389ClubBack')?.addEventListener('click',back);return;
    }
    const esc=ui.escapeAttr,r=c.row,peer=r?.peer?N().lookup(r.peer):null;
    const button=(id,label,cl='btn-subtle')=>'<button type="button" id="'+id+'" class="'+cl+'">'+label+'</button>';
    const roster=peer?[c.a,peer]:[];
    const check=(name,id)=>'<label class="county-opt"><input type="checkbox" data-m389-clear="'+esc(id)+'"> '+esc(name)+'：我已清醒，自愿确认本次邀约</label>';
    const body=!r?
      '<p>票价 ¥500，从个人钱包支付。买票、喝酒和聊天本身不计亲密经历。</p>'+
        '<p>当前个人钱包：¥'+N().balance(c.a.id,'personal').toLocaleString('zh-CN')+'</p>'+button('m389ClubPay','支付 ¥500 入场','btn-primary'):
      r.stage==='social'?'<p>已入场。清醒并且自己想继续，才可以主动发起；也能只聊天，直接离开。</p>'+
        '<label class="county-opt"><input type="checkbox" id="m389ClubSober"> 我现在清醒，愿意主动发起邀约</label>'+
        '<div class="county-choices">'+button('m389ClubInvite','主动邀约','btn-primary')+button('m389ClubStop','今晚只聊天')+'</div>':
      r.stage==='offered'&&peer?'<p>准备邀请 <strong>'+esc(peer.name)+'</strong>，完成后各记 <strong>'+r.occurrences+
        ' 人次</strong>。不会替任何一位确认。</p><fieldset class="n2-consent"><legend>分别确认</legend>'+
        roster.map(person=>check(person.name,person.id)).join('')+'</fieldset><div class="county-choices">'+
        button('m389ClubFinish','确认并结算','btn-primary')+button('m389ClubStop','不继续')+'</div>':
      '<p>'+(r.stage==='done'?'本张票已结算，不会重复计次。':'本张票已结束，没有新增经历。')+'</p>'+
      button('m389ClubPay','再买一张 · ¥500','btn-primary');
    ui.openModal('<section id="m389Club" class="n2-street-panel" aria-labelledby="m389ClubTitle">'+
      '<header class="n2-street-top"><h2 class="section-heading" id="m389ClubTitle">夜店小酌 · 散场再约</h2>'+
      button('m389ClubBack','返回负责人')+'</header><div class="county-plan">'+body+'</div>'+
      '<p class="n2-street-note" role="status">'+esc(notice)+'</p></section>','n2-street-modal');
    const root=document.getElementById('m389Club'),at=id=>root.querySelector('#'+id);
    const act=(id,fn)=>at(id)?.addEventListener('click',()=>{
      if(!root.isConnected||context()?.a?.id!==c.a.id)return;
      const {msg}=fn();open(ui,back,msg);
    });
    at('m389ClubBack').addEventListener('click',back);
    act('m389ClubPay',pay);act('m389ClubStop',stop);
    act('m389ClubInvite',()=>invite({sober:at('m389ClubSober').checked}));
    act('m389ClubFinish',()=>finish(Array.from(root.querySelectorAll('[data-m389-clear]:checked')).map(x=>x.dataset.m389Clear),
      {day:c.day,actor:c.a.id,peer:r?.peer,ticket:r?.ticket}));
  }
  window.M389Nightclub=Object.freeze({open,context,pay,invite,stop,finish});
})();
