'use strict';
// A5.181 今晚的房间、幻想信箱。挂在自由场的“慢慢玩”里，人数、年龄、逐人确认和保存都用自由场的 core，文字含蓄。
// 每个人的喜好由人物算出，不随日期变；回合由日期和名单算出，结算时按选择重算。
(() => {
  const N=()=>window.N2,fail=msg=>({ok:false,msg});
  window.A5RoomNight=kit=>{
  const {hash,at,name,seedOf,bond,btn,list,line,tip,ending}=kit;
  const PLAYS={
    room:{name:'今晚的房间',note:'添置灯光、声音和床品，慢慢摸清对方的喜好'},
    box:{name:'幻想信箱',note:'每人匿名写一张，念出来，看表情猜是谁写的'}
  };
  const fill=(t,x)=>t.replaceAll('{x}',x);
  const dots=(done,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<done?'is-done':i===done?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';

  /* ---------- 今晚的房间 ---------- */
  // price 为 0 的本来就有。
  const SLOTS={
    light:{name:'灯光',items:{dark:['不开灯',0,'黑暗里，{x}先找到了你的手。'],candle:['一排蜡烛',80,'烛光晃了一下，{x}的影子落满了整面墙。'],gauze:['红纱灯',150,'灯罩透出一点红，{x}说连你的耳朵都是红的。'],stars:['星空灯',220,'满天花板都是星星，{x}躺下来，拉你一起看。']}},
    sound:{name:'声音',items:{quiet:['什么也不放',0,'屋里很静，{x}说这样才听得见你的呼吸。'],rain:['一张雨声唱片',90,'雨声一响，{x}就往被子里钻了钻。'],jazz:['慢板爵士',160,'萨克斯拖着长音，{x}跟着轻轻晃了起来。'],radio:['老式收音机',120,'收音机沙沙地响，{x}笑着说像回到了很久以前。']}},
    cloth:{name:'床品',items:{cotton:['晒过的棉被',0,'被子上有太阳的味道，{x}把脸埋了进去。'],silk:['丝绸床单',240,'丝绸又凉又滑，{x}翻了个身，差点滑到你怀里。'],veil:['一顶薄纱帐',180,'纱帐放下来，{x}隔着那层纱看你，没有说话。'],feather:['羽绒枕头',110,'枕头陷下去一大块，{x}顺势靠到了你肩上。']}}
  };
  const KEYS=Object.keys(SLOTS),NEED=2;
  const isItem=(slot,k)=>Object.hasOwn(SLOTS,slot)&&typeof k==='string'&&Object.hasOwn(SLOTS[slot].items,k);
  const owned=c=>new Set((Array.isArray(c.r.roomOwned)?c.r.roomOwned:[]).filter(x=>typeof x==='string'&&isItem(...x.split(':'))));
  const has=(c,slot,k)=>isItem(slot,k)&&(!SLOTS[slot].items[k][1]||owned(c).has(slot+':'+k));
  const taste=(id,slot)=>at(Object.keys(SLOTS[slot].items),'room:'+slot+':'+id);
  const notes=(c,id)=>{const all=c.r.roomTaste,r=all&&typeof all==='object'&&Object.hasOwn(all,id)?all[id]:null;return r&&typeof r==='object'?Object.fromEntries(KEYS.filter(s=>isItem(s,r[s])).map(s=>[s,r[s]])):{};};
  const setOf=(c,m)=>Object.fromEntries(KEYS.map(s=>[s,has(c,s,m[s])?m[s]:Object.keys(SLOTS[s].items)[0]]));
  const hitsOf=(id,set)=>KEYS.filter(s=>taste(id,s)===set[s]);
  function room(core,c,ids,consent,extra){
    if(extra.step==='buy'){
      const [slot,k]=String(extra.item).split(':');
      if(!isItem(slot,k)||!SLOTS[slot].items[k][1])return fail('没有这件东西。');
      if(has(c,slot,k))return fail('已经买过了。');
      const [title,price]=SLOTS[slot].items[k];
      return window.M3VenueInvites.saveAction(c.e,()=>{
        if(!N().pay(price,c.a.id,{source:'personal',ledger:'living'}))return fail('个人钱包不够支付 ¥'+price+'。');
        core.savePlay(c,'roomBuy',{roomOwned:[...owned(c),slot+':'+k]});return {ok:true,msg:'买下了「'+title+'」，花了 ¥'+price+'。'};
      },'保存失败，没有买成。');
    }
    const {set,end}=extra,id=ids[0];
    if(ids.length!==1)return fail('今晚的房间只请一位。');
    if(!core.home(c))return fail('需要一处自己的住所。');
    if(!set||typeof set!=='object'||KEYS.some(s=>!has(c,s,set[s])))return fail('先用手头有的东西把房间布置好。');
    if(!['stay','hold','bye'].includes(end))return fail('请选择今晚怎么结束。');
    const hits=hitsOf(id,set),ready=hits.length>=NEED;
    if(end!=='bye'&&!ready)return fail('还没有布置到对方心里去，今晚先聊聊天。');
    const learned={...notes(c,id),...Object.fromEntries(hits.map(s=>[s,set[s]]))},old=c.r.roomTaste&&typeof c.r.roomTaste==='object'&&!Array.isArray(c.r.roomTaste)?c.r.roomTaste:{};
    const roomTaste=hits.length?Object.fromEntries([...Object.entries(old).filter(([k])=>k!==id),[id,learned]].slice(-60)):old;
    return ending(core,c,'room',ids,consent,{stay:end==='stay',save:{roomTaste}},ready,'还没有布置到对方心里去，今晚先聊聊天。',
      (hits.length===KEYS.length?name(id)+'环顾一圈，说：「你怎么什么都知道。」':name(id)+'坐到床边，拍了拍身旁的位置。')+'你们又问了彼此一遍，门轻轻地关上了。',
      end==='hold'?'你们躺在一起说了很久的话，谁也没有先睡着。':'你们坐着聊到很晚，'+name(id)+'说下次还想来。',
      ()=>end==='hold'?[bond(c,id,1+hits.length)+'。']:[]);
  }

  /* ---------- 幻想信箱 ---------- */
  const WANTS=[
    ['想在下雨的车里接吻，谁也不去管雨刷。','雨声很大，车窗上全是雾气。'],
    ['想被人从背后抱住，在耳边慢慢数到十。','数到七的时候，就没有人再数下去了。'],
    ['想让人一颗一颗解开扣子，解一颗，问一句。','每一句问的都是「可以吗」，每一句答的都是「可以」。'],
    ['想穿着对方的衬衫，在厨房里被叫住。','水开了很久，没有人去关火。'],
    ['想在电梯停下来的那几分钟里，把话说完。','灯重新亮起来的时候，口红已经花了。'],
    ['想蒙着眼睛，猜下一个吻会落在哪里。','猜错了三次，后来就不想猜了。'],
    ['想在天台上裹着同一条毯子，等到天亮。','天亮的时候，毯子早就滑到了地上。'],
    ['想有人当着所有人的面，悄悄勾住我的手指。','那只手后来一直没有松开。'],
    ['想听人把想对我做的事，用最慢的语速念一遍。','念到第三句，屋里就没有人笑了。'],
    ['想在舞池最挤的地方，被人一把拉过去。','音乐停了，两个人还贴在一起。']
  ];
  const GUILTY=['忽然低头去整理袖口。','端起杯子喝水，杯子是空的。','笑得最大声，耳朵却红透了。','说了一句「谁写的呀」，声音有点飘。','看了你一眼，又飞快地移开了。'];
  const CALM=['凑过去想看字迹。','托着下巴，左右打量别人。','跟着起哄：「快说快说！」','剥着橘子，认真听完了。','拍了拍手，说这张写得真好。'];
  const BOX=3,BOX_NEED=2;
  function boxRounds(c,ids){
    const seed=seedOf(c,'box',ids),order=[...ids].sort((x,y)=>hash(seed+x)-hash(seed+y)),pool=WANTS.map((_,i)=>i).sort((x,y)=>hash(seed+':w:'+x)-hash(seed+':w:'+y));
    return [0,1,2].map(i=>{const who=order[(i<order.length?i:hash(seed+':again:'+i))%order.length];return {who,want:pool[i],signs:Object.fromEntries([...ids].sort().map((id,j)=>[id,id===who?at(GUILTY,seed+':g:'+i):CALM[(hash(seed+':c:'+i)+j)%CALM.length]]))};});
  }
  function box(core,c,ids,consent,extra){
    const {picks,end}=extra;
    if(ids.length<2)return fail('幻想信箱至少再请两位。');
    if(!Array.isArray(picks)||picks.length!==BOX||picks.some(id=>!ids.includes(id)))return fail('三张还没念完。');
    const rs=boxRounds(c,ids),right=rs.filter((r,i)=>r.who===picks[i]),want=end==='bye'?null:right.find(r=>String(r.want)===end);
    if(end!=='bye'&&!want)return fail('只能挑一张猜中的。');
    return ending(core,c,'box',ids,consent,{stay:Boolean(want)},right.length>=BOX_NEED,'猜中的太少，信箱今晚先锁上。',
      want?name(want.who)+'承认了。每个人都重新点了头，那张纸条就成了真的。'+WANTS[want.want][1]:'','纸条都放回信箱里，钥匙交给了嘴最严的那个人。');
  }

  const RUN={room,box};
  function stage(core,c,play,st){
    const m=st.more||{};
    if(play==='room'&&!core.home(c))return {why:'需要一处自己的住所'};
    return m.on?{mount:true,fixed:m.ids}:{mount:true,mates:true,pick:play==='box'?2:1,only:play==='room'};
  }
  function panel(core,c,play,st,esc){
    const m=st.more||{},ids=m.ids||[],picks=m.picks||[],n=picks.length,used=c.r.intimateDay===c.day,E=esc,need=play==='box'?2:1,short=st.ids.length<need?'再选 '+(need-st.ids.length)+' 位':'';
    const asks=used?'今天的亲密结算已经用过':'每个人再确认一次，每人经历 +1';
    if(play==='room'){
      if(!m.on){
        const set=setOf(c,m),known=st.ids[0]?notes(c,st.ids[0]):{},shop=KEYS.flatMap(s=>Object.entries(SLOTS[s].items).filter(([k])=>!has(c,s,k)).map(([k,x])=>[s+':'+k,x])),learned=Object.keys(known);
        return KEYS.map(s=>core.seg('data-more-set="'+s+'"',SLOTS[s].name,Object.entries(SLOTS[s].items).filter(([k])=>has(c,s,k)).map(([k,x])=>[k,x[0]+(known[s]===k?'（对方喜欢）':'')]),set[s],esc)).join('')+
          (learned.length?tip('你记得'+E(name(st.ids[0]))+'喜欢：'+learned.map(s=>SLOTS[s].items[known[s]][0]).join('、')+'。'):'')+
          list(btn('start','','布置好了，请人进来',short||'看看对方喜欢哪几样',Boolean(short)))+
          (shop.length?'<h4>还可以添置 · 个人钱包 ¥'+Number(c.p.personalBalance||0).toLocaleString('zh-CN')+'</h4>'+list(shop.map(([v,x])=>btn('buy',v,x[0],c.p.personalBalance<x[1]?'¥'+x[1]+' · 钱不够':'¥'+x[1],c.p.personalBalance<x[1])).join('')):tip('能添置的都买齐了。'));
      }
      const hits=hitsOf(ids[0],m.set),ready=hits.length>=NEED,x=name(ids[0]);
      return dots(hits.length,KEYS.length,'合心意的有几样')+tip('合心意 '+hits.length+' / 3 样')+KEYS.map(s=>line(hits.includes(s)?E(fill(SLOTS[s].items[m.set[s]][2],x)):E(x)+'看了看「'+SLOTS[s].items[m.set[s]][0]+'」，没有多说什么。')).join('')+
        list((ready?btn('end','stay','关上门，留下来',asks,used)+btn('end','hold','躺着说说话','不记经历，关系 +'+(1+hits.length)):'')+btn('end','bye','聊聊天，送对方回家','不记经历，会记住对方喜欢的'));
    }
    if(!m.on)return list(btn('start','','每人写一张，投进信箱',short||'三张，看表情猜是谁写的',Boolean(short)));
    const rs=boxRounds(c,ids);
    if(n===BOX){
      const right=rs.filter((r,i)=>r.who===picks[i]),ready=right.length>=BOX_NEED;
      return dots(BOX,BOX,'猜信进度')+tip('猜中 '+right.length+' / 3 张')+line(ready?'写的人都认了。你可以挑一张，让它今晚成真。':'大家守口如瓶，今晚猜不出来了。')+
        list((ready?right.map(r=>btn('end',String(r.want),WANTS[r.want][0],E(name(r.who))+'写的 · '+asks,used)).join(''):'')+btn('end','bye','锁上信箱，道晚安','不记经历'));
    }
    const r=rs[n];
    return dots(n,BOX,'猜信进度')+line('「'+WANTS[r.want][0]+'」')+Object.entries(r.signs).map(([id,t])=>'<p class="a5-free-last">'+E(name(id))+t+'</p>').join('')+list(ids.map(id=>btn('pick',E(id),'是'+E(name(id))+'写的')).join('')+btn('stop','','不念了','不受罚，今天还可以重新开始'));
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},go=(more,msg='')=>({more:{...m,...more},msg}),picks=m.picks||[],set=setOf(c,m);
    if(key==='buy')return {ids:[],who:[],extra:{step:'buy',item:v}};
    if(key==='start')return {more:{on:true,ids:st.ids,picks:[],set},msg:''};
    if(key==='stop')return {more:{},msg:'剩下的纸条都没有拆，没有人受罚。'};
    if(key==='pick'){const r=boxRounds(c,m.ids)[picks.length];return go({picks:[...picks,v]},v===r.who?name(v)+'捂住脸：「好吧，是我。」':name(v)+'连连摆手。这一张没有人承认。');}
    return {ids:m.ids,who:m.ids,extra:{picks,set:m.set,end:v}};
  }
  return Object.freeze({PLAYS,RUN,SLOTS,taste,boxRounds,stage,panel,press,continuing:()=>false});
  };
})();
