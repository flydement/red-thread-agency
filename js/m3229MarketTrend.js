'use strict';
(()=>{
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const TRENDS=Object.freeze([
    Object.freeze({
      id:'sunny-street',
      tag:'晴朗舒适',
      title:'街景人气回暖',
      tip:'客流稳中有升，适合安排常规行程与接待。',
      focus:'peak',
      routeTarget:'hongxing',
      routeLabel:'去红星',
      routeAction:"window.M3225DailyBrief?.navigate?.('hongxing')"
    }),
    Object.freeze({
      id:'cool-evening',
      tag:'晚间微凉',
      title:'澡堂与红星调养更舒心',
      tip:'早晚温差明显，泡澡解乏后再休整更轻松。',
      focus:'bath',
      routeTarget:'bathhouse',
      routeLabel:'去搓澡',
      routeAction:"window.M3225DailyBrief?.navigate?.('bathhouse')"
    }),
    Object.freeze({
      id:'heritage-salon',
      tag:'雅集开张',
      title:'古城故事汇受关注',
      tip:'茶肆闲谈热闹，顺路保养状态更能赢得好感。',
      focus:'care',
      routeTarget:'clinic',
      routeLabel:'去华佗',
      routeAction:"window.M3225DailyBrief?.navigate?.('clinic')"
    }),
    Object.freeze({
      id:'loyal-guests',
      tag:'熟客回流',
      title:'状态满格更易获好评',
      tip:'熟客看重精气神，清洁与健康齐备时口碑涨得更快。',
      focus:'peak',
      routeTarget:'hongxing',
      routeLabel:'去红星',
      routeAction:"window.M3225DailyBrief?.navigate?.('hongxing')"
    }),
    Object.freeze({
      id:'calm-day',
      tag:'清闲好日',
      title:'适合休整与打理口碑',
      tip:'街面节奏舒缓，宜补打卡疗程或调养身体。',
      focus:'care',
      routeTarget:'clinic',
      routeLabel:'去华佗',
      routeAction:"window.M3225DailyBrief?.navigate?.('clinic')"
    }),
    Object.freeze({
      id:'misty-morning',
      tag:'晨雾轻扬',
      title:'泡澡去乏正当时',
      tip:'湿润清爽的早晨，一次彻底搓澡能让人焕然一新。',
      focus:'bath',
      routeTarget:'bathhouse',
      routeLabel:'去搓澡',
      routeAction:"window.M3225DailyBrief?.navigate?.('bathhouse')"
    })
  ]);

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
    const seed=resolveDaySeed(e);
    return TRENDS[seed%TRENDS.length];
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
      '</div>'+
      btn+
    '</div>';
  }

  window.M3229MarketTrend=Object.freeze({TRENDS,resolveDaySeed,today,isMatch,markup});
})();
