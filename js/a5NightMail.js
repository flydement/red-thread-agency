'use strict';
// A5.190 深夜信箱：和县城里的成年人配对，每天各聊一句，聊热了就见面。不限伴侣，也不要求本来就认识。
(() => {
  const {page,pool,saved,int,shuffle,write,face,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,hash}=K,KEY='a5NightMail',MAX=3,HOT=7;
  const CHATS=[
    ['「睡了吗？我刚洗完澡，头发还在滴水。」',['「早点吹干，别着凉。」','「滴到哪里了？」','「我也刚洗完。」'],1,'「你想知道的话，过来自己看。」'],
    ['「今天在街上看见一个人，背影很像你。我跟了半条街。」',['「然后呢？」','「你认错人了。」','「下次别跟了，直接抱上来。」'],2,'对方输入了很久，最后只发来一个「好」。'],
    ['对方发来一段语音，只有呼吸声，和一句很轻的「晚安」。',['「再说一遍，刚才没有听够。」','「晚安。」','「信号不好？」'],0,'第二段语音很快就来了，比第一段更轻。'],
    ['「问你一个问题：你先看人的哪里？」',['「眼睛。」','「手。因为我会想，它碰到我是什么感觉。」','「没注意过。」'],1,'「……我刚才看了一眼自己的手。」'],
    ['「我买了一件新睡衣，有点后悔，太薄了。」',['「可以退货。」','「夏天穿正好。」','「别退。我想知道有多薄。」'],2,'对方撤回了一条消息。你没有看清，只看清了一点点。'],
    ['「如果我现在在你家楼下，你会怎么办？」',['「光着脚跑下去。」','「这么晚？」','「先看看窗户。」'],0,'「那你别穿鞋，我怕我真的会来。」'],
    ['「昨晚梦见你了。细节就不说了。」',['「我也常做梦。」','「那我自己猜。猜对一处，你就回一个字。」','「梦都是反的。」'],1,'你猜了四处，对方回了四个字。'],
    ['「我今天喷了香水，可惜没有人闻到。」',['「什么牌子？」','「明天再喷一次。」','「喷在哪里？我记一下，见面的时候好找。」'],2,'「耳后，手腕，还有一处，见面再告诉你。」'],
    ['「你打字的时候，在想什么？」',['「想你读到这一行时的表情。」','「在想明天吃什么。」','「没想什么。」'],0,'「现在是用手捂着脸的表情。」'],
    ['「我有点想你。虽然我们还没有好好见过面。」',['「见面可能会失望。」','「那从想我哪里开始说？」','「谢谢。」'],1,'那一晚的消息，长得要翻好几页。'],
    ['「我在泡澡，水快凉了，可是不想起来。」',['「小心感冒。」','「那要有人往里面加一点热的。」','「泡了多久？」'],1,'「……你加，还是我叫水龙头加？」'],
    ['对方发来一张照片，只有锁骨和一条项链。',['「项链在哪里买的？」','「照片有点糊。」','「再往上一点，我想看你现在的表情。」'],2,'下一张照片里，对方用手背挡着脸，眼睛在笑。'],
    ['「你说，两个人第一次见面，可不可以直接牵手？」',['「可以。我会先问，再牵。」','「看情况。」','「太快了吧。」'],0,'「那我先答应。你见面再问一次，我想听。」'],
    ['「今天有人约我吃饭，我没有去。」',['「为什么？」','「因为你在等我回消息。」','「应该去的。」'],1,'「你怎么这么会猜。」过了一会儿，「又这么讨厌。」'],
    ['「我睡觉只穿一件大衬衫，你呢？」',['「睡衣。」','「你猜。猜错了，就换你那件给我。」','「很冷吧。」'],1,'「那我故意猜错。」'],
    ['「刚才有一分钟，你没有回我。那一分钟你在做什么？」',['「倒水。」','「没看见。」','「在删一句不敢发给你的话。」'],2,'「重新打一遍。我不会截图的。」'],
    ['「我的床很大，睡觉的时候只占一半。」',['「另一半放什么？」','「可以换一张小的。」','「我睡觉很安静，只占一点点。」'],2,'「不用一点点。」对方说，「可以多占一点。」'],
    ['「你有没有做过，想起来还会脸红的事？」',['「没有。」','「还没有。你有空吗？」','「小时候尿过床。」'],1,'对方正在输入。对方正在输入。对方还在输入。'],
    ['「我学会了按摩，缺一个人练手。」',['「我肩膀很硬，要按很久。」','「去店里找。」','「你学了多久？」'],0,'「多久都行。我按得很慢。」'],
    ['「如果只能留一个字给我，你留什么？」',['「好。」','「来。」','「安。」'],1,'「地址。」对方说，「两个字，算我多用了一个。」'],
    ['「电影里接吻的时候，为什么都要闭眼？」',['「灯光刺眼。」','「因为睁开眼睛就舍不得停。要不要试试睁着？」','「规定吧。」'],1,'「我现在对着镜子试了一下，很傻。还是要两个人。」'],
    ['「我喝了一点酒，打字很慢，但是每个字都是真的。」',['「那你慢慢说，我不睡。」','「早点休息。」','「喝了多少？」'],0,'「想，见，你。」三条消息，隔了很久才发完。']
  ];
  const MEET=['{x}比照片里好看，也比打字的时候安静。进了门，手机都调成了静音，那些没有说完的话，一句一句都做了。','{x}站在路灯底下，看见你，先举起手机发了一条：「你右边。」下一句，是贴着你的耳朵说的。','{x}说紧张得手心出汗。你牵过来一试，是真的。那只手，到天亮都没有松开。','你们约好先喝一杯，结果杯子还没有端起来，{x}就说：「我家更近。」'];
  const get=c=>{const r=saved(c,KEY);return {met:int(r?.met)?r.met:0,threads:(Array.isArray(r?.threads)?r.threads:[]).filter(t=>t&&typeof t.id==='string'&&int(t.heat,0,99)&&int(t.step,0,999)&&int(t.last)).slice(0,MAX)};};
  const open=(c,t)=>{const p=N().lookup(t.id);return p&&!core.block(c,p,true,true)?p:null;};
  const fresh=c=>{const mine=get(c).threads.map(t=>t.id);return shuffle(N().people().filter(p=>p.id!==c.a.id&&!mine.includes(p.id)&&!core.block(c,p,true,true)),'mail:'+c.day+':'+c.a.id).slice(0,3);};
  const chatOf=(c,t)=>CHATS[(hash('chat:'+t.id)+t.step)%CHATS.length];
  function run(c,x,consent){
    const r=get(c),t=r.threads.find(v=>v.id===x.who),put=(threads,met=r.met)=>{c.p[KEY]={threads,met};};
    if(x.step==='match'){
      if(r.threads.length>=MAX)return fail('信箱满了，先和现在的人好好聊。');
      const p=fresh(c).find(q=>q.id===x.who);if(!p)return fail('今晚没有配到这个人。');
      if(!consent.includes(p.id))return fail('对方还没有回应。');
      return write(c,()=>{if(!N().known(p.id)&&!N().recognize(p))return fail('对方现在不方便。');put([...r.threads,{id:p.id,heat:0,step:0,last:0}]);return {ok:true,msg:'你们互相按了喜欢。'+p.name+'的头像亮了起来。'};});
    }
    if(!t)return fail('先配对，再聊天。');
    const rest=r.threads.filter(v=>v!==t);
    if(x.step==='drop')return write(c,()=>{put(rest);return {ok:true,msg:'聊天收起来了，没有人受罚。'};});
    const p=open(c,t);if(!p)return fail('对方现在不方便。');
    if(!consent.includes(p.id))return fail('对方还没有回应。');
    if(x.step==='chat'){
      if(t.heat>=HOT)return fail('别再打字了，该见面了。');
      if(t.last===c.day)return fail('今天聊过了，留点话明天说。');
      if(![0,1,2].includes(x.pick))return fail('先想好怎么回。');
      const q=chatOf(c,t),hit=x.pick===q[2],n=hit?3:1;
      return write(c,()=>{N().gainRapport(p.id,n,{affection:false});put(r.threads.map(v=>v===t?{...t,heat:t.heat+n,step:t.step+1,last:c.day}:v));return {ok:true,msg:(hit?q[3]:'对方回了一个笑脸，过了一会儿，头像暗了。')+' 热度 +'+n+'。'};});
    }
    if(x.step==='date'){
      if(t.heat<HOT)return fail('还没有聊到想见面。');
      if(c.e.state.period!==2)return fail('约的是晚上。');
      if(!['stay','walk'].includes(x.how))return fail('请选择怎么过。');
      return K.ending(core,c,'mailDate',[p.id],consent,{stay:x.how==='stay'},true,'',K.at(MEET,'meet:'+c.day+p.id).replaceAll('{x}',p.name),'你们沿着江边走了三个来回，'+p.name+'说，原来你的声音是这样的。',()=>{put(rest,r.met+1);N().gainRapport(p.id,6,{affection:false});return [];});
    }
    return fail('请重新选择。');
  }
  function panel(c,st,E){
    const r=get(c),t=r.threads.find(v=>v.id===st.who),used=c.r.intimateDay===c.day,back=btn('back','','回到信箱','');
    if(t){
      const p=open(c,t),drop=btn('drop','','收起这段聊天','没有人受罚');
      if(!p)return line('对方现在不方便，头像是暗的。')+list(drop+back);
      const head=face(p,E,E(p.job||'')+' · 热度 '+t.heat+' / '+HOT);
      if(t.heat>=HOT)return head+line('「别打字了。你出来，还是我过去？」')+list((c.e.state.period===2?btn('date','stay','见面，今晚不回家',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)+btn('date','walk','见面，先散散步','不记经历'):btn('date','walk','等到晚上','约的是晚上',true))+drop+back);
      if(t.last===c.day)return head+line('今天聊过了。屏幕暗下去之前，你又把聊天从头看了一遍。')+list(drop+back);
      const q=chatOf(c,t);return head+line(E(q[0]))+list(q[1].map((s,i)=>btn('chat',i,E(s))).join('')+drop+back);
    }
    const news=r.threads.length<MAX?fresh(c):[];
    return tip('见过面 '+r.met+' 次')+(r.threads.length?'<h4>聊天</h4>'+list(r.threads.map(v=>{const p=N().lookup(v.id);return btn('who',E(v.id),p?E(p.name):'已离开的人','热度 '+v.heat+' / '+HOT+(v.heat>=HOT?' · 想见你':v.last===c.day?' · 今天聊过了':' · 有新消息'));}).join('')):'')+
      '<h4>今晚遇到</h4>'+(r.threads.length>=MAX?line('信箱满了，先和现在的人好好聊。'):news.length?list(news.map(p=>btn('match',E(p.id),'喜欢 '+E(p.name),p.age+' 岁 · '+E(p.job||''))).join('')):line('今晚没有新的人上线。'));
  }
  function press(c,st,key,v){
    if(key==='who')return {more:{who:v}};
    if(key==='back')return {more:{}};
    if(key==='match')return {extra:{step:'match',who:v},who:[v],keep:{who:v}};
    if(key==='drop')return {extra:{step:'drop',who:st.who}};
    if(key==='chat')return {extra:{step:'chat',who:st.who,pick:Number(v)},who:[st.who],keep:{who:st.who}};
    return {extra:{step:'date',who:st.who,how:v},who:[st.who]};
  }
  window.A5NightMail=page({id:'nightmail',intro:'和县城里的成年人配对聊天，每天一句，聊热了就见面。',panel,press,run,expose:{best:id=>{const c=window.A5FreePlay.desk.view(),t=get(c).threads.find(v=>v.id===id);return chatOf(c,t)[2];},fresh:()=>fresh(window.A5FreePlay.desk.view()).map(p=>p.id)}});
})();
