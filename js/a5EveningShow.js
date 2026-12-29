'use strict';
// A5.187 今夜剧场：一位客人、一种气氛、三幕连着走。第一幕对方会说不想要什么，第二幕会说起喜欢什么，第三幕要用上。A5.188 多了雨夜和旅途，A5.194 多了重逢和偷闲。
// 三幕由日期和名单算出，结算时按选择重算；踩到对方的界限，当晚就结束。收集到的收场存在 a5FreePlay.eveningEnds。
(() => {
  const fail=msg=>({ok:false,msg});
  window.A5EveningShow=kit=>{
  const {hash,at,name,seedOf,bond,btn,list,line,tip,ending,flirtOf}=kit;
  const PLAYS={evening:{name:'今夜剧场',note:'挑一种气氛，三幕连成一晚，前面听到的话，后面要用上'}};
  const fill=(t,x)=>t.replaceAll('{x}',x);
  const dots=(done,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<done?'is-done':i===done?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';
  // acts 是前两幕的场面，取自自由场里的几种玩法，写成短的一段。
  const MOODS={
    slow:{name:'慢热',set:'灯只开了一盏，音乐很轻，谁都不赶时间。',acts:['精油在掌心里搓热，{x}趴在床上，把头发拨到一边。','{x}背对着你坐下，你用指尖在背上慢慢写字。','热水漫过缸沿，{x}在水汽里朝你伸出手。','一支蜡烛烧到一半，{x}靠过来，和你共用一个杯子。','{x}坐在床沿，让你替自己梳头，梳到一半，按住了你的手。','唱片转完了一面，{x}没有起身去翻，只是把你抱得更紧。']},
    play:{name:'胡闹',set:'酒瓶、骰子和一副牌都摆好了，{x}已经在笑了。',acts:['牌翻开了，{x}输了一局，慢吞吞地解下一只袖扣。','骰子滚到床底下，{x}趴下去找，回头冲你眨眼。','{x}抢走你的衬衫，套在自己身上，不肯还。','{x}蒙住你的眼睛，让你猜刚才碰到你的是什么。','枕头大战打到一半，{x}把你压在底下，忽然不笑了。','{x}说输的人要学猫叫，自己输了，却凑到你耳边才肯叫。']},
    bold:{name:'大胆',set:'门一关上，{x}就把钥匙丢到了够不着的地方。',acts:['{x}把丝带递到你手里，伸出了手腕。','冰块沿着锁骨往下滑，{x}一声没吭，指节却发白了。','{x}把你按在墙上，又停住，等你开口。','镜子前，{x}站在你身后，扣住了你的手。','{x}用领带绕过你的后颈，一寸一寸把你拉近。','{x}咬住你的指尖，抬起眼睛，看你敢不敢抽回去。']},
    rain:{name:'雨夜',set:'雨下得很大，{x}的外套湿透了，屋里只有一条干毛巾。',acts:['{x}背过身去，让你替自己擦干后背的雨水。','雷声一响，{x}钻进你怀里，雷停了，也没有出来。','停电了，{x}摸黑找火柴，先摸到的却是你。','{x}换上你的旧毛衣，领口太大，滑下了半边肩膀。','两个人裹着一条毯子听雨，{x}冰凉的脚贴上了你的小腿。']},
    away:{name:'旅途',set:'陌生的城市，陌生的房间，没有人认识你们。',acts:['电梯里只有你们两个人，{x}按亮了最高的那一层。','落地窗外全是灯火，{x}靠着玻璃，朝你招了招手。','{x}假装是第一次见到你，问你一个人来喝酒吗。','行李还没有打开，{x}已经坐在上面，勾住了你的腰带。','浴袍只有一件，{x}说可以轮流穿，也可以都不穿。']},
    again:{name:'重逢',set:'隔了很久才又见面，{x}站在门口，两个人都忘了该先说什么。',acts:['{x}伸手碰了碰你的脸，像在确认是不是真的。','{x}翻出旧照片，看着看着，就靠到了你肩上。','{x}说有一句话欠了你很久，凑到耳边，却只剩下呼吸。','{x}还记得你怕痒的地方，一处也没有忘。','门还没有关上，{x}已经把你抵在了门后。']},
    steal:{name:'偷闲',set:'聚会还没有散，{x}在人群里看了你一眼，先一步上了楼。',acts:['楼下有人在找{x}，{x}捂住你的嘴，自己却在笑。','{x}坐在洗手台上，用脚尖把门带上了。','衣帽间里全是别人的大衣，{x}把你拉进了最里面。','音乐从地板底下传上来，{x}踩着拍子，一步一步退到了床边。','{x}说只有十分钟，然后把你的手表摘下来，扔到了一边。']}
  };
  // 每一幕，对方想要的是其中一种。
  const WAYS={
    soft:{name:'放慢，再轻一点',cue:['{x}的睫毛颤了一下，呼吸又浅又急。','{x}把额头抵在你肩上，小声说：「慢慢来。」'],good:'你慢了下来，{x}整个人都软在了你怀里。'},
    tease:{name:'故意停住，逗一逗',cue:['{x}挑着眉看你，一副你不敢的样子。','{x}忍着笑：「就这样？」'],good:'你偏偏不动了，{x}咬着嘴唇，先认了输。'},
    lead:{name:'靠近，由你来带',cue:['{x}闭上眼睛，把手交到了你手里。','{x}低声说：「今晚听你的。」'],good:'你带着{x}往前走，每一步都先问，每一步都听见了「好」。'}
  };
  const WISHES={
    blind:['蒙住对方的眼睛','蒙眼睛'],mark:['在肩上留一个印子','留印子'],dark:['把灯全关掉','关灯'],ice:['含一块冰，再吻下去','碰冰的'],
    talk:['贴着耳朵说些坏话','说坏话'],button:['一颗一颗解开扣子','慢慢解扣子'],mirror:['带到镜子前面去','照镜子'],song:['放那首老歌，抱着晃','放老歌']
  };
  const ACTS=3,NEED=2;
  const LIMIT='{x}先说好：「今晚别{w}，别的都可以。」',LIKE='{x}忽然说起：「其实我很喜欢{w}。」';
  const ENDS={slow:['长夜','香燃尽了，天还没有亮。{x}说，从来没有人这么有耐心。'],play:['闹到天亮','枕头里的羽毛飞了一屋子，{x}笑到没有力气，才肯安静地吻你。'],bold:['再来一次','钥匙到底也没有去捡。{x}哑着嗓子说：「再来一次。」'],rain:['雨没有停','天亮的时候，雨还在下。{x}听了一会儿，说：「那就再等等。」'],away:['请勿打扰','门把手上的牌子挂到了中午，{x}还没有想起行李放在哪里。'],again:['没有走散','{x}枕着你的手臂，说：「这次别再弄丢了。」'],steal:['最后离场','等你们下楼，聚会早就散了。{x}的扣子扣错了一颗，两个人都没有说。'],near:['慢慢来','有一幕没有接上，{x}却说：「没关系，我们有一整晚。」'],hold:['相拥而眠','{x}枕着你的手臂，话说到一半，就睡着了。'],bye:['留个念想','{x}在门口回过头来：「剩下的，下次再说。」']};
  function show(c,id,mood){
    const seed=seedOf(c,'evening',[id])+':'+mood,sort=(keys,s)=>[...keys].sort((x,y)=>hash(seed+s+x)-hash(seed+s+y)),scenes=sort(MOODS[mood].acts.map((_,i)=>i),'a'),w=sort(Object.keys(WISHES),'w');
    return {limit:w[0],like:w[1],options:sort(w.slice(0,4),'o'),acts:[0,1].map(i=>{const best=at(Object.keys(WAYS),seed+':best:'+i);return {scene:MOODS[mood].acts[scenes[i]],best,cue:at(WAYS[best].cue,seed+':cue:'+i)};})};
  }
  const legal=(s,picks)=>Array.isArray(picks)&&picks.length===ACTS&&picks.slice(0,2).every(k=>Object.hasOwn(WAYS,k))&&s.options.includes(picks[2]);
  const hitsOf=(s,picks)=>s.acts.filter((a,i)=>a.best===picks[i]).length+(picks[2]===s.like?1:0);
  const seen=c=>(Array.isArray(c.r.eveningEnds)?c.r.eveningEnds:[]).filter(k=>Object.hasOwn(ENDS,k));
  function evening(core,c,ids,consent,extra){
    const {mood,picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('今夜剧场只请一位。');
    if(!Object.hasOwn(MOODS,mood))return fail('先挑一种气氛。');
    const s=show(c,id,mood);
    if(!legal(s,picks))return fail('三幕还没有走完。');
    if(!['stay','hold','bye'].includes(end))return fail('请选择今晚怎么结束。');
    if(picks[2]===s.limit){
      if(end!=='bye')return fail('你忘了对方说过的界限，今晚到此为止。');
      return core.act(c,{ids,consent,intimate:false,key:'evening',err:'保存失败，今晚没有生效。',msg:'你停下来，道了歉。'+name(id)+'说：「我说过的。」下一次，要把第一幕的话记住。'});
    }
    const hits=hitsOf(s,picks),got=end!=='stay'?end:hits===ACTS?mood:'near',fresh=!seen(c).includes(got);
    return ending(core,c,'evening',ids,consent,{stay:end==='stay',save:{eveningEnds:[...new Set([...seen(c),got])]}},hits>=NEED,'今晚还差一点，先好好道别吧。',
      '「'+ENDS[got][0]+'」'+fill(ENDS[got][1],name(id)),'「'+ENDS[got][0]+'」'+fill(ENDS[got][1],name(id)),
      ()=>[...(end==='hold'?[bond(c,id,1+hits)+'。']:[]),...(fresh?['新的收场，收集到 '+(seen(c).length+1)+' / '+Object.keys(ENDS).length+' 种。']:[])]);
  }
  const stage=(core,c,play,st)=>st.more?.on?{mount:true,fixed:st.more.ids}:{mount:true,mates:true,pick:1,only:true};
  function panel(core,c,play,st,esc){
    const m=st.more||{},used=c.r.intimateDay===c.day,E=esc,mood=Object.hasOwn(MOODS,m.mood||'')?m.mood:'slow';
    if(!m.on){
      const short=st.ids.length<1?'再选 1 位':'',got=seen(c);
      return core.seg('data-more-set="mood"','今晚的气氛',Object.entries(MOODS).map(([k,x])=>[k,x.name]),mood,esc)+tip(got.length?'收集到的收场 '+got.length+' / '+Object.keys(ENDS).length+'：'+got.map(k=>ENDS[k][0]).join('、'):'三幕连着走，对方说过的话要记住。')+list(btn('start','','拉上窗帘，开场',short||'三幕，随时可以停',Boolean(short)));
    }
    const id=m.ids[0],x=E(name(id)),s=show(c,id,mood),picks=m.picks||[],n=picks.length,quit=btn('stop','','今晚不演了','不受罚，今天还可以重新开始'),head=dots(n,ACTS,'第几幕');
    if(n===ACTS){
      if(picks[2]===s.limit)return head+line(x+'往后退了一步。这是第一幕就说过不要的。')+list(btn('end','bye','停下来，认真道歉','今晚到此为止'));
      const hits=hitsOf(s,picks),ready=hits>=NEED;
      return head+tip('合拍 '+hits+' / '+ACTS+' 幕')+line(ready?x+'的手还扣着你的手，谁也没有去开灯。':'今晚有点对不上，'+x+'却没有急着走。')+
        list((ready?btn('end','stay','留下来，把夜走完',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used):'')+btn('end','hold','抱着睡一会儿','不记经历，关系 +'+(1+hits))+btn('end','bye','谢幕，道晚安','不记经历'));
    }
    if(n===2)return head+tip('第三幕 · 想一想前两幕听到的话')+line(x+'看着你：「接下来，你说了算。」')+list(s.options.map(k=>btn('pick',k,WISHES[k][0])).join('')+quit);
    const a=s.acts[n],open=n?'':(flirtOf?.(id)?line(E(flirtOf(id))):'')+line(E(fill(MOODS[mood].set,name(id))));
    return head+tip((n?'第二幕':'第一幕')+' · '+MOODS[mood].name)+open+line(E(fill(a.scene,name(id))))+line(E(fill(n?LIKE:LIMIT,name(id)).replace('{w}',WISHES[n?s.like:s.limit][1])))+line(E(fill(a.cue,name(id))))+
      list(Object.entries(WAYS).map(([k,w])=>btn('pick',k,w.name)).join('')+quit);
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},mood=Object.hasOwn(MOODS,m.mood||'')?m.mood:'slow',picks=m.picks||[];
    if(key==='start')return {more:{on:true,ids:st.ids,mood,picks:[]},msg:''};
    if(key==='stop')return {more:{mood},msg:'灯亮了。停下来了，没有人受罚。'};
    if(key==='pick'){
      const x=name(m.ids[0]),s=show(c,m.ids[0],mood),i=picks.length;
      const msg=i<2?(s.acts[i].best===v?fill(WAYS[v].good,x):x+'顿了一下，轻轻捏了捏你的手。'):v===s.limit?'':v===s.like?x+'怔住了：「你还记得。」':x+'笑着由你去了。';
      return {more:{...m,picks:[...picks,v]},msg};
    }
    return {ids:m.ids,who:m.ids,extra:{mood,picks,end:v}};
  }
  return Object.freeze({PLAYS,RUN:{evening},ENDS,show,stage,panel,press,continuing:()=>false});
  };
})();
