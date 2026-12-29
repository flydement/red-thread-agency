'use strict';
// A5.189 亲吻密码、猜拳、悄悄投票。挂在自由场里，人数、年龄、逐人确认和保存都用自由场的 core，文字含蓄。
// 密码、出拳和票数都由日期和名单算出，结算时按选择重算；出拳的习惯只跟人走，记住了下次还有用。
(() => {
  const fail=msg=>({ok:false,msg});
  window.A5WitNight=kit=>{
  const {hash,at,name,seedOf,bond,btn,list,line,tip,ending}=kit;
  const PLAYS={
    lock:{name:'亲吻密码',note:'四个地方，只有一种先后顺序，五次之内试出来'},
    fist:{name:'三拳两胜',note:'每个人出拳都有习惯，看穿了就赢'},
    vote:{name:'悄悄投票',note:'大家匿名投票，看眼神猜谁的票最多'}
  };
  const fill=(t,x)=>t.replaceAll('{x}',x);
  const dots=(done,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<done?'is-done':i===done?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';
  const note=text=>'<p class="a5-free-last">'+text+'</p>';

  /* ---------- 亲吻密码 ---------- */
  const SPOTS={brow:'眉心',ear:'耳垂',neck:'颈侧',hand:'掌心'},KEYS=Object.keys(SPOTS),LEN=KEYS.length,TRIES=5;
  const code=(c,id)=>{const seed=seedOf(c,'lock',[id]);return [...KEYS].sort((x,y)=>hash(seed+x)-hash(seed+y));};
  const rowsOf=picks=>Array.from({length:Math.ceil(picks.length/LEN)},(_,i)=>picks.slice(i*LEN,i*LEN+LEN));
  const same=(want,row)=>row.filter((k,i)=>k===want[i]).length;
  const LOCK=['{x}笑得肩膀直抖：「全错了，你是故意的吧。」','{x}说：「有一下，差点让我说漏嘴。」','{x}的声音低了下去：「一半了……继续。」','','{x}没有说话，直接吻了回来。锁开了。'];
  const opened=(want,picks)=>rowsOf(picks).some(r=>r.length===LEN&&same(want,r)===LEN);
  function lockState(c,id,picks){
    const want=code(c,id),rows=rowsOf(picks);
    const ok=picks.length>0&&picks.length<=LEN*TRIES&&picks.every(k=>Object.hasOwn(SPOTS,k))&&rows.every((r,i)=>new Set(r).size===r.length&&(i===rows.length-1||same(want,r)<LEN));
    const win=opened(want,picks);return {ok,win,over:picks.length%LEN===0&&(win||rows.length===TRIES)};
  }
  function lock(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('亲吻密码只请一位。');
    if(!Array.isArray(picks))return fail('密码还没有试完。');
    const s=lockState(c,id,picks);
    if(!s.ok||!s.over)return fail('密码还没有试完。');
    if(!['stay','again','bye'].includes(end))return fail('请选择今晚怎么结束。');
    if(end==='again'&&!s.win)return fail('锁没有打开，今晚先到这里。');
    return ending(core,c,'lock',ids,consent,{stay:end==='stay'},s.win,'锁没有打开，今晚先到这里。',
      '密码对了，'+name(id)+'却说要再输一遍才算数。你照着顺序，一处一处，慢慢地又走了一遍。',
      end==='again'?'你又按着顺序吻了一遍，在最后一处停了很久。':name(id)+'把答案写在你的手心里，合上了你的手指。',
      ()=>end==='again'?[bond(c,id,2)+'。']:[]);
  }

  /* ---------- 三拳两胜 ---------- */
  const HANDS={rock:'石头',cloth:'布',scissors:'剪刀'},H=Object.keys(HANDS),ROUNDS=5; // 每一个都赢前一个
  const beat=k=>H[(H.indexOf(k)+1)%3];
  const HABITS={
    stay:{say:'总爱把同一个手势出两次',next:(mine,yours,i)=>i%2?mine:beat(mine)},
    turn:{say:'总按石头、布、剪刀的顺序换',next:mine=>beat(mine)},
    chase:{say:'总出能赢你上一拳的手势',next:(mine,yours)=>beat(yours)}
  };
  const habit=id=>at(Object.keys(HABITS),'fist:'+id);
  function fists(c,id,picks){
    const out=[at(H,seedOf(c,'fist',[id])+':first')];
    for(let i=1;i<ROUNDS&&i<=picks.length;i++)out.push(HABITS[habit(id)].next(out[i-1],picks[i-1],i));
    return out;
  }
  const score=(c,id,picks)=>{const o=fists(c,id,picks);return picks.reduce((s,k,i)=>{if(k===beat(o[i]))s.win++;else if(o[i]===beat(k))s.lose++;return s;},{win:0,lose:0});};
  const good=s=>s.win>=2&&s.win>s.lose;
  const known=c=>(Array.isArray(c.r.fistHabits)?c.r.fistHabits:[]).filter(x=>typeof x==='string');
  const WIN=['{x}愿赌服输，仰起脸，等你来领奖。','{x}咬着嘴唇，自己把衣领拉低了一点。','{x}说：「就这一次。」已经是今晚的第几次了。'];
  const LOSE=['{x}得意地凑过来，在你颈边讨走了一个吻。','{x}勾着手指让你过去，在你耳边说了一句让人脸红的话。','{x}慢悠悠地替你解开了一颗扣子。'];
  function fist(core,c,ids,consent,extra){
    const {picks,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('三拳两胜只请一位。');
    if(!Array.isArray(picks)||picks.length!==ROUNDS||picks.some(k=>!Object.hasOwn(HANDS,k)))return fail('五拳还没有出完。');
    if(!['stay','hug','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const s=score(c,id,picks),ready=good(s);
    return ending(core,c,'fist',ids,consent,{stay:end==='stay',save:ready?{fistHabits:[...new Set([...known(c),id])].slice(-60)}:{}},ready,'今晚手气不好，改天再来。',
      name(id)+'把两只手都摊开，放进了你的掌心里：「不猜了。都给你。」',
      end==='hug'?'最后一拳谁也没有出，你们的手指扣在了一起。':name(id)+'挥了挥拳头，说下次一定换个出法。',
      ()=>[...(end==='hug'?[bond(c,id,2)+'。']:[]),...(ready&&!known(c).includes(id)?['你看出来了，'+name(id)+HABITS[habit(id)].say+'。']:[])]);
  }

  /* ---------- 悄悄投票 ---------- */
  const ASKS=['今晚最想和谁一起迟到','谁的声音最适合关灯以后听','谁最会接吻','谁的后背最让人想抱','谁看起来最正经，其实最不正经','最想被谁叫醒','谁的手最好看','最想和谁困在电梯里'],BALLOTS=3,VOTE_NEED=2;
  // 得票最多的只有一位；每一轮有一个人藏住了眼神。
  function votes(c,ids){
    const seed=seedOf(c,'vote',ids),sorted=[...ids].sort(),all=[c.a.id,...sorted],asks=ASKS.map((_,i)=>i).sort((x,y)=>hash(seed+':q:'+x)-hash(seed+':q:'+y));
    return Array.from({length:BALLOTS},(_,i)=>{
      const top=at(all,seed+':top:'+i),order=[...sorted].sort((x,y)=>hash(seed+':v:'+i+x)-hash(seed+':v:'+y+i)),most=Math.floor(sorted.length/2)+1;
      const look=Object.fromEntries(order.map((id,j)=>[id,j<most?top:at(all.filter(x=>x!==top),seed+':o:'+i+id)]));
      return {ask:ASKS[asks[i]],top,look,shy:at(sorted,seed+':shy:'+i)};
    });
  }
  function vote(core,c,ids,consent,extra){
    const {picks,end}=extra;
    if(ids.length<2)return fail('悄悄投票至少再请两位。');
    if(!Array.isArray(picks)||picks.length!==BALLOTS||picks.some(k=>k!==c.a.id&&!ids.includes(k)))return fail('三轮还没有投完。');
    if(!['stay','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const n=votes(c,ids).filter((v,i)=>v.top===picks[i]).length;
    return ending(core,c,'vote',ids,consent,{stay:end==='stay'},n>=VOTE_NEED,'大家的心思你没有猜透，今晚先散场。',
      '最后一轮没有写题目，每个人都投了「留下来」。你一张一张念完，又一个一个问过，才把灯关上。','票都烧掉了，谁投了谁，成了这间屋子里的秘密。');
  }

  const RUN={lock,fist,vote};
  const stage=(core,c,play,st)=>st.more?.on?{mount:true,fixed:st.more.ids}:{mount:true,mates:true,pick:play==='vote'?2:1,only:play!=='vote'};
  const quit=btn('stop','','不玩了','不受罚，今天还可以重新开始');
  function panel(core,c,play,st,esc){
    const m=st.more||{},used=c.r.intimateDay===c.day,need=play==='vote'?2:1,short=st.ids.length<need?'再选 '+(need-st.ids.length)+' 位':'',picks=m.picks||[],n=picks.length,E=esc;
    if(!m.on){
      const [title,text]={lock:['凑近一点，开始试','每试一遍，会告诉你对了几处'],fist:['伸出手，开始','五拳，赢的比输的多才算'],vote:['发纸条，开始投','三轮，猜中两轮就算懂']}[play],id=st.ids[0];
      return (play==='fist'&&id&&known(c).includes(id)?tip('你记得'+E(name(id))+HABITS[habit(id)].say+'。'):'')+list(btn('start','',title,short||text,Boolean(short)));
    }
    const ids=m.ids,x=E(name(ids[0])),stay=(title,ready)=>ready?btn('end','stay',title,used?'今天的亲密结算已经用过':'每个人再确认一次，每人经历 +1',used):'',bye=t=>btn('end','bye',t,'不记经历');
    if(play==='lock'){
      const want=code(c,ids[0]),s=lockState(c,ids[0],picks),rows=rowsOf(picks),full=rows.filter(r=>r.length===LEN),now=n%LEN?rows.at(-1):[];
      const log=full.map(r=>note(r.map(k=>SPOTS[k]).join(' → ')+' · 对了 '+same(want,r)+' 处')).join(''),head=dots(full.length,TRIES,'试了几遍')+log;
      if(n&&s.over)return head+line(s.win?x+'的额头抵着你的额头，呼吸全乱了。':x+'摇摇头：「密码我可不会说。」')+list(stay('锁开了，就不走了',s.win)+(s.win?btn('end','again','按顺序再来一遍','不记经历，关系 +2'):'')+bye('问出答案，道晚安'));
      return head+line(now.length?'这一遍：'+now.map(k=>SPOTS[k]).join(' → '):x+'闭上眼睛：「顺序对了，我才会认输。」')+list(KEYS.filter(k=>!now.includes(k)).map(k=>btn('pick',k,'吻'+SPOTS[k])).join('')+quit);
    }
    if(play==='fist'){
      const o=fists(c,ids[0],picks),s=score(c,ids[0],picks),head=dots(n,ROUNDS,'第几拳')+tip('赢 '+s.win+' · 输 '+s.lose),log=n?note(picks.map((k,i)=>'你'+HANDS[k]+'，'+x+HANDS[o[i]]).join('<br>')):'';
      if(n===ROUNDS){const ready=good(s);return head+log+line(ready?x+'看着自己的手，笑着叹气：「被你看穿了。」':x+'赢得眉飞色舞，把你按倒在沙发上。')+list(stay('不猜了，留下来',ready)+btn('end','hug','扣住手，抱一会儿','不记经历，关系 +2')+bye('认输，道晚安'));}
      return head+log+line(n?'想一想，'+x+'下一拳会出什么。':x+'把手藏在背后：「输一拳，认一次罚。」')+list(H.map(k=>btn('pick',k,HANDS[k])).join('')+quit);
    }
    const vs=votes(c,ids),who=id=>id===c.a.id?'你':E(name(id));
    if(n===BALLOTS){const k=vs.filter((v,i)=>v.top===picks[i]).length,ready=k>=VOTE_NEED;return dots(n,BALLOTS,'第几轮')+tip('猜中 '+k+' / '+BALLOTS+' 轮')+line(ready?'纸条念完了，屋里忽然安静下来，谁都没有去拿外套。':'大家笑成一团，说你一点也不懂。')+list(stay('再投最后一票，都留下',ready)+bye('烧掉纸条，道晚安'));}
    const v=vs[n];
    return dots(n,BALLOTS,'第几轮')+line('「'+v.ask+'？」')+ids.map(id=>note(E(name(id))+(id===v.shy?'低着头写，谁也没有看。':v.look[id]===id?'写完，指了指自己。':'写之前，先看了'+who(v.look[id])+'一眼。'))).join('')+list([c.a.id,...ids].map(id=>btn('pick',E(id),(id===c.a.id?'你自己':E(name(id)))+'的票最多')).join('')+quit);
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},picks=m.picks||[];
    if(key==='start')return {more:{on:true,ids:st.ids,picks:[]},msg:''};
    if(key==='stop')return {more:{},msg:'停下来了，没有人受罚。'};
    if(key==='pick'){
      const next=[...picks,v],id=m.ids[0],x=name(id);let msg='';
      if(play==='lock'){if(next.length%LEN===0)msg=fill(LOCK[same(code(c,id),next.slice(-LEN))],x);}
      else if(play==='fist'){const o=fists(c,id,picks)[picks.length],seed=seedOf(c,'fist',[id])+':say:'+picks.length;msg=x+'出了'+HANDS[o]+'。'+(v===o?'平手，你们的手碰到了一起，谁也没有先收回去。':fill(at(v===beat(o)?WIN:LOSE,seed),x));}
      else {const top=votes(c,m.ids)[picks.length].top,t=top===c.a.id?'你':name(top);msg=v===top?'猜对了，票最多的是'+t+'。有人吹了声口哨。':'票最多的是'+t+'。大家起哄，要你自罚一杯。';}
      return {more:{...m,picks:next},msg};
    }
    return {ids:m.ids,who:m.ids,extra:{picks,end:v}};
  }
  return Object.freeze({PLAYS,RUN,code,fists,beat,habit,votes,stage,panel,press,continuing:()=>false});
  };
})();
