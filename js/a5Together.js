'use strict';
// A5.53 我们的日子：现任伴侣的专属约会、纪念日和相册。
// 年龄、关系、意愿一律沿用 M3PartnerInvites 的判断；不含亲密内容，不计亲密次数。
(() => {
  const N=()=>window.N2,E=()=>window.GameEngine,fail=msg=>({ok:false,msg}),GAP=3,WINDOW=2,ALBUM=20;
  const tones={warm:'体贴',lively:'俏皮',steady:'踏实'};
  const likes=p=>['romantic','gentle','insecure','mama'].includes(p.mainTrait)?'warm':['fiery','generous','narcissist','flirtatious','snob'].includes(p.mainTrait)?'lively':'steady';
  const beat=(text,...choices)=>({text,choices});
  // choices: [选项, 语气, 合心意的反应, 普通反应]
  const DATES=[
    {id:'umbrella',name:'一把伞的路',need:0,cost:0,energy:5,keep:'一张被雨打湿的公交票',beats:[
      beat('刚出门就下起了雨，两个人只有一把伞。{p}看着雨帘笑：「怎么走？」',['把伞往{p}那边偏','warm','{p}伸手把伞扶正：「你的肩膀都湿了，傻不傻。」','{p}往你身边靠了靠。'],['数三声，一起跑到对面屋檐','lively','{p}笑得直不起腰：「再来一次！」','{p}跟着跑了起来，鞋面溅满了水。'],['先去小卖部再买一把','steady','「还是你想得周到。」{p}挑了一把蓝色的。','{p}点点头，挽着你往小卖部走。']),
      beat('雨小了，路边只剩水滴声。{p}忽然问：「你还记得第一次见我，在想什么吗？」',['「在想怎么能再见你一面」','warm','{p}低下头，耳朵红了好一会儿。','{p}轻轻碰了碰你的手。'],['「在想这个人怎么这么能说」','lively','{p}笑着推了你一下：「明明是你话多！」','{p}哼了一声，嘴角却翘着。'],['「在想，这个人应该很可靠」','steady','{p}认真地看着你：「我也是这么想的。」','{p}想了想，把你的手握紧了些。'])]},
    {id:'photo',name:'老照相馆',need:30,cost:60,energy:5,keep:'两张印着花边的合影',beats:[
      beat('照相馆的老师傅搬出一箱旧道具：「两位想拍什么样的？」',['让{p}来挑，你负责配合','warm','{p}挑了很久，最后选了两件颜色相近的外套。','{p}随手拿了一顶帽子戴在你头上。'],['戴上最夸张的假胡子','lively','{p}笑到老师傅喊了三次「别动」。','{p}忍着笑，还是陪你戴上了。'],['拍一张端端正正的','steady','{p}理了理你的衣领：「这张要摆在桌上。」','{p}坐直了身子，手却悄悄牵着你。']),
      beat('冲洗要等一刻钟。墙上贴满了几十年前的合影，{p}停在其中一张前面。',['「以后我们也每年来拍一张」','warm','「说好了，一年都不能少。」{p}伸出小指。','{p}看着那张老照片，点了点头。'],['给照片里的人编一段故事','lively','你们编得越来越离谱，老师傅都听笑了。','{p}补了一句结尾，居然还挺像样。'],['问问老师傅他们后来怎么样了','steady','「五十年了，前天还一起来取照片。」{p}听完没说话，握紧了你的手。','老师傅讲了很久，{p}听得很认真。'])]},
    {id:'cook',name:'一起做顿饭',need:45,cost:40,energy:8,keep:'一张沾着酱油的菜谱',beats:[
      beat('菜买多了，厨房小得转不开身。{p}系上围裙：「今天谁掌勺？」',['你来，让{p}坐着尝味道','warm','{p}尝了一口，又尝了一口：「这道留给我。」','{p}坐不住，还是过来帮你剥蒜。'],['猜拳，输的人切洋葱','lively','{p}输了，流着泪笑：「三局两胜！」','{p}赢了，得意地递给你菜刀。'],['分好工，一人两道菜','steady','四道菜同时出锅，{p}和你击了个掌。','{p}照着菜谱，一步也没错。']),
      beat('鱼煎糊了一面。{p}翻过来看了看，又看了看你。',['「糊的那面我吃」','warm','{p}夹走了一半：「那就一人一半。」','{p}笑着叹气，还是给你夹了好的那块。'],['给它取个菜名：「半江瑟瑟半江红」','lively','{p}笑得筷子都掉了，说要写进菜谱。','{p}摇着头，把盘子端上了桌。'],['记下来，下次火小一点','steady','{p}真的拿笔写上了：「第一次，火太大。」','「下次一定行。」{p}说。'])]},
    {id:'ferry',name:'末班渡船',need:60,cost:30,energy:8,keep:'一枚旧渡船的船票',beats:[
      beat('末班船上只有你们两个。江风有点凉，对岸的灯一盏一盏往后退。',['把外套披在{p}肩上','warm','{p}把你也拉进外套里：「这样就都不冷了。」','{p}拢了拢衣领，靠近了些。'],['跟船老大学掌舵','lively','船在江心画了个弯，{p}笑得抓住了你的胳膊。','船老大摆摆手，{p}在一旁偷笑。'],['坐下来，安静地看灯','steady','谁也没说话。{p}把头靠在你肩上，直到靠岸。','{p}陪你坐着，慢慢数对岸的灯。']),
      beat('快靠岸时，{p}说：「有件事我一直没跟你说，我其实很怕有一天我们没话讲。」',['「没话讲的时候，我也想待在你旁边」','warm','{p}很久没出声，只是把你的手握得很紧。','{p}笑了笑，眼睛有点亮。'],['「那我从今天开始攒笑话」','lively','{p}破涕为笑：「先讲一个，我看看质量。」','{p}被逗笑了，说那得攒够一箱。'],['「那就每周留一个晚上，说说话」','steady','「好，就定在周三。」{p}说得很认真。','{p}想了想：「可以，先试一个月。」'])]},
    {id:'home',name:'见见家里人',need:70,cost:120,energy:10,keep:'长辈塞过来的一包桂花糖',beats:[
      beat('提着水果站在长辈家门口，{p}小声说：「我比上次考试还紧张。」',['「有我在，慢慢来」','warm','{p}深吸一口气，牵着你敲了门。','{p}点点头，手心里都是汗。'],['「紧张就捏我一下」','lively','整顿饭你被捏了七次，{p}全程都在笑。','{p}真的捏了一下，然后笑了。'],['再过一遍长辈的称呼和忌口','steady','{p}一个都没叫错，长辈夸了好几次细心。','{p}默念了两遍，心里踏实多了。']),
      beat('饭后，长辈拉着你们问：「以后怎么打算？」',['「先把{p}照顾好」','warm','{p}在桌子底下悄悄握住了你的手。','长辈笑着又给{p}添了碗汤。'],['「打算常来蹭饭」','lively','一屋子人都笑了，{p}笑得最大声。','长辈笑着说，那下回多做两个菜。'],['把两个人商量过的打算说清楚','steady','{p}接着你的话往下说，一句都没有冲突。','长辈听完，放心地点了点头。'])]},
    {id:'letter',name:'写给十年后',need:80,cost:20,energy:5,keep:'一只封好的信封，写着十年后拆',beats:[
      beat('书店有个角落可以寄信给十年后。{p}拿着笔，半天没落下。',['先写一句「谢谢你陪我」','warm','{p}看见了，低头写了很久很久。','{p}抿着嘴，也写下了第一句。'],['画两个满头白发的小人','lively','{p}在旁边加了一只猫：「到时候一定要养。」','{p}笑着说，画得一点都不像。'],['列出十年里想一起做的十件事','steady','你们写到第十四件，{p}说一张纸不够。','{p}认真地划掉两件，又添了三件。']),
      beat('信封要写收件人。{p}问你：「写谁的名字？」',['两个人的名字，写在一起','warm','{p}写得很慢，最后一笔落得很稳。','{p}把笔递给你，让你写后一半。'],['「致：那两个还在斗嘴的人」','lively','{p}笑着写上了，还画了个感叹号。','{p}说，那肯定寄得到。'],['「写现在的地址，我们不搬」','steady','{p}抬头看了你一眼，慢慢笑了。','{p}点点头，一笔一画写好了地址。'])]}
  ];
  const WAYS={cook:{name:'亲手做一桌菜',cost:0,energy:10,gain:3,line:'{p}一进门就闻到了香味，愣了一下，然后笑了：「你记得。」'},
    dinner:{name:'订一桌晚饭',cost:200,energy:3,gain:3,line:'靠窗的位子，两杯热茶。{p}说：「明年还坐这儿。」'},
    note:{name:'写一封短信',cost:0,energy:2,gain:2,line:'{p}把信读了两遍，折好，夹进了随身的本子。'}};
  const fill=(t,p)=>t.replaceAll('{p}',p.name);
  const view=()=>{const c=window.M3PartnerInvites?.view();return c||null;};
  const field=c=>c.married?'satisfaction':'affection',value=c=>Math.max(0,Math.min(100,Number(c.pair[field(c)])||0));
  const read=c=>{const r=c.pair.a5Together;return r&&typeof r==='object'&&!Array.isArray(r)?r:{};};
  const doneMap=c=>{const d=read(c).dates;return d&&typeof d==='object'&&!Array.isArray(d)?d:{};};
  const album=c=>(Array.isArray(read(c).album)?read(c).album:[]).filter(r=>r&&typeof r.text==='string').slice(0,ALBUM);
  function blocked(c){
    if(!c)return '须满 18 岁、开启成人剧情，并有现任伴侣。';
    return window.A5Trip?.block(c.own.id)||(window.A5Trip?.away(c.other.id)?'对方正在外地旅行。':'')||c.reasons.outing||([c.own,c.other].some(p=>p.n2OutingPreference===false)?'有一方目前不想出门约会。':'')||
      ([c.own,c.other].some(p=>N().isNearDeath?.(p.id))?'有人目前身体不适，先好好休息。':'')||window.A5Memory?.block(c.other.id)||'';
  }
  // 起始日只从已有的登记日期读取；认不出格式就不显示纪念日。
  function since(c){
    const m=/^第(\d+)年 (\d+)月(\d+)日/.exec(String((c.married?c.pair.marriedDate:c.pair.startedDate)||''));
    return m?{y:+m[1],m:+m[2],d:+m[3]}:null;
  }
  function anniversary(c){
    const from=since(c),s=E().state;if(!from)return null;
    let months=(s.year-from.y)*12+s.month-from.m,left=from.d-s.dayOfMonth;
    if(left<-WINDOW){months++;left+=30;}
    else if(left>30-WINDOW-1){months--;left-=30;}
    if(months<1){left+=30*(1-months);months=1;}
    const open=left<=0&&left>=-WINDOW,key=(c.married?'m':'d')+c.pair.id+':'+months;
    const label=months%12===0?(c.married?'结婚':'在一起')+' '+months/12+' 周年':(c.married?'结婚':'在一起')+' '+months+' 个月';
    return {months,left,open,key,label,year:months%12===0,done:read(c).marked===key};
  }
  const dateBlock=(c,d)=>blocked(c)||(value(c)<d.need?(c.married?'满意度':'好感度')+' '+d.need+' 解锁':'')||
    (Number.isSafeInteger(read(c).day)&&c.day-read(c).day<GAP&&c.day>=read(c).day?'第 '+(read(c).day+GAP)+' 天可以再约。':'');
  function costBlock(c,x){
    if(x.energy&&N().getEnergy(c.own.id)<=x.energy)return '精力不足，需要多于 '+x.energy+' 点。';
    return N().balance()<x.cost?'当前钱包余额不足 ¥'+x.cost+'。':'';
  }
  function settle(c,x,gain,row,extra){
    if(x.cost&&!N().pay(x.cost,c.own.id,{ledger:'gift'}))return fail('当前钱包余额不足 ¥'+x.cost+'，未扣费。');
    if(x.energy)N().setEnergy(c.own.id,N().getEnergy(c.own.id)-x.energy);
    const before=value(c),f=field(c);c.pair[f]=Math.min(100,before+gain);
    c.pair.a5Together={...read(c),...extra,album:[{day:c.day,...row},...album(c)].slice(0,ALBUM)};
    window.A5Memory?.note(c.other.id,'date');
    return {ok:true,gain:c.pair[f]-before};
  }
  function goDate(id,picks){
    const c=view(),d=DATES.find(x=>x.id===id);
    if(!d||!Array.isArray(picks)||picks.length!==d.beats.length||picks.some((n,i)=>!d.beats[i].choices[n]))return fail('这场约会没有走完。');
    const no=dateBlock(c,d)||costBlock(c,d);if(no)return fail(no);
    return window.M3VenueInvites.saveAction(E(),()=>{
      const fit=picks.filter((n,i)=>d.beats[i].choices[n][1]===likes(c.other)).length,first=!doneMap(c)[id];
      const out=settle(c,d,(first?2:1)+fit,{kind:'date',text:d.name,keep:d.keep},{day:c.day,dates:{...doneMap(c),[id]:c.day}});
      return out.ok?{...out,fit,msg:(c.married?'满意度':'好感度')+' +'+out.gain+(first?' · 留下纪念：'+d.keep:'')}:out;
    });
  }
  function celebrate(way){
    const c=view(),w=Object.hasOwn(WAYS,way)&&WAYS[way],no=blocked(c);if(!w)return fail('请选择一种过法。');if(no)return fail(no);
    const a=anniversary(c);if(!a?.open)return fail('还没到纪念日。');if(a.done)return fail('这个纪念日已经过了。');
    const short=costBlock(c,w);if(short)return fail(short);
    return window.M3VenueInvites.saveAction(E(),()=>{
      const out=settle(c,w,w.gain+(a.year?3:0),{kind:'mark',text:a.label,keep:w.name},{marked:a.key});
      return out.ok?{...out,line:fill(w.line,c.other),msg:a.label+' · '+(c.married?'满意度':'好感度')+' +'+out.gain}:out;
    });
  }
  function due(){const c=view(),a=c&&!blocked(c)&&anniversary(c);return a&&a.open&&!a.done?{name:c.other.name,label:a.label,last:a.left===-WINDOW}:null;}
  function summary(){
    const c=view();if(!c)return '';const a=anniversary(c);
    return a?.open&&!a.done?'今天可以过纪念日':'已约会 '+Object.keys(doneMap(c)).filter(id=>DATES.some(d=>d.id===id)).length+' / '+DATES.length;
  }
  const available=()=>Boolean(view());
  // 每场约会一幅自己的画，和地点对得上；动画沿用夜话场景画的样式。
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const pic=(id,label,top,low,body)=>'<svg class="a5n-art" data-tg-art="'+id+'" viewBox="0 0 320 150" role="img" aria-label="'+label+'" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="a5t-'+id+'" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient></defs><rect width="320" height="150" fill="url(#a5t-'+id+')"/>'+body+'</svg>';
  let cast=['M','F'];
  const figure=(g,x,c)=>'<g transform="translate('+x+' 0)">'+(g==='F'?'<circle cy="-44" r="7.5" fill="#f0c6a4"/><path d="M-8-44q0-10 8-10t8 10v10H5v-10q-5-4-10 0v10h-3z" fill="#3a1f18"/><path d="M-10 0l3-26q1-9 7-9t7 9l3 26z" fill="'+c+'"/>':
    '<circle cy="-46" r="8" fill="#e9b995"/><path d="M-8-47q0-9 8-9t8 9q-8-4-16 0z" fill="#2c1a12"/><path d="M-10 0v-28q0-9 10-9t10 9v28z" fill="'+c+'"/>')+'</g>';
  const pair=(x,y,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+figure(cast[0],-10,'#3f5a7a')+figure(cast[1],10,'#b8464c')+'</g>';
  const PICS={
    umbrella:()=>pic('umbrella','雨天的街上，两个人共撑一把伞','#8fa3b3','#c9d0cf','<path d="M0 40h70v80H0zM250 34h70v86h-70z" fill="#7d6a5c"/><path d="M0 52h76l-8 14H0zM244 48h76v14h-68z" fill="#a3303d"/><rect x="14" y="74" width="34" height="26" fill="#ffe0a3"/><rect x="270" y="70" width="34" height="26" fill="#ffe0a3"/><rect y="120" width="320" height="30" fill="#6c7376"/><ellipse cx="160" cy="138" rx="60" ry="5" fill="#8d979b"/>'+pair(160,134)+'<path d="M160 134V74" stroke="#4a2b22" stroke-width="2.5"/><path d="M116 80q44-50 88 0q-11-7-22 0q-11-7-22 0q-11-7-22 0q-11-7-22 0z" fill="#d9a63a"/>'+many(24,i=>'<path class="a5n-rain" style="animation-delay:-'+(i*.31%1.6).toFixed(2)+'s" d="M'+(i*53+9)%320+' '+(i*31)%110+'l-3 14" stroke="#eef4f7" stroke-width="1.6"/>')),
    photo:()=>pic('photo','老照相馆里，两个人坐在幕布前合影','#5b3a2c','#2c1a12','<rect x="86" y="12" width="148" height="112" fill="#c9b58c"/><path d="M86 12h148v8H86z" fill="#8d5a40"/><path d="M86 92q36-20 74-6t74-8v46H86z" fill="#9fae86"/><rect y="124" width="320" height="26" fill="#7b4a30"/>'+pair(160,126,1.15)+'<g fill="#1b0f0b"><rect x="22" y="52" width="38" height="28" rx="3"/><path d="M60 60h12v12H60z"/><path d="M40 80l-16 58M42 80l14 58M41 80v58" stroke="#1b0f0b" stroke-width="3"/></g><circle class="a5n-flicker" cx="280" cy="44" r="30" fill="#ffe7b0" opacity=".5"/><path d="M266 34h28l6 20h-40z" fill="#f3dfc0"/><path d="M280 54v84" stroke="#1b0f0b" stroke-width="3"/>'),
    cook:()=>pic('cook','小厨房里，两个人在灶台前做饭','#f1d9b0','#e2b98a','<rect x="214" y="16" width="70" height="52" fill="#bcd9e2" stroke="#8d5a40" stroke-width="5"/><path d="M249 16v52M214 42h70" stroke="#8d5a40" stroke-width="3"/><path d="M20 30h84" stroke="#8d5a40" stroke-width="4"/>'+[[30,'#3f7d6b'],[54,'#a3303d'],[78,'#d9a63a']].map(([x,c])=>'<path d="M'+x+' 30v10h-6v14h18V40h-6V30z" fill="'+c+'"/>').join('')+pair(168,118,1.15)+'<rect y="104" width="320" height="46" fill="#a8714e"/><rect y="100" width="320" height="8" fill="#e9dcc4"/><path d="M52 84h58q-2 18-29 18t-29-18z" fill="#33302f"/><path d="M108 86l26-6" stroke="#33302f" stroke-width="5"/>'+many(4,i=>'<circle class="a5n-steam" style="animation-delay:-'+i*1.1+'s" cx="'+(66+i*10)+'" cy="76" r="6" fill="#fff" opacity=".7"/>')+'<ellipse cx="250" cy="98" rx="26" ry="5" fill="#fff"/><path d="M232 96q16-12 32 0l8-5v9l-8-3q-16 9-32-1z" fill="#d98046"/>'),
    ferry:()=>pic('ferry','夜里江面上，一艘亮着灯的渡船慢慢开着','#141d3d','#3a4a78',many(26,i=>'<circle class="a5n-twinkle" style="animation-delay:-'+(i*.37%3).toFixed(2)+'s" cx="'+(i*67+13)%320+'" cy="'+(i*29+9)%50+'" r="'+(i%3?.8:1.3)+'" fill="#fff3cf"/>')+'<path d="M0 84v-14h30v-10h24v14h40v-18h22v20h50v-12h30v10h44v-16h26v18h54v8z" fill="#10162c"/>'+many(16,i=>'<rect class="a5n-twinkle" style="animation-delay:-'+(i*.41%3).toFixed(2)+'s" x="'+(6+i*20)+'" y="'+(74+i%2*4)+'" width="4" height="4" fill="#ffcf70"/>')+'<rect y="84" width="320" height="66" fill="#1f2c55"/>'+many(9,i=>'<path d="M'+(10+i*36)+' '+(96+i%3*16)+'h22" stroke="#ffcf70" stroke-width="2" opacity=".35"/>')+'<g class="a5n-sway"><path d="M84 106h156l-18 24H104z" fill="#8e1b20"/><path d="M84 106h156v5H86z" fill="#f3dfc0"/><path d="M108 78h64v28h-64z" fill="#f3dfc0"/><path d="M102 72h76v7h-76z" fill="#5a2f28"/>'+many(3,i=>'<rect class="a5n-flicker" x="'+(114+i*19)+'" y="84" width="13" height="13" fill="#ffd27a"/>')+pair(206,107,.62)+'</g>'),
    home:()=>pic('home','傍晚的家门口，两个人提着水果来做客','#f0b27a','#f6dcb8','<path d="M60 48h200v84H60z" fill="#efe0c6"/><path d="M44 52L160 10l116 42z" fill="#8e3b30"/><rect x="138" y="72" width="44" height="60" fill="#7b2f28"/><circle cx="174" cy="104" r="2.5" fill="#ffd27a"/>'+[84,206].map(x=>'<rect class="a5n-flicker" x="'+x+'" y="74" width="32" height="28" fill="#ffd98a"/><path d="M'+(x+16)+' 74v28M'+x+' 88h32" stroke="#8d5a40" stroke-width="3"/>').join('')+[128,192].map(x=>'<path d="M'+x+' 54v8" stroke="#5a2f28" stroke-width="2"/><ellipse cx="'+x+'" cy="69" rx="8" ry="7" fill="#c3272d"/>').join('')+'<rect y="132" width="320" height="18" fill="#b98d62"/>'+pair(160,144,1.05)+'<path d="M184 126h18l-3 14h-12z" fill="#b98042"/><circle cx="189" cy="125" r="4.5" fill="#e2552f"/><circle cx="197" cy="125" r="4.5" fill="#e8a13a"/>'),
    letter:()=>pic('letter','书店的桌上，一封写给十年后的信','#4a3226','#2a1a14',many(2,r=>'<rect y="'+(44+r*40)+'" width="320" height="5" fill="#8d5a40"/>'+many(26,i=>{const h=22+(i*7+r*5)%13;return '<rect x="'+(4+i*12.2)+'" y="'+(44+r*40-h)+'" width="10" height="'+h+'" fill="'+['#a3303d','#3f7d6b','#c98a2e','#3f5a7a','#efe0c6'][(i*3+r)%5]+'"/>';}))+'<rect y="100" width="320" height="50" fill="#a8714e"/><circle class="a5n-flicker" cx="258" cy="84" r="46" fill="#ffd98a" opacity=".3"/><path d="M240 70l10-22h18l10 22z" fill="#3f7d6b"/><path d="M259 70v36M246 107h26" stroke="#2c1a12" stroke-width="4"/><path d="M104 104h104v38H104z" fill="#fff8e6"/><path d="M104 104l52 23 52-23" fill="none" stroke="#c9a877" stroke-width="2.5"/><circle cx="156" cy="126" r="7" fill="#b8282d"/><path d="M70 138l24-28 4 3-24 28-6 2z" fill="#2c1a12"/>')
  };
  const art=(id,c)=>{if(!Object.hasOwn(PICS,id))return '';cast=c?[c.own.gender,c.other.gender]:['M','F'];return PICS[id]();};
  function shell(ui,html){ui.openModal('<section id="a5Together" class="a5-together">'+html+'</section>');return document.getElementById('a5Together');}
  function same(el,c){const now=view();return el.isConnected&&now&&now.pair===c.pair&&now.own.id===c.own.id&&now.day===c.day;}
  function open(ui,note=''){
    const c=view();if(!c)return ui.toast(blocked(c),'warn');
    const esc=ui.escapeAttr,a=anniversary(c),no=blocked(c),done=doneMap(c),rows=album(c);
    const el=shell(ui,'<h2 class="section-heading">我们的日子</h2><p class="item-desc">和'+esc(c.other.name)+' · '+(c.married?'满意度 ':'好感度 ')+Math.round(value(c))+'/100</p>'+
      '<p role="status" data-tg-msg>'+esc(note||no)+'</p>'+
      (a?'<div class="a5-tg-day'+(a.open&&!a.done?' is-now':'')+'"><strong>'+esc(a.label)+'</strong><span>'+(a.done&&a.open?'已经一起过了':a.open?(a.left===0?'就是今天':'过了 '+-a.left+' 天，还来得及'):'还有 '+a.left+' 天')+'</span>'+
        (a.open&&!a.done?'<div class="county-choices">'+Object.entries(WAYS).map(([k,w])=>{const b=no||costBlock(c,w);return '<button type="button" class="btn-primary" data-tg-way="'+k+'" '+(b?'disabled title="'+esc(b)+'"':'')+'>'+w.name+'<small>'+(w.cost?'¥'+w.cost+' · ':'')+'精力 '+w.energy+'</small></button>';}).join('')+'</div>':'')+'</div>':'')+
      '<h3>专属约会</h3><p class="item-desc">每 '+GAP+' 天可以约一次。留意对方的性格，说到心坎上，感情升得更快。</p><div class="a5-tg-list">'+DATES.map(d=>{
        const b=dateBlock(c,d)||costBlock(c,d);
        return '<button type="button" data-tg-date="'+d.id+'" '+(b?'disabled':'')+'><strong>'+d.name+(done[d.id]?' <i>去过</i>':'')+'</strong><small>'+(b?esc(b):(d.cost?'¥'+d.cost+' · ':'')+'精力 '+d.energy)+'</small></button>';}).join('')+'</div>'+
      '<h3>相册 · '+rows.length+'</h3>'+(rows.length?'<ul class="a5-tg-album">'+rows.map(r=>'<li><small>第 '+(Number(r.day)||0)+' 天</small> '+esc(r.text)+' · '+esc(r.keep||'')+'</li>').join('')+'</ul>':'<p class="item-desc">还没有回忆。从第一次约会开始吧。</p>')+
      '<button type="button" class="btn-subtle" data-tg-close>关闭</button>');
    for(const b of el.querySelectorAll('[data-tg-date]'))b.onclick=()=>{if(same(el,c))play(ui,b.dataset.tgDate,[],c);};
    for(const b of el.querySelectorAll('[data-tg-way]'))b.onclick=()=>{
      if(!same(el,c))return;const out=celebrate(b.dataset.tgWay);
      if(out.ok)ui.renderAll();open(ui,out.ok?out.line+' '+out.msg:out.msg);
    };
    el.querySelector('[data-tg-close]').onclick=()=>ui.closeModal();
  }
  // 走完两段才结算；中途离开不扣钱、不扣精力。
  function play(ui,id,picks,c){
    const d=DATES.find(x=>x.id===id),n=picks.length,esc=ui.escapeAttr,p=c.other,last=n&&d.beats[n-1].choices[picks[n-1]];
    const reply=last?fill(last[1]===likes(p)?last[2]:last[3],p):'';
    if(n===d.beats.length){
      const out=goDate(id,picks);if(!out.ok)return open(ui,out.msg);
      ui.renderAll();
      const el=shell(ui,'<h2 class="section-heading">'+d.name+'</h2>'+art(d.id,c)+'<p class="a5-tg-line">'+esc(reply)+'</p><p role="status">'+esc(out.msg)+'</p><p class="item-desc">'+(out.fit===d.beats.length?'每句话都说到了'+esc(p.name)+'心里。':esc(p.name)+'更喜欢「'+tones[likes(p)]+'」的你。')+'</p><button type="button" class="btn-primary" data-tg-back>回到我们的日子</button>');
      el.querySelector('[data-tg-back]').onclick=()=>open(ui);return;
    }
    const b=d.beats[n];
    const el=shell(ui,'<h2 class="section-heading">'+d.name+' <small>'+(n+1)+' / '+d.beats.length+'</small></h2>'+art(d.id,c)+(reply?'<p class="a5-tg-line">'+esc(reply)+'</p>':'')+
      '<p class="a5-tg-line">'+esc(fill(b.text,p))+'</p><div class="a5-tg-list">'+b.choices.map((x,i)=>'<button type="button" data-tg-pick="'+i+'"><strong>'+esc(fill(x[0],p))+'</strong><small>'+tones[x[1]]+'</small></button>').join('')+'</div>'+
      '<button type="button" class="btn-subtle" data-tg-back>先不去了</button>');
    for(const x of el.querySelectorAll('[data-tg-pick]'))x.onclick=()=>same(el,c)?play(ui,id,[...picks,Number(x.dataset.tgPick)],c):open(ui);
    el.querySelector('[data-tg-back]').onclick=()=>open(ui);
  }
  window.A5Together=Object.freeze({open,available,summary,due,goDate,celebrate,anniversary:()=>{const c=view();return c&&anniversary(c);},blocked:()=>blocked(view()),likes,art,DATES,ALBUM});
})();
