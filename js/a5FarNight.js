'use strict';
// A5.147 私房写真、异地夜话、邮轮三夜。挂在自由场的“慢慢玩”里，人数、年龄、逐人确认和保存都用自由场的 core，文字含蓄。
// 回合由日期和人物算出，结算时按选择重算，页面不能自己报分数。
(() => {
  const N=()=>window.N2,T=()=>window.A5Trip,fail=msg=>({ok:false,msg});
  window.A5FarNight=kit=>{
  const {hash,at,person,name,seedOf,bond,tired,spend,btn,list,line,tip}=kit;
  const PLAYS={
    photo:{name:'私房写真',note:'事后邀约或随时约拍，伴侣、亲密过的人与成年熟人皆可，拍三张收进专属相册'},
    call:{name:'异地夜话',note:'一方在外地时，每晚打一通电话，攒到见面那天'},
    cruise:{name:'邮轮三夜',note:'三个晚上，三位旅客，前一晚的选择会影响后一晚'}
  };
  const face=p=>window.A5Free?.face?.(p)||'',fill=(t,x)=>t.replaceAll('{x}',x);
  const face3=(seed,n)=>[0,1,2].map(i=>(i+hash(seed+n))%3);

  /* ---------- 私房写真 ---------- */
  const THEMES={
    window:{name:'旧窗台',set:'下午的太阳斜斜照进来，窗纱被风掀起一角。',best:'side',line:'{x}靠着窗框回头，影子落在你的手背上。',a:'#f3d9ac',b:'#b98a62'},
    rain:{name:'雨天的伞',set:'屋檐滴着水，两个人只带了一把伞。',best:'back',line:'伞面透着光，只看得见两个挨得很近的轮廓。',a:'#aebfc6',b:'#5a7480'},
    shirt:{name:'借来的衬衫',set:'{x}穿着你的衬衫，袖子长出一截。',best:'lamp',line:'灯只照到领口，{x}把袖子往上推了推，笑着躲镜头。',a:'#f0c69a',b:'#7c4a3c'},
    dance:{name:'关灯前的舞',set:'唱片放到最后一首，房间里只剩你们。',best:'lamp',line:'快门慢了半拍，两个人的影子糊成了一个。',a:'#d9a08c',b:'#4c3350'},
    river:{name:'江边的风',set:'傍晚的江面很亮，头发被风吹得乱七八糟。',best:'back',line:'逆着光，{x}伸手来挡镜头，指缝里全是夕阳。',a:'#f7b98b',b:'#47637d'}
  };
  const LIGHTS={side:'侧光',lamp:'一盏台灯',back:'逆光'};
  const SHOTS={near:'走近一点',turn:'换个角度',rest:'先放下相机'};
  const POSES=[
    {best:'near',hint:['{x}看着镜头，慢慢安静下来。','{x}往你这边挪了半步。','{x}小声问：「离得这么远，拍得到吗？」']},
    {best:'turn',hint:['{x}总是忍不住看镜头，笑得有点僵。','{x}低头理了理衣角，侧脸比正面好看。','{x}把脸转开了一点，像在听窗外的声音。']},
    {best:'rest',hint:['{x}揉了揉肩膀，说站得有点累。','{x}忽然害羞起来，用手挡住了脸。','{x}说想喝口水，眼睛却还看着你。']}
  ];
  const GOOD={near:'{x}没有躲，快门声很轻。',turn:'换到侧面以后，{x}一下子自然了。',rest:'你放下相机聊了两句，再举起来时，{x}已经不紧张了。'};
  const photoRounds=(c,peer)=>{const seed=seedOf(c,'photo',[peer]);return [0,1,2].map(i=>{const m=at(POSES,seed+':pose:'+i);return {best:m.best,hint:fill(at(m.hint,seed+':hint:'+i),name(peer))};});};
  const goodPhoto=r=>r&&typeof r==='object'&&Object.hasOwn(THEMES,r.theme)&&Object.hasOwn(LIGHTS,r.light)&&typeof r.peer==='string'&&Number.isSafeInteger(r.day)&&Number.isInteger(r.score);
  const shotsOf=p=>(Array.isArray(p?.a5FreePlay?.photos)?p.a5FreePlay.photos:[]).filter(goodPhoto).slice(0,24);
  // 事后邀约、伴侣、有过亲密经历的人与成年熟人皆可拍私房写真，按优先顺序去重。
  function photoPeers(core,c,remote=false){
    const seen=new Map();
    const put=(p,tag,group)=>{if(p&&p.id!==c.a.id&&!seen.has(p.id)&&!core.block(c,p,true,remote))seen.set(p.id,{p,tag,group});};
    for(const id of (Array.isArray(c.r.lastCrew)?c.r.lastCrew:[]))put(person(id),'刚共处 · 事后','after');
    for(const m of kit.mates(core,c,remote))put(m,'伴侣','mate');
    const exp=c.e.state.m36Experience?.['p:'+c.a.id];
    for(const ledger of [exp?.details386?.shared,exp?.shared335]){
      for(const k of Object.keys(ledger||{})){
        if(k.startsWith('p:')&&k.length>2)put(person(k.slice(2)),'亲密过 · 事后','after');
      }
    }
    const known=N().people().filter(p=>p&&p.id!==c.a.id&&N().known(p.id)&&!seen.has(p.id)&&!core.block(c,p,true,remote)).sort((x,y)=>N().rapport(y.id)-N().rapport(x.id));
    for(const p of known)put(p,'成年熟人','known');
    return [...seen.values()];
  }
  // 相册跟着两个人走：谁拍的都能看（不限于伴侣）。
  function album(core,c){
    const all=c.e.state.n2?.profiles||{},out=[],dedup=new Set();
    for(const r of shotsOf(c.p)){
      const m=person(r.peer);if(!m)continue;
      const k=c.a.id+'|'+r.peer+'|'+r.day;if(dedup.has(k))continue;dedup.add(k);
      out.push({...r,owner:c.a.id,mate:m});
    }
    for(const [pk,prof] of Object.entries(all)){
      if(!pk.startsWith('p:')||pk==='p:'+c.a.id)continue;
      const oid=pk.slice(2),m=person(oid);if(!m)continue;
      for(const r of shotsOf(prof)){
        if(r.peer!==c.a.id)continue;
        const k=oid+'|'+c.a.id+'|'+r.day;if(dedup.has(k))continue;dedup.add(k);
        out.push({...r,owner:oid,mate:m});
      }
    }
    return out.sort((x,y)=>y.day-x.day);
  }
  function photo(core,c,ids,consent,extra){
    const err='保存失败，照片没有留下。';
    if(extra.step==='erase'){
      const hit=album(core,c).find(r=>r.owner===extra.owner&&r.day===extra.day);if(!hit)return fail('没有找到这张照片。');
      return window.M3VenueInvites.saveAction(c.e,()=>{const p=N().profile(hit.owner);p.a5FreePlay={...p.a5FreePlay,photos:shotsOf(p).filter(r=>r.day!==hit.day)};return {ok:true,msg:'照片删掉了，两个人那里都没有了。'};},'保存失败，照片还在。');
    }
    const peer=extra.peer,t=Object.hasOwn(THEMES,extra.theme)?THEMES[extra.theme]:null,picks=extra.picks;
    if(c.r.photoDay===c.day)return fail('今天已经拍过一组了。');
    if(!photoPeers(core,c).some(x=>x.p.id===peer))return fail('须选择一位当前可邀约的年满 18 岁对象。');
    if(!t||!Object.hasOwn(LIGHTS,extra.light))return fail('先选主题和灯光。');
    if(!Array.isArray(picks)||picks.length!==3||picks.some(k=>!Object.hasOwn(SHOTS,k)))return fail('三张还没拍完。');
    const score=picks.filter((k,i)=>k===photoRounds(c,peer)[i].best).length+(t.best===extra.light?1:0),stay=extra.end==='stay',keep=extra.end!=='drop';
    if(stay&&score<3)return fail('今天还没有那个气氛，先看看照片吧。');
    const low=tired(c);if(low)return fail(low);let note='';
    return core.act(c,{ids:[peer],consent,intimate:stay,settle:stay,key:'photoDay',ask:'照片留不留，要两个人都点头。',err,
      apply:()=>{if(!stay)spend(c);note=keep?bond(c,peer,score>=3?3:1):bond(c,peer,1);},
      save:()=>keep?{photos:[{day:c.day,peer,theme:extra.theme,light:extra.light,score},...shotsOf(c.p)].slice(0,24)}:{},
      msg:()=>(stay?'相机放在桌上，没有人再去碰它。两个人重新问过彼此，灯也关了。照片收进了相册。':keep?fill(t.line,name(peer))+' 收进了只有你们能看的相册。':'两个人一起看完，一张一张删掉，约好下次再拍。')+' '+note+'。'});
  }
  // 只画光影和两个轮廓，不画人物细节。
  const print=r=>{const t=THEMES[r.theme],id='a5ph-'+r.theme+'-'+r.light+'-'+r.day+'-'+String(r.peer||'').replace(/[^a-z0-9]/gi,''),x=r.light==='side'?'0':r.light==='lamp'?'50':'100';return '<svg class="a5-print" viewBox="0 0 120 90" role="img" aria-label="'+t.name+'，'+LIGHTS[r.light]+'"><defs><radialGradient id="'+id+'" cx="'+x+'%" cy="30%" r="95%"><stop stop-color="#fff4d8"/><stop offset=".45" stop-color="'+t.a+'"/><stop offset="1" stop-color="'+t.b+'"/></radialGradient></defs><rect width="120" height="90" fill="url(#'+id+')"/><g fill="#2c1a22" opacity="'+(r.light==='back'?'.82':'.5')+'"><circle cx="50" cy="40" r="10"/><path d="M30 90q2-36 20-36t20 36z"/><circle cx="71" cy="44" r="9"/><path d="M54 90q3-33 17-33t18 33z"/></g></svg>';};

  /* ---------- 异地夜话 ---------- */
  // 每段：对方的话，三种接法，合适的一种，接对后的反应。
  const TALKS=[
    ['{x}那头很安静：「今天走了好多路，现在一个人坐在床边。」',['「那早点睡。」','「脚疼不疼？把鞋脱了，慢慢讲给我听。」','「我这边也忙。」'],1,'{x}笑了一声，说已经把鞋踢掉了。'],
    ['「你猜我今天看见什么，第一个想到的就是你。」',['「别猜了，你说，我想听你慢慢说。」','「猜不到。」','「又乱花钱了？」'],0,'{x}讲了足足十分钟，一口气都没歇。'],
    ['{x}忽然不说话了，只听得见呼吸声。',['「信号不好？」','「那我挂了。」','「不用找话说，就这样待一会儿。」'],2,'过了很久，{x}才轻轻「嗯」了一声。'],
    ['「枕头太软了，睡不惯。」{x}翻了个身。',['「跟前台换一个。」','「借你一边肩膀，等你回来兑现。」','「数羊吧。」'],1,'「你说的，我记下来了。」{x}的声音低了下去。'],
    ['「你现在穿着什么？」{x}问完，自己先笑了。',['「你上次说好看的那件。」','「问这个干什么？」','「睡衣。」'],0,'电话那头安静了两秒，然后是一声很长的叹气。'],
    ['{x}小声说：「隔壁有人，我不能大声。」',['「那明天再打。」','「你听着就好，我来说。」','「怕什么。」'],1,'{x}把听筒贴得很近，只用「嗯」来回答你。'],
    ['「要是你现在在这里……」{x}说了一半，停住了。',['「可惜不在。」','「别想这些了。」','「后半句先留着，见面再说给我听。」'],2,'「好，那我一个字都不许忘。」{x}说。'],
    ['「我给你发了一段语音，你先别当着人听。」',['「已经戴上耳机了，关了灯听的。」','「好，明天听。」','「多长？」'],0,'{x}在那头「呀」了一声，说早知道就多录一点。'],
    ['{x}打了个哈欠：「不想挂。」',['「电话费很贵的。」','「放在枕头边，听着你睡。」','「明天还要早起。」'],1,'不一会儿，听筒里传来均匀的呼吸声。']
  ];
  const SOON=3,WARM=3;
  const tripOf=(c,p)=>{
    const mine=T()?.away?.(c.a.id),theirs=T()?.away?.(p.id);if(!mine&&!theirs)return null;
    if(mine&&theirs&&mine.from===theirs.from&&mine.to===theirs.to&&mine.mate===theirs.mate)return null;
    return mine||theirs;
  };
  const callOf=c=>{const r=c.r.call;return r&&typeof r==='object'&&typeof r.peer==='string'&&Number.isSafeInteger(r.trip)&&Number.isSafeInteger(r.back)&&Number.isInteger(r.heat)?r:null;};
  const farMates=(core,c)=>kit.mates(core,c,true).filter(p=>tripOf(c,p));
  const talks=(c,peer)=>{const t=callOf(c),used=new Set(t?.peer===peer&&Array.isArray(t.said)?t.said:[]),seed=seedOf(c,'call',[peer]);return TALKS.map((_,i)=>i).sort((x,y)=>used.has(x)-used.has(y)||hash(seed+x)-hash(seed+y)).slice(0,3);};
  // 见面兑现：两个人都回到同一处之后三天内有效。
  function reunion(core,c){
    const r=callOf(c);if(!r||!r.heat||c.day>r.back+SOON)return null;
    const p=kit.mates(core,c).find(x=>x.id===r.peer);return p&&!tripOf(c,p)?{r,p}:null;
  }
  function call(core,c,ids,consent,extra){
    if(extra.step==='meet'){
      const m=reunion(core,c);if(!m)return fail('还没有可以兑现的约定。');
      const close=extra.close===true;if(close&&m.r.heat<WARM)return fail('电话打得还不够多，先好好抱一下。');
      let note='';
      return core.act(c,{ids:[m.p.id],consent,intimate:close,settle:close,key:'callMeet',ask:'见了面，也要两个人重新确认。',save:{call:null},err:'保存失败，约定还在。',
        apply:()=>{note=bond(c,m.p.id,Math.min(8,2+m.r.heat));},
        msg:()=>(close?m.p.name+'把行李往门口一放，说：「那天没说完的后半句，现在告诉你。」门在身后关上了。':'两个人在门口抱了很久，电话里说过的话，一句一句都算了数。')+' '+note+'。'});
    }
    if(c.e.state.period!==2)return fail('晚上再打，白天对方不方便。');
    if(c.r.callDay===c.day)return fail('今晚已经打过了，明天晚上再打。');
    const p=farMates(core,c).find(x=>x.id===extra.peer),picks=extra.picks;
    if(!p)return fail('一方在外地、一方不在身边时，才需要打这通电话。');
    if(!Array.isArray(picks)||picks.length!==3||picks.some(k=>![0,1,2].includes(k)))return fail('话还没说完。');
    const beats=talks(c,p.id),hits=picks.filter((k,i)=>k===TALKS[beats[i]][2]).length,t=tripOf(c,p),old=callOf(c),same=old&&old.peer===p.id&&old.trip===t.from;
    const next={peer:p.id,trip:t.from,back:t.back,heat:(same?old.heat:0)+hits,nights:(same?Number(old.nights)||0:0)+1,said:[...(same&&Array.isArray(old.said)?old.said:[]),...beats].slice(-9)};let note='';
    return core.act(c,{ids:[p.id],consent,intimate:false,extra:{remote:true},key:'callDay',ask:'',save:{call:next},err:'保存失败，这通电话没有记下。',apply:()=>{note=bond(c,p.id,1);},
      msg:()=>(hits===3?p.name+'最后说：「快点见面吧。」':hits?'挂断之前，两个人又多说了五分钟。':'今晚说得有点散，不过总算听见了声音。')+' '+note+'，想念 +'+hits+'。'});
  }

  /* ---------- 邮轮三夜 ---------- */
  const GUESTS=[
    {role:'singer',job:'船上驻唱歌手',tag:'第一晚 · 顶层酒吧',beats:[
      ['{x}唱完最后一首，坐到你旁边：「你一直没鼓掌。」',['「没听出来唱完了。」','「想听完再鼓，怕打断你。」','「我在看手机。」'],1,'{x}把话筒放下，说这句比掌声好听。'],
      ['「船上的人三天后就散了，你还想认识我吗？」',['「三天也够说很多话。」','「那算了。」','「你对谁都这么问？」'],0,'{x}把写着歌单的纸条折起来，塞进了你的口袋。']],
      again:['{x}换了一首没有登在歌单上的歌，从头到尾只看着你这边。',['「这首叫什么？」','「我也学过唱歌。」','「不用报歌名，我知道是给谁的。」'],2,'{x}唱错了一个音，低头笑了很久。'],
      close:'后台的灯一盏盏关掉，{x}确认了你也愿意，才把门轻轻带上。海浪声盖过了别的声音。'},
    {role:'doctor',job:'随船医生',tag:'第二晚 · 船尾甲板',beats:[
      ['{x}递来一片晕船药：「你扶栏杆的手都白了。」',['「我没事，不用。」','「被你看出来了，那你陪我站一会儿？」','「多少钱？」'],1,'{x}没有走，靠着栏杆站到了你的上风口。'],
      ['「我在船上六年，很少有人问我下了班做什么。」',['「那你下了班做什么？」','「应该很闲吧。」','「六年啊，真久。」'],0,'{x}想了想，说：「看海，等有人这么问。」']],
      again:['{x}没穿制服，差点让人认不出来：「今晚我不值班。」',['「那谁值班？」','「正好，我也不是病人。」','「医生也能喝酒？」'],1,'{x}笑着把听诊器锁进了抽屉。'],
      close:'舱室很小，{x}先问了一遍，又问了一遍，你都点了头。舷窗外的月亮晃了一整夜。'},
    {role:'writer',job:'独自旅行的作者',tag:'第三晚 · 告别舞会',beats:[
      ['{x}没戴面具，坐在角落里写东西：「我在找一个结尾。」',['「写完了给我看看。」','「不会跳舞？」','「结尾先空着，跳完这支再写。」'],2,'{x}合上本子，把手放进了你的手里。'],
      ['音乐慢下来，{x}说：「天亮就靠岸了。」',['「那就别让它这么快天亮。」','「行李收好了吗？」','「终于到了。」'],0,'{x}靠过来，说这句话要写进书里。']],
      again:null,close:'本子摊在桌上，最后一页还是空的。{x}说不写了，先确认你愿意，再伸手关了灯。'}
  ];
  const NIGHTS=3,ENDS={stay:'留到天亮',promise:'约明晚再见',bye:'道声晚安'};
  const CRUISE_ENDS={
    one:{name:'同一个人',line:'三个晚上都是同一个人。下船时，你们谁也没有说再见，只说了「到了发消息」。'},
    kept:{name:'没有失约',line:'说好的那一晚，你去了。多年以后，你还记得有人在甲板上朝你挥手。'},
    chair:{name:'空着的椅子',line:'有人在甲板上等过你。靠岸时，你远远看见那把椅子还没有收起来。'},
    sea:{name:'一个人的海',line:'每晚你都早早道了晚安。最后一天，你独自看完日出，觉得这样也很好。'},
    cards:{name:'三张名片',line:'口袋里多了三张纸条，字迹都不一样。你把它们夹进了同一本书。'}
  };
  const deckOf=c=>{const t=T()?.away?.(c.a.id);return t?.to==='cruise'?t:null;};
  const logOf=(c,t)=>{const r=c.r.cruise;return r&&typeof r==='object'&&t&&r.from===t.from&&Array.isArray(r.guests)&&r.guests.length===NIGHTS&&Array.isArray(r.nights)?r:null;};
  // 今晚能见谁：新旅客，或昨晚约好、留过的那一位。
  function tonight(c,t){
    const r=logOf(c,t);if(!r)return null;
    const i=c.day-t.from,last=r.nights.find(x=>x.day===c.day-1),old=last&&last.end!=='bye'?last.who:-1;
    return {r,i,last,old:old>=0&&old!==i&&GUESTS[old]?.again?old:-1,ready:r.guests[i]};
  }
  const beatsOf=(x,who)=>who===x.old?[GUESTS[who].again,GUESTS[who].beats[1]]:GUESTS[who].beats;
  // 昨晚好好道别，或今晚赴约，开场就更从容；失约则少一分。
  const warmOf=(x,who)=>who===x.old?1:x.last?.end==='bye'?1:x.last?.end==='promise'?-1:0;
  function opening(x,who){
    if(who===x.old)return x.last.end==='promise'?'你准时来了，{x}明显松了一口气。':'{x}隔着人群举了举杯，像昨晚的事只有你们知道。';
    return x.last?.end==='promise'?'你没有去赴昨晚的约，心里有点不踏实。':x.last?.end==='stay'?'昨晚的人在远处看了你一眼，没有过来。':x.last?.end==='bye'?'昨晚睡得很好，今晚的你很放松。':'';
  }
  function finale(nights){
    if(nights.some((n,i)=>n.end==='promise'&&nights[i+1]&&nights[i+1].who!==n.who))return 'chair';
    if(nights.length===NIGHTS&&new Set(nights.map(n=>n.who)).size===1)return 'one';
    if(nights.some((n,i)=>n.end==='promise'&&nights[i+1]?.who===n.who))return 'kept';
    return nights.every(n=>n.end==='bye')?'sea':'cards';
  }
  const ship=(e,guests)=>{for(const g of guests||[])if(g?.id&&!N().lookup(g.id)){delete e.state.n2?.profiles?.['p:'+g.id];delete e.state.m36Experience?.['p:'+g.id];}};
  function passengers(c){
    const out=[];
    for(const g of GUESTS){
      let hit=null;
      for(let i=0;i<80&&!hit;i++){
        const both=['M','F'].filter(x=>window.RelationshipOrientation.acceptsGender?.(c.a,x)??x!==c.a.gender),gender=both[Math.floor(Math.random()*both.length)];
        const p=c.e.generateRandomCharacter('park',{forceRandom:true,populationNewcomer:true,gender});
        if(!p?.id||p.age<22||out.some(x=>x.name===p.name)||N().people().some(x=>x.name===p.name))continue;
        Object.assign(p,{job:g.job,orientation:gender===c.a.gender?'same_sex':'hetero',status:'single',marital:'未婚',source:'邮轮旅客',needsParentConfirm:false,arrested:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,isUnmarriedPregnant:false});
        if(window.PrivateHistory.grown(p)&&window.RelationshipOrientation.mutual(c.a,p))hit=p;
      }
      if(!hit)return null;out.push(hit);
    }
    return out;
  }
  // 伴侣同船时，要先约定过各玩各的，才能和别人过夜。
  function mateWhy(c,t){
    if(!t.mate)return '';const s=c.e.state,has=r=>[r?.male?.id,r?.female?.id].includes(c.a.id)&&[r?.male?.id,r?.female?.id].includes(t.mate);
    const row=(s.marriages||[]).find(r=>has(r)&&!c.e.isMarriageArchived(r))||(s.dating||[]).find(has);
    return row&&!window.A5Pact?.free?.(c.e,row)?name(t.mate)+'也在船上，要先约定各玩各的':'';
  }
  function cruise(core,c,ids,consent,extra){
    const err='保存失败，这一晚没有生效。';
    if(extra.step==='board')return T().start('cruise');
    const t=deckOf(c);if(!t)return fail('先买票登船。');
    if(c.e.state.period!==2)return fail('白天先逛逛，晚上才热闹。');
    if(extra.step==='enter'){
      if(logOf(c,t))return fail('今晚的人已经到了。');
      return window.M3VenueInvites.saveAction(c.e,()=>{
        const guests=passengers(c);if(!guests)return fail('船上暂时没有合适的旅客，稍后再来看看。');
        ship(c.e,c.r.cruise?.guests);core.savePlay(c,'cruiseEnter',{cruise:{from:t.from,guests,nights:[]}});
        return {ok:true,msg:'汽笛响过三声，县城的灯看不见了。'};
      },err);
    }
    const x=tonight(c,t);if(!x)return fail('先去甲板上走走。');
    if(x.r.nights.some(n=>n.day===c.day))return fail('今晚已经过去了，明天晚上再来。');
    const {who,picks,end}=extra;
    if(![x.i,x.old].includes(who)||who<0)return fail('今晚见不到这位旅客。');
    if(!Array.isArray(picks)||picks.length!==2||picks.some(k=>![0,1,2].includes(k)))return fail('话还没说完。');
    if(!Object.hasOwn(ENDS,end)||end==='promise'&&(x.i>=NIGHTS-1||!GUESTS[who].again))return fail('请选择今晚怎么结束。');
    const hits=picks.filter((k,i)=>k===beatsOf(x,who)[i][2]).length+warmOf(x,who),g=x.r.guests[who],stay=end==='stay',why=stay?mateWhy(c,t):'';
    if(end!=='bye'&&hits<(stay?2:1))return fail('对方还没有这个意思，今晚先道别吧。');if(why)return fail(why+'。');
    if(stay&&!window.RelationshipOrientation.mutual(c.a,g))return fail('双方取向不合。');
    const nights=[...x.r.nights,{day:c.day,who,end}],over=x.i===NIGHTS-1,key=over?finale(nights):'';
    const save={cruise:{...x.r,nights,...(over?{ending:key}:{})},...(over?{cruiseEnds:[...new Set([...ends(c),key])]}:{})};
    const msg=()=>(stay?fill(GUESTS[who].close,g.name):end==='promise'?g.name+'说：「明晚同一个地方，我等你。」':'你们在走廊口道了晚安，各自回了房间。')+(over?' 天亮了，船靠岸。'+CRUISE_ENDS[key].line+' 结局「'+CRUISE_ENDS[key].name+'」已收录。':'');
    if(!stay)return window.M3VenueInvites.saveAction(c.e,()=>{core.savePlay(c,'cruiseDay',save);return {ok:true,msg:msg()};},err);
    const low=tired(c);if(low)return fail(low);
    return core.act(c,{ids:[g.id],consent,extra:{people:[g]},settle:true,key:'cruiseDay',ask:'须两个人都确认。',save,msg,err});
  }
  const ends=c=>(Array.isArray(c.r.cruiseEnds)?c.r.cruiseEnds:[]).filter(k=>Object.hasOwn(CRUISE_ENDS,k));

  const RUN={photo,call,cruise};
  function stage(core,c,play,st){
    if(play==='photo'){
      if(!photoPeers(core,c,true).length)return {why:'先认识一位年满 18 岁的成年熟人或伴侣'};
      return {mount:true};
    }
    if(play==='call'){
      const meet=reunion(core,c);if(meet)return {mount:true,going:true,text:'和'+meet.p.name+'见面了。想念攒到 '+meet.r.heat+'，第 '+(meet.r.back+SOON)+' 天前兑现。'};
      const far=farMates(core,c);if(!far.length)return {why:'和伴侣一个在外地、一个在家时开放'};
      const r=callOf(c),mine=r&&far.some(p=>p.id===r.peer);
      return {mount:true,...(mine?{going:true,text:'已经打了 '+Number(r.nights)+' 晚，想念 '+r.heat+'。'}:{})};
    }
    const t=deckOf(c);
    if(!t){const why=T()?.goBlock?.('cruise')||'';return why?{why:why.replace(/。$/,'')}:{mount:true,text:'船票 ¥'+T().PLACES.cruise.price+'，一个人去，三天后回来。也可以在「出门旅行」里带上同伴。'};}
    return {mount:true,going:Boolean(logOf(c,t)),text:'海上第 '+(c.day-t.from+1)+' / '+NIGHTS+' 晚，第 '+t.back+' 天靠岸。'};
  }
  function panel(core,c,play,st,esc){
    const m=st.more||{},picks=m.picks||[],n=picks.length,used=c.r.intimateDay===c.day;
    const stepDots=(doneCount,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<doneCount?'is-done':i===doneCount?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';
    if(play==='photo'){
      const all=album(core,c),peers=photoPeers(core,c);
      const counts={all:peers.length,after:peers.filter(x=>x.group==='after').length,mate:peers.filter(x=>x.group==='mate').length,known:peers.filter(x=>x.group==='known').length};
      const flt=['all','after','mate','known'].includes(m.filter)&&counts[m.filter]>0?m.filter:'all';
      const shown=(flt==='all'?peers:peers.filter(x=>x.group===flt)).slice(0,12);
      const hit=peers.find(x=>x.p.id===m.peer);
      const listPeers=hit&&!shown.some(x=>x.p.id===hit.p.id)?[hit,...shown.slice(0,11)]:shown;
      const peer=(listPeers.some(x=>x.p.id===m.peer)?m.peer:listPeers[0]?.p.id)||'';
      const peerEntry=listPeers.find(x=>x.p.id===peer)||hit;
      const shelf=all.length?'<h4>你们的相册 · '+all.length+' 张</h4><div class="a5-prints">'+all.slice(0,m.all?48:6).map(r=>'<figure>'+print(r)+'<figcaption><strong>'+THEMES[r.theme].name+(r.score>=4?' · 最喜欢':'')+'</strong><small>第 '+r.day+' 天 · 和'+esc(r.mate.name)+'</small></figcaption><button type="button" class="btn-subtle" data-more="erase" data-v="'+esc(r.owner)+'|'+r.day+'">删掉</button></figure>').join('')+'</div>'+(all.length>6&&!m.all?list(btn('all','','看全部 '+all.length+' 张')):''):'';
      if(c.r.photoDay===c.day)return line('今天已经拍过一组了，明天再继续。')+shelf;
      if(!peer)return line('对方现在不方便，改天再拍。')+shelf;
      const theme=THEMES[m.theme]?m.theme:'window',light=LIGHTS[m.light]?m.light:'side',t=THEMES[theme];
      const filters=[['all','全部 ('+counts.all+')'],...(counts.after?[['after','事后 / 亲密过 ('+counts.after+')']]:[]),...(counts.mate?[['mate','伴侣 ('+counts.mate+')']]:[]),...(counts.known?[['known','成年熟人 ('+counts.known+')']]:[])];
      const filterBar=filters.length>2?'<div class="r486-quick-pills" aria-label="筛选写真对象" style="margin-bottom:6px">'+filters.map(([k,lbl])=>'<button type="button" class="r486-qpill'+(flt===k?' is-on':'')+'" data-more-set="filter" data-freeplay-pick="'+k+'">'+lbl+'</button>').join('')+'</div>':'';
      if(!m.on)return filterBar+(listPeers.length>1?core.seg('data-more-set="peer"','邀谁拍私房写真'+(peers.length>12?'（显示前 12 位）':''),listPeers.map(x=>[x.p.id,x.p.name,x.tag,face(x.p)]),peer,esc):tip('和'+esc(name(peer))+'（'+esc(peerEntry?.tag||'熟人')+'）一起拍，每天一组，不想拍随时可以停。'))+
        core.seg('data-more-set="theme"','主题',Object.entries(THEMES).map(([k,x])=>[k,x.name]),theme,esc)+line(esc(fill(t.set,name(peer))))+
        core.seg('data-more-set="light"','灯光 · 哪种光最衬这个场景',Object.entries(LIGHTS),light,esc)+list(btn('start',peer,'架好相机，开始','拍三张，看对方的样子决定怎么拍'+(used?'（今日已亲密结算，仍可收进相册留念）':'')))+shelf;
      const rs=photoRounds(c,peer);
      if(n===3){
        const score=picks.filter((k,i)=>k===rs[i].best).length+(t.best===light?1:0);
        return stepDots(3,3,'拍摄进度')+tip(t.name+' · '+LIGHTS[light]+(t.best===light?' · 光线正好':''))+line(score>=4?'最后一张出来，两个人都没说话，凑在一起看了很久。':score>=3?'拍得很好，有一张谁都舍不得删。':score?'有几张糊了，不过糊得很好笑。':'全是闭眼和笑场，也算一种纪念。')+
          list((score>=3?btn('end','stay','放下相机，留在这里',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used):'')+btn('end','keep','收进相册','只有你们能看，关系 +'+(score>=3?3:1))+btn('end','drop','看完就删','不留照片，关系 +1'));
      }
      return stepDots(n,3,'拍摄进度')+tip('第 '+(n+1)+' / 3 张')+line(esc(rs[n].hint))+list(Object.entries(SHOTS).map(([k,v])=>btn('pick',k,v)).join('')+btn('stop','','不拍了','不受罚，今天还可以重新开始'));
    }
    if(play==='call'){
      const meet=reunion(core,c);
      if(meet)return list((meet.r.heat>=WARM?btn('meet','close','关上门，把没说完的话说完',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used):'')+btn('meet','hug','在门口好好抱一下','关系 +'+Math.min(8,2+meet.r.heat)));
      if(c.r.callDay===c.day)return line('电话还是热的。明天晚上再打。');
      if(c.e.state.period!==2)return line('白天先各忙各的，晚上再打。');
      const far=farMates(core,c),peer=far.some(p=>p.id===m.peer)?m.peer:far[0].id;
      const curCall=callOf(c),curHeat=curCall&&curCall.peer===peer?curCall.heat:0,heatPct=Math.min(100,Math.round(curHeat*100/WARM));
      const heatBar='<div class="a5m-prog" style="margin:6px 0"><div class="a5m-prog-head"><span>想念积累 · '+curHeat+' / '+WARM+'（满 '+WARM+' 见面解锁专属结局）</span><strong>'+heatPct+'%</strong></div><i role="presentation"><b style="width:'+heatPct+'%"></b></i></div>';
      if(!m.on)return (far.length>1?core.seg('data-more-set="peer"','打给谁',far.map(p=>[p.id,p.name,'',face(p)]),peer,esc):'')+heatBar+list(btn('start',peer,'打给'+esc(name(peer)),'说三段话，合得来就多攒一点想念'))+tip('想念攒到 '+WARM+'，见面那天会多一个选择。');
      const beats=talks(c,peer);
      if(n===3)return stepDots(3,3,'通话进度')+line('夜已经很深了。')+list(btn('hang','','道晚安，挂电话','把今晚的话记下来'));
      const b=TALKS[beats[n]];
      return stepDots(n,3,'通话进度')+tip('第 '+(n+1)+' / 3 段')+line(esc(fill(b[0],name(peer))))+list(face3(seedOf(c,'call',[peer]),n).map(i=>btn('pick',i,b[1][i])).join(''));
    }
    const seen=ends(c),t=deckOf(c),endTotal=Object.keys(CRUISE_ENDS).length,endPct=Math.round(seen.length*100/endTotal);
    const log='<div class="a5m-prog" style="margin-top:8px"><div class="a5m-prog-head"><span>航程结局收集 · '+seen.length+' / '+endTotal+' 种</span><strong>'+endPct+'%</strong></div><i role="presentation"><b style="width:'+endPct+'%"></b></i></div>'+(seen.length?tip('已收录：'+seen.map(k=>CRUISE_ENDS[k].name).join('、')):'');
    if(!t)return list(btn('board','','买票登船','¥'+T().PLACES.cruise.price+' · 旅途中不能上班和赴约'))+log;
    const x=tonight(c,t),nightBar=stepDots(x?x.r.nights.length:Math.max(0,c.day-t.from),NIGHTS,'邮轮三夜进度');
    if(x?.r.nights.some(q=>q.day===c.day))return nightBar+line(x.r.ending?CRUISE_ENDS[x.r.ending].line:'海面很静，今晚已经过去了。明天晚上再来。')+log;
    if(c.e.state.period!==2)return nightBar+line('白天可以在「出门旅行」里安排行程，晚上船上才热闹。')+log;
    if(!x)return nightBar+list(btn('enter','','去甲板上走走','看看这趟船上都有谁'))+log;
    if(!Number.isInteger(m.who)){
      const card=who=>{const g=x.r.guests[who];return '<button type="button" class="a5-cruise-guest" data-more="who" data-v="'+who+'">'+face(g)+'<span><strong>'+esc(g.name)+'</strong><small>'+(who===x.old?x.last.end==='promise'?'昨晚约好了在等你':'昨晚见过，想再见一面':GUESTS[who].tag+' · '+g.job)+'</small></span></button>';};
      return nightBar+'<h4>今晚去见谁</h4><div class="a5-tg-list">'+(x.old>=0?card(x.old):'')+card(x.i)+'</div>'+log;
    }
    const g=x.r.guests[m.who],beats=beatsOf(x,m.who),head=nightBar+'<div class="a5-crowd">'+face(g)+'<span>'+esc(g.name)+' · '+g.age+' 岁 · '+g.job+'</span></div>';
    if(n===2){
      const hits=picks.filter((k,i)=>k===beats[i][2]).length+warmOf(x,m.who),why=mateWhy(c,t);
      return head+line(hits>=2?'走廊的灯暗了一半，谁都没有先走。':hits===1?'聊得不错，酒杯也空了。':'气氛有点冷，海风倒是很大。')+list((hits>=2?btn('end','stay',ENDS.stay,esc(why)||(used?'今天的亲密结算已经用过':'两个人都确认，每人经历 +1'),Boolean(why)||used):'')+(hits>=1&&x.i<NIGHTS-1&&GUESTS[m.who].again?btn('end','promise',ENDS.promise,'明晚记得来，失约会留下遗憾'):'')+btn('end','bye',ENDS.bye,'不记经历'));
    }
    const lead=n?'':opening(x,m.who);
    return head+(lead?tip(esc(fill(lead,g.name))):'')+line(esc(fill(beats[n][0],g.name)))+list(face3(seedOf(c,'cruise',[g.id]),n).map(i=>btn('pick',i,beats[n][1][i])).join('')+(n?'':btn('who','','换个人看看')));
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},go=(more,msg='')=>({more:{...m,...more},msg}),picks=m.picks||[];
    if(key==='all')return go({all:true});
    if(key==='erase'){const [owner,day]=v.split('|');return {ids:[],who:[],extra:{step:'erase',owner,day:Number(day)}};}
    if(key==='start')return go({on:true,peer:v,picks:[],theme:THEMES[m.theme]?m.theme:'window',light:LIGHTS[m.light]?m.light:'side'});
    if(key==='stop')return {more:{peer:m.peer,theme:m.theme,light:m.light},msg:'相机收起来了，没有人受罚。'};
    if(key==='board'||key==='enter')return {ids:[],who:[],extra:{step:key}};
    if(key==='who')return go({who:v===''?undefined:Number(v),picks:[]});
    if(key==='meet')return {ids:[],who:[callOf(c)?.peer],extra:{step:'meet',close:v==='close'}};
    if(key==='hang')return {ids:[],who:[m.peer],extra:{peer:m.peer,picks}};
    if(key==='pick'){
      if(play==='photo'){const r=photoRounds(c,m.peer)[picks.length];return go({picks:[...picks,v]},v===r.best?fill(GOOD[v],name(m.peer)):'快门按早了一点，'+name(m.peer)+'冲你吐了吐舌头。');}
      const i=Number(v),x=play==='cruise'?tonight(c,deckOf(c)):null,b=x?beatsOf(x,m.who)[picks.length]:TALKS[talks(c,m.peer)[picks.length]],who=x?x.r.guests[m.who].name:name(m.peer);
      return go({picks:[...picks,i]},i===b[2]?fill(b[3],who):who+'顿了一下，把话接到了别处。');
    }
    if(play==='photo')return {ids:[],who:[m.peer],extra:{peer:m.peer,theme:m.theme,light:m.light,picks,end:v}};
    const g=tonight(c,deckOf(c))?.r.guests[m.who];
    return {ids:[],who:[g?.id],extra:{who:m.who,picks,end:v}};
  }
  // 只在今天真有事可做时提示“继续”。
  function continuing(core,c,id){
    if(id==='call'){if(reunion(core,c))return true;const r=callOf(c);return Boolean(r&&c.r.callDay!==c.day&&farMates(core,c).some(p=>p.id===r.peer));}
    if(id!=='cruise')return false;
    const t=deckOf(c);return Boolean(t&&c.day<t.back&&!logOf(c,t)?.nights.some(n=>n.day===c.day));
  }
  return Object.freeze({PLAYS,RUN,THEMES,TALKS,GUESTS,CRUISE_ENDS,photoRounds,talks,tonight:c=>tonight(c,deckOf(c)),stage,panel,press,continuing});
  };
})();
