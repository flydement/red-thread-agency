'use strict';
// Ordinary dramatic roleplay: optional invitations, independent story progress and one settlement.
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2,H=()=>window.M3174ProfileHealth,D=()=>window.M386ExperienceDetails;
  const scenes=[
    {title:'古城寻根 · 海归游子',roles:[0],cost:[2,0,1],
      intro:'祖上六代前迁往日本。临行前，祖母交给你一张泛黄的照片、一把铜钥匙和半封没有寄出的家书。信上写着「临江，槐树下，等你回来」。你第一次踏进临江县，街坊端着茶杯问：姑娘，你在找哪一家？',
      steps:[['展示泛黄照片','街坊仔细端详：这是旧石桥，不过桥上的牌匾早就换过了。'],['询问旧街名','他说，过去的槐安巷如今并入了城西老街。'],['查看家书与邮戳','街坊认出邮戳，帮你在地图圈出三个地点。地址已经获得。走累了就来喝茶，别急。']]},
    {title:'街边小巷 · 旧日误会',roles:[1,2],cost:[4,1,3],
      intro:'白天的老街上，两位街坊正在整理门前的旧物，以为你是古董收购商。「这些木箱不卖，是我爷爷留下的。」你解释自己只是想寻访祖宅。',
      steps:[['说明来意','你展示旧照片，街坊知道你不是来买东西的，误会消除。'],['比对木箱上的刻字','木箱的署名与半封家书相同。'],['询问搬迁记录','志愿讲解员取出旧街区图，指出祖宅旧址；不附带任何条件。'],['记下路线','你向大家道谢，可以邀请同行，也可以各自告别。']]},
    {title:'落日余晖 · 待你而归',roles:[],cost:[2,0,1],
      intro:'河边的太阳落在石桥另一侧，水面闪着橙色微光。你坐下休息，从行李中取出铜钥匙，钥匙柄上刻着一个「槐」字。',
      steps:[['整理行李、喝水休息','一杯温水和片刻休息，让长途旅行的疲惫慢慢缓解。'],['检查铜钥匙和家书','钥匙刻字恰好和地图上的旧街名相同。'],['重拍旧照片的角度','你拍下石桥，把新线索写入手账。可独处，也可请一位同场演员陪坐谈谈故乡。']]},
    {title:'酒店休息 · 来日再寻',roles:[3],cost:[2,0,0],
      intro:'天色渐暗，旅店店主为每位客人安排独立住宿和公共休息区。你在大厅遇到另一位旅行者，聊起各自的故乡。',
      steps:[['登记行李','店主为你保管大件行李。双方均可各自休息。'],['翻看旅行手册','你找到一张记载旧城变迁的地图。'],['安排明日路线','旅客说：如果你愿意，明天我可以陪你找找。你也可以自己去。']],
      chats:['你也在找老街吗？','我来临江是为了看看旧城。','离开故乡之后，你最惦记什么？','你的照片很有年代感。','这几年城西变化很大。','这把铜钥匙看上去很老了。','一路上最难忘的是哪件事？','家书的残页也许能接上族谱。','听说祖宅附近有棵老槐树。','明天可以沿着石桥那条路走。','你向往怎样的生活？','早点休息，若有缘明天再见。']},
    {title:'早餐铺子 · 晨光热茶',roles:[4],cost:[1,0,0],
      intro:'次日清晨，蒸笼冒着热气。老板正在揉面：「第一次来临江？尝尝我们这儿的老味道。」',
      steps:[['自选早餐','你吃了些点心，继续赶路。'],['闲聊旧街与铺子历史','店主说，早餐摊已经传了三代。'],['查看墙上的旧照片','老板认出照片中的院门，指出一处尚未拆除的老井。'],['记下路线、感谢老板','古宅线索已经得到，不附带任何互惠条件。']]},
    {title:'破落古宅 · 雨檐下的陌生人',roles:[5,6,7,8,9],cost:[5,1,4],
      intro:'院墙早已坍塌，屋檐下有人避雨。大家并不认识你，只是担心房屋安全。你保持距离，在安全的院外解释来意。',
      steps:[['展示照片和铜钥匙','你告诉借宿者，自己只是循着家书寻找祖宅。大家理解了来意。'],['与借宿者分别交谈','有人记得老井，有人保存着门牌，有人知道修缮计划。'],['辨认屋檐与石碑','一块刻着祖辈旧姓的石碑印证了家族旧址。'],['到安全区域等待援助','你离开破损房屋，志愿者主动帮忙联系族谱保管人。']]},
    {title:'雷雨桥段 · 家族重现',roles:[3,10],cost:[3,0,2],
      intro:'雷雨将至，昨夜的旅客带着熟悉旧城的族谱保管人来到祖宅外。两位同行者并非你的亲属。族谱显示，六代前有一支家族远赴日本，另一支仍留临江。',
      steps:[['核对族谱和信物','你找到祖辈名字和完整家书，恰好接上手里的半截。'],['阅读祖辈的约定','「若有后人读到此信，不必问归期。故乡永远有一扇门。」'],['选择未来的往来方式','你可以保持联系、共同记录历史，也可以独自继续旅程。'],['雨停后道别与合影','你站回石桥，将新的照片夹进家书。终于知道自己从哪里来。']]}
  ];
  // Ending rewards come solely from completing the ordinary story; optional private branches never affect them.
  const endings=Object.freeze({
    reunion:{label:'认亲重聚',reward:600,mood:14,rep:10,energy:0,line:'族谱补上失落的家书，大家相约每年回到临江。'},
    restore:{label:'合伙修缮老宅',reward:1000,mood:12,rep:14,energy:4,line:'你与志愿者记录修缮计划，将老宅留作未来的茶叙小院。额外投入四点精力。'},
    keep_touch:{label:'保持往来',reward:400,mood:8,rep:6,energy:0,line:'互留信物复印件、通信地址，约好以后再见。'},
    solo:{label:'继续独行',reward:250,mood:6,rep:4,energy:0,line:'你收好家书与照片，沿着石桥独自走向下一段旅程。'}
  });
  const restChoices=Object.freeze({
    water:{label:'喝杯温水聊几句',mood:6,line:'你喝了杯温水，大家平静地聊了几句。'},
    rest:{label:'整理行装、安静休息',mood:4,line:'你收拾好行李和线索，留一点安静时间。'},
    goodnight:{label:'互道晚安、各自休息',mood:3,line:'你们互道祝福，各自休息。'}
  });
  // Reuse M386ExperienceDetails.commonTypes and actLabels (same shared contract as bath cafe & m3205).
  const rawActLabel=k=>String(D()?.actLabels?.[k]??k);
  const stripParens=s=>String(s??'').replace(/[（(][^）)]*[）)]/g,'').trim();
  const actLabel=k=>stripParens(rawActLabel(k))||rawActLabel(k);
  const actParenNotes=keys=>{
    const out=[];
    for(const k of keys||[]){
      const raw=rawActLabel(k),m=raw.match(/[（(]([^）)]+)[）)]/);
      if(m&&m[1])out.push(actLabel(k)+'：'+m[1].trim());
    }
    return out;
  };
  const sharedTypes=(e,a,p)=>{
    const list=D()?.commonTypes?.(e,[a,p]);
    return Array.isArray(list)?list:[];
  };
  const actCountsFrom=map=>{
    const counts={};
    for(const keys of map.values())for(const k of keys)if(k)counts[k]=(counts[k]||0)+1;
    return counts;
  };
  const HELP_OPEN_KEY='rta_r4_heritage_help_open',LAST_PICKS_KEY='rta_r4_heritage_last_picks';
  const readHelpOpen=()=>{try{return localStorage.getItem(HELP_OPEN_KEY)==='1';}catch{return false;}};
  const writeHelpOpen=open=>{try{localStorage.setItem(HELP_OPEN_KEY,open?'1':'0');}catch{}};
  const readLastPicks=()=>{try{const arr=JSON.parse(localStorage.getItem(LAST_PICKS_KEY)||'[]');return Array.isArray(arr)?arr.filter(x=>typeof x==='string'):[];}catch{return [];}};
  const writeLastPicks=keys=>{try{localStorage.setItem(LAST_PICKS_KEY,JSON.stringify([...new Set(keys)]));}catch{}};
  const helpFold=(id,lines)=>'<details class="m3218-help-fold" id="'+id+'"'+(readHelpOpen()?' open':'')+'><summary>说明与规则</summary><ul>'+
    lines.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></details>';
  const actStatsMarkup=(counts,title='自选项目统计',foldId='',isOpen=false)=>{
    const entries=Object.entries(counts||{}).filter(([,n])=>safeInt(n)>0);
    const body=entries.length
      ?'<div class="m3217-item-stats">'+entries.map(([k,n])=>'<span class="m3217-pill"><b>'+esc(actLabel(k))+'</b><span>'+safeInt(n)+' 次</span></span>').join('')+'</div>'
      :'<p class="item-desc m3217-empty-note">暂未勾选项目</p>';
    if(!foldId)return '<div class="m3217-item-block"><div class="m3217-subhead">'+esc(title)+'</div>'+body+'</div>';
    return '<details class="m3215-wear m3218-fold" id="'+foldId+'"'+(isOpen?' open':'')+'><summary>'+esc(title)+' · '+entries.reduce((s,x)=>s+x[1],0)+' 次</summary><div class="m3218-fold-body">'+body+'</div></details>';
  };
  const peerSummaryCards=(d,open=false)=>{
    const grouped=new Map();
    for(const key of d.privateCompleted){
      const [actStr,pid]=key.split(':'),actIdx=Number(actStr);
      const p=d.cast.find(x=>String(x.id)===pid);if(!p)continue;
      const info=grouped.get(pid)||{name:p.name,acts:[],types:[]};
      info.acts.push(actIdx+1);
      for(const k of d.privateActLog.get(key)||[])info.types.push(actLabel(k));
      grouped.set(pid,info);
    }
    if(!grouped.size)return '';
    const inner=[...grouped.entries()].map(([pid,info])=>
      '<details class="m3217-person-card" id="m3217Peer-'+esc(pid)+'"><summary><span>'+esc(info.name)+'</span><span class="m3217-peer-meta">'+info.acts.length+' 幕</span></summary>'+
      '<div class="m3217-peer-body"><p class="item-desc">幕次：第 '+info.acts.join('、')+' 幕</p>'+
      '<p class="item-desc">项目：'+(info.types.length?esc(info.types.join('、')):'仅留白淡出')+'</p></div></details>'
    ).join('');
    return '<details class="m3215-wear m3218-fold" id="m3218PeerFold"'+(open?' open':'')+'><summary>按人物明细 · '+grouped.size+' 位</summary><div class="m3217-person-list m3218-fold-body">'+inner+'</div></details>';
  };
  const fmtLoss=v=>{const n=Math.max(0,Math.round(Number(v)||0));return n>0?'−'+n:'0';};
  const kpiStrip=(acts,trans,energy,health,clean)=>'<div class="m3217-kpi-grid" role="group" aria-label="结算总览">'+
    '<div class="m3217-kpi"><b>'+acts+' / 7</b><span>实际参与幕数</span></div>'+
    '<div class="m3217-kpi"><b>'+trans+' 次</b><span>自愿转场</span></div>'+
    '<div class="m3217-kpi"><b>'+fmtLoss(energy)+'</b><span>精力消耗</span></div>'+
    '<div class="m3217-kpi"><b>'+fmtLoss(health)+' / '+fmtLoss(clean)+'</b><span>健康 / 整洁</span></div></div>';
    // Body-part wear from ordinary sightseeing, carrying luggage, meals and the weather.
  // No wear is attributed to optional private narrative transitions.
  const partWear=[
    {hands:{health:0,clean:1},feet:{health:0,clean:3}},
    {feet:{health:1,clean:4},upper:{health:0,clean:1}},
    {hands:{health:0,clean:1},feet:{health:0,clean:1}},
    {},
    {hands:{health:0,clean:2},mouth:{health:0,clean:1}},
    {hands:{health:1,clean:4},feet:{health:0,clean:4},upper:{health:0,clean:3}},
    {feet:{health:0,clean:3},upper:{health:0,clean:4}}
  ];
  const actionSpeakers=[[0,0,0],[0,1,1,-1],[-1,-1,-1],[-1,-1,0],[-1,0,0,-1],[0,1,2,-1],[1,1,-1,-1]];
  const clueAt=[
    {1:'槐安巷旧街名',2:'邮戳与三处地址'},
    {1:'木箱旧署名',2:'古城搬迁路线图'},
    {1:'铜钥匙上的槐字',2:'石桥新旧对照照片'},
    {1:'旅店旧城地图'},
    {2:'祖宅门牌与老井位置'},
    {2:'家族石碑拓印'},
    {0:'六代族谱与完整家书'}
  ];
  const session=new WeakMap(),safeInt=v=>Math.max(0,Math.floor(Number(v)||0));
  const actorAvailable=p=>Boolean((window.PrivateHistory?.grown?window.PrivateHistory.grown(p):p?.age>=18)&&N().playable(p)&&
    !(Number.isFinite(E().state.n2?.profiles?.['p:'+p.id]?.energy)&&E().state.n2.profiles['p:'+p.id].energy<=0));
  const personList=a=>N().people().filter(p=>p.id!==a.id&&actorAvailable(p));
  const active=d=>E().state===d.state&&E().state.day===d.day&&N().actor()?.id===d.actor.id&&E().state.currentScene==='old_town_lane';
  const summary=(e,id)=>{const p=e?.state?.n2?.profiles?.['p:'+id]?.heritage3213||{};return {shows:safeInt(p.shows),acts:safeInt(p.acts),complete:safeInt(p.complete),privateTransitions:safeInt(p.privateTransitions)};};
  function profileMarkup(e,id){
    const r=summary(e,id),history=e?.state?.n2?.profiles?.['p:'+id]?.heritage3213||{},byAct=history.privateByAct||{};
    const old=Math.max(0,r.privateTransitions-Object.values(byAct).reduce((sum,n)=>sum+safeInt(n),0));
    const adultOn=window.HouseholdRelations?.adults?.(e)===true&&Boolean(window.M3Experience?.enabled?.(e));
    const privateCount=adultOn?' · 自愿亲密转场 '+r.privateTransitions+' 次':'';
    const privateFold=adultOn?'<details><summary>分幕亲密转场统计</summary><div class="m3214-ending-stats">'+scenes.map((_,i)=>'<span>第 '+(i+1)+' 幕 · '+safeInt(byAct[i])+' 次</span>').join('')+'</div>'+(old?'<p class="item-desc">早期未按幕记录 '+old+' 次，不补造分类。</p>':'')+'</details>':'';
    return '<details class="profile-fold"><summary>古城故事汇 · '+r.shows+' 场</summary><div class="item-desc">实际参与 '+r.acts+' 幕 · 完整演出 '+r.complete+' 场'+privateCount+'</div>'+(history.lastEnding&&endings[history.lastEnding]?'<p class="item-desc">最近结局：'+endings[history.lastEnding].label+'</p>':'')+'<p class="item-desc">累计剧场收入 ¥'+safeInt(history.totalReward).toLocaleString('zh-CN')+' · 剧场口碑 '+safeInt(history.storyReputation)+' · 心情收益 '+safeInt(history.storyMood)+'</p><div class="m3214-ending-stats">'+Object.entries(endings).map(([id,ending])=>'<span>'+ending.label+' · '+safeInt(history.endingCounts?.[id])+' 场</span>').join('')+'</div>'+privateFold+'</details>';
  }
  function transitionRows(d){
    return scenes.map((scene,index)=>{
      const people=d.cast.filter(p=>d.privateCompleted.has(index+':'+p.id)).map(p=>p.name);
      return {index,label:scene.title,count:people.length,people};
    });
  }
  function transitionTable(rows,open=false){
    if(!rows)return '';
    return '<details class="m3215-wear" id="m3215Records" '+(open?'open':'')+'><summary>自愿亲密转场 · 分幕记录</summary><table class="m3212-wear-table"><thead><tr><th>幕次</th><th>角色</th><th>实际完成</th></tr></thead><tbody>'+
      rows.map(r=>'<tr><th scope="row">'+(r.index+1)+' 幕</th><td>'+esc(r.people.join('、')||'无')+'</td><td>'+r.count+'</td></tr>').join('')+'</tbody></table></details>';
  }
  function participants(d){
    if(d.index===2)return d.companion===null?[]:d.cast.filter(p=>p.id===d.companion);
    const selected=[];
    // Keep the first requested role stable across acts, then fill other roles with distinct cast members when possible.
    for(const i of scenes[d.index].roles){
      if(selected.length>=d.cast.length)break;
      for(let offset=0;offset<d.cast.length;offset++){
        const p=d.cast[(i+offset)%d.cast.length];
        if(p&&!selected.some(other=>other.id===p.id)){selected.push(p);break;}
      }
    }
    return selected;
  }
  // No relationship is implied by casting or ordinary cooperation. A private scene always requires fresh bilateral consent.
  function eligiblePrivate(d,p){
    if(!active(d)||!p||p.id===d.actor.id||!d.agreed.has(p.id)||d.invites.get(p.id)!=='接受协作')return false;
    const protagonist=N().actor(),peer=N().lookup(p.id);
    if(!protagonist||protagonist.age<18||!peer||peer.age<18||!N().playable(peer))return false;
    if(window.FamilyLife?.related(E(),protagonist.id,peer.id))return false;
    if(d.steps.size!==scenes[d.index].steps.length)return false;
    return d.index!==3||d.chat>=10;
  }
  function loss(d,full=false) {
    const total=[0,0,0];
    for(const index of d.touched)scenes[index].cost.forEach((v,i)=>total[i]+=v);
    if(full)total[0]+=endings[d.future]?.energy||0;
    return total;
  }
  function wearPlan(d){
    const [,health,clean]=loss(d),parts={};
    for(const index of d.touched)for(const [id,cost] of Object.entries(partWear[index]||{})){
      const row=parts[id]||={health:0,clean:0};row.health+=cost.health;row.clean+=cost.clean;
    }
    return {overall:{health,clean},parts};
  }
  function wearRows(before,plan){
    const rows=[{id:'overall',label:'整体',value:before.overall,cleanliness:before.overallCleanliness},...before.parts];
    return rows.flatMap(row=>{
      const cost=row.id==='overall'?plan.overall:plan.parts[row.id];
      if(!cost||(!cost.health&&!cost.clean))return [];
      return [{label:row.label,hFrom:row.value,hTo:Math.max(0,row.value-cost.health),cFrom:row.cleanliness,cTo:Math.max(0,row.cleanliness-cost.clean)}];
    });
  }
  function wearTable(rows,open=false){
    if(!rows?.length)return '';
    return '<details class="m3215-wear" id="m3215Wear" '+(open?'open':'')+'><summary>健康度与整洁度明细 · '+rows.length+' 项</summary>'+
      '<table class="m3212-wear-table"><thead><tr><th scope="col">部位</th><th scope="col">健康度</th><th scope="col">整洁度</th></tr></thead><tbody>'+
      rows.map(r=>'<tr><th scope="row">'+esc(r.label)+'</th><td class="'+(r.hTo<r.hFrom&&r.hTo<=20?'m3212-wear-low':'')+'">'+r.hFrom+'→'+r.hTo+'</td><td>'+r.cFrom+'→'+r.cTo+'</td></tr>').join('')+'</tbody></table></details>';
  }
  function receipt(d,full){
    if(!active(d))return {ok:false,msg:'本场角色或日期已变化，未扣除数值。'};
    if(d.settled)return {ok:false,msg:'本场已经结算。'};
    if(!d.touched.size){d.settled=true;return {ok:true,acts:0,privateTransitions:0,clubActCounts:{},energy:0,health:0,clean:0,income:0,mood:0,rep:0};}
    const e=E(),p=N().profile(d.actor.id),before=N().getEnergy(d.actor.id),scores=H().read(e,d.actor.id);
    const state=e.state,remember=(o,fields)=>o?fields.map(k=>[o,k,Object.hasOwn(o,k),o[k]]):[];
    const restore=list=>{for(const [o,k,had,v] of list)if(had)o[k]=v;else delete o[k];};
    const [energy,health,clean]=loss(d,full),plan=wearPlan(d),rows=wearRows(scores,plan);
    // Out-of-range deductions clamp safely to 0 without blocking theatre settlement.
    const ending=full?(endings[d.future]||endings.reunion):null,prior=p.heritage3213||{};
    const balance=N().balance(d.actor.id,'personal'),income=Math.max(0,Math.min(ending?.reward||0,1e9-balance));
    const mood=(ending?.mood||0)+[...d.restChoices.values()].reduce((sum,key)=>sum+(restChoices[key]?.mood||0),0),rep=ending?.rep||0;
    const nextEnergy=Math.max(0,(Number(before)||0)-energy),hp=Math.max(0,scores.overall-health),tidy=Math.max(0,scores.overallCleanliness-clean);
    const stats=summary(e,d.actor.id),transitions=transitionRows(d),runActCounts=actCountsFrom(d.privateActLog);
    const mergedActCounts={...prior.clubActCounts};
    for(const [k,v] of Object.entries(runActCounts))mergedActCounts[k]=safeInt(mergedActCounts[k])+safeInt(v);
    const peerActBuckets=new Map();
    for(const [key,types] of d.privateActLog){
      if(!types.length)continue;
      const sep=key.indexOf(':'),rawPid=sep>=0?key.slice(sep+1):key;
      const peer=d.cast.find(x=>String(x.id)===rawPid)||N().lookup?.(rawPid);
      if(!peer||!peer.id||peer.id===d.actor.id)continue;
      const existing=peerActBuckets.get(peer.id)||{peer,counts:{},occurrences:0};
      for(const t of types){existing.counts[t]=(existing.counts[t]||0)+1;existing.occurrences++;}
      peerActBuckets.set(peer.id,existing);
    }
    const roster=window.FamilyLife?.roster?.(e);
    const allPeople=new Set([d.actor]);
    for(const copy of roster?.get?.(d.actor.id)||[])allPeople.add(copy);
    for(const {peer} of peerActBuckets.values()){
      allPeople.add(peer);
      for(const copy of roster?.get?.(peer.id)||[])allPeople.add(copy);
    }
    const peerProfiles=[...peerActBuckets.keys()].map(id=>state.n2?.profiles?.['p:'+id]).filter(Boolean);
    const snapshotTargets=[
      [state,['m36Experience']],
      [p,['energy','staminaReserve347','health174','heritage3213','personalBalance']],
      ...peerProfiles.map(prof=>[prof,['energy','staminaReserve347','health174','personalBalance']]),
      ...[...allPeople].map(row=>[row,['intimacyStatus','intimacyConfirmed','sexualHistoryLocked']])
    ];
    const applyBatch=()=>{
      const syncedActCounts={...(prior.m386SyncedCounts||{})};
      const historyEnabled=window.HouseholdRelations?.adults?window.HouseholdRelations.adults(e)===true:Boolean(window.CountyChronicle?.data?.(state)?.adults);
      if(historyEnabled&&peerActBuckets.size&&window.PrivateHistory?.recordMany){
        const eligible=[...peerActBuckets.values()].filter(({peer,counts,occurrences})=>{
          if(window.PrivateHistory.grown&&!window.PrivateHistory.grown(peer))return false;
          if(!window.PrivateHistory.grown&&window.PrivateHistory.adult&&!window.PrivateHistory.adult(peer))return false;
          return !D()?.healthBlock?.(e,[d.actor,peer],{activity:'old_town_heritage',clubActCounts:counts,occurrences,perPeerOccurrences:occurrences,confirmLow:false});
        });
        if(eligible.length){
          let {batchSnap,succeeded}=recordEntries(eligible);
          if(succeeded.length>0&&succeeded.length<eligible.length){
            // Replay once with only the peers that succeeded so sessionPeers.count stays exact.
            restore(batchSnap);
            ({batchSnap,succeeded}=recordEntries(succeeded));
          }else if(!succeeded.length){
            restore(batchSnap);
          }
          for(const {counts} of succeeded){
            for(const [t,qty] of Object.entries(counts))syncedActCounts[t]=safeInt(syncedActCounts[t])+qty;
          }
        }
      }
      N().setEnergy(d.actor.id,nextEnergy);
      H().applyWear(p,plan);
      p.personalBalance=balance+income;
      p.heritage3213={...prior,shows:stats.shows+1,acts:stats.acts+d.touched.size,complete:stats.complete+(full?1:0),privateTransitions:stats.privateTransitions+d.privateCompleted.size,privateByAct:Object.fromEntries(transitions.map(r=>[r.index,safeInt(prior.privateByAct?.[r.index])+r.count])),
        clubActCounts:mergedActCounts,m386SyncedCounts:syncedActCounts,
        totalReward:safeInt(prior.totalReward)+income,storyMood:safeInt(prior.storyMood)+mood,storyReputation:safeInt(prior.storyReputation)+rep,
        ...(ending?{lastEnding:d.future,endingCounts:{...prior.endingCounts,[d.future]:safeInt(prior.endingCounts?.[d.future])+1}}:{})};
      window.M3Settlement?.note(e,[d.actor],'古城故事汇 · 演出结算',false,true);
      return {ok:true,acts:d.touched.size,privateTransitions:d.privateCompleted.size,clubActCounts:runActCounts,full,wear:rows,transitions,ending:ending?d.future:null,income,mood,rep,energy:before-nextEnergy,health:scores.overall-hp,clean:scores.overallCleanliness-tidy};
    };
    const recordEntries=entries=>{
      const batchSnap=[
        ...remember(state,['m36Experience']),
        ...[...allPeople].flatMap(row=>remember(row,['intimacyStatus','intimacyConfirmed','sexualHistoryLocked']))
      ];
      state.m36Experience={...state.m36Experience};
      const sessionPeers={id:d.actor.id,count:entries.length};
      const succeeded=[];
      let first=true;
      for(const entry of entries){
        const ok=window.PrivateHistory.recordMany(e,[d.actor,entry.peer],{
          activity:'old_town_heritage',
          clubActCounts:entry.counts,
          occurrences:entry.occurrences,
          sessionPeers,
          groupSkipIds:first?[]:[d.actor.id]
        });
        if(ok){first=false;succeeded.push(entry);}
      }
      return {batchSnap,succeeded};
    };
    if(window.R4Tx?.runBatch){
      return window.R4Tx.runBatch('old_town_heritage',{
        draft:d,
        lockKey:'batch:old_town_heritage:'+d.actor.id,
        snapshotTargets,
        apply:applyBatch,
        save:()=>N().save(),
        failMsg:'存档未成功，本场数值未扣除，可重试结算。',
        errorMsg:err=>'存档未成功'+(err&&err.message&&err.message!=='save'?'：'+err.message:'')+'，本场数值未扣除，可重试结算。',
        onCommit:()=>{d.settled=true;}
      });
    }
    const snap=snapshotTargets.flatMap(([o,fields])=>remember(o,fields));
    try{
      const result=applyBatch();
      if(N().save()===false)throw Error('save');
      d.settled=true;
      return result;
    }catch(err){
      restore(snap);
      const why=err&&err.message&&err.message!=='save'?'：'+err.message:'';
      return {ok:false,msg:'存档未成功'+why+'，本场数值未扣除，可重试结算。'};
    }
  }
  const portrait=p=>window.PortraitEngine?.renderPortraitSVG({...p,look:p.look?{...p.look}:undefined},{mode:'avatar',decorative:true})||'';
  const shuffle=arr=>{const copy=arr.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function open(ui,back){
    const e=E(),a=N().actor();if(!a||a.age<18||e.state.currentScene!=='old_town_lane')return;
    const d={state:e.state,day:e.state.day,actor:a,chosen:new Map(),agreed:new Set(),declined:new Set(),self:false,match:'random',query:'',page:0,gender:'',count:11,cast:[],index:0,lastStage:null,lastStep:null,showRecords:true,showWear:true,fadePending:false,speaker:a.id,clues:new Set(),touched:new Set(),steps:new Set(),invites:new Map(),privateOffered:false,privateChoices:new Map(),privateCompleted:new Set(),privateActDraft:new Map(),privateActLog:new Map(),companion:null,care:new Set(),restChoices:new Map(),future:'reunion',chat:0,breakfast:new Set(['包子']),settled:false,started:false};
    session.set(e,d);
    const live=()=>session.get(E())===d&&active(d);
    const btn=(text,attr,primary=false)=>'<button class="'+(primary?'btn-jade':'btn-subtle')+'" type="button" '+attr+'>'+text+'</button>';
    const modal=(inner,locked=true)=>{
      const key='m3213:'+(d.settled?'receipt':d.started?'act-'+d.index:'casting');
      const previous=document.getElementById('m3213Heritage'),same=previous?.dataset.viewKey===key;
      const previousBody=previous?.querySelector('.m3216-scroll');
      const previousTop=same?(previousBody?.scrollTop||0):0;
      const openIds=same?[...previousBody?.querySelectorAll('details[id][open]')||[]].map(el=>el.id):[];
      ui.openModal('<section id="m3213Heritage" class="relationship-desk" data-view-key="'+key+'"><header class="n2-street-head"><h2 class="section-heading">古城故事汇 · 归乡的第六代</h2></header>'+inner+'</section>','n2-street-modal m3216-heritage-sheet',{locked,viewKey:key});
      const root=document.getElementById('m3213Heritage'),heading=root.querySelector('header');
      const nav=root.querySelector('.m3215-cast-bottom,.m3214-stage-bottom,#m3213Done');
      const body=document.createElement('div');body.className='m3216-scroll';body.setAttribute('role','region');body.setAttribute('aria-label',d.settled?'演出结算':d.started?'本幕剧情':'演员选择');
      const footer=document.createElement('footer');footer.className='m3216-footer';
      const stageStatus=root.querySelector('#m3213StageStatus');
      // Place the header/footer outside the only scrollable region; never overlap or mask cards.
      for(const node of [...root.childNodes])if(node!==heading&&node!==nav&&node!==stageStatus)body.append(node);
      root.append(body);if(stageStatus)footer.append(stageStatus);if(nav)footer.append(nav);root.append(footer);
      for(const el of body.querySelectorAll('details[id]'))if(openIds.includes(el.id))el.open=true;
      body.scrollTop=previousTop;
      return root;
    };
    function jumpSelected(){
      const root=document.getElementById('m3213Heritage'),body=root?.querySelector('.m3216-scroll'),target=root?.querySelector('#m3215Selected');
      if(body&&target)body.scrollTo({top:body.scrollTop+target.getBoundingClientRect().top-body.getBoundingClientRect().top,behavior:'auto'});
    }
    const eligible=()=>personList(a);
    function ordered(pool){
      const list=shuffle(pool);
      if(d.match==='known')list.sort((p,q)=>Number(Boolean(N().known?.(q.id)))-Number(Boolean(N().known?.(p.id)))||(N().rapport?.(q.id)||0)-(N().rapport?.(p.id)||0));
      return list;
    }
    function pick(){
      const all=eligible(),filtered=all.filter(p=>(!d.gender||p.gender===d.gender)&&(!d.query||String(p.name+' '+(p.job||'')+' '+p.age).includes(d.query)));
      const pages=Math.max(1,Math.ceil(filtered.length/6));d.page=Math.max(0,Math.min(pages-1,d.page));
      const visible=filtered.slice(d.page*6,d.page*6+6);
      const root=modal('<p class="item-desc m3215-cast-intro">主角 '+esc(a.name)+' · 选择 2–11 位成年演员，可兼演、可中途退出。普通演出单独确认，亲密转场需另行确认，不涉及怀孕。</p>'+
        '<section class="county-plan m3215-candidate-section"><div class="m3215-cast-heading"><h3>选角 · '+d.chosen.size+'/11</h3>'+btn('查看已选 '+d.chosen.size+' 人','id="m3215ViewSelected"')+'</div><div class="m3215-filters"><label class="m3215-search">姓名或职业 <input id="m3213Search" value="'+esc(d.query)+'" placeholder="搜索姓名、职业、年龄"></label>'+
        '<label>性别 <select id="m3213Gender"><option value="">全部</option><option value="M" '+(d.gender==='M'?'selected':'')+'>男</option><option value="F" '+(d.gender==='F'?'selected':'')+'>女</option></select></label>'+
        '<label>匹配方式 <select id="m3214Match"><option value="random" '+(d.match==='random'?'selected':'')+'>随机</option><option value="known" '+(d.match==='known'?'selected':'')+'>熟人优先</option></select></label><label>匹配人数 <select id="m3213Count">'+Array.from({length:10},(_,i)=>'<option '+(d.count===i+2?'selected':'')+'>'+(i+2)+'</option>').join('')+'</select></label>'+
        '</div>'+btn(d.match==='known'?'熟人优先匹配':'随机匹配','id="m3213Random"',true)+
        '<div class="m3213-actors">'+visible.map(p=>'<label class="m3213-person m3215-picker-card"><span class="m3181-bath-portrait">'+portrait(p)+'</span><span class="m3215-cast-main"><b>'+esc(p.name)+'</b><small>'+p.age+' 岁 · '+esc(p.job||'街坊')+'</small></span><input type="checkbox" data-pick="'+esc(p.id)+'" '+(d.chosen.has(p.id)?'checked':'')+'></label>').join('')+'</div>'+
        '<div class="n2-street-actions">'+btn('上一页','id="m3213Prev" '+(!d.page?'disabled':''))+'<span>'+ (d.page+1)+' / '+pages+' 页</span>'+btn('下一页','id="m3213Next" '+(d.page>=pages-1?'disabled':''))+'</div></section>'+
        '<section class="county-plan" id="m3215Selected"><div class="m3215-cast-heading"><h3>已选演员及确认</h3>'+btn('一键同意普通演出','id="m3215AgreeAll" '+(!d.chosen.size?'disabled':''),true)+'</div><p class="item-desc">在本页确认普通演出，无需切换身份。未回应或婉拒不能开演；换人仅重置该席位。'+(d.chosen.size<11?' 选角不足11位时，部分演员兼演不同幕次。':'')+'</p>'+[...d.chosen.values()].map((p,i)=>'<div class="m3213-person m3215-cast-card"><span class="m3181-bath-portrait">'+portrait(p)+'</span><span class="m3215-cast-main"><b>'+esc(p.name)+'</b><small>演员 '+(i+1)+'</small></span><input type="checkbox" data-agree="'+esc(p.id)+'" '+(d.agreed.has(p.id)?'checked':'')+' '+(d.declined.has(p.id)?'disabled':'')+' aria-label="'+esc(p.name)+' 同意演出"><span class="m3215-agree-label">同意演出</span><span class="m3214-cast-status" data-cast-state="'+esc(p.id)+'">'+(d.agreed.has(p.id)?'已同意':d.declined.has(p.id)?'婉拒 · 个人意愿':'待回应')+'</span><div class="m3214-cast-actions">'+btn('婉拒','data-decline="'+esc(p.id)+'"')+btn('换人','data-replace="'+esc(p.id)+'"')+btn('移除','data-remove="'+esc(p.id)+'"')+'</div></div>').join('')+
        '<label class="county-opt"><input type="checkbox" id="m3213Self" '+(d.self?'checked':'')+'> 主角同意演出</label></section>'+
        '<div class="m3215-cast-bottom"><p id="m3213Status" role="status" class="item-desc"></p><div class="n2-street-actions">'+btn('进入表演','id="m3213Start"',true)+btn('返回沈老','id="m3213Back"')+'</div></div>');
      const find=id=>root.querySelector('#'+id);
      const ready=()=>d.chosen.size>=2&&d.chosen.size<=11&&d.self&&d.agreed.size===d.chosen.size;
      const sync=()=>{find('m3213Start').disabled=!ready();root.querySelectorAll('[data-cast-state]').forEach(el=>{
        const p=[...d.chosen.values()].find(x=>String(x.id)===el.dataset.castState);el.textContent=p&&d.agreed.has(p.id)?'已同意':p&&d.declined.has(p.id)?'婉拒 · 个人意愿':'待回应';
      });find('m3213Status').textContent='已确认 '+(d.agreed.size+(d.self?1:0))+' / '+(d.chosen.size+1)+' 人';};
      find('m3215ViewSelected').onclick=jumpSelected;
      find('m3215AgreeAll').onclick=()=>{
        if(!live())return;
        for(const id of d.chosen.keys())if(!d.declined.has(id))d.agreed.add(id);
        d.self=true;pick();requestAnimationFrame(jumpSelected);
      };
      find('m3213Search').onchange=ev=>{d.query=ev.target.value.trim();d.page=0;pick();};
      find('m3213Gender').onchange=ev=>{d.gender=ev.target.value;d.page=0;pick();};
      find('m3214Match').onchange=ev=>{d.match=ev.target.value;pick();};
      find('m3213Count').onchange=ev=>{d.count=Number(ev.target.value);};
      find('m3213Random').onclick=()=>{d.chosen.clear();d.agreed.clear();d.declined.clear();d.self=false;for(const p of ordered(filtered).slice(0,d.count))d.chosen.set(p.id,p);pick();requestAnimationFrame(jumpSelected);};
      find('m3213Prev').onclick=()=>{d.page--;pick();};find('m3213Next').onclick=()=>{d.page++;pick();};
      root.querySelectorAll('[data-pick]').forEach(el=>el.onchange=()=>{
        const p=all.find(p=>String(p.id)===el.dataset.pick);if(!p)return;
        if(el.checked&&d.chosen.size<11)d.chosen.set(p.id,p);else{d.chosen.delete(p.id);d.agreed.delete(p.id);d.declined.delete(p.id);}pick();
      });
      root.querySelectorAll('[data-agree]').forEach(el=>el.onchange=()=>{const p=[...d.chosen.values()].find(p=>String(p.id)===el.dataset.agree);if(!p||d.declined.has(p.id))return;if(el.checked){d.agreed.add(p.id);d.declined.delete(p.id);}else d.agreed.delete(p.id);sync();});
      root.querySelectorAll('[data-decline]').forEach(el=>el.onclick=()=>{
        const p=[...d.chosen.values()].find(x=>String(x.id)===el.dataset.decline);
        if(!p)return;d.agreed.delete(p.id);d.declined.add(p.id);pick();
      });
      root.querySelectorAll('[data-replace]').forEach(el=>el.onclick=()=>{
        if(!live())return;
        const old=[...d.chosen.values()].find(x=>String(x.id)===el.dataset.replace);if(!old)return;
        const replacement=ordered(filtered.filter(x=>!d.chosen.has(x.id)))[0]||ordered(all.filter(x=>!d.chosen.has(x.id)))[0];
        if(!replacement){find('m3213Status').textContent='没有其他可用演员，请调整筛选或先移除一位。';return;}
        d.chosen=new Map([...d.chosen].map(([id,p])=>id===old.id?[replacement.id,replacement]:[id,p]));
        d.agreed.delete(old.id);d.declined.delete(old.id);pick();
      });
      root.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{const p=[...d.chosen.values()].find(p=>String(p.id)===el.dataset.remove);if(p){d.chosen.delete(p.id);d.agreed.delete(p.id);d.declined.delete(p.id);}pick();});
      find('m3213Self').onchange=ev=>{d.self=ev.target.checked;sync();};sync();
      find('m3213Back').onclick=()=>{session.delete(e);back?.();};
      find('m3213Start').onclick=()=>{
        if(!live()||!ready())return;
        const ids=new Set(eligible().map(p=>p.id));
        if([...d.chosen.keys()].some(id=>!ids.has(id))){find('m3213Status').textContent='名单已变化，请重新选角。';return;}
        if(N().getEnergy(a.id)<=0){find('m3213Status').textContent='请先恢复精力。';return;}
        d.cast=[...d.chosen.values()];d.started=true;play();
      };
    }
    function privateMarkup(s,peers,done){
      if(!done)return '<section class="county-plan m3213-private"><h3>自愿亲密分支</h3><p class="item-desc">完成本幕剧情后开放</p></section>';
      if(d.index===3&&d.chat<10)return '<section class="county-plan m3213-private"><h3>自愿亲密分支</h3><p class="item-desc">完成 10 轮闲聊后开放</p></section>';
      const openPeers=peers.filter(p=>eligiblePrivate(d,p)&&!d.privateCompleted.has(d.index+':'+p.id)&&d.privateChoices.get(p.id)!=='declined');
      const doneCards=peers.filter(p=>d.privateCompleted.has(d.index+':'+p.id)).map(p=>{
        const key=d.index+':'+p.id,chosenTypes=(d.privateActLog.get(key)||[]).map(k=>actLabel(k));
        return '<div class="m3213-private-result" role="status"><b>'+esc(p.name)+'</b> · <span>已完成留白淡出</span>'+
          (chosenTypes.length?'<p class="item-desc">'+esc(chosenTypes.join('、'))+'</p>':'')+
          (d.index===3?'<p>'+(d.care.has(key)?'已相互问候':btn('相互问候','data-private-care="'+esc(p.id)+'"'))+'</p>':'')+'</div>';
      }).join('');
      const declinedNotes=peers.filter(p=>d.privateChoices.get(p.id)==='declined').map(p=>'<p class="item-desc">'+esc(p.name)+' · 已跳过</p>').join('');
      if(!openPeers.length){
        return '<section class="county-plan m3213-private"><h3>自愿亲密分支</h3>'+
          (doneCards||declinedNotes||'<p class="item-desc">本幕无可用对象</p>')+
          helpFold('m3218PrivHelp',['仅在普通剧情完成后开放','全自愿与安全措施门禁，不涉及怀孕','跳过或全不选无惩罚'])+'</section>';
      }
      if(d.privateOffered){
        const unionTypes=[];
        for(const p of openPeers)for(const k of sharedTypes(e,a,p))if(!unionTypes.includes(k))unionTypes.push(k);
        const bkey='batch:'+d.index;
        let draft=d.privateActDraft.get(bkey);
        if(!draft){
          const remembered=readLastPicks().filter(k=>unionTypes.includes(k));
          draft=new Set(remembered);
          if(remembered.length)d.privateActDraft.set(bkey,draft);
        }
        const picksHtml=unionTypes.length
          ?'<div class="m3188-cafe-picks m3217-item-grid">'+unionTypes.map(k=>'<label class="county-opt m3217-item-opt"><input type="checkbox" data-private-type="'+esc(k)+'" '+(draft.has(k)?'checked':'')+'> '+esc(actLabel(k))+'</label>').join('')+'</div>'
          :'<p class="item-desc m3217-empty-note">暂无共同可选项</p>';
        const avatarBar=openPeers.map(p=>{
          const id=esc(p.id),g=p.gender==='F'?'女':p.gender==='M'?'男':'未知';
          return '<div class="m3218-peer-chip">'+
            '<button type="button" class="m3217-cafe-head m3218-chip-head" data-private-profile="'+id+'" aria-label="查看 '+esc(p.name)+' 档案">'+
              '<span class="m3181-bath-portrait m3217-cafe-avatar">'+portrait(p)+'</span>'+
              '<span class="m3217-cafe-meta"><b>'+esc(p.name)+'</b><small>'+p.age+' 岁 · '+g+'</small></span>'+
            '</button>'+
            '<label class="county-opt m3218-chip-consent"><input type="checkbox" data-private-peer="'+id+'"> 同意参加</label></div>';
        }).join('');
        return '<section class="county-plan m3213-private"><h3>自愿亲密分支</h3>'+doneCards+
          '<div class="m3213-private-confirm m3217-cafe-wrap" data-private-form="batch">'+
            '<article class="m3217-cafe-card">'+
              '<div class="m3218-peer-strip">'+avatarBar+'</div>'+
              '<div class="m3218-shared-picks"><div class="m3217-subhead">共用选项模板</div>'+picksHtml+'</div>'+
            '</article>'+
            '<div class="m3217-cafe-self-group">'+
              '<label class="county-opt m3217-cafe-self"><input type="checkbox" data-private-self> 当前角色本人同意</label>'+
              '<label class="county-opt m3217-cafe-safe"><input type="checkbox" data-private-safe> 双方成年清醒，安全措施已备</label>'+
            '</div>'+
            '<div class="m3217-cafe-summary" data-private-live-summary role="status">预计本幕暂存 '+draft.size+' 项 · 本人确认 0/2</div>'+
            '<div class="m3217-cafe-preview item-desc" data-private-preview-box hidden></div>'+
            '<div class="m3217-cafe-actions">'+
              '<button type="button" class="btn-subtle" data-private-preview="batch">预览分配 / 重掷</button>'+
              '<button type="button" class="m3217-btn-confirm" data-private-finish="batch" disabled>确认并暂存</button>'+
              '<button type="button" class="btn-subtle m3217-btn-cancel" data-private-decline="batch">取消本次互动</button>'+
            '</div>'+
          '</div>'+
          helpFold('m3218PrivHelp',['多人共用一套选项模板，确认后在已同意对象间随机分配','不涉及怀孕，跳过或全不选无惩罚','演出结束或中途退出时统一结算',...actParenNotes(unionTypes)])+'</section>';
      }
      return '<section class="county-plan m3213-private"><h3>自愿亲密分支</h3>'+doneCards+declinedNotes+
        '<div class="m3213-private-row"><b>'+openPeers.length+' 位可邀约</b>'+btn('提出亲密邀约','data-private-offer="batch"')+'</div>'+
        helpFold('m3218PrivHelp',['勾选双方自愿后以留白淡出呈现','多人共用一套选项，确认后随机分配给已同意对象','不涉及怀孕，拒绝无惩罚'])+'</section>';
    }
    function everydayRest(done){
      if(!done)return '';
      const key=d.restChoices.get(d.index);
      return '<section class="county-plan m3218-rest"><h3>片刻休息</h3>'+helpFold('m3218RestHelp',['普通剧情中自选，每幕仅记一次'])+
        (key?'<p class="m3218-rest-done">'+restChoices[key].line+' · 剧场心情 +'+restChoices[key].mood+'</p>':'<div class="m3218-rest-options">'+Object.entries(restChoices).map(([id,r])=>btn(r.label+' · 心情 +'+r.mood,'data-everyday-rest="'+id+'"')).join('')+'</div>')+'</section>';
    }
    function displayChoices(){
      return '<div class="m3215-display-options"><label class="county-opt"><input type="checkbox" data-show-records '+(d.showRecords?'checked':'')+'> 分幕记录</label><label class="county-opt"><input type="checkbox" data-show-wear '+(d.showWear?'checked':'')+'> 部位明细</label></div>';
    }
    function bindDisplayChoices(root,rerender){
      root.querySelector('[data-show-records]')?.addEventListener('change',ev=>{d.showRecords=ev.target.checked;rerender();});
      root.querySelector('[data-show-wear]')?.addEventListener('change',ev=>{d.showWear=ev.target.checked;rerender();});
    }
    function stepResult(d,s,i){
      if(d.index===4&&i===0)return d.breakfast.size?'早餐：'+[...d.breakfast].join('、')+'。':'你选择不吃早餐，继续赶路。';
      if(d.index===6&&i===2)return '你选择'+endings[d.future].label+'。';
      return s.steps[i]?.[1]||'';
    }
    function play(){
      const s=scenes[d.index],peers=participants(d),done=d.steps.size===s.steps.length,[energy,health,clean]=loss(d);
      const entering=d.lastStage!==d.index;d.lastStage=d.index;
      const fade=d.fadePending;d.fadePending=false;
      const stage=window.M3213HeritageStage?.markup({index:d.index,actor:a,peers,speaker:d.speaker,portrait,entering,fade})||'';
      const progress='<div class="m3214-progress" aria-label="七幕进度">'+scenes.map((_,i)=>'<span class="'+(i===d.index?'current':i<d.index?'done':'')+'" '+(i===d.index?'aria-current="step"':'')+'>'+(i+1)+'</span>').join('')+'</div>';
      const root=modal(progress+stage+'<div class="county-plan m3215-story"><p class="item-desc">第 '+(d.index+1)+' / 7 幕 · 主角 '+esc(a.name)+'</p><progress max="7" value="'+(d.index+1)+'" style="width:100%"></progress><h3>'+s.title+'</h3><p>'+s.intro+'</p>'+
        '<h4>剧情行动</h4>'+
        (d.index===4?'<fieldset><legend>早餐自选</legend>'+['包子','馒头','热茶'].map(item=>'<label class="county-opt"><input type="checkbox" data-breakfast="'+item+'" '+(d.breakfast.has(item)?'checked':'')+' '+(d.steps.has(0)?'disabled':'')+'> '+item+'</label>').join('')+'</fieldset>':'')+
        (d.index===6?'<fieldset><legend>寻根后的选择</legend>'+Object.entries(endings).map(([id,item])=>'<label class="m3214-ending county-opt"><input type="radio" name="m3213Future" value="'+id+'" '+(d.future===id?'checked':'')+' '+(d.steps.has(2)?'disabled':'')+'><span><b>'+item.label+'</b><small>'+item.line+' · 收入 ¥'+item.reward+' · 心情 +'+item.mood+' · 口碑 +'+item.rep+'</small></span></label>').join('')+'</fieldset>':'')+
        '<div class="m3215-story-actions">'+s.steps.map(([label],i)=>btn((d.steps.has(i)?'✓ ':'')+esc(label),'data-step="'+i+'" '+(d.steps.has(i)?'disabled':''))).join('')+'</div>'+
        (d.lastStep!==null&&d.steps.has(d.lastStep)?'<div class="m3215-story-reply" role="status">'+esc(stepResult(d,s,d.lastStep))+'</div>':'')+
        (d.steps.size>1?'<details class="m3215-history" id="m3215History"><summary>本幕剧情回顾 · '+d.steps.size+' 条</summary><ol>'+[...d.steps].map(i=>'<li><b>'+esc(s.steps[i][0])+'</b><p>'+esc(stepResult(d,s,i))+'</p></li>').join('')+'</ol></details>':'')+
        (s.chats?'<div class="m3213-action">'+btn('与旅客聊天 · '+d.chat+'/'+s.chats.length,'id="m3213Chat" '+(d.chat>=s.chats.length?'disabled':''))+'<p>'+esc(d.chat?s.chats[d.chat-1]:'可选聊天，不影响下一幕。')+'</p></div>':'')+'</div>'+
        (d.index===2?'<details class="county-plan" id="m3213Companion"><summary>选择一位陪坐者（可独处）</summary>'+
          d.cast.map(p=>btn(esc(p.name)+(p.id===d.companion?' · 已选择':''),'data-choose-companion="'+esc(p.id)+'" '+(d.privateCompleted.has(d.index+':'+d.companion)||d.companion===p.id?'disabled':''))).join('')+'</details>':'')+
        (peers.length?'<details class="county-plan m3215-coop" id="m3215Coop" open><summary>本幕演员 · 可选协作邀约（'+peers.length+' 位）</summary><div class="m3218-coop-grid">'+peers.map(p=>'<div class="m3213-person m3215-coop-card"><span class="m3181-bath-portrait">'+portrait(p)+'</span><b>'+esc(p.name)+'</b><span>'+esc(d.invites.get(p.id)||'尚未回应')+'</span>'+
          (!d.invites.has(p.id)?'<div class="m3218-coop-actions">'+btn('接受邀约','data-invite="'+esc(p.id)+'" data-choice="接受协作"')+btn('拒绝邀约','data-invite="'+esc(p.id)+'" data-choice="婉拒，继续旁观"')+'</div>':'')+'</div>').join('')+'</div><p class="item-desc">是否协作由演员自愿决定；拒绝也可继续故事。</p></details>':'')+
        privateMarkup(s,peers,done)+everydayRest(done)+
        '<details class="county-plan" id="m3213Clues"><summary>本场线索簿 · '+d.clues.size+' 条</summary>'+
        (d.clues.size?'<ul>'+[...d.clues].map(label=>'<li>'+esc(label)+'</li>').join('')+'</ul>':'<p class="item-desc">尚未获得新线索。</p>')+'</details>'+
        '<section class="county-plan m3215-settlement m3217-settlement"><h4>累计结算预览</h4>'+
        kpiStrip(d.touched.size,d.privateCompleted.size,energy,health,clean)+
        (()=>{const rx=window.M3Clothing?.workshopReaction?.(a.id,'theatre');return rx?'<p class="item-desc">套装联动（'+rx.count+'/'+rx.total+'）：'+esc(rx.text)+'</p>':'';})()+
        (d.index===6?'<p class="item-desc m3217-ending-note">预计终章收入 ¥'+endings[d.future].reward+' · 额外精力 −'+endings[d.future].energy+'</p>':'')+
        displayChoices()+
        actStatsMarkup(actCountsFrom(d.privateActLog),'自选项目统计','m3218ItemStats',false)+
        (d.showRecords?transitionTable(transitionRows(d),false)+peerSummaryCards(d,false):'')+
        (d.showWear?wearTable(wearRows(H().read(e,a.id),wearPlan(d)),false):'')+
        helpFold('m3218SettleHelp',['仅在终章结束或中途退出时统一结算','扣除超出范围时自动扣至 0，不阻拦结算','中途离场无完整结局报酬','分类统计与部位明细默认折叠，可按需展开'])+'</section>'+
        '<div class="n2-street-actions m3214-stage-bottom">'+btn(d.index===6?'演出结束 · 结算':'进入下一幕','id="m3213NextAct" '+(!done?'disabled':''),true)+btn('中途退出 · 结算','id="m3213Exit"')+'</div><p id="m3213StageStatus" role="status"></p>');
      bindDisplayChoices(root,play);
      const touch=()=>d.touched.add(d.index);
      root.querySelectorAll('[name=m3213Future]').forEach(el=>el.onchange=()=>{if(el.checked){d.future=el.value;play();}});
      root.querySelectorAll('[data-everyday-rest]').forEach(el=>el.onclick=()=>{
        if(!live()||!done||d.restChoices.has(d.index)||!restChoices[el.dataset.everydayRest])return;
        d.restChoices.set(d.index,el.dataset.everydayRest);d.speaker=a.id;play();
      });
      root.querySelectorAll('[data-breakfast]').forEach(el=>el.onchange=()=>el.checked?d.breakfast.add(el.dataset.breakfast):d.breakfast.delete(el.dataset.breakfast));
      root.querySelectorAll('[data-step]').forEach(el=>el.onclick=()=>{if(!live()||el.disabled)return;touch();const index=Number(el.dataset.step);d.speaker=peers[actionSpeakers[d.index]?.[index]]?.id??a.id;d.steps.add(index);d.lastStep=index;const clue=clueAt[d.index]?.[index];if(clue)d.clues.add(clue);play();});
      root.querySelector('#m3213Chat')?.addEventListener('click',()=>{if(!live()||d.chat>=s.chats.length)return;touch();d.chat++;d.speaker=d.chat%2?peers[0]?.id??a.id:a.id;play();});
      root.querySelectorAll('[data-invite]').forEach(el=>el.onclick=()=>{if(!live())return;const p=peers.find(p=>String(p.id)===el.dataset.invite);if(!p||d.invites.has(p.id))return;d.invites.set(p.id,el.dataset.choice);d.speaker=p.id;if(el.dataset.choice==='接受协作')touch();play();});
      root.querySelectorAll('[data-choose-companion]').forEach(el=>el.onclick=()=>{
        if(!live()||d.index!==2||d.privateCompleted.has(d.index+':'+d.companion))return;
        const p=d.cast.find(p=>String(p.id)===el.dataset.chooseCompanion);
        if(!p)return;
        d.companion=p.id;d.speaker=p.id;d.invites.clear();d.privateChoices.clear();d.privateOffered=false;d.privateActDraft.clear();play();
      });
      function findPeer(id){return peers.find(p=>String(p.id)===id);}
      root.querySelectorAll('[data-private-offer]').forEach(el=>el.onclick=()=>{
        if(!live())return;
        d.privateOffered=true;d.speaker=a.id;play();
      });
      root.querySelectorAll('[data-private-decline]').forEach(el=>el.onclick=()=>{
        if(!live())return;
        for(const p of peers){
          if(!d.privateCompleted.has(d.index+':'+p.id))d.privateChoices.set(p.id,'declined');
        }
        d.privateOffered=false;d.privateActDraft.delete('batch:'+d.index);play();
      });
      root.querySelectorAll('[data-private-form]').forEach(form=>{
        const confirm=form.querySelector('[data-private-finish]');
        const summaryEl=form.querySelector('[data-private-live-summary]');
        const peerBoxes=[...form.querySelectorAll('[data-private-peer]')];
        const consentedIds=()=>peerBoxes.filter(b=>b.checked).map(b=>b.dataset.privatePeer);
        const ready=()=>consentedIds().length>0&&Boolean(form.querySelector('[data-private-self]')?.checked)&&Boolean(form.querySelector('[data-private-safe]')?.checked);
        const syncLive=()=>{
          const pickedList=[...(d.privateActDraft.get('batch:'+d.index)||[])];
          const pickedCount=pickedList.length;
          const ids=consentedIds();
          const yes=ids.length,total=peerBoxes.length;
          const selfYes=form.querySelector('[data-private-self]')?.checked?1:0;
          let unmatched=0;
          if(pickedCount&&yes){
            const allowedSets=ids.map(findPeer).filter(Boolean).map(p=>new Set(sharedTypes(e,a,p)));
            unmatched=pickedList.filter(k=>!allowedSets.some(s=>s.has(k))).length;
          }
          if(summaryEl)summaryEl.textContent='预计本幕暂存 '+(pickedCount-unmatched)+' 项'+
            (unmatched?'（'+unmatched+' 项当前对象不支持）':'')+
            ' · 本人确认 '+(yes+selfYes)+'/'+(total+1);
          confirm.disabled=!ready();
        };
        let lastPreview=null;
        const previewBtn=form.querySelector('[data-private-preview]');
        const previewBox=form.querySelector('[data-private-preview-box]');
        const buildAssignment=chosenPeers=>{
          const picked=[...(d.privateActDraft.get('batch:'+d.index)||[])];
          const buckets=new Map(chosenPeers.map(p=>[p.id,[]]));
          const allowedByPeer=new Map(chosenPeers.map(p=>[p.id,new Set(sharedTypes(e,a,p))]));
          for(const k of picked){
            const eligible=chosenPeers.filter(p=>allowedByPeer.get(p.id).has(k));
            if(!eligible.length)continue;
            const target=eligible[Math.floor(Math.random()*eligible.length)];
            buckets.get(target.id).push(k);
          }
          const sig=chosenPeers.map(p=>p.id).sort().join(',')+'|'+picked.slice().sort().join(',');
          return {sig,buckets};
        };
        const clearPreview=()=>{lastPreview=null;if(previewBox){previewBox.hidden=true;previewBox.textContent='';}};
        if(previewBtn)previewBtn.onclick=()=>{
          if(!live())return;
          const chosenPeers=consentedIds().map(findPeer).filter(p=>eligiblePrivate(d,p)&&!d.privateCompleted.has(d.index+':'+p.id));
          if(!chosenPeers.length||!(d.privateActDraft.get('batch:'+d.index)?.size)){
            if(previewBox){previewBox.hidden=false;previewBox.textContent='请先勾选至少 1 位同意对象和 1 个项目。';}
            return;
          }
          lastPreview=buildAssignment(chosenPeers);
          if(previewBox){
            previewBox.hidden=false;
            previewBox.textContent='分配预览：'+chosenPeers.map(p=>{
              const items=(lastPreview.buckets.get(p.id)||[]).map(actLabel);
              return p.name+'（'+(items.length?items.join('、'):'仅留白淡出')+'）';
            }).join(' · ');
          }
        };
        form.querySelectorAll('[data-private-type]').forEach(box=>box.addEventListener('change',()=>{
          const bkey='batch:'+d.index;
          let set=d.privateActDraft.get(bkey);if(!set){set=new Set();d.privateActDraft.set(bkey,set);}
          if(box.checked)set.add(box.dataset.privateType);else set.delete(box.dataset.privateType);
          clearPreview();
          syncLive();
        }));
        form.querySelectorAll('[data-private-profile]').forEach(btnEl=>btnEl.addEventListener('click',()=>{
          const p=findPeer(btnEl.dataset.privateProfile);if(!p)return;
          if(typeof N().openProfile==='function')N().openProfile(p.id);
          else if(typeof ui.openProfile==='function')ui.openProfile(p.id);
          else ui.toast?.(p.name+' · '+p.age+' 岁','info');
        }));
        form.onchange=()=>{clearPreview();syncLive();};
        syncLive();
        confirm.onclick=()=>{
          if(!live()||!ready())return;
          const chosenPeers=consentedIds().map(findPeer).filter(p=>eligiblePrivate(d,p)&&!d.privateCompleted.has(d.index+':'+p.id));
          if(!chosenPeers.length)return;
          const picked=[...(d.privateActDraft.get('batch:'+d.index)||[])];
          const curSig=chosenPeers.map(p=>p.id).sort().join(',')+'|'+picked.slice().sort().join(',');
          const {buckets}=lastPreview?.sig===curSig?lastPreview:buildAssignment(chosenPeers);
          for(const p of chosenPeers){
            const key=d.index+':'+p.id,list=buckets.get(p.id)||[];
            if(list.length)d.privateActLog.set(key,list);
            d.privateCompleted.add(key);d.privateChoices.set(p.id,'completed');
          }
          writeLastPicks(picked);
          d.privateActDraft.delete('batch:'+d.index);
          d.privateOffered=false;d.speaker=a.id;d.fadePending=true;play();
        };
      });
      root.querySelectorAll('.m3218-help-fold').forEach(el=>el.addEventListener('toggle',()=>writeHelpOpen(el.open)));
      root.querySelectorAll('[data-private-care]').forEach(el=>el.onclick=()=>{
        const p=findPeer(el.dataset.privateCare),key=d.index+':'+p?.id;
        if(!live()||!d.privateCompleted.has(key))return;
        d.care.add(key);d.speaker=p.id;play();
      });
      root.querySelector('#m3213NextAct').onclick=()=>{if(!live()||!done)return;if(d.index===6)finish(true);else{d.index++;d.speaker=a.id;d.lastStep=null;d.steps.clear();d.invites.clear();d.privateChoices.clear();d.privateActDraft.clear();d.privateOffered=false;d.chat=0;play();}};
      root.querySelector('#m3213Exit').onclick=()=>finish(false);
    }
    function finish(full){
      if(!live())return;
      const result=receipt(d,full);
      if(!result.ok){document.getElementById('m3213StageStatus').textContent=result.msg;return;}
      ui.renderAll?.();
      showReceipt(result,full);
    }
    function showReceipt(result,full){
      const root=modal('<section class="county-plan m3217-settlement"><h3>'+(full?'终章 · '+endings[result.ending]?.label:'本场已结束')+'</h3>'+
        kpiStrip(result.acts,result.privateTransitions,result.energy,result.health,result.clean)+
        '<p class="item-desc m3217-foot-note">仅计入主角档案；不涉及怀孕。</p>'+
        actStatsMarkup(result.clubActCounts,'自选项目统计','m3218ItemStats',false)+
        displayChoices()+
        (d.showRecords?transitionTable(result.transitions||transitionRows(d),false)+peerSummaryCards(d,false):'')+
        (d.showWear?wearTable(result.wear,false):'')+
        '<div class="m3217-reward-bar"><span>收入 <b>¥'+result.income+'</b></span><span>支出 <b>¥0</b></span><span>剧场心情 <b>+'+result.mood+'</b></span><span>剧场口碑 <b>+'+result.rep+'</b></span></div>'+
        (result.ending?'<p class="item-desc">'+endings[result.ending].line+'</p>':'')+
        '<h4>已收集线索 · '+d.clues.size+' 条</h4>'+
        (d.clues.size?'<ul>'+[...d.clues].map(label=>'<li>'+esc(label)+'</li>').join('')+'</ul>':'<p class="item-desc">尚未获得新线索。</p>')+
        '</section>'+btn('返回沈老','id="m3213Done"',true),false);
      bindDisplayChoices(root,()=>showReceipt(result,full));
      root.querySelector('#m3213Done').onclick=()=>{session.delete(e);back?.();};
    }
    pick();
  }
  window.M3213HeritageTheatre=Object.freeze({open,summary,profileMarkup});
})();
