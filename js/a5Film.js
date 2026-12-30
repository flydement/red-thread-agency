'use strict';
// A5.197 午夜放映室：请 2–4 位愿意来的成年人，挑一部片子，三场戏里照着客人的反应选。全场都满意，散场后还能留一位。
// 影片与选择由日期和名单算出，结算时重算；看过的影片存在 a5Film.seen。
(() => {
  const {page,pool,saved,int,write,face,dots,checks,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,name}=K,KEY='a5Film',FEE=120;
  // 每场：[场面, 三种做法, 最合适的一种]。影片本身都是县城里虚构的老片。
  const FILMS=[
    {name:'雨停之前',note:'一把伞，两个人，谁也没有说先走。',scenes:[
      ['伞面很小，雨却越下越大。','把伞往对方那边倾一点|提议一起跑|站在原地等雨停',0],
      ['鞋全湿了，路边只有一盏还亮着的灯。','把外套递过去|假装自己不冷|问要不要叫车',0],
      ['雨停了，谁都没有先迈步。','说明天还会下雨|把伞收起来，慢慢走|说今晚的雨真麻烦',1]
    ]},
    {name:'最后一班船',note:'江心的船，两个都要在下一站下船的人。',scenes:[
      ['舱里只剩一个靠窗的位置。','让给对方，自己站着|并肩挤一挤|先问对方想不想看江',2],
      ['风把一张旧船票吹到脚边。','捡起来收好|问是不是对方的|让它继续飞',0],
      ['靠岸的铃响了，两个人都没有起身。','说该下船了|问下一站叫什么|把行李先递过去',1]
    ]},
    {name:'月球背面',note:'一台旧放映机，一部谁都看不懂的科幻片。',scenes:[
      ['银幕上的宇航员关掉了无线电。','认真解释剧情|承认自己也看不懂|去添爆米花',1],
      ['有人问，月球背面会不会也有人在等。','说科学上没有答案|说也许有，只是收不到信|把声音调大',1],
      ['片尾字幕升起来，屋里很安静。','说这片子真闷|说刚才那句话像真的|打开灯收拾',2]
    ]},
    {name:'县城老友',note:'重逢、旧账，还有一顿总被打断的饭。',scenes:[
      ['老朋友提起一件你记错的事。','先笑着认账|把责任推给记性|翻出旧照片作证',0],
      ['有人问起这些年过得好不好。','说都挺好|说有一件一直没做好|问对方呢',2],
      ['散席的时候，大家都说明年再聚。','约一个具体的日子|说一定|只挥手',0]
    ]},
    {name:'天台来信',note:'一封没有署名的信，被风吹到了放映室。',scenes:[
      ['信封上只有一行很轻的字。','先问谁想拆|把信放到桌子中间|自己拆开念',1],
      ['信里约人天亮以前到天台。','说一定是恶作剧|问谁愿意一起去|把信收起来',1],
      ['天台的门开着，风把椅子吹得转了半圈。','先关好门|把两张椅子并在一起|问对方冷不冷',2]
    ]},
    {name:'未完成的歌',note:'驻唱歌手丢了半句歌词，散场以后还在找。',scenes:[
      ['她把空白的歌词本推到桌子中间。','替她写一个很押韵的结尾|问她想唱给谁|说歌词不重要',1],
      ['她哼了半句，停下来看你们。','接一个完全不同的调|跟着哼完同一句|鼓掌',1],
      ['最后一句终于有了着落。','问能不能署你的名|请她再唱一遍|把本子合上',1]
    ]}
  ];
  const company=c=>pool(c).filter(p=>N().known(p.id)).sort((a,b)=>N().rapport(b.id)-N().rapport(a.id));
  const get=c=>{
    const r=saved(c,KEY)||{},last=r.last&&typeof r.last==='object'&&int(r.last.day)&&Array.isArray(r.last.ids)&&int(r.last.film,0,FILMS.length-1)&&int(r.last.hits,0,3)?{day:r.last.day,ids:r.last.ids.filter(id=>typeof id==='string'),film:r.last.film,hits:r.last.hits,done:r.last.done===true}:null;
    return {day:int(r.day)?r.day:0,seen:(Array.isArray(r.seen)?r.seen:[]).filter(n=>int(n,0,FILMS.length-1)),nights:int(r.nights)?r.nights:0,last};
  };
  function plan(c,ids,film,picks){
    const f=FILMS[film],ok=!!f&&Array.isArray(ids)&&ids.length>=2&&ids.length<=4&&new Set(ids).size===ids.length&&Array.isArray(picks)&&picks.length===3&&picks.every(n=>int(n,0,2));
    return {ok,hits:ok?f.scenes.filter((s,i)=>s[2]===picks[i]).length:0};
  }
  function run(c,x,consent){
    const r=get(c);
    if(x.step==='show'){
      if(c.e.state.period!==2)return fail('午夜放映室，晚上才开场。');
      if(r.day===c.day)return fail('今晚已经放过一场了，明晚再约。');
      const ids=[...new Set(Array.isArray(x.ids)?x.ids:[])],known=company(c).map(p=>p.id);
      if(ids.length<2||ids.length>4||ids.some(id=>!known.includes(id)))return fail('请选 2 到 4 位认识、也愿意来看电影的成年人。');
      if(!Object.hasOwn(FILMS,x.film))return fail('请先挑一部片子。');
      if(consent.length!==ids.length+1||ids.some(id=>!consent.includes(id)))return fail('请每个人都确认，再关灯开场。');
      const s=plan(c,ids,x.film,x.picks);if(!s.ok)return fail('三场戏还没有看完。');
      if(N().balance(c.a.id,'personal')<FEE)return fail('个人钱包不够支付 ¥'+FEE+'。');
      const low=K.tired(c);if(low)return fail(low);
      return write(c,()=>{
        if(!N().pay(FEE,c.a.id,{source:'personal',ledger:'gather'}))return fail('零食和场地费用没有支付成功。');
        K.spend(c);for(const id of ids)N().gainRapport(id,s.hits===3?3:s.hits===2?2:1,{affection:false});
        c.p[KEY]={day:c.day,seen:s.hits>=2?[...new Set([...r.seen,Number(x.film)])]:r.seen,nights:Math.min(1e9,r.nights+1),last:{day:c.day,ids,film:Number(x.film),hits:s.hits,done:false}};
        return {ok:true,msg:'散场了，照顾到 '+s.hits+' / 3 场。'+(s.hits===3?'没有人先走，字幕放完了，大家还坐着。':s.hits===2?'这部片子，值得再约一次。':'电影一般，但这一晚也算过得去。')};
      });
    }
    if(x.step==='after'){
      const last=r.last;if(r.day!==c.day||!last||last.day!==c.day||last.hits!==3||last.done||!last.ids.includes(x.who))return fail('今晚没有人在等你。');
      const p=company(c).find(q=>q.id===x.who);if(!p)return fail('对方现在不方便。');
      if(!['stay','walk'].includes(x.how))return fail('请选择散场以后怎么过。');
      return K.ending(core,c,'film',[p.id],consent,{stay:x.how==='stay'},true,'',
        '字幕停在最后一行，'+p.name+'把放映室的门从里面带上：「这一场，只留我们两个人。」',
        x.how==='walk'?'你们沿着江边慢慢走，把电影的结尾，讲成了自己的结尾。':'你们在门口说了晚安，约好下一部还一起看。',
        ()=>{c.p[KEY]={...r,last:{...last,done:true}};return x.how==='walk'?[K.bond(c,p.id,3)+'。']:[];});
    }
    return fail('请重新选择。');
  }
  function panel(c,st,E){
    const r=get(c),used=c.r.intimateDay===c.day,sum=tip('看过的片子 '+r.seen.length+' / '+FILMS.length+' · 放映 '+r.nights+' 场');
    if(r.day===c.day){
      const last=r.last;
      if(last?.hits===3&&!last.done){
        const people=last.ids.map(id=>N().lookup(id)).filter(Boolean);
        return sum+line('字幕放完了，没有人先走。')+people.map(p=>face(p,E,'「下一场，还想和你一起看。」')+list(btn('stay',E(p.id),'和'+E(p.name)+'留在放映室',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)+btn('walk',E(p.id),'送'+E(p.name)+'沿江走一段','不记经历，关系 +3'))).join('');
      }
      return sum+line('今晚的放映室已经收好了，明晚再换一部。');
    }
    if(c.e.state.period!==2)return sum+line('午夜放映室，晚上才开场。');
    if(!st.on){
      const rows=company(c),mine=(st.mine||[]).filter(id=>rows.some(p=>p.id===id)),film=Object.hasOwn(FILMS,st.film)?st.film:-1,poor=Number(c.p.personalBalance||0)<FEE;
      if(film<0)return line('一间小放映室，一部老片，2 到 4 位愿意来的客人。')+tip('三场戏里照着反应来选，照顾到两场就算圆满。场地和零食 ¥'+FEE+'，散场才收。')+list(FILMS.map((f,i)=>btn('film',i,f.name,r.seen.includes(i)?'看过 · '+f.note:'还没看过 · '+f.note)).join(''));
      return '<h4>'+FILMS[film].name+'</h4>'+line(FILMS[film].note)+(rows.length>=2?checks(rows.slice(0,16),mine,4,E)+list(btn('go','','关灯，开场',poor?'个人钱包不够':mine.length<2?'再选 '+(2-mine.length)+' 位':'和 '+(mine.length-1)+' 位朋友一起',poor||mine.length<2)+btn('back','','换一部片子','')):line('认识的人还太少，至少要两位。')+list(btn('back','','换一部片子','')));
    }
    const ids=st.ids||[],f=FILMS[st.film];if(!f||ids.length<2)return line('这场没有排好。')+list(btn('back','','重新选片',''));
    const picks=st.picks||[];
    if(picks.length>=3)return sum+dots(3,3,'看到第几场')+line('片尾字幕慢慢往上走，没有人急着开灯。')+list(btn('end','','开灯，算今晚的账','个人钱包 ¥'+FEE));
    const s=f.scenes[picks.length],people=ids.map(id=>N().lookup(id)).filter(Boolean);
    return sum+dots(picks.length,3,'看到第几场')+people.map(p=>face(p,E,'')).join('')+line(s[0])+list(s[1].split('|').map((t,i)=>btn('pick',i,t)).join(''));
  }
  function press(c,st,key,v){
    if(key==='film')return {more:{film:Number(v)}};
    if(key==='back')return {more:{}};
    if(key==='go'){
      const ids=(st.mine||[]).slice(0,4),film=Number(st.film);
      if(ids.length<2||!Object.hasOwn(FILMS,film))return {more:st,msg:'人和片子都要先选好。'};
      return {more:{on:true,ids,film,picks:[]},msg:'放映机转起来了，第一排只留给你们。'};
    }
    if(key==='pick'){
      const picks=st.picks||[],f=FILMS[st.film];if(!f||picks.length>=3)return {more:st};
      const best=f.scenes[picks.length][2];
      return {more:{...st,picks:[...picks,Number(v)]},msg:Number(v)===best?'有人往你这边挪了挪，没有人看表。':'有人笑了一下，把爆米花推到了桌子中间。'};
    }
    if(key==='end')return {extra:{step:'show',ids:st.ids,film:st.film,picks:st.picks},who:st.ids};
    return {extra:{step:'after',who:v,how:key},who:[v]};
  }
  window.A5Film=page({id:'film',intro:'一间小放映室，一部老片，2 到 4 位愿意来的客人。照着反应来选，散场以后再决定往哪走。',panel,press,run,
    expose:{FILMS:FILMS.length,plan:(ids,film,picks)=>{const c=window.A5FreePlay.desk.view();return c?plan(c,ids,film,picks):{ok:false,hits:0};}}});
})();