'use strict';
// A5.102 慢慢玩：自由场里要一步步来的五种玩法。人数、年龄、亲缘、逐人确认和保存都用自由场的 core，文字含蓄。
// 回合由日期和名单算出，finish 时按选择重算结果，页面不能自己报分数。
(() => {
  const N=()=>window.N2,fail=msg=>({ok:false,msg});
  const PLAYS={
    dare:{name:'真心话大冒险',note:'五轮抽牌，看对方的样子选分寸，谁都可以跳过'},
    role:{name:'角色扮演夜',note:'先选剧本、说好界限，再对三段戏，随时可以喊停'},
    blind:{name:'蒙眼猜人',note:'记住每个人的小习惯，蒙上眼睛猜三次'},
    wish:{name:'愿望清单',note:'两个人各写三个愿望，都点头的才解锁，每天完成一个'},
    inn:{name:'温泉旅馆',note:'旅途中住一晚，夜谈、同浴或换房，第二天一起吃早饭'}
  };
  const hash=t=>{let h=2166136261;for(const x of String(t)){h^=x.codePointAt(0);h=Math.imul(h,16777619);}h^=h>>>13;h=Math.imul(h,1540483477);return (h^h>>>15)>>>0;};
  const at=(list,seed)=>list[hash(seed)%list.length];
  const person=id=>N().lookup(id),name=id=>person(id)?.name||'对方';
  const seedOf=(c,play,ids)=>[play,c.day,c.a.id,...[...ids].sort()].join(':');
  // 现任伴侣加好感或满意度，其他人加熟悉度。
  function bond(c,id,n){
    const s=c.e.state,has=r=>r&&[r.male?.id,r.female?.id].includes(c.a.id)&&[r.male?.id,r.female?.id].includes(id);
    const m=(s.marriages||[]).find(r=>has(r)&&!c.e.isMarriageArchived(r)),row=m||(s.dating||[]).find(has);
    if(!row)return '熟悉度 +'+N().gainRapport(id,n,{affection:false});
    const f=m?'satisfaction':'affection',was=Number.isFinite(row[f])?row[f]:50;row[f]=Math.min(100,was+n);
    return (m?'满意度':'好感')+' +'+(row[f]-was);
  }
  const tired=c=>N().getEnergy(c.a.id)<=8?'精力需要多于 8 点。':'';
  const spend=c=>N().setEnergy(c.a.id,Math.max(0,N().getEnergy(c.a.id)-3));

  /* ---------- 真心话大冒险 ---------- */
  const TRUTH=['最近一次心跳加快，是因为谁？','说一件你一直没好意思开口的事。','第一次见到在座的人，你心里在想什么？','你觉得自己哪一刻最好看？','如果今晚不用回家，你想做什么？','你最怕被人看穿哪一点？','被吻在哪里，你会马上没了力气？','你做过最大胆的一次约会，是什么样的？','有没有哪个晚上，你到现在还会想起来？','你喜欢对方主动，还是自己主动？','说一样只要闻到就会心动的味道。','今天出门前，你有没有特意挑过里面穿什么？'];
  const DARE=['看着对方的眼睛，十秒不许笑。','在左手边那个人耳边说一句悄悄话。','用一个拥抱代替自我介绍。','闭上眼睛，让别人牵着走一圈。','给在座的一位整理一下衣领。','用三个词形容你此刻的心情，要慢慢说。','让对方在你掌心写一句不敢说出口的话。','挑一个人，十秒之内靠到最近，不许碰到。','请人替你解开一颗扣子，或者替你扣上一颗。','闭上眼睛，猜是谁亲了你的手背。','和右手边的人喝一杯交杯酒。','用最慢的语速，叫三遍对方的名字。'];
  const MOODS=[
    {best:'dare',hint:['{x}往前坐了坐，眼睛亮亮的。','{x}卷起袖子：「来吧，我准备好了。」','{x}敲了敲桌子，催你快翻牌。']},
    {best:'truth',hint:['{x}捏着杯子，笑得有点不好意思。','{x}低头想了想，说今晚想聊点真的。','{x}把腿收到沙发上，声音放得很轻。']},
    {best:'pass',hint:['{x}揉了揉眼睛，没有接话。','{x}往后靠了靠，手指点着那张跳过牌。','{x}看了一眼窗外，笑着摇了摇头。']}
  ];
  const DARE_PICKS={truth:'真心话',dare:'大冒险',pass:'换一张，这轮跳过'},DARE_NEED=3;
  function dareRounds(c,ids){
    const seed=seedOf(c,'dare',ids);
    return [0,1,2,3,4].map(i=>{
      const own=i===2,x=own?c.a.id:at(ids,seed+':who:'+i),mood=at(MOODS,seed+':mood:'+i);
      return {own,x,best:own?'':mood.best,hint:own?'酒瓶转了一圈，瓶口对着你自己。大家都在笑。':at(mood.hint,seed+':hint:'+i).replace('{x}',name(x)),truth:at(TRUTH,seed+':t:'+i),dare:at(DARE,seed+':d:'+i)};
    });
  }
  const dareHit=(r,k)=>r.own?k!=='pass':r.best===k;
  const dareSay=(r,k)=>r.own?(k==='pass'?'你举手跳过，没有人起哄。':'你照做了，桌边响起一阵口哨声。'):dareHit(r,k)?(k==='pass'?name(r.x)+'松了口气，冲你眨了眨眼。':name(r.x)+'答应得很痛快，笑着坐得更近了。'):name(r.x)+'摆摆手，这张不算，换下一轮。';
  function dare(core,c,ids,consent,extra){
    const picks=extra.picks;
    if(!ids.length)return fail('至少请一位客人。');
    const rs=dareRounds(c,ids);
    if(!Array.isArray(picks)||picks.length!==5||picks.some(k=>!Object.hasOwn(DARE_PICKS,k)))return fail('五轮还没玩完。');
    const heat=picks.filter((k,i)=>dareHit(rs[i],k)).length;
    return ending(core,c,'dare',ids,consent,extra,heat>=DARE_NEED,'气氛还没到，今晚先到这里。','最后一张牌翻过去，灯也调暗了。每个人都重新说了愿意。','牌收进盒子里，大家约好下次再来。');
  }
  // 三种聚会玩法共用的收场：留下记经历，道别只加熟悉度。
  const night=window.A5NightScene?.({hash,at,name}); // A5.182 留下来之后的夜色
  function ending(core,c,play,ids,consent,extra,ready,cold,stayMsg,byeMsg,more){
    if(extra.stay&&!ready)return fail(cold);
    const low=tired(c);if(low)return fail(low);
    let notes=[];
    return core.act(c,{ids,consent,intimate:Boolean(extra.stay),settle:Boolean(extra.stay),key:play,ask:extra.stay?'留下前须每个人都重新确认。':'',
      apply:list=>{if(!extra.stay)spend(c);for(const p of list.slice(1))N().gainRapport(p.id,ready?2:1,{affection:false});notes=more?.(list)||[];},
      save:()=>extra.save||{},msg:()=>[extra.stay?stayMsg:byeMsg,...(extra.stay&&night?[night.scene(c.day,play,ids)]:[]),...notes].join(' '),err:'保存失败，今晚没有生效。'});
  }

  /* ---------- 角色扮演夜 ---------- */
  // 每段：台词，三个接法，最好的接法，接对后的反应。
  const SCRIPTS={
    reunion:{name:'陌生人重逢',set:'雨夜的站台，两个人假装多年没见。',beats:[
      ['{x}收起伞：「我们是不是在哪儿见过？」',['「也许在很久以前的一场雨里。」','「没有，你认错人了。」','「见过，昨天。」'],0,'{x}差点笑场，又赶紧板起脸。'],
      ['「这么多年，你怎么没写过信？」{x}别过脸去。',['「邮局太远了。」','「写了，都压在抽屉里，没敢寄。」','「忘了。」'],1,'{x}安静了一会儿，伸手替你拂掉肩上的水珠。'],
      ['末班车进站了。{x}没有动：「你要走吗？」',['「走，明天还要上班。」','「你先上车。」','「不走了，这班让给别人。」'],2,'{x}把车票折好，塞进你的口袋。']]},
    shop:{name:'老板与最后一位客人',set:'深夜小店要打烊了，还剩一桌没走。',beats:[
      ['{x}擦着杯子：「不好意思，我们要打烊了。」',['「那我帮你擦完这一排。」','「再给我一瓶。」','「我就坐一会儿，你别管我。」'],0,'{x}递来一条干净毛巾，没有再催。'],
      ['「你每次都坐这个位置。」{x}把灯关掉一半。',['「这里空调凉快。」','「这里看你最清楚。」','「别的位置都脏。」'],1,'{x}手里的杯子停了一下，耳朵红了。'],
      ['{x}锁上门，把钥匙放在柜台上：「现在没有老板了。」',['「那账怎么算？」','「我也该回去了。」','「也没有客人了，只有我们。」'],2,'{x}绕过柜台，在你旁边坐了下来。']]},
    crew:{name:'剧组对戏',set:'明天要拍重头戏，两个主演在房间里对词。',beats:[
      ['{x}翻着剧本：「这句我老是说不好，你帮我听听。」',['「背熟就行了。」','「先别管词，你看着我说。」','「换个演员吧。」'],1,'{x}放下剧本，抬起头，声音一下子稳了。'],
      ['「导演说这里要靠近一点。」{x}停在一步之外。',['「你觉得舒服的距离就好。」','「快点，还要睡觉。」','「直接跳过这段。」'],0,'{x}点点头，自己走完了剩下那一步。'],
      ['戏对完了，{x}却没有把手收回去：「刚才那句，不是台词。」',['「剧本上有吗？我找找。」','「你该休息了。」','「我知道，我也没在演。」'],2,'房间里很安静，两个人都笑了。']]},
    tailor:{name:'裁缝与主顾',set:'老式裁缝铺，最后一次试衣。',beats:[
      ['{x}拿着软尺：「抬一下手，可以吗？」',['「可以，你慢慢量。」','「差不多就行。」','「你自己估一下。」'],0,'软尺绕过来的时候，{x}的动作很轻。'],
      ['「这里要不要收一点？」{x}隔着布料比了比。',['「随便。」','「听你的，你比我更懂这件衣服。」','「不收，浪费布。」'],1,'{x}抿着嘴笑，用粉笔画了一道细线。'],
      ['{x}退后一步打量你：「好了。舍得脱下来吗？」',['「多少钱？」','「帮我包起来。」','「你帮我，我就舍得。」'],2,'{x}把软尺挂回脖子上，先去拉上了窗帘。']]},
    mask:{name:'假面舞会',set:'满屋子的人都戴着面具，说好了十二点以前谁也不许问名字。',beats:[
      ['{x}隔着面具打量你：「你怎么一个人站在这儿？」',['「在等一个不问我名字的人。」','「鞋子磨脚。」','「你是谁？」'],0,'{x}笑了一声，把手递到你面前。'],
      ['舞曲慢下来，{x}的手停在你的腰后：「可以再近一点吗？」',['「踩到我了。」','「可以，你带着我。」','「先说你叫什么。」'],1,'{x}收紧了手臂，下巴轻轻蹭过你的鬓角。'],
      ['钟敲了十二下。{x}摸着面具的系带：「你来，还是我来？」',['「我还没喝够。」','「都别摘了。」','「我来，你闭上眼睛。」'],2,'系带松开，面具落在地上，谁也没有去捡。']]},
    inn2:{name:'客栈的最后一间房',set:'大雪封山，客栈只剩一间房、一床被子。',beats:[
      ['{x}抱着被子站在门口：「掌柜说，只剩这一间了。」',['「那你睡走廊。」','「进来吧，先把手烤暖。」','「多少钱一晚？」'],1,'{x}把冻红的手伸到炉边，肩膀挨着你的肩膀。'],
      ['灯芯跳了一下。{x}说：「中间放一碗水，谁也不许过界。」',['「好，水洒了算谁的？」','「我睡觉不老实。」','「不用这么麻烦。」'],0,'{x}认真想了想，说：「算先动心的那个。」'],
      ['半夜，{x}轻声说：「碗里的水……我喝了。」',['「明天再倒一碗。」','「你渴了？」','「那就没有界了。你冷不冷？」'],2,'{x}没有回答，掀开被角，往你这边挪了过来。']]},
    portrait:{name:'画家与模特',set:'阁楼画室，北窗的光，一把旧椅子。',beats:[
      ['{x}捏着炭笔：「你觉得怎么坐舒服，就怎么坐。」',['「要坐多久？」','「你看着我，我就知道怎么坐了。」','「快点画。」'],1,'{x}的笔停了一下，才落到纸上。'],
      ['「领口……可以松一颗扣子吗？光会好看一点。」{x}没有走过来。',['「画脸就行。」','「你自己想象。」','「可以。你来，还是我来？」'],2,'{x}擦干净手上的炭灰，才走到你面前。'],
      ['画完了，{x}却把画布转了过去：「画得不像。」',['「哪里不像？你靠近点，再看看。」','「浪费我一下午。」','「那重画。」'],0,'{x}弯下腰来，炭灰蹭到了你的脸颊上。']]},
    rival:{name:'死对头',set:'两家店斗了十年，停电的晚上，两个老板被困在同一间仓库。',beats:[
      ['{x}靠着货架冷笑：「怎么偏偏是跟你关在一起。」',['「我去砸门。」','「你要是怕黑，可以离我近一点。」','「离我远点。」'],1,'{x}嘴上说不怕，脚步却挪了过来。'],
      ['「这十年，你就没有一天看我顺眼过？」{x}忽然问。',['「有。所以才天天去你店门口看。」','「一天也没有。」','「你先说。」'],0,'{x}愣住了，手电筒的光晃了一下。'],
      ['来电了，门也开了。{x}却伸手按灭了灯：「再停一会儿电。」',['「电费谁出？」','「明天还要开门。」','「好。今晚不做对头了。」'],2,'黑暗里，{x}攥住了你的衣领。']]},
    radio:{name:'深夜电台',set:'午夜节目只剩一位主持人，和一个每晚都打进来的听众。',beats:[
      ['{x}对着话筒说：「今晚最后一位听众，你想点什么歌？」',['「随便放一首。」','「不点歌，想听你说话。」','「声音太小了。」'],1,'{x}沉默了两秒，把背景音乐关掉了。'],
      ['「你每晚都打来，是睡不着吗？」',['「是听完你的声音，才舍不得睡。」','「上夜班。」','「话费便宜。」'],0,'耳机里传来一声很轻的笑。'],
      ['节目结束，红灯灭了。{x}说：「现在没有别人在听了。」',['「那我挂了。」','「节目挺好的。」','「我在楼下。你开门，我当面说。」'],2,'{x}忘了摘耳机，就跑下了楼。']]},
    guard:{name:'保镖与雇主',set:'酒店顶层的套房，危险已经过去，保镖却还没有走。',beats:[
      ['{x}检查完最后一扇窗：「今晚安全了。我在门外守着。」',['「辛苦了，去吧。」','「门外太远了，守近一点。」','「窗户锁好了吗？」'],1,'{x}的手从门把上慢慢放了下来。'],
      ['「我有规矩，不能和雇主靠得太近。」{x}说，却没有后退。',['「那从这一刻起，你被解雇了。」','「规矩很重要。」','「我给你加钱。」'],0,'{x}愣了一下，低头笑了，扯松了领带。'],
      ['{x}站到你面前，声音很低：「现在，该听谁的？」',['「听公司的。」','「抛硬币吧。」','「听你的。不过先问过我。」'],2,'「可以吗？」{x}问。你说可以，灯就暗了下去。']]},
    train:{name:'夜行列车',set:'卧铺包厢，两个陌生人，明早在不同的站下车。',beats:[
      ['{x}从上铺探下头：「你也睡不着？」',['「车太晃了。」','「在想，上铺的人长什么样。」','「请小声一点。」'],1,'{x}顺着梯子爬了下来，坐到你的床沿上。'],
      ['火车钻进隧道，四周全黑了。{x}的手碰到了你的手。',['你没有躲，把手指扣了进去。','你去摸电灯开关。','你问隧道有多长。'],0,'隧道很长，你们却都觉得太短了。'],
      ['「我明早六点下车。」{x}说。',['「那早点睡。」','「一路平安。」','「现在才十二点。」'],2,'{x}伸手拉上了包厢的门帘。']]},
    spring:{name:'温泉旅馆',set:'山里的旅馆，深夜的露天汤池，只剩下两位客人。',beats:[
      ['{x}隔着水汽看过来：「这么晚了，还有别人啊。」',['「我马上就走。」','「水还热着，不介意的话，一起泡一会儿？」','「你挡着月亮了。」'],1,'{x}往旁边让了让，水波一圈圈荡到你身上。'],
      ['「你的肩膀很僵。」{x}的手停在水面上，「要我帮你按一下吗？」',['「要。轻一点，我怕自己出声。」','「不用，我赶时间。」','「你是师傅吗？」'],0,'{x}笑了，掌心带着泉水的温度落了下来。'],
      ['{x}披上浴衣，腰带却怎么也系不好：「我的房间就在走廊尽头。」',['「我帮你叫服务员。」','「晚安。」','「那就别系了。我送你回去。」'],2,'走廊很长，木屐的声音响了一半，就停下来了。']]},
    rehearse:{name:'只差一场吻戏',set:'剧组收工了，两位主演留下来，对最后一场戏。',beats:[
      ['{x}合上剧本：「导演说，我们看起来不像相爱的人。」',['「是导演要求太高。」','「那是因为我一直在忍着。」','「换个演员吧。」'],1,'{x}手里的剧本掉在了地上。'],
      ['「那……从牵手开始？」{x}问。',['「从你看着我开始。」','「直接拍吧。」','「先对台词。」'],0,'你们对视了很久，久到忘了是谁先靠近的。'],
      ['吻完了，{x}轻声说：「刚才好像没有人喊开始。」',['「那不算。」','「得补个镜头。」','「也没有人喊停。」'],2,'{x}伸手关掉了那盏最亮的灯。']]},
    wedding:{name:'别人的婚礼',set:'老同学的婚礼散场了，两个旧日恋人，分到了同一层的客房。',beats:[
      ['{x}靠在电梯里，领口别着的花歪了：「你今天……很好看。」',['「你喝多了。」','「你以前从来不说这种话。」','「新娘更好看。」'],1,'{x}低头笑了：「以前不敢。」'],
      ['你的房门口，{x}没有走：「那时候分开，你怪过我吗？」',['「怪过。后来只剩下想了。」','「早忘了。」','「现在说这个做什么？」'],0,'走廊的灯灭了，{x}在黑暗里握住了你的手。'],
      ['{x}把那朵花别到了你的衣襟上：「我可以进去坐坐吗？」',['「明天还要赶车。」','「房间很小。」','「可以。这一次，别再走了。」'],2,'门在身后合上，花瓣落了一地。']]},
    florist:{name:'打烊后的花店',set:'快打烊的花店，最后一位客人，和一束没有写名字的花。',beats:[
      ['{x}系着围裙抬起头：「这么晚了，花是送给谁的？」',['「随便包一束。」','「还没想好怎么开口的人。」','「同事。」'],1,'{x}挑花的手慢了下来。'],
      ['{x}的指尖被刺扎了一下，渗出一点红。',['你把那根手指轻轻含住了一下。','你说店里应该有创可贴。','你问花多少钱。'],0,'{x}没有把手抽回去，耳朵红得像手里的那枝花。'],
      ['花包好了，{x}递过来：「卡片上写什么名字？」',['「不用写。」','「写我的。」','「写你的。这束花，本来就是你的。」'],2,'{x}把门口的牌子翻到「休息」，拉下了卷帘。']]},
    spy:{name:'两个卧底',set:'晚宴上，两名来自不同组织的特工，奉命假扮一对夫妻。',beats:[
      ['{x}挽住你的手臂，低声说：「有人在看。演得像一点。」',['「怎么演？」','你低头吻了{x}的手背，没有移开目光。','「别紧张。」'],1,'{x}的笑容没有变，手指却悄悄收紧了。'],
      ['酒店房间里，{x}摘下耳机：「监听关了。现在不用演了。」',['「那我也没有在演。」','「终于可以休息了。」','「任务完成了吗？」'],0,'{x}站在原地，很久没有把耳机放下。'],
      ['{x}从你的后腰抽走了那把道具枪，放到桌上：「我接到的命令，是天亮前离开你。」',['「那就走吧。」','「我的命令也是。」','「离天亮，还有六个钟头。」'],2,'{x}拔掉了电话线，拉上了窗帘。']]},
    library:{name:'闭馆以后',set:'图书馆熄灯了，管理员和最后一位读者，被锁在了同一层楼。',beats:[
      ['{x}举着手电筒走过来：「已经闭馆了，你怎么还在？」',['「睡着了。」','「我在等管理员下班。」','「书还没看完。」'],1,'手电筒的光晃了一下，照到了{x}自己发红的脸。'],
      ['书架之间很窄，{x}侧过身，几乎贴着你：「这里……要小声一点。」',['「那你靠近一点说。」','「这里没有别人。」','「我去那边等。」'],0,'{x}真的靠近了，却忘了要说什么。'],
      ['{x}抽出一本书，翻到折角的那一页：「这一段，我一直不好意思念出来。」',['「那就别念了。」','「我自己看。」','「不用念。你可以做给我看。」'],2,'书掉在地上，合上了。没有人去捡。']]},
    tailor:{name:'量身定做',set:'裁缝铺快要关门了，最后一位客人，想做一件贴身的衣服。',beats:[
      ['{x}拿着软尺走到你身后：「手抬起来。别紧张，只是量一量。」',['「我没有紧张。」','「你的手，比尺子还凉。」','「快一点。」'],1,'{x}往手心里呵了口气，才重新放上来。'],
      ['软尺绕过你的腰，{x}停在那里，没有报数字：「……我忘了刚才量到多少。」',['「那再量一次。」','「随便写一个。」','「六十八吧。」'],0,'{x}又量了一次，比上一次慢得多。'],
      ['{x}放下粉笔：「这件衣服，要试穿三次才能做好。」',['「太麻烦了。」','「寄给我就行。」','「三次怎么够？」'],2,'{x}把门口的灯关了，软尺还挂在脖子上。']]},
    snowed:{name:'大雪封山',set:'山路断了，民宿老板和唯一的住客，要一起等到天晴。',beats:[
      ['{x}抱着一床被子站在门口：「暖气坏了。只有我那间，还有炉子。」',['「我不冷。」','「那我过去。被子别抱了，抱我吧。」','「什么时候能修好？」'],1,'{x}手一松，被子掉在了地上。'],
      ['炉子边上，{x}把你冻僵的手，塞进了自己的毛衣里。',['「会冰到你的。」','「谢谢老板。」','没有说话，手也没有动'],2,'{x}打了个寒战，却把你的手按得更紧了。'],
      ['{x}看着窗外：「天气预报说，明天雪就停了。」',['「预报常常不准。」','「太好了。」','「那我收拾行李。」'],0,'{x}笑着拔掉了收音机的插头。']]},
    encore:{name:'返场',set:'演唱会散了，歌手和坐在第一排的那个人，在后台的走廊遇见。',beats:[
      ['{x}还没有卸妆，汗顺着脖子往下淌：「你今晚一首也没有跟着唱。」',['「我忘词了。」','「我在看你。」','「太吵了。」'],1,'{x}用毛巾捂住脸，露出来的耳朵是红的。'],
      ['化妆间里，{x}背对着你：「后面的拉链，我自己够不到。」',['「叫助理来？」','「哪一条？」','走过去，拉得很慢'],2,'拉链走了一半，{x}往后靠，靠进了你怀里。'],
      ['{x}拿起话筒，没有开声音，只对着你一个人唱。',['「还有返场吗？」','「该回家了。」','「能签个名吗？」'],0,'{x}说：「有。整晚都是。」']]}
  };
  const LIMITS={talk:'只演戏，不过夜',stay:'演完再问一次，愿意就留下'};
  const roleText=(t,id)=>t.replaceAll('{x}',name(id));
  function role(core,c,ids,consent,extra){
    const s=Object.hasOwn(SCRIPTS,extra.script)?SCRIPTS[extra.script]:null,picks=extra.picks;
    if(ids.length!==1)return fail('角色扮演夜只请一位对手演员。');
    if(!s||!Object.hasOwn(LIMITS,extra.limit))return fail('先选剧本，再说好界限。');
    if(!Array.isArray(picks)||picks.length!==3||picks.some(k=>![0,1,2].includes(k)))return fail('三段戏还没对完。');
    if(extra.stay&&extra.limit!=='stay')return fail('说好了只演戏，今晚不改。');
    const hits=picks.filter((k,i)=>k===s.beats[i][2]).length,seen=scripts(c);
    return ending(core,c,'role',ids,consent,{...extra,save:{scripts:[...new Set([...seen,extra.script])]}},hits>=2,'戏还没对上，今晚先到这里。','台本放在一边，两个人重新确认之后，谁也没有再念台词。','戏演完了，两个人笑着互相鞠了一躬。',
      ()=>hits===3?['三段全对上了，'+bond(c,ids[0],2)+'。']:[]);
  }
  const scripts=c=>(Array.isArray(c.r.scripts)?c.r.scripts:[]).filter(k=>Object.hasOwn(SCRIPTS,k));

  /* ---------- 蒙眼猜人 ---------- */
  const HABITS=[['说话前会先轻轻笑一下','黑暗里先传来一声很轻的笑，然后才有人开口。'],['手指总是凉凉的','有人碰了碰你的手背，指尖凉得让你缩了一下。'],['走路几乎没有声音','你什么也没听见，身边的坐垫却忽然陷了下去。'],['紧张时会转手上的戒指','有细小的金属声在一圈一圈地转。'],['喜欢从背后靠近','一只手从身后搭上你的肩，停了两秒。'],['身上有淡淡的茶香','一阵茶叶的香气慢慢靠近，又停住了。'],['会忍不住哼歌','有人在你耳边哼了半句，马上又捂住了嘴。']];
  function blindGame(c,ids){
    const seed=seedOf(c,'blind',ids),order=[...ids].sort(),shift=hash(seed)%HABITS.length;
    const habit=Object.fromEntries(order.map((id,i)=>[id,HABITS[(shift+i*2)%HABITS.length]]));
    const start=hash(seed+':first')%order.length;
    return {habit,rounds:[0,1,2].map(i=>order[(start+(i<2?i:hash(seed+':last')%order.length))%order.length])};
  }
  function blind(core,c,ids,consent,extra){
    const picks=extra.picks;
    if(ids.length<2)return fail('蒙眼猜人至少再请两位。');
    if(!Array.isArray(picks)||picks.length!==3||picks.some(id=>!ids.includes(id)))return fail('三次还没猜完。');
    const hits=picks.filter((id,i)=>id===blindGame(c,ids).rounds[i]).length;
    return ending(core,c,'blind',ids,consent,extra,hits>=2,'猜错太多，这次由大家决定：先散场。','眼罩摘下来，猜中的人说：灯就别开了。每个人都重新点了头。','眼罩摘下来，大家抢着说刚才谁露了馅。');
  }

  /* ---------- 愿望清单 ---------- */
  const WISHES={
    letter:{name:'念一封手写信',line:'信只有一页，{x}听到一半就把脸埋进了你的肩膀。'},
    walk:{name:'半夜去江边散步',line:'路灯隔很远才有一盏，{x}一路都没有松开手。'},
    massage:{name:'一次认真的肩颈按摩',line:'{x}说左边再轻一点，后来就没有声音了，原来是睡着了。'},
    photo:{name:'拍一组只留给自己的合照',line:'前面十张都笑场了，{x}说最后那张要洗出来。'},
    cook:{name:'一起做一顿宵夜',home:true,line:'面条煮过了头，{x}还是把汤都喝完了。'},
    dance:{name:'在客厅跳一支慢舞',home:true,line:'{x}踩了你三次，第四次索性站在了你的脚背上。'},
    phone:{name:'整晚谁也不看手机',close:true,line:'两部手机都关在抽屉里，{x}说原来一晚上这么长。'},
    lead:{name:'今晚全听对方安排',close:true,line:'{x}只说了一句「交给我」，后来的事你们都没有告诉别人。'},
    slow:{name:'把灯调暗，慢慢来',close:true,line:'窗帘拉上，{x}先把灯调到最暗。这一晚谁都不着急。'},
    whisper:{name:'只许说悄悄话的一晚',close:true,line:'整晚都没有人大声说过一个字，{x}的每一句都贴着你的耳朵。'},
    dawn:{name:'天亮之前再来一次',close:true,line:'窗外刚有一点灰，{x}翻过身来，轻轻问你醒了没有。'},
    shirt:{name:'穿对方的衬衫吃早饭',home:true,line:'{x}穿着你的衬衫煎蛋，袖子卷了三道，蛋还是煎糊了。'}
  };
  // remote：允许一方在外地，只用于通话和翻相册。
  function wishMates(core,c,remote=false){
    const lover=window.PrivateCompanion?.linked?.(c.e,c.a.id)?.[0]?.person;
    return [...new Map([core.partnerOf(c),lover].filter(p=>p&&!core.block(c,p,true,remote)).map(p=>[p.id,p])).values()];
  }
  const wishOf=c=>{const w=c.r.wishes;return w&&typeof w==='object'&&typeof w.peer==='string'&&Array.isArray(w.open)?{...w,open:w.open.filter(k=>Object.hasOwn(WISHES,k)),done:w.done&&typeof w.done==='object'?w.done:{}}:null;};
  const theirWishes=(c,peer,mine)=>Object.keys(WISHES).filter(k=>!mine.includes(k)).sort((x,y)=>hash('wish:'+c.day+peer+x)-hash('wish:'+c.day+peer+y)).slice(0,3);
  const agrees=(c,peer,k)=>hash('agree:'+c.day+':'+peer+':'+k)%4!==0;
  function wish(core,c,ids,consent,extra){
    const w=wishOf(c),err='保存失败，愿望清单没有变化。';
    if(extra.step==='write'){
      if(w)return fail('手上还有一份没完成的清单。');
      const peer=extra.peer,mine=[...new Set(extra.mine||[])];
      if(!wishMates(core,c).some(p=>p.id===peer))return fail('愿望清单要和现任伴侣或私密伴侣一起写。');
      if(mine.length!==3||mine.some(k=>!Object.hasOwn(WISHES,k)))return fail('请写满三个愿望。');
      const theirs=theirWishes(c,peer,mine),yes=(extra.accept||[]).filter(k=>theirs.includes(k)),mineOk=mine.filter(k=>agrees(c,peer,k)),open=[...mineOk,...yes];
      if(!open.length)return fail('这次没有两个人都点头的愿望，明天再写一份。');
      const later=mine.filter(k=>!mineOk.includes(k));
      return core.act(c,{ids:[peer],consent,intimate:false,key:'wishWrite',ask:'清单要两个人都确认。',save:{wishes:{peer,day:c.day,open,done:{}}},
        msg:'两个人都点头的愿望有 '+open.length+' 个。'+(later.length?name(peer)+'说「'+later.map(k=>WISHES[k].name).join('」「')+'」还想再想想。':'')+'每天可以完成一个。',err});
    }
    if(!w)return fail('还没有写愿望清单。');
    if(extra.step==='drop')return window.M3VenueInvites.saveAction(c.e,()=>{core.savePlay(c,'wishDrop',{wishes:null});return {ok:true,msg:'清单收起来了，没有人受罚。想写的时候再写。'};},err);
    const k=extra.wish,x=Object.hasOwn(WISHES,k)?WISHES[k]:null;
    if(!x||!w.open.includes(k)||w.done[k])return fail('这个愿望现在不能完成。');
    if(!wishMates(core,c).some(p=>p.id===w.peer))return fail('现在不能和'+name(w.peer)+'继续这份清单。');
    if(c.r.wishDay===c.day)return fail('今天已经完成过一个愿望，明天继续。');
    if(x.home&&!core.home(c))return fail('这个愿望需要一处住所。');
    const low=tired(c);if(low)return fail(low);
    const done={...w.done,[k]:c.day},last=w.open.every(v=>done[v]);let note='';
    return core.act(c,{ids:[w.peer],consent,intimate:Boolean(x.close),settle:Boolean(x.close),key:'wishDay',ask:'当天还要两个人再确认一次。',
      apply:()=>{if(!x.close)spend(c);note=bond(c,w.peer,2+(last&&w.open.length>=3?5:0));},
      save:()=>last?{wishes:null,wishTotal:(Number(c.r.wishTotal)||0)+1}:{wishes:{...w,done}},
      msg:()=>x.line.replaceAll('{x}',name(w.peer))+' '+note+(last?'。清单上的愿望都完成了。':''),err:'保存失败，愿望没有完成。'});
  }

  /* ---------- 温泉旅馆 ---------- */
  const INN=120,INNS={
    talk:{name:'围炉夜谈',note:'不记经历，关系 +3',line:'炭火烧到只剩一点红，{x}把从没跟人说过的事讲给你听。'},
    bath:{name:'一起泡汤',note:'不记经历，关系 +2，精力 +10',line:'水汽把灯笼晕成一团，{x}靠在池边，说骨头都化开了。'},
    stay:{name:'泡汤之后留在一间房',note:'每人经历 +1',close:true,line:'纸门拉上，{x}先吹灭了灯。山里的夜很静。'},
    swap:{name:'和隔壁房一起',note:'三个人都确认，每人经历 +1',close:true,line:'隔壁的纸门也拉开了。三个人都重新说了愿意，灯笼一盏一盏暗下去。'}
  };
  const innOf=(c,t)=>{const s=c.r.innStay;return s&&typeof s==='object'&&t&&s.trip===t.from&&s.mate===t.mate?s:null;};
  function innWhy(c){
    const t=window.A5Trip?.away?.(c.a.id);
    if(!t?.mate||t.mate===c.a.id)return '和同伴一起旅行时开放';
    const s=innOf(c,t);
    if(!s)return t.back<=c.day+1?'行程只剩今天，来不及过夜':'';
    return s.day<c.day&&!s.morning?'':s.morning||s.day+1<c.day?'这趟已经住过了':'';
  }
  function inn(core,c,ids,consent,extra){
    const why=innWhy(c);if(why)return fail(why+'。');
    const t=window.A5Trip.away(c.a.id),s=innOf(c,t),err='保存失败，旅馆这一晚没有生效。';let note='';
    if(s){
      if(s.day===c.day)return fail('今晚已经安排好了，明天早上再来。');
      if(extra.step!=='morning')return fail('先一起吃早饭。');
      return core.act(c,{ids:[t.mate],consent,intimate:false,key:'innMorning',ask:'',save:{innStay:{...s,morning:c.day}},
        apply:()=>{N().restoreEnergy?.(c.a.id,10);note=bond(c,t.mate,2);},msg:()=>'老板娘端来热粥和小菜，'+name(t.mate)+'把最后一块煎蛋让给了你。精力恢复，'+note+'。',err});
    }
    const x=Object.hasOwn(INNS,extra.kind)?INNS[extra.kind]:null;if(!x)return fail('请选择今晚怎么过。');
    if(extra.kind==='swap'&&(!ids[0]||ids[0]===t.mate))return fail('先选隔壁房住着谁。');
    if(c.p.personalBalance<INN)return fail('个人钱包不够支付房费 ¥'+INN+'。');
    return core.act(c,{ids:extra.kind==='swap'?[t.mate,ids[0]]:[t.mate],consent,intimate:Boolean(x.close),settle:Boolean(x.close),fee:INN,poor:'个人钱包不够支付房费。',key:'innDay',ask:'入住前须每个人都确认。',
      min:extra.kind==='swap'?3:2,need:'人数不够。',save:{innStay:{trip:t.from,mate:t.mate,day:c.day,kind:extra.kind}},
      apply:()=>{if(extra.kind==='bath')N().restoreEnergy?.(c.a.id,10);note=bond(c,t.mate,extra.kind==='talk'?3:2);},msg:()=>x.line.replaceAll('{x}',name(t.mate))+' '+note+'。房费 ¥'+INN+'。明早记得一起吃早饭。',err});
  }

  const btn=(key,v,title,note='',off=false)=>'<button type="button" data-more="'+key+'" data-v="'+v+'" '+(off?'disabled':'')+'><strong>'+title+'</strong>'+(note?'<small>'+note+'</small>':'')+'</button>';
  const list=html=>'<div class="a5-tg-list a5-play-acts">'+html+'</div>';
  const line=t=>'<p class="a5-tg-line">'+t+'</p>',tip=t=>'<p class="item-desc">'+t+'</p>';
  // A5.147 写真、夜话和邮轮在 a5FarNight.js，共用这里的小工具。
  const far=window.A5FarNight?.({hash,at,person,name,seedOf,bond,tired,spend,btn,list,line,tip,mates:wishMates});
  // A5.179 精油、红绿灯、骰子和情书在 a5SlowNight.js，接法相同。
  const slow=window.A5SlowNight?.({hash,at,name,seedOf,bond,tired,spend,btn,list,line,tip,ending,night,mates:wishMates});
  const nest=window.A5RoomNight?.({hash,at,name,seedOf,bond,btn,list,line,tip,ending}); // A5.181 布置房间和幻想信箱
  const heat=window.A5HeatNight?.({hash,at,name,seedOf,bond,btn,list,line,tip,ending}); // A5.183 输一件、贴身舞和忍一忍
  const tease=window.A5TeaseNight?.({hash,at,name,seedOf,bond,btn,list,line,tip,ending}); // A5.184 藏起来的吻、心动拍卖和翻牌配对
  const glow=window.A5CandleNight?.({hash,at,name,seedOf,bond,btn,list,line,tip,ending}); // A5.185 背上写字、关灯十秒和一支蜡烛
  // A5.187 新面孔（人物）和今夜剧场（三幕连成一晚）
  const cast=window.A5NightCast?.({hash,at,name,seedOf,bond,btn,list,line,tip,ending});
  const show=window.A5EveningShow?.({hash,at,name,seedOf,bond,btn,list,line,tip,ending,flirtOf:cast?.flirtOf});
  const wit=window.A5WitNight?.({hash,at,name,seedOf,bond,btn,list,line,tip,ending}); // A5.189 亲吻密码、三拳两胜和悄悄投票
  const extras=[far,slow,nest,heat,tease,glow,cast,show,wit].filter(Boolean);for(const x of extras)Object.assign(PLAYS,x.PLAYS);
  const extraOf=play=>extras.find(x=>Object.hasOwn(x.PLAYS,play));
  const RUN={dare,role,blind,wish,inn,...far?.RUN,...slow?.RUN,...nest?.RUN,...heat?.RUN,...tease?.RUN,...glow?.RUN,...cast?.RUN,...show?.RUN,...wit?.RUN};
  const run=(core,c,play,ids,consent,extra)=>RUN[play](core,c,ids,consent,extra);

  /* ---------- 界面 ---------- */
  function stage(core,c,play,st){
    if(extraOf(play))return extraOf(play).stage(core,c,play,st);
    const m=st.more||{};
    if(['dare','role','blind'].includes(play))return m.on?{mount:true,fixed:m.ids}:{mount:true,mates:true,pick:play==='blind'?2:1,only:play==='role'};
    if(play==='wish'){
      const w=wishOf(c),mates=wishMates(core,c);
      if(w)return {mount:true,going:true,text:'和'+name(w.peer)+'的清单，完成 '+Object.keys(w.done).length+' / '+w.open.length+'。',fixed:[w.peer]};
      return mates.length?{mount:true}:{why:'需要年满 18 岁的现任伴侣或私密伴侣'};
    }
    const why=innWhy(c);if(why)return {why};
    const t=window.A5Trip.away(c.a.id),s=innOf(c,t);
    if(s)return {mount:true,going:true,text:s.day===c.day?'今晚已经住下，明天早上一起吃早饭。':'天亮了，厨房里飘来热粥的香气。',fixed:[t.mate]};
    return {mount:true,fixed:[t.mate],select:{key:'other',label:'隔壁房住着谁'}};
  }
  const farewell=(ready,used,good,bad)=>line(ready?good:bad)+list((ready?btn('end','stay','请每个人再确认一次，留下来',used?'今天的亲密结算已经用过':'每人经历 +1，熟悉度 +2',used):'')+btn('end','bye','道晚安','不记经历，熟悉度 +'+(ready?2:1)));
  // 返回当前这一步的内容；按钮统一走 press()。
  function panel(core,c,play,st,esc){
    if(extraOf(play))return extraOf(play).panel(core,c,play,st,esc);
    const m=st.more||{},used=c.r.intimateDay===c.day,ids=m.ids||[],picks=m.picks||[],n=picks.length,E=t=>esc(t);
    const dots=(doneCount,total,lbl)=>'<div class="a5-step-dots" aria-label="'+lbl+'" style="margin-bottom:6px">'+Array.from({length:total},(_,i)=>'<span class="'+(i<doneCount?'is-done':i===doneCount?'is-now':'')+'">'+(i+1)+'</span>').join('')+'</div>';
    if(['dare','role','blind'].includes(play)&&!m.on){
      const need=play==='blind'?2:1,short=st.ids.length<need?'再选 '+(need-st.ids.length)+' 位':'';
      if(play!=='role')return list(btn('start','','开始',short||PLAYS[play].note,Boolean(short)));
      const script=SCRIPTS[m.script]?m.script:'reunion',limit=LIMITS[m.limit]?m.limit:'talk',seen=scripts(c),scriptTotal=Object.keys(SCRIPTS).length,scriptPct=Math.round(seen.length*100/scriptTotal);
      return '<div class="a5m-prog" style="margin-bottom:8px"><div class="a5m-prog-head"><span>剧本收集 · 已演 '+seen.length+' / '+scriptTotal+' 部</span><strong>'+scriptPct+'%</strong></div><i role="presentation"><b style="width:'+scriptPct+'%"></b></i></div>'+
        core.seg('data-more-set="script"','选择剧本',Object.entries(SCRIPTS).map(([k,s])=>[k,s.name+(seen.includes(k)?'（演过）':''),s.set]),script,esc)+
        core.seg('data-more-set="limit"','说好界限',Object.entries(LIMITS),limit,esc)+list(btn('start','','对好台词，开始',short||'三段戏，随时可以喊停',Boolean(short)));
    }
    if(play==='dare'){
      const rs=dareRounds(c,ids);
      if(n===5){const heat=picks.filter((k,i)=>dareHit(rs[i],k)).length;return dots(5,5,'五轮进度')+tip('合拍 '+heat+' / 5 轮')+farewell(heat>=DARE_NEED,used,'最后一张牌翻完，没有人想先走。','今晚聊得不错，不过也就到这里了。');}
      const r=rs[n];
      return dots(n,5,'五轮进度')+tip('第 '+(n+1)+' / 5 轮'+(r.own?' · 轮到你':' · 轮到'+E(name(r.x))))+line(E(r.hint))+list(btn('pick','truth',DARE_PICKS.truth,r.truth)+btn('pick','dare',DARE_PICKS.dare,r.dare)+btn('pick','pass',DARE_PICKS.pass,'谁都可以跳过'));
    }
    if(play==='role'){
      const s=SCRIPTS[m.script];
      if(n===3){const hits=picks.filter((k,i)=>k===s.beats[i][2]).length;return dots(3,3,'三段戏进度')+tip('对上了 '+hits+' / 3 段')+(m.limit==='stay'?farewell(hits>=2,used,'戏已经演完了，两个人都还没有出戏。','两个人都笑场了，今晚就当排练。'):line(hits>=2?'演得真像那么回事。':'两个人都笑场了，今晚就当排练。')+list(btn('end','bye','谢幕','说好了只演戏，不记经历')));}
      const b=s.beats[n];
      return dots(n,3,'三段戏进度')+tip(s.name+' · 第 '+(n+1)+' / 3 段')+line(E(roleText(b[0],ids[0])))+list([0,1,2].map(i=>(i+hash(seedOf(c,'role',ids)+m.script+n))%3).map(i=>btn('pick',i,E(b[1][i]))).join('')+btn('stop','','喊停，先不演了','不受罚，今天还可以重新开始'));
    }
    if(play==='blind'){
      const g=blindGame(c,ids);
      if(!m.ready)return tip('先记住每个人的习惯，蒙上眼睛以后就看不到了。')+ids.map(id=>'<p class="a5-free-last">'+E(name(id))+'：'+g.habit[id][0]+'</p>').join('')+list(btn('ready','','记住了，蒙上眼睛','一共猜三次'));
      if(n===3){const hits=picks.filter((id,i)=>id===g.rounds[i]).length;return dots(3,3,'猜人进度')+tip('猜中 '+hits+' / 3 次')+farewell(hits>=2,used,'你猜中得够多，接下来由你决定。','猜错的人没有决定权，大家笑着开了灯。');}
      return dots(n,3,'猜人进度')+tip('第 '+(n+1)+' / 3 次')+line(g.habit[g.rounds[n]][1])+list(ids.map(id=>btn('pick',E(id),'是'+E(name(id)))).join(''));
    }
    if(play==='wish'){
      const w=wishOf(c);
      if(w){
        const today=c.r.wishDay===c.day,doneW=Object.keys(w.done).length,totalW=w.open.length,wishPct=totalW?Math.round(doneW*100/totalW):0;
        return '<div class="a5m-prog" style="margin-bottom:8px"><div class="a5m-prog-head"><span>愿望清单进度 · 已完成 '+doneW+' / '+totalW+' 个</span><strong>'+wishPct+'%</strong></div><i role="presentation"><b style="width:'+wishPct+'%"></b></i></div>'+
          list(w.open.map(k=>{const x=WISHES[k],no=w.done[k]?'第 '+Number(w.done[k])+' 天完成':today?'明天再继续':x.home&&!core.home(c)?'需要一处住所':x.close&&used?'今天的亲密结算已经用过':'';return btn('wish',k,x.name,no||(x.close?'两个人再确认一次，每人经历 +1':'两个人再确认一次，关系 +2'),Boolean(no));}).join(''))+
          (w.open.length>=3?tip('全部完成，最后一个愿望额外加 5 点关系。'):'')+list(btn('drop','','收起这份清单','没有人受罚'));
      }
      const mates=wishMates(core,c),peer=mates.some(p=>p.id===m.peer)?m.peer:mates[0].id,mine=(m.mine||[]).filter(k=>WISHES[k]);
      const row=(attr,k,on,off)=>'<label class="county-opt"><input type="checkbox" '+attr+'="'+k+'" '+(on?'checked':'')+' '+(off?'disabled':'')+'><span>'+WISHES[k].name+'<small>'+(WISHES[k].close?'亲密':WISHES[k].home?'在家':'日常')+'</small></span></label>';
      const head=mates.length>1?core.seg('data-more-set="peer"','和谁一起写',mates.map(p=>[p.id,p.name,'',window.A5Free?.face?.(p)]),peer,esc):tip('和'+E(name(peer))+'一起写。');
      if(!m.sent)return (Number(c.r.wishTotal)?tip('一起完成过 '+Number(c.r.wishTotal)+' 份清单。'):'')+head+'<h4>你的愿望 · '+mine.length+' / 3</h4><div class="a5-free-guests">'+Object.keys(WISHES).map(k=>row('data-more-mine',k,mine.includes(k),mine.length>=3&&!mine.includes(k))).join('')+'</div>'+list(btn('send','','写好了，交换清单',mine.length<3?'再选 '+(3-mine.length)+' 个':'看看对方写了什么',mine.length<3));
      const theirs=theirWishes(c,peer,mine),yes=(m.accept||[]).filter(k=>theirs.includes(k));
      return '<h4>'+E(name(peer))+'写的愿望</h4>'+tip('勾选你也愿意的。没勾的不会再问。')+'<div class="a5-free-guests">'+theirs.map(k=>row('data-more-accept',k,yes.includes(k))).join('')+'</div>'+list(btn('write','','都想好了，对一下答案','对方也会回应你的三个愿望')+btn('back','','改改我写的'));
    }
    const t=window.A5Trip.away(c.a.id),s=innOf(c,t);
    if(s)return s.day===c.day?'':list(btn('morning','','一起吃早饭','精力 +10，关系 +2'));
    return tip('住一晚 ¥'+INN+'，每趟旅行一次。')+list(Object.entries(INNS).map(([k,x])=>{const no=x.close&&used?'今天的亲密结算已经用过':k==='swap'&&!st.other?'先选隔壁房住着谁':c.p.personalBalance<INN?'个人钱包不够':'';return btn('inn',k,x.name+(k==='swap'&&st.other?' · '+E(name(st.other)):''),no||x.note,Boolean(no));}).join(''));
  }
  // 返回 {more} 表示进入下一步，返回 {ids,who,extra} 表示交给 finish。
  function press(core,c,play,st,key,v){
    if(extraOf(play))return extraOf(play).press(core,c,play,st,key,v);
    const m=st.more||{},go=(more,msg='')=>({more:{...m,...more},msg}),picks=m.picks||[];
    if(key==='start')return {more:{on:true,ids:st.ids,picks:[],script:m.script||'reunion',limit:m.limit||'talk'},msg:''};
    if(key==='ready')return go({ready:true});
    if(key==='stop')return {more:{script:m.script,limit:m.limit},msg:'喊停了，两个人都松了口气。没有人受罚。'};
    if(key==='pick'){
      if(play==='dare')return go({picks:[...picks,v]},dareSay(dareRounds(c,m.ids)[picks.length],v));
      if(play==='role'){const b=SCRIPTS[m.script].beats[picks.length],hit=Number(v)===b[2];return go({picks:[...picks,Number(v)]},hit?roleText(b[3],m.ids[0]):name(m.ids[0])+'愣了一下，忍着笑把戏接了下去。');}
      const right=blindGame(c,m.ids).rounds[picks.length];return go({picks:[...picks,v]},v===right?'猜中了，'+name(right)+'小声抗议。':'不是'+name(v)+'。刚才那位是'+name(right)+'。');
    }
    if(key==='end')return {ids:m.ids,who:m.ids,extra:{picks,script:m.script,limit:m.limit,stay:v==='stay'}};
    if(key==='send')return go({sent:true,accept:[]});
    if(key==='back')return go({sent:false});
    if(key==='write'){const mates=wishMates(core,c),peer=mates.some(p=>p.id===m.peer)?m.peer:mates[0]?.id;return {ids:[],who:[peer],extra:{step:'write',peer,mine:m.mine,accept:m.accept}};}
    const w=wishOf(c);
    if(key==='drop')return {ids:[],who:[],extra:{step:'drop'}};
    if(key==='wish')return {ids:[],who:[w?.peer],extra:{wish:v}};
    const mate=window.A5Trip?.away?.(c.a.id)?.mate;
    if(key==='morning')return {ids:[],who:[mate],extra:{step:'morning'}};
    return {ids:v==='swap'?[st.other]:[],who:v==='swap'?[mate,st.other]:[mate],extra:{kind:v}};
  }
  // Home needs only the status. Keep partner names and selections in the play itself.
  function continuing(c,id,core){
    if(extraOf(id))return extraOf(id).continuing(core,c,id);
    if(id==='wish')return Boolean(wishOf(c));
    if(id!=='inn'||!c.r.innStay||innWhy(c))return false;
    return Boolean(innOf(c,window.A5Trip.away(c.a.id)));
  }
  window.A5FreeMore=Object.freeze({kit:Object.freeze({hash,at,name,seedOf,bond,tired,spend,btn,list,line,tip,ending}),continuing,far,slow,nest,heat,tease,glow,cast,show,wit,night,PLAYS,SCRIPTS,WISHES,run,stage,panel,press,dareRounds,blindGame,agrees});
})();
