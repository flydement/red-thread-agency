'use strict';
// 邂逅 (M3.251)：成年人与街上的陌生人相识、心动、过夜，直到相爱；A5.34 起不限单身。
// 双方都须年满 18 岁（在读中学生除外）、取向相合且愿意；陌生人从街景候选中选出。
// 两人都单身才能转成正式交往；任一方有伴侣时，相爱后成为私密伴侣，由同一份台账接手（A5.41）。
// 「春宵一夜」给双方各记 1 次，与安排台共用个人账本。
(()=>{
  const ACTIONS=Object.freeze([
    {id:'hello',name:'上前搭讪',need:0,gain:12,text:['「这个位置有人吗？」{a}问。{b}抬眼打量了一下，把包挪开：「现在有了。」','{a}说好像在哪儿见过，{b}笑出了声：「这句太老了。不过，你可以继续。」','檐下躲雨的工夫，{a}递去一张纸巾。{b}接过时指尖碰了一下，抬头眨眨眼：「谢啦，雨停前刚好聊两句？」']},
    {id:'drink',name:'请喝一杯',need:10,gain:12,text:['{b}用指尖把杯子推回来一半：「一起喝，才公平。」两个人都没问对方叫什么。','冰块碰着杯壁轻轻响。{b}说只坐十分钟，一个小时后还没有起身。','店里放起老歌，{a}点的那杯刚好合了{b}的口味。两个人碰了碰杯沿，谁也没急着看手机。']},
    {id:'gaze',name:'暧昧对视',need:22,gain:12,text:['隔着满屋子的人，{b}看过来，没有躲。{a}先红了耳朵。','话聊完了，谁也没说再见。{b}偏着头看{a}的嘴唇，过了三秒才移开。','灯影落在{b}眼角，{a}一时忘了移开视线。{b}也不躲，反而弯起嘴角：「看够了吗？还是还没看清？」']},
    {id:'close',name:'贴身共舞',need:34,gain:12,text:['{b}的手搭上{a}后颈，两个人越靠越近。一首歌的工夫，心跳就对上了拍子。','人群把{b}挤进{a}怀里。人散了，{b}没有退开：「就这样，再跳一首。」','节奏慢下来时，{b}把额头轻轻靠在{a}肩上：「你身上有很好闻的味道，像是雨后的木头。」']},
    {id:'kiss',name:'街角初吻',need:46,gain:12,text:['路灯坏了一盏，刚好够暗。{b}拽着{a}的衣领吻上来，尝得到一点酒味。','{a}低声问：「可以吗？」{b}没有回答，直接踮脚用嘴唇堵住了后半句。','江风吹起{b}的衣角，{a}替人理好碎发，在安静下来的几秒里轻轻吻了下去，温柔得像一场早有预谋的意外。']},
    {id:'night',name:'春宵一夜',need:58,gain:14,text:['房门刚关上，外套就落了地。确认过彼此都想要，也备好了措施，两个陌生人在黑暗里认识了对方的每一寸。{b}后来哑着嗓子笑：「现在可以告诉我名字了。」','{b}说只此一夜，{a}说好。可是第一次太急，第二次很慢，到了第三次，谁都不想天亮。','临窗留着一盏昏黄的台灯。确认过彼此都愿意之后，陌生感很快融在温度里，直到后半夜才相拥着慢慢平复呼吸。']},
    {id:'stay',name:'留到天亮',need:70,gain:12,text:['{a}以为醒来会只剩半张空床，{b}却还在，枕着手臂看过来：「早饭吃什么？」','{b}穿着{a}的衬衫煮面，头也不回：「我平时不留下来的。」耳朵却红了。','晨光洒进客厅，{b}端来两杯温水，坐在床边笑：「本来只打算顺路聊聊，没想到连早饭都赖在你这儿了。」']}
  ].map(Object.freeze));
  const LOVE=84,DAILY=3,MAX=6;
  const BOLD=new Set(['flirtatious','romantic','fiery','generous','narcissist']),SHY=new Set(['guarded','insecure','mama','honest']);
  const E=()=>window.GameEngine,enabled=e=>Boolean(window.HouseholdRelations?.adults(e));
  const flings=e=>Array.isArray(e.state.m3Flings)?e.state.m3Flings:[];
  const adult=p=>Boolean(window.M3AdultMoments?.grown(p));
  const unfit=(e,a,b)=>window.M386ExperienceDetails?.healthBlock?.(e,[a,b],{confirmLow:true})||'';
  const willing=p=>p.privateDailyIntimacyPreference!==false&&p.n2RelationshipPreference!==false&&p.n2TalkPreference!==false&&!p.needsParentConfirm;
  const fill=(t,a,b)=>t.replace(/\{([ab])\}/g,(_,k)=>k==='a'?a.name:b.name);

  function attached(e){
    const ids=new Set();
    for(const r of [...(e.state.dating||[]),...(e.state.marriages||[]).filter(m=>!e.isMarriageArchived(m))])for(const p of [r.male,r.female])if(p?.id)ids.add(p.id);
    return ids;
  }
  // 事务所身份可替任一成年会员或伴侣一方牵头；个人身份只能是本人。
  function leads(e){
    const s=e.state,actor=window.N2?.selectedId?.()||'',seen=new Set();
    const rows=[...(s.dating||[]),...(s.marriages||[]).filter(m=>!e.isMarriageArchived(m))].flatMap(r=>[r.male,r.female]);
    return [...(s.members||[]),...rows].filter(p=>p?.id&&!seen.has(p.id)&&seen.add(p.id)&&adult(p)&&window.N2.playable(p)&&willing(p)&&(!actor||p.id===actor));
  }
  const taken=(e,p)=>p.marital==='已婚'||attached(e).has(p.id);
  function why(e,a,b){
    if(!enabled(e))return '尚未开启成人剧情。';
    if(!adult(a)||!adult(b))return '双方须年满 18 岁，且不能是在读中学生。';
    if(!willing(a)||!willing(b))return '有一方目前不愿意，请尊重对方的意思。';
    if([a,b].some(p=>window.TodayPressure?.blocked?.(e,p)??p.countyHouseholdPressure))return '有一方仍受外部压力，今天不合适。';
    if(!window.RelationshipOrientation.mutual(a,b))return '双方取向不合。';
    return window.FamilyLife?.related(e,a.id,b.id)?'存在亲缘限制，不能进行亲密互动。':'';
  }
  function strangers(e,a,only=''){
    const s=e.state,known=new Set([...(s.members||[]),...(s.friends||[]).flatMap(f=>[f,f?.a,f?.b,f?.male,f?.female]),...flings(e).map(f=>f.stranger),...(s.privateCompanionThreads||[]).map(t=>t?.guest)].map(p=>p?.id).filter(Boolean).concat([...attached(e)]));
    const scenes=Object.keys(s.sceneCandidates||{}).filter(x=>!only||x===only).sort((x,y)=>(y===s.currentScene)-(x===s.currentScene)),out=[];
    for(const scene of scenes)for(const p of s.sceneCandidates[scene]||[]){
      if(out.length>=MAX)return out;
      if(!p?.id||known.has(p.id)||why(e,a,p))continue;
      known.add(p.id);out.push({person:p,scene});
    }
    return out;
  }
  function meet(e,leadId,strangerId,only=''){
    const a=leads(e).find(p=>p.id===leadId);
    if(!a)return {ok:false,msg:'请选择一位成年人物。'};
    if(flings(e).some(f=>f.leadId===leadId))return {ok:false,msg:'眼下已有一段邂逅，先有个结果再认识新人。'};
    const hit=strangers(e,a,only).find(x=>x.person.id===strangerId);
    if(!hit)return {ok:false,msg:'对方已经走远了，换一位吧。'};
    const b=hit.person,spark=BOLD.has(b.mainTrait)?16:SHY.has(b.mainTrait)?0:8;
    return e.commitGameplay('relationship','meetStranger',()=>{
      const s=e.state;
      // 街景会刷新，被记住的人随这段邂逅一起保存。
      s.sceneCandidates={...s.sceneCandidates,[hit.scene]:s.sceneCandidates[hit.scene].filter(p=>p.id!==b.id)};
      s.m3Flings=[...flings(e),{leadId,stranger:b,scene:hit.scene,spark,day:s.day,used:[],nights:0}];
      e.saveGame();
      return {ok:true,text:fill(BOLD.has(b.mainTrait)?'{b}早就注意到{a}了，先一步笑着抬了抬下巴。':SHY.has(b.mainTrait)?'{a}看过去，{b}慌忙低头，过一会儿又偷偷抬起眼。':'{a}和{b}在人群里对上了眼，谁都没有先移开。',a,b),msg:'心动 '+spark};
    });
  }
  const find=(e,leadId)=>{const f=flings(e).find(x=>x.leadId===leadId);return f?{f,used:f.day===e.state.day&&Array.isArray(f.used)?f.used:[]}:null;};
  function act(e,leadId,key){
    const a=leads(e).find(p=>p.id===leadId),c=find(e,leadId),x=ACTIONS.find(q=>q.id===key);
    if(!a||!c||!x)return {ok:false,msg:'没有找到这段邂逅。'};
    const b=c.f.stranger,no=why(e,a,b);if(no)return {ok:false,msg:no};
    if(c.f.spark<x.need)return {ok:false,msg:'对方还没准备好，心动需达到 '+x.need+'。'};
    if(c.used.includes(key))return {ok:false,msg:'今天已经有过了，明天再来。'};
    if(c.used.length>=DAILY)return {ok:false,msg:'今晚到此为止，明天再继续。'};
    const sex=key==='night',hurt=sex?unfit(e,a,b):'';if(hurt)return {ok:false,msg:hurt};
    return e.commitGameplay('relationship','strangerMoment',()=>{
      if(sex&&!window.PrivateHistory.recordMany(e,[a,b]))throw Error('这次没有记录成功，请稍后再试。');
      const s=e.state,spark=Math.min(100,c.f.spark+x.gain);
      s.m3Flings=flings(e).map(f=>f.leadId===leadId?{...f,spark,day:s.day,used:[...c.used,key],nights:f.nights+(key==='night'?1:0)}:f);
      e.saveGame();
      return {ok:true,scene:window.A5NightScenes?.sceneFor(key),text:fill(x.text[s.day%x.text.length],a,b),msg:'心动 +'+(spark-c.f.spark)+'（当前 '+spark+'）'+(sex?' · 双方各 +1 次':'')};
    });
  }
  function part(e,leadId){
    const c=find(e,leadId);if(!c)return {ok:false,msg:'没有找到这段邂逅。'};
    return e.commitGameplay('relationship','partStranger',()=>{
      e.state.m3Flings=flings(e).filter(f=>f.leadId!==leadId);e.saveGame();
      return {ok:true,text:'没有告别的话，只有一个很轻的拥抱。'+c.f.stranger.name+'消失在街角，有些人遇见过就很好。',msg:'这段邂逅结束了'};
    });
  }
  // 邂逅转入私密伴侣台账：同一个人只留一条记录，进行中的艳遇和演出一并接上。
  function toCompanion(e,f){
    const out=window.PrivateCompanion.adopt(e,f.leadId,f.stranger,f.spark);if(!out.ok)return out;
    const s=e.state,was='fling:'+f.stranger.id,now='pc:'+out.id,d=s.n2&&typeof s.n2==='object'&&!Array.isArray(s.n2)?s.n2:(s.n2={});
    s.m3Flings=flings(e).filter(x=>x!==f);
    for(const run of Object.values(s.m3Affairs?.[f.leadId]?.runs||{}))if(run?.with===was)run.with=now;
    const show=s.a5Shows?.[f.leadId]?.run;if(show?.mate===was)show.mate=now;
    {
      const key=JSON.stringify([f.leadId,f.stranger.id].sort());
      if(!d.rapport||typeof d.rapport!=='object'||Array.isArray(d.rapport))d.rapport={};
      d.rapport[key]=Math.max(Number(d.rapport[key])||0,Math.min(100,Math.round(f.spark)));
    }
    return out;
  }
  // 读档时把以前的「秘密情人」并入私密伴侣；条件不合的保持原样。
  function unite(e){
    let n=0;
    for(const f of [...flings(e)])if(f?.lover&&f.stranger?.id&&f.leadId)try{
      const out=toCompanion(e,f);
      if(out.ok){delete f.mergeNote;n++;}
      else f.mergeNote=out.msg||'私密伴侣未能合并，这段往来仍按原来的邂逅保留。';
    }catch(err){f.mergeNote='私密伴侣未能合并，这段往来仍按原来的邂逅保留。';console.warn('私密伴侣未能合并',err);}
    return n;
  }
  function rekeyLead(s,leadId,was,now){
    if(!leadId||!was||!now||was===now)return;
    for(const run of Object.values(s.m3Affairs?.[leadId]?.runs||{}))if(run?.with===was)run.with=now;
    const show=s.a5Shows?.[leadId]?.run;if(show?.mate===was)show.mate=now;
  }
  // 相爱：转成正式交往，之后由「伴侣」页和原有交往玩法接手，不收登记费或介绍费。
  function love(e,leadId){
    const a=leads(e).find(p=>p.id===leadId),c=find(e,leadId);
    if(!a||!c)return {ok:false,msg:'没有找到这段邂逅。'};
    const b=c.f.stranger,no=why(e,a,b);if(no)return {ok:false,msg:no};
    if(c.f.spark<LOVE)return {ok:false,msg:'还差一点心意，心动需达到 '+LOVE+'。'};
    if(taken(e,a)||taken(e,b)){
      return e.commitGameplay('relationship','strangerLover',()=>{
        const out=toCompanion(e,c.f);if(!out.ok)throw Error(out.msg);e.saveGame();
        return {ok:true,text:fill('{b}靠在{a}肩上，声音很轻：「我知道不能见光，可我还是想见你。」两个人约好了下一次，也约好了谁都不说。',a,b),msg:'已成为私密伴侣，可以聊天、约会和同去小剧场'};
      });
    }
    return formal(e,a,b,c.f.spark,'从一场邂逅开始，正式在一起了。');
  }
  // 双方后来都单身时，私密伴侣也能转成正式交往，原台账随之结束。
  function goPublic(e,leadId,threadId){
    const a=leads(e).find(p=>p.id===leadId),x=a&&window.PrivateCompanion.linked(e,leadId).find(r=>r.thread.id===threadId);
    if(!x)return {ok:false,msg:'没有找到这段往来。'};
    const no=why(e,a,x.person);if(no)return {ok:false,msg:no};
    if(taken(e,a)||taken(e,x.person))return {ok:false,msg:'双方都单身后才能正式在一起。'};
    if(x.value<LOVE)return {ok:false,msg:'好感需达到 '+LOVE+'。'};
    return formal(e,a,x.person,x.value,'从私密伴侣走到明处，正式在一起了。',x.thread);
  }
  function formal(e,a,b,spark,note,thread=null){
    return e.commitGameplay('match','strangerLove',()=>{
      const s=e.state,copy=p=>({...JSON.parse(JSON.stringify(p)),status:'dating',greeted:true});
      const swap=a.gender==='F'&&b.gender==='M',male=copy(swap?b:a),female=copy(swap?a:b);
      window.FamilyLife.markRegistered(e,b.id);
      const row={id:'date_'+(e.uid++),male,female,affection:Math.min(92,Math.max(60,spark-14)),
        compatibility:e.computeInitialCompatibility(male,female,null,false),dates:0,daysDating:0,weeksDating:0,
        startedDate:e.getDateString(),lastChatDay:-1,lastDateDay:-1,lastEventNote:note,
        unrevealedSecrets:[male,female].filter(p=>p.hiddenTrait&&p.hiddenTrait!=='none'&&!p.unlockedHidden).map(p=>({memberId:p.id,name:p.name,traitId:p.hiddenTrait,resolved:false}))};
      s.dating=[row,...(s.dating||[])];
      s.stats.datingStarted=(s.stats.datingStarted||0)+1;
      s.members=s.members.filter(p=>p.id!==a.id&&p.id!==b.id);
      const now='dating:'+row.id;
      if(thread){
        thread.endedDay=Math.max(1,s.day);thread.endedReason='dating';thread.nextCheckDay=null;
        rekeyLead(s,a.id,'pc:'+thread.id,now);rekeyLead(s,b.id,'pc:'+thread.id,now);
      }else{
        rekeyLead(s,a.id,'fling:'+b.id,now);
        s.m3Flings=flings(e).filter(f=>f.leadId!==a.id);
      }
      for(const k of Object.keys(s.pairBonds||{}))if([a.id,b.id].some(id=>k.split('|').includes(id)))delete s.pairBonds[k];
      if([a.id,b.id].includes(s.selectedMaleId))s.selectedMaleId=s.members.find(p=>p.gender==='M')?.id||null;
      if([a.id,b.id].includes(s.selectedFemaleId))s.selectedFemaleId=s.members.find(p=>p.gender==='F')?.id||null;
      e.addEventLog('交往',a.name+'与'+(thread?'':'邂逅相识的')+b.name+'相爱了，正式开始交往。','general');
      e.saveGame();
      return {ok:true,dating:row,text:fill('{b}把手放进{a}掌心：「我不想再当陌生人了。」从今天起，两个人有了彼此的名字、号码和明天。',a,b),msg:'已成为情侣，可在「伴侣」中继续'};
    });
  }

  let lead='',last=null,filter='all';
  window.A5View?.onChange(()=>{lead='';last=null;filter='all';});
  function render(body){
    const e=E(),ui=window.GameUI,M=window.M3AdultMoments,esc=x=>ui.escapeAttr(String(x)),list=leads(e),result=M.resultMarkup(last);
    if(!list.length){
      body.innerHTML='<section class="a5m-card" id="m3251Strangers"><h3>暂时不能邂逅</h3>'+result+'<p>需要一位愿意的成年人物。请先登记会员，或换一个人物。</p></section>';last=null;return;
    }
    const a=list.find(p=>p.id===lead)||list.find(p=>find(e,p.id))||list[0];lead=a.id;
    const c=find(e,a.id),portrait=p=>{try{return window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true});}catch{return '';}};
    const scene=id=>window.GAME_CONFIG.SCENES[id]?.shortName||'街上';
    const who=list.length>1?'<label class="a5m-pick">谁去邂逅<select id="m3251Lead">'+list.map(p=>'<option value="'+esc(p.id)+'"'+(p===a?' selected':'')+'>'+esc(p.name+' · '+p.age+' 岁')+'</option>').join('')+'</select></label>':'';
    const mates=window.PrivateCompanion?.linked(e,a.id)||[],me=window.N2?.selectedId?.()===a.id;const pals=(mates.length?'<section class="a5m-card" id="m3251Companions"><h3>私密伴侣（'+mates.length+' 位）</h3><div class="a5m-list">'+mates.map(x=>'<div class="a5m-person"><span class="a5m-face">'+portrait(x.person)+'</span><span><strong>'+esc(x.person.name)+'</strong><small>'+esc(x.person.age+' 岁 · '+x.person.job)+'</small><small>好感 '+x.value+'/100</small><i class="a5m-mini-bar" role="presentation"><b style="width:'+Math.max(0,Math.min(100,x.value))+'%"></b></i></span></div><div class="a5m-choices">'+
        (me?'<button type="button" class="btn-primary" data-m3251-talk="'+esc(x.person.id)+'">聊天互动</button>':'')+'<button type="button" class="btn-subtle" data-m3251-desk="'+esc(x.thread.id)+'">私密伴侣台账</button>'+
        '<button type="button" class="btn-subtle" data-m3251-show="'+esc(x.thread.id)+'">同去小剧场</button>'+(x.value>=LOVE&&!taken(e,a)&&!taken(e,x.person)?'<button type="button" class="btn-primary" data-m3251-public="'+esc(x.thread.id)+'">正式在一起</button>':'')+'</div>').join('')+'</div></section>':'');let main='',shownFound=[];
    if(c){
      const b=c.f.stranger,no=why(e,a,b),secret=taken(e,a)||taken(e,b),left=Math.max(0,DAILY-c.used.length),hurt=no?'':unfit(e,a,b);
      const can=x=>!(no||c.used.includes(x.id)||c.f.spark<x.need||!left||(hurt&&x.id==='night'));
      const nextAct=[...ACTIONS].reverse().find(can);
      const gap=Math.max(0,LOVE-c.f.spark);
      const quickBar=nextAct?'<div class="a5m-quickbar"><span>'+(gap?'距相爱还差 <strong>'+gap+'</strong> 心动':'已达相爱条件（心动 '+c.f.spark+'）')+'</span><button type="button" class="btn-subtle" data-m3251-next="'+nextAct.id+'">推进：'+esc(nextAct.name)+'</button></div>':'';
      main='<section class="a5m-hero">'+who+M.banner(a,b,'心动',c.f.spark,(c.f.lover?'秘密情人 · ':'')+(b.marital==='已婚'?'对方已婚 · ':'')+b.job+' · '+scene(c.f.scene)+'相遇'+(c.f.nights?' · 共度 '+c.f.nights+' 夜':''))+
        (M.pipsMarkup?M.pipsMarkup(c.used.length,DAILY):'')+
        (c.f.mergeNote?'<p class="a5m-why">'+esc(c.f.mergeNote)+'</p>':'')+(no||hurt?'<p class="a5m-why">'+esc(no||hurt)+'</p>':'')+'</section>'+result+quickBar+
        '<div class="a5m-grid">'+ACTIONS.map(x=>{const u=c.used.includes(x.id),lock=c.f.spark<x.need;
          return '<button type="button" class="a5m-tile" data-m3251-act="'+x.id+'"'+(!can(x)?' disabled':'')+'><strong>'+esc(x.name)+'</strong><small>'+(u?'今天已有过':lock?'心动 '+x.need+' 解锁':'+'+x.gain+(x.id==='night'?' · 各记 1 次':''))+'</small></button>';}).join('')+'</div>'+
        '<button type="button" class="btn-primary a5m-wide" id="m3251Love"'+(no||c.f.spark<LOVE?' disabled':'')+'>'+(secret?'相爱，做私密伴侣':'相爱，正式在一起')+(c.f.spark<LOVE?'（心动 '+LOVE+'）':'')+'</button>'+
        '<button type="button" class="btn-subtle a5m-wide" id="m3251Part">到此为止</button>'+pals;
    }else{
      const found=strangers(e,a),boldCount=found.filter(x=>BOLD.has(x.person.mainTrait)).length,singleCount=found.filter(x=>x.person.marital!=='已婚').length;
      shownFound=found.filter(x=>filter==='all'||(filter==='bold'?BOLD.has(x.person.mainTrait):x.person.marital!=='已婚'));
      const filterBar=found.length?'<div class="a5m-quickbar"><div class="a5m-sfilters" role="group" aria-label="陌生人筛选">'+
        [['all','全部 '+found.length],['bold','大胆 '+boldCount],['single','未婚 '+singleCount]].map(([k,lbl])=>'<button type="button" class="btn-subtle" data-m3251-filter="'+k+'" aria-pressed="'+(filter===k)+'">'+lbl+'</button>').join('')+
        '</div>'+(shownFound.length?'<button type="button" class="btn-subtle" data-m3251-rand>随缘搭讪</button>':'')+'</div>':'';
      main='<section class="a5m-hero">'+who+'<h3>今天遇见的陌生人（'+found.length+' 位）</h3><p class="a5m-note">不限单身，每一步都要彼此愿意。可以只有一夜，也可以慢慢相爱；有伴侣的人相爱后成为私密伴侣。</p></section>'+result+pals+filterBar+
        (shownFound.length?'<div class="a5m-list">'+shownFound.map(({person:p,scene:id})=>
        '<button type="button" class="a5m-person" data-m3251-meet="'+esc(p.id)+'"><span class="a5m-face">'+portrait(p)+'</span><span><strong>'+esc(p.name)+'</strong><small>'+esc(p.age+' 岁 · '+p.job+(p.marital==='已婚'?' · 已婚':''))+'</small><small>'+esc(scene(id))+'</small></span>'+(BOLD.has(p.mainTrait)?'<em>大胆</em>':SHY.has(p.mainTrait)?'<em class="is-shy">害羞</em>':'')+'</button>').join('')+'</div>'
        :'<section class="a5m-card"><p>'+(found.length?'当前筛选下暂无合适人选，换个条件看看。':'附近暂时没有合适的成年人。去街上走走，或过一个时段再来。')+'</p></section>');
    }
    body.innerHTML='<div class="a5m-wrap" id="m3251Strangers">'+main+'</div>';
    body.querySelectorAll('[data-m3251-talk]').forEach(b=>b.onclick=()=>{const p=mates.find(x=>x.person.id===b.dataset.m3251Talk)?.person;if(p){ui.closeModal();window.N2Relations.open(ui,p);}});
    body.querySelectorAll('[data-m3251-desk]').forEach(b=>b.onclick=()=>{ui.closeModal();ui.showPrivateCompanionDesk({actorId:a.id,threadId:b.dataset.m3251Desk});requestAnimationFrame(()=>document.getElementById('privateCompanionDesk')?.scrollIntoView({block:'start'}));});
    body.querySelectorAll('[data-m3251-show]').forEach(b=>b.onclick=()=>window.A5StreetShow.openWith(a.id,'pc:'+b.dataset.m3251Show));
    const done=out=>{last={scene:out.ok?out.scene:'',text:out.ok?out.text:out.msg||'没有保存成功，请重试。',msg:out.ok?out.msg:''};render(body);if(out.ok)ui.renderAll?.();body.querySelector('.a5m-result')?.scrollIntoView({block:'nearest'});};
    const pickLead=body.querySelector('#m3251Lead');
    if(pickLead)pickLead.onchange=ev=>{lead=ev.target.value;last=null;render(body);};
    body.querySelectorAll('[data-m3251-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.m3251Filter;render(body);});
    const randBtn=body.querySelector('[data-m3251-rand]');
    if(randBtn)randBtn.onclick=()=>{if(shownFound.length){const pick=shownFound[Math.floor(Math.random()*shownFound.length)];done(meet(e,a.id,pick.person.id));}};
    const nextBtn=body.querySelector('[data-m3251-next]');
    if(nextBtn)nextBtn.onclick=()=>done(act(e,a.id,nextBtn.dataset.m3251Next));
    body.querySelectorAll('[data-m3251-meet]').forEach(b=>b.onclick=()=>done(meet(e,a.id,b.dataset.m3251Meet)));
    body.querySelectorAll('[data-m3251-act]').forEach(b=>b.onclick=()=>done(act(e,a.id,b.dataset.m3251Act)));
    body.querySelectorAll('[data-m3251-public]').forEach(b=>b.onclick=()=>done(goPublic(e,a.id,b.dataset.m3251Public)));
    const l=body.querySelector('#m3251Love'),q=body.querySelector('#m3251Part');
    if(l)l.onclick=()=>done(love(e,a.id));
    if(q)q.onclick=()=>done(part(e,a.id));
  }
  window.M3Strangers=Object.freeze({ACTIONS,LOVE,leads,strangers,why,meet,act,part,love,goPublic,unite,render});
})();
