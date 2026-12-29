'use strict';
// A5.187 新面孔：各有三段故事和一个夜晚；A5.188 加到十位，故事讲完以后还能常来常往。认识以后就是县城里的普通居民，别的玩法也能请。
// 人物由引擎生成，再写上名字和职业；年龄取 24–36 岁。每人每天只进一段，进度存在 a5FreePlay.castBook。
(() => {
  const N=()=>window.N2,fail=msg=>({ok:false,msg});
  // beats：[场面, 三句回答, 最合心意的是第几句, 反应]。flirt 用在今夜剧场的开场。
  const CAST={
    singer:{name:'沈夜阑',gender:'F',job:'酒吧驻唱',tag:'嗓子有点哑，唱情歌从不看人',flirt:'沈夜阑靠着门框，哼了半句没有写完的歌：「后半句，留给你。」',beats:[
      ['散场了，她坐在台边揉脚踝：「你每晚都坐同一个位子。」',['「那里离出口近。」','「那里能看见你换气。」','「酒便宜。」'],1,'她愣了一下，第一次在台下笑了。'],
      ['后台的灯坏了一盏。她背对着你：「裙子后面的扣子，我够不着。」',['你一颗一颗慢慢解，解完就转过身去。','你说去叫人来帮忙。','你说这裙子挺难穿的。'],0,'「你倒是君子。」她说，声音比唱歌的时候还低。'],
      ['凌晨的江边，她把外套分了你一半：「唱了这么多年，没有一首是唱给谁的。」',['「那挺可惜。」','「你可以唱给观众。」','「今晚只有我一个人在听。」'],2,'她凑近你的耳朵，清唱了一整首，没有伴奏。']],
      stay:'她把那首歌的最后一句，唱在了你的嘴唇上。',friend:'她给你留了一个固定的位子，桌上永远有一杯温水。'},
    dancer:{name:'顾盼',gender:'F',job:'舞蹈老师',tag:'腰背笔直，纠正动作时很严格',flirt:'顾盼踢掉鞋子，朝你勾了勾手：「今天不上课，你可以犯规。」',beats:[
      ['她用扇子抬了抬你的下巴：「第一次跳？肩膀别这么紧。」',['「你站这么近，我松不下来。」','「我天生就这样。」','「要学多久？」'],0,'扇子停在半空，她的耳朵先红了。'],
      ['镜子里，她站在你身后，双手扶着你的腰：「跟着我呼吸。」',['你数着拍子。','你盯着自己的脚。','你在镜子里看着她的眼睛。'],2,'两个人的呼吸慢慢合到了一起，谁也没有先动。'],
      ['下课很久了，她还没有关音乐：「最后一支，我来跟，你来带。」',['「我怕踩到你。」','你伸出手，把她带进怀里。','「今天太累了。」'],1,'她闭上眼睛，把全身的重量都交给了你。']],
      stay:'音乐停了，她却说：「别停。」这一次，没有人再数拍子。',friend:'她把舞蹈室的备用钥匙给了你，说镜子前永远有你的位置。'},
    host:{name:'苏晚晴',gender:'F',job:'电台主持',tag:'声音很好听，话说一半会停下来',flirt:'苏晚晴压低了声音，像在念节目的开场白：「各位听众晚安……你，留下。」',beats:[
      ['她摘下耳机：「你在节目里点过歌吧？我记得你的声音。」',['「你记错人了。」','「我也记得你的。每晚都是听着它睡的。」','「信号不太好。」'],1,'她低头整理稿子，把同一页翻了三遍。'],
      ['录音间很小，两把椅子膝盖碰着膝盖。她说：「在这里说什么，外面都听不见。」',['「那我可以说实话了。」','「隔音真好。」','「有点闷。」'],0,'「那你说。」她关掉了麦克风上的红灯。'],
      ['她念完一封没有署名的信，抬头看你：「写信的人说，想知道我笑起来是什么样子。」',['「应该很好看。」','「谁写的？」','「现在知道了。」'],2,'她真的笑了，伸手把那封信折好，放进了贴身的口袋。']],
      stay:'她第一次没有把话说一半。她贴着你的耳朵，把每一句都说完了。',friend:'节目的最后一首歌，从此都是你爱听的。'},
    barman:{name:'陆沉舟',gender:'M',job:'调酒师',tag:'话很少，记得每个人喝什么',flirt:'陆沉舟把一杯没有名字的酒推过来：「照着你调的。有点烈。」',beats:[
      ['他擦着杯子：「你每次都点最烈的，每次都只喝一半。」',['「酒太贵。」','「不好喝。」','「喝醉了，就看不清你了。」'],2,'杯子在他手里转了半圈，差点滑下去。'],
      ['打烊以后，他把袖子卷到手肘：「想学？手给我。」',['你把手放进他的掌心里。','你说看看就好。','你问要不要收学费。'],0,'他从身后环过来，握着你的手摇那只冰凉的酒壶。'],
      ['吧台只剩一盏灯。他尝了一口你调的酒，皱了皱眉：「太甜。」',['「那倒掉吧。」','「是你站得太近了。」','「下次少放糖。」'],1,'他放下杯子，看了你很久：「那我再近一点。」']],
      stay:'吧台上的杯子倒了一只，酒流了一路，他说明天再擦。',friend:'酒单的最后一行，多了一款用你名字起头的酒。'},
    inker:{name:'裴砚',gender:'M',job:'纹身师',tag:'手很稳，下针前一定先问',flirt:'裴砚用指节碰了碰你的锁骨：「这里空着。今晚想留点什么？」',beats:[
      ['他戴上手套：「想纹在哪里？想好了再说，这可是一辈子的事。」',['「随便哪里。」','「你觉得哪里好看？」','「不疼的地方。」'],1,'他认真看了你一圈，最后移开目光，说：「都好看。」'],
      ['他用笔在你肩后画草稿，笔尖很凉：「怕就告诉我，我随时停。」',['「不怕。你画慢一点。」','「快点画完。」','「能擦掉吗？」'],0,'那一笔他画了很久，比需要的久得多。'],
      ['他拉开自己的衣领，锁骨下有一小块空白：「这里一直没想好留给谁。」',['「纹个名字吧。」','「空着也好看。」','你低下头，在那里落了一个吻。'],2,'他的手第一次抖了一下。']],
      stay:'他一处一处地问：「这里可以吗？」你一处一处地答。没有用到针。',friend:'他送了你一张画稿，角落里签着两个人的名字。'},
    lens:{name:'江照野',gender:'M',job:'摄影师',tag:'爱笑，只拍夜里的人',flirt:'江照野晃了晃相机，又把它放下了：「今晚不拍。我想用眼睛看。」',beats:[
      ['他从取景框后面探出头：「别动。你刚才那个表情，很好看。」',['「我没有表情。」','「那你要拍好一点。」','「你一直在看我？」'],2,'他挠了挠头：「被发现了。」'],
      ['暗房里只有一盏红灯，他握着你的手，把相纸浸进药水：「等一下，它自己会出来。」',['你问要等多久。','你说：「我不急。」','你去找电灯开关。'],1,'相纸上慢慢浮出你的侧脸。他看的却不是照片。'],
      ['天台上，他把镜头盖合上：「最后一张底片了。拍什么好？」',['「拍我们两个人。」','「拍月亮。」','「留着吧。」'],0,'快门响的时候，他转过头，吻了你的脸颊。']],
      stay:'红灯下，他说这一次不留底片，只用手记住你。',friend:'他的小影展里，你是唯一没有写价格的那一张。'},
    perfumer:{name:'白芷',gender:'F',job:'调香师',tag:'闻一下就知道你昨晚睡得好不好',flirt:'白芷在你手腕内侧点了一滴香，低头闻了很久：「嗯，是今晚的味道。」',beats:[
      ['她闭着眼睛，凑近你的领口：「别动。你身上有一种味道，我调不出来。」',['「是洗衣液。」','「那你再靠近一点闻。」','「我今天出汗了。」'],1,'她睁开眼睛，离你只有一指宽，忘了退回去。'],
      ['她把试香纸一张张排开：「前调是见面，中调是说话。后调要等很久，才闻得到。」',['「我等得起。」','「哪一瓶最贵？」','「我鼻子不太灵。」'],0,'她把最后一张试香纸收进了自己的袖口。'],
      ['她递来一只没有贴标签的小瓶：「照着你调的。要涂在体温最高的地方。」',['「是手腕吗？」','「我回家再试。」','「那你来涂。」'],2,'她的指尖沾着香，从你的耳后，慢慢滑到了锁骨。']],
      stay:'那瓶香打翻在枕边，后来整间屋子，都是你们两个人的味道。',friend:'她给那瓶香起了名字，只有你们两个人知道是什么意思。'},
    doctor:{name:'唐梨',gender:'F',job:'急诊医生',tag:'下了夜班话特别少，手特别暖',flirt:'唐梨摘下手表，扣在桌上：「今晚没有人能把我叫走。」',beats:[
      ['凌晨的便利店，她捧着一杯热豆浆，差点睡着：「借我靠五分钟。」',['「靠吧，我不动。」','「回家睡吧。」','「这里很吵。」'],0,'她靠了四十分钟，豆浆凉透了，你的肩膀也麻了。'],
      ['她按住你的手腕数脉搏，看着秒针：「有点快。你紧张什么？」',['「我刚跑过来的。」','「可能是咖啡。」','「你松开手，它就慢了。」'],2,'她没有松手，反而又数了一分钟。'],
      ['休息室的门关上了，她背靠着门：「我照顾了一整晚别人。」',['「辛苦了，早点睡。」','「现在换我照顾你。」','「要不要请个假？」'],1,'她把额头抵在你胸口，长长地出了一口气。']],
      stay:'她数过很多人的心跳，今晚第一次，数乱了自己的。',friend:'她手机里的紧急联系人，悄悄换成了你。'},
    cellist:{name:'周叙白',gender:'M',job:'大提琴手',tag:'说话慢，看人的时候很专心',flirt:'周叙白把琴弓放到一边：「今晚不拉琴。我想听听，你是什么声音。」',beats:[
      ['排练厅只剩你们，他让你坐到琴的前面：「抱着它，能感觉到声音。」',['「它好重。」','「它在我怀里发抖。」','「我怕弄坏。」'],1,'他从你身后伸过手来，拉响了最低的那根弦。'],
      ['他的指腹有一层薄茧，停在你的手背上：「会不会太粗了？」',['「有一点。」','「你该涂护手霜。」','你把他的手翻过来，吻了那层茧。'],2,'他的手指蜷了一下，像按错了一个音。'],
      ['散场后，他解开领结：「刚才有一段，我拉错了。你听出来了吗？」',['「听出来了。你在看我。」','「没有，都很好听。」','「哪一段？」'],0,'「是。」他说，「所以拉错了。」']],
      stay:'他很慢，像在拉一首没有人催的曲子，每一个音都要等它落下，才肯给下一个。',friend:'他的谱子空白处，常常写着你说过的一句话。'},
    rider:{name:'程野',gender:'M',job:'机车技师',tag:'手上总有机油，笑起来有点坏',flirt:'程野把头盔扣到你怀里：「先说好，今晚我开慢一点。」',beats:[
      ['他从车底滑出来，脸上蹭了一道油：「你的车没坏啊，你来修什么？」',['「可能是我听错了。」','「那我走了。」','「来看修车的人。」'],2,'他把毛巾搭在头上，挡住了半张脸。'],
      ['山路上，他的声音从前面传来：「抱紧一点，前面有弯。」',['你贴上他的后背，把手收紧了。','你抓住了后座的扶手。','你让他开慢一点。'],0,'那条路其实很直，一个弯也没有。'],
      ['山顶上，他靠着车，把外套披到你身上：「看完日出再走？」',['「太冷了。」','「现在才十一点。你打算怎么等？」','「明天还要上班。」'],1,'他低声笑了，把你连人带外套，一起圈进了怀里。']],
      stay:'那晚的日出你们都没有看到。他说没关系，明天还会有。',friend:'他的车库里，一直挂着一只你尺寸的头盔。'},
    rival:{name:'秦晚',gender:'F',job:'夜场老板',tag:'「月色」的老板娘，黑裙子，从不认输',flirt:'秦晚用鞋尖勾了勾你的椅子腿：「今晚不谈生意。谈你。」',beats:[
      ['她坐在你对面，把两杯一模一样的酒推过来：「一杯是真话，一杯是假话。挑。」',['「两杯都喝。」','「假话。」','「我不喝对手的酒。」'],0,'她笑出了声：「贪心。我喜欢贪心的人。」'],
      ['深夜的「月色」空无一人，她光着脚坐在台阶上，高跟鞋放在一边。',['「你的鞋真高。」','蹲下来，替她揉了揉脚踝','「生意不好？」'],1,'她没有躲，只是把脸转开：「别对我好。我会当真。」'],
      ['她把「月色」的备用钥匙扔给你：「敢不敢来？」',['「这是陷阱吗？」','「明天再说。」','当着她的面，挂在自己脖子上'],2,'她伸手勾住那根绳子，把你慢慢拉到了面前。']],
      stay:'她从来不认输。那天晚上，她在你耳边认了三次。',friend:'两家店之间，后来开了一扇小门，只有你们两个人有钥匙。'},
    cellar:{name:'姜茉',gender:'F',job:'品酒师',tag:'夜阑酒窖的主人，舌头比谁都灵',flirt:'姜茉用拇指擦过你的下唇，尝了尝：「嗯，八二年的。别的味道，是你自己的。」',beats:[
      ['酒窖里很冷，她把披肩分了一半给你：「喝酒之前，要先学会闻。」',['「闻起来像葡萄。」','「我只闻到你。」','「我鼻子塞了。」'],1,'她的杯子停在半空中，忘了接下去要讲什么。'],
      ['她蒙住你的眼睛，把什么凉凉的东西贴在你唇边：「猜。」',['「冰块。」','「不猜，直接喝。」','「再近一点，我才猜得出来。」'],2,'那不是杯子。她很快退开，说你猜错了，声音却在发抖。'],
      ['最里面的那只酒桶上，贴着你的名字：「我替你存的。要十年才能开。」',['「那你要陪我等十年。」','「现在就开。」','「太久了吧。」'],0,'她低下头，把额头靠在你肩上：「我就是这个意思。」']],
      stay:'那天晚上她一滴酒也没有喝，却说自己醉得厉害。',friend:'每年的同一天，她都会从那只桶里取一小杯，两个人分着喝。'},
    hammer:{name:'沈砚秋',gender:'M',job:'拍卖师',tag:'红绳拍卖行的那把槌子，嗓音很低',flirt:'沈砚秋摘下白手套，一根手指一根手指地摘：「有些东西，要不戴手套才能碰。」',beats:[
      ['散场以后，他还站在台上，看着你：「最后一件，还没有人出价。」',['「是什么？」','「我出全部。」','「我没钱了。」'],1,'他手里的槌子轻轻落下：「成交。」台上什么也没有，只有他。'],
      ['他教你看一件瓷器，手覆在你的手背上，沿着瓶身慢慢往下：「要这样，才摸得出真假。」',['「这是假的？」','「我怕摔了。」','「那你呢？让我也摸摸看。」'],2,'他的呼吸乱了一拍。那只花瓶，差一点真的摔了。'],
      ['仓库的灯坏了，他举着手电筒：「这里有一件东西，我从来不卖。」',['照着光走过去，发现是你上次落下的手帕','「很贵吗？」','「带我出去吧。」'],0,'他说：「我问过价。我自己出不起。」']],
      stay:'他的声音在黑暗里比在台上更低。每一个字，都像落槌。',friend:'他的收藏目录里，第一页写的是你的名字，后面写着「非卖」。'},
    captain:{name:'陆远',gender:'M',job:'船长',tag:'夜航画舫的船长，晒得很黑，话不多',flirt:'陆远把船熄了火：「风停了。今晚只能漂着。你怕不怕？」',beats:[
      ['他一只手把你拉上船，另一只手扶住你的腰：「站稳了。」',['「我会游泳。」','「站不稳。你别松手。」','「谢谢船长。」'],1,'他真的没有松手，一直到船开出很远。'],
      ['他把舵让给你，从身后握住你的手：「往左。慢一点。」',['「撞了怎么办？」','「你来开吧。」','往后靠进他怀里：「你说往哪，就往哪。」'],2,'船走得歪歪扭扭的，他也没有纠正。'],
      ['江心下起了雨，他把唯一的雨衣披在你身上，自己淋得透湿。',['掀开雨衣，把他也裹进来','「你快进船舱。」','「我们回去吧。」'],0,'雨衣很小，两个人要贴得很紧，才不会淋湿。']],
      stay:'船在江心漂了一夜。早上靠岸的时候，谁也不知道，是漂到了哪里。',friend:'他在船头刻了一个小小的记号，说那是你第一次站稳的地方。'}
  };
  // 故事讲完以后的日子，每天可以去见一位。
  const AFTER={
    singer:['她在后台给你留了门，妆只卸了一半，就先来抱你。','她把新写的歌词塞给你看，有一句被划掉了，你还是认出了自己的名字。'],
    dancer:['她穿着你的衬衫压腿，问你动作标不标准。','地板上铺了一条毯子，她说今天的课，只教怎么躺着。'],
    host:['节目播到一半，她在放歌的三分钟里，给你打来了电话。','她枕着你的腿念一本书，念到不好意思的地方，就把书盖在了脸上。'],
    barman:['他把打烊的牌子翻得比平时早了一个钟头。','他让你坐在吧台上，仰起头，替你尝了尝唇边的酒。'],
    inker:['他用洗得掉的墨水，在你腰侧画了一朵只有他看得见的花。','他检查你肩上的旧画稿，检查得很慢，也很仔细。'],
    lens:['他把你们的合照洗了出来，夹在暗房最高的那根绳子上。','停电了，他说正好，然后收起了所有的相机。'],
    perfumer:['她蒙住你的眼睛，让你只凭味道，找到她在哪里。','她说今天什么香也没有用，要你自己来确认。'],
    doctor:['她下了夜班直接来找你，鞋都没有脱，就倒进了你怀里。','她替你揉开肩上的结，揉着揉着，就忘了自己是在治病。'],
    cellist:['他用指尖在你背上按着和弦，让你猜是哪一首。','他拉了一首很短的曲子，说剩下的部分，要两个人才能完成。'],
    rider:['他带你去试刚修好的车，绕了县城三圈，也没有找到送你回家的路。','他洗了三遍手才肯碰你，身上还是有一点机油的味道。'],
    rival:['她把两家店的账本扔到一边，说今晚只算一笔账，算你欠她几个吻。','她穿着你的外套在店里走来走去，外套底下是什么，她说要你自己猜。'],
    cellar:['她在你锁骨的凹处倒了一点酒，说这才是最好的杯子。','她让你闭上眼睛尝五种酒，第五种，是她自己。'],
    hammer:['他用那根红绳，把你们两个人的手腕系在了一起，打的是活结，你一拉就开。你没有拉。','他低声替你报价，每报一次，就解开自己一颗扣子。'],
    captain:['他把吊床挂在甲板上，说睡两个人刚好，其实很挤。','他带你去看夜光藻，你们下水的时候，整片水都亮了起来。']
  };
  const KEYS=Object.keys(CAST),CHAPTERS=3,WARM=2;
  window.A5NightCast=kit=>{
  const {at,name,bond,btn,list,line,tip,ending,seedOf}=kit;
  const PLAYS={cast:{name:'新面孔',note:'十四位成年人，各有三段故事，一天一段，最后怎么走由你们决定'}};
  const book=c=>c.r.castBook&&typeof c.r.castBook==='object'&&!Array.isArray(c.r.castBook)?c.r.castBook:{};
  // 别的主角认识过的，同一个人不会再生成一次。
  const resident=(c,key)=>(c.e.state.members||[]).find(p=>p?.nightCast===key)||null;
  function rowOf(c,key){
    const r=Object.hasOwn(book(c),key)?book(c)[key]:null;
    if(!r||typeof r!=='object'||!['step','hits','day'].every(k=>Number.isSafeInteger(r[k]))||r.step<0||r.step>CHAPTERS||r.hits<0)return null;
    return N().lookup(r.id)?.nightCast===key?r:null;
  }
  const put=(c,key,row)=>({castBook:{...book(c),[key]:row}});
  const isKey=key=>typeof key==='string'&&Object.hasOwn(CAST,key);
  function create(c,key){
    const x=CAST[key];
    for(let i=0;i<120;i++){
      const p=c.e.generateRandomCharacter('park',{forceRandom:true,populationNewcomer:true,gender:x.gender});
      if(!p?.id||p.age<24||p.age>36||p.isForeign)continue;
      Object.assign(p,{name:x.name,job:x.job,nightCast:key,bio:x.tag+'。',orientation:'bisexual',status:'single',marital:'未婚',marriageCount:0,exes:[],hasKids:false,divorcedBefore:false,divorcedReturn:false,source:'夜色新识',greeted:true,knownMainTrait:true,needsParentConfirm:false,arrested:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,isUnmarriedPregnant:false});
      if(window.PrivateHistory.grown(p))return p;
    }
    return null;
  }
  function cast(core,c,ids,consent,extra){
    const {step,key}=extra;
    if(!isKey(key))return fail('没有这个人。');
    const x=CAST[key],r=rowOf(c,key);
    if(step==='meet'){
      if(r)return fail('你们已经认识了。');
      const old=resident(c,key);
      if(old?.id===c.a.id)return fail('这就是你自己。');
      if(old&&core.block(c,old,false))return fail(core.block(c,old,false));
      if(!old&&(window.A5Residents?.room?.(c.e)??1)<=0)return fail('县城已经住满了，暂时没有新面孔。');
      return window.M3VenueInvites.saveAction(c.e,()=>{
        const p=old||create(c,key);if(!p)return fail('今晚没有遇到，稍后再来。');
        if(!old){c.e.state.members.unshift(p);window.R4Index?.invalidate?.(c.e);}
        if(!N().recognize(p))return fail('今晚没有说上话，改天再来。');
        N().gainRapport(p.id,15,{affection:false});
        core.savePlay(c,'castMeet',put(c,key,{id:p.id,step:0,hits:0,day:0}));
        return {ok:true,msg:'你认识了'+p.job+x.name+'。'+x.tag+'。'};
      },'保存失败，今晚没有认识新的人。');
    }
    if(!r)return fail('你们还不认识。');
    const act=o=>core.act(c,{ids:[r.id],consent,intimate:false,key:'castDay',err:'保存失败，这一段没有生效。',...o});
    if(step==='talk'||step==='date'){
      if(r.day===c.day)return fail('今天已经见过面了，明天再来。');
      if(step==='talk'){
        if(r.step>=CHAPTERS)return fail('故事已经讲完了。');
        const b=x.beats[r.step];if(![0,1,2].includes(extra.pick))return fail('先想好怎么回答。');
        const hit=extra.pick===b[2];let note='';
        return act({apply:()=>{note='熟悉度 +'+N().gainRapport(r.id,hit?8:3,{affection:false});},save:()=>put(c,key,{...r,step:r.step+1,hits:r.hits+(hit?1:0),day:c.day}),
          msg:()=>(hit?b[3]:x.name+'笑了笑，没有接话，不过也没有走。')+' '+note+'。'});
      }
      if(r.step<CHAPTERS||r.hits>=WARM)return fail('现在不用再约。');
      return act({save:()=>put(c,key,{...r,hits:r.hits+1,day:c.day}),msg:'你们什么也没有安排，只是走了很长一段路。'+x.name+'说，这样反而最好。'});
    }
    if(step!=='end'||r.step<CHAPTERS)return fail('故事还没有讲完。');
    if(!['stay','friend'].includes(extra.how))return fail('请选择怎么走下去。');
    if(r.day===c.day)return fail('让今天的话先沉一沉，明天再来。');
    if(r.end){
      const scene=at(AFTER[key],seedOf(c,'castAfter',[r.id])),stay=extra.how==='stay';
      return ending(core,c,'castEnd',[r.id],consent,{stay,save:put(c,key,{...r,day:c.day,end:r.end==='stay'||stay?'stay':'friend'})},r.hits>=WARM,'还差一点，再约一次吧。',scene+'灯是谁关的，后来谁也说不清。',scene+'你们待到很晚才说再见。',()=>stay?[]:[bond(c,r.id,2)+'。']);
    }
    return ending(core,c,'castEnd',[r.id],consent,{stay:extra.how==='stay',save:put(c,key,{...r,day:c.day,end:r.end==='stay'?'stay':extra.how})},r.hits>=WARM,'还差一点，再约一次吧。',x.stay,x.friend);
  }
  const mark=(c,key)=>{const r=rowOf(c,key);return !r?'还不认识':r.end==='stay'?'一起过过夜':r.end?'朋友':r.step>=CHAPTERS?'故事讲完了':'第 '+(r.step+1)+' / '+CHAPTERS+' 段'+(r.day===c.day?' · 明天继续':'');};
  function stage(core,c,play,st){
    const key=st.more?.key,r=isKey(key)?rowOf(c,key):null;
    if(!r)return {mount:true};
    const why=core.block(c,N().lookup(r.id),false);
    return why?{mount:true,text:why}:{mount:true,fixed:[r.id]};
  }
  function panel(core,c,play,st,esc){
    const m=st.more||{},E=esc,used=c.r.intimateDay===c.day;
    if(!isKey(m.key)){
      const met=KEYS.filter(k=>rowOf(c,k)).length;
      return tip('认识了 '+met+' / '+KEYS.length+' 位。认识以后，别的玩法也能请。')+list(KEYS.map(k=>btn('who',k,CAST[k].name+' · '+CAST[k].job,CAST[k].tag+' · '+mark(c,k))).join(''));
    }
    const key=m.key,x=CAST[key],r=rowOf(c,key),back=btn('who','','看看别人','');
    if(!r)return line(E(x.job+x.name+'。'+x.tag+'。'))+list(btn('meet',key,'过去打个招呼','会成为县城里的新居民')+back);
    const why=core.block(c,N().lookup(r.id),false);if(why)return line(E(why))+list(back);
    const face='<div style="width:112px;margin:6px 0">'+(window.A5Free?.face?.(N().lookup(r.id))||'')+'</div>'+tip(E(x.name+' · '+mark(c,key)));
    if(r.day===c.day)return face+line('今天已经见过了，明天再来。')+list(back);
    if(r.step<CHAPTERS){const b=x.beats[r.step],order=[0,1,2].sort((p,q)=>kit.hash(seedOf(c,'cast',[r.id])+p)-kit.hash(seedOf(c,'cast',[r.id])+q));return face+line(E(b[0]))+list(order.map(i=>btn('talk',i,b[1][i])).join('')+back);}
    const warm=r.hits>=WARM;
    if(r.end&&warm)return face+line(E(at(AFTER[key],seedOf(c,'castAfter',[r.id]))))+list(btn('end','stay','今晚不走了',used?'今天的亲密结算已经用过':'两个人都确认，每人经历 +1',used)+btn('end','friend','陪着待一会儿','不记经历，关系 +2')+back);
    return face+line(warm?E(x.name)+'站在门口，没有说再见，也没有走。':'话都说完了，'+E(x.name)+'还想再多认识你一点。')+
      list((warm?btn('end','stay','留下来过夜',used?'今天的亲密结算已经用过':'两个人都确认，每人经历 +1',used):btn('date','','再约一次，随便走走','不赶时间'))+btn('end','friend','做朋友就很好','不记经历')+back);
  }
  function press(core,c,play,st,key,v){
    const m=st.more||{},r=isKey(m.key)?rowOf(c,m.key):null,who=r?[r.id]:[];
    if(key==='who')return {more:isKey(v)?{key:v}:{},msg:''};
    if(key==='meet')return {newcomer:true,ids:[],who:[],extra:{step:'meet',key:v}};
    if(key==='talk')return {ids:who,who,extra:{step:'talk',key:m.key,pick:Number(v)}};
    if(key==='date')return {ids:who,who,extra:{step:'date',key:m.key}};
    return {ids:who,who,extra:{step:'end',key:m.key,how:v}};
  }
  const continuing=(core,c,id)=>id==='cast'&&KEYS.some(k=>{const r=rowOf(c,k);return r&&!r.end&&r.day!==c.day&&!core.block(c,N().lookup(r.id),false);});
  const flirtOf=id=>{const key=N().lookup(id)?.nightCast;return isKey(key)?CAST[key].flirt:'';};
  return Object.freeze({PLAYS,RUN:{cast},CAST,AFTER,flirtOf,stage,panel,press,continuing});
  };
})();
