'use strict';
// A5.196 别墅周末：请 2–4 位愿意来的成年人，四个钟头里把气氛慢慢烧热，过了头就散场。对象不限伴侣。
// 每样活动的实际热度由日期和名单算出，结算时按选择重算；害羞的客人会让上限低一点。
(() => {
  const {page,pool,saved,int,write,face,dots,checks,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,at,hash,name}=K,KEY='a5Villa',FEE=300,HOURS=4,START=2,NEED=8,TOP=12;
  // 三类：升温、暖场、降温。每项：[名称, 场面]
  const KINDS=[['升温',3,5],['暖场',1,3],['降温',-2,0]];
  const ACTS=[
    [['熄灯捉迷藏','灯一灭，屋里全是压低的笑声。有人在窗帘后面抓住了{x}，好一会儿都没有喊「抓到了」。'],['泳池夜泳','{x}第一个跳下去，浮上来的时候，把湿透的上衣扔到了岸上。'],['传冰块','冰块用嘴传，传到{x}这里，已经化得只剩一点点，两个人不得不靠得很近。'],['贴身慢舞','音乐一换，大家就换舞伴。{x}换到你面前，再也没有换走。']],
    [['吧台调酒','{x}给每个人调了一杯，轮到你的那杯，杯口多了一个唇印。'],['围着炉火说秘密','{x}说了一个，屋里安静了几秒，然后所有人都往中间挪了挪。'],['互相画人体彩绘','说好只画手臂。{x}的那一笔，不小心画到了锁骨。'],['轮流按肩膀','坐成一圈，每个人按前面那个人。{x}说你的手太轻了，可以再重一点。']],
    [['去露台吹风','风很凉，{x}捧着热茶，把脚塞到了你的毯子底下。'],['煮一锅宵夜','大家挤在厨房里抢勺子，{x}的脸上沾了一点汤，几个人同时伸出手去擦。'],['看一部老电影','看到一半，{x}枕着一个人的腿，脚搭在另一个人身上，睡得很安心。'],['各自去冲个凉','水声停了，{x}裹着浴巾探出头来，问谁拿走了自己的衣服。']]
  ];
  const get=c=>{const r=saved(c,KEY)||{};return {day:int(r.day)?r.day:0,seen:(Array.isArray(r.seen)?r.seen:[]).filter(n=>int(n,0,11))};};
  const shy=id=>hash('shy:'+id)%3===0;
  const capOf=ids=>TOP-Math.min(2,ids.filter(shy).length);
  // 每小时三样，各来自一类，四个钟头不重样。
  function hour(c,ids,h){
    const seed='villa:'+c.day+':'+c.a.id+':'+[...ids].sort().join('|');
    return ACTS.map((row,k)=>{const n=(hash(seed+':'+k)+h)%4,[,lo,hi]=KINDS[k];return {k,no:k*4+n,name:row[n][0],text:row[n][1].replaceAll('{x}',name(at([...ids].sort(),seed+':w:'+k+h))),lo,hi,heat:lo+hash(seed+':heat:'+k+':'+h)%(hi-lo+1)};});
  }
  // picks：0–2 是活动，3 是问一圈（全场一次，不占钟头）。
  function play(c,ids,picks){
    let heat=START,h=0,asked=false,open=false,burst=false,ok=Array.isArray(picks)&&picks.length<=HOURS+1,seen=[];
    for(const k of ok?picks:[]){
      if(burst||h>=HOURS||![0,1,2,3].includes(k)||(k===3&&asked)){ok=false;break;}
      if(k===3){asked=open=true;continue;}
      const a=hour(c,ids,h)[k];heat=Math.max(0,heat+a.heat);seen.push(a.no);h++;open=false;burst=heat>capOf(ids);
    }
    return {ok,heat,h,asked,open,burst,seen,ready:!burst&&heat>=NEED};
  }
  const company=c=>pool(c).filter(p=>N().known(p.id)).sort((a,b)=>N().rapport(b.id)-N().rapport(a.id));
  function run(c,x,consent){
    const r=get(c),ids=[...new Set(Array.isArray(x.ids)?x.ids:[])],ok=company(c).map(p=>p.id);
    if(r.day===c.day)return fail('今天已经聚过了，明天再约。');
    if(ids.length<2||ids.length>4||ids.some(id=>!ok.includes(id)))return fail('请选 2 到 4 位认识、也愿意来的成年人。');
    if(N().balance(c.a.id,'personal')<FEE)return fail('个人钱包不够支付 ¥'+FEE+'。');
    const s=play(c,ids,x.picks);if(!s.ok||!(s.burst||s.h>=HOURS||s.ready))return fail('聚会还没有结束。');
    if(!['stay','hug','bye'].includes(x.how)||x.how==='hug'&&!s.ready)return fail('请选择怎么结束。');
    return K.ending(core,c,'villa',ids,consent,{stay:x.how==='stay'},s.ready,s.burst?'玩过了头，有人先走了，今晚到这里。':'气氛还没有起来，今晚先散了吧。',
      '楼上有四间房，后来只亮着一盏灯。门口的鞋子东一只西一只，每个人都重新点过了头。',x.how==='hug'?'大家在客厅的地毯上挤成一堆，盖着同一条大毯子睡着了。':'车灯一盏一盏开远了，别墅又安静下来。',
      ()=>{N().pay(FEE,c.a.id,{source:'personal',ledger:'gather'});c.p[KEY]={day:c.day,seen:[...new Set([...r.seen,...s.seen])]};const n=s.heat-NEED+1;return x.how==='hug'?ids.map(id=>K.bond(c,id,n)+'。'):[];});
  }
  function panel(c,st,E){
    const r=get(c),poor=Number(c.p.personalBalance||0)<FEE;
    if(r.day===c.day)return line('今天已经聚过了，明天再约。')+tip('玩过的花样 '+r.seen.length+' / 12');
    if(!st.on){
      const rows=company(c),mine=(st.mine||[]).filter(id=>rows.some(p=>p.id===id));
      return line('郊外的一栋别墅，一个周末，门关上以后就只有你们。')+tip('四个钟头，每个钟头挑一样。热度到 '+NEED+' 就能留下，过了上限就散场。食材 ¥'+FEE+'，散场时才收。')+(rows.length>1?checks(rows.slice(0,16),mine,4,E)+list(btn('go','','开门迎客',poor?'个人钱包不够':mine.length<2?'再选 '+(2-mine.length)+' 位':mine.length+' 位客人',poor||mine.length<2)):line('认识的人还太少，至少要两位。'));
    }
    const ids=st.ids,picks=st.picks||[],s=play(c,ids,picks),cap=capOf(ids),used=c.r.intimateDay===c.day,timid=ids.filter(shy);
    const head=dots(s.h,HOURS,'第几个钟头')+'<p class="a5-tg-line"><label>热度 '+s.heat+' / '+cap+' <progress max="'+cap+'" value="'+Math.min(cap,s.heat)+'" aria-label="热度"></progress></label></p>';
    const ends=(s.ready?btn('end','stay','今晚谁也不走',used?'今天的亲密结算已经用过':'每个人再确认一次，每人经历 +1',used)+btn('end','hug','挤在一起睡','不记经历，每人关系 +'+(s.heat-NEED+1)):'');
    if(s.burst||s.h>=HOURS)return head+line(s.burst?'玩过了头，有人红着脸说先走了，屋里一下子冷下来。':s.ready?'炉火正旺，谁也没有去拿外套。':'大家玩得很开心，只是都打起了哈欠。')+list(ends+btn('end','bye','送大家出门','不记经历'));
    return head+(timid.length?tip(timid.map(id=>E(name(id))).join('、')+'比较害羞，上限低一点。'):'')+list(hour(c,ids,s.h).map(a=>btn('do',a.k,a.name,KINDS[a.k][0]+' · 热度 '+(s.open?(a.heat>=0?'+':'')+a.heat:(a.lo>=0?'+':'')+a.lo+' 到 '+(a.hi>=0?'+':'')+a.hi))).join('')+(s.asked?'':btn('do',3,'先问一圈，大家想玩什么','看清这个钟头的准确热度，全场一次'))+ends+btn('back','','今天先不办了','不收钱，也不受罚'));
  }
  function press(c,st,key,v){
    if(key==='go')return {more:{on:true,ids:st.mine.slice(0,4),picks:[]},msg:'车一辆一辆停进院子，门在最后一个人身后关上了。'};
    if(key==='back')return {more:{}};
    if(key==='do'){const k=Number(v),picks=st.picks||[],s=play(c,st.ids,picks);return {more:{...st,picks:[...picks,k]},msg:k===3?'每个人都说了实话，有人说得很小声。':hour(c,st.ids,s.h)[k].text};}
    return {extra:{ids:st.ids,picks:st.picks,how:v},who:st.ids};
  }
  window.A5Villa=page({id:'villa',intro:'请 2 到 4 位愿意来的成年人，过一个不回家的周末。',panel,press,run,expose:{play:(ids,picks)=>play(window.A5FreePlay.desk.view(),ids,picks),cap:capOf}});
})();
