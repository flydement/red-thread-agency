'use strict';
// A5.183 输一件、贴身舞、忍一忍。挂在自由场的“慢慢玩”里，人数、年龄、逐人确认和保存都用自由场的 core，文字含蓄。
// 牌、舞步和升温都由日期和名单算出，结算时按选择重算，页面不能自己报分数。
(() => {
  const fail=msg=>({ok:false,msg});
  window.A5HeatNight=kit=>{
  const {hash,at,name,seedOf,bond,btn,list,line,tip,ending}=kit;
  const PLAYS={
    cards:{name:'输一件',note:'猜下一张牌是大是小，谁输谁脱一件'},
    slowdance:{name:'贴身舞',note:'记住对方带的舞步，越跳越近'},
    edge:{name:'忍一忍',note:'把心跳撩到最高，又不能过头'}
  };
  const fill=(t,x)=>t.replaceAll('{x}',x);
  const dots=(done,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<done?'is-done':i===done?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';

  /* ---------- 输一件 ---------- */
  const FACE=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],ITEMS=['戒指','外套','鞋袜','腰带','衬衫'],HANDS=5,CARDS_NEED=2;
  const deck=(c,id)=>{const seed=seedOf(c,'cards',[id]);return FACE.map((_,i)=>i).sort((x,y)=>hash(seed+':'+x)-hash(seed+':'+y)).slice(0,HANDS+1);};
  const won=(d,picks)=>picks.map((k,i)=>(d[i+1]>d[i]?'hi':'lo')===k);
  const YOURS=['{x}慢条斯理地摘下{i}，放到你手边。','{x}看着你的眼睛，把{i}扔到了椅背上。','{x}说：「你来。」你替{x}取下了{i}。'];
  const MINE=['{x}托着下巴，看你把{i}取下来，一点忙也不帮。','{x}伸手过来：「这个我帮你。」{i}落到了地毯上。','你动作太慢，{x}笑着催了一声，{i}这才离身。'];
  const cardsSay=(c,id,picks)=>{const w=won(deck(c,id),picks),last=w.at(-1),n=w.filter(k=>k===last).length;return fill(at(last?YOURS:MINE,seedOf(c,'cards',[id])+':say:'+picks.length),name(id)).replace('{i}',ITEMS[n-1]);};
  function cards(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('输一件只请一位。');
    if(!Array.isArray(picks)||picks.length!==HANDS||picks.some(k=>k!=='hi'&&k!=='lo'))return fail('五局还没打完。');
    if(!['stay','robe','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const n=won(deck(c,id),picks).filter(Boolean).length;
    return ending(core,c,'cards',ids,consent,{stay:end==='stay'},n>=CARDS_NEED,'你输得太快，今晚先把衣服穿好。',
      '牌散了一床。'+name(id)+'说剩下的不用赌了，又认真问了你一遍，你点了头。',
      end==='robe'?'你们裹着同一件外套，把散了一地的牌一张张捡回来。':'衣服穿好了，扣子却扣错了一颗，'+name(id)+'笑着没有告诉你。',
      ()=>end==='robe'?[bond(c,id,2)+'。']:[]);
  }

  /* ---------- 贴身舞 ---------- */
  const STEPS={left:'往左带',right:'往右带',turn:'转一圈',dip:'向后仰',close:'贴紧'},LENS=[2,3,4],TOTAL=9,DANCE_NEED=2;
  const CLOSER=['{x}的手搭在你肩上，隔着一个拳头的距离。','{x}的手滑到你的腰后，那个拳头的距离不见了。','{x}的脸颊贴着你的脸颊，几乎不是在跳舞了。'];
  const songs=(c,id)=>{const seed=seedOf(c,'slowdance',[id]),keys=Object.keys(STEPS);return LENS.map((n,r)=>Array.from({length:n},(_,i)=>at(keys,seed+':'+r+':'+i)));};
  const roundAt=n=>{let r=0,from=0;while(r<LENS.length&&n>=from+LENS[r]){from+=LENS[r];r++;}return {r,from};};
  const rightSongs=(c,id,picks)=>{let from=0;return songs(c,id).map(s=>{const ok=s.every((k,i)=>picks[from+i]===k);from+=s.length;return ok;});};
  function slowdance(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('贴身舞只请一位。');
    if(!Array.isArray(picks)||picks.length!==TOTAL||picks.some(k=>!Object.hasOwn(STEPS,k)))return fail('三支曲子还没跳完。');
    if(!['stay','sway','bye'].includes(end))return fail('请选择今晚怎么结束。');
    return ending(core,c,'slowdance',ids,consent,{stay:end==='stay'},rightSongs(c,id,picks).filter(Boolean).length>=DANCE_NEED,'脚步还没有对上，今晚先跳到这里。',
      '曲子停了，你们还在晃。'+name(id)+'轻声问要不要换个地方，你说好。',
      end==='sway'?'你们关了音乐，又抱着晃了很久。':name(id)+'提着鞋子，光着脚送你到门口。',
      ()=>end==='sway'?[bond(c,id,2)+'。']:[]);
  }

  /* ---------- 忍一忍 ---------- */
  // 数字是一次升温的范围，实际多少由当天决定。
  const MOVES={
    whisper:{name:'贴着耳朵说话',from:8,to:14,say:'你压低声音说了几个字，{x}的耳朵一下子红了。'},
    trace:{name:'指尖沿着后背往下',from:14,to:24,say:'指尖走得很慢，{x}的背跟着弓了起来。'},
    kiss:{name:'一个很长的吻',from:22,to:34,say:'分开的时候，{x}追过来又讨了一下。'},
    breathe:{name:'停下来，只看着对方',from:-16,to:-8,say:'你忽然不动了。{x}咬着嘴唇，眼神里全是埋怨。'}
  };
  const START=20,GOAL=80,BURST=100,TURNS=6;
  const heatOf=(c,id,picks)=>{const seed=seedOf(c,'edge',[id]);let h=START;for(let i=0;i<picks.length;i++){const m=MOVES[picks[i]];h=Math.max(0,h+m.from+hash(seed+':'+i+':'+picks[i])%(m.to-m.from+1));if(h>=BURST)return {heat:h,turn:i+1};}return {heat:h,turn:picks.length};};
  const edgeOver=(c,id,picks)=>picks.length===TURNS||heatOf(c,id,picks).heat>=BURST;
  function edge(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('忍一忍只请一位。');
    if(!Array.isArray(picks)||!picks.length||picks.length>TURNS||picks.some(k=>!Object.hasOwn(MOVES,k)))return fail('还没有开始。');
    const {heat,turn}=heatOf(c,id,picks),ready=heat>=GOAL&&heat<BURST;
    if(turn!==picks.length||!ready&&!edgeOver(c,id,picks))return fail('还没有结束。');
    if(!['stay','tease','bye'].includes(end))return fail('请选择今晚怎么结束。');
    if(end==='tease'&&!ready)return fail('火候不对，今晚先到这里。');
    return ending(core,c,'edge',ids,consent,{stay:end==='stay'},ready,'火候不对，今晚先到这里。',
      name(id)+'抓住你的手腕：「不许再停了。」你问是不是真的，'+name(id)+'说了两遍是。',
      end==='tease'?'你在最要紧的时候亲了亲'+name(id)+'的额头，说晚安。枕头飞了过来。':'两个人都笑场了，喝了杯冰水才缓过来。',
      ()=>end==='tease'?[bond(c,id,3)+'。']:[]);
  }

  const RUN={cards,slowdance,edge};
  const stage=(core,c,play,st)=>st.more?.on?{mount:true,fixed:st.more.ids}:{mount:true,mates:true,pick:1,only:true};
  const quit=btn('stop','','不玩了','不受罚，今天还可以重新开始');
  function panel(core,c,play,st,esc){
    const m=st.more||{},used=c.r.intimateDay===c.day,short=st.ids.length<1?'再选 1 位':'',picks=m.picks||[],n=picks.length,E=esc;
    if(!m.on){
      const [title,note]={cards:['洗牌，开始','五局，A 最小，K 最大'],slowdance:['放音乐，伸出手','三支曲子，步子越来越多'],edge:['坐近一点，开始','最多六下，停在 80 到 99 之间']}[play];
      return list(btn('start','',title,short||note,Boolean(short)));
    }
    const id=m.ids[0],x=E(name(id)),stay=(title,ready)=>ready?btn('end','stay',title,used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used):'',bye=t=>btn('end','bye',t,'不记经历');
    if(play==='cards'){
      const d=deck(c,id),w=won(d,picks),mine=w.filter(k=>!k).length,theirs=w.length-mine,score=tip('你脱了 '+mine+' 件 · '+x+'脱了 '+theirs+' 件');
      if(n===HANDS){const ready=theirs>=CARDS_NEED;return dots(n,HANDS,'牌局进度')+score+line(ready?x+'把最后一张牌反扣在桌上，没有再看它。':x+'笑得趴在桌上，把外套披到你身上。')+list(stay('不赌了，留下来',ready)+btn('end','robe','披件外套，抱一会儿','不记经历，关系 +2')+bye('穿好衣服，道晚安'));}
      return dots(n,HANDS,'牌局进度')+score+line('桌上是一张 '+FACE[d[n]]+'。'+x+'按着下一张牌，等你开口。')+list(btn('pick','hi','下一张更大')+btn('pick','lo','下一张更小')+quit);
    }
    if(play==='slowdance'){
      if(n===TOTAL){const k=rightSongs(c,id,picks).filter(Boolean).length,ready=k>=DANCE_NEED;return dots(3,3,'曲子进度')+tip('跟上了 '+k+' / 3 支')+line(ready?x+'的额头靠在你肩上，没有要松开的意思。':'你们踩了彼此好几脚，笑得站不稳。')+list(stay('换个地方，留下来',ready)+btn('end','sway','再抱着晃一会儿','不记经历，关系 +2')+bye('谢谢这支舞，道晚安'));}
      const {r,from}=roundAt(n),song=songs(c,id)[r],head=dots(r,3,'曲子进度')+line(E(fill(CLOSER[r],name(id))));
      if(n===from&&m.seen!==r)return head+tip(x+'带你走了一遍，记住顺序：')+'<p class="a5-free-last"><strong>'+song.map(k=>STEPS[k]).join(' → ')+'</strong></p>'+list(btn('seen','','记住了，跟着跳')+quit);
      return head+tip('第 '+(n-from+1)+' / '+song.length+' 步')+list(Object.entries(STEPS).map(([k,v])=>btn('pick',k,v)).join('')+quit);
    }
    const {heat}=heatOf(c,id,picks),ready=heat>=GOAL&&heat<BURST,pct=Math.min(100,heat);
    const bar='<div class="a5m-prog" style="margin:6px 0"><div class="a5m-prog-head"><span>心跳（停在 80–99）</span><strong>'+pct+'</strong></div><i role="presentation"><b style="width:'+pct+'%"></b></i></div>'+dots(n,TURNS,'还能撩几下');
    if(heat>=BURST)return bar+line('过头了。'+x+'先绷不住笑出声来，把脸埋进了枕头。')+list(bye('喝杯冰水，道晚安'));
    const ends=ready?stay('不忍了，留下来',true)+btn('end','tease','故意停在这里，说晚安','不记经历，关系 +3'):'';
    if(n===TURNS)return bar+line(ready?x+'抓着你的衣角，不让你走。':'差了那么一点，'+x+'打了个哈欠，靠着你睡着了。')+list(ends+bye('道晚安'));
    return bar+line(ready?x+'的呼吸已经乱了。再撩一下，可能就过头了。':heat>=50?x+'的手指攥紧了床单。':x+'看着你，等你先动。')+list(ends+Object.entries(MOVES).map(([k,v])=>btn('pick',k,v.name,(v.from>0?'+'+v.from+' 到 +'+v.to:v.from+' 到 '+v.to))).join('')+quit);
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},picks=m.picks||[];
    if(key==='start')return {more:{on:true,ids:st.ids,picks:[]},msg:''};
    if(key==='stop')return {more:{},msg:'停下来了，没有人受罚。'};
    if(key==='seen')return {more:{...m,seen:roundAt(picks.length).r},msg:''};
    if(key==='pick'){
      const id=m.ids[0],next=[...picks,v],x=name(id);let msg;
      if(play==='cards')msg='翻开是 '+FACE[deck(c,id)[next.length]]+'。'+cardsSay(c,id,next);
      else if(play==='edge')msg=fill(MOVES[v].say,x);
      else {const {r,from}=roundAt(picks.length),song=songs(c,id)[r],last=next.length===from+song.length;msg=song[next.length-1-from]!==v?'踩到了'+x+'的脚尖。':last&&rightSongs(c,id,next)[r]?x+'在你耳边说：「跟得真紧。」':'';}
      return {more:{...m,picks:next},msg};
    }
    return {ids:m.ids,who:m.ids,extra:{picks,end:v}};
  }
  return Object.freeze({PLAYS,RUN,MOVES,deck,songs,heatOf,stage,panel,press,continuing:()=>false});
  };
})();
