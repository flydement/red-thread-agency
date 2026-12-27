'use strict';
// A5.37 街头艳遇：每个地点一段三章在地剧情，对象可以是伴侣、正在邂逅的人，或当下在这里遇见的陌生成年人。
// 年龄、取向、意愿、亲缘与压力检查全部沿用「夜话」「邂逅」；第三章双方各记 1 次。
(()=>{
  const ch=(title,text,soft,bold)=>Object.freeze({title,text,choices:Object.freeze([soft,bold].map(([label,text])=>Object.freeze({label,text})))});
  const PLACES=Object.freeze([
    {id:'nightclub',name:'夜店',title:'散场之前',scene:'club',blurb:'低音震得杯子发颤，灯一暗，谁都比白天大胆一点。',chapters:[
      ch('舞池中央','灯光扫过来，{b}在人群里朝{a}勾了勾手指。音乐太响，说什么都听不见，只能靠得很近很近。',['贴着耳朵问要不要喝一杯','嘴唇擦过耳廓，{b}抖了一下，笑着点头。那杯酒冒着气泡，两根吸管，一人一口。'],['直接揽住腰跳下去','低音一下一下敲在胸口。{b}背靠着{a}，手往后勾住脖子，汗和香水混在一起，烫得人发晕。']),
      ch('卡座暗处','卡座的帘子放下一半，外面的灯一闪一闪。{b}把腿搭过来，指尖沿着{a}的衣领慢慢画圈。',['只接吻，数到一百','数到三十七就乱了，重新数，又乱了。口红蹭得到处都是，{b}的呼吸比音乐还急。'],['问「后面还有安排吗」','「有。」{b}咬着{a}的耳垂，把外套塞过来，「你就是我的安排。」']),
      ch('凌晨的房间','两个人都很清醒，也都点了头。房门一关，耳朵里还响着刚才的节拍，{b}的背抵在门上，眼睛亮得吓人。',['跟着那首歌，慢下来','还是那支舞，只是没了衣服，也没了旁人。身体记得每一个拍子，越慢越磨人，最后一拍落下时，{b}咬住了{a}的肩。'],['从门口就等不及了','亮片裙和衬衫一路掉到床边。隔着一堵墙，夜店还在放歌，正好盖过了房里的动静。天亮时，两个人的嗓子都哑了。'])]},
    {id:'industrial',name:'工业区',title:'夜班交接',scene:'factory',blurb:'下班铃响过，机器停了，身上的热气还没散。',chapters:[
      ch('下班铃之后','{b}坐在厂门口的台阶上灌凉水，工装袖子卷到肩头，手臂上全是汗，在路灯下发亮。{a}看得忘了走路。',['递一条毛巾过去','{b}接过去擦了擦脖子，又还回来：「洗干净再还你？还是……你就这么拿着？」'],['夸一句手臂真好看','{b}愣了两秒，把手臂伸过来：「光看有什么用，自己试试硬不硬。」']),
      ch('空仓库','雨突然下大，两个人躲进空仓库。铁皮屋顶响成一片，{b}身上有机油和肥皂的味道。',['并排坐着听雨','肩膀先碰到一起，然后是膝盖，然后是手。雨停了很久，谁都装作没发现。'],['把湿透的外套脱掉','外套搭在货架上滴水。{b}的手掌很粗，动作却很轻，掌心的茧擦过后背，留下一路战栗。']),
      ch('宿舍楼顶层','{b}租的屋子在顶层，窗外是整片厂区的灯。关门前{b}又问了一遍：「想好了？」{a}点点头。',['「慢一点，今晚不赶工」','一双干惯重活的手，偏偏温柔得要命。床板吱呀响，两个人笑着停下来，把褥子铺到地上，重新开始。'],['「让我看看你有多大力气」','整个人被轻轻托起来，抵在凉凉的墙上，前面是滚烫的胸口。那点力气用了大半夜，一点都没浪费。'])]},
    {id:'shop',name:'门面',title:'打烊以后',scene:'shopfront',blurb:'卷帘门拉下一半，街上的人看不见里面。',chapters:[
      ch('最后一位客人','快打烊了，{b}推门进来躲雨，发梢滴着水：「还营业吗？」{a}看了看钟，又看了看{b}：「可以再营业一会儿。」',['倒一杯热茶','{b}捧着茶暖手，目光从杯沿上方看过来：「你对每个客人都这么好？」「只对最后一位。」'],['伸手把门牌翻到「休息」','木牌啪嗒一声。{b}挑了挑眉，没有往外走，反而把伞收好，靠在了墙角。']),
      ch('柜台里外','卷帘门落下来，只剩一盏台灯。{b}坐上柜台，晃着脚，把{a}夹在膝盖中间：「老板，这里还卖什么？」',['「你想要什么就有什么」','吻落得很轻，像在试探价钱。算盘被碰到地上，珠子响了一地，没有人去捡。'],['「只剩我自己了」','{b}笑着解开第一颗扣子：「那我全要了，不讲价。」账本掉在地上，翻到空白的一页。']),
      ch('里间的小床','里间有张午睡的小床，窄得只能睡一个人。{b}拉着{a}的手，小声说：「挤一挤，好不好？」',['抱紧一点就够睡','床太窄，只好叠在一起，每动一下都是满怀的温热。外面偶尔有脚步声经过，两个人就屏住呼吸，然后抱得更紧。'],['床不够，还有整间铺子','从小床到藤椅，再到堆着红布的长桌。第二天开门，满屋的货都要重新摆过，{a}一边摆一边脸红。'])]},
    {id:'market',name:'菜市场',title:'收摊的傍晚',scene:'stalls',blurb:'讨价还价的声音散了，只剩水果的甜味。',chapters:[
      ch('挑一只桃子','两只手同时伸向最后一只桃子。{b}没有缩回去，拇指还在{a}的手背上蹭了一下：「你先挑，还是我先挑？」',['一人一半','{b}咬了一口，汁水顺着手腕往下淌。{a}递纸巾的手停在半空，忘了自己要做什么。'],['「我挑你」','旁边卖鱼的大姐笑出了声。{b}耳朵通红，却把桃子塞进{a}手里：「那你可得包熟。」']),
      ch('棚子后面','收摊了，棚布一放，里面又暗又香。{b}踮脚去够架子上的篮子，衣摆跟着往上走，露出一小截腰。',['替对方拿下来','篮子拿到了，人也没退开。{b}转过身，鼻尖碰着鼻尖，桃子味的呼吸扑了{a}一脸。'],['伸手扶住那截腰','掌心刚贴上去，{b}就软在了怀里：「手这么烫……再放一会儿。」']),
      ch('回家做饭','买了一篮子菜，说好回{b}家做饭。水刚烧开，{b}从后面抱上来，手伸进了围裙里：「其实我不饿。」',['关火，抱回房里','围裙的带子解了半天。被子里都是阳光的味道，吻一路往下，{b}攥着枕角，把{a}的名字念得支离破碎。'],['先在厨房「开饭」','菜篮翻了，西红柿滚了一地。灶台很凉，身体很烫。那顿晚饭一直拖到半夜，两个人才光着脚煮了碗面。'])]},
    {id:'office_plaza',name:'写字楼',title:'下班打卡',scene:'office',blurb:'白天是客气的同事，下了班就不用再客气。',chapters:[
      ch('加班的夜','整层楼只剩两盏灯。{b}松了松领口，端来两杯咖啡，坐在{a}的桌角：「还要多久？我等你。」',['「再给我十分钟」','十分钟里，{b}什么也没做，只是撑着下巴看。文档上打错的字，比整个星期加起来还多。'],['「不加了」，合上电脑','电脑啪地合上。{b}伸手摘掉{a}的工牌，绕在自己手指上：「那从现在起，不谈工作。」']),
      ch('停住的电梯','电梯停在两层楼中间，广播说要等十五分钟。{b}看看监控，又看看{a}，往前走了半步，用公文包挡住了两个人的手。',['只牵手','十指扣得很紧，指腹一下一下蹭着手心。明明什么也没做，两个人出来时脸都是红的。'],['凑到耳边说今晚的计划','{b}说得一本正经，像在汇报项目，一共三点。听到第二点，{a}已经站不稳了。']),
      ch('江边公寓','打完卡，同一辆出租车。门一关，{b}把{a}按在沙发上，慢慢抽掉那条领带：「现在，听我的，还是听你的？」',['「听你的」','领带松松绕在手腕上，一扯就开，却没有人想扯开。{b}一样一样地来，每一样都先问，问到后来，{a}只会点头。'],['「轮流来」','说好轮流，后来谁也记不清轮到谁了。落地窗外灯火一层层熄灭，沙发上的衬衫皱得再也穿不去上班。'])]},
    {id:'ktv',name:'KTV',title:'点一首情歌',scene:'neon',blurb:'包间隔音很好，话筒却忘了关。',chapters:[
      ch('合唱','{b}点了一首对唱情歌，把另一只话筒塞过来。唱到「抱紧我」时，眼睛一直没有离开{a}。',['认真唱完这一首','最后一个音落下，谁都没放下话筒。{b}的呼吸从音箱里传出来，一声比一声清楚。'],['唱到那句就真的抱紧','歌还在放，没人唱了。屏幕上的字一行一行亮过去，照着两个贴在一起的影子。']),
      ch('输的人喝酒','掷骰子，输的人回答问题，或者亲一下。{b}连输三把，每次都选后面那个。',['亲额头，亲脸颊','一个比一个慢。到了第三个，{b}偏了偏头，刚好偏到嘴唇上：「哎呀，歪了。」'],['提高赌注','「输的人脱一件。」半个小时后，两个人都只剩最后一件，都不肯再掷了。']),
      ch('续场','结了账，{b}在楼下拽住{a}的袖子：「我家也有音响，要不要续场？」两个人都知道不是去唱歌。',['放一首慢歌','慢歌单曲循环了一夜。{b}在耳边轻轻地哼，后来调子全乱了，只剩下一声接一声的喘。'],['「这次我要听你唱」','{b}咬着手背不肯出声，{a}偏要听。到底还是「唱」了，高音一个接一个，隔壁敲了敲墙。'])]},
    {id:'bistro_alley',name:'小酒馆',title:'第三杯',scene:'wine',blurb:'第一杯客气，第二杯大胆，第三杯说真话。',chapters:[
      ch('吧台邻座','{b}把自己那杯推过来，杯沿印着一点唇印：「尝尝？要从这边喝。」',['从另一边喝','「这么客气？」{b}拿回杯子，慢条斯理转了半圈，偏偏对准{a}喝过的地方。'],['就着唇印喝','酒是苦的，唇印是甜的。{b}看着{a}咽下去，喉咙也跟着动了动。']),
      ch('桌布底下','店里坐满了人，两个人聊着天气。桌布底下，{b}脱了鞋，脚尖沿着{a}的小腿慢慢往上。',['面不改色继续聊','「明天……有雨。」「你声音怎么抖了？」{b}托着腮，笑得像什么都没发生。'],['伸手握住那只脚踝','{b}一口酒呛住，脸从脖子红到耳根。拇指在脚踝上揉了两圈，聊天气的人换成了{a}。']),
      ch('楼上的客房','老板递来楼上的钥匙，什么都没问。楼梯很窄，{b}走在前面，每上一级就回头看一眼。',['在楼梯上先吻一会儿','吻到第七级，两个人才想起还有房间。那一夜带着红酒的味道，又醇，又慢，后劲大得第二天还腿软。'],['把第三杯带上去','酒倒在锁骨窝里，凉得{b}缩了一下，随后是温热的唇。一瓶酒喝了整夜，真正进了杯子的，还不到一半。'])]},
    {id:'dock_billiards',name:'台球巷',title:'一杆定输赢',scene:'billiard',blurb:'老码头的灯很低，影子贴得很近。',chapters:[
      ch('教你打球','{b}俯身瞄准，回头说：「不会？我教你。」说着就从背后贴上来，握住了{a}拿杆的手。',['认真学','「放松，眼睛看球。」可是耳边的气息太近，球滚了半圈，一只也没进。'],['故意学不会','「再教一遍。」教到第五遍，{b}笑了：「你根本就会吧？」胸口贴着后背，谁也没松开。']),
      ch('赌一局','{b}擦着球杆：「我赢了，你今晚归我。你赢了，我归你。」',['让对方赢','最后一颗黑球，{a}轻轻打偏了。{b}看得清清楚楚，走过来捏住下巴：「放水？罚双倍。」'],['一杆清台','黑球落袋。{b}放下球杆，坐上桌沿，双手一摊：「愿赌服输。老板，怎么罚？」']),
      ch('码头旧船屋','{b}住在江边的船屋里，水一晃，灯也晃。门闩落下，{b}把钥匙放在{a}手心：「想走随时可以走。」{a}没有走。',['跟着水波','船一荡，人就荡进怀里。一起一伏，分不清是江水还是彼此，{b}抓着船舷，把声音都留给了江风。'],['让船晃得更厉害些','缆绳绷紧又松开，油灯晃灭了也没人去点。第二天，隔壁船的大爷问，昨晚是不是起了大浪。'])]}
  ].map(x=>Object.freeze({...x,chapters:Object.freeze(x.chapters)})));
  const NEED=[0,20,40],DAILY=3,SPARK=12,LOVE=3;
  const E=()=>window.GameEngine,M=()=>window.M3AdultMoments,T=()=>window.M3Strangers,X=()=>window.A5NightScenes;
  const word=c=>c.pair?'亲密度':c.thread?'好感':'心动';
  const place=id=>PLACES.find(x=>x.id===id);
  const fill=(t,a,b)=>t.replace(/\{([ab])\}/g,(_,k)=>k==='a'?a.name:b.name);
  const unlocked=(e,id)=>Boolean(window.N2?.selectedId?.())||(e.state.level||1)>=(window.GAME_CONFIG.SCENES[id]?.unlockLevel||1);
  const raw=(e,leadId)=>e.state.m3Affairs?.[leadId]||{};
  const used=(e,leadId)=>{const r=raw(e,leadId);return r.day===e.state.day&&Array.isArray(r.used)?r.used:[];};
  const done=(e,leadId,id)=>Number(raw(e,leadId).done?.[id])||0;
  const flingOf=(e,leadId)=>(e.state.m3Flings||[]).find(f=>f.leadId===leadId);
  // 可同行的人：伴侣在前，其次是正在邂逅的人。
  function company(e,a){
    const rows=M().pairs(e).filter(c=>[c.row.male.id,c.row.female.id].includes(a.id)).map(c=>{
      const b=c.row.male.id===a.id?c.row.female:c.row.male;
      return {key:c.id,person:b,pair:c,value:c.closeness,why:M().blocked(e,c),label:c.kind==='dating'?'交往中':'夫妻'};
    });
    const f=flingOf(e,a.id);
    if(f)rows.push({key:'fling:'+f.stranger.id,person:f.stranger,fling:f,value:f.spark,why:T().why(e,a,f.stranger),label:f.lover?'秘密情人未并入':'邂逅中'});
    for(const x of window.PrivateCompanion?.linked(e,a.id)||[])if(!rows.some(r=>r.person.id===x.person.id))
      rows.push({key:'pc:'+x.thread.id,person:x.person,thread:x.thread,value:x.value,label:'私密伴侣',
        why:T().why(e,a,x.person)||([a,x.person].some(p=>p.privateCompanionPreference===false||p.privateCompanionIntimacyPreference===false)?'有一方目前不愿意，请尊重对方的意思。':'')});
    return rows;
  }
  // 门面没有固定街坊，躲雨的客人从各条街上来。
  const strangersAt=(e,a,id)=>flingOf(e,a.id)?[]:T().strangers(e,a,id==='shop'?'':id);
  function view(e,leadId,id,key){
    const p=place(id),run=raw(e,leadId).runs?.[id],path=run?.with===key&&Array.isArray(run.path)?run.path.filter(x=>x===0||x===1).slice(0,2):[];
    return {p,path,n:path.length,chapter:p.chapters[path.length],need:NEED[path.length],today:used(e,leadId).includes(id),left:Math.max(0,DAILY-used(e,leadId).length)};
  }
  function go(e,leadId,id,key,choice){
    const a=T().leads(e).find(x=>x.id===leadId),p=place(id),c=a&&company(e,a).find(x=>x.key===key);
    if(!a||!p||!c)return {ok:false,msg:'没有找到这段剧情。'};
    if(c.why)return {ok:false,msg:c.why};
    if(!unlocked(e,id))return {ok:false,msg:'这条街还没有开放。'};
    const v=view(e,leadId,id,key),pick=v.chapter.choices[choice],b=c.person,sex=v.n===2;
    if(!pick)return {ok:false,msg:'请选择一个走向。'};
    if(v.today)return {ok:false,msg:'今天在这里已经有过一章，明天再来。'};
    if(!v.left)return {ok:false,msg:'今天到此为止，明天再继续。'};
    if(c.value<v.need)return {ok:false,msg:word(c)+'需达到 '+v.need+'。'};
    const hurt=sex?window.M386ExperienceDetails?.healthBlock?.(e,[a,b],{confirmLow:true})||'':'';if(hurt)return {ok:false,msg:hurt};
    return e.commitGameplay('relationship','streetAffair',()=>{
      const s=e.state,ph=window.PrivateHistory;
      if(sex&&!(c.pair?ph.record(e,c.pair.row):ph.recordMany(e,[a,b],c.thread?{activity:'companion'}:undefined)))throw Error('这次没有记录成功，请稍后再试。');
      const next=Math.min(100,c.value+(c.pair?LOVE:SPARK)),old=raw(e,leadId),end=v.n===2;
      if(c.pair){
        c.pair.row[c.pair.kind==='dating'?'affection':'satisfaction']=next;
        s.m3Moments={...s.m3Moments,[c.key]:{...s.m3Moments?.[c.key],scenes:X().addScene(e,c.key,p.scene)}};
      }else if(c.thread)window.PrivateCompanion.warm(e,c.thread.id,next,{intimate:sex});
      else s.m3Flings=s.m3Flings.map(f=>f.leadId===leadId?{...f,spark:next,nights:(f.nights||0)+(sex?1:0)}:f);
      s.m3Affairs={...s.m3Affairs,[leadId]:{day:s.day,used:[...used(e,leadId),id],runs:{...old.runs,[id]:{with:key,path:end?[]:[...v.path,choice]}},done:{...old.done,...(end?{[id]:done(e,leadId,id)+1}:{})}}};
      e.saveGame();
      return {ok:true,scene:p.scene,text:fill(pick.text,a,b),msg:word(c)+' +'+(next-c.value)+'（当前 '+next+'）'+(sex?' · 双方各 +1 次 · 「'+p.title+'」完成':'')};
    });
  }

  let lead='',at='',mate='',last=null;
  window.A5View?.onChange(()=>{lead=at=mate='';last=null;});
  const esc=x=>window.GameUI.escapeAttr(String(x));
  function render(body){
    const e=E(),list=T().leads(e),result=M().resultMarkup(last);
    if(!list.length){body.innerHTML='<section class="a5m-card" id="a5Affairs"><h3>街头艳遇</h3><p>需要一位愿意的成年人物。请先登记会员，或换一个人物。</p></section>';return;}
    const a=list.find(x=>x.id===lead)||list.find(x=>flingOf(e,x.id))||list[0];lead=a.id;
    const open=PLACES.filter(x=>unlocked(e,x.id)),p=open.find(x=>x.id===at)||open.find(x=>x.id===e.state.currentScene)||open[0];at=p.id;
    const mates=company(e,a),c=mates.find(x=>x.key===mate)||mates[0],found=strangersAt(e,a,p.id);mate=c?.key||'';
    const v=c&&view(e,a.id,p.id,c.key),hurt=v?.n===2&&!c.why?window.M386ExperienceDetails?.healthBlock?.(e,[a,c.person],{confirmLow:true})||'':'';
    const stop=!c?'':c.why||(v.today?'今天在这里已经有过一章，明天再来。':!v.left?'今天到此为止，明天再继续。':c.value<v.need?word(c)+'达到 '+v.need+' 才能继续（当前 '+c.value+'）。':hurt);
    const todayUsed=used(e,a.id),donePlaces=PLACES.filter(x=>done(e,a.id,x.id)>0).length,placePct=Math.round(donePlaces*100/PLACES.length);
    const nextPlace=open.find(x=>x.id!==p.id&&!todayUsed.includes(x.id)&&done(e,a.id,x.id)===0)||open.find(x=>x.id!==p.id&&!todayUsed.includes(x.id));
    const quickBar=(nextPlace||found.length)?'<div class="a5m-quickbar"><span>已走完 <strong>'+donePlaces+' / '+PLACES.length+'</strong> 处地点</span><div class="a5m-sfilters">'+
      (nextPlace?'<button type="button" class="btn-subtle" data-a5s-next-place="'+nextPlace.id+'">去'+esc(nextPlace.name)+'</button>':'')+
      (found.length?'<button type="button" class="btn-subtle" data-a5s-rand-meet>随缘搭讪</button>':'')+'</div></div>':'';
    body.innerHTML='<div class="a5m-wrap" id="a5Affairs"><section class="a5m-hero">'+
      (list.length>1?'<label class="a5m-pick">谁去<select id="a5AffairLead">'+list.map(x=>'<option value="'+esc(x.id)+'"'+(x===a?' selected':'')+'>'+esc(x.name+' · '+x.age+' 岁')+'</option>').join('')+'</select></label>':'')+
      (mates.length>1?'<label class="a5m-pick">和谁<select id="a5AffairMate">'+mates.map(x=>'<option data-m3103-person="'+esc(x.person.id)+'" value="'+esc(x.key)+'"'+(x===c?' selected':'')+'>'+esc(x.person.name+' · '+x.label)+'</option>').join('')+'</select></label>':'')+
      (c?M().banner(a,c.person,word(c),c.value,c.label+' · '+p.name):'<h3>街头艳遇</h3><p class="a5m-note">先在下面选一个地方，再认识一位在那里的人。</p>')+
      (M().pipsMarkup?M().pipsMarkup(todayUsed.length,DAILY):'')+'</section>'+result+
      '<div class="a5m-prog"><div class="a5m-prog-head"><span>街头足迹 · 已完成 '+donePlaces+' / '+PLACES.length+' 处</span><strong>'+placePct+'%</strong></div><i role="presentation"><b style="width:'+placePct+'%"></b></i></div>'+
      quickBar+
      '<article class="a5m-story is-open"><header><strong>'+esc(p.title)+'</strong><small>'+(c?'第 '+(v.n+1)+' / 3 章':esc(p.name))+'</small></header>'+
      (c?'<i class="a5n-steps" role="presentation">'+p.chapters.map((_,i)=>'<b'+(i<v.n?' class="is-on"':'')+'></b>').join('')+'</i>'+
        (stop?'<p>'+esc(p.blurb)+'</p><p class="a5n-stop">'+esc(stop)+'</p>':'<h4 class="a5n-title">'+esc(v.chapter.title)+(v.n===2?' <small>各记 1 次</small>':'')+'</h4><p>'+esc(fill(v.chapter.text,a,c.person))+'</p><div class="a5m-choices">'+
          v.chapter.choices.map((q,i)=>'<button type="button" class="btn-subtle" data-a5s-go="'+i+'">'+esc(q.label)+'</button>').join('')+'</div>'):
        '<p>'+esc(p.blurb)+'</p>')+'</article>'+
      (found.length?'<h3 class="a5n-title">'+(p.id==='shop'?'来躲雨的客人':'此刻在'+esc(p.name)+'的人')+'（'+found.length+' 位）</h3><div class="a5m-list">'+found.map(({person:q})=>'<button type="button" class="a5m-person" data-a5s-meet="'+esc(q.id)+'"><span class="a5m-face">'+portrait(q)+'</span><span><strong>'+esc(q.name)+'</strong><small>'+esc(q.age+' 岁 · '+q.job+(q.marital==='已婚'?' · 已婚':''))+'</small></span></button>').join('')+'</div>':
        c?'':'<section class="a5m-card"><p>这里暂时没有合适的成年人。换个地方，或过一个时段再来。</p></section>')+
      '<div class="a5n-places" role="group" aria-label="地点">'+PLACES.map(x=>{const ok=unlocked(e,x.id),n=done(e,a.id,x.id),step=c?view(e,a.id,x.id,c.key).n:0,went=todayUsed.includes(x.id);
        return '<button type="button" data-a5s-place="'+x.id+'" aria-pressed="'+(x===p)+'"'+(ok?'':' disabled')+'>'+X().art(x.scene)+'<strong>'+esc(x.name)+'</strong><small>'+(!ok?'街区未开放':step?'进行中 '+step+'/3':went?'今日已去':n?'完成 '+n+' 次':esc(x.title))+'</small></button>';}).join('')+'</div>'+'</div>';
    const show=out=>{last={scene:out.ok?out.scene:'',text:out.ok?out.text:out.msg||'没有保存成功，请重试。',msg:out.ok?out.msg:''};render(body);if(out.ok)window.GameUI.renderAll?.();body.querySelector('.a5m-result')?.scrollIntoView({block:'nearest'});};
    const on=(q,fn)=>body.querySelectorAll(q).forEach(b=>b.onclick=()=>fn(b));
    const pick=(q,fn)=>{const x=body.querySelector(q);if(x)x.onchange=()=>{fn(x.value);last=null;render(body);};};
    pick('#a5AffairLead',v=>{lead=v;mate='';});pick('#a5AffairMate',v=>{mate=v;});
    on('[data-a5s-place]',b=>{at=b.dataset.a5sPlace;last=null;render(body);body.querySelector('.a5m-story')?.scrollIntoView({block:'nearest'});});
    on('[data-a5s-next-place]',b=>{at=b.dataset.a5sNextPlace;last=null;render(body);body.querySelector('.a5m-story')?.scrollIntoView({block:'nearest'});});
    on('[data-a5s-rand-meet]',()=>{if(found.length){const q=found[Math.floor(Math.random()*found.length)].person;const out=T().meet(e,a.id,q.id,p.id==='shop'?'':p.id);if(out.ok)mate='fling:'+q.id;show(out);}});
    on('[data-a5s-go]',b=>show(go(e,a.id,p.id,mate,Number(b.dataset.a5sGo))));
    on('[data-a5s-meet]',b=>{const out=T().meet(e,a.id,b.dataset.a5sMeet,p.id==='shop'?'':p.id);if(out.ok)mate='fling:'+b.dataset.a5sMeet;show(out);});
  }
  const portrait=p=>{try{return window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true});}catch{return '';}};
  function open(id=''){at=place(id)?id:'';last=null;M().open('street');}
  window.A5StreetAffairs=Object.freeze({PLACES,word,unlocked,company,strangersAt,view,go,render,open,has:id=>Boolean(place(id))});
})();
