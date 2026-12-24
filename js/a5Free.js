'use strict';
// A5.61 自由之夜：多人派对小游戏，以及只在沙盒运行的「主角自由模式」。
// 每个人都须满 18 岁、非在读中学生、自己愿意；随时可以说不。次数规则：每人每次 +1。文字含蓄，不写过程。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg}),LOG=30;
  const hash=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>0;};
  const WAYS={
    active:{name:'主动出击',note:'街上看对眼的人',lines:['{a}先开了口：「我喜欢你，今晚有空吗？」{b}愣了一下，笑着点了头。','{a}说得很直接，想要什么、不要什么，都讲在前面。{b}说：「我喜欢你这样。」','{b}问为什么是自己。{a}理了理头发：「因为我想。」这个理由已经够了。']},
    private:{name:'私下约',note:'认识的人',lines:['{a}发去一条消息：「想你了，过来吗？」{b}二十分钟后就到了楼下。','门一关，{a}先把手机调成静音。这一晚，只照自己想要的样子来。','{a}和{b}都没有问以后。灯暗下来，两个人都很清楚自己在做什么。']},
    anon:{name:'匿名约',note:'不问姓名',lines:['说好不问名字。{a}只记得对方手腕上的香水味，和一句很轻的「可以吗」。','房间里没有开灯。{a}说停就停，说继续才继续，陌生反而让人放松。','天亮前{a}先走了，留了张纸条：「很开心，不必找我。」']},
    scene:{name:'场景约',note:'当前街区',lines:['{s}的热闹散了，{a}和{b}还没走。眼神撞上第三次，谁也没再装作没看见。','在{s}的角落里，{a}笑着勾了勾手指。{b}跟着去了附近的小旅馆。','{s}的灯一盏盏灭了。{a}说：「再待一会儿？」{b}把外套递过来：「待多久都行。」']},
    group:{name:'多人约',note:'三到四人，人人同意',lines:['{a}先问了一圈：「都愿意吗？」每个人都点了头，这才拉上窗帘。','规矩是{a}定的：谁说停，所有人都停。然后一整晚，谁也没有喊停。','笑声、音乐、散落一地的外套。{a}靠在中间想，自由大概就是这个样子。']},
    swap:{name:'交换约',note:'两对伴侣，四人同意',lines:['四个人把话说开了才开始。{a}和伴侣碰了碰杯：「回家以后，还是我们。」','{a}看了伴侣一眼，得到一个安心的笑，才牵起另一只手。','第二天早上四个人一起吃了早饭，谁也没有躲开谁的眼睛。']}
  };
  const BOLD=new Set(['flirtatious','romantic','fiery','generous','narcissist']),SHY=new Set(['guarded','insecure','mama','honest']);
  const fill=(t,a,b,s='')=>t.replaceAll('{a}',a).replaceAll('{b}',b).replaceAll('{s}',s);
  const on=e=>Boolean(window.HouseholdRelations?.adults(e));
  const adult=p=>Boolean(window.PrivateHistory?.grown(p));
  const fits=(e,a,b)=>adult(a)&&adult(b)&&window.M3Experience.allowed(e,a,b)&&!b.needsParentConfirm&&b.privateDailyIntimacyPreference!==false&&a.privateDailyIntimacyPreference!==false&&
    window.RelationshipOrientation.mutual(a,b)&&!N().isNearDeath?.(b.id)&&!window.A5Trip?.away(b.id)&&!window.A5Memory?.block(b.id);
  // 当天的意愿固定：大胆的人更容易答应，害羞的人常常婉拒，拒绝后今天不再问。
  const yes=(p,day,key)=>hash('yes:'+day+':'+p.id+':'+key)%100<(BOLD.has(p.mainTrait)?88:SHY.has(p.mainTrait)?45:68);
  const quote=(people,payer)=>window.PrivateHistory.energyQuote(people,5,[payer]);
  const hurt=(e,people)=>window.M386ExperienceDetails?.healthBlock?.(e,people,{confirmLow:true})||'';
  const street=(e,scene='')=>Object.entries(e.state.sceneCandidates||{}).filter(([k])=>!scene||k===scene).flatMap(([,rows])=>rows||[]).filter(p=>p?.id);
  const known=()=>N().people().filter(p=>N().known(p.id));
  const uniq=rows=>[...new Map(rows.map(p=>[p.id,p])).values()];
  const pairsOf=e=>[...(e.state.dating||[]),...(e.state.marriages||[]).filter(m=>!e.isMarriageArchived(m))].filter(r=>r?.male?.id&&r?.female?.id&&!r.forced);
  const open=p=>p.openRelationshipPreference!==false&&window.HouseholdRelations?.openMode?.(p)!=='no';

  /* ---------- 沙盒：主角自由模式 ---------- */
  const DEFAULT={on:false,who:'',times:2,ways:Object.fromEntries(Object.keys(WAYS).map(k=>[k,true]))};
  function config(e=E()){
    const r=e.state.a5Free&&typeof e.state.a5Free==='object'?e.state.a5Free:{};
    return {on:r.on===true,who:typeof r.who==='string'?r.who:'',times:Number.isSafeInteger(r.times)?Math.max(1,Math.min(6,r.times)):DEFAULT.times,
      ways:Object.fromEntries(Object.keys(WAYS).map(k=>[k,r.ways?.[k]!==false])),log:(Array.isArray(r.log)?r.log:[]).filter(x=>x&&typeof x.text==='string').slice(0,LOG),
      totals:Object.fromEntries(Object.keys(WAYS).map(k=>[k,Number.isSafeInteger(r.totals?.[k])&&r.totals[k]>0?r.totals[k]:0])),stop:typeof r.stop==='string'?r.stop:'',ticks:typeof r.ticks==='string'?r.ticks:''};
  }
  function setup(patch){
    const e=E(),a=N().actor();if(!e.isSandbox())return fail('主角自由模式只在沙盒里使用。');
    if(!a||!N().selectedId()||!adult(a)||!on(e))return fail('选一位满 18 岁的主角，并开启成人剧情。');
    const c=config(e),next={...c,...patch,ways:{...c.ways,...patch.ways}};
    if(next.on&&!Object.values(next.ways).some(Boolean))return fail('至少留一种方式。');
    if(patch.on)next.who=a.id;next.stop='';
    return window.M3VenueInvites.saveAction(e,()=>{e.state.a5Free=next;return {ok:true,msg:next.on?'自由模式开着，推进时段时自动进行。':'自由模式已关闭。'};});
  }
  // 给一种方式找到人；返回要记录的组合（每组内每人 +1）。
  function find(e,a,way,key){
    const day=e.state.day,pick=(rows,n)=>{const out=[];for(const p of uniq(rows).filter(p=>fits(e,a,p)&&yes(p,day,way)).sort((x,y)=>hash(key+x.id)-hash(key+y.id))){if(out.every(q=>window.M3Experience.allowed(e,p,q)))out.push(p);if(out.length===n)break;}return out;};
    if(way==='group'){const rows=pick([...known(),...street(e)],2+hash(key)%2);return rows.length>1?{sets:[[a,...rows]],who:rows}:null;}
    if(way==='swap'){
      const mine=pairsOf(e).find(r=>[r.male.id,r.female.id].includes(a.id)),b=mine&&(mine.male.id===a.id?mine.female:mine.male);
      if(!b||!open(a)||!open(b)||!adult(b))return null;
      for(const r of pairsOf(e)){
        if(r===mine)continue;for(const [x,y] of [[r.male,r.female],[r.female,r.male]])
          if([x,y].every(p=>adult(p)&&open(p)&&yes(p,day,way))&&yes(b,day,way)&&fits(e,a,x)&&fits(e,b,y))return {sets:[[a,x],[b,y]],who:[x,y,b]};
      }
      return null;
    }
    const pool=way==='private'?known():way==='scene'?street(e,e.state.currentScene):way==='anon'?[...street(e),...known()].filter(p=>p.anonymousPreference!==false):street(e);
    const rows=pick(pool,1);return rows.length?{sets:[[a,...rows]],who:rows}:null;
  }
  function act(e,a,way,key){
    const hit=find(e,a,way,key);if(!hit)return {ok:false,none:true};
    const people=uniq(hit.sets.flat()),sick=hurt(e,people);if(sick)return {ok:false,stop:'有人健康度过低，先休息'};
    const q=quote(hit.sets[0],a);if(q.reason||N().getEnergy(a.id)-q.costs.reduce((n,c)=>n+c.cost,0)<10)return {ok:false,stop:'主角精力不足，先休息'};
    for(const set of hit.sets)if(!window.PrivateHistory.recordMany(e,set,{activity:'free'}))return {ok:false,stop:'这次没有记录成功'};
    window.PrivateHistory.chargeEnergy(q);
    const names=way==='anon'?'匿名者':hit.who.map(p=>p.name).join('、'),lines=WAYS[way].lines;
    return {ok:true,text:fill(lines[hash(key)%lines.length],a.name,names,window.GAME_CONFIG.SCENES[e.state.currentScene]?.shortName||'街角'),names,count:people.length};
  }
  // 每次推进时段前调用。每个时段只结算一次，读档或重复调用不会多记。
  function tick(e=E()){
    if(!e.isSandbox()||!on(e))return 0;const c=config(e),s=e.state,stamp=s.day+':'+s.period;
    if(!c.on||c.ticks===stamp)return 0;
    const a=N().lookup(c.who);if(!a||!adult(a)||N().actor()?.id!==c.who||!N().selectedId())return 0;
    const k=s.period,n=Math.floor((k+1)*c.times/3)-Math.floor(k*c.times/3),ways=Object.keys(WAYS).filter(w=>c.ways[w]),log=[...c.log],totals={...c.totals};
    let done=0,stop=window.A5Trip?.block(a.id)||'';
    for(let i=0;i<n&&!stop;i++){
      const from=hash('way:'+stamp+':'+i+':'+a.id)%ways.length;let hit=null;
      for(let j=0;j<ways.length&&!hit&&!stop;j++){const w=ways[(from+j)%ways.length],r=act(e,a,w,stamp+':'+i+':'+w);if(r.ok){hit=r;totals[w]++;log.unshift({day:s.day,period:k,way:w,text:r.text,names:r.names});}else if(r.stop)stop=r.stop;}
      if(hit)done++;else if(!stop)stop='没有合适又愿意的人，换个时段再看';
    }
    s.a5Free={on:true,who:c.who,times:c.times,ways:c.ways,log:log.slice(0,LOG),totals,stop,ticks:stamp};
    if(done)e.emit?.('toast',{type:'info',text:a.name+'的自由之夜：这个时段 '+done+' 次。'});
    return done;
  }

  /* ---------- 派对小游戏 ---------- */
  const GAMES={
    bottle:{name:'转瓶子',need:1,note:'瓶口指向谁，谁接招。看反应选分寸',picks:{bold:'大胆一点',soft:'温柔一点',skip:'换个玩笑'},
      beats:[['瓶口停在{x}面前。{x}舔了舔嘴唇，坐直了身子。','bold'],['瓶口指着{x}。{x}的脸一下红了，手指绞着衣角。','soft'],['轮到{x}。{x}摆摆手：「让我先喘口气。」','skip'],['{x}主动按住瓶子：「就等这一下呢。」','bold'],['{x}没说话，往你这边挪了一点点。','soft'],['{x}打了个哈欠，又笑着道歉。','skip']]},
    wish:{name:'匿名心愿条',need:2,note:'念出一张没署名的纸条，猜猜是谁写的',picks:null},
    dance:{name:'交换舞伴',need:3,note:'每支歌换一次人，读懂眼神再伸手',picks:{near:'靠近，贴着跳',lead:'牵手，转一圈',wait:'退半步，等TA来'},
      beats:[['慢歌响起，{x}的目光一直没从你身上移开。','near'],['快歌，{x}已经踩着拍子晃起来了。','lead'],['{x}看了你一眼又低下头，像是在犹豫。','wait'],['{x}把手搭上你的肩，等着你下一步。','near'],['{x}笑着朝你伸出手，掌心向上。','lead'],['{x}靠在墙边喝水，朝你点了点头。','wait']]}
  };
  const WISH={bold:['「今晚别放我走。」','「想被最大胆的那个人先亲一下。」','「灯可以再暗一点吗？我不怕。」'],shy:['「想有人牵着我的手，慢慢来。」','「如果可以，先抱一会儿。」','「我想留下，但是不好意思开口。」'],mild:['「大家都开心，我就开心。」','「想听你在我耳边说话。」','「换谁都行，只要今晚是你们。」']};
  const kind=p=>BOLD.has(p.mainTrait)?'bold':SHY.has(p.mainTrait)?'shy':'mild';
  const kindName={bold:'大胆',shy:'害羞',mild:'随和'};
  const read=p=>{const r=p?.a5Party&&typeof p.a5Party==='object'?p.a5Party:{};return {day:Number.isSafeInteger(r.day)?r.day:0,total:Number.isSafeInteger(r.total)&&r.total>0?r.total:0,stays:Number.isSafeInteger(r.stays)&&r.stays>0?r.stays:0};};
  function view(){const e=E(),a=N()?.actor();if(!a||!N().selectedId()||!adult(a)||!on(e))return null;const p=N().profile(a.id);return {e,a,p,r:read(p),day:e.state.day};}
  const guests=c=>known().filter(p=>p.id!==c.a.id&&fits(c.e,c.a,p)).sort((x,y)=>N().rapport(y.id)-N().rapport(x.id));
  function gate(c){return !c?'须满 18 岁、开启成人剧情，并选择个人身份。':window.A5Trip?.block(c.a.id)||(c.r.day===c.day?'今天已经办过派对了，明天再来。':'')||(N().isNearDeath?.(c.a.id)?'先去诊所恢复身体。':'')||(N().getEnergy(c.a.id)<=10?'精力需要多于 10 点。':'');}
  function party(c,game,ids){
    const g=Object.hasOwn(GAMES,game)&&GAMES[game],list=Array.isArray(ids)?[...new Set(ids)].map(id=>guests(c).find(p=>p.id===id)):[];
    if(!g)return '请选择一个游戏。';if(list.some(p=>!p))return '有人来不了，请重新选人。';
    if(list.length<g.need||list.length>5)return g.name+'需要 '+g.need+' 到 5 位客人。';
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)if(!window.M3Experience.allowed(c.e,list[i],list[j]))return list[i].name+'和'+list[j].name+'不适合一起参加。';
    return list;
  }
  // 三回合的题目由日期和游戏决定，读档不变。
  function rounds(c,game,list){
    const g=GAMES[game];
    return [0,1,2].map(i=>{const h=hash('party:'+c.day+':'+c.a.id+':'+game+':'+i),x=list[h%list.length];
      if(game==='wish')return {text:'纸条上写着：'+WISH[kind(x)][(h>>>5)%3],best:kind(x),picks:Object.fromEntries(Object.entries(kindName).map(([k,v])=>[k,'是'+v+'的人写的']))};
      const b=g.beats[(h>>>5)%g.beats.length];return {text:b[0].replaceAll('{x}',x.name),best:b[1],picks:g.picks};});
  }
  function finish(game,ids,picks,stay){
    const c=view(),no=gate(c);if(no)return fail(no);const list=party(c,game,ids);if(typeof list==='string')return fail(list);
    const rs=rounds(c,game,list);if(!Array.isArray(picks)||picks.length!==3||picks.some((k,i)=>!Object.hasOwn(rs[i].picks,k)))return fail('三回合还没玩完。');
    const hits=picks.filter((k,i)=>k===rs[i].best).length;if(stay&&hits<2)return fail('气氛还没到，今晚先各自回家。');
    // 留下来要再问一遍；不想留的人先走，不会被劝。
    const staying=stay?list.filter(p=>yes(p,c.day,'party')||hits===3&&!SHY.has(p.mainTrait)):[],crew=[c.a,...staying];
    if(stay&&!staying.length)stay=false;
    if(stay){const sick=hurt(c.e,crew);if(sick)return fail(sick);}
    const q=stay?quote(crew,c.a):{costs:[],reason:''};if(q.reason)return fail(q.reason);
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(stay){if(!window.PrivateHistory.recordMany(c.e,crew,{activity:'free'}))throw Error('这次没有记录成功，请稍后再试。');window.PrivateHistory.chargeEnergy(q);}
      else N().setEnergy(c.a.id,N().getEnergy(c.a.id)-5);
      for(const p of list)N().gainRapport(p.id,1+hits,{affection:false});
      c.p.a5Party={day:c.day,total:c.r.total+1,stays:c.r.stays+(stay?1:0)};
      const left=list.filter(p=>!staying.includes(p)).map(p=>p.name).join('、');
      return {ok:true,hits,stayed:staying.length,msg:(stay?staying.map(p=>p.name).join('、')+'留了下来。门关上，音乐调低，每个人都说了「我愿意」。后来谁也没看时间。'+(left?left+'先回家了，说下次再聚。':'')+' 每人经历 +1':'音乐停了，大家笑着道别，约好下次再来。')+' · 熟悉度各 +'+(1+hits)};
    });
  }

  const available=()=>Boolean(view());
  const summary=()=>{const c=view();if(!c)return '';const f=config(c.e);return f.on&&c.e.isSandbox()?'自由模式开着':c.r.day===c.day?'今晚办过派对了':'派对小游戏'+(c.e.isSandbox()?' · 自由模式':'');};
  function render(body,ui,note='',st={}){
    const c=view(),esc=ui.escapeAttr,s=E().state;if(!c){body.innerHTML='<p>'+gate(c)+'</p>';return;}
    const f=config(c.e),box=c.e.isSandbox(),no=gate(c),all=guests(c),pages=Math.max(1,Math.ceil(all.length/6)),page=Math.min(st.page||0,pages-1),ids=(st.ids||[]).filter(id=>all.some(p=>p.id===id));
    const list=st.game&&!no?party(c,st.game,ids):null,rs=Array.isArray(list)?rounds(c,st.game,list):null,n=st.picks?.length||0,over=rs&&n===3,hits=over?st.picks.filter((k,i)=>k===rs[i].best).length:0;
    const auto=!box?'':'<details class="a5-free-auto" '+(f.on||st.auto?'open':'')+'><summary>主角自由模式 · '+(f.on?'开着':'关着')+'</summary><p class="item-desc">只在沙盒运行。推进时段时，'+esc(c.a.name)+'会按自己的意愿赴约，每人每次经历 +1，消耗精力和健康。对方不愿意就换人，现有的感情关系不变。</p>'+
      '<label class="n2-label">每天次数<select data-free-times>'+[1,2,3,4,5,6].map(x=>'<option '+(x===f.times?'selected':'')+'>'+x+'</option>').join('')+'</select></label><div class="a5-free-ways">'+
      Object.entries(WAYS).map(([k,w])=>'<label class="county-opt"><input type="checkbox" data-free-way="'+k+'" '+(f.ways[k]?'checked':'')+'> '+w.name+'<small>'+w.note+' · 共 '+f.totals[k]+' 次</small></label>').join('')+'</div>'+
      '<button type="button" class="btn-primary" data-free-on>'+(f.on?'关闭自由模式':'开启自由模式')+'</button>'+(f.on&&f.who!==c.a.id?'<p class="item-desc">现在为另一位主角开着；切换回那位主角才会继续。</p>':'')+(f.stop?'<p class="item-desc">上个时段：'+esc(f.stop)+'。</p>':'')+
      (f.log.length?'<h4>最近经历</h4><ul class="a5-free-log">'+f.log.slice(0,6).map(r=>'<li><small>第 '+r.day+' 天 · '+(WAYS[r.way]?.name||'')+' · '+esc(r.names||'')+'</small>'+esc(r.text)+'</li>').join('')+'</ul>':'')+'</details>';
    const play=no?'<p class="item-desc">'+esc(no)+'</p>':rs?(over?
        '<p class="a5-tg-line">'+(hits>=2?'气氛正好，没有人想先走。':'今晚聊得不错，不过也就到这儿了。')+'</p><p class="item-desc">读懂了 '+hits+' / 3 次</p><div class="a5-tg-list">'+(hits>=2?'<button type="button" data-party-end="stay"><strong>问问大家，愿不愿意留下</strong><small>愿意的留下，每人 +1</small></button>':'')+'<button type="button" data-party-end="home"><strong>道晚安</strong><small>不计次数</small></button></div>':
        '<p class="item-desc">'+GAMES[st.game].name+' · 第 '+(n+1)+' / 3 回合</p><p class="a5-tg-line">'+esc(rs[n].text)+'</p><div class="a5-tg-list">'+Object.entries(rs[n].picks).map(([k,v])=>'<button type="button" data-party-pick="'+k+'"><strong>'+v+'</strong></button>').join('')+'</div>'):
      '<p class="item-desc">先选客人（最多 5 位），再选游戏。每天一场。</p><div class="a5-free-guests">'+(all.slice(page*6,page*6+6).map(p=>'<label class="county-opt"><input type="checkbox" data-party-guest="'+esc(p.id)+'" '+(ids.includes(p.id)?'checked':'')+'> '+esc(p.name)+'<small>'+kindName[kind(p)]+' · 熟悉度 '+N().rapport(p.id)+'</small></label>').join('')||'<p class="item-desc">还没有合适又愿意来的熟人，先去街上认识几位吧。</p>')+'</div>'+
      (pages>1?'<div class="a5-free-page"><button type="button" class="btn-subtle" data-party-page="'+(page-1)+'" '+(page?'':'disabled')+'>上一页</button><span>'+(page+1)+' / '+pages+'</span><button type="button" class="btn-subtle" data-party-page="'+(page+1)+'" '+(page<pages-1?'':'disabled')+'>下一页</button></div>':'')+
      '<div class="a5-tg-list">'+Object.entries(GAMES).map(([k,g])=>'<button type="button" data-party-game="'+k+'" '+(ids.length<g.need||ids.length>5?'disabled':'')+'><strong>'+g.name+'</strong><small>'+(ids.length<g.need?'至少 '+g.need+' 位客人':g.note)+'</small></button>').join('')+'</div>';
    body.innerHTML='<section class="a5-free"><p role="status" data-free-msg>'+esc(note)+'</p><h3>派对小游戏</h3>'+play+'<p class="item-desc">办过 '+c.r.total+' 场，一起留下 '+c.r.stays+' 次。每个人都满 18 岁，都是自己愿意来的。</p>'+auto+'</section>';
    const live=()=>{const v=view();return body.isConnected&&v&&E().state===s&&v.day===c.day&&v.a.id===c.a.id;};
    const bind=(q,ev,fn)=>{for(const x of body.querySelectorAll(q))x[ev]=()=>{if(live())fn(x);};};
    const done=(r,next={})=>{if(r.ok)ui.renderAll();render(body,ui,r.msg,next);};
    bind('[data-party-guest]','onchange',x=>render(body,ui,'',{page,ids:x.checked?[...ids,x.dataset.partyGuest]:ids.filter(id=>id!==x.dataset.partyGuest)}));
    bind('[data-party-page]','onclick',x=>render(body,ui,'',{ids,page:+x.dataset.partyPage}));
    bind('[data-party-game]','onclick',x=>{const r=party(c,x.dataset.partyGame,ids);if(typeof r==='string')return render(body,ui,r,{ids,page});render(body,ui,'',{ids,game:x.dataset.partyGame,picks:[]});});
    bind('[data-party-pick]','onclick',x=>render(body,ui,x.dataset.partyPick===rs[n].best?'说到了心坎上，大家靠得更近了。':'有点冷场，不过很快又笑开了。',{...st,ids,picks:[...st.picks,x.dataset.partyPick]}));
    bind('[data-party-end]','onclick',x=>done(finish(st.game,ids,st.picks,x.dataset.partyEnd==='stay')));
    bind('[data-free-on]','onclick',()=>done(setup({on:!(f.on&&f.who===c.a.id)}),{auto:true}));
    bind('[data-free-times]','onchange',x=>done(setup({times:Number(x.value)}),{auto:true}));
    bind('[data-free-way]','onchange',x=>done(setup({ways:{[x.dataset.freeWay]:x.checked}}),{auto:true}));
  }
  window.A5Free=Object.freeze({WAYS,GAMES,config,setup,tick,available,summary,guests:()=>{const c=view();return c?guests(c):[];},rounds:(game,ids)=>{const c=view();return rounds(c,game,party(c,game,ids));},finish,render});
})();
