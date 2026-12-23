'use strict';
(()=>{
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ROUTES={peak:['hongxing','去红星'],bath:['bathhouse','去搓澡'],care:['clinic','去华佗']};
  // 每条风向只在对应天气出现；effect 由 M3TownEffects 实际结算。
  const trend=(id,weather,tag,title,tip,focus,effect)=>{
    const [routeTarget,routeLabel]=ROUTES[focus];
    return Object.freeze({id,weather,tag,title,tip,focus,effect:Object.freeze(effect),routeTarget,routeLabel,
      routeAction:"window.M3225DailyBrief?.navigate?.('"+routeTarget+"')"});
  };
  const TRENDS=Object.freeze([
    trend('sunny-street','sunny','晴朗舒适','街景人气回暖','天好人多，适合开门接单。','peak',{walkIn:1}),
    trend('loyal-guests','sunny','熟客回流','老主顾出手更大方','熟客看重精气神，今天办喜事谢媒费更高。','peak',{fee:0.03}),
    trend('sunny-stroll','sunny','暖阳漫步','出门见面心情好','太阳正好，安排一次见面更容易聊开。','peak',{date:1}),
    trend('cool-evening','breezy','晚间微凉','澡堂与红星调养更舒心','早晚温差明显，泡澡解乏后再赴约更从容。','bath',{date:1}),
    trend('breezy-market','breezy','微风逛街','街面客流渐旺','凉风正好，出门问姻缘的人多了。','peak',{walkIn:1}),
    trend('heritage-salon','rainy','雅集开张','古城故事汇受关注','雨天茶肆闲谈热闹，约会话题不断。','care',{date:2}),
    trend('misty-morning','rainy','雨雾轻扬','泡澡去乏正当时','街上人少，见面的人却更有耐心细聊。','bath',{walkIn:-1,date:2}),
    trend('hot-night','hot','暑夜纳凉','夜市冰室正热闹','午后偏闷，傍晚出门的人多。','bath',{walkIn:1}),
    trend('hot-shade','hot','盛夏偷闲','找个阴凉慢慢聊','天热宜静，冷饮配闲话最容易拉近距离。','care',{date:1}),
    trend('snow-tea','snowy','围炉煮茶','天冷更想有人陪','冬日里一壶热茶，约会格外温馨。','bath',{date:2}),
    trend('calm-day','snowy','清闲好日','适合定亲与打理口碑','街面清闲，长辈更愿意坐下来谈喜事。','care',{walkIn:-1,fee:0.05})
  ]);
  // 每月逢十是节令日，风向换成当月节令。
  function festivalTrend(e){
    const s=e?.state,fest=window.GAME_CONFIG?.FESTIVALS?.[s?.month];
    if(!fest||!s.dayOfMonth||s.dayOfMonth%10!==0)return null;
    return trend('festival-'+s.month,'',fest.name,'节令日全城热闹','逢十节令日，客流与约会都更旺。','peak',{walkIn:1,date:1});
  }

  function hashString(str){
    let h=0;
    const s=String(str);
    for(let i=0;i<s.length;i++){
      h=((h*31)+s.charCodeAt(i))>>>0;
    }
    return h;
  }

  function resolveDaySeed(e){
    if(!e||typeof e!=='object')return 0;
    const numCandidates=[e.state?.day,e.day,e.currentDay,e.time?.day,e.calendar?.day,e.clock?.day];
    for(const val of numCandidates){
      if(val!==undefined&&val!==null&&val!==''){
        const n=Number(val);
        if(Number.isFinite(n))return Math.abs(Math.floor(n));
      }
    }
    const strCandidates=[e.state?.date,e.date,e.currentDate,e.time?.date,e.calendar?.date];
    for(const val of strCandidates){
      if(val!==undefined&&val!==null&&String(val).trim()!==''){
        return hashString(String(val).trim());
      }
    }
    return 0;
  }

  function today(e){
    const fest=festivalTrend(e);
    if(fest)return fest;
    const pool=TRENDS.filter(t=>t.weather===(e?.state?.weather||'sunny'));
    const list=pool.length?pool:TRENDS.filter(t=>t.weather==='sunny');
    return list[resolveDaySeed(e)%list.length];
  }

  function readEnergy(e,actor){
    const raw=actor?.energy??actor?.stamina??(actor?.id&&window.N2?.getEnergy?window.N2.getEnergy(actor.id):null)??e?.energy??null;
    if(raw===null||raw===undefined||raw==='')return null;
    const n=Number(raw);
    return Number.isFinite(n)?n:null;
  }

  function isMatch(item,e,actorOrId){
    if(!item||!e)return false;
    const pulse=window.M3226AgencyPulse;
    const actor=pulse?.resolveActor?.(e,actorOrId)||(actorOrId&&typeof actorOrId==='object'?actorOrId:null);
    const actorId=actor?.id||(typeof actorOrId==='string'?actorOrId:'');
    if(!actorId&&!actor)return false;
    const isMinor=Boolean(actor&&actor.age!==undefined&&actor.age!==null&&actor.age!==''&&Number(actor.age)<18);
    const brief=window.M3225DailyBrief;
    const info=brief?.scan?brief.scan(e,actorId):{clinicPending:0,dirtyParts:0,zeroClean:0,zeroHealth:0,treatable:0};
    const health=window.M3174ProfileHealth;
    const st=actorId?health?.read?.(e,actorId):null;
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const energy=readEnergy(e,actor);

    if(item.focus==='bath'){
      return info.dirtyParts>0||info.zeroClean>0;
    }
    if(item.focus==='care'){
      return info.clinicPending>0||info.treatable>0||info.zeroHealth>0||(energy!==null&&energy<30);
    }
    if(item.focus==='peak'){
      if(isMinor)return false;
      return parts.length>0&&info.zeroHealth===0&&info.treatable===0&&info.zeroClean===0&&info.dirtyParts===0&&(energy===null||energy>=30);
    }
    return false;
  }

  function markup(e,actorOrId){
    const item=today(e);
    if(!item)return '';
    const matched=isMatch(item,e,actorOrId);
    const effect=window.M3TownEffects?.effectText(item.effect)||'';
    const matchPill=matched?'<span class="m3230-match-pill" data-m3230-match="1">今日契合</span>':'';
    const btn=item.routeAction
      ?'<button type="button" class="btn-subtle m3229-trend-btn" data-m3229-route="'+esc(item.routeTarget||item.id)+'" onclick="'+esc(item.routeAction)+'">'+esc(item.routeLabel)+'</button>'
      :'';
    return '<div class="m3229-trend-bar'+(matched?' m3230-trend-matched':'')+'" data-m3229-trend="'+esc(item.id)+'" data-m3230-matched="'+(matched?'1':'0')+'">'+
      '<div class="m3229-trend-main">'+
        '<div class="m3229-trend-head">'+
          '<span class="m3229-trend-tag">今日风向 · '+esc(item.tag)+'</span>'+
          matchPill+
          '<span class="m3229-trend-title">'+esc(item.title)+'</span>'+
        '</div>'+
        '<p class="m3229-trend-tip">'+esc(item.tip)+'</p>'+
        (effect?'<p class="m3248-trend-effect">今日生效：'+esc(effect)+'</p>':'')+
      '</div>'+
      btn+
    '</div>';
  }

  window.M3229MarketTrend=Object.freeze({TRENDS,resolveDaySeed,today,isMatch,markup});
})();
