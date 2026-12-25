'use strict';
// A5.54 家庭与房产：装修效果、每周维护费、在家的家庭活动。
// 只有自己选择的新装修才有维护费；原有住房和家具不加收任何费用，也不产生欠款。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg}),WEEK=7;
  const money=n=>'¥'+Number(n||0).toLocaleString('zh-CN');
  const STYLES={
    rest:{name:'静眠',desc:'厚窗帘、软地毯，夜里更安静',effect:'夜间精力 +5',energy:5},
    family:{name:'团圆',desc:'大餐桌、暖黄的灯，适合一家人',effect:'和伴侣、孩子在家活动，感情多 +2',bond:2},
    guest:{name:'待客',desc:'茶台和宽沙发，朋友来了坐得住',effect:'在家招待熟人，熟悉度多 +2',guest:2}
  };
  const COST={room:{price:2000,fee:70},apartment:{price:6000,fee:150},courtyard:{price:12000,fee:280}};
  // need：需要的家具或住房；kind：partner / kids / guest / solo
  const NEED_LABEL={
    courtyard:'小院住宅',bed:'舒适床具',sofa:'客厅沙发',wardrobe:'实木衣帽间',
    kitchen:'厨房设备',bath:'暖水浴缸',teaBar:'居家茶台',study:'书桌书架',audio:'黑胶唱片机'
  };
  const ACTS={
    dinner:{name:'做顿家常饭',kind:'partner',need:'kitchen',cost:30,energy:6,gain:3,line:'三菜一汤摆上桌，{p}先尝了一口汤，点了点头。'},
    movie:{name:'窝在沙发看电影',kind:'partner',need:'sofa',cost:0,energy:3,gain:2,line:'片尾曲放完了，{p}靠着你，谁也没去关灯。'},
    vinyl:{name:'共听黑胶唱片',kind:'partner',need:'audio',cost:0,energy:3,gain:3,line:'唱针落下，屋里漫开暖暖的旋律。{p}跟着轻哼了半首。'},
    garden:{name:'一起打理小院',kind:'partner',need:'courtyard',cost:20,energy:8,gain:4,line:'月季搭好了架子。{p}说，等开花那天要拍张照。'},
    kids:{name:'陪孩子玩',kind:'kids',need:'',cost:0,energy:5,gain:3,line:'积木城堡搭到第五层才倒。孩子笑个不停，非要再来一次。'},
    brew:{name:'煮壶清茶静心',kind:'solo',need:'teaBar',cost:10,energy:0,restoreEnergy:8,skill:'lifeSkill',skillGain:1,line:'水汽氤氲里静坐半刻，心里浮躁散去不少。'},
    read:{name:'灯下读书记账',kind:'solo',need:'study',cost:0,energy:4,skill:'lifeSkill',skillGain:2,line:'翻完两章闲书，顺手把近期的花销理顺了。'},
    soak:{name:'热汤泡澡解乏',kind:'solo',need:'bath',cost:15,energy:0,restoreEnergy:12,cleanGain:15,line:'热水漫过肩头，一整天的疲惫都松开了。'},
    dressup:{name:'衣帽间试装整理',kind:'solo',need:'wardrobe',cost:0,energy:3,skill:'socialSkill',skillGain:2,line:'把当季衣裳配好了两套，出门待人更有底气。'},
    tea:{name:'请熟人来喝茶',kind:'guest',need:'',cost:20,energy:4,gain:3,line:'{p}带了一袋橘子来，你们从天气聊到了小时候。'},
    table:{name:'请熟人来吃饭',kind:'guest',need:'kitchen',cost:60,energy:8,gain:5,line:'{p}连添了两碗饭，临走还问那道菜是怎么做的。'},
    talk:{name:'关门聊私房话',kind:'guest',adult:true,need:'',cost:0,energy:4,gain:4,line:'门关上，灯调暗。你和{p}聊起各自喜欢什么、不喜欢什么，说到脸红也没有岔开。'},
    stay:{name:'亲密招待',kind:'guest',adult:true,intimate:true,need:'',cost:0,energy:5,gain:4,line:'你先问{p}愿不愿意，对方点头，又回问了你一遍。你把今晚的招待留给了彼此的体温，灯很晚才亮起来。',
      shy:'你问{p}愿不愿意留下。对方笑着摇头，说今天只想坐坐。你们喝完了那壶茶。'}
  };
  const ADULT_ACTS={
    candle:{name:'烛光慢舞与轻吻',need:'',energy:3,gain:3,line:'客厅只留一盏暖灯，{p}牵着你的手慢慢转了两圈，在耳边轻吻了一下。'},
    bath_duo:{name:'双人暖汤共浴',need:'bath',energy:4,gain:4,cleanGain:20,line:'温热的水雾把窗玻璃蒙上了一层白。{p}靠在你怀里，替你把肩上的水珠拂开。'},
    vinyl_night:{name:'黑胶微醺夜话',need:'audio',energy:3,gain:4,compatGain:1,line:'老唱片转到最后一面，酒杯见了底，{p}凑近轻声说了句平时不好意思开口的话。'},
    bedroom_whisper:{name:'枕边深谈与相拥',need:'bed',energy:5,gain:5,decorBonus:1,line:'大灯熄了，只剩窗外一点路灯光。{p}把你抱得更紧了些，夜很长，谁都没急着睡。'},
    rest_apart:{name:'今晚各自早睡',need:'',energy:0,gain:0,line:'和{p}互道晚安，今晚好好休息，明天照常相处。'}
  };
  const cleanDecor=(d,home)=>d&&typeof d==='object'&&Object.hasOwn(STYLES,d.style)&&Object.hasOwn(COST,home)&&Number.isSafeInteger(d.until)&&d.until>=1?
    {style:d.style,until:d.until,auto:d.auto===true}:null;
  const decorOn=(h,day)=>h?.decor&&day<h.decor.until?STYLES[h.decor.style]:null;
  const nightEnergy=(h,day)=>decorOn(h,day)?.energy||0;
  // 过夜结算：到期且本人开了自动续费、钱够才扣；不够就停用效果，不欠款。返回要保存的装修记录。
  function settle(p,h,day,id){
    const d=h.decor;if(!d||day<d.until||!d.auto||!window.R4Housing.active(p,day))return d;
    const fee=COST[h.home].fee;
    return N().pay(fee,id,{source:'personal',ledger:'home_upkeep'})?{...d,until:day+WEEK}:d;
  }
  const ctx=()=>{const a=N()?.actor();if(!a||!N().selectedId()||!N().playable(a))return null;const p=N().profile(a.id);return {a,p,h:window.R4Housing.read(p),on:window.R4Housing.active(p),day:E().state.day};};
  function decorate(style){
    const c=ctx();if(!c?.on)return fail('先租或买一处住所，才能装修。');
    if(!Object.hasOwn(STYLES,style))return fail('请选择一种装修。');
    if(c.h.decor?.style===style)return fail('现在就是这种装修。');
    const q=COST[c.h.home];if(c.p.personalBalance<q.price)return fail('个人钱包余额不足 '+money(q.price)+'。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(!N().pay(q.price,c.a.id,{source:'personal',ledger:'housing'}))return fail('支付失败。');
      c.p.r4Housing88={...c.h,decor:{style,until:c.day+WEEK,auto:false}};
      return {ok:true,msg:'已装修成「'+STYLES[style].name+'」，含 '+WEEK+' 天维护。'};
    },'保存失败，金额与装修均未变动。');
  }
  function upkeep(kind){
    const c=ctx();if(!c?.on||!c.h.decor)return fail('现在没有装修需要维护。');
    if(kind==='auto')return window.M3VenueInvites.saveAction(E(),()=>{const auto=!c.h.decor.auto;c.p.r4Housing88={...c.h,decor:{...c.h.decor,auto}};return {ok:true,msg:auto?'已开启自动续费，钱不够时只会停用效果。':'已关闭自动续费。'};});
    const fee=COST[c.h.home].fee,from=Math.max(c.day,c.h.decor.until);
    if(from-c.day>WEEK)return fail('维护已经预付到第 '+(c.h.decor.until-1)+' 天，不用多付。');
    if(c.p.personalBalance<fee)return fail('个人钱包余额不足 '+money(fee)+'。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(!N().pay(fee,c.a.id,{source:'personal',ledger:'home_upkeep'}))return fail('支付失败。');
      c.p.r4Housing88={...c.h,decor:{...c.h.decor,until:from+WEEK}};
      return {ok:true,msg:'维护已付到第 '+(from+WEEK-1)+' 天。'};
    });
  }
  const pairOf=id=>{
    const e=E(),has=r=>r&&[r.male?.id,r.female?.id].includes(id),m=e.state.marriages.find(r=>has(r)&&!e.isMarriageArchived(r));
    const row=m||e.state.dating.find(has);return row?{row,married:Boolean(m),other:row.male.id===id?row.female:row.male}:null;
  };
  const kids=pair=>pair?.married?(Array.isArray(pair.row.children)?pair.row.children:[]).filter(Boolean).length:0;
  const today=(list,day)=>Array.isArray(list)&&list.some(r=>r?.day===day);
  const okPerson=p=>p&&!window.A5Trip?.away(p.id)&&p.n2VisitPreference!==false&&p.n2TalkPreference!==false&&!p.countyHouseholdPressure&&!p.arrested&&p.status!=='arrested';
  const guests=()=>N().withRoster(()=>findGuests());
  const findGuests=()=>{const c=ctx();if(!c)return [];const mine=pairOf(c.a.id)?.other?.id;
    return (N().people()||[]).filter(p=>p.id!==c.a.id&&p.id!==mine&&p.age>=18&&N().rapport(p.id)>=15&&N().known(p.id)&&okPerson(p)).sort((x,y)=>N().rapport(y.id)-N().rapport(x.id));};
  let shown=null; // 同一次绘制里只算一遍客人名单
  const SEATS={away:{name:'离开',note:'今晚不在家',line:'{m}今晚去了朋友家，走前说玩得开心。'},watch:{name:'旁观',note:'在场，不参与',line:'{m}坐在一旁的椅子上，安静地看着，偶尔和你对上眼神。'},join:{name:'参与',note:'三个人都愿意才行',line:'{m}也点了头，三个人都说了愿意。'}};
  const host=()=>window.A5NightGather?.HOST;
  const seatBlock=(peer,seat)=>{if(!Object.hasOwn(SEATS,seat))return '请选择伴侣今晚怎么安排。';if(seat==='away')return '';const pair=pairOf(ctx()?.a.id);return pair&&!pair.row.forced?host().seat(pair.other,N().lookup(peer),seat==='join'):'需要现任伴侣。';};
  // 能参加这项招待的客人。成人项目另查年龄、意愿、取向和婚姻约定。
  const roster=id=>{const x=ACTS[id],list=shown||guests();return x?.adult?N().withRoster(()=>list.filter(p=>!host().block(p,Boolean(x.intimate)))):list;};
  function needBlock(c,need){
    if(!need)return '';
    if(need==='courtyard')return c.h.home==='courtyard'?'':'需要小院住宅';
    return c.h.upgrades[need]>0?'':'需要'+(NEED_LABEL[need]||need);
  }
  function actBlock(id,peer=''){
    const c=ctx(),x=Object.hasOwn(ACTS,id)&&ACTS[id];if(!x)return '请选择一项活动。';
    const trip=c&&window.A5Trip?.block(c.a.id);if(trip)return trip;
    if(!c?.on)return '先租或买一处住所。';
    const lack=needBlock(c,x.need);if(lack)return lack;
    if(x.kind==='solo'){
      if(today(c.p.homeSolo86,c.day))return '今天已经做过一次独处日常了。';
      if(x.energy>0&&N().getEnergy(c.a.id)<=x.energy)return '精力不足，需要多于 '+x.energy+' 点。';
      return c.p.personalBalance<x.cost?'个人钱包余额不足 '+money(x.cost)+'。':'';
    }
    if(x.kind==='guest'){
      if(today(c.p.homeGuests54,c.day))return '今天已经招待过客人了。';
      if(x.adult&&!window.A5NightGather?.available())return '须本人成年、不在读，并先开启成人剧情。';
      if(peer){const q=guests().find(p=>p.id===peer);if(!q)return '对方现在不方便来做客。';if(window.A5Memory?.block(peer))return window.A5Memory.block(peer);const bar=x.adult&&host().block(q,Boolean(x.intimate));if(bar)return bar;}
      else if(!(shown||guests()).length)return '还没有熟悉度 15 以上、愿意来做客的人。';
      else if(x.adult&&!roster(id).length)return '现在没有合适又愿意的客人。';
    }else{
      const pair=pairOf(c.a.id);
      if(!pair)return x.kind==='kids'?'成家有了孩子以后再来。':'需要现任伴侣。';
      if(x.kind==='kids'&&!kids(pair))return '家里还没有孩子。';
      if(c.a.age<18||pair.other.age<18)return '双方须满 18 岁。';
      if(pair.row.forced||!okPerson(c.a)||!okPerson(pair.other))return '有一方今天不方便在家聚。';
      if(window.A5Memory?.block(pair.other.id))return window.A5Memory.block(pair.other.id);
      if(today(pair.married?pair.row.n2FamilyDays:pair.row.n2DatingDays,c.day))return '今天已经一起度过一段时光了。';
    }
    if(N().getEnergy(c.a.id)<=x.energy)return '精力不足，需要多于 '+x.energy+' 点。';
    return c.p.personalBalance<x.cost?'个人钱包余额不足 '+money(x.cost)+'。':'';
  }
  function boostCleanliness(p,gain){
    if(!gain||!p)return 0;
    const h=p.health174&&typeof p.health174==='object'&&!Array.isArray(p.health174)?p.health174:null;
    const clean=h?.cleanliness&&typeof h.cleanliness==='object'&&!Array.isArray(h.cleanliness)?h.cleanliness:null;
    const cur=Number.isFinite(clean?.overall)?clean.overall:100;
    if(cur>=100)return 0;
    const next=Math.min(100,cur+gain);
    p.health174={...(h||{}),cleanliness:{...(clean||{}),overall:next}};
    return next-cur;
  }
  function act(id,peer='',seat='away'){
    const x=Object.hasOwn(ACTS,id)&&ACTS[id];if(x&&x.kind==='guest'&&!peer)return fail('请先选一位客人。');
    const no=actBlock(id,peer)||(x.intimate?seatBlock(peer,seat):'');if(no)return fail(no);
    const c=ctx(),style=decorOn(c.h,c.day);
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(x.cost&&!N().pay(x.cost,c.a.id,{source:'personal',ledger:'home_life'}))return fail('支付失败。');
      // 亲密招待的精力由结算按双方情况扣；对方婉拒时只扣一点。
      if(x.energy&&!x.intimate)N().setEnergy(c.a.id,N().getEnergy(c.a.id)-x.energy);
      let name='',msg='';
      if(x.kind==='solo'){
        const notes=[];
        if(x.restoreEnergy){
          const curE=N().getEnergy(c.a.id);
          if(curE>0&&curE<100){
            const nextE=Math.min(100,curE+x.restoreEnergy);
            N().setEnergy(c.a.id,nextE);
            notes.push('精力 +'+(nextE-curE));
          }
        }
        if(x.cleanGain){
          const cg=boostCleanliness(c.p,x.cleanGain);
          if(cg>0)notes.push('整洁度 +'+cg);
        }
        if(x.skill&&x.skillGain){
          const prev=Number(c.p[x.skill])||0,next=Math.min(100,prev+x.skillGain);
          c.p[x.skill]=next;
          if(next>prev)notes.push((x.skill==='lifeSkill'?'生活':'社交')+' +'+(next-prev));
        }
        c.p.homeSolo86=[{day:c.day,act:id},...(Array.isArray(c.p.homeSolo86)?c.p.homeSolo86:[])].slice(0,10);
        msg=notes.length?notes.join(' · '):'心情舒展了不少';
        return {ok:true,line:x.line,msg:msg+(x.cost?' · '+money(x.cost):'')+(x.energy?' · 精力 -'+x.energy:'')};
      }
      if(x.kind==='guest'){
        const guest=N().lookup(peer),had=N().getEnergy(c.a.id);name=guest.name;
        const mate=pairOf(c.a.id)?.other;let seated=seat,left='';
        const agreed=!x.intimate||window.A5NightGather.yes(guest,c.day,'home:stay');
        if(x.intimate){
          if(agreed){
            // 伴侣自己也会再想一遍，不愿意就先离开。
            if(seat!=='away'&&!window.A5NightGather.yes(mate,c.day,'home:seat')){left=mate.name+'想了想，说今晚不'+(seat==='join'?'参与':'旁观')+'了，先去了隔壁。';seated='away';}
            const bad=host().settle(seated==='join'?[guest,mate]:[guest]);if(bad)return fail(bad);}
          else N().setEnergy(c.a.id,had-2);
        }
        const got=N().gainRapport(peer,(agreed?x.gain:2)+(style?.guest||0),{affection:false});
        c.p.homeGuests54=[{day:c.day,peer,act:id},...(Array.isArray(c.p.homeGuests54)?c.p.homeGuests54:[])].slice(0,10);
        window.A5Memory?.note(peer,'kept');msg=name+' 熟悉度 +'+got;
        const kept=window.A5Trip?.shelf?.(c.p)||[];
        if(kept.length)msg+=' · '+name+'看见了架上的「'+window.A5Trip.PLACES[kept[0].to].keep+'」';
        if(x.intimate){N().personalProgress('visit');return {ok:true,agreed,seat:agreed?seated:'',line:(agreed?x.line+(left||(mate?SEATS[seated].line.replaceAll('{m}',mate.name):'')):x.shy).replaceAll('{p}',name),msg:msg+' · 精力 -'+(had-N().getEnergy(c.a.id))};}
      }else{
        // 和「回家看看」共用当天记录：同一天只加一次感情。
        const pair=pairOf(c.a.id),row=pair.row,field=pair.married?'satisfaction':'affection',log=pair.married?'n2FamilyDays':'n2DatingDays';
        name=pair.other.name;const before=Number.isFinite(row[field])?row[field]:50;
        row[field]=Math.min(100,before+x.gain+(style?.bond||0));
        row[log]=[{day:c.day,activity:'home_'+id},...(Array.isArray(row[log])?row[log]:[])].slice(0,12);
        msg=(pair.married?'家庭满意度':'感情度')+' +'+(row[field]-before);
      }
      N().personalProgress('visit');
      return {ok:true,line:x.line.replaceAll('{p}',name),msg:msg+(x.cost?' · '+money(x.cost):'')+' · 精力 -'+x.energy};
    },'保存失败，本次活动和相关数值均未变动。');
  }
  // 居家成年伴侣私密夜时光：严格遵循双边成年自愿、隐私偏好与关系门槛，每天一次，独立于白天家庭活动。
  function adultGate(c){
    const e=E();
    if(!c?.on||!window.HouseholdRelations?.adults(e)||window.A5Trip?.block(c.a.id))return null;
    const pair=pairOf(c.a.id),b=pair?.other,a=c.a,m=pair?.row;
    if(!b||!m||m.forced||m.pendingConfirmation||window.A5Trip?.away(b.id))return null;
    if([a,b].some(p=>!window.PrivateHistory?.grown?.(p)||!N().playable(p)||p.needsParentConfirm||
      p.privateDailyIntimacyPreference===false||p.n2RelationshipPreference===false||
      N().isNearDeath?.(p.id)||window.TodayPressure?.blocked?.(e,p)))return null;
    if(!window.M3Experience?.allowed?.(e,a,b)||!window.RelationshipOrientation?.mutual?.(a,b)||
      window.A5Memory?.block?.(b.id)||Object.values(m.m34InvitePrefs||{}).includes(false)||
      window.M3PartnerInvites?.spaceUntil?.(m,c.day))return null;
    if(pair.married&&(!window.SpouseIntimacy?.view?.(e,m.id,a.id,m)?.canAct||
      window.M3123Harmony?.hasBarrier?.(e,m)||window.MarriageReconciliation?.pending?.(e,m)))return null;
    const field=pair.married?'satisfaction':'affection';
    if(!(Number.isFinite(m[field])&&m[field]>=65))return null;
    return {b,m,field,married:pair.married};
  }
  function adultActBlock(id,c=ctx(),gate=adultGate(c)){
    const x=Object.hasOwn(ADULT_ACTS,id)&&ADULT_ACTS[id];
    if(!x)return '请选择一项安排。';
    if(!gate)return '当前不满足成年伴侣居家夜时光条件。';
    if(today(c.p.homeAdult86,c.day))return '今晚的二人时光已经安排过了。';
    const lack=needBlock(c,x.need);if(lack)return lack;
    if(x.energy>0&&N().getEnergy(c.a.id)<=x.energy)return '精力不足，需要多于 '+x.energy+' 点。';
    return '';
  }
  function remember(c=ctx()){
    if(!c)return '';
    const pair=pairOf(c.a.id);if(!pair)return '';
    const bits=[];
    const night=Array.isArray(c.p.homeAdult86)?c.p.homeAdult86[0]:null;
    if(night?.day===c.day-1)bits.push('昨晚在家的'+(ADULT_ACTS[night.act]?.name||'二人时光'));
    if(c.p.a5Gather?.day===c.day-1)bits.push('昨晚的夜聚');
    if(pair.row.m34LastIntimacyDay===c.day-1)bits.push('昨晚的亲近');
    return bits.length?pair.other.name+'还记得'+bits.join('，')+'。':'';
  }
  function feastHome(){
    const c=ctx();if(!c?.on)return fail('先有一处住所。');
    return window.A5Fish?.cookRare?.(true)||fail('现在还不能做鱼宴。');
  }
  function adultAct(id){
    const c=ctx(),gate=adultGate(c),no=adultActBlock(id,c,gate);
    if(no)return fail(no);
    const x=ADULT_ACTS[id],style=decorOn(c.h,c.day);
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(x.energy)N().setEnergy(c.a.id,N().getEnergy(c.a.id)-x.energy);
      const notes=[];
      let extraLine='';
      if(x.gain>0){
        const bonus=x.decorBonus&&(c.h.decor?.style==='rest'||c.h.decor?.style==='family')&&style?x.decorBonus:0;
        const up=c.h.upgrades||{};
        let furnBonus=0;
        if(id==='candle'&&(up.audio||0)>=2){furnBonus=1;extraLine=' 黑胶唱机缓缓流淌出柔缓旋律，氛围更添几分温存。';}
        else if(id==='bath_duo'&&(up.bath||0)>=2){furnBonus=1;extraLine=' 高阶暖水浴缸恒温绵密，两人在水汽里格外放松。';}
        else if(id==='vinyl_night'&&(up.teaBar||0)>=2){furnBonus=1;extraLine=' 居家茶台备着温热花茶，聊到深夜也不觉口干。';}
        else if(id==='bedroom_whisper'&&(up.wardrobe||0)>=2){furnBonus=1;extraLine=' 实木衣帽间整理得妥帖清香，满室皆是安稳气息。';}
        const before=Number.isFinite(gate.m[gate.field])?gate.m[gate.field]:50;
        gate.m[gate.field]=Math.min(100,before+x.gain+bonus+furnBonus);
        if(gate.m[gate.field]>before)notes.push((gate.married?'家庭满意度':'好感度')+' +'+(gate.m[gate.field]-before)+(furnBonus?'（含家具氛围）':''));
      }
      if(x.compatGain&&Number.isFinite(gate.m.compatibility)){
        const before=gate.m.compatibility;
        gate.m.compatibility=Math.min(100,before+x.compatGain);
        if(gate.m.compatibility>before)notes.push('契合度 +'+(gate.m.compatibility-before));
      }
      if(x.cleanGain){
        const cg=boostCleanliness(c.p,x.cleanGain);
        if(cg>0)notes.push('整洁度 +'+cg);
      }
      c.p.homeAdult86=[{day:c.day,peer:gate.b.id,act:id},...(Array.isArray(c.p.homeAdult86)?c.p.homeAdult86:[])].slice(0,12);
      return {ok:true,line:x.line.replaceAll('{p}',gate.b.name)+extraLine,msg:(notes.length?notes.join(' · '):'安稳歇息')+(x.energy?' · 精力 -'+x.energy:'')};
    },'保存失败，今晚的安排未生效。');
  }
  const actName=id=>String(id).startsWith('home_')&&Object.hasOwn(ACTS,id.slice(5))?ACTS[id.slice(5)].name:'';
  function upkeepText(h,day){
    const d=h?.decor;if(!d)return '';
    return day<d.until?'维护到第 '+(d.until-1)+' 天'+(d.auto?' · 自动续费':''):'维护已到期，效果暂停';
  }
  const SEALS={dinner:'饭',movie:'影',vinyl:'曲',garden:'园',kids:'娃',brew:'静',read:'书',soak:'泡',dressup:'衣',tea:'茶',table:'宴',talk:'话',stay:'夜',candle:'舞',bath_duo:'浴',vinyl_night:'酒',bedroom_whisper:'枕',rest_apart:'眠',rest:'眠',family:'圆',guest:'客'};
  const picked={act:'',adult:'',style:'',guest:'',seat:'away'},face=p=>window.A5Free?.face?.(p)||'';
  // 三块分开给，房产页放进不同标签。
  const parts=(ui,note='')=>{try{return N().withRoster(()=>draw(ui,note))||null;}finally{shown=null;}};
  function draw(ui,note){
    const c=ctx(),esc=ui.escapeAttr;if(!c)return '';
    const q=c.on&&COST[c.h.home],d=c.on?c.h.decor:null,live=c.on&&decorOn(c.h,c.day),list=shown=guests();
    // 图文卡点开才展开列表；做不了的写明原因，默认停在第一项能做的。
    const LOOK=window.A5Look,TITLE={act:['现在想做','换活动'],adult:['今晚想做','换一个'],style:['想要的风格','换风格']};
    const chooser=(attr,groups,want)=>{
      const rows=groups.flatMap(g=>g[1]),now=rows.find(r=>r.id===want&&!r.b)||rows.find(r=>!r.b)||rows[0];
      return {now,html:LOOK.nowCard('data-home-open="'+attr+'"',SEALS[now.id],TITLE[attr][0],now.name,esc(now.b||now.hint),false,TITLE[attr][1])+
        '<div class="a5-play-menu" data-home-menu="'+attr+'" hidden>'+[...groups].sort((x,y)=>x[1].every(r=>r.b)-y[1].every(r=>r.b)).map(([name,list])=>(name?'<p class="a5-play-group">'+name+'</p>':'')+'<div class="a5-play-list">'+[...list].sort((x,y)=>Boolean(x.b)-Boolean(y.b)).map(r=>LOOK.row('data-home-choose="'+attr+'" data-id="'+r.id+'"',SEALS[r.id],r.name,esc(r.b||r.hint),{on:r===now,off:Boolean(r.b)&&r!==now})).join('')+'</div>').join('')+'</div>',
        go:'<div class="a5-tg-list a5-party-go"><button type="button" data-home-'+attr+'="'+now.id+'" '+(now.b?'disabled':'')+'><strong>'+(attr==='style'?'装修成':'开始：')+now.name+'</strong><small>'+esc(now.b||now.hint)+'</small></button></div>'};
    };
    const rowsOf=(...kinds)=>Object.entries(ACTS).filter(([,x])=>kinds.includes(x.kind)&&(!x.adult||window.A5NightGather?.available())).map(([id,x])=>({id,name:x.name,b:actBlock(id),
      hint:[x.cost?money(x.cost):'',x.energy?'精力'+(x.intimate?'约 ':' ')+x.energy:'',x.adult?(x.intimate?'成年人 · 会先问对方愿不愿意':'成年人'):'',x.restoreEnergy?'回精力 +'+x.restoreEnergy:'',x.skillGain?(x.skill==='lifeSkill'?'生活 +':'社交 +')+x.skillGain:''].filter(Boolean).join(' · ')||'轻松小憩'}));
    const acts=chooser('act',[['伴侣与家人',rowsOf('partner','kids')],['独处日常',rowsOf('solo')],['招待熟人',rowsOf('guest')]],picked.act);
    const visitors=roster(acts.now.id),who=visitors.find(p=>p.id===picked.guest)||visitors[0];const mate=pairOf(c.a.id)?.other;if(!mate)picked.seat='away';picked.act=acts.now.id;picked.guest=who?.id||'';
    const gate=adultGate(c);
    const adultDone=gate&&today(c.p.homeAdult86,c.day);
    const kept=window.A5Trip?.shelf?.(c.p)||[];
    const remembered=remember(c);
    const feast=Number(window.A5Fish?.read?.(c.p)?.feast)||0;
    const adultHtml=gate?'<details class="r488-fold a5-home-adult" id="a5HomeAdultFold"'+(adultDone?'':' open')+'><summary>居家私密时光 · 与 '+esc(gate.b.name)+'（成年可选）'+(adultDone?' · 今晚已完成':'')+'</summary>'+
      '<p class="item-desc">仅限双方成年且自愿的伴侣，每天一次，不花钱，不占白天活动次数；可解锁对应家具获得额外体验。</p>'+
      (adultDone?'<p class="item-desc">今晚的二人时光已经安排好了，明天再见。</p>':
(({html,go})=>html+go)(chooser('adult',[['',Object.entries(ADULT_ACTS).map(([id,x])=>({id,name:x.name,b:adultActBlock(id,c,gate),hint:x.energy?'精力 '+x.energy:'不耗精力'}))]],picked.adult)))+'</details>':'';
    const msg='<p role="status" class="a5-home-msg" data-home-msg>'+esc(note)+'</p>';
    const home=(remembered?'<p class="item-desc" data-home-remember>'+esc(remembered)+'</p>':'')+(kept.length?'<h4>伴手礼架</h4><p class="item-desc">'+kept.map(r=>esc(window.A5Trip.PLACES[r.to].keep)+' · '+esc(window.A5Trip.PLACES[r.to].name)).join('；')+'。客人来访时会看见。</p>':'')+(feast?'<div class="county-choices"><button type="button" class="btn-subtle" data-home-feast>在家做鱼宴 · 存 '+feast+' 份</button></div>':'')+'<h4>在家做点什么</h4>'+
      '<p class="item-desc">伴侣/家人每天一次，独处日常每天一次，招待客人每天一次。</p>'+
      acts.html+(list.length?'<div data-home-host '+(ACTS[acts.now.id].kind==='guest'?'':'hidden')+'><h4>请谁来做客 · <span data-home-who>'+esc(who?.name||'还没有人选')+'</span></h4>'+LOOK.search('data-home-find','',esc)+'<div data-home-list>'+hostList('',0,esc)+'</div>'+(mate?'<div data-home-mate '+(ACTS[acts.now.id].intimate?'':'hidden')+'>'+LOOK.seg('data-home-seat',esc(mate.name)+'今晚',Object.entries(SEATS).map(([id,s])=>[id,s.name,s.note]),picked.seat,esc)+'</div>':'')+'</div>':'')+acts.go+
      adultHtml;
    const decor='<h4>装修</h4><p class="item-desc">'+(c.on?'一次选一种，'+money(q.price)+'，含 '+WEEK+' 天维护；之后每 '+WEEK+' 天 '+money(q.fee)+'。':'先租或买一处住所。')+'不付只会停用效果，不欠款，也不影响住房和家具。搬家后要重新装修。</p>'+
      (d?'<div class="a5-tg-day'+(live?'':' is-now')+'"><strong>'+STYLES[d.style].name+'</strong><span>'+upkeepText(c.h,c.day)+'</span><div class="county-choices"><button type="button" class="'+(live?'btn-subtle':'btn-primary')+'" data-home-fee="pay">付 '+WEEK+' 天维护 · '+money(q.fee)+'</button><button type="button" class="btn-subtle" data-home-fee="auto" aria-pressed="'+d.auto+'">自动续费：'+(d.auto?'开':'关')+'</button></div></div>':'')+
      (({html,go})=>html+go)(chooser('style',[['',Object.entries(STYLES).map(([id,s])=>({id,name:s.name+' · '+s.effect,b:d?.style===id?'使用中':!c.on?'需要一处住所':c.p.personalBalance<q.price?'钱包不够 '+money(q.price):'',hint:s.desc+' · '+money(q?.price||0)}))]],picked.style));
    return {msg,home,decor};
  }
  const hostList=(find,at,esc)=>window.A5Look.people({rows:roster(picked.act),find,at,size:6,turn:'data-home-page',esc,
    card:p=>'<label class="county-opt"><input type="radio" name="home-guest" data-home-guest="'+esc(p.id)+'" '+(p.id===picked.guest?'checked':'')+'>'+face(p)+'<span>'+esc(p.name)+'<small>熟悉度'+N().rapport(p.id)+'</small></span></label>'});
  // 只滚动窗口里的内容区，让结果提示露出来。
  function reveal(body){
    const msg=body.querySelector('[data-home-msg]'),box=body.closest('.r4-standard-modal-body');
    if(msg&&box)box.scrollTop+=msg.getBoundingClientRect().top-box.getBoundingClientRect().top-10;
  }
  function bind(body,ui,valid,redraw){
    const run=(b,fn)=>b.onclick=()=>{if(!valid())return;b.disabled=true;const out=fn();if(out.ok)ui.renderAll();redraw(out.ok&&out.line?out.line+' '+out.msg:out.msg);reveal(body);};
    const menu=(kind,open)=>{const card=body.querySelector('[data-home-open="'+kind+'"]');body.querySelector('[data-home-menu="'+kind+'"]').hidden=!open;card.setAttribute('aria-expanded',String(open));card.querySelector('em').textContent=open?'收起':card.dataset.verb;};
    for(const x of body.querySelectorAll('[data-home-open]')){x.dataset.verb=x.querySelector('em').textContent;x.onclick=()=>menu(x.dataset.homeOpen,x.getAttribute('aria-expanded')!=='true');}
    for(const x of body.querySelectorAll('[data-home-choose]'))x.onclick=()=>{
      const kind=x.dataset.homeChoose,id=x.dataset.id,b=body.querySelector('[data-home-'+kind+']'),card=body.querySelector('[data-home-open="'+kind+'"]'),host=kind==='act'&&body.querySelector('[data-home-host]');
      const name=x.querySelector('strong').textContent,hint=x.querySelector('small').textContent;
      picked[kind]=id;b.setAttribute('data-home-'+kind,id);b.disabled=false;
      b.querySelector('strong').textContent=(kind==='style'?'装修成':'开始：')+name;b.querySelector('small').textContent=hint;
      card.querySelector('.a5-seal').textContent=SEALS[id];card.querySelector('strong').textContent=name;card.querySelectorAll('small')[1].textContent=hint;
      for(const r of body.querySelectorAll('[data-home-choose="'+kind+'"]'))r.setAttribute('aria-pressed',String(r===x));
      if(host){
        host.hidden=ACTS[id].kind!=='guest';const mate=host.querySelector('[data-home-mate]');if(mate)mate.hidden=!ACTS[id].intimate;
        if(!host.hidden){const can=roster(id);if(!can.some(p=>p.id===picked.guest))picked.guest=can[0]?.id||'';body.querySelector('[data-home-who]').textContent=N().lookup(picked.guest)?.name||'还没有人选';list(0);}
      }
      menu(kind,false);
    };
    for(const x of body.querySelectorAll('[data-home-seat]'))x.onclick=()=>{picked.seat=x.dataset.freeplayPick;for(const y of body.querySelectorAll('[data-home-seat]'))y.setAttribute('aria-pressed',String(y===x));};
    const find=body.querySelector('[data-home-find]'),people=()=>{
      for(const x of body.querySelectorAll('[data-home-guest]'))x.onchange=()=>{picked.guest=x.dataset.homeGuest;body.querySelector('[data-home-who]').textContent=N().lookup(picked.guest)?.name||'';};
      for(const x of body.querySelectorAll('[data-home-page]'))x.onclick=()=>list(+x.dataset.homePage);
    },list=at=>{body.querySelector('[data-home-list]').innerHTML=N().withRoster(()=>hostList(find.value,at,ui.escapeAttr));people();};
    if(find){people();find.oninput=()=>list(0);}
    for(const b of body.querySelectorAll('[data-home-act]'))run(b,()=>act(b.dataset.homeAct,ACTS[b.dataset.homeAct].kind==='guest'?picked.guest:'',picked.seat));
    for(const b of body.querySelectorAll('[data-home-adult]'))run(b,()=>adultAct(b.dataset.homeAdult));
    for(const b of body.querySelectorAll('[data-home-feast]'))run(b,()=>feastHome());
    for(const b of body.querySelectorAll('[data-home-style]'))run(b,()=>decorate(b.dataset.homeStyle));
    for(const b of body.querySelectorAll('[data-home-fee]'))run(b,()=>upkeep(b.dataset.homeFee));
  }
  function summary(){const c=ctx();if(!c?.on)return '可租可买';const d=c.h.decor;return d&&c.day>=d.until?'装修待维护':'已入住';}
  window.A5Home=Object.freeze({STYLES,COST,ACTS,ADULT_ACTS,cleanDecor,decorOn,nightEnergy,settle,decorate,upkeep,act,actBlock,actName,adultGate,adultAct,adultActBlock,remember,feastHome,guests,parts,bind,summary});
})();
