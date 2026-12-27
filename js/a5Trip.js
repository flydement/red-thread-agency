'use strict';
// A5.57 旅行：出发时一次付清，返程日固定。旅途中每天一件事；人不在县城时，上班、逛街和赴约都要等回来。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg}),GAP=10;
  // 每站两个选择：名称、结果、效果（energy 精力；bond 同伴感情；cost 花费）。
  const PLACES={
    island:{name:'灯塔小岛',price:560,keep:'蓝色海玻璃',stops:[
      {text:'渡船靠岸，灯塔边传来风铃声。',choices:[['爬上塔顶','在海风里许了同一个愿望。',{energy:-3,bond:3}],['码头喝茶','带着咸味的热茶让人松了口气。',{cost:12,energy:10}]]},
      {text:'退潮后，礁石间铺满了闪亮的碎片。',choices:[['找海玻璃','找到一块天空一样蓝的玻璃。',{bond:3}],['听浪','潮声里睡了一个好觉。',{energy:12}]]}]},
    town:{name:'青石古镇',price:260,keep:'一把油纸伞',stops:[
      {text:'石桥边的老街刚开门，豆花摊冒着热气。',choices:[['坐下吃碗豆花','豆花嫩得像云，老板娘多给了一勺桂花蜜。',{cost:15,energy:8}],['沿河慢慢走','乌篷船从桥洞里钻出来，船夫朝岸上挥了挥手。',{bond:2}]]},
      {text:'傍晚，染坊的蓝布在风里一排排地飘。',choices:[['自己染一块方巾','花纹歪了一点，反倒独一无二。',{cost:30,bond:3}],['在廊下歇一会儿','竹椅吱呀响，天色一点点暗下来。',{energy:12}]]}]},
    sea:{name:'白沙海边',price:480,keep:'一瓶细沙和贝壳',stops:[
      {text:'推开民宿的窗，海就在两百米外。',choices:[['脱了鞋去踩浪','浪花追着脚跟跑，裤脚全湿了。',{bond:3}],['睡个午觉','海风把窗帘吹得一鼓一鼓的。',{energy:15}]]},
      {text:'天没亮，渔船已经回港。',choices:[['去看日出','太阳从海里跳出来的那一刻，谁都没说话。',{bond:4,energy:-4}],['去码头买海鲜','称了两斤虾，借民宿厨房白灼。',{cost:60,energy:12}]]},
      {text:'最后一天退潮，沙滩露出一大片。',choices:[['捡贝壳','捡了满满一口袋，挑出最完整的几枚。',{bond:3}],['给家里寄明信片','写了半天，只写了一句：这里很好。',{cost:10,energy:6}]]}]},
    hill:{name:'云岭山里',price:320,keep:'一包新炒的山茶',stops:[
      {text:'盘山路转了十八个弯，山门前全是雾。',choices:[['爬到山顶','云在脚下翻，腿酸也值了。',{bond:4,energy:-6}],['在半山茶园停下','跟着茶农掐了一篮嫩芽。',{cost:20,bond:2}]]},
      {text:'清早的林子里，只有鸟叫。',choices:[['在木屋里多睡一会儿','醒来时，屋顶上的露水还在滴。',{energy:18}],['跟着向导认草药','记住了三种，另外七种转头就忘。',{bond:3}]]}]},
    city:{name:'省城',price:600,keep:'一张剧院票根',stops:[
      {text:'高铁到站，地铁图看得人眼花。',choices:[['去逛博物馆','在一只唐代的陶马前站了很久。',{bond:3}],['去吃老字号','排了四十分钟队，汤包一咬就流汁。',{cost:50,energy:10}]]},
      {text:'晚上，老剧院有一场话剧。',choices:[['买票去看','散场后走了两站路，一直在聊结局。',{cost:80,bond:5}],['回酒店休息','二十八楼的夜景，看着看着就困了。',{energy:15}]]},
      {text:'返程前还有半天。',choices:[['逛旧书店','找到一本小时候丢过的连环画。',{cost:25,bond:3}],['在公园长椅上发呆','难得什么都不用赶。',{energy:12}]]}]},
    harbor:{name:'南洋海岛',price:880,keep:'南洋香薰贝壳盒',intl:true,stops:[
      {text:'热带海风裹着椰香迎面扑来，港口停满白色帆船。',choices:[['坐玻璃船看珊瑚','水底的彩鱼成群掠过船底，两个人笑得像孩子。',{cost:80,bond:5}],['在椰林吊床吹风','喝完一整颗冰椰青，浑身倦意全消。',{cost:30,energy:16}]]},
      {text:'傍晚的异国夜市亮起暖黄灯串，街头乐队正弹着吉他。',choices:[['逛手作香料摊','挑了一盒海岛香薰，摊主还送了一朵鸡蛋花。',{cost:45,bond:4}],['海边露天烧烤','海风里配着冰饮吃碳烤大虾，格外惬意。',{cost:70,energy:14}]]},
      {text:'离岛前的清晨，海面像一面淡金色的镜子。',choices:[['拍一套海边合影','迎着朝阳按下快门，把这趟远行定格下来。',{bond:5}],['去海景咖啡馆慢坐','听着潮声写下几张明信片，慢悠悠准备返程。',{cost:35,energy:12}]]}]},
    cruise:{name:'海上邮轮',price:980,keep:'一张盖了章的旧船票',intl:true,stops:[
      {text:'汽笛一响，码头上的人越来越小。',choices:[['在船头吹风','海鸟跟着船飞了很远，谁都没有说话。',{bond:4}],['躺在甲板椅上','帽子盖着脸，一觉睡到了下午茶。',{energy:16}]]},
      {text:'船停在一座小岛外，接驳艇来回跑。',choices:[['上岛走一圈','白墙小镇绕一圈只要半小时，你们绕了两圈。',{cost:60,bond:5}],['留在船上看书','难得整条船都很安静。',{energy:14}]]},
      {text:'最后一个白天，海面像一匹蓝绸子。',choices:[['拍一张合影','水手帮忙按的快门，背景里正好有海豚。',{bond:4}],['去餐厅吃早茶','虾饺和海景一起端了上来。',{cost:50,energy:14}]]}]}
  };
  const profiles=()=>E()?.state?.n2?.profiles||{};
  const countNight=t=>Number.isInteger(t.night)?t.night:0;
  const clean=t=>t&&typeof t==='object'&&Object.hasOwn(PLACES,t.to)&&Number.isSafeInteger(t.from)&&Number.isSafeInteger(t.back)&&t.back>t.from&&t.back-t.from<=PLACES[t.to].stops.length?
    {to:t.to,from:t.from,back:t.back,night:countNight(t),mate:typeof t.mate==='string'?t.mate:'',log:(Array.isArray(t.log)?t.log:[]).filter(r=>r&&Number.isSafeInteger(r.day)&&(r.pick===0||r.pick===1)).slice(0,5)}:null;
  // 某人在某天是否在旅途中，本人和同伴都算。
  function awayOn(id,day){
    if(!id)return null;
    const own=clean(profiles()['p:'+id]?.a5Trip);if(own&&day>=own.from&&day<own.back)return own;
    for(const p of Object.values(profiles())){if(!p?.a5Trip||p.a5Trip.mate!==id)continue;const t=clean(p.a5Trip);if(t&&day>=t.from&&day<t.back)return t;}
    return null;
  }
  const away=id=>awayOn(id,E().state.day);
  const block=id=>{const t=away(id);return t?'正在'+PLACES[t.to].name+'旅行，第 '+t.back+' 天回来。':'';};
  const booked=(id,from,back)=>(E().state.n2Outings||[]).some(r=>r?.status==='accepted'&&[r.from,r.to].includes(id)&&r.day>=from&&r.day<back);
  function partner(id){
    const e=E(),has=r=>r&&[r.male?.id,r.female?.id].includes(id),m=e.state.marriages.find(r=>has(r)&&!e.isMarriageArchived(r)),row=m||e.state.dating.find(has);
    return row?{row,married:Boolean(m),other:row.male.id===id?row.female:row.male}:null;
  }
  const history=p=>(Array.isArray(p?.a5Trips)?p.a5Trips:[]).filter(t=>t&&Object.hasOwn(PLACES,t.to)&&Number.isSafeInteger(t.from)&&Number.isSafeInteger(t.back)).slice(0,30);
  const been=p=>new Set([...history(p).map(t=>t.to)]);
  function ctx(){const a=N()?.actor();if(!a||!N().selectedId()||!N().playable(a))return null;const p=N().profile(a.id);return {a,p,day:E().state.day,trip:clean(p.a5Trip)};}
  // 同伴：现任伴侣，或熟悉度 40 以上的熟人；双方都愿意出门。
  function mateBlock(c,id,days=3,q=N().lookup(id),pair=partner(c.a.id)){
    if(!q||q.id===c.a.id||!N().playable(q)||q.age<18)return '对方现在不能同行。';
    const love=pair?.other.id===id;
    if(!love&&(!N().known(id)||N().rapport(id)<40))return '熟悉度 40 以上才能一起旅行。';
    if(love&&pair.row.forced||[c.a,q].some(p=>p.n2OutingPreference===false||p.countyHouseholdPressure))return '有一方现在不想出远门。';
    if(N().isNearDeath?.(id))return '对方身体不适。';
    return window.A5Memory?.block(id)||(away(id)?q.name+'正在外地。':'')||(booked(id,c.day,c.day+days)?q.name+'这几天有约。':'');
  }
  const mates=()=>N().withRoster(()=>findMates());
  function findMates(){
    const c=ctx();if(!c)return [];const pair=partner(c.a.id),love=pair?.other.id;
    // 先用便宜的熟悉度筛，再逐人核对条件。
    return N().people().filter(p=>p.id===love||N().rapport(p.id)>=40).filter(p=>!mateBlock(c,p.id,Math.min(...Object.values(PLACES).map(x=>x.stops.length)),p,pair)).sort((x,y)=>(y.id===love)-(x.id===love)||N().rapport(y.id)-N().rapport(x.id)).slice(0,30);
  }
  const cost=(to,mate)=>PLACES[to].price*(mate?2:1);
  function goBlock(to,mate=''){
    const c=ctx();if(!c)return '满 18 岁的个人身份才能旅行。';if(!Object.hasOwn(PLACES,to))return '请选择目的地。';
    if(away(c.a.id))return block(c.a.id);
    const last=history(c.p)[0],days=PLACES[to].stops.length;
    if(last&&c.day<last.back+GAP&&c.day>=last.back)return '刚回来不久，第 '+(last.back+GAP)+' 天可以再出发。';
    if(N().isNearDeath?.(c.a.id)||N().getEnergy(c.a.id)<=10)return '精力需要多于 10 点。';
    if(booked(c.a.id,c.day,c.day+days))return '这几天已经答应了别人的约，先赴约或取消。';
    if(mate){const no=mateBlock(c,mate,days);if(no)return no;}
    return c.p.personalBalance<cost(to,mate)?'个人钱包余额不足 ¥'+cost(to,mate)+'。':'';
  }
  function start(to,mate=''){
    const no=goBlock(to,mate);if(no)return fail(no);const c=ctx();
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(!N().pay(cost(to,mate),c.a.id,{source:'personal',ledger:'trip'}))return fail('支付失败。');
      c.p.a5Trip={to,from:c.day,back:c.day+PLACES[to].stops.length,mate,log:[]};
      return {ok:true,msg:'出发去'+PLACES[to].name+'！第 '+c.p.a5Trip.back+' 天回来。'};
    },'保存失败，未扣费，也没有出发。');
  }
  const stopOf=c=>{const t=c?.trip;return t&&c.day<t.back?PLACES[t.to].stops[c.day-t.from]||null:null;};
  function choose(n){
    const c=ctx(),stop=c&&stopOf(c),x=[0,1].includes(n)&&stop?.choices[n];if(!x)return fail('现在不在旅途中。');
    if(c.trip.log.some(r=>r.day===c.day))return fail('今天已经玩过了，明天继续。');
    const fx=x[2];if(fx.cost&&c.p.personalBalance<fx.cost)return fail('个人钱包余额不足 ¥'+fx.cost+'。');
    if(fx.energy<0&&N().getEnergy(c.a.id)<=-fx.energy)return fail('精力不足，换个轻松的吧。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(fx.cost&&!N().pay(fx.cost,c.a.id,{source:'personal',ledger:'trip'}))return fail('支付失败。');
      const out=[];
      if(fx.energy){const was=N().getEnergy(c.a.id);if(fx.energy<0||was<100)N().setEnergy(c.a.id,fx.energy<0?was+fx.energy:Math.min(100,was+fx.energy));out.push('精力 '+(N().getEnergy(c.a.id)>=was?'+':'')+(N().getEnergy(c.a.id)-was));}
      const mate=c.trip.mate,q=mate&&N().lookup(mate),pair=partner(c.a.id);
      if(q&&fx.bond){
        const intlBonus=PLACES[c.trip.to]?.intl&&q.nationality&&q.nationality!=='中国'&&q.nationality!=='本地'?2:0;
        const delta=fx.bond+intlBonus;
        if(pair?.other.id===mate){const f=pair.married?'satisfaction':'affection',was=Number.isFinite(pair.row[f])?pair.row[f]:50;pair.row[f]=Math.min(100,was+delta);out.push((pair.married?'满意度':'好感度')+' +'+(pair.row[f]-was)+(intlBonus?'（异国同行共鸣）':''));}
        else out.push(q.name+'熟悉度 +'+N().gainRapport(mate,delta,{affection:false})+(intlBonus?'（异国同行共鸣）':''));
      }
      if(fx.cost)out.push('¥'+fx.cost);
      c.p.a5Trip={...c.trip,log:[...c.trip.log,{day:c.day,pick:n}]};
      return {ok:true,msg:x[1]+(out.length?' '+out.join(' · '):'')};
    },'保存失败，今天的行程未生效。');
  }
  function archive(p,t,back){
    const q=t.mate&&N().lookup(t.mate);
    p.a5Trips=[{to:t.to,from:t.from,back,mate:q?q.name:'',gifted:''},...history(p)].slice(0,30);delete p.a5Trip;
  }
  function showSouvenir(index){
    const c=ctx();if(!c)return fail('请先选择当前人物。');
    if(!window.R4Housing?.active?.(c.p,c.day))return fail('先租或买一处住所，才能把纪念品摆出来。');
    const rows=history(c.p),row=rows[index];
    if(!row||row.gifted)return fail('这份纪念品已经送出，不能再摆。');
    if(row.shown)return fail('这份纪念品已经摆在家里了。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      c.p.a5Trips=rows.map((r,i)=>i===index?{...r,shown:true}:r);
      return {ok:true,msg:'把「'+PLACES[row.to].keep+'」摆在了家里。客人来访时会看见。'};
    },'保存失败，纪念品没有摆出。');
  }
  const shelf=p=>history(p).filter(r=>r.shown&&!r.gifted);
  function giftSouvenir(index,peerId){
    const c=ctx();if(!c)return fail('请先选择当前人物。');
    const rows=history(c.p),row=rows[index];
    if(!row||row.gifted)return fail('这份伴手礼已经送过了。');
    const q=N().lookup(peerId);
    if(!q||q.id===c.a.id||!N().playable(q))return fail('请选择一位可赠送的对象。');
    const pair=partner(c.a.id),isPartner=pair?.other.id===peerId;
    if(!isPartner&&!N().known(peerId))return fail('需要先认识对方才能赠送伴手礼。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      const next=rows.map((r,i)=>i===index?{...r,gifted:q.name}:r);
      c.p.a5Trips=next.map(r=>r.gifted?{...r,shown:false}:r);
      let bonusText='';
      if(isPartner){
        const f=pair.married?'satisfaction':'affection',was=Number.isFinite(pair.row[f])?pair.row[f]:50;
        pair.row[f]=Math.min(100,was+5);
        bonusText=(pair.married?'满意度':'好感度')+' +'+(pair.row[f]-was);
      }else{
        bonusText='熟悉度 +'+N().gainRapport(peerId,5,{affection:false});
      }
      return {ok:true,msg:'把「'+PLACES[row.to].keep+'」送给了'+q.name+'（'+bonusText+'）。'};
    },'保存失败，伴手礼未送出。');
  }
  // 提前返程随时可以，不退费；今天就算到家。
  function leave(){
    const c=ctx();if(!c?.trip||c.day>=c.trip.back)return fail('现在不在旅途中。');
    return window.M3VenueInvites.saveAction(E(),()=>{archive(c.p,c.trip,c.day);return {ok:true,msg:'提前回到了县城。旅费不退。'};});
  }
  // 日期前进后调用：所有人物到期返程，只归档一次。
  function settle(e){
    const home=[];
    for(const [key,p] of Object.entries(e.state.n2?.profiles||{})){
      if(!p?.a5Trip)continue;const t=clean(p.a5Trip);
      if(!t){delete p.a5Trip;continue;}
      if(e.state.day>=t.back){archive(p,t,t.back);home.push((N()?.lookup?.(key.slice(2))?.name||'旅人')+'从'+PLACES[t.to].name+'回来了');}
    }
    if(home.length)e.emit?.('toast',{type:'info',text:home.slice(0,2).join('；')+(home.length>2?' 等 '+home.length+' 人':'')});
    return home.length;
  }
  const PICS={
    island:['傍晚的白灯塔','#ec9f73','#384262','<path fill="#196077" d="M0 96h320v54H0z"/><path fill="#263c48" d="M30 124l85-47 80 47Z"/><path fill="#fff4da" d="M99 92l8-65h17l8 65Z"/><path fill="#992f23" d="M98 28l17-14 18 14zm7 17h21v14h-21z"/><circle cx="255" cy="60" r="23" fill="#ffdf98"/>'],
    town:['石桥、河水和一排老屋','#d9c7a4','#8fb0ab','<path d="M0 70h60V44l20-14 20 14v26h36V40l22-14 22 14v30h140v24H0z" fill="#efe4cf"/><path d="M52 46l28-20 28 20zM128 42l30-20 30 20zM206 70l34-22 34 22z" fill="#5b4a42"/><path d="M196 104q44-46 88 0h-12q-32-30-64 0z" fill="#a69a88"/><rect y="100" width="320" height="50" fill="#6f9a99"/><path d="M60 122h54l-10 10H70z" fill="#4a3226"/><path d="M74 122q12-18 26 0z" fill="#2c1a12"/>'],
    sea:['海面上的太阳和沙滩','#ffcf9a','#7fb8cf','<circle cx="220" cy="62" r="20" fill="#fff0c2"/><rect y="68" width="320" height="50" fill="#4f93b3"/><path class="a5n-twinkle" d="M190 78h60M180 88h80M196 98h48" stroke="#ffe3ad" stroke-width="3"/><path d="M0 118q80-14 160 0t160 0v32H0z" fill="#f0d9a8"/><path d="M70 92h44l-8 10H78zM90 92V62l20 26z" fill="#fff8ea"/>'],
    hill:['云雾里的山和一间木屋','#cfdfe0','#8fae9a','<path d="M0 120L70 34l50 60 46-72 70 90 34-36 50 44v30H0z" fill="#5f8574"/><path d="M0 134l80-50 70 44 70-54 100 60v16H0z" fill="#3f6656"/><g fill="#fff" opacity=".75"><ellipse cx="70" cy="80" rx="60" ry="9"/><ellipse cx="236" cy="70" rx="70" ry="9"/></g><path d="M196 112h40v24h-40z" fill="#8d5a40"/><path d="M190 114l26-18 26 18z" fill="#4a3226"/><rect class="a5n-flicker" x="210" y="118" width="12" height="10" fill="#ffd98a"/>'],
    city:['夜里的高楼和亮着的窗','#1b2547','#53598c','<path d="M0 60h40v90H0zM46 34h38v116H46zM92 70h44v80H92zM142 20h34v130h-34zM184 54h46v96h-46zM238 38h32v112h-32zM276 66h44v84h-44z" fill="#10162c"/><g class="a5n-twinkle" fill="#ffd98a">'+Array.from({length:42},(_,i)=>'<rect x="'+(6+(i%14)*22.4)+'" y="'+(78+Math.floor(i/14)*20)+'" width="6" height="8"/>').join('')+'</g>'],
    harbor:['南洋海岛椰林与帆船','#ff9f6e','#327794','<circle cx="246" cy="52" r="22" fill="#ffe7a3"/><rect y="82" width="320" height="68" fill="#2b7a98"/><path d="M0 120q90-18 180 0t140-6v36H0z" fill="#ecd29a"/><path d="M58 122l-6-48M52 74q-18-8-28 4M52 74q16-14 30-4M52 74q-12-20 4-24" stroke="#2f5e3e" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M180 96h52l-10 12h-32z" fill="#6b3d28"/><path d="M204 96V60l22 30z" fill="#fff7e6"/>'],
    cruise:['傍晚海上的白色邮轮','#f6b38a','#44577f','<circle cx="66" cy="58" r="18" fill="#ffe3ad"/><rect y="98" width="320" height="52" fill="#2f4f74"/><path d="M92 92h176l-18 22H112z" fill="#fffaf0"/><path d="M118 78h122v14H112zM134 64h88v14h-94z" fill="#fff3e0"/><path d="M176 44h20v20h-20z" fill="#b8282d"/><g class="a5n-twinkle" fill="#e8a13d"><path d="M124 83h108v4H124zM140 69h76v4h-76z"/></g><path d="M40 124h70M150 132h90M240 122h50" stroke="#ffd9a8" stroke-width="3"/>']
  };
  const art=to=>{const [label,a,b,body]=PICS[to];return '<svg class="a5n-art" data-trip-art="'+to+'" viewBox="0 0 320 150" role="img" aria-label="'+label+'" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="a5r-'+to+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><rect width="320" height="150" fill="url(#a5r-'+to+')"/>'+body+'</svg>';};
  function summary(){const c=ctx();if(!c)return '';const t=away(c.a.id);return t?'在'+PLACES[t.to].name+' · 第 '+t.back+' 天回':'去过 '+been(c.p).size+' / '+Object.keys(PLACES).length;}
  // 与白天的景点选择分开。同行不代表同意，每次提交重新检查当前关系。
  function evening(c){
    const t=c?.trip,e=E();
    if(!t?.mate||c.day<t.from||c.day>=t.back||!window.HouseholdRelations?.adults(e))return null;
    const pair=partner(c.a.id),b=pair?.other,a=c.a,m=pair?.row;
    if(b?.id!==t.mate||m.forced||m.pendingConfirmation||[a,b].some(p=>!window.PrivateHistory.grown(p)||
      !N().playable(p)||p.needsParentConfirm||p.privateDailyIntimacyPreference===false||p.n2RelationshipPreference===false||
      N().isNearDeath?.(p.id)||window.TodayPressure?.blocked?.(e,p)))return null;
    if(!window.M3Experience.allowed(e,a,b)||!window.RelationshipOrientation.mutual(a,b)||window.A5Memory?.block(b.id)||
      Object.values(m.m34InvitePrefs||{}).includes(false)||window.M3PartnerInvites?.spaceUntil?.(m,c.day))return null;
    if(pair.married&&(!window.SpouseIntimacy.view(e,m.id,a.id,m)?.canAct||window.M3123Harmony?.hasBarrier(e,m)||window.MarriageReconciliation?.pending(e,m)))return null;
    const field=pair.married?'satisfaction':'affection';
    if(!(Number.isFinite(m[field])&&m[field]>=65))return null;
    return {b,m,field};
  }
  const nights=[
    ['窗前慢舞','对方笑着伸出手。你们关掉大灯，慢慢跳完一支舞。'],
    ['晚安吻','对方点点头，凑近吻了你。窗外的灯一盏盏熄了。'],
    ['今晚各自休息','互道晚安，明天照常出发。'],
    ['阳台星空夜谈','在阳台吹着晚风聊了很久，彼此把藏在心里的话都说了出来。']
  ];
  function night(i){
    const c=ctx(),pair=evening(c);
    if(!pair||c.trip.night===c.day||![0,1,2,3].includes(i))return fail('今晚没有可用的互动。');
    const {b,m,field}=pair;
    return window.M3VenueInvites.saveAction(E(),()=>{
      c.p.a5Trip={...c.trip,night:c.day};
      const gain=i===2?0:Math.min(2,Math.max(0,100-m[field]));
      m[field]+=gain;
      return {ok:true,msg:b.name+' · '+nights[i][1]+(gain?' · '+(pair.married?'满意度':'好感')+' +'+gain:'')};
    },'未保存，今晚可以重新选择。');
  }
  function nightPanel(c,esc){
    const x=evening(c);
    if(!x)return '';
    if(c.trip.night===c.day)return '<p>今晚已经安排好了。</p>';
    return '<details><summary>二人之夜 · 可选</summary><p>'+esc(x.b.name)+'愿意一起度过今晚。每天一次，不花钱，不占白天的行程。</p>'+
      nights.map(([label],i)=>'<button class="btn-subtle" type="button" data-trip-night="'+i+'">'+label+'</button>').join(' ')+'</details>';
  }
  function render(body,ui,note='',mate=''){
    const c=ctx(),esc=ui.escapeAttr;if(!c){body.innerHTML='<p>满 18 岁的个人身份才能旅行。</p>';return;}
    const t=away(c.a.id),own=c.trip&&c.day<c.trip.back,s=E().state,list=t?[]:mates(),seen=been(c.p),rows=history(c.p);if(!list.some(p=>p.id===mate))mate='';
    const stop=own&&stopOf(c),done=own&&c.trip.log.some(r=>r.day===c.day),q=t?.mate&&N().lookup(t.mate);
    const giftTargets=N().withRoster(()=>{
      const pair=partner(c.a.id),love=pair?.other.id;
      return N().people().filter(p=>p.id!==c.a.id&&N().playable(p)&&(p.id===love||N().known(p.id)))
        .sort((x,y)=>(y.id===love)-(x.id===love)||N().rapport(y.id)-N().rapport(x.id)).slice(0,20);
    });
    const totalPlaces=Object.keys(PLACES).length,seenPct=Math.round(seen.size/Math.max(1,totalPlaces)*100);
    const hero=`<div class="a5-trip-hero"><div><h3>出门旅行</h3><small>已打卡 ${seen.size} / ${totalPlaces} 处目的地（${seenPct}%） · 累计出行 ${rows.length} 次</small></div><span class="a5-trip-state${t?' is-away':''}">${t?'旅途中':'可规划出行'}</span></div><i class="a5-goal-bar is-total"><b style="width:${seenPct}%"></b></i>`;
    const dayDots=t?'<div class="a5-step-dots" aria-label="行程进度">'+Array.from({length:Math.max(1,t.back-t.from)},(_,i)=>{const cur=c.day-t.from;return '<i class="'+(i<cur?'is-done':i===cur?'is-now':'')+'"></i>';}).join('')+'</div>':'';
    body.innerHTML='<section class="a5-trip">'+hero+'<p role="status" data-trip-msg>'+esc(note)+'</p>'+(t?
      '<div class="a5-fish-stage">'+dayDots+'<h3>'+PLACES[t.to].name+' · 第 '+(c.day-t.from+1)+' / '+(t.back-t.from)+' 天</h3>'+art(t.to)+'<p class="item-desc">'+(q&&own?'和'+esc(q.name)+'同行 · ':'')+'第 '+t.back+' 天回到县城。旅途中不能上班、逛街和赴约。</p>'+
      (own?'<p class="a5-tg-line">'+stop.text+'</p>'+(done?'<p class="item-desc">今天玩过了，推进时段到明天继续。</p>':'<div class="a5-tg-list">'+stop.choices.map((x,i)=>'<button type="button" data-trip-pick="'+i+'"><strong>'+x[0]+'</strong><small>'+(x[2].cost?'¥'+x[2].cost:'')+'</small></button>').join('')+'</div>')+
        nightPanel(c,esc)+'<button type="button" class="btn-subtle" data-trip-home>提前返程（不退旅费）</button>':'<p class="item-desc">这趟由同伴安排行程。</p>')+'</div>':
      '<p class="item-desc">出发时付清旅费，每天玩一处，到日子自动回来。两次旅行之间休息 '+GAP+' 天。带回的纪念品可作为伴手礼送给伴侣或熟人。</p>'+
      '<label class="n2-label">和谁一起<select data-trip-mate><option value="">自己一个人</option>'+list.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===mate?'selected':'')+'>'+esc(p.name)+(partner(c.a.id)?.other.id===p.id?' · 伴侣':' · 熟悉度 '+N().rapport(p.id))+'</option>').join('')+'</select></label>'+
      '<div class="a5-trip-grid">'+Object.entries(PLACES).map(([id,x])=>{const b=N().withRoster(()=>goBlock(id,mate));return '<article class="'+(seen.has(id)?'is-visited':'')+'">'+art(id)+'<strong>'+x.name+(seen.has(id)?' <i>已打卡</i>':'')+'</strong><small>'+x.stops.length+' 天 · ¥'+cost(id,mate)+(x.intl?' · 国际海岛':'')+'</small><small class="a5-trip-keep">纪念品：'+esc(x.keep)+'</small>'+(b?'<small class="a5-trip-block">'+esc(b)+'</small>':'')+'<button type="button" class="btn-primary" data-trip-go="'+id+'" '+(b?'disabled':'')+'>出发</button></article>';}).join('')+'</div>')+
      '<h4>旅行纪念 · '+rows.length+'</h4>'+(rows.length?'<ul class="a5-tg-album">'+rows.slice(0,10).map((r,idx)=>'<li><small>第 '+r.from+'–'+r.back+' 天</small> '+PLACES[r.to].name+(r.mate?' · 和'+esc(r.mate):'')+' · '+PLACES[r.to].keep+(r.gifted?' <small>（已赠给 '+esc(r.gifted)+'）</small>':(r.shown&&!r.gifted?' <small>（已摆在家里）</small>':'')+(!t&&!r.gifted&&!r.shown?' <button type="button" class="btn-subtle" data-trip-show="'+idx+'">摆到家里</button>':'')+(!t&&giftTargets.length&&!r.gifted?' <span class="a5-trip-gift"><select data-trip-gift-peer="'+idx+'" aria-label="选择伴手礼接收人">'+giftTargets.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select><button type="button" class="btn-subtle" data-trip-gift="'+idx+'">送伴手礼 +5</button></span>':''))+'</li>').join('')+'</ul>':'<p class="item-desc">还没有出过远门。</p>')+'</section>';
    const live=()=>body.isConnected&&E().state===s&&s.day===c.day&&N().actor()?.id===c.a.id;
    const run=(b,fn)=>{if(b)b.onclick=()=>{if(!live())return;b.disabled=true;const r=fn();if(r.ok)ui.renderAll();render(body,ui,r.msg,mate);const m=body.querySelector('[data-trip-msg]'),box=body.closest('.r4-standard-modal-body');if(m&&box)box.scrollTop+=m.getBoundingClientRect().top-box.getBoundingClientRect().top-10;};};
    const sel=body.querySelector('[data-trip-mate]');if(sel)sel.onchange=()=>{if(live())render(body,ui,'',sel.value);};
    for(const b of body.querySelectorAll('[data-trip-go]'))run(b,()=>start(b.dataset.tripGo,mate));
    for(const b of body.querySelectorAll('[data-trip-pick]'))run(b,()=>choose(Number(b.dataset.tripPick)));
    for(const b of body.querySelectorAll('[data-trip-night]'))run(b,()=>night(Number(b.dataset.tripNight)));
    for(const b of body.querySelectorAll('[data-trip-gift]'))run(b,()=>{const idx=Number(b.dataset.tripGift);const peer=body.querySelector('[data-trip-gift-peer="'+idx+'"]')?.value||'';return giftSouvenir(idx,peer);});
    for(const b of body.querySelectorAll('[data-trip-show]'))run(b,()=>showSouvenir(Number(b.dataset.tripShow)));
    run(body.querySelector('[data-trip-home]'),leave);
  }
  window.A5Trip=Object.freeze({PLACES,away,awayOn,block,mates,goBlock,start,choose,night,giftSouvenir,showSouvenir,shelf,leave,settle,history,been,summary,render});
})();
