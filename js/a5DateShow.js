'use strict';
// A5.190 心动信号：最多八位成年人同住七天，每天约会一次，第七天各自选人。口味跟人走，约过的人会记得。
(() => {
  const {page,pool,saved,int,shuffle,write,face,dots,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,at,hash}=K,KEY='a5DateShow',DAYS=6,VISIT=4,YES=5;
  // 三句话依次是温柔、调皮、直接。
  const STYLES=['warm','play','bold'],LIKES={warm:'喜欢被温柔对待',play:'喜欢被逗笑',bold:'喜欢直接一点的'};
  const DATES=[
    ['厨房','{x}系着围裙切水果，指尖沾了一点糖浆。',['替{x}把袖子挽好','抢先尝了一口，说不够甜','低头，把那点糖浆吻掉']],
    ['泳池边','{x}坐在水边晃着脚，水珠顺着小腿往下滑。',['拿来浴巾，披在{x}肩上','把水泼过去，转身就跑','坐到{x}身后，让{x}靠进怀里']],
    ['露台','夜里起风了，{x}抱着胳膊，没有要进屋的意思。',['把外套给了{x}','说风是你叫来的','从背后抱住{x}，问可不可以']],
    ['放映室','片子放到一半，{x}的头慢慢歪到了你肩上。',['一动不动，让{x}靠着','在{x}耳边，小声给电影配音','偏过头，在{x}的发顶落了一个吻']],
    ['健身房','{x}拉伸到一半，回头看你：「帮我压一下？」',['慢慢来，一直问疼不疼','数数故意数得很慢','贴近，手掌停在{x}的后腰']],
    ['车里','下雨了，雨刷来回地响，{x}没有急着下车。',['把暖气调高一点','在起雾的车窗上画了一颗歪的心','说：「我不想让你下车。」']],
    ['酒窖','{x}举着杯子对着光：「猜猜是哪一年的？」',['认真听{x}讲了很久','乱猜一通，把{x}逗得直笑','说不猜，想从{x}唇上尝']],
    ['化妆间','{x}背后的拉链卡住了，从镜子里看着你。',['小心地拉好，没有碰到皮肤','假装拉不动，叹了口气','问要往上，还是往下']],
    ['沙滩','{x}趴在毯子上，把防晒霜递到你手里：「后背，我够不到。」',['先把霜在手心里焐热','在{x}背上画了一只乌龟','问可以涂到哪里为止']],
    ['书房','外面打雷，{x}抱着枕头站在门口。',['合上书，拍拍身边的位子','说雷公专抓不睡觉的人','掀开毯子：「进来。」']],
    ['摩天轮','升到最高的地方，停住了。{x}抓紧了你的袖子。',['握住那只手，讲一个很长的故事','数到三，说就要掉下去了','说听说在最高的地方要接吻']],
    ['泡面桌','凌晨两点，两个人分一碗泡面，{x}的膝盖抵着你的膝盖。',['把鸡蛋让给{x}','抢走最后一口，再假装后悔','擦掉{x}嘴角的汤，没有收回手']],
    ['更衣室','试情侣装，{x}隔着帘子问：「好看吗？不许骗我。」',['认真说了三个优点','说这一件适合你奶奶','说让我进去看清楚一点']],
    ['码头','船晚点了，{x}坐在你的行李箱上，晃来晃去。',['蹲下来，替{x}系好鞋带','推着箱子，带{x}转圈','双手撑在{x}两侧，不让{x}再晃']],
    ['琴房','{x}只会弹一首曲子，还总弹错同一个音。',['说错的那个音最好听','每错一次，就学一声猫叫','握住{x}的手，一起弹完']],
    ['冰场','{x}第一次滑冰，整个人挂在你身上。',['一步一步往后退，牵着{x}走','故意松手一秒，又接住','说不用学会，就这样抱着']]
  ];
  const VISITS=['走廊的灯是感应的，你走得很轻。门没有锁，{x}在黑暗里说：「我就知道是你。」','你才敲了一下，门就开了。{x}穿着你落在客厅的那件衬衫，扣子只扣了两颗。','{x}把手指放在你唇上：「隔壁还没有睡。」那一晚，谁也不敢出声。','{x}说只聊五分钟。你们躺下来，灯关了，五分钟过得特别慢。'];
  const get=c=>{const r=saved(c,KEY);return r&&int(r.step,0,DAYS)&&int(r.last)&&int(r.start)&&Array.isArray(r.cast)&&r.spark&&typeof r.spark==='object'?r:null;};
  const live=(c,r)=>r?r.cast.map(id=>N().lookup(id)).filter(p=>p&&!core.block(c,p,true)):[];
  const sparkOf=(r,id)=>Object.hasOwn(r.spark,id)&&int(r.spark[id],0,99)?r.spark[id]:0;
  const taste=id=>at(STYLES,'show:'+id);
  const dateOf=(c,r,id)=>DATES[hash('date:'+r.start+':'+r.step+':'+id)%DATES.length];
  const pairs=c=>int(saved(c,'a5DateShowLog')?.pairs)?c.p.a5DateShowLog.pairs:0;
  function run(c,x,consent){
    const r=get(c),cast=live(c,r);
    if(x.step==='start'){
      if(r&&cast.length)return fail('这一季还没有结束。');
      const rows=shuffle(pool(c),'cast:'+c.day+':'+c.a.id).slice(0,7);
      if(rows.length<3)return fail('愿意来的人太少，先多认识几位成年人。');
      return write(c,()=>{for(const p of rows)N().recognize(p);c.p[KEY]={start:c.day,step:0,last:0,cast:rows.map(p=>p.id),spark:{}};return {ok:true,msg:'行李箱的轮子响成一片。'+(rows.length+1)+' 个人，一栋房子，七天。'};});
    }
    if(!r)return fail('先报名参加。');
    if(x.step==='quit')return write(c,()=>{c.p[KEY]=null;return {ok:true,msg:'你提前收拾了行李，大家在门口抱了抱你。'};});
    const p=cast.find(q=>q.id===x.who);
    if(x.step==='final'&&x.how==='alone'){
      if(r.step<DAYS)return fail('还没有到最后一天。');
      return write(c,()=>{c.p[KEY]=null;return {ok:true,msg:'你谁也没有选，拖着箱子走出去，太阳正好。'};});
    }
    if(!p)return fail('先选一位同住的人。');
    if(!consent.includes(p.id))return fail('要对方自己点头才行。');
    if(x.step==='date'){
      if(r.step>=DAYS)return fail('今天该做选择了。');
      if(r.last===c.day)return fail('今天已经约过会了，明天继续。');
      if(![0,1,2].includes(x.pick))return fail('先想好怎么做。');
      const hit=STYLES[x.pick]===taste(p.id),n=hit?2:1;
      return write(c,()=>{N().gainRapport(p.id,n*2,{affection:false});c.p[KEY]={...r,step:r.step+1,last:c.day,spark:{...r.spark,[p.id]:sparkOf(r,p.id)+n}};
        const top=[...cast].sort((a,b)=>hash('note:'+c.day+a.id)-hash('note:'+c.day+b.id))[0];
        return {ok:true,msg:(hit?p.name+'看着你，半天没有说话，然后笑了。':p.name+'也笑了，只是好像在等别的什么。')+' 心动 +'+n+'。睡前，有人从门缝塞进一张卡片：「'+top.name+LIKES[taste(top.id)]+'。」'};});
    }
    if(x.step==='visit'){
      if(sparkOf(r,p.id)<VISIT)return fail('还没有熟到可以敲门。');
      if(!['stay','talk'].includes(x.how))return fail('请选择怎么过。');
      return K.ending(core,c,'showVisit',[p.id],consent,{stay:x.how==='stay'},true,'',at(VISITS,'visit:'+c.day+p.id).replaceAll('{x}',p.name),'你们裹着同一条被子，说了一整晚别人的坏话。',()=>[]);
    }
    if(x.step==='final'){
      if(r.step<DAYS)return fail('还没有到最后一天。');
      if(r.last===c.day)return fail('今晚好好想一想，明天再选。');
      if(!['stay','hand'].includes(x.how))return fail('请选择怎么走。');
      if(sparkOf(r,p.id)<YES)return write(c,()=>{c.p[KEY]=null;return {ok:true,msg:p.name+'抱了你很久，说：「再多几天就好了。」你们一前一后上了车。'};});
      return K.ending(core,c,'showFinal',[p.id],consent,{stay:x.how==='stay'},true,'',p.name+'也走向了你。镜头还开着，你们已经关上了门。',p.name+'也走向了你。你们牵着手，走出了那扇大门。',()=>{c.p[KEY]=null;c.p.a5DateShowLog={pairs:pairs(c)+1};N().gainRapport(p.id,10,{affection:false});return ['牵手成功，这是第 '+(pairs(c))+' 次。'];});
    }
    return fail('请重新选择。');
  }
  function panel(c,st,E){
    const r=get(c),cast=live(c,r),used=c.r.intimateDay===c.day,done=pairs(c);
    if(!r||!cast.length)return line('海边的一栋白房子，最多八位成年人，七天。第七天，每个人都要选一次。')+(done?tip('牵手成功过 '+done+' 次。'):'')+list(btn('start','','拖着箱子，搬进去','参加的人都已同意'));
    const p=cast.find(q=>q.id===st.who),n=p?sparkOf(r,p.id):0,head=dots(r.step,DAYS+1,'第几天'),back=btn('back','','看看别人','');
    if(p){
      const visit=n>=VISIT?btn('visit','stay','夜里去敲门，留下来',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)+btn('visit','talk','夜里去敲门，说说话','不记经历'):'';
      if(r.step>=DAYS)return head+face(p,E,'心动 '+n)+(r.last===c.day?line('今晚好好想一想，明天再选。')+list(visit+back):line('你站在'+E(p.name)+'面前。')+list(btn('final','stay','选'+E(p.name)+'，今晚一起走',used?'今天的亲密结算已经用过':'对方也要点头，每人经历 +1',used)+btn('final','hand','选'+E(p.name)+'，牵手离开','不记经历')+back));
      if(r.last===c.day)return head+face(p,E,'心动 '+n)+line(n>=VISIT?E(p.name)+'的房门留了一条缝。':'今天已经约过会了，明天继续。')+list(visit+back);
      const d=dateOf(c,r,p.id),t=s=>E(s.replaceAll('{x}',p.name));
      return head+face(p,E,'心动 '+n+' · '+d[0])+line(t(d[1]))+list(d[2].map((s,i)=>btn('date',i,t(s))).join('')+back);
    }
    return head+tip(r.step>=DAYS?'最后一天。心动到 '+YES+'，对方也会选你。':'第 '+(r.step+1)+' 天 · 每天约一次会，心动到 '+VISIT+' 可以夜里敲门')+list(cast.map(q=>btn('who',E(q.id),E(q.name),E(q.job||'')+' · 心动 '+sparkOf(r,q.id))).join('')+(r.step>=DAYS?btn('alone','','谁也不选，自己离开',''):'')+btn('quit','','提前离开','这一季就此结束'));
  }
  function press(c,st,key,v){
    if(key==='who')return {more:{who:v}};
    if(key==='back')return {more:{}};
    if(key==='start'||key==='quit')return {extra:{step:key}};
    if(key==='alone')return {extra:{step:'final',how:'alone'}};
    if(key==='date')return {extra:{step:'date',who:st.who,pick:Number(v)},who:[st.who]};
    return {extra:{step:key,who:st.who,how:v},who:[st.who]};
  }
  window.A5DateShow=page({id:'dateshow',intro:'同住七天的恋爱节目。参加的都是成年人，谁都可以随时离开。',panel,press,run,expose:{taste:id=>STYLES.indexOf(taste(id))}});
})();
