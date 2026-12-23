'use strict';
// 县城效果 (M3.248)：把每日风向、个人口碑和天气换成可核对的数值。
// 只读计算，不消耗游戏随机数；活动计数由引擎在动作成功后调用 note 写入。
(()=>{
  const PERKS=Object.freeze([
    Object.freeze({date:0,fee:0,guest:false}),
    Object.freeze({date:1,fee:0,guest:false}),
    Object.freeze({date:1,fee:.03,guest:false}),
    Object.freeze({date:2,fee:.06,guest:true})
  ]);
  const INDOOR=new Set(['teahouse_date','cafe_corner','cinema_date','bookstore_date','milktea_date','banquet_room','pottery_studio']);
  const OUTDOOR=new Set(['park_walk','night_market','ancient_bookfair','riverside_cycling','street_stalls','hilltop_lookout','charity_bazaar']);
  const KINDS=new Set(['dates','matches','events','chats','registers']);
  const int=v=>Number.isFinite(Number(v))?Math.trunc(Number(v)):0;
  const signed=n=>(n>0?'+':'')+n;
  const trend=e=>window.M3229MarketTrend?.today?.(e)?.effect||{};
  const tier=(e,person)=>PERKS[window.M3226AgencyPulse?.reputation?.(e,person)?.tierIndex||0]||PERKS[0];

  function effectText(effect){
    const out=[];
    if(effect?.walkIn)out.push('上门客 '+signed(effect.walkIn));
    if(effect?.date)out.push('约会好感 '+signed(effect.date));
    if(effect?.fee)out.push('谢媒费 '+signed(Math.round(effect.fee*100))+'%');
    return out.join(' · ');
  }
  // 约会加成：风向 + 双方较高的口碑 + 天气与场地；状态欠佳时扣 1。
  function date(e,male,female,spotId=''){
    const notes=[];let value=0;
    const add=(label,n)=>{if(n){value+=n;notes.push(label+' '+signed(n));}};
    add('风向',int(trend(e).date));
    add('口碑',Math.max(tier(e,male).date,tier(e,female).date));
    const weather=e?.getCurrentWeather?.();
    if(OUTDOOR.has(spotId))add('天气',int(weather?.outdoorBonus));
    else if(INDOOR.has(spotId))add('天气',int(weather?.indoorBonus));
    if([male,female].some(p=>window.M3225Bonus?.evaluate?.(e,p)?.status==='warn'))add('状态欠佳',-1);
    return {value,note:notes.length?'（'+notes.join('、')+'）':''};
  }
  const fee=(e,male,female)=>1+(Number(trend(e).fee)||0)+Math.max(tier(e,male).fee,tier(e,female).fee);
  const walkIn=e=>int(trend(e).walkIn);
  // 在册的「头牌招牌」会员每 4 天引荐一位客人。
  function referrer(e){
    const s=e?.state;
    if(!s||s.day%4!==0)return null;
    return (s.members||[]).find(p=>p?.age>=18&&window.M3226AgencyPulse?.acts?.(e,p.id)>0&&tier(e,p).guest)||null;
  }
  function note(e,kind,amount=1){
    const s=e?.state,n=int(amount);
    if(!s||!KINDS.has(kind)||n<1)return;
    dayBase(e);
    s.m3Activity={...s.m3Activity,[kind]:int(s.m3Activity?.[kind])+n};
  }
  // 当日起点：跨日时由引擎建立，旧档首次读取时补建。
  function dayBase(e){
    const s=e.state;
    if(s.m3DayBase?.day!==s.day)s.m3DayBase={...s.m3Activity,day:s.day};
    return s.m3DayBase;
  }
  const todayCount=(e,kind)=>{
    const base=dayBase(e);
    return Math.max(0,int(e.state.m3Activity?.[kind])-int(base[kind]));
  };
  window.M3TownEffects=Object.freeze({PERKS,effectText,date,fee,walkIn,referrer,note,dayBase,todayCount});
})();
