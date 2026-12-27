'use strict';
// A5.56 节令事件：每月 12 至 16 日，一处街区办节会。是否开市只看日期，不写状态，到期自然恢复。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg}),FROM=12,TO=16;
  const hash=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>0;};
  const FAIRS={
    1:['年货大集','market','对联、炒货和腊味摆满了整条街。'],2:['元宵灯会','teahouse','檐下挂满花灯，茶香里全是笑声。'],
    3:['春耕农具集','market','种子、竹筐和新磨的锄头，摊主吆喝得起劲。'],4:['江滩花市','park','桃枝、郁金香和盆栽，从亭子摆到江边。'],
    5:['告白花车','office_plaza','花车停在广场，卡片写了一沓又一沓。'],6:['龙舟市集','river_jog','鼓声从江上传来，岸边粽子刚出锅。'],
    7:['七夕巧手会','park','穿针、编绳、捏面人，手巧的都来了。'],8:['中秋茶会','teahouse','月饼切成小块，配一壶桂花茶。'],
    9:['金秋书市','creative_park','旧书一筐一筐，翻到签名本算运气。'],10:['国庆美食节','market','锅气腾腾，一条街能吃出八个省。'],
    11:['火锅夜市','nightmarket','铜锅一字排开，辣味飘过两条街。'],12:['跨年集市','office_plaza','倒计时牌亮着，热红酒和烤栗子最好卖。']
  };
  // 三次投壶：看风向选力度。
  const WINDS=[['顺风，壶就在三步外','light'],['没有风，壶在五步外','even'],['迎面有风，壶在七步外','hard'],['风从背后推着，稍微一送就到','light'],['风停了，主持人说「平常心」','even'],['风吹得旗子朝你飘','hard']];
  const HANDS={light:'轻轻一抛',even:'稳稳送出',hard:'用力一投'};
  const COST=20,ENERGY=5;
  function fair(e=E()){
    const s=e?.state,x=FAIRS[s?.month];if(!x)return null;
    const d=s.dayOfMonth;return {name:x[0],scene:x[1],text:x[2],open:d>=FROM&&d<=TO,left:TO-d,wait:FROM-d};
  }
  const at=(scene,e=E())=>{const f=fair(e);return f?.open&&f.scene===scene?f:null;};
  const demand=(scene,base,e=E())=>at(scene,e)?Math.floor(base*.35):0;
  const crowd=(scene,e=E())=>at(scene,e)?1:0;
  // 今天来逛的熟人：按日期和人物固定，重新打开或读档不变。
  const visitors=(e=E())=>N()?N().withRoster(()=>findVisitors(e)):[];
  function findVisitors(e){
    const a=N()?.actor();if(!fair(e)?.open||!a||!N().selectedId())return [];
    const day=e.state.day;
    return N().people().filter(p=>p.id!==a.id&&p.age>=18&&hash('fair:'+day+':'+p.id)%100<35&&N().known(p.id)&&p.n2TalkPreference!==false&&p.n2OutingPreference!==false&&!p.countyHouseholdPressure&&
      !window.A5Trip?.away(p.id)&&!window.A5Memory?.block(p.id)).sort((x,y)=>N().rapport(y.id)-N().rapport(x.id)).slice(0,6);
  }
  function view(){
    const e=E(),a=N()?.actor(),f=fair(e);if(!f||!a||!N().selectedId()||a.age<18)return null;
    const p=N().profile(a.id),raw=p.a5Fair,same=raw?.day===e.state.day,day=e.state.day;
    return {e,a,p,f,day,here:e.state.currentScene===f.scene,walked:same?String(raw.walked||''):'',played:same&&raw.played===true,
      winds:[0,1,2].map(i=>WINDS[hash('pot:'+day+':'+a.id+':'+i)%WINDS.length])};
  }
  const gate=c=>!c?'满 18 岁的个人身份才能参加。':!c.f.open?'节会还没开市。':window.A5Trip?.block(c.a.id)||(!c.here?'先到节会所在的街区。':'')||(N().isNearDeath?.(c.a.id)?'先去诊所恢复身体。':'');
  const keep=(c,patch)=>{const old=c.p.a5Fair?.day===c.day?c.p.a5Fair:{};c.p.a5Fair={wins:c.p.a5Fair?.wins||0,walks:c.p.a5Fair?.walks||0,...old,...patch,day:c.day};};
  function walk(id){
    const c=view(),no=gate(c);if(no)return fail(no);
    if(c.walked)return fail('今天已经约人逛过了。');
    const who=visitors(c.e).find(x=>x.id===id);if(!who)return fail('对方已经离开了。');
    if(N().getEnergy(c.a.id)<=ENERGY)return fail('精力不足，需要多于 '+ENERGY+' 点。');
    if(N().balance(c.a.id,'personal')<COST)return fail('个人钱包余额不足 ¥'+COST+'。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(!N().pay(COST,c.a.id,{source:'personal',ledger:'fair_cost'}))return fail('支付失败。');
      N().setEnergy(c.a.id,N().getEnergy(c.a.id)-ENERGY);
      const got=N().gainRapport(id,4,{affection:false});keep(c,{walked:id,walks:(c.p.a5Fair?.walks||0)+1});window.A5Memory?.note(id,'kept');
      return {ok:true,msg:'和'+who.name+'把'+c.f.name+'从头逛到尾，分吃了一份小吃。熟悉度 +'+got+' · ¥'+COST};
    },'保存失败，本次同行未生效。');
  }
  function play(picks){
    const c=view(),no=gate(c);if(no)return fail(no);
    if(c.played)return fail('今天已经投过壶了。');
    if(!Array.isArray(picks)||picks.length!==3||picks.some(x=>!Object.hasOwn(HANDS,x)))return fail('请投完三次。');
    const hits=picks.filter((x,i)=>x===c.winds[i][1]).length,money=hits*20+(hits===3?20:0);
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(money&&!N().credit(money,c.a.id,{source:'personal',ledger:'fair_prize'}))return fail('个人钱包余额已达上限。');
      keep(c,{played:true,wins:(c.p.a5Fair?.wins||0)+(hits===3?1:0)});
      return {ok:true,hits,msg:'投中 '+hits+' / 3'+(money?'，奖金 ¥'+money:'，明天再来')};
    },'保存失败，本次投壶未生效。');
  }
  const status=f=>f.open?'开市中 · '+(f.left?'还有 '+f.left+' 天':'最后一天'):f.wait>0?f.wait+' 天后开市':'本月已收市';
  const place=f=>window.GAME_CONFIG.SCENES[f.scene]?.shortName||'';
  const summary=()=>{const f=fair();return f?f.name+' · '+status(f):'';};
  function render(body,ui,note='',picks=[]){
    const e=E(),f=fair(e),c=view(),esc=ui.escapeAttr,no=gate(c),list=c?visitors(e):[],s=e.state,shop=Object.values(window.R4Enterprise.catalog).find(x=>x.scene===f.scene);
    const walks=Number(c?.p?.a5Fair?.walks)||0,wins=Number(c?.p?.a5Fair?.wins)||0;
    const statsBar=c?`<div class="a5-fair-stats"><span>累计同逛 <b>${walks}</b> 次</span><span>投壶三中 <b>${wins}</b> 次</span></div>`:'';
    const stepPips='<div class="a5-step-dots" aria-label="投壶进度">'+[0,1,2].map(i=>'<i class="'+(i<picks.length?'is-done':i===picks.length?'is-now':'')+'"></i>').join('')+'</div>';
    const calRows=Object.entries(FAIRS).map(([m,[name,sc,desc]])=>{
      const cur=Number(m)===s.month,scName=window.GAME_CONFIG.SCENES[sc]?.shortName||sc;
      return `<li class="${cur?'is-cur':''}"><strong>${m} 月 · ${esc(name)}</strong><span>${esc(scName)}</span><small>${esc(desc)}</small></li>`;
    }).join('');
    body.innerHTML='<section class="a5-fair"><div class="a5-fair-top'+(f.open?' is-open':'')+'"><small>每月 '+FROM+' 至 '+TO+' 日 · '+esc(place(f))+'</small><h3>'+esc(f.name)+'</h3><p>'+esc(f.text)+'</p><strong>'+status(f)+'</strong></div>'+
      statsBar+
      '<p role="status" data-fair-msg>'+esc(note)+'</p><p class="item-desc">开市期间，'+esc(place(f))+'每次多来一位街坊'+(shop?'，这里的'+esc(shop.name)+'客流多三成五':'')+'。收市后恢复平常。</p>'+
      (c&&f.open&&!c.here?'<button type="button" class="btn-primary" data-fair-go>去'+esc(place(f))+'</button>':'')+
      (c&&f.open?'<h4>今天来逛的熟人</h4><div class="a5-tg-list">'+(list.map(p=>{const b=no||(c.walked?(c.walked===p.id?'一起逛过了':'今天已约过人'):'');return '<button type="button" data-fair-walk="'+esc(p.id)+'" '+(b?'disabled':'')+'><strong>'+esc(p.name)+'</strong><small>'+(esc(b)||'同逛 ¥'+COST+' · 精力 '+ENERGY)+'</small></button>';}).join('')||'<p class="item-desc">今天没遇到认识的人，明天再来看看。</p>')+'</div>'+
        '<h4>投壶</h4>'+(c.played?'<p class="item-desc">今天已经投过了，明天再来。</p>':no?'<p class="item-desc">'+esc(no)+'</p>':'<div class="a5-fish-stage">'+stepPips+'<p class="a5-tg-line">第 '+(picks.length+1)+' 投：'+c.winds[picks.length][0]+'。</p><div class="a5-tg-list">'+Object.entries(HANDS).map(([k,v])=>'<button type="button" data-fair-pick="'+k+'"><strong>'+v+'</strong></button>').join('')+'</div><p class="item-desc">每中一次 ¥20，三中再加 ¥20。</p></div>'):
        !c?'<p class="item-desc">选一位满 18 岁的人物，用个人身份参加。</p>':'')+
      '<details class="a5-fair-cal"><summary>全年十二月节会日历</summary><ul>'+calRows+'</ul></details></section>';
    const live=()=>body.isConnected&&E().state===s&&s.day===(c?.day??s.day)&&(!c||N().actor()?.id===c.a.id);
    const go=body.querySelector('[data-fair-go]');if(go)go.onclick=()=>{if(!live())return;const r=window.N2Town.travel(f.scene);if(r.ok)ui.renderAll();render(body,ui,r.ok?'到'+place(f)+'了。':r.msg);};
    for(const b of body.querySelectorAll('[data-fair-walk]'))b.onclick=()=>{if(!live())return;const r=walk(b.dataset.fairWalk);if(r.ok)ui.renderAll();render(body,ui,r.msg,picks);};
    for(const b of body.querySelectorAll('[data-fair-pick]'))b.onclick=()=>{if(!live())return;const next=[...picks,b.dataset.fairPick];if(next.length<3)return render(body,ui,'',next);const r=play(next);if(r.ok)ui.renderAll();render(body,ui,r.msg);};
  }
  window.A5Fair=Object.freeze({FAIRS,FROM,TO,fair,at,demand,crowd,visitors,view,walk,play,summary,render});
})();
