'use strict';
// A5.196 夜班车：六个钟头，六位叫车的人，挑几单跑完。车费进个人钱包；有心事的乘客，下班以后可以再见一面。
(() => {
  const {page,pool,saved,int,shuffle,write,face,dots,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,name}=K,KEY='a5NightTaxi',SHIFT=6;
  // [去处, 钟头, 车费, 叫车时留的话, 路上的事, 有没有心事]
  const TRIPS=[
    ['去哪里都行',2,90,'「随便开，别停就好。」','{x}坐在副驾上，头靠着车窗。开到第三圈，{x}说：「你怎么一直不问我去哪里？」你说在等。',true],
    ['酒店门口，再开回来',3,150,'「可能要等我一下。」','{x}进去五分钟就出来了，坐回车里：「他没有来。」过了一会儿又说：「幸好你还在。」',true],
    ['海边看日出',3,170,'「一个人，带了两杯咖啡。」','天还没有亮，{x}把另一杯递给你：「本来是给别人的。现在觉得，给对人了。」',true],
    ['舞会散场，回家',1,60,'「鞋跟断了，麻烦开到门口。」','{x}光着脚缩在座位上，把冰凉的脚伸到暖风口，不小心碰到了你的手。',true],
    ['换掉这身衣服',2,110,'「能不能关一下灯，我要在后座换衣服。」','你关了灯，也转开了后视镜。{x}窸窸窣窣换了很久，最后说：「你真的没有看啊？」听起来有点失望。',true],
    ['机场，赶红眼航班',3,210,'「快，越快越好！」','{x}一路补妆，下车时把口红落在了座位上，盖子里卷着一张五十块的小费。',false],
    ['医院，换夜班',1,70,'「老地方。」','{x}上车就睡着了。到了门口你没有叫醒，多等了十分钟。',false],
    ['把醉了的朋友送回家',2,130,'「两位，有一位可能会唱歌。」','后座唱了一路情歌，全都跑调。{x}一边道歉，一边跟着一起唱。',false],
    ['夜市收摊',2,140,'「有三个大箱子。」','{x}非要塞给你一盒卤味。那天的车里，香了整整一夜。',false],
    ['去和好',1,100,'「请在花店停一下。」','{x}抱着花，在那扇门前站了很久。灯亮了，门开了，{x}回头冲你挥了挥手。',false],
    ['跨江，去下一个县',3,190,'「行李不多，就一个箱子。」','{x}说在这里住了八年，箱子却很轻。过桥的时候，{x}让你开慢一点。',false],
    ['一个地址，不肯下车',2,120,'「到了先别熄火。」','楼上有一扇窗亮着，两个影子靠在一起。{x}看了一会儿，说：「走吧，回去。车费算两倍。」',false]
  ];
  const get=c=>{const r=saved(c,KEY)||{};return {last:r.last&&int(r.last.day)&&Array.isArray(r.last.who)?r.last:null,seen:(Array.isArray(r.seen)?r.seen:[]).filter(n=>int(n,0,TRIPS.length-1)),earned:int(r.earned)?r.earned:0};};
  function calls(c){
    const seed='taxi:'+c.day+':'+c.a.id,ids=TRIPS.map((_,i)=>String(i)),pick=(want,n)=>shuffle(ids.filter(i=>TRIPS[i][5]===want),seed+want).slice(0,n);
    const people=shuffle(pool(c),seed+'p').slice(0,6),trips=shuffle([...pick(true,2),...pick(false,4)],seed+'o');
    return people.length<6?[]:trips.map((i,n)=>({i:Number(i),p:people[n],t:TRIPS[i]}));
  }
  const hours=(all,rides)=>rides.reduce((s,n)=>s+all[n].t[1],0);
  const waiting=(c,r)=>r.last&&r.last.day===c.day&&!r.last.done?r.last.who.map(id=>N().lookup(id)).filter(p=>p&&!core.block(c,p,true)):[];
  function run(c,x,consent){
    const r=get(c);
    if(x.step==='shift'){
      if(c.e.state.period!==2)return fail('夜班车，晚上才出车。');
      if(r.last?.day===c.day)return fail('今晚已经交车了。');
      const all=calls(c),rides=x.rides;if(!all.length)return fail('今晚叫车的人太少，先歇一晚。');
      if(!Array.isArray(rides)||!rides.length||new Set(rides).size!==rides.length||rides.some(n=>!int(n,0,5))||hours(all,rides)>SHIFT)return fail('这几单跑不完，重新排一下。');
      const low=K.tired(c);if(low)return fail(low);
      const done=rides.map(n=>all[n]),full=hours(all,rides)===SHIFT,money=done.reduce((s,o)=>s+o.t[2],0)+(full?80:0);
      return write(c,()=>{
        K.spend(c);if(!N().credit(money,c.a.id,{source:'personal',ledger:'sidejob'}))return fail('车费没有入账。');
        for(const o of done)if(N().known(o.p.id)||N().recognize(o.p))N().gainRapport(o.p.id,2,{affection:false});
        c.p[KEY]={last:{day:c.day,who:done.filter(o=>o.t[5]).map(o=>o.p.id)},seen:[...new Set([...r.seen,...done.map(o=>o.i)])],earned:Math.min(1e9,r.earned+money)};
        return {ok:true,msg:'交车了。'+done.length+' 单，收入 ¥'+money+(full?'，一分钟也没有空跑，多奖 ¥80':'')+'。'};
      });
    }
    if(x.step==='after'){
      const p=waiting(c,r).find(q=>q.id===x.who);if(!p)return fail('今晚没有人在等你。');
      if(!['stay','coffee'].includes(x.how))return fail('请选择怎么过。');
      return K.ending(core,c,'nightTaxi',[p.id],consent,{stay:x.how==='stay'},true,'','计价器停了，'+p.name+'没有下车：「最后一段，不去别的地方。去你那里。」','你们把车停在江边，分着喝完一杯咖啡，'+p.name+'说，下次还叫你的车。',()=>{c.p[KEY]={...r,last:{...r.last,done:true}};return x.how==='coffee'?[K.bond(c,p.id,3)+'。']:[];});
    }
    return fail('请重新选择。');
  }
  function panel(c,st,E){
    const r=get(c),used=c.r.intimateDay===c.day,wait=waiting(c,r),sum=tip('听过的故事 '+r.seen.length+' / '+TRIPS.length+' · 一共跑了 ¥'+r.earned.toLocaleString('zh-CN'));
    if(r.last?.day===c.day)return sum+line(wait.length?'你正要锁车，手机亮了。':'今晚已经交车了，明晚再跑。')+wait.map(p=>face(p,E,'「你下班了吗？」')+list(btn('stay',E(p.id),'去接'+E(p.name)+'，今晚不回家',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)+btn('coffee',E(p.id),'一起喝杯咖啡','不记经历，关系 +3'))).join('');
    if(c.e.state.period!==2)return sum+line('夜班车，晚上才出车。');
    const all=calls(c),rides=(st.rides||[]).filter(n=>all[n]),left=SHIFT-hours(all,rides);
    if(!all.length)return sum+line('今晚叫车的人太少，先歇一晚。');
    return sum+tip('一晚 '+SHIFT+' 个钟头，刚好跑满多奖 ¥80。有些乘客，要的不只是一程车。')+dots(SHIFT-left,SHIFT,'用掉的钟头')+(rides.length?line(E(all[rides.at(-1)].t[4].replaceAll('{x}',all[rides.at(-1)].p.name))):'')+
      list(all.map((o,n)=>rides.includes(n)?'':btn('ride',n,o.t[0]+' · '+E(o.p.name),o.t[3]+' '+o.t[1]+' 个钟头 · ¥'+o.t[2]+(o.t[1]>left?' · 来不及':''),o.t[1]>left)).join('')+(rides.length?btn('shift','','交车，算今晚的账',left?'还剩 '+left+' 个钟头':'刚好跑满'):''));
  }
  function press(c,st,key,v){
    if(key==='ride')return {more:{rides:[...(st.rides||[]),Number(v)]}};
    if(key==='shift')return {extra:{step:'shift',rides:st.rides}};
    return {extra:{step:'after',who:v,how:key},who:[v]};
  }
  window.A5NightTaxi=page({id:'taxi',intro:'租一辆夜班车，接几位夜里还醒着的人。',panel,press,run,expose:{TRIPS:TRIPS.length,calls:()=>calls(window.A5FreePlay.desk.view()).map(o=>({who:o.p.id,h:o.t[1],pay:o.t[2],fate:o.t[5]}))}});
})();
