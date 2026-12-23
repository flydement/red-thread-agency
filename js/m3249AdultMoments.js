'use strict';
// 夜话 (M3.249)：成年情侣与夫妻的亲密互动和剧情。文字点到为止，关灯即收。
// 只对双方都满 18 岁、都愿意、且已开启成人剧情的伴侣开放；不收费、不消耗随机数。
(()=>{
  const ACTIONS=Object.freeze([
    {id:'dance',name:'关灯慢舞',need:30,gain:2,text:'{a}把灯调暗，只留一首老歌。{b}的手搭上来，两个人慢慢地晃，谁也没踩准拍子，也谁都不想先停。'},
    {id:'wine',name:'对饮夜聊',need:40,gain:2,text:'一瓶酒喝到见底，{b}托着下巴看过来，眼尾微红。{a}忘了刚才说到哪儿，只记得那一眼。'},
    {id:'massage',name:'肩颈按摩',need:50,gain:3,text:'{a}的掌心贴着{b}的后颈，一点点揉开绷了一天的劲儿。{b}轻轻叹了口气，往后靠进怀里。'},
    {id:'kiss',name:'深吻',need:60,gain:3,text:'话说到一半就停了。{a}低头靠近，{b}没有躲，反而拽住了衣领。窗外的车声远了很久。'},
    {id:'bath',name:'温泉夜浴',need:70,gain:4,text:'水汽漫上来，灯影在水面碎成一片。{b}隔着雾气伸出手，{a}握住，顺势把人带到身边。'},
    {id:'night',name:'相拥过夜',need:80,gain:5,text:'{b}在门口回过头：「今晚别走了。」{a}关上门，灯灭了。第二天早上，两个人都起晚了。'}
  ].map(Object.freeze));
  const story=(id,title,need,text,choices,who='')=>Object.freeze({id,title,need,text,choices:Object.freeze(choices.map(Object.freeze)),who});
  const STORIES=Object.freeze([
    story('rain','末班车之后',35,'大雨截停了末班车，{a}和{b}挤在一把伞下，肩膀早就湿透。旅馆的灯牌在街对面一闪一闪。',[
      {label:'去躲雨，开两间房',gain:3,text:'两间房隔着一面墙。半夜{b}轻轻敲了三下，{a}也敲了三下。谁都没过去，谁都没睡着。'},
      {label:'撑着伞慢慢走回去',gain:3,text:'走到家时雨已经停了，伞却一直没收。{b}踮脚替{a}擦掉脸上的水，指尖停得久了一点。'}]),
    story('shirt','借来的衬衫',50,'一杯茶全洒在{b}身上。{a}翻出自己的衬衫递过去，等门再打开，袖口长出一截，{a}忽然不知道该看哪儿。',[
      {label:'替对方挽好袖子',gain:4,text:'袖子挽得很慢，一圈，又一圈。「好了。」{a}说完却没松手，{b}也没有提醒。'},
      {label:'嘴硬说一句「还行」',gain:3,text:'「只是还行？」{b}走近一步。{a}败下阵来，从耳朵红到脖子。衬衫后来再没还回来。'}]),
    story('blackout','停电的晚上',60,'整条街忽然黑了。{b}摸索着去找蜡烛，却先摸到了{a}的手。黑暗里，两个人的呼吸都清楚得过分。',[
      {label:'点上蜡烛说心里话',gain:4,text:'烛光很小，刚好照见两张脸。那些白天说不出口的想念，一句一句全说了。'},
      {label:'别点灯，就这样待着',gain:4,text:'来电的时候，没有人去开灯。街坊只听见那扇窗里传来一声很轻的笑。'}]),
    story('trip','山顶民宿',70,'老板抱歉地说只剩一间大床房。{a}看看{b}，{b}看看窗外的星星，嘴角先弯了。',[
      {label:'「那就住下吧」',gain:5,text:'星星看了一半，窗帘就拉上了。退房时老板问睡得好不好，两个人同时咳了一声。'},
      {label:'裹一床被子看星星',gain:4,text:'山风很凉，被子底下很暖。{b}数到第四十七颗就靠着{a}睡着了，{a}一夜没舍得动。'}]),
    story('promise','清晨的钥匙',85,'天刚亮，{b}枕着{a}的手臂，把一把钥匙放进那只掌心：「以后别敲门了。」',[
      {label:'把钥匙收进贴身口袋',gain:5,text:'{a}没说话，只把人搂紧了些。早饭凉了两回，才终于有人想起来吃。'},
      {label:'交换自己的那一把',gain:5,text:'两把钥匙串在同一个扣上，叮的一声。{b}笑着说，这下谁也跑不掉了。'}]),
    story('meng','打烊以后',45,'小酒馆打了烊，孟书仪反锁上门，只留吧台一盏灯：「最后一杯不在酒单上，要不要试？」{p}坐了下来。',[
      {label:'问这杯叫什么',gain:5,text:'「叫明天见。」孟书仪俯身过来，长发扫过{p}的手背，「喝了，可就得天天来。」'},
      {label:'绕进吧台替对方调一杯',gain:5,text:'吧台很窄，转身就会碰到。孟书仪就着{p}的手尝了一口：「太甜了。不过，我喜欢。」'}],'c_mengshuyi'),
    story('xu','只唱给一个人',45,'散场后的舞台上，许兆林抱着吉他，朝{p}招了招手：「有首歌没写完，差最后一句。」',[
      {label:'坐到旁边听',gain:5,text:'唱到最后，许兆林停下来，额头轻轻抵着{p}的：「现在有了。」那一句始终没有唱出声。'},
      {label:'帮忙想最后一句',gain:5,text:'{p}凑到耳边说了几个字。许兆林弹错了一个和弦，红着脸说，就用这句。'}],'c_xuzhaolin'),
    story('he','暗房红灯',45,'暗房里只亮着红灯，相纸上慢慢显出{p}的侧脸，一张，又一张。何明轩轻声说：「被你发现了。」',[
      {label:'问到底拍了多少张',gain:5,text:'「从认识那天起，每天一张。」红光里，何明轩的影子慢慢和{p}的叠在了一起。'},
      {label:'拿起相机反拍一张',gain:5,text:'快门响时两个人离得太近，照片全糊了。何明轩却说，这是他最好的一张。'}],'c_hemingxuan'),
    story('lu','十指沾泥',45,'拉坯机缓缓转着，陆清禾从身后环过来，带着{p}的手往上提：「别急，跟着我。」',[
      {label:'顺着对方的力道',gain:5,text:'泥坯越长越高，两双手早就分不清是谁的。杯子最后歪了，陆清禾说，歪的才舍不得卖。'},
      {label:'故意弄歪它',gain:5,text:'陆清禾识破了，用沾泥的指尖点了点{p}的鼻尖：「想多学一会儿，可以直说。」'}],'c_luqinghe'),
    story('jiang','凌晨四点的蒸汽',45,'天还没亮，铺子里全是白茫茫的蒸汽。江曼青挽着袖子揉面，回头冲{p}一笑：「站那么远做什么，怕我吃了你？」',[
      {label:'过去帮忙系围裙',gain:5,text:'带子绕过腰，打了个很慢的结。江曼青低声说：「系这么紧，是不打算让我跑了？」'},
      {label:'替对方擦掉脸上的面粉',gain:5,text:'面粉没擦净，{p}的手却被按住了。第一笼包子蒸过了头，那天开门晚了一刻钟。'}],'c_jiangmanqing'),
    story('duan','岸边的外套',45,'夜里收了队，段洪波把外套披到{p}肩上，衣服还带着体温：「江风凉，靠过来点。」',[
      {label:'靠到肩上',gain:5,text:'段洪波救过那么多人，这会儿却紧张得坐得笔直。过了很久，手才轻轻落在{p}腰侧。'},
      {label:'把外套分一半回去',gain:5,text:'一件外套裹住两个人。段洪波低笑：「这样我今晚更不想回去了。」'}],'c_duanhongbo')
  ]);
  const DAILY=2,fill=(t,v)=>t.replace(/\{([abp])\}/g,(_,k)=>v[k]);
  const E=()=>window.GameEngine;
  const enabled=e=>Boolean(window.HouseholdRelations?.adults(e));
  const clamp=n=>Math.max(0,Math.min(100,Math.round(Number(n)||0)));

  function pairs(e){
    const s=e.state,actor=window.N2?.selectedId?.()||'';
    const rows=[...(s.dating||[]).map(row=>({row,kind:'dating'})),
      ...(s.marriages||[]).filter(m=>!e.isMarriageArchived(m)).map(row=>({row,kind:'marriage'}))];
    return rows.filter(({row})=>row?.id&&row.male?.age>=18&&row.female?.age>=18&&(!actor||[row.male.id,row.female.id].includes(actor)))
      .map(({row,kind})=>({row,kind,id:kind+':'+row.id,
        closeness:clamp(kind==='dating'?row.affection??60:row.satisfaction??60)}));
  }
  function blocked(e,c){
    const {row,kind}=c,people=[row.male,row.female];
    if(!enabled(e))return '尚未开启成人剧情。';
    if(!people.every(p=>p?.age>=18))return '双方须年满 18 岁。';
    if(window.FamilyLife?.related(e,row.male.id,row.female.id))return '存在亲缘限制，不能进行亲密互动。';
    if(row.forced)return '受压婚姻不能进行亲密互动。';
    if(people.some(p=>window.TodayPressure?.blocked?.(e,p)??p.countyHouseholdPressure))return '有一方仍受外部压力，今天不合适。';
    if(people.some(p=>p.privateDailyIntimacyPreference===false||p.n2RelationshipPreference===false)||
      Object.values(row.spouseIntimacyPrefs||{}).includes('no'))return '有一方目前不愿意，请尊重对方的意思。';
    const until=kind==='marriage'?window.M3PartnerInvites?.spaceUntil?.(row,e.state.day):0;
    return until?'双方约定的留白期到第 '+until+' 天。':'';
  }
  const record=(e,id)=>{
    const r=e.state.m3Moments?.[id];
    return {done:Array.isArray(r?.done)?r.done:[],used:r?.day===e.state.day&&Array.isArray(r?.used)?r.used:[],count:Number(r?.count)||0};
  };
  const storiesFor=c=>STORIES.filter(x=>!x.who||[c.row.male.id,c.row.female.id].includes(x.who));
  const names=(c,x)=>({a:c.row.male.name,b:c.row.female.name,p:x?.who===c.row.male.id?c.row.female.name:c.row.male.name});

  // 每对每天 2 次；同一互动当天不重复，每章剧情只能走一遍。
  function perform(e,pairId,kind,key,choice=0){
    const c=pairs(e).find(x=>x.id===pairId);
    if(!c)return {ok:false,msg:'没有找到这对成年伴侣。'};
    const why=blocked(e,c);if(why)return {ok:false,msg:why};
    const r=record(e,pairId);
    const item=kind==='story'?storiesFor(c).find(x=>x.id===key):ACTIONS.find(x=>x.id===key);
    const pick=kind==='story'?item?.choices[choice]:item;
    if(!item||!pick)return {ok:false,msg:'没有找到这项内容。'};
    if(c.closeness<item.need)return {ok:false,msg:'两人还没到这一步，亲密度需达到 '+item.need+'。'};
    if(kind==='story'?r.done.includes(key):r.used.includes(key))return {ok:false,msg:kind==='story'?'这一章已经发生过了。':'今天已经有过了，明天再来。'};
    if(r.used.length>=DAILY)return {ok:false,msg:'今晚到此为止，明天再继续。'};
    return e.commitGameplay('relationship','adultMoment',()=>{
      const s=e.state,field=c.kind==='dating'?'affection':'satisfaction',next=clamp(c.closeness+pick.gain),gain=next-c.closeness;
      c.row[field]=next;
      s.m3Moments={...s.m3Moments,[pairId]:{day:s.day,used:[...r.used,key],done:kind==='story'?[...r.done,key]:r.done,count:r.count+1}};
      e.saveGame();
      return {ok:true,gain,text:fill(pick.text,names(c,item)),
        msg:(c.kind==='dating'?'感情度':'满意度')+' +'+gain+'（当前 '+next+'）'};
    });
  }

  let selected='',last=null;
  function render(body){
    const e=E(),ui=window.GameUI,esc=x=>ui.escapeAttr(String(x)),list=pairs(e);
    if(!enabled(e)){
      body.innerHTML='<section class="m3df-card" id="m3249Moments"><h3>夜话</h3><p>成年情侣与夫妻的暧昧剧情和亲密互动，仅限 18 岁以上、双方都愿意的伴侣。</p><button type="button" class="btn-jade" id="m3249Enable">我已成年，开启成人剧情</button></section>';
      body.querySelector('#m3249Enable').onclick=()=>{window.CountyChronicle.setAdults(e,true);render(body);};
      return;
    }
    if(!list.length){
      body.innerHTML='<section class="m3df-card" id="m3249Moments"><h3>夜话</h3><p>还没有交往中或已婚的成年伴侣。先牵成一对，再来看看他们的夜晚。</p></section>';
      return;
    }
    const c=list.find(x=>x.id===selected)||list[0];selected=c.id;
    const r=record(e,c.id),why=blocked(e,c),left=Math.max(0,DAILY-r.used.length),v=names(c);
    const off=(need,used)=>why||left<1||used||c.closeness<need?' disabled':'';
    const note=(need,used,done)=>done?'已发生':used?'今天已有过':c.closeness<need?'亲密度 '+need+' 解锁':'';
    const result=last&&last.id===c.id?'<div class="m3249-result" role="status"><p>'+esc(last.text)+'</p>'+(last.msg?'<small>'+esc(last.msg)+'</small>':'')+'</div>':'';
    body.innerHTML='<div class="m3df-wrap" id="m3249Moments"><section class="m3df-card m3df-slip"><div class="m3df-head"><h3>夜话</h3><span class="m3df-seal">今晚还可 '+left+' 次</span></div>'+
      '<label>选择伴侣 <select id="m3249Pair">'+list.map(x=>'<option value="'+esc(x.id)+'"'+(x===c?' selected':'')+'>'+esc(x.row.male.name+' × '+x.row.female.name+(x.kind==='dating'?' · 交往中':' · 夫妻'))+'</option>').join('')+'</select></label>'+
      '<p>'+esc(v.a)+'与'+esc(v.b)+' · 亲密度 '+c.closeness+'</p>'+(why?'<p class="m3249-why">'+esc(why)+'</p>':'')+result+'</section>'+
      '<section class="m3df-card"><h3>亲密互动</h3><div class="m3249-actions">'+ACTIONS.map(x=>{const u=r.used.includes(x.id),n=note(x.need,u);
        return '<button type="button" class="btn-subtle" data-m3249-act="'+x.id+'"'+off(x.need,u)+'>'+esc(x.name)+'<small>'+esc(n||'+'+x.gain)+'</small></button>';}).join('')+'</div></section>'+
      '<section class="m3df-card"><h3>成人剧情 · '+storiesFor(c).filter(x=>r.done.includes(x.id)).length+' / '+storiesFor(c).length+'</h3>'+storiesFor(c).map(x=>{
        const done=r.done.includes(x.id),n=note(x.need,false,done),open=!done&&c.closeness>=x.need;
        return '<article class="m3249-story"><div class="m3df-head"><strong>'+esc(x.title)+(x.who?' · 专属':'')+'</strong>'+(n?'<small>'+esc(n)+'</small>':'')+'</div>'+
          (open?'<p>'+esc(fill(x.text,names(c,x)))+'</p><div class="m3249-choices">'+x.choices.map((q,i)=>'<button type="button" class="btn-subtle" data-m3249-story="'+x.id+'" data-choice="'+i+'"'+off(x.need,done)+'>'+esc(q.label)+'</button>').join('')+'</div>':'')+'</article>';
      }).join('')+'</section></div>';
    const run=(kind,key,choice)=>{
      const out=perform(e,c.id,kind,key,choice);
      last={id:c.id,text:out.ok?out.text:out.msg||'没有保存成功，请重试。',msg:out.ok?out.msg:''};
      render(body);if(out.ok)ui.renderAll?.();
      body.querySelector('.m3249-result')?.scrollIntoView({block:'nearest'});
    };
    body.querySelector('#m3249Pair').onchange=ev=>{selected=ev.target.value;last=null;render(body);};
    body.querySelectorAll('[data-m3249-act]').forEach(b=>b.onclick=()=>run('action',b.dataset.m3249Act));
    body.querySelectorAll('[data-m3249-story]').forEach(b=>b.onclick=()=>run('story',b.dataset.m3249Story,Number(b.dataset.choice)));
  }
  window.M3AdultMoments=Object.freeze({ACTIONS,STORIES,pairs,blocked,perform,render});
})();
