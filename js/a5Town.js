'use strict';
// 风向与口碑 (A5.34)：每日风向随天气变化，个人口碑来自真实的上班和登台记录，两者都真的进入结算。
// 只读计算，不消耗随机数；活动次数由引擎在动作成功后调用 note 写入。
(()=>{
  const TRENDS=Object.freeze([
    {id:'sunny-street',weather:'sunny',tag:'晴朗舒适',title:'街景人气回暖',tip:'天好人多，适合开门接单。',effect:{walkIn:1}},
    {id:'loyal-guests',weather:'sunny',tag:'熟客回流',title:'老主顾出手更大方',tip:'熟客看重精气神，今天办喜事谢媒费更高。',effect:{fee:0.03}},
    {id:'sunny-stroll',weather:'sunny',tag:'暖阳漫步',title:'出门见面心情好',tip:'太阳正好，安排一次见面更容易聊开。',effect:{date:1}},
    {id:'cool-evening',weather:'breezy',tag:'晚间微凉',title:'泡澡解乏更舒心',tip:'早晚温差明显，泡澡解乏后再赴约更从容。',effect:{date:1}},
    {id:'breezy-market',weather:'breezy',tag:'微风逛街',title:'街面客流渐旺',tip:'凉风正好，出门问姻缘的人多了。',effect:{walkIn:1}},
    {id:'heritage-salon',weather:'rainy',tag:'雅集开张',title:'古城故事汇受关注',tip:'雨天茶肆闲谈热闹，约会话题不断。',effect:{date:2}},
    {id:'misty-morning',weather:'rainy',tag:'雨雾轻扬',title:'泡澡去乏正当时',tip:'街上人少，见面的人却更有耐心细聊。',effect:{walkIn:-1,date:2}},
    {id:'hot-night',weather:'hot',tag:'暑夜纳凉',title:'夜市冰室正热闹',tip:'午后偏闷，傍晚出门的人多。',effect:{walkIn:1}},
    {id:'hot-shade',weather:'hot',tag:'盛夏偷闲',title:'找个阴凉慢慢聊',tip:'天热宜静，冷饮配闲话最容易拉近距离。',effect:{date:1}},
    {id:'snow-tea',weather:'snowy',tag:'围炉煮茶',title:'天冷更想有人陪',tip:'冬日里一壶热茶，约会格外温馨。',effect:{date:2}},
    {id:'calm-day',weather:'snowy',tag:'清闲好日',title:'适合定亲与打理口碑',tip:'街面清闲，长辈更愿意坐下来谈喜事。',effect:{walkIn:-1,fee:0.05}}
  ].map(t=>Object.freeze({...t,effect:Object.freeze(t.effect)})));
  const TIERS=Object.freeze([
    {name:'初出茅庐',min:0,date:0,fee:0,guest:false,perk:'还没有加成。多上班、多登台，保持健康整洁。'},
    {name:'熟客盈门',min:15,date:1,fee:0,guest:false,perk:'约会好感 +1'},
    {name:'口碑稳固',min:45,date:1,fee:.03,guest:false,perk:'约会好感 +1，成婚谢媒费 +3%'},
    {name:'头牌招牌',min:90,date:2,fee:.06,guest:true,perk:'约会好感 +2，成婚谢媒费 +6%，在册时每 4 天引荐一位客人'}
  ].map(Object.freeze));
  const INDOOR=new Set(['teahouse_date','cafe_corner','cinema_date','bookstore_date','milktea_date','banquet_room','pottery_studio']);
  const OUTDOOR=new Set(['park_walk','night_market','ancient_bookfair','riverside_cycling','street_stalls','hilltop_lookout','charity_bazaar']);
  const KINDS=new Set(['dates','matches','events','registers','chats']);
  const E=()=>window.GameEngine,num=v=>Number.isFinite(Number(v))?Number(v):0,int=v=>Math.trunc(num(v)),signed=n=>(n>0?'+':'')+n;
  const esc=v=>window.GameUI.escapeAttr(String(v??''));

  // 每月逢十是节令日，风向换成当月节令。
  function trend(e=E()){
    const s=e.state,fest=window.GAME_CONFIG.FESTIVALS?.[s.month];
    if(fest&&s.dayOfMonth>0&&s.dayOfMonth%10===0)return {id:'festival-'+s.month,tag:fest.name,title:'节令日全城热闹',tip:'逢十节令日，客流与约会都更旺。',effect:{walkIn:1,date:1}};
    const pool=TRENDS.filter(t=>t.weather===s.weather),list=pool.length?pool:TRENDS.filter(t=>t.weather==='sunny');
    return list[Math.abs(int(s.day))%list.length];
  }
  function effectText(x){
    return [x?.walkIn&&'上门客 '+signed(x.walkIn),x?.date&&'约会好感 '+signed(x.date),x?.fee&&'谢媒费 '+signed(Math.round(x.fee*100))+'%'].filter(Boolean).join(' · ');
  }
  // 上班每约 12 点熟练度算一次，登台一场算一次。
  function acts(e,id){
    const s=e.state,p=s.n2?.profiles?.['p:'+id];let shows=num(p?.heritage3213?.shows);
    for(const row of Object.values(s.m393PerformanceStats?.['p:'+id]?.types||{}))shows+=num(row?.shows);
    // 接过家业的人带着长辈一半的资历。
    shows+=num(p?.a5Legacy?.acts);
    return Math.floor(shows+Object.values(p?.work?.skills||{}).reduce((n,v)=>n+num(v),0)/12);
  }
  function reputation(e,person){
    const done=person?.age>=18?acts(e,person.id):0,health=done?window.M3174ProfileHealth?.read?.(e,person.id):null;
    const clean=num(health?.overallCleanliness??100),fit=num(health?.overall??100);
    // 事务所名声和身体状态只给有真实经历的人加分，避免人人自动升档。
    const work=Math.min(80,done*2),agency=done?Math.min(10,num(e.state.stats?.totalDeals)*2):0,body=done?(clean>=90&&fit>=80?12:clean>=60&&fit>=50?6:0):0;
    const score=work+agency+body,index=TIERS.findLastIndex(t=>score>=t.min),next=TIERS[index+1]||null;
    return {score,index,...TIERS[index],next,acts:done,work,agency,body,progress:next?Math.round((score-TIERS[index].min)/(next.min-TIERS[index].min)*100):100};
  }
  const worn=(e,p)=>{const h=p?.id&&window.M3174ProfileHealth?.read?.(e,p.id);return Boolean(h&&(num(h.overall??100)<=30||num(h.overallCleanliness??100)<=30));};
  // 约会加成：风向 + 双方较高的口碑 + 天气与场地；任一方状态很差时扣 1。
  function date(e,male,female,spot=''){
    const notes=[];let value=0;const add=(label,n)=>{if(n){value+=n;notes.push(label+' '+signed(n));}};
    add('风向',int(trend(e).effect.date));
    add('口碑',Math.max(reputation(e,male).date,reputation(e,female).date));
    const w=e.getCurrentWeather?.();
    if(OUTDOOR.has(spot))add('天气',int(w?.outdoorBonus));else if(INDOOR.has(spot))add('天气',int(w?.indoorBonus));
    if(worn(e,male)||worn(e,female))add('状态欠佳',-1);
    return {value,note:notes.length?'（'+notes.join('、')+'）':''};
  }
  const fee=(e,male,female)=>1+num(trend(e).effect.fee)+Math.max(reputation(e,male).fee,reputation(e,female).fee);
  const walkIn=e=>int(trend(e).effect.walkIn);
  const referrer=e=>e.state.day%4===0&&(e.state.members||[]).find(p=>reputation(e,p).guest)||null;
  function note(e,kind,amount=1){
    const n=int(amount);
    if(KINDS.has(kind)&&n>0)e.state.m3Activity={...e.state.m3Activity,[kind]:int(e.state.m3Activity?.[kind])+n};
  }

  const repCard=(p,r)=>'<article class="a5m-card a5w-rep"><header><strong>'+esc(p.name)+'</strong><span class="a5w-tier is-'+r.index+'">'+r.name+'</span></header>'+
    '<i class="a5w-bar" role="presentation"><b style="width:'+r.progress+'%"></b></i><p class="a5m-note">'+r.score+' 分'+(r.next?' · 距「'+r.next.name+'」还差 '+(r.next.min-r.score)+' 分':' · 已是最高档')+'</p><p>'+esc(r.perk)+'</p>'+
    '<p class="a5m-note">上班与登台 '+r.acts+' 次（+'+r.work+'）· 事务所成单（+'+r.agency+'）· 健康整洁（+'+r.body+'）</p></article>';
  function render(body){
    const e=E(),t=trend(e),w=e.getCurrentWeather?.(),me=window.N2?.selectedId?.()?window.N2.actor():null;
    const people=me?[me]:(e.state.members||[]).filter(p=>p.age>=18).map(p=>[p,reputation(e,p)]).sort((a,b)=>b[1].score-a[1].score).slice(0,8).map(x=>x[0]);
    const shown=people.map(p=>[p,reputation(e,p)]).filter(([,r])=>me||r.acts>0);
    body.innerHTML='<div class="a5m-wrap" id="a5Town"><section class="a5w-trend"><small>第 '+esc(e.state.day)+' 天 · '+esc(w?.name||'')+'</small><h3>'+esc(t.tag)+'</h3><p>'+esc(t.title)+'，'+esc(t.tip)+'</p><strong>今日生效：'+esc(effectText(t.effect))+'</strong></section>'+
      '<h3>'+(me?'我的口碑':'会员口碑')+'</h3>'+(me&&me.age<18?'<section class="a5m-card"><p>满 18 岁后开始累计口碑。</p></section>':shown.length?shown.map(([p,r])=>repCard(p,r)).join(''):'<section class="a5m-card"><p>还没有会员积累口碑。选一位会员，用「个人行动」去上班或登台，分数就会涨。</p></section>')+
      '<details class="a5m-card"><summary>四档口碑与特权</summary><ul class="a5w-perks">'+TIERS.map(x=>'<li><strong>'+x.name+' · '+x.min+' 分</strong><small>'+esc(x.perk)+'</small></li>').join('')+'</ul><p class="a5m-note">约会和谢媒费按两人中较高的一位计算。</p></details></div>';
  }
  const summary=()=>{const t=trend();return t.tag+' · '+effectText(t.effect);};
  window.M3TownEffects=Object.freeze({TRENDS,TIERS,trend,effectText,acts,reputation,date,fee,walkIn,referrer,note,render,summary});
})();
