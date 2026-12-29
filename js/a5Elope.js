'use strict';
// A5.190 五夜私奔：和任何一位愿意同去的成年熟人，五晚五个地方，每晚留下一件纪念。不要求是伴侣。
(() => {
  const {page,pool,saved,int,shuffle,write,face,dots,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,hash,name}=K,KEY='a5Elope',COST=800,NIGHTS=5;
  // [地名, 场面, 三件事, 对方流露的意思, 最合心意的是第几件, 反应, 纪念]
  const PLACES={
    snow:['雪山木屋','炉火烧得很旺，窗外什么也看不见，只有雪。',['一起裹进那张羊皮毯里','出去堆雪人','整理行李'],'{x}搓着冻红的手，往炉边挪了挪，又往你这边挪了挪。',0,'毯子里很快就热了起来，{x}的外衣一件一件搭到了椅背上。','一块烧了一半的松木'],
    island:['无人的小岛','退潮了，沙滩上只有两行脚印。',['找贝壳','等天黑，一起下水','搭帐篷'],'{x}把鞋踢得老远，回头看了看海，又看了看你。',1,'海水是温的，月光也是。{x}的衣服留在岸上，人在水里朝你伸出手。','一枚缺了口的贝壳'],
    spring:['山里的温泉','露天的池子，石头上结着薄霜。',['各泡各的','聊聊明天的路线','替对方把头发挽起来'],'{x}低着头，后颈露在水汽外面，头发总往下掉。',2,'你的指尖碰到后颈，{x}往后靠，整个人都靠进了你怀里。','一根还带着水汽的发绳'],
    city:['不认识的大城市','三十八楼，窗帘是自动的，床大得有点过分。',['让窗帘开着，关掉灯','出去吃宵夜','看电视'],'{x}额头贴着玻璃，说：「他们都看不见我们吧？」',0,'整座城市都亮着，只有你们这一格是黑的。','一张没有还的房卡'],
    train:['夜行的火车','软卧包厢，门能反锁，铁轨响得很有节奏。',['早点睡，明天还要赶路','把下铺让给{x}','两个人挤一张铺'],'{x}坐在你的铺位上，说上铺太高，一点也没有要走的意思。',2,'铺位很窄，每一次转弯，你们都会靠得更近一点。','一张揉皱的车票'],
    desert:['沙漠里的帐篷','天黑以后冷得厉害，星星低得像要掉下来。',['数星星','拉开睡袋的拉链，让{x}钻进来','生火烧水'],'{x}的牙齿在打战，还嘴硬说一点也不冷。',1,'睡袋是单人的。{x}说，单人的正好。','一小瓶沙子'],
    farm:['果园边的旧房子','停电了，屋里全是苹果的味道。',['去找蜡烛','给家里打个电话','摸着黑，用嘴喂{x}一片苹果'],'{x}在黑暗里笑：「我饿了，可是看不见你在哪里。」',2,'苹果很甜，后来谁也没有吃完。','一片夹在书里的苹果叶'],
    boat:['湖心的船屋','水从地板底下流过去，整间屋子都在轻轻地晃。',['钓鱼','去甲板上吹风','躺下来，跟着船一起晃'],'{x}说有点晕，拉着你的手，往床边退了一步。',2,'后来分不清是船在晃，还是你们在晃。','一截解不开的缆绳'],
    temple:['竹林里的小院','院子很静，只听见竹叶和雨。',['把门闩上，点一炉香','参观后院','写一张明信片'],'{x}看了看那扇没有关严的门，又看了看你。',0,'香烧得很慢，{x}的头发散在竹席上，像一笔没有写完的字。','半截没有烧完的香'],
    vineyard:['葡萄园','夕阳落在一排一排的葡萄架上，酒桶堆得比人高。',['听主人讲怎么酿酒','买两瓶带走','躲到酒桶后面去'],'{x}勾了勾你的手指，朝没有人的那一头，使了个眼色。',2,'木桶是凉的，{x}的嘴唇是甜的，外面还有人在喊你们的名字。','一只染红了的木塞'],
    lighthouse:['旧灯塔','旋转楼梯有一百多级，光每隔十秒扫过来一次。',['数船','趁着灯转过去的那十秒','拍照'],'{x}靠着栏杆，每次光扫过来，都在看你。',1,'十秒暗，十秒亮。暗的时候，你们越靠越近；后来亮的时候，也没有分开。','一只生了锈的铜铃'],
    hanok:['有火炕的老屋','地板是热的，被褥铺在地上，窗纸透着月光。',['把两床被褥拼到一起','烤红薯','看月亮'],'{x}量了量两床被褥中间的缝，说：「有点远。」',0,'热气从地下升上来，{x}说太热了，一层一层，把自己剥了出来。','一角剪下来的窗纸']
  };
  const KEYS=Object.keys(PLACES); // A5.193 起十二处，每晚从三块路牌里挑一处
  const get=c=>{const r=saved(c,KEY);return r&&typeof r.mate==='string'&&int(r.last)&&int(r.start)&&Array.isArray(r.album)&&r.album.every(k=>Object.hasOwn(PLACES,k))&&r.album.length<NIGHTS?r:null;};
  const album=c=>(Array.isArray(c.p.a5ElopeAlbum)?c.p.a5ElopeAlbum:[]).filter(x=>x&&typeof x.name==='string'&&Object.hasOwn(PLACES,x.place));
  const choices=r=>shuffle(KEYS.filter(k=>!r.album.includes(k)),'go:'+r.start+':'+r.album.length).slice(0,3);
  function run(c,x,consent){
    const r=get(c);
    if(x.step==='start'){
      if(r)return fail('你们还在路上。');
      const p=N().lookup(x.who),no=p&&p.id!==c.a.id&&N().known(p.id)?core.block(c,p,true):'请选一位认识的成年人。';if(no)return fail(no);
      if(!consent.includes(p.id))return fail('要对方也愿意去才行。');
      return write(c,()=>{if(!N().pay(COST,c.a.id,{source:'personal',ledger:'trip'}))return fail('个人钱包不够支付 ¥'+COST+'。');c.p[KEY]={mate:p.id,start:c.day,last:0,album:[]};return {ok:true,msg:p.name+'只背了一个包，在路口等你：「去哪里都行。」'};});
    }
    if(!r)return fail('先找一个人一起走。');
    if(x.step==='home')return write(c,()=>{c.p[KEY]=null;return {ok:true,msg:'你们提前回了家，谁也没有怪谁。'};});
    if(x.step!=='night')return fail('请重新选择。');
    if(c.e.state.period!==2)return fail('白天在赶路，晚上再说。');
    if(r.last===c.day)return fail('今晚已经过去了，明晚换个地方。');
    if(!choices(r).includes(x.place))return fail('这条路到不了那里。');
    if(![0,1,2].includes(x.pick))return fail('先想好今晚做什么。');
    if(!['stay','hold'].includes(x.how))return fail('请选择今晚怎么过。');
    const q=PLACES[x.place],hit=x.pick===q[4],last=r.album.length===NIGHTS-1,who=name(r.mate);
    return K.ending(core,c,'elopeNight',[r.mate],consent,{stay:x.how==='stay'},hit,'今晚差了一点感觉，抱着睡吧。',q[5].replaceAll('{x}',who)+'你们又问了彼此一遍，答案都一样。','你们靠在一起睡着了，早上谁也不想先起来。',
      ()=>{const row={name:who,place:x.place,day:c.day};c.p.a5ElopeAlbum=[...album(c),row].slice(-40);c.p[KEY]=last?null:{...r,last:c.day,album:[...r.album,x.place]};
        return ['留下了：'+q[6]+'。',...(x.how==='hold'?[K.bond(c,r.mate,2)+'。']:[]),...(last?['第五夜过完了，你们坐最慢的一班车回家。'+K.bond(c,r.mate,5)+'。']:[])];});
  }
  function panel(c,st,E){
    const r=get(c),kept=album(c),used=c.r.intimateDay===c.day,book=kept.length?'<h4>纪念 · '+kept.length+' 件</h4>'+kept.slice(-6).reverse().map(x=>'<p class="a5-free-last">'+E(PLACES[x.place][6])+' · '+PLACES[x.place][0]+' · 和'+E(x.name)+'</p>').join(''):'';
    if(!r){
      const rows=pool(c).filter(p=>N().known(p.id)).sort((a,b)=>N().rapport(b.id)-N().rapport(a.id)),at=Math.min(Number(st.at)||0,Math.max(0,Math.ceil(rows.length/8)-1)),poor=c.p.personalBalance<COST;
      return line('五个晚上，五个没有人认识你们的地方。和谁去，由你们两个人决定。')+tip('车票 ¥'+COST+'，朋友、熟人、伴侣都可以。')+(rows.length?list(rows.slice(at*8,at*8+8).map(p=>btn('start',E(p.id),'和'+E(p.name)+'一起走',poor?'个人钱包不够':E(p.job||'')+' · 熟悉度 '+N().rapport(p.id),poor)).join('')+(rows.length>8?btn('turn',(at+1)%Math.ceil(rows.length/8),'换一批人',''):'')):line('还没有合适的熟人，先去认识几位成年人。'))+book;
    }
    const p=N().lookup(r.mate),home=btn('home','','提前回家','没有人受罚'),head=dots(r.album.length,NIGHTS,'第几夜');
    const no=p?core.block(c,p,true):'对方已经不在县城了。';if(no)return head+line(E(no))+list(home)+book;
    const me=head+face(p,E,'第 '+(r.album.length+1)+' / '+NIGHTS+' 夜');
    if(r.last===c.day)return me+line('今晚已经过去了，明晚换个地方。')+list(home)+book;
    if(c.e.state.period!==2)return me+line('白天在赶路，'+E(p.name)+'靠着你睡着了。晚上再说。')+list(home)+book;
    const go=choices(r);
    if(!go.includes(st.place))return me+line('岔路口有三块路牌。')+list(go.map(k=>btn('place',k,PLACES[k][0])).join('')+home)+book;
    const q=PLACES[st.place],t=s=>E(s.replaceAll('{x}',p.name));
    if(st.pick===undefined)return me+line(q[1])+line(t(q[3]))+list(q[2].map((s,i)=>btn('do',i,t(s))).join('')+btn('back','','换一块路牌',''));
    const hit=st.pick===q[4];
    return me+line(hit?t(q[5]):E(p.name)+'陪着你做完了，只是打了个哈欠。')+list((hit?btn('end','stay','这一夜，不只是睡觉',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used):'')+btn('end','hold','抱着睡到天亮','不记经历，关系 +2'));
  }
  function press(c,st,key,v){
    if(key==='turn')return {more:{at:Number(v)}};
    if(key==='place')return {more:{place:v}};
    if(key==='back')return {more:{}};
    if(key==='do')return {more:{place:st.place,pick:Number(v)}};
    if(key==='start')return {extra:{step:'start',who:v},who:[v]};
    if(key==='home')return {extra:{step:'home'}};
    return {extra:{step:'night',place:st.place,pick:st.pick,how:v},who:[get(c).mate]};
  }
  window.A5Elope=page({id:'elope',intro:'五夜五个地方，和一位愿意同去的成年人。',panel,press,run,expose:{PLACES:KEYS.length,best:k=>PLACES[k][4]}});
})();
