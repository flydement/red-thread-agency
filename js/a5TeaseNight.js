'use strict';
// A5.184 藏起来的吻、心动拍卖、翻牌配对。挂在自由场的“慢慢玩”里，人数、年龄、逐人确认和保存都用自由场的 core，文字含蓄。
// 藏的地方、出价和牌面都由日期和名单算出，结算时按选择重算，页面不能自己报分数。
(() => {
  const fail=msg=>({ok:false,msg});
  window.A5TeaseNight=kit=>{
  const {hash,at,name,seedOf,bond,btn,list,line,tip,ending}=kit;
  const PLAYS={
    trail:{name:'藏起来的吻',note:'对方心里选了一个地方，你一个吻一个吻地找'},
    auction:{name:'心动拍卖',note:'十枚筹码，三件拍品，看表情决定出多少'},
    pairs:{name:'翻牌配对',note:'八张牌，四对，翻中一对就照做'}
  };
  const fill=(t,x)=>t.replaceAll('{x}',x);
  const dots=(done,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<done?'is-done':i===done?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';
  const whole=(k,max)=>Number.isInteger(k)&&k>=0&&k<max;

  /* ---------- 藏起来的吻 ---------- */
  // 三行三列，挨着的地方算近。
  const SPOTS=['左耳后','后颈','右耳后','左肩','锁骨','右肩','左手腕','腰窝','右手腕'],TRIES=4;
  const hidden=(c,id)=>hash(seedOf(c,'trail',[id])+':spot')%SPOTS.length;
  const far=(a,b)=>Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3));
  const WARM=['就是这里','很烫','有点热','凉'],warmOf=d=>WARM[Math.min(d,3)];
  const TRAIL=['{x}倒吸了一口气，抓住了你的肩膀：「……找到了。」','{x}的呼吸顿了一下，咬着嘴唇不肯说话。','{x}笑着摇头，耳朵却有点红。','{x}懒洋洋地说：「离得远着呢。」'];
  const trailDone=(c,id,picks)=>picks.length===TRIES||picks.at(-1)===hidden(c,id);
  function trail(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('藏起来的吻只请一位。');
    if(!Array.isArray(picks)||!picks.length||picks.length>TRIES||picks.some(k=>!whole(k,SPOTS.length))||new Set(picks).size!==picks.length||picks.slice(0,-1).includes(hidden(c,id))||!trailDone(c,id,picks))return fail('还没有找完。');
    if(!['stay','swap','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const ready=picks.at(-1)===hidden(c,id);
    if(end==='swap'&&!ready)return fail('没有找到，今晚不能换人藏。');
    return ending(core,c,'trail',ids,consent,{stay:end==='stay'},ready,'没有找到，答案留到下一次。',
      '找到了，你却没有停下来。'+name(id)+'说可以继续，你就把找过的地方，又重新走了一遍。',
      end==='swap'?'这回换'+name(id)+'来找。你藏得一点也不认真。':name(id)+'趴在你耳边，说了答案，又说：「下次再来。」',
      ()=>end==='swap'?[bond(c,id,2)+'。']:[]);
  }

  /* ---------- 心动拍卖 ---------- */
  const LOTS=['一个不许数秒的吻','今晚睡在正中间','一次从肩膀开始的按摩','替你解开领口的机会','一支关了灯的慢舞','一句只说一遍的真心话','半小时的膝枕','明早第一个被吻醒'];
  const CHIPS=10,BIDS=[0,2,4,6],WINS=2;
  const TELL={2:['{x}随口报了个价，眼睛还看着别处。','{x}懒懒地举了一下手。'],4:['{x}坐直了身子，把筹码捏在手里。','{x}看了一眼拍品，又看了你一眼。'],6:['{x}把筹码往前一推，一副势在必得的样子。','{x}已经站起来了，谁劝也不肯坐下。']};
  function lots(c,ids){
    const seed=seedOf(c,'auction',ids),level=[2,4,6].sort((x,y)=>hash(seed+':lv:'+x)-hash(seed+':lv:'+y)),pool=LOTS.map((_,i)=>i).sort((x,y)=>hash(seed+':lot:'+x)-hash(seed+':lot:'+y));
    return level.map((lv,i)=>({lot:LOTS[pool[i]],who:at([...ids].sort(),seed+':who:'+i),bid:lv-hash(seed+':b:'+i)%2,tell:at(TELL[lv],seed+':tell:'+i)}));
  }
  const tally=(ls,picks)=>picks.reduce((o,k,i)=>k>=ls[i].bid?{left:o.left-k,won:[...o.won,i]}:o,{left:CHIPS,won:[]});
  const paid=(ls,picks)=>picks.every((k,i)=>BIDS.includes(k)&&k<=tally(ls,picks.slice(0,i)).left);
  function auction(core,c,ids,consent,extra){
    const {picks,end}=extra;
    if(ids.length<2)return fail('拍卖至少再请两位。');
    const ls=lots(c,ids);
    if(!Array.isArray(picks)||picks.length!==ls.length||!paid(ls,picks))return fail('三件还没有拍完。');
    if(!['stay','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const {won}=tally(ls,picks);
    return ending(core,c,'auction',ids,consent,{stay:end==='stay'},won.length>=WINS,'拍到的太少，今晚先散场。',
      '你拿着拍到的'+won.map(i=>'「'+ls[i].lot+'」').join('和')+'，要求当场兑现。每个人都重新点了头。','筹码倒回盒子里，有人小声说，下次一定不让你。');
  }

  /* ---------- 翻牌配对 ---------- */
  const MOTIFS={lips:['唇印','{x}凑过来，在你嘴角留下了一个真的。'],feather:['羽毛','{x}抽出一根羽毛，从你的手腕慢慢划到手肘。'],ice:['冰块','{x}含着冰块吻了你一下，凉意一下子就化开了。'],ribbon:['丝带','{x}用丝带把你们的手腕系在了一起。']};
  const CARDS=8,TURNS=7,PAIRS_NEED=3;
  const board=(c,id)=>{const seed=seedOf(c,'pairs',[id]);return Object.keys(MOTIFS).flatMap(k=>[k+':0',k+':1']).sort((x,y)=>hash(seed+x)-hash(seed+y)).map(k=>k.split(':')[0]);};
  // 重放一遍：翻中的牌、用掉的轮数，还有翻得合不合规矩。
  function replay(c,id,picks){
    const b=board(c,id),up=new Set();let ok=true;
    for(let i=0;i<picks.length;i++){const k=picks[i];if(!whole(k,CARDS)||up.has(k)||(i%2&&picks[i-1]===k)||up.size===CARDS||i>=TURNS*2)ok=false;if(i%2&&b[k]===b[picks[i-1]]){up.add(k);up.add(picks[i-1]);}}
    return {b,up,ok,over:picks.length%2===0&&(up.size===CARDS||picks.length===TURNS*2)};
  }
  function pairs(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('翻牌配对只请一位。');
    if(!Array.isArray(picks))return fail('牌还没有翻完。');
    const {up,ok,over}=replay(c,id,picks);
    if(!ok||!over)return fail('牌还没有翻完。');
    if(!['stay','keep','bye'].includes(end))return fail('请选择今晚怎么结束。');
    return ending(core,c,'pairs',ids,consent,{stay:end==='stay'},up.size/2>=PAIRS_NEED,'配上的太少，今晚先收牌。',
      '丝带还系在手腕上。'+name(id)+'问你要不要解开，你说不急。你们又认真问了彼此一遍。',
      end==='keep'?'你们靠在一起，把配好的几对又玩了一遍。':'牌收进盒子，'+name(id)+'偷偷留下了印着唇印的那一张。',
      ()=>end==='keep'?[bond(c,id,2)+'。']:[]);
  }

  const RUN={trail,auction,pairs};
  const stage=(core,c,play,st)=>st.more?.on?{mount:true,fixed:st.more.ids}:{mount:true,mates:true,pick:play==='auction'?2:1,only:play!=='auction'};
  const quit=btn('stop','','不玩了','不受罚，今天还可以重新开始');
  function panel(core,c,play,st,esc){
    const m=st.more||{},used=c.r.intimateDay===c.day,need=play==='auction'?2:1,short=st.ids.length<need?'再选 '+(need-st.ids.length)+' 位':'',picks=m.picks||[],n=picks.length,E=esc;
    if(!m.on){
      const [title,note]={trail:['闭上眼睛，开始找','四次机会，听呼吸猜远近'],auction:['敲锤，开拍','没拍到不花筹码'],pairs:['洗牌，铺开','七轮之内，配上三对就算赢']}[play];
      return list(btn('start','',title,short||note,Boolean(short)));
    }
    const ids=m.ids,x=E(name(ids[0])),stay=(title,ready)=>ready?btn('end','stay',title,used?'今天的亲密结算已经用过':'每个人再确认一次，每人经历 +1',used):'',bye=t=>btn('end','bye',t,'不记经历');
    if(play==='trail'){
      const want=hidden(c,ids[0]),ready=picks.at(-1)===want;
      if(n&&trailDone(c,ids[0],picks))return dots(n,TRIES,'找了几次')+line(ready?'就是'+SPOTS[want]+'。'+x+'把脸埋进你的肩窝，不肯抬头。':'四个吻都用完了，'+x+'得意地笑。')+list(stay('既然找到了，就不走了',ready)+(ready?btn('end','swap','换对方来找','不记经历，关系 +2'):'')+bye('问出答案，道晚安'));
      return dots(n,TRIES,'找了几次')+line(n?'':x+'闭上眼睛：「想好了，你来找吧。」')+list(SPOTS.map((s,i)=>btn('pick',i,s,picks.includes(i)?warmOf(far(i,want)):'',picks.includes(i))).join('')+quit);
    }
    if(play==='auction'){
      const ls=lots(c,ids),{left,won}=tally(ls,picks),head=dots(n,ls.length,'拍卖进度')+tip('筹码 '+left+' 枚 · 拍到 '+won.length+' 件');
      if(n===ls.length){const ready=won.length>=WINS;return head+line(ready?'锤子落下，你拍到了'+won.map(i=>'「'+ls[i].lot+'」').join('和')+'。':'好东西都被别人拍走了。')+list(stay('当场兑现，都留下',ready)+bye('收起筹码，道晚安'));}
      const l=ls[n];
      return head+line('第 '+(n+1)+' 件：「'+l.lot+'」')+line(E(fill(l.tell,name(l.who))))+list(BIDS.map(k=>btn('pick',k,k?'出 '+k+' 枚':'不出价',k>left?'筹码不够':'',k>left)).join('')+quit);
    }
    const {b,up,over}=replay(c,ids[0],picks),done=Math.floor(n/2),shown=new Set([...up,...picks.slice(n%2?-1:-2)]);
    if(over){const k=up.size/2,ready=k>=PAIRS_NEED;return dots(done,TURNS,'翻了几轮')+tip('配上 '+k+' / 4 对')+line(ready?x+'晃了晃系着丝带的手腕：「赢家想要什么？」':'牌又乱又多，两个人都记混了。')+list(stay('不解开，留下来',ready)+(ready?btn('end','keep','把配好的再玩一遍','不记经历，关系 +2'):'')+bye('收牌，道晚安'));}
    return dots(done,TURNS,'翻了几轮')+tip('配上 '+up.size/2+' / 4 对 · '+(n%2?'再翻一张':'翻两张'))+list(b.map((k,i)=>btn('pick',i,shown.has(i)?MOTIFS[k][0]:'第 '+(i+1)+' 张',up.has(i)?'配上了':shown.has(i)?'翻开了':'',up.has(i)||(n%2===1&&i===picks.at(-1)))).join('')+quit);
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},picks=m.picks||[];
    if(key==='start')return {more:{on:true,ids:st.ids,picks:[]},msg:''};
    if(key==='stop')return {more:{},msg:'停下来了，没有人受罚。'};
    if(key==='pick'){
      const k=Number(v),next=[...picks,k],id=m.ids[0],x=name(id);let msg='';
      if(play==='trail')msg=SPOTS[k]+'：'+warmOf(far(k,hidden(c,id)))+'。'+fill(TRAIL[Math.min(far(k,hidden(c,id)),3)],x);
      else if(play==='auction'){const l=lots(c,m.ids)[picks.length];msg=k>=l.bid?'「'+l.lot+'」归你了。'+name(l.who)+'只出了 '+l.bid+' 枚。':name(l.who)+'出了 '+l.bid+' 枚，把「'+l.lot+'」拍走了。';}
      else if(next.length%2===0){const b=board(c,id);msg=b[k]===b[next.at(-2)]?fill(MOTIFS[b[k]][1],x):'没有配上。记住它们的位置。';}
      return {more:{...m,picks:next},msg};
    }
    return {ids:m.ids,who:m.ids,extra:{picks,end:v}};
  }
  return Object.freeze({PLAYS,RUN,hidden,lots,board,stage,panel,press,continuing:()=>false});
  };
})();
