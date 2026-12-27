'use strict';
// A5.94 夜聚：不限现任伴侣，两到五位自愿的成年人。场景和玩法分开选。文字含蓄，不写过程。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const hash=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>0;};
  const BOLD=new Set(['flirtatious','romantic','fiery','generous','narcissist']),SHY=new Set(['guarded','insecure','mama','honest']);
  const grown=p=>Boolean(window.PrivateHistory?.grown?.(p));
  const on=e=>Boolean(window.HouseholdRelations?.adults(e));
  const SCENES={
    home:{name:'家里客厅',fee:0,need:'housing',line:'灯只留一圈暖的。有人去倒水，有人把外套搭在椅背上。'},
    river:{name:'江边夜风',fee:0,need:'',line:'江风把说话声吹散。远处还有晚归的船灯。'},
    tea:{name:'茶馆包间',fee:20,need:'',line:'包间门一关，外面的猜谜声就远了。茶还烫着。'},
    hotel:{name:'酒店套房',fee:80,need:'',line:'房卡刷开，窗帘拉上一半。谁先坐下，谁就先把话说清楚。'},
    bath:{name:'澡堂休息厅',fee:40,need:'',line:'热气还没散尽。休息厅里只剩几张躺椅，和没喝完的酸梅汤。'},
    club:{name:'夜店卡座',fee:60,need:'',line:'卡座的灯是暗红色的。音乐很大，说话要靠近才听得见。'},
    trip:{name:'旅途住处',fee:0,need:'trip',line:'窗外不是县城的灯。行李还没收拾，今晚先不谈明天的行程。'}
  };
  const PLAYS={
    talk:{name:'夜谈',note:'只聊天，不加经历',stay:false},
    game:{name:'场景小游戏',note:'三回合，气氛到了可以再问留下',stay:false},
    stay:{name:'一起留下',note:'到场的人都再确认一次',stay:true},
    rotate:{name:'轮流留下',note:'先问谁愿意留下，留下的人一起确认',stay:true}
  };
  const KINDS={spouse:'现任伴侣',dating:'交往对象',companion:'私密伴侣',outside:'自愿的第三者',neighbor:'友邻',fling:'正在邂逅',friend:'熟人'};
  const BEATS=[
    ['{x}把杯子转了一圈，抬眼看你：「今晚想怎么玩？」','ask'],
    ['{x}往你这边靠了靠，声音放轻：「别让我先开口。」','near'],
    ['{x}笑着摆手：「我先看着，你们继续。」','wait'],
    ['{x}忽然问了一句只有你们听得懂的话。','ask'],
    ['{x}的手指在桌沿停了一下，没有收回去。','near'],
    ['{x}看了看门口，又看回你们：「我再坐一会儿。」','wait']
  ];
  const SEALS={home:'家',river:'江',tea:'茶',hotel:'房',bath:'汤',club:'座',trip:'旅'};
  const PICKS={ask:'接住这句话',near:'靠近一点',wait:'先停一停，等对方'};
  const read=p=>{const r=p?.a5Gather&&typeof p.a5Gather==='object'?p.a5Gather:{};return {day:Number.isSafeInteger(r.day)?r.day:0,total:Number.isSafeInteger(r.total)&&r.total>0?r.total:0,stays:Number.isSafeInteger(r.stays)&&r.stays>0?r.stays:0,scene:typeof r.scene==='string'?r.scene:'',play:typeof r.play==='string'?r.play:''};};
  const yes=(p,day,key)=>hash('gather:'+day+':'+p.id+':'+key)%100<(BOLD.has(p.mainTrait)?90:SHY.has(p.mainTrait)?48:70);
  const openEnough=p=>p?.openRelationshipPreference!==false&&window.HouseholdRelations?.openMode?.(p)!=='no';
  function marriageOf(e,id){return (e.state.marriages||[]).find(m=>m&&!e.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(id))||null;}
  function spouseOf(m,id){return m?.male?.id===id?m.female:m?.female?.id===id?m.male:null;}
  function view(){
    const e=E(),a=N()?.actor();
    if(!a||!N().selectedId()||!grown(a)||!on(e))return null;
    return {e,a,p:N().profile(a.id),r:read(N().profile(a.id)),day:e.state.day};
  }
  function kindOf(e,a,p){
    const mine=r=>r&&[r.male?.id,r.female?.id].includes(a.id);
    if((e.state.marriages||[]).some(m=>mine(m)&&!e.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(p.id)))return 'spouse';
    if((e.state.dating||[]).some(d=>mine(d)&&[d.male?.id,d.female?.id].includes(p.id)))return 'dating';
    if(window.PrivateCompanion?.linked?.(e,a.id)?.some(t=>t.person?.id===p.id))return 'companion';
    for(const m of e.state.marriages||[])if(!e.isMarriageArchived(m))for(const r of m.outsideRelations||[])if(r?.person?.id&&!r.promoted&&!r.coerced&&r.state!=='pressured'){
      const lead=m[r.lead==='female'?'female':'male'];
      if(lead?.id===a.id&&r.person.id===p.id||r.person.id===a.id&&lead?.id===p.id)return 'outside';
    }
    if((e.state.neighborAffairs||[]).some(n=>n?.participantIds?.includes(a.id)&&n.participantIds.includes(p.id)&&['neighbor','secret','exposed'].includes(n.status)&&!n.monasticClosed))return 'neighbor';
    if((e.state.m3Flings||[]).some(f=>f?.leadId===a.id&&f.stranger?.id===p.id))return 'fling';
    return N().known(p.id)?'friend':'';
  }
  function guestBlock(c,p,intimate){
    if(!p||p.id===c.a.id)return '请选择另一位成年人。';
    if(!grown(p)||!N().playable(p)||p.needsParentConfirm)return p.name+'现在不能参加夜聚。';
    if(!kindOf(c.e,c.a,p))return '需要先认识'+p.name+'。';
    if(window.FamilyLife?.related?.(c.e,c.a.id,p.id))return '亲属不能一起参加夜聚。';
    if(p.countyHouseholdPressure||window.TodayPressure?.blocked?.(c.e,p))return p.name+'现在有别的压力。';
    if(N().isNearDeath?.(p.id)||window.A5Trip?.away(p.id)&&!window.A5Trip?.away(c.a.id))return p.name+'现在不方便过来。';
    if(window.A5Memory?.block?.(p.id))return window.A5Memory.block(p.id);
    if(p.n2TalkPreference===false||c.a.n2TalkPreference===false)return '有一方目前不想继续聊。';
    if(intimate){
      if(p.privateDailyIntimacyPreference===false||c.a.privateDailyIntimacyPreference===false)return '有一方目前不愿意亲密往来。';
      if(!window.RelationshipOrientation?.mutual?.(c.a,p))return '双方取向还对不上。';
    }
    const mine=marriageOf(c.e,c.a.id),theirs=marriageOf(c.e,p.id);
    if(mine&&spouseOf(mine,c.a.id)?.id!==p.id){
      if(mine.forced)return '当前婚姻不能安排伴侣以外的夜聚。';
      if(!openEnough(c.a)||!openEnough(spouseOf(mine,c.a.id)))return '已婚时，本人和配偶都要接受开放安排。';
    }
    if(theirs&&spouseOf(theirs,p.id)?.id!==c.a.id){
      if(theirs.forced)return p.name+'的婚姻目前不能这样安排。';
      if(!openEnough(p)||!openEnough(spouseOf(theirs,p.id)))return p.name+'那边还没有接受开放安排。';
    }
    return '';
  }
  function guests(c=view(),intimate=false){
    if(!c)return [];
    return N().people().filter(p=>!guestBlock(c,p,intimate)).sort((x,y)=>N().rapport(y.id)-N().rapport(x.id));
  }
  function sceneBlock(c,scene){
    const s=SCENES[scene];if(!s)return '请选择一个场景。';
    if(s.need==='housing'&&!window.R4Housing?.active?.(c.p,c.day))return '先租或买一处住所，才能在家里夜聚。';
    if(s.need==='trip'&&!window.A5Trip?.away?.(c.a.id))return '旅途住处只在旅行途中开放。';
    if(s.need!=='trip'&&window.A5Trip?.block?.(c.a.id))return window.A5Trip.block(c.a.id);
    if(s.fee&&c.p.personalBalance<s.fee)return '个人钱包不够支付'+s.name+'的费用。';
    return '';
  }
  function gate(c){
    if(!c)return '须为可参加成人玩法的本人，并先开启成人剧情。';
    if(c.r.day===c.day)return '今天已经办过夜聚了，明天再来。';
    if(N().isNearDeath?.(c.a.id))return '先去诊所恢复身体。';
    if(N().getEnergy(c.a.id)<=8)return '精力需要多于 8 点。';
    return '';
  }
  function pick(c,ids,intimate){
    const list=[...new Set(ids||[])].map(id=>N().lookup(id));
    if(list.some(p=>!p))return '有人已经不在县城。';
    if(list.length<1||list.length>4)return '夜聚需要再请 1 到 4 位客人。';
    for(const p of list){const no=guestBlock(c,p,intimate);if(no)return no;}
    if(intimate)for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      if(window.FamilyLife?.related?.(c.e,list[i].id,list[j].id))return list[i].name+'和'+list[j].name+'有亲缘限制。';
      if(list[i].privateDailyIntimacyPreference===false||list[j].privateDailyIntimacyPreference===false)return '有客人目前不愿意亲密往来。';
    }
    const trip=window.A5Trip?.away?.(c.a.id);
    if(trip&&list.some(p=>p.id!==trip.mate&&window.A5Trip.away(p.id)!==trip))return '旅行途中只能和同行的人夜聚。';
    return list;
  }
  function rounds(scene,ids){
    const c=view(),list=c&&pick(c,ids,false);if(!c||typeof list==='string'||!SCENES[scene])return [];
    return [0,1,2].map(i=>{
      const h=hash('gather-round:'+c.day+':'+c.a.id+':'+scene+':'+i),x=list[h%list.length],b=BEATS[(h>>>5)%BEATS.length];
      return {text:SCENES[scene].line+' '+b[0].replaceAll('{x}',x.name),best:b[1],picks:PICKS};
    });
  }
  function settleStay(c,crew){
    const sick=window.M386ExperienceDetails?.healthBlock?.(c.e,crew,{confirmLow:true});
    if(sick)return sick;
    const q=window.PrivateHistory.energyQuote(crew,5,[c.a]);
    if(q.reason)return q.reason;
    if(!window.PrivateHistory.recordMany(c.e,crew,{activity:'gather'}))return '这次没有记录成功。';
    window.PrivateHistory.chargeEnergy(q);
    return '';
  }
  function finish(...args){return N().withRoster(()=>run(...args));}
  function run(scene,ids,play,extra={}){
    const c=view(),no=gate(c);if(no)return fail(no);
    const blocked=sceneBlock(c,scene);if(blocked)return fail(blocked);
    if(!PLAYS[play])return fail('请选择一种玩法。');
    const intimate=PLAYS[play].stay||play==='game'&&extra.stay;
    const list=pick(c,ids,Boolean(intimate)||play==='stay'||play==='rotate');if(typeof list==='string')return fail(list);
    if(play==='game'){
      const rs=rounds(scene,ids),picks=extra.picks;
      if(!Array.isArray(picks)||picks.length!==3||picks.some((k,i)=>!Object.hasOwn(rs[i].picks,k)))return fail('三回合还没玩完。');
      extra.hits=picks.filter((k,i)=>k===rs[i].best).length;
      if(extra.stay&&extra.hits<2)return fail('气氛还没到，今晚先各自回去。');
      if(!extra.stay)play='talk';
      else play='stay';
    }
    const arrived=list.filter(p=>yes(p,c.day,scene+':come'));
    const declined=list.filter(p=>!arrived.includes(p));
    if(!arrived.length)return fail('今晚没有人愿意过来。');
    let staying=[];
    if(play==='stay'||play==='rotate'){
      const pool=play==='rotate'?(Array.isArray(extra.stayIds)?arrived.filter(p=>extra.stayIds.includes(p.id)):[]):arrived;
      if(play==='rotate'&&!pool.length)return fail('请选择至少一位留下的客人。');
      staying=pool.filter(p=>yes(p,c.day,scene+':stay')||BOLD.has(p.mainTrait));
      if(!staying.length)return fail('没有人愿意留下，今晚到此为止。');
    }
    const fee=SCENES[scene].fee;
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(fee&&!N().pay(fee,c.a.id,{source:'personal',ledger:'gather'}))return fail('个人钱包余额不足，本次没有扣款。');
      const notes=[];
      if(staying.length){
        const bad=settleStay(c,[c.a,...staying]);
        if(bad)return fail(bad);
        notes.push(staying.map(p=>p.name).join('、')+'留了下来。每个人都重新说了愿意。后来灯暗了，谁也没有再提时间。');
      }else{
        N().setEnergy(c.a.id,Math.max(0,N().getEnergy(c.a.id)-3));
        notes.push(SCENES[scene].name+'的夜谈到这里。大家把杯子放下，约好下次再聚。');
      }
      for(const p of arrived)N().gainRapport(p.id,staying.includes(p)?3:2,{affection:false});
      c.p.a5Gather={day:c.day,total:c.r.total+1,stays:c.r.stays+(staying.length?1:0),scene,play,stayIds:staying.map(p=>p.id)};
      if(declined.length)notes.push(declined.map(p=>p.name).join('、')+'今晚没来。');
      if(fee)notes.push('花费 ¥'+fee);
      return {ok:true,arrived:arrived.length,stayed:staying.length,msg:notes.join(' ')};
    },'保存失败，今晚的夜聚没有生效。');
  }
  const available=()=>Boolean(view());
  const summary=()=>{const c=view();if(!c)return '';return c.r.day===c.day?'今晚办过了':'两到五人 · 多场景';};
  function render(...args){return N().withRoster(()=>draw(...args));}
  function draw(body,ui,note='',st={}){
    const c=view(),esc=ui.escapeAttr;if(!c){body.innerHTML='<p>'+esc(gate(c))+'</p>';return;}
    const no=gate(c),scene=SCENES[st.scene]?st.scene:'river',play=PLAYS[st.play]?st.play:'talk';
    // 整页只筛一次名单；能不能留下，在选好玩法后用 pick() 说明原因。
    const list=guests(c),can=new Set(list.map(p=>p.id)),ids=(st.ids||[]).filter(id=>can.has(id)),page=st.page||0;
    const grp=st.grp||'all';
    const closeKinds=new Set(['spouse','dating','companion','outside']);
    const scoped=grp==='all'?list:grp==='close'?list.filter(p=>closeKinds.has(kindOf(c.e,c.a,p))):list.filter(p=>!closeKinds.has(kindOf(c.e,c.a,p)));
    const crewNote=ids.length&&play?pick(c,ids,play==='stay'||play==='rotate'):'',wrong=typeof crewNote==='string'?crewNote:'';
    const rs=play==='game'&&ids.length?rounds(scene,ids):[],n=st.picks?.length||0,over=rs.length&&n===3,hits=over?st.picks.filter((k,i)=>k===rs[i].best).length:0;
    const LOOK=window.A5Look,word=String(st.find||''),menu=Boolean(st.menu),cost=id=>SCENES[id].fee?'¥'+SCENES[id].fee:'不花钱';
    const sceneRows=Object.keys(SCENES).map(id=>({id,why:sceneBlock(c,id)})).sort((x,y)=>Boolean(x.why)-Boolean(y.why));
    const listOf=(find,at)=>LOOK.people({rows:scoped,find,at,size:6,turn:'data-gather-page',esc,empty:scoped.length?'':(list.length?'当前分组下暂无合适客人，可切回「全部」。':'还没有合适的成年人。先去认识几位，并确认对方愿意往来。'),
      card:p=>'<label class="county-opt"><input type="checkbox" data-gather-guest="'+esc(p.id)+'" '+(ids.includes(p.id)?'checked':ids.length>=4?'disabled':'')+'>'+face(p)+'<span>'+esc(p.name)+'<small>'+(KINDS[kindOf(c.e,c.a,p)]||'熟人')+' · 熟悉度'+N().rapport(p.id)+'</small></span></label>'});
    const face=p=>window.A5Free?.face?.(p)||'';
    const stepDots=rs.length&&!over?'<div class="a5-step-dots" aria-label="小游戏回合进度">'+[0,1,2].map(i=>'<i class="'+(i<n?'is-done':i===n?'is-now':'')+'"></i>').join('')+'</div>':'';
    let main='';
    if(no)main='<p class="item-desc">'+esc(no)+'</p>';
    else if(!ids.length)main='<p class="item-desc">先选至少一位客人。</p>';
    else if(wrong)main='<p class="a5-free-last">'+esc(wrong)+'</p>';
    else if(play==='game'&&rs.length){
      main=over?'<p class="a5-tg-line">'+(hits>=2?'气氛正好。':'今晚聊得不错，先到这里。')+'</p><p class="item-desc">读懂了 '+hits+' / 3 次</p><div class="a5-tg-list">'+(hits>=2?'<button type="button" data-gather-go="stay"><strong>再问一次，愿不愿意留下</strong><small>愿意的留下，每人经历 +1</small></button>':'')+'<button type="button" data-gather-go="talk"><strong>道晚安</strong><small>不计经历</small></button></div>':
        '<div class="a5-fish-stage">'+stepDots+'<p class="item-desc">'+SCENES[scene].name+' · 第 '+(n+1)+' / 3 回合</p><p class="a5-tg-line">'+esc(rs[n].text)+'</p><div class="a5-tg-list">'+Object.entries(PICKS).map(([k,v])=>'<button type="button" data-gather-pick="'+k+'"><strong>'+v+'</strong></button>').join('')+'</div></div>';
    }else if(play==='rotate'){
      const keep=(st.stayIds||[]).filter(id=>ids.includes(id));
      main='<p class="item-desc">先勾选今晚想留下的人。没勾的人可以先走，不会被劝。</p><div class="a5-free-guests">'+ids.map(id=>{const p=N().lookup(id);return '<label class="county-opt"><input type="checkbox" data-gather-stay="'+esc(id)+'" '+(keep.includes(id)?'checked':'')+'>'+face(p)+'<span>'+esc(p?.name||id)+'</span></label>';}).join('')+'</div><div class="a5-tg-list"><button type="button" data-gather-go="rotate" '+(keep.length?'':'disabled')+'><strong>按这份名单再确认一次</strong><small>留下的人每人经历 +1</small></button></div>';
    }else if(play==='talk'||play==='stay'){
      main='<div class="a5-tg-list"><button type="button" data-gather-go="'+play+'"><strong>'+(play==='stay'?'确认今晚一起留下':'开始夜谈')+'</strong><small>'+PLAYS[play].note+'</small></button></div>';
    }
    const hero=`<div class="a5g-hero"><div><h3>夜聚</h3><small>已办 ${c.r.total} 场 · 留下 ${c.r.stays} 次 · 可邀 ${list.length} 位</small></div><span class="a5g-state${no?' is-off':''}">${no?(c.r.day===c.day?'今日已办':'暂不可办'):'可安排夜聚'}</span></div>`;
    const filterBar=list.length?`<div class="a5g-tools"><div class="a5g-filters" role="group" aria-label="按关系筛选客人">${[['all','全部 ('+list.length+')'],['close','伴侣与私密'],['social','友邻与熟人']].map(([k,label])=>`<button type="button" class="r486-qpill${grp===k?' is-on':''}" data-gather-grp="${k}">${label}</button>`).join('')}</div><div class="a5g-quick"><button type="button" class="btn-subtle" data-gather-auto ${!scoped.length?'disabled':''}>一键速选</button>${ids.length?'<button type="button" class="btn-subtle" data-gather-clear>清空</button>':''}</div></div>`:'';
    body.innerHTML='<section class="a5-free a5-gather">'+hero+'<p role="status" data-gather-msg>'+esc(note)+'</p><p class="item-desc">可以约现任伴侣，也可以约熟人、友邻、私密伴侣或自愿的第三者。每次 2 到 5 人，人人都要自己愿意。在读的 18–20 岁角色不能参加。</p>'+
      LOOK.nowCard('data-gather-open',SEALS[scene],'今晚在哪里 · '+cost(scene),SCENES[scene].name,SCENES[scene].line,menu,'换地方')+
      (menu?'<div class="a5-play-menu"><div class="a5-play-list">'+sceneRows.map(({id,why})=>LOOK.row('data-gather-scene="'+id+'"',SEALS[id],SCENES[id].name,esc(why||cost(id)),{on:id===scene,off:Boolean(why)&&id!==scene,tag:id===scene?'已选':''})).join('')+'</div></div>':'')+
      (no?main:('<h4>客人 · 已选 '+ids.length+' / 4</h4>'+filterBar+(ids.length?'<div class="a5-crowd">'+ids.map(id=>LOOK.chosen('data-gather-drop',N().lookup(id),esc)).join('')+'</div>':'')+
      (list.length?LOOK.search('data-gather-find',word,esc):'')+'<div data-gather-list>'+listOf(word,page)+'</div>'+
      LOOK.seg('data-gather-play','怎么过',Object.entries(PLAYS).map(([id,p])=>[id,p.name,p.note]),play,esc)+'<div class="a5-gather-main">'+main+'</div>'))+
      '<p class="item-desc">办过 '+c.r.total+' 场，一起留下 '+c.r.stays+' 次。留下才会记经历，夜谈只加熟悉度。</p></section>';
    const bind=window.A5View.controls(body,available);
    const next=(extra={})=>render(body,ui,'',{scene,ids,play,grp,page:st.page,find:st.find,picks:st.picks,stayIds:st.stayIds,...extra});
    bind('[data-gather-open]','onclick',()=>next({menu:!menu}));
    bind('[data-gather-scene]','onclick',x=>next({scene:x.dataset.gatherScene,picks:[]}));
    bind('[data-gather-grp]','onclick',x=>next({grp:x.dataset.gatherGrp,page:0}));
    bind('[data-gather-clear]','onclick',()=>next({ids:[],picks:[],stayIds:[]}));
    bind('[data-gather-auto]','onclick',()=>{
      const pool=scoped.filter(p=>!ids.includes(p.id));
      const fill=[...ids,...pool.slice(0,Math.max(0,Math.min(4,scoped.length)-ids.length)).map(p=>p.id)].slice(0,4);
      next({ids:fill,picks:[]});
    });
    const redraw=()=>{body.querySelector('[data-gather-list]').innerHTML=listOf(st.find||'',st.page||0);people();};
    function people(){
      bind('[data-gather-guest]','onchange',x=>next({ids:x.checked?[...ids,x.dataset.gatherGuest]:ids.filter(id=>id!==x.dataset.gatherGuest),picks:[]}));
      bind('[data-gather-page]','onclick',x=>{st.page=+x.dataset.gatherPage;redraw();});
    }
    people();
    bind('[data-gather-drop]','onclick',x=>next({ids:ids.filter(id=>id!==x.dataset.gatherDrop),picks:[]}));
    bind('[data-gather-find]','oninput',x=>{st.find=x.value;st.page=0;redraw();});
    bind('[data-gather-play]','onclick',x=>next({play:x.dataset.freeplayPick,picks:[],stayIds:[]}));
    bind('[data-gather-pick]','onclick',x=>next({picks:[...(st.picks||[]),x.dataset.gatherPick]}));
    bind('[data-gather-stay]','onchange',x=>next({stayIds:x.checked?[...(st.stayIds||[]),x.dataset.gatherStay]:(st.stayIds||[]).filter(id=>id!==x.dataset.gatherStay)}));
    bind('[data-gather-go]','onclick',x=>{
      const go=x.dataset.gatherGo,r=finish(scene,ids,play==='game'?'game':go,{picks:st.picks,stay:go==='stay',stayIds:st.stayIds});
      if(r.ok)ui.renderAll();
      render(body,ui,r.msg,r.ok?{scene}:{...st,scene,ids,play,grp,page});
    });
  }
  // 居家「亲密招待」共用夜聚的成年、意愿、取向、婚姻和健康检查。settle 必须在 saveAction 里调用。
  const HOST=Object.freeze({
    block(p,intimate,c=view()){
      if(!c)return gate(c);
      return guestBlock(c,p,intimate)||(intimate&&window.M3Experience?.allowed?.(c.e,c.a,p)===false?'双方现在不适合亲密往来。':'');
    },
    // 伴侣旁观或参与：伴侣也须成年并愿意；参与时还要和客人互相合适。
    seat(mate,p,join){
      const c=view();if(!c)return gate(c);
      if(!mate||!grown(mate)||!N().playable(mate)||mate.needsParentConfirm)return '伴侣现在不能参加。';
      if(mate.privateDailyIntimacyPreference===false||!openEnough(mate)||!openEnough(c.a))return mate.name+'目前不接受这样的安排。';
      if(mate.countyHouseholdPressure||mate.arrested||N().isNearDeath?.(mate.id)||window.TodayPressure?.blocked?.(c.e,mate)||window.A5Trip?.away?.(mate.id)||window.A5Memory?.block?.(mate.id))return mate.name+'现在不方便。';
      if(!join||!p)return '';
      if(window.FamilyLife?.related?.(c.e,mate.id,p.id))return mate.name+'和'+p.name+'有亲缘限制。';
      const ok=(x,y)=>window.RelationshipOrientation?.mutual?.(x,y)&&window.M3Experience?.allowed?.(c.e,x,y)!==false;
      return ok(c.a,mate)&&ok(mate,p)?'':mate.name+'和这位客人不合适，可以改成旁观。';
    },
    settle(list){const c=view();return c?settleStay(c,[c.a,...list]):gate(c);}
  });
  window.A5NightGather=Object.freeze({HOST,SCENES,PLAYS,available,summary,guests:()=>guests(view(),false),rounds,finish,render,yes});
})();
