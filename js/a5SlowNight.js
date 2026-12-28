'use strict';
// A5.179 精油之夜、红绿灯、心跳骰子、七夜情书；A5.180 安全词、共浴。挂在自由场的“慢慢玩”里，人数、年龄、逐人确认和保存都用自由场的 core，文字含蓄。
// 回合由日期和名单算出，结算时按选择重算，页面不能自己报分数。
(() => {
  const N=()=>window.N2,fail=msg=>({ok:false,msg});
  window.A5SlowNight=kit=>{
  const {hash,at,name,seedOf,bond,tired,spend,btn,list,line,tip,ending,night,mates}=kit;
  const PLAYS={
    oil:{name:'精油之夜',note:'挑一种香，按四次，看对方的反应决定轻重'},
    signal:{name:'红绿灯',note:'一点点靠近，绿灯继续，黄灯放慢，红灯马上停'},
    dice:{name:'心跳骰子',note:'两颗骰子掷四轮，照做、换温柔的，或者跳过'},
    letters:{name:'七夜情书',note:'每晚一张纸条，最多七晚，攒够了再见面'},
    safe:{name:'安全词',note:'先说好界限和安全词，再把主导权交出去，听见就停'},
    bath:{name:'共浴',note:'在家放一缸热水，三次之内试出对方喜欢的水温'}
  };
  const fill=(t,x)=>t.replaceAll('{x}',x),face=p=>window.A5Free?.face?.(p)||'';
  const dots=(done,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<done?'is-done':i===done?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';
  const picked=(picks,n,keys)=>Array.isArray(picks)&&picks.length===n&&picks.every(k=>Object.hasOwn(keys,k));
  // 同一轮里按钮的位置每次不同，免得总是第一个对。
  const mixed=(keys,seed)=>[...keys].sort((x,y)=>hash(seed+x)-hash(seed+y));

  /* ---------- 精油之夜 ---------- */
  const SCENTS={
    sandal:{name:'檀香',set:'香气沉下来，屋子像是又暗了一层。'},
    jasmine:{name:'茉莉',set:'花香很淡，要靠近了才闻得到。'},
    orange:{name:'甜橙',set:'像刚剥开一只橙子，指尖都是甜的。'},
    cedar:{name:'雪松',set:'干净的木头味道，像下过雨的山里。'}
  };
  const TOUCH={soft:'再轻一点',firm:'用一点力',hold:'停在这里，不动',ask:'停下来问一句'};
  const CUES=[
    {best:'soft',hint:['{x}的肩膀缩了一下，又慢慢松开。','{x}轻轻吸了口气，皮肤上起了一层细小的颤。','你的指尖刚划过腰侧，{x}就笑着躲了躲。'],good:'你把力道放到最轻，{x}的呼吸跟着慢了下来。'},
    {best:'firm',hint:['{x}把脸埋进枕头，含糊地说：「就是那儿。」','{x}的背绷得很紧，像是攒了一整个星期的累。','{x}往你掌心里靠了靠，像在催你。'],good:'掌根推过去，{x}长长地叹了一声，整个人都软了。'},
    {best:'hold',hint:['{x}忽然握住你的手腕，按在自己心口上。','{x}闭着眼睛，轻声说：「别走。」','手停在后腰，{x}没有说话，心跳却很快。'],good:'你没有动，两个人的体温慢慢变成了一样。'},
    {best:'ask',hint:['{x}侧过头来，像是有话要说。','{x}抿着嘴，手指抓着床单的一角。','你碰到一处旧疤，{x}安静了下来。'],good:'「这里可以吗？」{x}看了你一会儿，点点头，把你的手拉了回去。'}
  ];
  const OIL_NEED=3;
  const favorite=id=>at(Object.keys(SCENTS),'scent:'+id);
  const oilRounds=(c,id)=>{const seed=seedOf(c,'oil',[id]);return [0,1,2,3].map(i=>{const m=at(CUES,seed+':cue:'+i);return {best:m.best,good:m.good,hint:at(m.hint,seed+':hint:'+i)};});};
  const oilScore=(c,id,scent,picks)=>picks.filter((k,i)=>k===oilRounds(c,id)[i].best).length+(favorite(id)===scent?1:0);
  const known=c=>c.r.scents&&typeof c.r.scents==='object'&&!Array.isArray(c.r.scents)?c.r.scents:{};
  const knows=(c,id)=>Object.hasOwn(known(c),id)&&Object.hasOwn(SCENTS,known(c)[id])?known(c)[id]:'';
  function oil(core,c,ids,consent,extra){
    const {picks,scent,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('精油之夜只请一位。');
    if(!Object.hasOwn(SCENTS,scent))return fail('先挑一种香。');
    if(!picked(picks,4,TOUCH))return fail('还没有按完。');
    if(!['stay','sleep','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const score=oilScore(c,id,scent,picks),match=favorite(id)===scent;
    if(end!=='bye'&&score<OIL_NEED)return fail('今晚还没有放松下来，先到这里吧。');
    const scents=match?Object.fromEntries([...Object.entries(known(c)).filter(([k])=>k!==id),[id,scent]].slice(-60)):known(c);
    return ending(core,c,'oil',ids,consent,{stay:end==='stay',save:{scents}},score>=OIL_NEED,'今晚还没有放松下来，先到这里吧。',
      '{x}转过身来，把你也拉进了那片香气里。你们重新问过彼此，然后谁也没有再说话。'.replace('{x}',name(id)),
      end==='sleep'?name(id)+'枕着你的手臂睡着了，香一直燃到后半夜。':'你替'+name(id)+'盖好毯子，把灯留了一盏。',
      ()=>[...(end==='sleep'?[bond(c,id,2)+'。']:[]),...(match&&!knows(c,id)?['你记住了，'+name(id)+'最喜欢'+SCENTS[scent].name+'。']:[])]);
  }

  /* ---------- 红绿灯 ---------- */
  const LIGHTS={green:'绿灯 · 再近一点',yellow:'黄灯 · 慢下来',red:'红灯 · 马上停'};
  const STEPS=['指尖碰到指尖','额头抵着额头','手放在腰上','嘴唇停在耳边','解开第一颗扣子'];
  const SIGNS=[
    {best:'green',hint:['{x}看着你的眼睛，往前挪了半步。','{x}勾住你的手指，没有松开。','{x}小声说：「你怎么停了？」'],good:'{x}笑了，呼吸落在你的颈边。'},
    {best:'green',hint:['{x}闭上眼睛，把下巴抬了起来。','{x}的手顺着你的背慢慢收紧。','{x}说：「我在等你。」'],good:'两个人之间的那点距离，一下子就没有了。'},
    {best:'yellow',hint:['{x}屏住了呼吸，脸红得厉害。','{x}说：「等一下……慢一点。」','{x}笑着按住你的手，没有推开，也没有放行。'],good:'你慢了下来。{x}靠在你肩上，心跳一点点平了。'},
    {best:'red',hint:['{x}摇了摇头，往后退了一步。','{x}的身子忽然僵住，移开了视线。','{x}说：「这个今天不要。」'],good:'你立刻停下，退开半步。{x}松了口气，主动牵住了你的手。'}
  ];
  const ROLES={lead:'我来靠近，看对方的灯',follow:'对方来靠近，我来亮灯'},SIGNAL_NEED=4;
  const signalRounds=(c,id)=>{const seed=seedOf(c,'signal',[id]);return STEPS.map((step,i)=>{const m=at(SIGNS,seed+':sign:'+i);return {step,best:m.best,good:m.good,hint:at(m.hint,seed+':hint:'+i)};});};
  // 闯了红灯，当场结束；自己亮了红灯，今晚就不再继续。
  const ranRed=(rs,role,picks)=>role==='lead'&&picks.some((k,i)=>rs[i].best==='red'&&k!=='red');
  const ownRed=(role,picks)=>role==='follow'&&picks.includes('red');
  const signalOver=(rs,role,picks)=>picks.length===STEPS.length||ranRed(rs,role,picks)||ownRed(role,picks);
  const signalReady=(rs,role,picks)=>!ranRed(rs,role,picks)&&!ownRed(role,picks)&&picks.length===STEPS.length&&(role==='follow'||picks.filter((k,i)=>k===rs[i].best).length>=SIGNAL_NEED);
  function signal(core,c,ids,consent,extra){
    const {picks,role,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('红绿灯只请一位。');
    if(!Object.hasOwn(ROLES,role))return fail('先说好谁来靠近。');
    const rs=signalRounds(c,id);
    if(!Array.isArray(picks)||!picks.length||picks.length>STEPS.length||picks.some(k=>!Object.hasOwn(LIGHTS,k))||!signalOver(rs,role,picks))return fail('还没有玩完。');
    if(!['stay','hold','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const bad=ranRed(rs,role,picks),ready=signalReady(rs,role,picks);
    if(bad){
      if(end!=='bye')return fail('你闯了红灯，今晚到此为止。');
      return core.act(c,{ids,consent,intimate:false,key:'signal',err:'保存失败，今晚没有生效。',msg:'你道了歉，送'+name(id)+'回家。下一次，看到红灯要马上停。'});
    }
    return ending(core,c,'signal',ids,consent,{stay:end==='stay'},ready,'信号还没有对上，今晚先到这里。',
      '最后一盏灯是绿的。'+name(id)+'又问了一遍，你也又答了一遍，然后屋里就只剩下了那点光。',
      ownRed(role,picks)?'你说了停，'+name(id)+'就停了，倒了杯温水坐在你旁边。':end==='hold'?'你们没有再往前，只是抱了很久。':'灯都熄了，两个人笑着道了晚安。',
      ()=>end==='hold'?[bond(c,id,2)+'。']:[]);
  }

  /* ---------- 心跳骰子 ---------- */
  const ACTS=[['在{p}说一句悄悄话','在{p}写一个字，让对方猜'],['在{p}落一个吻','在{p}轻轻吹一口气'],['从背后抱住对方，在{p}停三秒','牵住手，数十下心跳'],['用一块冰碰一下{p}','用羽毛碰一下{p}'],['蒙着眼找到对方的{p}','让对方牵着你的手，碰一下{p}'],['隔着一层薄纱，吻一下{p}','摸一摸{p}，马上把手收回来']];
  const PLACES=['耳边','锁骨','手腕内侧','后颈','指尖','肩头'];
  const MOODS=[
    {best:'full',hint:['{x}把杯子一放：「愿赌服输。」','{x}已经坐到了你旁边，挑着眉等你。','{x}盯着骰子笑，脸有点红，却没有躲。']},
    {best:'soft',hint:['{x}捂着脸：「能不能……换个轻一点的？」','{x}看看骰子，又看看你，声音小了一半。','{x}伸出一根手指晃了晃，像在讨价还价。']},
    {best:'skip',hint:['{x}把骰子推了回来，笑着摇头。','{x}往沙发里缩了缩，抱住了靠垫。','{x}说这一轮想先喝口水。']}
  ];
  const CHOICES={full:'照着骰子来',soft:'换个温柔的',skip:'跳过这一轮'},DICE_NEED=3;
  const diceRounds=(c,ids)=>{const seed=seedOf(c,'dice',ids);return [0,1,2,3].map(i=>{const x=at(ids,seed+':who:'+i),m=at(MOODS,seed+':mood:'+i),a=at(ACTS,seed+':act:'+i),p=at(PLACES,seed+':place:'+i);return {x,best:m.best,hint:at(m.hint,seed+':hint:'+i),full:a[0].replaceAll('{p}',p),soft:a[1].replaceAll('{p}',p)};});};
  const diceSay=(r,k)=>k!==r.best?name(r.x)+'愣了一下，笑着说下一轮再算。':k==='full'?name(r.x)+'一下子不说话了，耳朵红到了脖子。':k==='soft'?name(r.x)+'小声说：「这个好。」':'骰子收了回来，'+name(r.x)+'冲你举了举杯。';
  function dice(core,c,ids,consent,extra){
    const {picks,end}=extra;
    if(!ids.length)return fail('至少请一位客人。');
    if(!picked(picks,4,CHOICES))return fail('四轮还没掷完。');
    if(!['stay','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const hits=picks.filter((k,i)=>k===diceRounds(c,ids)[i].best).length;
    return ending(core,c,'dice',ids,consent,{stay:end==='stay'},hits>=DICE_NEED,'大家还有点放不开，今晚先到这里。',
      '骰子滚到了床底下，没有人去捡。每个人都重新点了头，灯才关上。','骰子收进盒子，有人说下次要换一副新的。');
  }

  /* ---------- 七夜情书 ---------- */
  const TONES={tease:'写一句撩人的',sweet:'写一句心里话',blank:'只写半句，留白'};
  const NOTES=[
    {best:'tease',hint:['{x}今天换了香水，出门前回头看了你一眼。','{x}发来一句：「今晚早点睡，别想我。」','{x}在饭桌下，用脚尖碰了碰你。'],good:'{x}回了一个字：「坏。」后面跟着三个感叹号。'},
    {best:'sweet',hint:['{x}今天很累，晚饭只吃了几口。','{x}翻着你们以前的照片，半天没有说话。','{x}说今天路过了你们第一次见面的地方。'],good:'{x}把纸条折成很小的一块，放进了贴身的口袋。'},
    {best:'blank',hint:['{x}问你在写什么，伸手要抢。','{x}说最讨厌别人话说一半。','{x}昨晚把上一张纸条看了三遍。'],good:'{x}追问了一整晚后半句是什么，你就是不说。'}
  ];
  const LINES={tease:['「昨晚梦见你了，内容不方便写在这里。」','「你今天那件衣服，我一直在想怎么解。」','「把灯留着，我想看清楚你。」'],sweet:['「和你在一起的日子，我都舍不得过太快。」','「你不用很好，你在就好。」','「谢谢你，又陪了我一天。」'],blank:['「等见了面，我想……」','「其实那天晚上，我差一点就……」','「你知道我最喜欢你哪里吗？是……」']};
  const FULL=7,CLOSE=6,MIN=3,KEEP=14;
  const lettersOf=c=>{const r=c.r.letters;return r&&typeof r==='object'&&typeof r.peer==='string'&&['from','last','heat','nights'].every(k=>Number.isSafeInteger(r[k]))&&r.nights>=1&&r.nights<=FULL&&r.heat>=0&&r.heat<=FULL*2&&c.day-r.from<=KEEP?r:null;};
  const pen=(core,c)=>{const r=lettersOf(c);return r?mates(core,c).find(p=>p.id===r.peer)||null:null;};
  const noteOf=(c,id)=>{const seed=seedOf(c,'letters',[id]),m=at(NOTES,seed+':note');return {best:m.best,good:m.good,hint:at(m.hint,seed+':hint'),line:k=>at(LINES[k],seed+':line:'+k)};};
  function letters(core,c,ids,consent,extra){
    const err='保存失败，纸条还在你手里。',r=lettersOf(c);
    if(extra.step==='drop')return r?window.M3VenueInvites.saveAction(c.e,()=>{core.savePlay(c,'lettersDrop',{letters:null});return {ok:true,msg:'纸条都收进了抽屉。什么时候想写，再重新开始。'};},err):fail('还没有写过纸条。');
    if(extra.step==='meet'){
      const p=pen(core,c);if(!p)return fail('对方现在不方便见面。');
      if(r.nights<MIN)return fail('至少写满 '+MIN+' 晚再见面。');
      const close=extra.close===true;if(close&&r.heat<CLOSE)return fail('心跳还不够快，先好好抱一下。');
      const full=r.nights===FULL,total=(Number(c.r.lettersTotal)||0)+1;let note='';
      return core.act(c,{ids:[p.id],consent,intimate:close,settle:close,key:'lettersMeet',ask:'见了面，也要两个人重新确认。',save:{letters:null,lettersTotal:total},err,
        apply:()=>{note=bond(c,p.id,Math.min(8,2+Math.floor(r.heat/2)));},
        msg:()=>(close?p.name+'把'+r.nights+'张纸条一张张摆在床头，让你把没写完的那半句，亲口念完。后来，纸条落了一地。'+(night?.scene(c.day,'letters',[p.id])||''):'你们把'+r.nights+'张纸条从头念了一遍，念到一半就抱在了一起。')+(full?' 七晚一晚不少，'+p.name+'说要把它们订成一本。':'')+' '+note+'。'});
    }
    if(c.e.state.period!==2)return fail('晚上再写，纸条要压在枕头底下。');
    if(c.r.lettersDay===c.day)return fail('今晚已经写过了，明晚再写。');
    if(r&&r.nights>=FULL)return fail('七晚都写满了，该见面了。');
    const peer=r?r.peer:extra.peer,p=mates(core,c).find(x=>x.id===peer);
    if(!p)return fail('情书只写给现任伴侣或私密伴侣。');
    if(!Object.hasOwn(TONES,extra.tone))return fail('先想好写什么。');
    const x=noteOf(c,p.id),hit=x.best===extra.tone,next={peer:p.id,from:r?r.from:c.day,last:c.day,heat:(r?r.heat:0)+(hit?2:1),nights:(r?r.nights:0)+1};
    return core.act(c,{ids:[p.id],consent,intimate:false,key:'lettersDay',save:{letters:next},err,
      msg:'你写道：'+x.line(extra.tone)+' '+(hit?fill(x.good,p.name):p.name+'看完笑了笑，把纸条压在了枕头底下。')+' 心跳 +'+(hit?2:1)+'。'});
  }

  /* ---------- 安全词 ---------- */
  // 两个人都点头的才会出现；对方说出安全词，只有“马上停”是对的。
  const KINDS={
    blindfold:{name:'蒙上眼睛',lines:['丝巾绕过{x}的眼睛，在脑后打了一个松松的结。','{x}看不见你，只好顺着你的声音转过头来。']},
    ribbon:{name:'系住手腕',lines:['缎带在{x}的手腕上绕了两圈，一拉就能松开。','{x}试着动了动手指，没有要你解开。']},
    ice:{name:'冰块',lines:['冰块沿着{x}的锁骨慢慢化开。','一滴凉水落在{x}的背上，屋里静得听得见呼吸。']},
    voice:{name:'听口令',lines:['你说「别动」，{x}真的就没有再动。','你压低声音，叫了一遍{x}的名字。']},
    feather:{name:'羽毛',lines:['羽毛从{x}的脚踝一路往上，走得很慢。','羽毛停在{x}的腰侧，迟迟没有落下去。']}
  };
  const WORDS={maple:'枫叶',tram:'末班车',lemon:'柠檬'},MOVES={on:'继续',slow:'慢一点',stop:'马上停，解开'};
  const FEEL=[
    {best:'on',hint:['{x}咬着嘴唇点了点头。','{x}说：「我还要。」','{x}的呼吸乱了，却往你这边靠。'],good:'{x}低低地应了一声。'},
    {best:'slow',hint:['{x}轻轻抖了一下，说：「等等，让我缓一缓。」','{x}攥紧了床单，笑着喘气。'],good:'你停了几秒，等{x}先动，才又靠过去。'},
    {best:'stop',hint:['{x}说：「{w}。」'],good:'你立刻停下，解开一切，把{x}裹进毯子里。{x}说：「谢谢你听见了。」'}
  ];
  const CARES={hug:'抱着，不说话',water:'倒杯温水，揉揉手腕',talk:'聊聊刚才喜欢哪一段'},SAFE_NEED=3;
  const agreed=(c,id,mine)=>mine.filter(k=>hash('safe:'+id+':'+k)%4!==0);
  const safeRounds=(c,id,mine,word)=>{const seed=seedOf(c,'safe',[id]),kinds=agreed(c,id,mine);return kinds.length?[0,1,2,3].map(i=>{const k=kinds[(i+hash(seed))%kinds.length],m=at(FEEL,seed+':feel:'+i);return {kind:k,best:m.best,good:m.good,hint:at(KINDS[k].lines,seed+':line:'+i)+at(m.hint,seed+':hint:'+i).replace('{w}',WORDS[word]||'')};}):[];};
  const care=(c,id)=>at(Object.keys(CARES),'care:'+id);
  // 听见安全词就停：停得对，照顾之后可以好好抱着睡；没有停，当场结束。
  const deaf=(rs,picks)=>picks.some((k,i)=>rs[i].best==='stop'&&k!=='stop');
  const halted=picks=>picks.at(-1)==='stop';
  const safeOver=(rs,picks)=>picks.length===rs.length||halted(picks)||deaf(rs,picks);
  const safeReady=(rs,picks)=>picks.length===rs.length&&!halted(picks)&&!deaf(rs,picks)&&picks.filter((k,i)=>k===rs[i].best).length>=SAFE_NEED;
  const goodKinds=mine=>Array.isArray(mine)&&mine.length>=2&&mine.length<=3&&new Set(mine).size===mine.length&&mine.every(k=>Object.hasOwn(KINDS,k));
  function safe(core,c,ids,consent,extra){
    const {picks,kinds,word,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('安全词只请一位。');
    if(!goodKinds(kinds)||!Object.hasOwn(WORDS,word))return fail('先选两到三样，再约好安全词。');
    const rs=safeRounds(c,id,kinds,word);
    if(!rs.length)return fail('这几样对方都不想要，换几样再问。');
    if(!Array.isArray(picks)||!picks.length||picks.length>rs.length||picks.some(k=>!Object.hasOwn(MOVES,k))||picks.slice(0,-1).includes('stop')||!safeOver(rs,picks))return fail('还没有结束。');
    if(deaf(rs,picks)){
      if(end!=='bye')return fail('对方说了安全词，你没有停。今晚到此为止。');
      return core.act(c,{ids,consent,intimate:false,key:'safe',err:'保存失败，今晚没有生效。',msg:'你解开缎带，认真道了歉。'+name(id)+'说，下次再听不见，就没有下次了。'});
    }
    const [how,after]=String(end).split(':');
    if(!['stay','rest'].includes(how)||!Object.hasOwn(CARES,after))return fail('结束之后，先照顾好对方。');
    const right=care(c,id)===after;
    return ending(core,c,'safe',ids,consent,{stay:how==='stay'},safeReady(rs,picks),'今晚还差一点默契，先好好照顾对方。',
      '缎带散在枕边。'+name(id)+'又说了一遍愿意，这一次没有用到安全词。',halted(picks)?'你停得很快。'+name(id)+'靠在你怀里，慢慢缓了过来。':'东西都收好了，两个人裹着同一条毯子。',
      ()=>['之后，'+CARES[after]+'。'+(right?name(id)+'说，这样最好。':'')+bond(c,id,right?3:1)+'。']);
  }

  /* ---------- 共浴 ---------- */
  const TEMPS=['微凉','温的','刚好暖','热一点','烫到发红'],TRIES=3;
  const warmth=(c,id)=>hash(seedOf(c,'bath',[id])+':t')%TEMPS.length;
  const bathDone=(c,id,picks)=>picks.length===TRIES||picks.at(-1)===warmth(c,id);
  function bath(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('浴缸只坐得下两个人。');
    if(!core.home(c))return fail('需要一处自己的住所。');
    if(!Array.isArray(picks)||!picks.length||picks.length>TRIES||picks.some(k=>!Number.isInteger(k)||k<0||k>=TEMPS.length)||picks.slice(0,-1).includes(warmth(c,id))||!bathDone(c,id,picks))return fail('水温还没调好。');
    if(!['stay','wash','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const ready=picks.at(-1)===warmth(c,id);
    if(end!=='bye'&&!ready)return fail('水都凉了，今晚先算了吧。');
    return ending(core,c,'bath',ids,consent,{stay:end==='stay'},ready,'水都凉了，今晚先算了吧。',
      '水漫过缸沿，流了一地。'+name(id)+'靠过来问你愿不愿意，你点了头，谁也没有去管那条湿透的毛巾。',
      end==='wash'?'你替'+name(id)+'洗了头发，泡沫沾到了鼻尖上。':'两个人裹着浴巾打了个喷嚏，笑着去煮姜茶。',()=>end==='wash'?[bond(c,id,2)+'。']:[]);
  }

  const RUN={oil,signal,dice,letters,safe,bath};
  function stage(core,c,play,st){
    const m=st.more||{};
    if(play==='bath'&&!core.home(c))return {why:'需要一处自己的住所'};
    if(play!=='letters')return m.on?{mount:true,fixed:m.ids}:{mount:true,mates:true,pick:1,only:play!=='dice'};
    const r=lettersOf(c),p=pen(core,c);
    if(r)return p?{mount:true,going:true,text:'写给'+p.name+'的第 '+r.nights+' / '+FULL+' 张，心跳 '+r.heat+'。第 '+(r.from+KEEP)+' 天前见面。',fixed:[p.id]}:{mount:true,text:'对方现在不方便，纸条先替你留着。'};
    return mates(core,c).length?{mount:true}:{why:'需要年满 18 岁的现任伴侣或私密伴侣'};
  }
  const bar=(label,value,max)=>{const pct=Math.min(100,Math.round(value*100/max));return '<div class="a5m-prog" style="margin:6px 0"><div class="a5m-prog-head"><span>'+label+'</span><strong>'+pct+'%</strong></div><i role="presentation"><b style="width:'+pct+'%"></b></i></div>';};
  function panel(core,c,play,st,esc){
    const m=st.more||{},used=c.r.intimateDay===c.day,ids=m.ids||[],picks=m.picks||[],n=picks.length,E=esc;
    const stayBtn=(title,ready)=>ready?btn('end','stay',title,used?'今天的亲密结算已经用过':'每个人再确认一次，每人经历 +1',used):'';
    if(play==='letters'){
      const r=lettersOf(c),p=pen(core,c),total=Number(c.r.lettersTotal)||0;
      if(r&&!p)return list(btn('drop','','收起这些纸条','没有人受罚'));
      const rows=mates(core,c),to=p||rows.find(x=>x.id===m.peer)||rows[0],wrote=c.r.lettersDay===c.day,x=noteOf(c,to.id);
      const head=r?bar('心跳 '+r.heat+' / '+CLOSE+'（满 '+CLOSE+' 见面时多一个选择）',r.heat,CLOSE)+dots(r.nights,FULL,'七夜进度'):(total?tip('一起写完过 '+total+' 次。'):'')+(rows.length>1?core.seg('data-more-set="peer"','写给谁',rows.map(q=>[q.id,q.name,'',face(q)]),to.id,esc):tip('写给'+E(to.name)+'。'));
      const meet=r&&r.nights>=MIN?(r.heat>=CLOSE?btn('meet','close','见面，把没写完的念完',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used):'')+btn('meet','hug','见面，好好抱一下','关系 +'+Math.min(8,2+Math.floor(r.heat/2))):'';
      const drop=r?btn('drop','','收起这些纸条','没有人受罚'):'';
      if(r&&r.nights>=FULL)return head+line('七张纸条都写满了。'+E(to.name)+'问你，什么时候见面。')+list(meet+drop);
      if(wrote)return head+line('今晚的纸条已经压在枕头底下了。')+list(meet+drop);
      if(c.e.state.period!==2)return head+line('白天先各忙各的，晚上再写。')+list(meet+drop);
      return head+line(E(fill(x.hint,to.name)))+list(mixed(Object.keys(TONES),seedOf(c,'letters',[to.id])).map(k=>btn('write',k,TONES[k],x.line(k))).join('')+meet+drop);
    }
    if(!m.on){
      const short=st.ids.length<1?'再选 1 位':'',start=(title,note)=>list(btn('start','',title,short||note,Boolean(short)));
      if(play==='bath')return tip('浴缸只坐得下两个人。')+start('放水','三次机会，听对方说烫还是凉');
      if(play==='safe'){
        const mine=(m.mine||[]).filter(k=>KINDS[k]),word=WORDS[m.word]?m.word:'maple',lack=mine.length<2?'再选 '+(2-mine.length)+' 样':'';
        return '<h4>想试哪几样 · '+mine.length+' / 3</h4><div class="a5-free-guests">'+Object.entries(KINDS).map(([k,x])=>'<label class="county-opt"><input type="checkbox" data-more-mine="'+k+'" '+(mine.includes(k)?'checked':'')+' '+(mine.length>=3&&!mine.includes(k)?'disabled':'')+'><span>'+x.name+'</span></label>').join('')+'</div>'+core.seg('data-more-set="word"','约好安全词',Object.entries(WORDS),word,esc)+tip('对方会去掉不想要的。听见安全词，马上停。')+list(btn('start','','都说好了，开始',short||lack||'四段，随时可以停',Boolean(short||lack)));
      }
      if(play==='dice')return start('掷第一把','四轮，谁都可以跳过');
      if(play==='signal')return core.seg('data-more-set="role"','谁来靠近',Object.entries(ROLES),ROLES[m.role]?m.role:'lead',esc)+tip('看对方的样子亮灯。闯了红灯，今晚马上结束。')+start('面对面坐好，开始','五步，每一步都可以停');
      const scent=SCENTS[m.scent]?m.scent:'sandal',mem=st.ids[0]?knows(c,st.ids[0]):'';
      return core.seg('data-more-set="scent"','今晚点哪种香',Object.entries(SCENTS).map(([k,x])=>[k,x.name]),scent,esc)+line(SCENTS[scent].set)+(mem?tip('你记得'+E(name(st.ids[0]))+'最喜欢'+SCENTS[mem].name+'。'):'')+start('搓热手心，开始','按四次，看对方的反应');
    }
    if(play==='bath'){
      const x=E(name(ids[0])),want=warmth(c,ids[0]),last=picks.at(-1),ready=last===want;
      if(n&&bathDone(c,ids[0],picks))return dots(n,TRIES,'水温进度')+line(ready?x+'滑进水里，舒服地叹了口气，给你让出一半位置。':'试来试去，水都凉了。')+list(stayBtn('锁上门，水还热着',ready)+(ready?btn('end','wash','替对方洗头发','不记经历，关系 +2'):'')+btn('end','bye','擦干，去煮姜茶','不记经历'));
      return dots(n,TRIES,'水温进度')+line(n?x+(last>want?'缩回脚尖：「烫，再凉一点。」':'抱着胳膊：「凉，再热一点。」'):x+'坐在缸沿上，等你把水调好。')+list(TEMPS.map((t,i)=>btn('pick',i,t,'',picks.includes(i))).join('')+btn('stop','','不泡了','不受罚，今天还可以重新开始'));
    }
    if(play==='safe'){
      const rs=safeRounds(c,ids[0],m.mine,m.word),x=E(name(ids[0])),cut=m.mine.filter(k=>!agreed(c,ids[0],m.mine).includes(k)).map(k=>KINDS[k].name).join('、');
      if(!rs.length)return line(x+'看完摇了摇头：「这几样都不要，换别的好不好？」')+list(btn('stop','','换几样再问','没有人受罚'));
      if(n&&safeOver(rs,picks)){
        if(deaf(rs,picks))return dots(n,4,'安全词进度')+line(x+'说了安全词，你却没有停。')+list(btn('end','bye','解开，认真道歉','今晚到此为止'));
        const ready=safeReady(rs,picks);
        return dots(n,4,'安全词进度')+line(halted(picks)?'一切都停了下来。先照顾好'+x+'。':ready?x+'摘下丝巾，眼睛亮亮的。先照顾好对方，再决定要不要留下。':'今晚还差一点默契。先照顾好'+x+'。')+(ready?'<h4>留下来</h4>'+list(Object.entries(CARES).map(([k,v])=>btn('end','stay:'+k,v,used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)).join('')):'')+'<h4>今晚到这里</h4>'+list(Object.entries(CARES).map(([k,v])=>btn('end','rest:'+k,v,'不记经历')).join(''));
      }
      return (cut?tip(x+'不想要：'+cut+'。已经拿走了。'):'')+dots(n,4,'安全词进度')+tip('第 '+(n+1)+' / 4 段 · '+KINDS[rs[n].kind].name+' · 安全词「'+WORDS[m.word]+'」')+line(E(fill(rs[n].hint,name(ids[0]))))+list(Object.entries(MOVES).map(([k,v])=>btn('pick',k,v)).join(''));
    }
    if(play==='oil'){
      const rs=oilRounds(c,ids[0]);
      if(n===4){
        const score=oilScore(c,ids[0],m.scent,picks),ready=score>=OIL_NEED;
        return dots(4,4,'按摩进度')+tip('放松 '+score+' / 5'+(favorite(ids[0])===m.scent?' · 正好是对方喜欢的香':''))+line(ready?E(name(ids[0]))+'翻过身来看着你，眼睛里有一点光。':E(name(ids[0]))+'说有点痒，两个人笑成一团，今晚就算练手。')+
          list(stayBtn('留下来，不只是按摩',ready)+(ready?btn('end','sleep','抱着睡一会儿','不记经历，关系 +2'):'')+btn('end','bye','盖好毯子，道晚安','不记经历'));
      }
      return dots(n,4,'按摩进度')+tip(SCENTS[m.scent].name+' · 第 '+(n+1)+' / 4 次')+line(E(fill(rs[n].hint,name(ids[0]))))+list(mixed(Object.keys(TOUCH),seedOf(c,'oil',ids)+n).map(k=>btn('pick',k,TOUCH[k])).join('')+btn('stop','','不按了','不受罚，今天还可以重新开始'));
    }
    if(play==='signal'){
      const rs=signalRounds(c,ids[0]),role=m.role,x=E(name(ids[0]));
      if(n&&signalOver(rs,role,picks)){
        if(ranRed(rs,role,picks))return dots(n,5,'靠近进度')+line(x+'说了停，你却没有停。气氛一下子冷了。')+list(btn('end','bye','道歉，送对方回家','今晚到此为止'));
        const ready=signalReady(rs,role,picks),red=ownRed(role,picks);
        return dots(n,5,'靠近进度')+(role==='lead'?tip('看对了 '+picks.filter((k,i)=>k===rs[i].best).length+' / 5 盏灯'):'')+line(red?'你亮了红灯，'+x+'马上停下来，问你要不要喝点水。':ready?'两个人离得很近，谁也没有退开。':'灯亮得有点乱，两个人都笑了。')+
          list(stayBtn('绿灯，留下来',ready)+btn('end','hold','就这样抱一会儿','不记经历，关系 +2')+btn('end','bye','关灯，道晚安','不记经历'));
      }
      const r=rs[n];
      return dots(n,5,'靠近进度')+tip('第 '+(n+1)+' / 5 步 · '+r.step)+line(role==='lead'?E(fill(r.hint,name(ids[0]))):x+'停在这一步，等你亮灯。')+list(Object.entries(LIGHTS).map(([k,v])=>btn('pick',k,v)).join('')+btn('stop','','不玩了','不受罚，今天还可以重新开始'));
    }
    const rs=diceRounds(c,ids);
    if(n===4){const hits=picks.filter((k,i)=>k===rs[i].best).length,ready=hits>=DICE_NEED;return dots(4,4,'骰子进度')+tip('合拍 '+hits+' / 4 轮')+line(ready?'骰子停了，没有人说要回家。':'笑归笑，今晚也差不多了。')+list(stayBtn('把骰子收起来，都留下',ready)+btn('end','bye','收骰子，道晚安','不记经历'));}
    const r=rs[n];
    return dots(n,4,'骰子进度')+tip('第 '+(n+1)+' / 4 轮 · 轮到'+E(name(r.x)))+line(E(fill(r.hint,name(r.x))))+list(btn('pick','full',CHOICES.full,r.full)+btn('pick','soft',CHOICES.soft,r.soft)+btn('pick','skip',CHOICES.skip,'谁都可以跳过')+btn('stop','','不玩了','不受罚，今天还可以重新开始'));
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},go=(more,msg='')=>({more:{...m,...more},msg}),picks=m.picks||[];
    if(play==='letters'){
      const r=lettersOf(c),rows=mates(core,c),peer=r?r.peer:(rows.find(x=>x.id===m.peer)||rows[0])?.id;
      if(key==='drop')return {ids:[],who:[],extra:{step:'drop'}};
      if(key==='meet')return {ids:[],who:[peer],extra:{step:'meet',close:v==='close'}};
      return {ids:[],who:[peer],extra:{peer,tone:v}};
    }
    if(key==='start')return {more:{on:true,ids:st.ids,picks:[],scent:SCENTS[m.scent]?m.scent:'sandal',role:ROLES[m.role]?m.role:'lead',mine:(m.mine||[]).filter(k=>KINDS[k]),word:WORDS[m.word]?m.word:'maple'},msg:''};
    if(key==='stop')return {more:{scent:m.scent,role:m.role,mine:m.mine,word:m.word},msg:'停下来了，没有人受罚。'};
    if(key==='pick'){
      const next=go({picks:[...picks,play==='bath'?Number(v):v]}),i=picks.length,x=name(m.ids[0]);
      if(play==='dice')next.msg=diceSay(diceRounds(c,m.ids)[i],v);
      else if(play==='bath')next.msg='';
      else if(play==='safe'){const r=safeRounds(c,m.ids[0],m.mine,m.word)[i];next.msg=v===r.best?fill(r.good,x):v==='stop'?'你先停了下来。'+x+'说没关系，停下也很好。':r.best==='stop'?x+'又说了一遍安全词。':x+'轻轻捏了捏你的手，提醒你看着点。';}
      else if(play==='oil'){const r=oilRounds(c,m.ids[0])[i];next.msg=v===r.best?fill(r.good,x):x+'动了动，好像不是这个意思。';}
      else if(m.role==='follow')next.msg=v==='green'?x+'又靠近了一点，轻声问你好不好。':v==='yellow'?x+'放慢下来，等着你。':x+'马上停下，退开了半步。';
      else {const r=signalRounds(c,m.ids[0])[i];next.msg=v===r.best?fill(r.good,x):r.best==='red'?x+'推开了你的手。':x+'歪着头看你，好像在说：你看错灯了。';}
      return next;
    }
    return {ids:m.ids,who:m.ids,extra:{picks,scent:m.scent,role:m.role,kinds:m.mine,word:m.word,end:v}};
  }
  // 只在今天真有事可做时提示“继续”。
  function continuing(core,c,id){
    if(id!=='letters')return false;
    const r=lettersOf(c);return Boolean(r&&pen(core,c)&&(r.nights>=FULL||c.r.lettersDay!==c.day));
  }
  return Object.freeze({PLAYS,RUN,SCENTS,favorite,oilRounds,signalRounds,diceRounds,noteOf,KINDS,agreed,safeRounds,care,warmth,stage,panel,press,continuing});
  };
})();
