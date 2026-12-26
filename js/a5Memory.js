'use strict';
// A5.52 记忆与情绪：街坊记得失约、帮忙、赴约和久别重逢，并影响聊天与邀约。
// 失约直接从个人行程推算，不另外写入；其余记录每人最多 6 条、最多记 60 人。
(() => {
  const N=()=>window.N2,E=()=>window.GameEngine,today=()=>E().state.day,PEOPLE=60,ROWS=6,GAP=14;
  const kinds={
    missed:{v:-10,span:14,text:'约好了，你却没有来'},cancel:{v:-4,span:7,text:'当天才说不去'},
    help:{v:4,span:10,text:'你帮了 TA 一个忙'},kept:{v:4,span:10,text:'你如约而来'},
    date:{v:6,span:10,text:'你们一起过了特别的一天'},reunion:{v:3,span:5,text:'隔了很久，又见到你'},words:{v:6,span:14,text:'你诚心道了歉'},sorry:{v:0,span:14,text:'你带着礼物来赔不是'}
  };
  const moods={angry:{name:'生气',tone:'bad'},upset:{name:'失落',tone:'bad'},happy:{name:'高兴',tone:'good'},calm:{name:'平静',tone:''}};
  const fail=msg=>({ok:false,msg}),me=()=>N().actor();
  const book=a=>{const b=N().profile(a.id).memories52;return b&&typeof b==='object'&&!Array.isArray(b)?b:{};};
  const good=r=>r&&Object.hasOwn(kinds,r.k)&&Number.isSafeInteger(r.d)&&r.d<=today();
  const stored=(a,id)=>Array.isArray(book(a)[id]?.rows)?book(a)[id].rows.filter(good).slice(0,ROWS):[];
  // 只看本版本之后定下的约；旧行程没有 counts 标记，不追究。
  const missed=(a,id)=>(Array.isArray(E().state.n2Outings)?E().state.n2Outings:[]).filter(r=>r?.counts===true&&r.status==='accepted'&&
    r.day<today()&&today()-r.day<kinds.missed.span&&[r.from,r.to].includes(a.id)&&[r.from,r.to].includes(id)&&
    !(Array.isArray(r.attendance)&&r.attendance.includes(a.id))).map(r=>({k:'missed',d:r.day,place:r.place}));
  const rows=(a,id)=>[...stored(a,id),...missed(a,id)].sort((x,y)=>y.d-x.d);
  function score(a,id){
    const all=rows(a,id),cleared=Number(book(a)[id]?.clear)||0;
    return all.reduce((sum,r)=>{
      const k=kinds[r.k],age=today()-r.d;
      if(age>=k.span||k.v<0&&r.d<=cleared)return sum;
      return sum+k.v*(1-age/k.span);
    },0);
  }
  function mood(id){
    const a=me();if(!a||!id||a.id===id)return 'calm';
    const n=score(a,id);return n<=-8?'angry':n<=-3?'upset':n>=3?'happy':'calm';
  }
  function write(a,id,k){
    const p=N().profile(a.id),b={...book(a)},old=b[id]||{};
    b[id]={seen:today(),...(k==='sorry'?{clear:today()}:old.clear?{clear:old.clear}:{}),rows:[...(k?[{k,d:today()}]:[]),...stored(a,id)].slice(0,ROWS)};
    if(!b[id].rows.length&&!old.rows?.length&&!N().known(id))delete b[id];
    const keep=Object.entries(b).sort((x,y)=>(Number(y[1]?.seen)||0)-(Number(x[1]?.seen)||0)).slice(0,PEOPLE);
    p.memories52=Object.fromEntries(keep);
    if(['date','reunion','kept','help'].includes(k)){
      const old=Array.isArray(p.keepsakes72)?p.keepsakes72:[];
      const text={date:'专属约会',reunion:'久别重逢',kept:'如约而至',help:'伸出援手'}[k];
      p.keepsakes72=[{id,k,text,day:today()},...old.filter(x=>x&&!(x.id===id&&x.k===k))].slice(0,48);
    }
  }
  function note(id,k){const a=me();if(a&&N().lookup(id)&&a.id!==id&&Object.hasOwn(kinds,k))write(a,id,k);}
  // 每次聊天前调用：给出开场白、熟悉度上限和加成；久别重逢只算一次。
  function greet(id,first){
    const a=me();if(!a)return {line:'',bonus:0,cut:1};
    const m=mood(id),lines=N().profile(a.id).dialogue,talked=Array.isArray(lines)?lines.find(r=>r?.peer===id)?.day:0;
    const seen=Math.max(Number(book(a)[id]?.seen)||0,Number(talked)||0),away=seen>0&&today()-seen>=GAP&&m!=='angry';
    write(a,id,away?'reunion':'');
    if(m==='angry')return {line:'上次等了你好久，我还没消气呢。',bonus:0,cut:3};
    if(m==='upset')return {line:'嗯……你来了。',bonus:0,cut:3};
    if(away&&Array.isArray(N().profile(a.id).keepsakes72)&&N().profile(a.id).keepsakes72.some(x=>x?.id===id&&x.k==='help'))
      return {line:'好久不见！你上次帮我的事，我一直记得。',bonus:4,cut:1};
    if(away)return {line:'好久不见！算算都有 '+(today()-seen)+' 天了。',bonus:3,cut:1};
    return {line:m==='happy'&&first?'看到你就高兴。':'',bonus:m==='happy'&&first?1:0,cut:1};
  }
  const block=id=>mood(id)==='angry'?'对方还在为失约生气，先道个歉吧。':'';
  function act(id,kind){
    const a=me(),p=N().lookup(id);
    if(!a||!p||a.id===id||!N().known(id))return fail('先认识这位街坊再说。');
    const all=stored(a,id),did=k=>all.some(r=>r.k===k&&r.d===today());
    if(kind==='help'){
      if(p.n2TalkPreference===false)return fail('对方现在不想被打扰。');
      if(did('help'))return fail('今天已经帮过 TA 了，明天再来。');
      const total=Object.keys(book(a)).filter(x=>stored(a,x).some(r=>r.k==='help'&&r.d===today())).length;
      if(total>=3)return fail('今天已经帮了三位街坊，先歇一歇。');
      if(N().getEnergy(a.id)<10)return fail('精力不足 10，先去吃点东西。');
      return window.M3VenueInvites.saveAction(E(),()=>{
        N().setEnergy(a.id,N().getEnergy(a.id)-5);const gain=N().gainRapport(id,2,{affection:false});note(id,'help');
        return {ok:true,msg:'帮了'+p.name+'一个忙，精力 -5，熟悉度 +'+gain+'。'};
      });
    }
    if(score(a,id)>-1)return fail('你们之间没有不愉快。');
    if(kind==='words'){
      if(all.some(r=>r.k==='words'&&today()-r.d<3))return fail('刚道过歉，过几天再说，或者带份礼物。');
      return window.M3VenueInvites.saveAction(E(),()=>{note(id,'words');return {ok:true,msg:p.name+'听你说完，脸色好了一些。'};});
    }
    if(kind==='gift')return window.M3VenueInvites.saveAction(E(),()=>{
      if(!N().pay(80,a.id,{ledger:'gift'}))return fail('当前钱包余额不足 ¥80。');
      note(id,'sorry');return {ok:true,msg:p.name+'收下了礼物，这件事就算过去了。'};
    });
    return fail('没有这项互动。');
  }
  const tag=id=>{const m=mood(id);return m==='calm'?'':'<i class="a5-mood is-'+moods[m].tone+'">'+moods[m].name+'</i>';};
  function card(ui,id){
    const a=me();if(!a||!N().known(id))return '';
    const m=mood(id),all=rows(a,id).slice(0,ROWS),bad=score(a,id)<=-1,esc=ui.escapeAttr;
    const tone=moods[m].tone;
    return '<section class="a5-memory" data-a5-memory="'+esc(id)+'"><h3><span>TA 记得的事</span><small class="a5-mood'+(tone?' is-'+tone:'')+'">心情 · '+moods[m].name+'</small></h3>'+
      (all.length?'<ul>'+all.map(r=>'<li>第 '+r.d+' 天 · '+kinds[r.k].text+(r.place?'（'+esc(window.N2Life.places[r.place]?.label||'')+'）':'')+'</li>').join('')+'</ul>':'<p class="item-desc">还没有特别的事。帮个忙，或一起出门走走。</p>')+
      '<p class="item-desc a5-memory-hint">'+(m==='angry'?'现在不愿深聊，也不接受邀约。':m==='upset'?'聊天增加的熟悉度会少一些。':m==='happy'?'今天第一次聊天，熟悉度多 1。':'答应的约没去，对方会生气。')+'</p>'+
      '<div class="county-choices"><button type="button" class="btn-subtle" data-memory-act="help">帮个忙 · 精力 5</button>'+
      (bad?'<button type="button" class="btn-primary" data-memory-act="words">诚心道歉</button><button type="button" class="btn-subtle" data-memory-act="gift">带礼物赔不是 · ¥80</button>':'')+'</div>'+
      '<p class="item-desc" role="status" data-memory-msg></p></section>';
  }
  function bind(ui,root=document){
    const box=root.querySelector('[data-a5-memory]');if(!box)return;
    const id=box.dataset.a5Memory,who=me()?.id;
    for(const b of box.querySelectorAll('[data-memory-act]'))b.onclick=()=>{
      if(!box.isConnected||me()?.id!==who)return;
      const out=act(id,b.dataset.memoryAct);
      if(!out.ok){box.querySelector('[data-memory-msg]').textContent=out.msg;return;}
      ui.renderAll();box.outerHTML=card(ui,id);bind(ui);
      document.querySelector('[data-a5-memory="'+CSS.escape(id)+'"] [data-memory-msg]').textContent=out.msg;
    };
  }
  // 首页提示：最近失约且对方还在生气的人。
  function owed(){
    const a=me();if(!a)return null;
    const row=(E().state.n2Outings||[]).filter(r=>r?.counts===true&&[r.from,r.to].includes(a.id)).map(r=>r.from===a.id?r.to:r.from).find(id=>mood(id)==='angry');
    const p=row&&N().lookup(row);return p?{id:p.id,name:p.name}:null;
  }
  window.A5Memory={mood,note,greet,block,act,tag,card,bind,owed,score:id=>me()?score(me(),id):0,LIMITS:{PEOPLE,ROWS}};
})();
