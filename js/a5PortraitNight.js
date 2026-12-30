'use strict';
// A5.197 夜色写真：和一位愿意来的成年人拍三张照片。每张先听一句想要的画面，再挑布景；拍中两张就能留下相册。
// 选项由日期和两个人算出，结算时重算；收集到 a5PortraitNight.seen。所有画面都停在镜头前，留白交给相纸之外。
(() => {
  const {page,pool,saved,int,write,face,dots,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,hash,name}=K,KEY='a5PortraitNight',FEE=260;
  // [布景名, 拍出来的样子, 对方给的提示]
  const LOOKS=[
    ['窗边侧脸','只留半张脸，窗帘把另一半轻轻遮住。','只留半张脸，像一句话还没有说完。'],
    ['雨后街灯','伞沿滴着水，两个人的影子被路灯拉到一起。','要有雨，有灯，再留一点并肩走路的距离。'],
    ['白衬衫背影','白衬衫，背影，手扶在门边，没有回头。','背影就好，先不要回头。'],
    ['黑色礼服','领口和袖扣都很整齐，像正要赴一场重要的约。','正式一点，像今晚真的要去赴约。'],
    ['旧毛衣','松松的旧毛衣，袖口盖住半只手，像刚从家里出来。','不要太整齐，像在家一样就好。'],
    ['红围巾','风把红围巾吹起来，两个人各抓着一端。','要有一点红色，别的都简单。'],
    ['镜前双人','镜子把镜头外的另一个人也照了进来。', '这一次，两个人都得进画面。'],
    ['天台有风','高处的风把头发吹乱，远处全是县城的灯。', '去高一点的地方，让风吹起来。'],
    ['清晨餐桌','天刚亮，两杯热饮，一副没收好的碗筷。','不要夜景，想留一张第二天早上的。']
  ];
  const company=c=>pool(c).filter(p=>N().known(p.id)).sort((a,b)=>N().rapport(b.id)-N().rapport(a.id));
  const get=c=>{
    const r=saved(c,KEY)||{},last=r.last&&typeof r.last==='object'&&int(r.last.day)&&typeof r.last.who==='string'&&int(r.last.hits,0,3)?{day:r.last.day,who:r.last.who,hits:r.last.hits,done:r.last.done===true}:null;
    return {day:int(r.day)?r.day:0,seen:(Array.isArray(r.seen)?r.seen:[]).filter(n=>int(n,0,LOOKS.length-1)),albums:int(r.albums)?r.albums:0,last};
  };
  function shots(c,who){
    const seed='portrait:'+c.day+':'+c.a.id+':'+who;
    return [0,1,2].map(i=>{
      const options=LOOKS.map((_,n)=>n).sort((a,b)=>hash(seed+':look:'+i+':'+a)-hash(seed+':look:'+i+':'+b)).slice(0,3);
      return {options,best:options[hash(seed+':best:'+i)%3]};
    });
  }
  function plan(c,who,picks){
    const ss=shots(c,who),ok=Array.isArray(picks)&&picks.length===3&&picks.every(n=>int(n,0,2));
    return {ok,shots:ss,chosen:ok?picks.map((n,i)=>ss[i].options[n]):[],hits:ok?ss.filter((s,i)=>s.best===s.options[picks[i]]).length:0};
  }
  function run(c,x,consent){
    const r=get(c);
    if(x.step==='show'){
      if(c.e.state.period!==2)return fail('夜色写真，晚上才开拍。');
      if(r.day===c.day)return fail('今天已经拍过一辑了，明天再约。');
      const p=company(c).find(q=>q.id===x.who);if(!p)return fail('请选一位认识、也愿意来拍照的成年人。');
      if(consent.length!==2||!consent.includes(p.id))return fail('请和对方一起确认，再开快门。');
      const s=plan(c,p.id,x.picks);if(!s.ok)return fail('三张照片还没有拍完。');
      if(N().balance(c.a.id,'personal')<FEE)return fail('个人钱包不够支付 ¥'+FEE+'。');
      const low=K.tired(c);if(low)return fail(low);
      return write(c,()=>{
        if(!N().pay(FEE,c.a.id,{source:'personal',ledger:'gift'}))return fail('影棚费用没有支付成功。');
        K.spend(c);N().gainRapport(p.id,s.hits===3?4:s.hits===2?2:1,{affection:false});
        const seen=s.hits>=2?[...new Set([...r.seen,...s.chosen])]:r.seen;
        c.p[KEY]={day:c.day,seen,albums:Math.min(1e9,r.albums+(s.hits===3?1:0)),last:{day:c.day,who:p.id,hits:s.hits,done:false}};
        return {ok:true,msg:'照片洗出来了，合拍 '+s.hits+' / 3 张。'+(s.hits===3?'三张都留下了，'+p.name+'挑了一张放进自己的口袋。':s.hits===2?'有两张，'+p.name+'想放进相册。':'光线没有完全对上，不过也留下了今晚的纪念。')};
      });
    }
    if(x.step==='after'){
      const last=r.last;if(r.day!==c.day||!last||last.day!==c.day||last.who!==x.who||last.hits!==3||last.done)return fail('今晚没有人在等你。');
      const p=company(c).find(q=>q.id===x.who);if(!p)return fail('对方现在不方便。');
      if(!['stay','frame'].includes(x.how))return fail('请选择照片以外的时间怎么过。');
      return K.ending(core,c,'portraitNight',[p.id],consent,{stay:x.how==='stay'},true,'',
        '影棚的灯一盏一盏灭掉，'+p.name+'把最后一张相纸扣在桌上：「这张不洗，只留给我们。」',
        x.how==='frame'?'你们挑了一张放进相框，挂在了谁回家都能看见的地方。':'你们关掉影棚的灯，约好下一辑去更远的地方拍。',
        ()=>{c.p[KEY]={...r,last:{...last,done:true}};return x.how==='frame'?[K.bond(c,p.id,3)+'。']:[];});
    }
    return fail('请重新选择。');
  }
  function panel(c,st,E){
    const r=get(c),used=c.r.intimateDay===c.day,sum=tip('留下的布景 '+r.seen.length+' / '+LOOKS.length+' · 合辑 '+r.albums);
    if(r.day===c.day){
      const last=r.last,p=last&&N().lookup(last.who);
      if(last?.hits===3&&!last.done&&p)return sum+line('快门声停了，'+E(p.name)+'还站在灯下。')+face(p,E,'「剩下的时间，不拍照了。」')+list(btn('stay',E(p.id),'熄灯，留下相纸以外的时间',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)+btn('frame',E(p.id),'挑一张装进相框','不记经历，关系 +3'));
      return sum+line('今天的相纸已经收好，明晚再换一卷。');
    }
    if(c.e.state.period!==2)return sum+line('夜色写真，晚上才开拍。');
    if(!st.on){
      const rows=company(c),poor=Number(c.p.personalBalance||0)<FEE;
      return line('一间小影棚，三张相纸。先听对方想要什么，再决定镜头。')+tip('三张里拍中两张，就能把布景留在相册。三张全中，收工以后还能再待一会儿。影棚 ¥'+FEE+'，拍完才收。')+
        (rows.length?list(rows.slice(0,12).map(p=>btn('go',E(p.id),'请'+E(p.name)+'入镜',poor?'个人钱包不够':E(p.job||'')+' · 熟悉度 '+N().rapport(p.id),poor)).join('')):line('还没有合适的熟人，先去认识几位成年人。'));
    }
    const p=N().lookup(st.who);if(!p)return sum+line('这一位现在不在。')+list(btn('back','','换一个人',''));
    const picks=st.picks||[],ss=shots(c,p.id);
    if(picks.length>=3)return sum+dots(3,3,'拍完几张')+line('三张都拍好了，快门按下去的时候，谁也没有催。')+list(btn('end','','开灯，看今晚的相纸','个人钱包 ¥'+FEE));
    const s=ss[picks.length];
    return sum+dots(picks.length,3,'拍完几张')+face(p,E,LOOKS[s.best][2])+list(s.options.map((n,i)=>btn('shot',i,LOOKS[n][0],LOOKS[n][1])).join(''));
  }
  function press(c,st,key,v){
    if(key==='go')return {more:{on:true,who:v,picks:[]},msg:'快门上弦了，第一张先听'+name(v)+'的。'};
    if(key==='back')return {more:{}};
    if(key==='shot'){
      const picks=st.picks||[];if(picks.length>=3)return {more:st};
      return {more:{...st,picks:[...picks,Number(v)]},msg:'快门响了一声，相纸在红色灯底下慢慢显影。'};
    }
    if(key==='end')return {extra:{step:'show',who:st.who,picks:st.picks},who:[st.who]};
    return {extra:{step:'after',who:v,how:key},who:[v]};
  }
  window.A5PortraitNight=page({id:'portrait',intro:'一间小影棚，三张相纸。先听对方想要什么，再决定镜头。',panel,press,run,
    expose:{LOOKS:LOOKS.length,plan:(who,picks)=>{const c=window.A5FreePlay.desk.view();return c?plan(c,who,picks):{ok:false,hits:0,chosen:[]};}}});
})();