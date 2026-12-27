'use strict';
// A5.37 街头小剧场：22 个街景各一出短剧。登台时看观众反应选演法，三幕结算打赏；也可以买票观看。
// 沿用「夜话」「邂逅」的成年、意愿检查；表演点到为止，不计次数。
(()=>{
  const show=(id,scene,title,open,best,solo)=>Object.freeze({id,scene,title,open,best,solo});
  const SHOWS=Object.freeze([
    show('shop','shopfront','《红线缠错人》','台上系着一根红线，{a}牵一头，另一头藏在幕布后面。锣一响，线绷紧了。','红线越收越短，{a}和{b}鼻尖碰着鼻尖，台下起哄声掀翻了屋顶。','红线绕了自己三圈，{a}冲台下眨眼：「谁来帮我解开？」一下举起十几只手。'),
    show('market','stalls','《卖桃记》','菜摊当戏台，桃子当道具。{a}咬了一口，汁水顺着下巴往下淌。','{b}伸手替{a}擦掉那滴桃汁，又舔了舔指尖。整条菜街安静了三秒，然后炸了锅。','{a}把剩下半只桃子抛向台下，三个人同时去接，谁也没舍得吃。'),
    show('park','moon','《月下借伞》','没有下雨，{a}却撑着一把伞上了台：「借你，不用还。」','伞面一转，遮住两个人的脸。{b}的影子踮起了脚，全场都在猜伞后面发生了什么。','{a}收起伞，伞尖点地，一句清唱绕着广场飘了一圈，连遛狗的都站住了。'),
    show('milktea','neon','《一杯两吸管》','道具只有一杯奶茶。{a}插上两根吸管，看着台下不说话。','两个人越喝越近，最后一颗珍珠谁都没让，嘴唇先碰到了一起。','「另一根给谁好呢？」{a}的目光慢慢扫过第一排，扫到谁，谁就红了脸。'),
    show('teachers','candle','《情书朗读会》','{a}展开一封没寄出去的情书，清了清嗓子，第一句就念错了。','念到最后，{b}接着背出了下一段。原来这封信，早就偷看过了。','最后一行{a}没有念，只把信纸按在胸口。退休的老师们带头鼓起了掌。'),
    show('industrial','factory','《下班铃》','铃响，{a}摘掉安全帽甩了甩头发，工装的扣子解开两颗。','{b}扔来一条毛巾，{a}接住，顺势把人也拽进怀里。整个车间都在吹口哨。','毛巾在肩上一搭，{a}转身就走，背影比正脸还招人。安可喊了三遍。'),
    show('station','station','《最后一班车》','汽笛响了，{a}提着箱子，一步三回头。','车门快关上时，{b}冲过来吻住了{a}。箱子倒在地上，掉出来的全是对方的照片。','{a}把车票撕成两半：「不走了。」候车室里有人偷偷抹了眼泪。'),
    show('mahjong','wine','《听牌》','{a}摸起一张牌，指腹慢慢搓着，眼神却没落在牌上。','「我胡了。」{b}推倒牌，牌面拼出一个「你」字。{a}认输认得心甘情愿。','{a}把那张牌贴在唇边亲了一下，啪地拍下：「清一色，全是你。」'),
    show('teahouse','candle','《狐狸茶》','茶馆灯暗，{a}披着红绸踱上台，袖口露出一截白手腕：「客官，喝茶吗？」','书生打扮的{b}接过茶，一口没喝，先握住了那只手：「是狐狸我也认了。」','红绸从肩头滑到手肘，又被{a}慢悠悠拉了回去。说书先生忘了下一句词。'),
    show('nightmarket','fire','《火辣辣》','炭火正旺，{a}踩着鼓点翻动铁签，汗珠顺着脖子往下滚。','{b}被辣得直吸气，{a}凑过去吹了吹，吹着吹着就吹到了嘴边。','最后一串撒上辣粉，{a}咬下一口，冲台下勾勾手指。那晚烤串卖断了货。'),
    show('nightclub','club','《椅子舞》','舞台上只有一把椅子。灯光变红，{a}跨坐上去，慢慢摘掉手套。','{b}被请上台，坐在椅子里动弹不得。{a}绕着转了三圈，领带已经到了自己手上。','手套甩进人群，外套滑到腰间，灯在最要紧的一刻全灭了。尖叫声盖过了音乐。'),
    show('ktv','neon','《抢麦》','前奏响起，{a}贴着话筒，第一句几乎是用气声唱的。','{b}抢过话筒，两个人对着一只麦唱，唱到最后，只剩呼吸声。','高音没唱上去，{a}笑场了，那声笑却比整首歌都撩人。'),
    show('morning_alley','dawn','《豆浆西施》','天刚亮，{a}系着围裙开锅，热气把脸熏得粉红。','{b}天天来买豆浆，今天终于说了实话：「我其实不爱喝。」','{a}多舀了一勺糖递给台下：「看这么久，请你的。」'),
    show('creative_park','silk','《活雕塑》','{a}披着白绸站在台上，一动不动，像一尊刚雕好的像。','{b}扮成雕刻家，指尖沿着绸子描过肩线。「雕像」忍不住抖了一下，全场都笑了。','绸子被风掀起一角，雕像忽然朝你眨了眨眼。快门声响成一片。'),
    show('river_jog','stars','《追》','{a}在江边跑，跑两步回一次头，分明是在等人追上来。','{b}一把拦腰抱住，两个人滚进草地里，喘着气，谁也不肯先起来。','{a}停下来，撩起衣角擦汗。看台上忽然没了声音，有人的水瓶掉了。'),
    show('old_town_lane','moon','《翻墙》','青石巷里一道矮墙，{a}骑在墙头，裙角衣摆在月光里晃。','「跳下来，我接着。」{b}张开手。接是接住了，就是再也没放下来。','{a}把一枝花抛给台下：「明晚三更，墙边等。」'),
    show('office_plaza','office','《下班了，老同学》','{a}对着空气扯松领带，一颗一颗解开袖扣。','{b}把文件夹往天上一抛，纸片落下来时，两个人已经吻在一起。','工牌转了两圈飞出去，{a}踢掉皮鞋跳上长桌。写字楼的灯都亮了，全是看热闹的。'),
    show('bistro_alley','wine','《醉三分》','{a}端着空酒杯上台，脚步虚浮，眼神却清醒得很。','「你没醉。」{b}扶住腰。「被你发现了。」{a}干脆整个人靠了上去。','杯底朝天，一滴不剩。{a}用指尖抹过下唇：「这一杯，敬最想见的人。」'),
    show('police_compound','candle','《夜归》','门口留着一盏灯，{a}在灯下等，饭菜热了又热。','门开了，{b}还没换鞋就把人抱起来转了一圈。家属院的嫂子们看得直抹眼角。','{a}对着门外喊了一句「回来啦」，台下好多人小声应了一句「回来了」。'),
    show('dock_billiards','billiard','《一杆入魂》','{a}俯身趴在台沿，瞄准，腰线拉得很长。','{b}从背后覆上来扶住球杆，球进了，人却没有起来。','白球停在袋口，{a}轻轻吹了一口气，球应声落袋，口哨声响彻码头。'),
    show('intl_district','mask','《两种语言》','{a}说一种话，台下没人听得懂，可是谁都听出了是情话。','{b}用另一种语言回答。两个人各说各的，最后用同一个吻翻译了全部。','{a}最后换成了本地话：「刚才那句是，今晚别走。」'),
    show('film_studio','dance','《再来一条》','「卡！」导演不满意吻戏，{a}理理衣领：「那就再来一条。」','拍到第九条，导演早就收工了。{a}和{b}谁也没有发现，还在认真「拍」。','{a}对着空镜头演完整场吻戏，监视器后面的人脸全红了。')
  ]);
  const beat=(cue,good,hint)=>Object.freeze({cue,good,hint});
  const STYLES=Object.freeze(['放慢，吊足胃口','俏皮，逗大家笑','大胆，热到底']);
  const BEATS=Object.freeze([
    beat('台下安静下来，好多人屏住呼吸往前倾。',0,'越安静越要慢'),beat('第一排几个熟客捂着嘴偷笑，等着看热闹。',1,'大家想笑'),beat('口哨声、跺脚声一阵高过一阵：「再来！」',2,'场子热了'),
    beat('灯光暗下来，只剩一束追光打在肩上。',0,'一束光，要慢慢来'),beat('道具掉在地上，咕噜噜滚下了台。',1,'出了岔子，笑着接住'),beat('鼓点越来越急，全场跟着拍手。',2,'跟上鼓点'),
    beat('有人小声说了句「好美」，旁边的人赶紧嘘了一声。',0,'别惊动这份美'),beat('后排有人学着你的动作扭来扭去。',1,'逗回去'),beat('最后一排都站到了凳子上，荧光棒挥成一片。',2,'全场等着高潮')
  ]);
  const TIPS=Object.freeze([30,60,90,120]),BOND=Object.freeze([0,1,2,3]),DAILY=3,TICKET=30;
  const E=()=>window.GameEngine,M=()=>window.M3AdultMoments,T=()=>window.M3Strangers,A=()=>window.A5StreetAffairs,N=()=>window.N2;
  const fill=(t,a,b)=>t.replace(/\{([ab])\}/g,(_,k)=>k==='a'?a.name:b?.name||'');
  const raw=(e,id)=>e.state.a5Shows?.[id]||{};
  const used=(e,id)=>{const r=raw(e,id);return r.day===e.state.day&&Array.isArray(r.used)?r.used:[];};
  const runOf=(e,id)=>{const r=raw(e,id).run;return r&&Number.isInteger(r.day)&&r.day>0&&r.day<=e.state.day&&SHOWS.some(x=>x.id===r.show)&&Array.isArray(r.answers)&&r.answers.length<3&&r.answers.every(v=>[0,1,2].includes(v))?r:null;};
  const stars=(e,id)=>{const d=raw(e,id).best||{};return SHOWS.filter(x=>Number.isInteger(d[x.id])).length;};
  const hash=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;h^=h>>>15;return Math.imul(h,2246822519)>>>0;};
  function beats(e,id,showId){
    const run=runOf(e,id);
    const seed=[id,run?.show===showId?run.day:e.state.day,showId].join(':');
    return BEATS.map((b,i)=>[hash(seed+':'+i),b]).sort((x,y)=>x[0]-y[0]).slice(0,3).map(x=>x[1]);
  }
  const mates=(e,a)=>A().company(e,a).filter(c=>!c.why);
  function check(e,id,showId){
    const a=T().leads(e).find(x=>x.id===id),s=SHOWS.find(x=>x.id===showId);
    if(!window.HouseholdRelations?.adults(e))return {msg:'尚未开启成人剧情。'};
    if(!a||!s)return {msg:'没有找到这场演出。'};
    if([a].some(p=>window.TodayPressure?.blocked?.(e,p)??p.countyHouseholdPressure))return {msg:'这个人物仍受外部压力，今天不合适。'};
    if(!A().unlocked(e,showId))return {msg:'这条街还没有开放。'};
    return {a,s};
  }
  // 当下在这条街上、愿意登台的成年人；门面没有固定街坊，从各条街上请。
  const canStage=(e,p)=>M().grown(p)&&!p.needsParentConfirm&&p.privateDailyIntimacyPreference!==false&&p.n2TalkPreference!==false&&
    p.n2RelationshipPreference!==false&&!(window.TodayPressure?.blocked?.(e,p)??p.countyHouseholdPressure);
  function castOf(e,id,showId){
    const all=e.state.sceneCandidates||{},rows=showId==='shop'?Object.values(all).flat():all[showId]||[],seen=new Set([id]);
    return rows.filter(p=>p?.id&&!seen.has(p.id)&&seen.add(p.id)&&canStage(e,p)).slice(0,6);
  }
  const fresh=(e,id,showId)=>used(e,id).includes(showId)?'今天在这里已经有过一场，明天再来。':used(e,id).length>=DAILY?'今天已经看过或演过 '+DAILY+' 场，明天再来。':'';
  // 同台者的感情变化：伴侣加亲密度，邂逅对象加心动。
  function warm(e,id,c,gain){
    if(!c||!gain)return '';
    const next=Math.min(100,c.value+gain);
    if(c.pair)c.pair.row[c.pair.kind==='dating'?'affection':'satisfaction']=next;
    else if(c.thread)window.PrivateCompanion.warm(e,c.thread.id,next);
    else e.state.m3Flings=e.state.m3Flings.map(f=>f.leadId===id?{...f,spark:next}:f);
    return ' · '+A().word(c)+' +'+(next-c.value);
  }
  const save=(e,id,patch)=>{e.state.a5Shows={...e.state.a5Shows,[id]:{...raw(e,id),...patch}};e.saveGame();};
  function start(e,id,showId,mateKey=''){
    const x=check(e,id,showId);if(x.msg)return {ok:false,msg:x.msg};
    const busy=runOf(e,id)?'先把手上这一场演完。':fresh(e,id,showId);if(busy)return {ok:false,msg:busy};
    const c=mateKey?mates(e,x.a).find(m=>m.key===mateKey):null;
    if(mateKey&&!c)return {ok:false,msg:'对方现在不能同台。'};
    return e.commitGameplay('relationship','streetShowStart',()=>{
      save(e,id,{day:e.state.day,used:[...used(e,id),showId],run:{day:e.state.day,show:showId,mate:mateKey,answers:[]}});
      return {ok:true,text:fill(x.s.open,x.a,c?.person),msg:'幕布拉开，三幕开始'};
    });
  }
  function changeRun(e,id,action){
    const r=runOf(e,id);
    if(!r||!['solo','leave'].includes(action))return {ok:false,msg:'没有可调整的演出。'};
    if(action==='solo'&&!r.mate)return {ok:false,msg:'当前已是单人演出。'};
    return e.commitGameplay('relationship','streetShowChange',()=>{
      save(e,id,{run:action==='solo'?{...r,mate:''}:null});
      return {ok:true,msg:action==='solo'?'改为独演，保留之前的得分。':'已退场，本场不结算打赏。'};
    });
  }
  function play(e,id,style){
    const r=runOf(e,id);if(!r)return {ok:false,msg:'台上还没有开演。'};
    const x=check(e,id,r.show);if(x.msg)return {ok:false,msg:x.msg};
    if(![0,1,2].includes(style)||r.answers.length>2)return {ok:false,msg:'请选择一种演法。'};
    const c=r.mate?mates(e,x.a).find(m=>m.key===r.mate):null,all=beats(e,id,r.show),answers=[...r.answers,style],n=answers.length,hit=all[n-1].good===style;
    if(r.mate&&!c)return {ok:false,msg:'搭档暂时无法同台，可以稍后再来或改为独演。'};
    const score=answers.filter((v,i)=>v===all[i].good).length;
    return e.commitGameplay('charge','streetShow',()=>{
      const line=hit?'满堂彩！':'反应平平。刚才的提示是「'+all[n-1].hint+'」，适合「'+STYLES[all[n-1].good]+'」。';
      if(n<3){save(e,id,{run:{...r,answers}});return {ok:true,hit,text:line,msg:'第 '+n+' / 3 幕'};}
      if(!N().credit(TIPS[score],id,{source:'personal',ledger:'show75'}))throw Error('打赏没有入账，请重试。');
      const extra=warm(e,id,c,BOND[score]),best=raw(e,id).best||{};
      save(e,id,{run:null,best:{...best,[r.show]:Math.max(score,best[r.show]??0)}});
      return {ok:true,hit,score,scene:x.s.scene,text:line+(score>1?fill(c?x.s.best:x.s.solo,x.a,c?.person):'掌声稀稀落落，不过'+x.a.name+'还是大大方方鞠了一躬。'),msg:'演对 '+score+' / 3 · 打赏 +¥'+TIPS[score]+extra};
    });
  }
  function watch(e,id,showId,mateKey='',starId=''){
    const x=check(e,id,showId);if(x.msg)return {ok:false,msg:x.msg};
    const busy=runOf(e,id)?'先把手上这一场演完。':fresh(e,id,showId);if(busy)return {ok:false,msg:busy};
    const c=mateKey?mates(e,x.a).find(m=>m.key===mateKey):null;
    if(mateKey&&!c)return {ok:false,msg:'对方现在不能同去。'};
    const star=starId?castOf(e,id,showId).find(p=>p.id===starId):null;
    if(starId&&!star)return {ok:false,msg:'这位演员已经离场了，换一位吧。'};
    if(N().balance(id,'personal')<TICKET)return {ok:false,msg:'钱包里不够 ¥'+TICKET+' 门票。'};
    return e.commitGameplay('charge','streetShowWatch',()=>{
      if(!N().pay(TICKET,id,{source:'personal'}))throw Error('门票没有付成，请重试。');
      const extra=warm(e,id,c,2),d=hash([id,e.state.day,showId,'w'].join(':'))%2,cast=star||(d?{name:'红衣演员'}:{name:'台上那位'});
      save(e,id,{day:e.state.day,used:[...used(e,id),showId]});
      return {ok:true,star:star?.id||'',scene:x.s.scene,text:fill(x.s.open,cast)+fill(x.s.solo,cast)+(c?' 黑暗里，'+c.person.name+'悄悄握住了'+x.a.name+'的手。':''),msg:'门票 -¥'+TICKET+extra};
    });
  }

  let lead='',at='',mate='',last=null,view='watch',star='',met='';
  window.A5View?.onChange(()=>{lead=at=mate=star=met='';last=null;view='watch';});
  const esc=x=>window.GameUI.escapeAttr(String(x));
  function render(body){
    const fixed=Boolean(body.closest('#a5ShowHost'));
    const e=E(),list=T().leads(e),result=M().resultMarkup(last);
    if(!list.length){body.innerHTML='<section class="a5m-card" id="a5Show"><h3>街头小剧场</h3><p>需要一位愿意的成年人物。请先登记会员，或换一个人物。</p></section>';return;}
    const a=list.find(x=>x.id===lead)||list[0],r=runOf(e,a.id);lead=a.id;
    const open=SHOWS.filter(x=>A().unlocked(e,x.id)),s=(r&&SHOWS.find(x=>x.id===r.show))||open.find(x=>x.id===at)||open.find(x=>x.id===e.state.currentScene)||open[0];at=s.id;
    const pals=mates(e,a),c=pals.find(x=>x.key===(r?r.mate:mate));if(!r&&!c)mate='';
    const cast=castOf(e,a.id,s.id),lit=cast.find(x=>x.id===star);if(!lit)star='';if(r)view='perform';
    const fan=met&&cast.find(x=>x.id===met),free=fan&&!(e.state.m3Flings||[]).some(f=>f.leadId===a.id)&&T().strangers(e,a,s.id==='shop'?'':s.id).some(x=>x.person.id===met);
    const name=id=>window.GAME_CONFIG.SCENES[id]?.shortName||id,stop=r?'':fresh(e,a.id,s.id),bestMap=raw(e,a.id).best||{},best=bestMap[s.id],now=r&&beats(e,a.id,s.id)[r.answers.length];
    const todayUsed=used(e,a.id),playedCount=stars(e,a.id),perfectCount=SHOWS.filter(x=>bestMap[x.id]===3).length,showPct=Math.round(playedCount*100/SHOWS.length);
    const nextUnplayed=!fixed&&!r?(open.find(x=>x.id!==s.id&&!Number.isInteger(bestMap[x.id])&&!todayUsed.includes(x.id))||open.find(x=>x.id!==s.id&&!todayUsed.includes(x.id))):null;
    const actDots=r?'<div class="a5-step-dots" aria-label="演出进度">'+[0,1,2].map(i=>'<span class="'+(i<r.answers.length?'is-done':(i===r.answers.length?'is-now':''))+'">'+(i+1)+'</span>').join('')+'</div>':'';
    const option=(v,label,on)=>'<option value="'+esc(v)+'"'+(on?' selected':'')+'>'+esc(label)+'</option>',lock=r?' disabled':'';
    const missing=r&&r.mate&&!c;
    const controls=r?'<p class="a5m-note">第 '+r.day+' 天开演 · 退场无打赏，不返还开场日场次。</p>'+
      (missing?'<p class="a5n-stop">搭档暂时无法同台，可稍后再来。</p><button type="button" class="btn-jade" data-a5w-change="solo">改为独演 · 保留得分</button>':'')+
      '<button type="button" class="btn-subtle" data-a5w-change="leave">放弃本场</button>':'';
    body.innerHTML='<div class="a5m-wrap" id="a5Show"><section class="a5m-hero">'+
      (list.length>1?'<label class="a5m-pick">'+(view==='watch'?'谁去看':'谁登台')+'<select id="a5ShowLead">'+list.map(x=>option(x.id,x.name+' · '+x.age+' 岁',x===a)).join('')+'</select></label>':'')+
      (fixed?'':'<label class="a5m-pick">街景<select id="a5ShowPlace"'+lock+'>'+open.map(x=>option(x.id,name(x.id)+' · '+x.title,x===s)).join('')+'</select></label>')+
      (pals.length&&!missing?'<label class="a5m-pick">'+(view==='watch'?'和谁一起看':'搭档')+'<select id="a5ShowMate"'+lock+'>'+option('','一个人',!c)+pals.map(x=>option(x.key,x.person.name+' · '+x.label,x===c).replace('<option ','<option data-m3103-person="'+esc(x.person.id)+'" ')).join('')+'</select></label>':'')+
      (M().pipsMarkup?M().pipsMarkup(todayUsed.length,DAILY):'<p class="a5m-note">今天还可 '+Math.max(0,DAILY-todayUsed.length)+' 场</p>')+'</section>'+result+(free?'<button type="button" class="btn-jade a5m-wide" data-a5w-meet>去后台认识'+esc(fan.name)+'</button>':'')+
      '<div class="a5m-prog"><div class="a5m-prog-head"><span>剧目收集 · 已演 '+playedCount+' / '+SHOWS.length+' 出'+(perfectCount?' · ★ 满星 '+perfectCount:'')+'</span><strong>'+showPct+'%</strong></div><i role="presentation"><b style="width:'+showPct+'%"></b></i></div>'+
      (nextUnplayed?'<div class="a5m-quickbar"><span>当前：'+esc(name(s.id))+' · '+esc(s.title)+'</span><button type="button" class="btn-subtle" data-a5w-next-unplayed="'+nextUnplayed.id+'">换未演：'+esc(name(nextUnplayed.id))+'</button></div>':'')+
      '<div class="a5m-seg" role="group" aria-label="小剧场方式">'+[['watch','只观看'],['perform','申请登台']].map(([k,t])=>'<button type="button" data-a5w-view="'+k+'" aria-pressed="'+(view===k)+'"'+(r&&k==='watch'?' disabled':'')+'>'+t+'</button>').join('')+'</div>'+
      '<article class="a5m-story is-open">'+(last?.scene===s.scene?'':window.A5NightScenes.art(s.scene))+'<div class="a5-fish-stage"><header style="flex:1"><strong>'+esc(s.title)+'</strong><small>'+(r?'第 '+(r.answers.length+1)+' / 3 幕':Number.isInteger(best)?'最好 '+best+' / 3':'还没演过')+'</small></header>'+actDots+'</div>'+
      (r?controls+(missing?'':'<p>'+esc(now.cue)+'</p><div class="a5m-choices">'+STYLES.map((x,i)=>'<button type="button" class="btn-subtle" data-a5w-play="'+i+'">'+esc(x)+'</button>').join('')+'</div>'):
        '<p>'+esc(fill(s.open,view==='watch'?lit||{name:'台上的人'}:a))+'</p>'+(stop?'<p class="a5n-stop">'+esc(stop)+'</p>':view==='watch'?(cast.length?'<p class="a5m-note">想看谁来演？</p><div class="a5m-list">'+cast.map(q=>'<button type="button" class="a5m-person a5w-star" data-a5w-star="'+esc(q.id)+'" aria-pressed="'+(q===lit)+'"><span class="a5m-face">'+face(q)+'</span><span><strong>'+esc(q.name)+'</strong><small>'+esc(q.age+' 岁 · '+q.job)+'</small></span></button>').join('')+'</div>':'')+'<div class="a5m-choices"><button type="button" class="btn-primary" data-a5w-watch>'+(c?'一起':'')+'买票观看 · ¥'+TICKET+'</button></div>':
        '<p class="a5m-note">看观众的反应选演法，三幕最多 ¥'+TIPS[3]+'。</p><div class="a5m-choices"><button type="button" class="btn-primary" data-a5w-start>'+(c?'和'+esc(c.person.name)+'同台':'登台表演')+'</button></div>'))+'</article></div>';
    const run=out=>{met=out.ok&&out.star||'';last={scene:out.ok?out.scene:'',text:out.ok?out.text:out.msg||'没有保存成功，请重试。',msg:out.ok?out.msg:''};render(body);if(out.ok)window.GameUI.renderAll?.();body.querySelector('.a5m-result')?.scrollIntoView({block:'nearest'});};
    body.querySelectorAll('[data-a5w-change]').forEach(b=>b.onclick=async()=>{
      const action=b.dataset.a5wChange;
      if(action==='leave'&&!await window.GameUI.confirmDialog({title:'放弃本场？',message:'已演的幕次和打赏将清空，开场日场次不退还。',tone:'warn'}))return;
      if(runOf(e,a.id)!==r)return;
      mate='';
      run(changeRun(e,a.id,action));
    });
    const pick=(q,fn)=>{const x=body.querySelector(q);if(x)x.onchange=()=>{fn(x.value);last=null;met='';render(body);};};
    pick('#a5ShowLead',v=>{lead=v;mate='';});pick('#a5ShowPlace',v=>{at=v;});pick('#a5ShowMate',v=>{mate=v;});
    body.querySelectorAll('[data-a5w-next-unplayed]').forEach(b=>b.onclick=()=>{at=b.dataset.a5wNextUnplayed;last=null;met='';render(body);});
    body.querySelectorAll('[data-a5w-play]').forEach(b=>b.onclick=()=>run(play(e,a.id,Number(b.dataset.a5wPlay))));
    const go=body.querySelector('[data-a5w-start]'),see=body.querySelector('[data-a5w-watch]');
    if(go)go.onclick=()=>run(start(e,a.id,s.id,mate));if(see)see.onclick=()=>run(watch(e,a.id,s.id,mate,star));
    body.querySelectorAll('[data-a5w-view]').forEach(b=>b.onclick=()=>{view=b.dataset.a5wView;last=null;met='';render(body);});
    body.querySelectorAll('[data-a5w-star]').forEach(b=>b.onclick=()=>{star=star===b.dataset.a5wStar?'':b.dataset.a5wStar;last=null;met='';render(body);});
    const hi=body.querySelector('[data-a5w-meet]');if(hi)hi.onclick=()=>run(T().meet(e,a.id,met,s.id==='shop'?'':s.id));
  }
  const face=p=>{try{return window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true});}catch{return '';}};
  const label=id=>{const s=SHOWS.find(x=>x.id===id);return s?s.title.slice(1,-1)+' · '+(window.GAME_CONFIG.SCENES[id]?.shortName||'')+'小剧场':'';};
  // 从街景负责人进入：带返回按钮的独立页面，直接落在「只观看」或「申请登台」。
  function openHost(id,mode,back){
    const ui=window.GameUI;at=id;view=mode==='perform'?'perform':'watch';last=null;star=met='';lead=window.N2?.selectedId?.()||lead;
    ui.openModal('<section class="n2-street-panel" id="a5ShowHost"><header class="n2-street-top"><h2 class="section-heading">'+esc(label(runOf(E(),lead)?.show||id))+'</h2><button class="btn-subtle" type="button" data-a5w-back>返回</button></header><div data-a5w-body></div></section>','n2-street-modal');
    const root=document.getElementById('a5ShowHost');
    window.A5View?.guard(root,()=>window.A5AdultDesk.visible());
    root.querySelector('[data-a5w-back]').onclick=()=>back?back():ui.closeModal();
    render(root.querySelector('[data-a5w-body]'));
  }
  function open(id=''){at=id;last=null;M().open('show');}
  // 从私密伴侣处进来：搭档已选好。
  function openWith(id,key){lead=id;mate=key;view='watch';open();}
  window.A5StreetShow=Object.freeze({SHOWS,BEATS,beats,start,play,changeRun,watch,castOf,label,openHost,openWith,render,open,has:id=>SHOWS.some(x=>x.id===id)});
})();
