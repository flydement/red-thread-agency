'use strict';
// A5.185 背上写字、关灯十秒、一支蜡烛。挂在自由场的“慢慢玩”里，人数、年龄、逐人确认和保存都用自由场的 core，文字含蓄。
// 写的字、关灯时的人和烛光下的安排都由日期和名单算出，结算时按选择重算，页面不能自己报分数。
(() => {
  const fail=msg=>({ok:false,msg});
  window.A5CandleNight=kit=>{
  const {hash,at,name,seedOf,bond,btn,list,line,tip,ending}=kit;
  const PLAYS={
    backnote:{name:'背上写字',note:'对方用指尖在你背上写，你猜是哪个字'},
    blackout:{name:'关灯十秒',note:'说好了只有一个人来吻你，开灯以后找出是谁'},
    candle:{name:'一支蜡烛',note:'蜡烛只烧十格，挑好先后，别等它灭了'}
  };
  const fill=(t,x)=>t.replaceAll('{x}',x);
  const dots=(done,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<done?'is-done':i===done?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';

  /* ---------- 背上写字 ---------- */
  const CHARS={
    心:['点、斜钩、点、点','{x}的手掌按在你背上，正好是心口的另一面。'],上:['竖、横、横','{x}的指尖一路往上，停在你的后颈。'],下:['横、竖、点','{x}的指尖顺着脊背往下，慢得让人发慌。'],
    火:['点、撇、撇、捺','最后一笔落下，被写过的地方真的烫了起来。'],月:['撇、横折钩、横、横','{x}说，今晚的月亮不如你的肩胛骨好看。'],来:['横、点、撇、横、竖、撇、捺','{x}写完，就从背后抱住了你。'],
    今:['撇、捺、点、横撇','{x}贴着你的耳朵，把后面的「晚」字念了出来。'],人:['撇、捺','只有两笔，{x}却写了很久。']
  };
  const WORDS=3,BACK_NEED=2;
  const written=(c,id)=>{const seed=seedOf(c,'backnote',[id]),keys=Object.keys(CHARS);return [...keys].sort((x,y)=>hash(seed+x)-hash(seed+y)).slice(0,WORDS).map((ch,i)=>({ch,options:[ch,...keys.filter(k=>k!==ch).sort((x,y)=>hash(seed+i+x)-hash(seed+i+y)).slice(0,3)].sort((x,y)=>hash(seed+':o:'+i+x)-hash(seed+':o:'+i+y))}));};
  const read=(c,id,picks)=>written(c,id).filter((w,i)=>w.ch===picks[i]).length;
  function backnote(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('背上写字只请一位。');
    if(!Array.isArray(picks)||picks.length!==WORDS||picks.some(k=>!Object.hasOwn(CHARS,k)))return fail('三个字还没有猜完。');
    if(!['stay','reply','bye'].includes(end))return fail('请选择今晚怎么结束。');
    return ending(core,c,'backnote',ids,consent,{stay:end==='stay'},read(c,id,picks)>=BACK_NEED,'一个字也没读懂，今晚先到这里。',
      '第四个字，'+name(id)+'没有写完。你转过身，把那只手握住了，问了一句，对方点了点头。',
      end==='reply'?'换你来写。'+name(id)+'趴在枕头上，每猜一个字，都要先笑一会儿。':name(id)+'替你把衣服拉好，说答案明天再告诉你。',
      ()=>end==='reply'?[bond(c,id,2)+'。']:[]);
  }

  /* ---------- 关灯十秒 ---------- */
  // 每人三样特征，各有两种，组合不重复；能查的次数和人数一样。
  const TRAITS=[['身上的香味',['柑橘香','木头香']],['指尖',['凉凉的','热热的']],['嘴唇',['有薄荷味','有樱桃味']]];
  function room(c,ids){
    const seed=seedOf(c,'blackout',ids),sorted=[...ids].sort(),codes=[0,1,2,3,4,5,6,7].sort((x,y)=>hash(seed+':c:'+x)-hash(seed+':c:'+y));
    return {who:at(sorted,seed+':who'),of:Object.fromEntries(sorted.map((id,i)=>[id,[codes[i]&1,codes[i]>>1&1,codes[i]>>2&1]]))};
  }
  const goodLook=(ids,k)=>typeof k==='string'&&/^[012]:/.test(k)&&ids.includes(k.slice(2));
  function blackout(core,c,ids,consent,extra){
    const {picks,guess,end}=extra;
    if(ids.length<2)return fail('关灯十秒至少再请两位。');
    if(!Array.isArray(picks)||picks.length>ids.length||picks.some(k=>!goodLook(ids,k))||new Set(picks).size!==picks.length||!ids.includes(guess))return fail('先说出你觉得是谁。');
    if(!['stay','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const who=room(c,ids).who;
    return ending(core,c,'blackout',ids,consent,{stay:end==='stay'},guess===who,'认错了人，今晚罚你先送大家回家。',
      name(who)+'承认了，还说刚才那一下不算，要重来。每个人都重新点了头，灯又关上了，这一次没有人数秒。','灯一直亮着，大家笑着散了场，'+name(who)+'走在最后，回头看了你一眼。');
  }

  /* ---------- 一支蜡烛 ---------- */
  const ACTS={
    wine:['分一杯酒','{x}就着你的手喝了一口，唇上的酒让你尝了。'],hair:['替对方放下头发','发簪抽出来，{x}的头发落了你一手。'],neck:['从耳后吻到肩头','{x}偏过头，把更多的地方让给了你。'],
    dress:['解开背后的带子','带子松开，{x}没有回头，只说了一句：「慢一点。」'],wax:['看蜡油，不说话','烛光在{x}的睫毛上跳，你们谁也没有先移开眼睛。'],lap:['让对方坐到你腿上','{x}坐过来，手臂环住你的脖子，椅子轻轻响了一声。']
  };
  const LENGTH=10,KEYS=Object.keys(ACTS);
  const plan=(c,id)=>{const seed=seedOf(c,'candle',[id]);return Object.fromEntries(KEYS.map(k=>[k,{cost:2+hash(seed+':t:'+k)%4,warm:2+hash(seed+':w:'+k)%6}]));};
  const sum=(p,picks,k)=>picks.reduce((n,x)=>n+p[x][k],0);
  // 目标是当天最好安排的九成，算着来就够得到。
  const target=p=>{let best=0;for(let m=0;m<1<<KEYS.length;m++){const s=KEYS.filter((_,i)=>m>>i&1);if(sum(p,s,'cost')<=LENGTH)best=Math.max(best,sum(p,s,'warm'));}return Math.floor(best*.9);};
  const goodPlan=(p,picks)=>Array.isArray(picks)&&picks.length>0&&picks.every(k=>Object.hasOwn(ACTS,k))&&new Set(picks).size===picks.length&&sum(p,picks,'cost')<=LENGTH;
  const burnt=(p,picks)=>KEYS.every(k=>picks.includes(k)||sum(p,picks,'cost')+p[k].cost>LENGTH);
  function candle(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('一支蜡烛只请一位。');
    const p=plan(c,id);
    if(!goodPlan(p,picks))return fail('蜡烛不够长，换个安排。');
    const ready=sum(p,picks,'warm')>=target(p);
    if(!ready&&!burnt(p,picks))return fail('蜡烛还没有烧完。');
    if(!['stay','relight','bye'].includes(end))return fail('请选择今晚怎么结束。');
    if(end==='relight'&&!ready)return fail('气氛还没到，今晚先到这里。');
    return ending(core,c,'candle',ids,consent,{stay:end==='stay'},ready,'蜡烛先灭了，今晚先到这里。',
      '烛火跳了最后一下。黑暗里，'+name(id)+'说：「不用再点了。」你问是不是愿意，回答近得贴着你的嘴唇。',
      end==='relight'?'你又点了一支。两个人什么也没做，就靠着，看它烧完。':'屋里只剩一缕青烟，'+name(id)+'摸着黑找鞋，撞进了你怀里，又笑着走了。',
      ()=>end==='relight'?[bond(c,id,2)+'。']:[]);
  }

  const RUN={backnote,blackout,candle};
  const stage=(core,c,play,st)=>st.more?.on?{mount:true,fixed:st.more.ids}:{mount:true,mates:true,pick:play==='blackout'?2:1,only:play!=='blackout'};
  const quit=btn('stop','','不玩了','不受罚，今天还可以重新开始');
  function panel(core,c,play,st,esc){
    const m=st.more||{},used=c.r.intimateDay===c.day,need=play==='blackout'?2:1,short=st.ids.length<need?'再选 '+(need-st.ids.length)+' 位':'',picks=m.picks||[],n=picks.length,E=esc;
    if(!m.on){
      const [title,note]={backnote:['转过身去，开始','三个字，猜中两个就算懂'],blackout:['都说好了，关灯','每个人都同意，只有一个人会来'],candle:['点上蜡烛','每件事占几格，写在按钮上']}[play];
      return list(btn('start','',title,short||note,Boolean(short)));
    }
    const ids=m.ids,x=E(name(ids[0])),stay=(title,ready)=>ready?btn('end','stay',title,used?'今天的亲密结算已经用过':'每个人再确认一次，每人经历 +1',used):'',bye=t=>btn('end','bye',t,'不记经历');
    if(play==='backnote'){
      if(n===WORDS){const k=read(c,ids[0],picks),ready=k>=BACK_NEED;return dots(n,WORDS,'写了几个字')+tip('猜中 '+k+' / 3 个')+line(ready?x+'的手指停在你背上，好像还有话没写完。':x+'叹了口气：「我写得有那么难看吗？」')+list(stay('转过身来，留下',ready)+btn('end','reply','换你写给对方','不记经历，关系 +2')+bye('拉好衣服，道晚安'));}
      const w=written(c,ids[0])[n];
      return dots(n,WORDS,'写了几个字')+line(x+'的指尖落在你背上，写得很慢：')+'<p class="a5-free-last"><strong>'+CHARS[w.ch][0]+'</strong></p>'+list(w.options.map(k=>btn('pick',k,'「'+k+'」')).join('')+quit);
    }
    if(play==='blackout'){
      const r=room(c,ids),mark=r.of[r.who],left=ids.length-n,clue=tip('你只记得：'+TRAITS.map(([t,v],i)=>t+v[mark[i]]).join('，')+'。');
      if(m.guess){const ready=m.guess===r.who;return clue+line(ready?E(name(r.who))+'举起双手：「好吧，是我。」':E(name(m.guess))+'笑着摇头，'+E(name(r.who))+'在旁边咳了一声。')+list(stay('再关一次灯，都留下',ready)+bye('开着灯，道晚安'));}
      const known=ids.map(id=>[id,picks.filter(k=>k.slice(2)===id).map(k=>TRAITS[k[0]][0]+TRAITS[k[0]][1][r.of[id][k[0]]])]).filter(q=>q[1].length).map(([id,t])=>'<p class="a5-free-last">'+E(name(id))+'：'+t.join('，')+'</p>').join('');
      return clue+known+tip(left?'还能凑近看 '+left+' 次':'看完了，说出你觉得是谁')+list((left?ids.flatMap(id=>TRAITS.map(([t],i)=>[i+':'+id,t])).filter(([k])=>!picks.includes(k)).map(([k,t])=>btn('look',E(k),E(name(k.slice(2)))+' · '+t)).join(''):'')+ids.map(id=>btn('guess',E(id),'是'+E(name(id)))).join('')+quit);
    }
    const p=plan(c,ids[0]),cost=sum(p,picks,'cost'),warm=sum(p,picks,'warm'),goal=target(p),ready=warm>=goal,left=LENGTH-cost,pct=left*10;
    const bar='<div class="a5m-prog" style="margin:6px 0"><div class="a5m-prog-head"><span>蜡烛还剩</span><strong>'+left+' / '+LENGTH+' 格</strong></div><i role="presentation"><b style="width:'+pct+'%"></b></i></div>'+tip('心动 '+warm+' / '+goal);
    const ends=ready?stay('让它灭掉，留下来',true)+btn('end','relight','再点一支，靠着看','不记经历，关系 +2'):'';
    if(ready||n&&burnt(p,picks))return bar+line(ready?x+'的影子和你的影子，早就叠在一起了。':'蜡烛先灭了，'+x+'在黑暗里笑出了声。')+list(ends+bye('开灯，道晚安'));
    return bar+line(n?'烛光又矮了一截。':x+'把蜡烛放在床头，等你先开口。')+list(KEYS.filter(k=>!picks.includes(k)).map(k=>btn('pick',k,ACTS[k][0],p[k].cost>left?'蜡烛不够长':'用 '+p[k].cost+' 格 · 心动 +'+p[k].warm,p[k].cost>left)).join('')+quit);
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},picks=m.picks||[];
    if(key==='start')return {more:{on:true,ids:st.ids,picks:[]},msg:play==='blackout'?'灯灭了。一、二、三……有人靠过来，很轻地吻了你一下。灯又亮了。':''};
    if(key==='stop')return {more:{},msg:'停下来了，没有人受罚。'};
    if(key==='look')return {more:{...m,picks:[...picks,v]},msg:''};
    if(key==='guess')return {more:{...m,guess:v},msg:''};
    if(key==='pick'){
      const x=name(m.ids[0]),w=play==='backnote'?written(c,m.ids[0])[picks.length]:null;
      return {more:{...m,picks:[...picks,v]},msg:w?(w.ch===v?'是「'+v+'」。'+fill(CHARS[v][1],x):x+'摇摇头，是「'+w.ch+'」，不是「'+v+'」。'):fill(ACTS[v][1],x)};
    }
    return {ids:m.ids,who:m.ids,extra:{picks,guess:m.guess,end:v}};
  }
  return Object.freeze({PLAYS,RUN,written,room,plan,target,stage,panel,press,continuing:()=>false});
  };
})();
