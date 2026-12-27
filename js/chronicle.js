'use strict';

// 可重读的来信与县城周历。所有变更属于当前存档槽。
(function () {
  const programs = [
    { id:'tea', name:'茶室慢聊局', icon:'🍵', scene:'teahouse', cost:180, rate:44, capacity:10, perk:'维系会员', desc:'按话题分桌。活动结束后，在库单身会员耐心上升。' },
    { id:'park', name:'江边散步会', icon:'🌿', scene:'park', cost:110, rate:27, capacity:14, outdoor:true, perk:'增加上门客', desc:'开销最小，晴天容纳人数多；下雨会显著减员。' },
    { id:'salon', name:'国际街双语书友会', icon:'📚', scene:'intl_district', cost:330, rate:63, capacity:12, perk:'结识国际嘉宾', desc:'提前准备双语话题，熟悉街区或擅长策划时更容易坐满。' },
    { id:'craft', name:'老街双人手作课', icon:'🧵', scene:'old_town_lane', cost:260, rate:61, capacity:8, perk:'锻炼本领', desc:'小班名额少，但办成后会积累策划经验与口碑。' },
    { id:'market', name:'东门早茶拼桌', icon:'🥟', scene:'market', cost:155, rate:36, capacity:12, outdoor:true,
      perk:'熟悉菜市场', desc:'菜市场摊主帮忙找话题。到场 5 人后，菜市场熟悉度 +9。' },
    { id:'swap', name:'创意园旧物交换', icon:'🎨', scene:'creative_park', cost:285, rate:55, capacity:11,
      perk:'练习识人', desc:'让来客用一件旧物打开话题。到场 5 人后，眼力 +2。' },
    { id:'skillswap', name:'邻里技能互助夜', icon:'🧰', scene:'old_town_lane', cost:210, rate:48, capacity:12,
      perk:'留下志愿网络', desc:'用半小时修伞、教做饭或换一门小手艺。到场至少 6 人，可在三天内复盘时组建志愿小队。' }

  ];
  const pricing = {
    access:{name:'公益友好价',ratio:.68,turnout:2},
    regular:{name:'标准票价',ratio:1,turnout:0},
    premium:{name:'小班精品价',ratio:1.42,turnout:-3}
  };
  const outreach = {
    board:{name:'门口告示',cost:0,turnout:0},
    members:{name:'会员邀请',cost:45,turnout:2},
    partner:{name:'街坊联推',cost:90,turnout:3}
  };
  const BACKUP_FEE=80;
  const collaborations = [
    {id:'river',name:'江边商铺 · 周末散步会',scene:'park',programs:['park'],headcount:6,task:'familiarity',target:8,deposit:120,reward:780,term:9,text:'一起办一场江边散步会，并通过走访拉近和江边商户的关系。'},
    {id:'culture',name:'双语书咖 · 新客见面月',scene:'intl_district',programs:['salon'],headcount:7,task:'international',target:1,deposit:190,reward:1150,term:9,text:'办好双语书友会，并在委托期内为一位外籍客人真实建档。'},
    {id:'teaDesk',name:'老街茶室 · 好邻里周',scene:'teahouse',programs:['tea','craft'],headcount:5,task:'letters',target:2,deposit:90,reward:670,term:9,text:'办慢聊局或手作课，再协助两位街坊处理来信里的难题。'}
  ];
  const followups=[
    {id:'callback',name:'邀请回访',cost:45,desc:'活动之后按报名意愿邀一位新客上门。'},
    {id:'thank',name:'寄感谢卡',cost:35,desc:'在库单身会员耐心 +4。'},
    {id:'round',name:'和场地复盘',cost:0,desc:'活动街区熟悉度 +7，方便下次组织。'},
    {id:'volunteer',name:'组建志愿小队',cost:60,program:'skillswap',minimum:6,desc:'接下来两场其他周历活动预计到场 +2；取消不消耗次数。'}
  ];

  const followupsFor=r=>followups.filter(t=>!t.program||t.program===r?.pid&&r.count>=t.minimum);
  const volunteerCredits=eng=>Math.min(2,Math.max(0,Math.floor(data(eng.state).volunteerCredits||0)||0));

  const C = (label,note,effect={}) => ({label,note,...effect});
  const T = (id,title,desc,choices,when={})=>({id,title,desc,choices,...when});
  const town = [
    T('rain_alley','雨棚下的临时候客点','一场阵雨把排队的客人堵在门口，隔壁愿意借出半间屋。',[C('租下半间屋等雨停','候客挪进屋里，下次有事邻居也愿搭手。',{cost:75,rep:{reliable:3},patience:3}),C('改成短信预约','能避雨的人改约，留下的人有了确定时间。',{rep:{reliable:1}})],{wet:true}),
    T('print_miss','传单印错了名字','新招募传单把预约人的名字错印在样张上，还没发出去。',[C('收回重印并道歉','新样张只留预约编号。',{cost:48,rep:{discreet:4}}),C('停发这一批','销毁样张，重新做一份匿名版。',{rep:{discreet:2}})]),
    T('book_shelf','街口的旧书架','旧书店打算歇业，问你要不要收下靠窗那组书架。',[C('买来做约会话题角','几位老读者来坐了坐，店里多了共同话题。',{cost:90,skill:{planning:2},rep:{prestige:2}}),C('帮它联系社区图书角','书架去了阅览室，有人专程来道谢。',{rep:{conscience:3}})]),
    T('neighbour_noise','隔壁店主来敲门','晚间联谊的聊天声影响邻店收摊，邻居希望改一下时间。',[C('把联谊提前一小时','把场地安排写进预约须知。',{skill:{planning:2},rep:{reliable:2}}),C('借邻店空厢房试办','分流后两边都清静了。',{cost:65,rep:{prestige:3}})]),
    T('porch_post','没署名的感谢卡','门把手上挂着一张感谢卡。写信人没留名字，只说上次被认真听完很难得。',[C('把卡片留在抽屉','不必知道是谁；以后也照样好好听。',{rep:{conscience:2,discreet:1}}),C('摘一句办倾听工作坊','只分享通用方法，不展示手迹和个人细节。',{cost:45,skill:{insight:2,affinity:1}})]),
    T('two_reservations','同一张桌的双份预约','两组客人都收到了同一张茶桌的预约确认。',[C('请一组去隔壁并付茶钱','两组都按时见面。',{cost:96,rep:{reliable:4}}),C('征得同意后错开半小时','提前说清等待时间，送了薄荷糖。',{rep:{reliable:1},patience:2})]),
    T('light_out','街角突然停电','天快黑了，整条街停电。还有两个约见时段没到。',[C('和茶室合办烛光谈话角','双方都愿意更换场地，约见照常。',{cost:68,skill:{planning:2}}),C('逐个通知改期','预留安全照明，街坊没白跑。',{rep:{reliable:3}})]),
    T('festival_table','借一张节日圆桌','社区想借你的长桌办节庆活动，愿意把空位留给单身街坊。',[C('一起布置','捎带办了小场联谊，顺手收了材料补助。',{cost:60,income:120,rep:{prestige:2}}),C('只借桌，不收名单','社区同意不给你任何住户信息。',{rep:{conscience:3,discreet:1}})]),
    T('senior_bus','末班车提前了','车站挂了临时告示，准备参加活动的街坊怕赶不上回程。',[C('和司机沟通临时拼车','结束后有人负责逐一确认到家。',{cost:110,patience:6}),C('把晚场改成下午','有几位退休教师第一次能来参加。',{rep:{reliable:3}})]),
    T('exchange_board','交换愿望的小黑板','国际街书咖提议放一块黑板，让大家写愿意分享的兴趣，不强制留联系方式。',[C('添上双语题签','来往街坊开始在相同兴趣下互相留言。',{cost:80,skill:{affinity:2},rep:{prestige:2}}),C('先试一日匿名版','看出大家爱聊什么，又没有把资料贴出去。',{rep:{discreet:3}})]),
    T('hall_refund','临时取消的会场','原先说好出借的会场要维修，商家愿意赔一点交通费。',[C('退押金并重新订位','店里重新贴了预约单，没人被迫挪时间。',{cost:100,income:125,rep:{reliable:2}}),C('把名额让给下一周','省钱，但耐心差的客人要再安抚。',{patience:-2,skill:{planning:1}})]),
    T('portrait_credit','谁拍的合照','一对嘉宾想把合照送给家里长辈，摄影师问能不能用其中一张做公开样片。',[C('只交付两人的私人版本','不把同意公开当成好人情。',{rep:{discreet:4}}),C('双方确认后另签一份授权','两个人和摄影师都知道授权范围。',{cost:36,rep:{reliable:2,discreet:2}})])
  ];
  const adult = [
    T('first_private_choice','两个人的私密决定','两位成年伴侣私下谈到是否想发生性行为。只有两人都明确愿意才会继续，任一方犹豫或不愿意就停下。',[C('双方确认愿意，淡出本段剧情','两人都明确、自愿地作出决定。剧情淡出；实际发生的经历仅写入两人的私密档案。',{recordIntimacy:true}),C('今天不继续','今晚不发生性行为，彼此仍可好好相处。私密档案不变。')],{min:74,topic:'intimacy'}),

    T('kiss','楼道里的一句「可以吗？」','分别前，一人停下来问：「我想亲你。你也想，还是我该退半步？」对方没有急着回答。',[C('两人都明确愿意，再靠近','他们交换了一个吻，分开前又问了一次对方感受。',{bond:5}),C('今晚只抱一下','对方笑着让开了半步，拥抱在两边都愿意时才发生。',{bond:2})],{min:72}),
    T('staying','钥匙不等于默许','雨夜回不了家，一人提出留宿，也主动说客房已经收拾好。',[C('清醒商量后决定是否同住','两人确认了想法和界线；门关上，画面停在客厅的灯。',{bond:5}),C('住客房，各自休息','第二天照常吃早饭，没有人拿留宿当作别的承诺。',{bond:2})],{min:74}),
    T('morning','清晨那句「我们算什么？」','留宿后的早晨，两个人都清醒。昨晚靠得很近，今天却没人想先替对方定义这段关系。',[C('谈清是否公开和排他','他们先确认彼此想要的关系，再决定什么时候告诉朋友。',{bond:5,compat:3}),C('先不贴标签，但约好再谈','两人把暂时不能承诺的事说清，不用猜。',{bond:2})],{min:75}),
    T('after_drink','微醺的表白','聚会散场，有人酒意上头，想把一直不敢说的话说透。另一人看出此时不适合做承诺。',[C('先送到安全地点，明天再谈','清醒后，两人重新作出决定，没有把醉话当同意。',{bond:4}),C('请可信的朋友来接','今晚不再推进，联络方式也只用于确认安全。',{bond:2})],{min:56}),
    T('privacy','手机相册里的私人照片','成年伴侣愿意一起拍私人纪念照，但有一人不希望照片同步或发送给别人。',[C('只保留双方同意的一张','两边都决定如何保存、删除，不转发。',{bond:3,compat:4}),C('不拍也不追问','对方松了口气，愿意把其他边界也摆到桌面上。',{bond:2})],{min:66}),
    T('separate_room','一扇没有锁的门','感情变近了，一人却想在这次旅行中保留自己的房间和独处时间。',[C('各自订房，约好一起吃早饭','独处不是拒绝，见面也不再是义务。',{cost:90,bond:4,compat:2}),C('改为当天往返','缩短旅行但保留了两人都盼着的散步。',{bond:2})],{min:65}),
    T('desire','想要的速度不一样','一人更愿意表达欲望，另一人却需要更长时间。两人都不想靠猜或勉强继续。',[C('把「愿意」「暂时不想」逐项说清','他们重新找到了同意的部分，暂停没谈拢的事。',{bond:4,compat:5}),C('今天只约会，不继续','说停就停，约会仍然愉快。',{bond:2})],{min:65}),
    T('commitment','想见你，不等于想同居','晚归时两个人都很舍不得分开。一人想同住，另一人担心私人空间和经济压力。',[C('先定一个可以反悔的试住计划','明确了账单、钥匙和随时暂停的约定。',{bond:4,compat:4}),C('维持现状，约好平日见面','暂不合住并没有取消这段关系。',{bond:2})],{min:75}),
    T('affair','藏不住的婚外情','一方承认自己曾在婚姻外发展另一段亲密关系。伴侣不愿在街坊面前被逼着原谅，也不想把孩子卷进来。',[C('中止婚外关系，再决定是否修复','事实被当面说清；安排之后再谈，没人需要当场原谅。',{bond:-8,compat:2,status:'坦白并评估修复'}),C('先分居冷静，分开对账','两人停止混用账目，按约定沟通必要事务。',{bond:-15,compat:-2,status:'分居协商'})],{family:true,married:true,crisis:true}),
    T('affair_follow','坦白之后的第二次见面','之前坦白的婚外关系仍然让人难以信任。有人想复合，另一方觉得需要时间证明。',[C('约定不翻手机，以行为重建信任','安排稳定的沟通时段，不把查手机当作承诺。',{bond:5,compat:3,status:'观察修复中'}),C('确认分居安排，不承诺复合','双方先处理住处和日常开销，不再让家人施压。',{bond:-3,compat:1,status:'继续分居'})],{family:true,married:true,after:'affair'}),
    T('parentage','一份没有血缘的亲子报告','事先同意的检测确认：这个孩子与丈夫没有生物学父子关系。报告没给任何人替家庭作决定的权力，孩子也不该背负成年人隐瞒的后果。',[C('维持照护，成人另谈事实','孩子的作息和接送不变；两名成年人在私下厘清时间线，并商量什么时候和孩子谈。',{bond:-7,compat:2,care:'维持原照护，成人私下商谈'}),C('成人先分开住，固定孩子的日程','两人先约定照护和费用，确认熟悉的大人仍然负责接送。',{bond:-13,compat:0,care:'成年人分居，孩子日程与照护固定'})],{family:true,married:true,children:true}),
    T('care_follow','孩子只想知道谁来接','成年人还没谈拢亲密关系，孩子只问：「星期四谁来接我？」他们明白照护承诺不能跟着争吵变。',[C('定一份两周照护表','把接送、临时情况和孩子能找谁写清楚，再约成人谈话。',{bond:3,compat:4,care:'按两周照护表执行'}),C('由熟悉的照护人维持日常','先把作息、课业和既定承诺稳住，不要求孩子站队。',{bond:2,compat:2,care:'熟悉照护人维持日常'})],{family:true,married:true,children:true,after:'parentage'}),
    T('intimacy_mismatch','性生活步调不合','同居几个月后，一人希望性生活更频繁，另一人觉得自己每次说累了都像在交差。两个人都想把话说清楚。',[C('约好开口方式，不定频次指标','约会不是任务。可以提议，也可以毫无负担地说不。',{bond:4,compat:5,trust:3,agreement:'不把性生活当指标；每次都可以自由提议或拒绝。'}),C('先暂停几天，保留拥抱和陪伴','他们把亲密和必须发生什么分开，又重新找回愿意靠近的感觉。',{bond:2,compat:4,agreement:'先暂停性生活，保留双方都愿意的陪伴。'})],{min:60,topic:'intimacy'}),
    T('withdraw_consent','刚才愿意，现在想停','两位成年人原本都有意亲近，一人突然觉得不自在，说想停一停。另一人意识到刚才的「可以」不能替代现在的同意。',[C('立刻停下，问需要空间还是陪伴','没有追问理由，也没有把停止理解成拒绝这段关系。',{bond:4,trust:5,agreement:'任一方说停就停，不需要解释。'}),C('各自休息，明天清醒地聊','他们没继续当晚的话题，约好在不紧张的时候再说。',{bond:2,compat:2,agreement:'出现不适就暂停，另约安静的谈话时间。'})],{min:63,topic:'intimacy'}),
    T('overnight_privacy','留宿之后的边界','彼此已经亲密过，但一个人习惯独自醒来，另一个人把同床到天亮看成被在乎的证明。谁也不想因为这件事被指责。',[C('把过夜、独处和承诺分开谈','想睡在一起时开口邀请，想独处时提前说明，这两件事都不代表爱得多或少。',{bond:4,compat:4,agreement:'过夜和同床需要当晚确认，不自动变成承诺。'}),C('分房试一周，早上一起吃饭','他们给这个安排留了退出的空间，也给了彼此稳定的见面时间。',{bond:2,trust:3,agreement:'试行分房，可随时调整；早晨照常一起吃饭。'})],{min:67,topic:'intimacy'}),
    T('long_dry_spell','好久没有亲密接触','一对夫妻为工作、孩子和家务奔波，好久没谈性生活。有人感到孤单，有人则害怕开口就要给出决定。',[C('先谈累在哪里，再谈想怎样亲近','两人先重新分配家务，留出相处的时间，不许诺一个必须实现的结果。',{bond:4,compat:5,agreement:'先调节家务和休息，再由双方决定亲密节奏。'}),C('同意暂时不推进，约下次谈话','这不是无限期回避；他们当场写下下次愿意一起聊的日子。',{bond:2,trust:3,agreement:'本周不施压，下次谈话重新确认。'})],{min:55,married:true,topic:'intimacy'}),
    T('phone_passcode','密码是不是爱你的证明','争吵后，一人想用交换手机密码证明彼此没秘密。另一人说自己还有朋友的私信和未分享的日记。',[C('不查设备，直接问让人不安的事','双方把「担心被背叛」和「有权看所有消息」区分开。',{bond:3,trust:5,agreement:'不要求交密码或查私信；担心时主动对话。'}),C('只共享共同事务的联系方式','账单和紧急联络有单独渠道，私人消息仍归各自。',{bond:2,compat:4,agreement:'只共享紧急联络和共同账单，不共享私人设备。'})],{min:52,topic:'privacy'}),
    T('private_story','聚会上的卧室玩笑','一人在朋友聚会上把两人私生活的细节当笑话讲。伴侣没当场拆台，回家后才直说这让自己很不舒服。',[C('私下道歉，并请在场朋友不要转述','说话的人不以「只是开玩笑」开脱，也不把伴侣的感受再讲给别人。',{bond:3,trust:5,agreement:'私生活不拿来做公开谈资，分享前逐次询问。'}),C('停止同类玩笑，列出哪些话题不公开','对方可以不解释原因；双方已约好以后先征求同意。',{bond:2,compat:3,agreement:'朋友面前不讨论亲密细节；拒绝分享不必解释。'})],{min:55,topic:'privacy'}),
    T('open_boundary','只想谈谈开放关系','一方提出想讨论是否能接受开放关系，另一方把排他性看作重要承诺。两人的意见不一样，也都不该被逼着同意。',[C('不更改现有承诺，把分歧说清','讨论不是同意。双方愿意继续谈，但在有共同决定前不改变约定。',{bond:3,compat:4,agreement:'现有排他约定继续有效；变更需双方明确同意。'}),C('允许彼此不同，重新评估关系','两人没有假装点头，也没有把不合适当作谁更坏。',{bond:-2,trust:3,agreement:'暂不改变关系约定，冷静后评估能否继续。'})],{min:65,topic:'ethics'}),
    T('ex_contact','与前任见面要不要说','一方为了归还旧物要见前任。现任不介意见面本身，更在意事后才知道，觉得自己被当作无关的人。',[C('提前告知必要事实，不交出聊天记录','关系约定从「瞒着」改成「说清楚」，透明不是交出所有隐私。',{bond:3,trust:4,agreement:'会影响关系的重要会面提前说明，尊重第三方隐私。'}),C('约在公共场所，处理完旧物就结束','旧物归还，但两位伴侣仍把过去的顾虑说了一遍。',{bond:2,compat:3,agreement:'一次性处理旧物；边界和顾虑由双方事先谈清。'})],{min:60,topic:'ethics'}),
    T('favor_debt','我为你付钱，你该答应吗','家里一笔开销由一方先垫，吵架时却被拿来暗示对方应该在私生活上更配合。听到这句话，另一人明确拒绝交换。',[C('把欠款和亲密分开，重新谈还款','两人把钱的事写清，撤回带条件的要求，不用亲密换人情。',{bond:-3,trust:4,agreement:'钱、礼物和照顾不交换亲密；金钱另立清楚的约定。'}),C('暂停同住安排，请可信的第三方陪谈','不会当场要求原谅，先让双方都能在没有压力的环境下表达。',{bond:-4,compat:2,agreement:'暂停同住和借贷决定，谈判不得附带亲密条件。'})],{min:45,topic:'ethics'}),
    T('blended_home','谁有权为重组家庭作主','婚后，孩子长期和两人一起住。一方想把照护和零用钱按血缘区分，另一方担心这样会让孩子把大人的矛盾看成自己的错。',[C('先统一日常照护底线','两个人明确接送、看病和功课由谁负责，不把关系远近写成不同的待遇。',{bond:3,compat:5,care:'按统一的日常照护安排，不以血缘区别对待。',agreement:'孩子的基本照护优先，大人私下处理钱和边界。'}),C('分开算私人赠与，保持共同照护','各自的钱可以有边界；共同承诺的照护仍然兑现。',{bond:2,trust:4,care:'共同承担既有照护，各自赠与不影响基本安排。',agreement:'私人赠与和共同照护分开，承诺过的事照常做。'})],{min:53,family:true,married:true,children:true,topic:'family'})

  ];
  const list = [...town,...adult];
  const adultTopics={love:'恋爱与承诺',intimacy:'亲密与性生活',privacy:'隐私与私生活',ethics:'伦理与道德',family:'家庭隐情'};
  const topicOf = event => event?.topic || (event?.family?'family':'love');
  const byId = id => list.find(x=>x.id===id);
  const cap = (x, lo=0, hi=100) => Math.max(lo,Math.min(hi,x));
  const wet = s => ['rainy','snowy'].includes(s.weather);

  function data(s) {
    let b=s.countyV28;
    if (!b || typeof b!=='object' || Array.isArray(b)) b=s.countyV28={};
    b.adults=b.adults===true;
    if (!Array.isArray(b.inbox)) b.inbox=[];
    if (!Array.isArray(b.history)) b.history=[];
    if (!b.townSeen || typeof b.townSeen!=='object') b.townSeen={};
    if (!b.adultSeen || typeof b.adultSeen!=='object') b.adultSeen={};
    if (!Array.isArray(b.programLog)) b.programLog=[];
    if (!Array.isArray(b.lifeLog)) b.lifeLog=[];
    if (!Array.isArray(b.collabLog)) b.collabLog=[];
    if (!b.collabCooldowns || typeof b.collabCooldowns!=='object') b.collabCooldowns={};
    if (!Number.isFinite(b.lastAgenda)) b.lastAgenda=-999;
    if (!Number.isFinite(b.lastAdult)) b.lastAdult=-999;
    if (!Number.isFinite(b.serial)) b.serial=1;
    return b;
  }
  const isAdult = c => Boolean(c && Number.isFinite(c.age) && c.age >= 18);
  const isChild = c => Boolean(c && typeof c.id==='string');
  const nonBiologicalChild=pair=>window.FamilyLife?.confirmedNonBiologicalChildren?.(pair)?.[0];
  function findPair(eng, row) {
    if (!row || !row.pairId) return null;
    const arr=row.married ? eng.state.marriages : eng.state.dating;
    const pair=(arr||[]).find(p=>p && p.id===row.pairId);
    const grown=p=>window.PrivateHistory?.grown?window.PrivateHistory.grown(p):isAdult(p);
    if (!pair || (row.married && (eng.isMarriageArchived(pair)||pair.forced)) || !grown(pair.male) || !grown(pair.female)) return null;
    return pair;
  }
  function privateStoryAllowed(eng,pair) {
    return Boolean(pair&&!pair.forced&&pair.male.id!==pair.female.id&&
      (!(eng.state.marriages||[]).includes(pair)||!window.M3123Harmony?.hasBarrier(eng,pair))&&
      [pair.male,pair.female].every(p=>p.privateDailyIntimacyPreference!==false&&
        !(window.TodayPressure?.blocked(eng,p)??p.countyHouseholdPressure))&&
      !['male','female'].some(role=>pair.spouseIntimacyPrefs?.[role]==='no')&&
      !window.FamilyLife?.related?.(eng,pair.male.id,pair.female.id)&&
      (!pair.male.intimacyConfirmed||!pair.female.intimacyConfirmed));
  }
  function context(eng, ranked, sandbox=false) {
    const s=eng.state,b=data(s);
    const items=[...(s.marriages||[]).map(p=>({married:true,pairId:p?.id})),...(s.dating||[]).map(p=>({married:false,pairId:p?.id}))];
    for(const row of items){
      const p=findPair(eng,row);
      if(!p || (ranked.married && !row.married) || (ranked.children && !(p.children||[]).some(isChild))) continue;
      const val=row.married?p.satisfaction:p.affection;
      if (!sandbox && ((ranked.min && (val||0)<ranked.min) || (ranked.crisis && (p.compatibility||0)>69))) continue;
      const k=ranked.id+'|'+p.id;
      if (ranked.after && !(b.adultSeen[ranked.after+'|'+p.id]>0)) continue;
      if (ranked.children && p.male.gender===p.female.gender) continue;
      if (ranked.id==='first_private_choice' && !privateStoryAllowed(eng,p)) continue;
      if (['parentage','care_follow'].includes(ranked.id)&&!nonBiologicalChild(p))continue;
      if (!sandbox && (b.adultSeen[k] || b.inbox.some(i=>i && i.pairId===p.id))) continue;
      return row;
    }
    return null;
  }
  function enqueue(s, ev, row={}) {
    const b=data(s);
    const entry={id:'county_'+b.serial++,eventId:ev.id,day:s.day,...row};
    b.inbox.push(entry);
    return entry;
  }
  function invitePrivateStory(eng,pairId,married) {
    const s=eng.state,b=data(s),row={pairId,married:married===true};
    const ev=byId('first_private_choice'),pair=findPair(eng,row);
    if(!b.adults||!privateStoryAllowed(eng,pair)||!((row.married?pair.satisfaction:pair.affection)>=ev.min))
      return {ok:false,msg:'需要两位成年、自愿的伴侣，且好感或满意度至少 74。'};
    if(b.adultSeen[ev.id+'|'+pairId])return {ok:false,msg:'两人已处理过这次决定。'};
    if(b.inbox.some(x=>x.pairId===pairId&&x.eventId===ev.id))return {ok:true,msg:'已有待处理的私密来信。'};
    if(b.inbox.length>=12)return {ok:false,msg:'来信箱已满，请先处理现有来信。'};
    enqueue(s,ev,row);
    eng.saveGame();
    return {ok:true,msg:'已收到私密来信，还没有发生性行为。'};
  }
  function readInbox(eng) {
    const b=data(eng.state);
    return b.inbox.map(row=>{
      const ev=row && byId(row.eventId);
      if(!ev) return null;
      const mature=adult.includes(ev);
      const pair=mature?findPair(eng,row):null;
      if(ev.id==='first_private_choice'&&!privateStoryAllowed(eng,pair))return null;
      if(['parentage','care_follow'].includes(ev.id)&&!nonBiologicalChild(pair))return null;
      if(mature && (!b.adults || !pair || (ev.children && (pair.male.gender===pair.female.gender || !(pair.children||[]).some(isChild))))) return null;
      return {row,ev,pair,mature};
    }).filter(Boolean);
  }
  function setAdults(eng, enabled) {
    const b=data(eng.state);
    b.adults=enabled===true;
    if(!b.adults) b.inbox=b.inbox.filter(x=>x && !adult.includes(byId(x.eventId)));
    eng.saveGame();
    return b.adults;
  }
  function log(eng, event, choice, note, mature) {
    const s=eng.state,b=data(s);
    b.history.unshift({day:s.day,title:event.title,choice,note,adult:mature});
    if(b.history.length>25) b.history.length=25;
    // 私密剧情只保留在可隐藏的来信记录，不散落到常规街坊日志。
    if (!mature) eng.addEventLog('县城来信', event.title+'：'+note,'general');
    eng.recordWeeklyProgress('goal_events',1);
  }
  function deltaMoney(eng,cost,income) {
    const s=eng.state;
    s.money += (income||0)-(cost||0);
    s.stats.totalExpense=(s.stats.totalExpense||0)+(cost||0);
    s.stats.totalIncome=(s.stats.totalIncome||0)+(income||0);
  }
  function resolve(eng,id,index) {
    const s=eng.state,b=data(s),active=readInbox(eng).find(e=>e.row.id===id);
    if(!active)return {ok:false,msg:'这封来信当前不可处理。'};
    const {row,ev,pair,mature}=active;
    const c=index===-1 ? C('收起不处理','这件事暂不由事务所介入。') : ev.choices[index];
    if(!c)return {ok:false,msg:'请选择一个有效选项。'};
    if ((c.cost||0)>s.money && c.cost) return {ok:false,msg:'资金不足，可以选择不花钱的方案。'};
    if(c.recordIntimacy&&!window.PrivateHistory.record(eng,pair))return {ok:false,msg:'目前不能登记这段经历。'};
    b.inbox=b.inbox.filter(x=>x!==row);
    if(mature) b.adultSeen[ev.id+'|'+pair.id]=index===-1 ? -(s.day||1) : (s.day||1);
    else {
      b.townSeen[ev.id]=s.day||1;
      if(index>=0 && b.collab && s.day<=b.collab.due) b.collab.letters=(b.collab.letters||0)+1;
    }
    deltaMoney(eng,c.cost,c.income);
    if(c.rep) eng.changeReputation(c.rep,ev.title);
    if(c.skill) for(const [k,v] of Object.entries(c.skill)) s.skills[k]=cap((s.skills[k]||0)+v,1);
    if(c.patience) for(const m of s.members||[]) if(m.status==='single')m.patience=cap((m.patience||0)+c.patience);
    if(pair) {
      const key=row.married?'satisfaction':'affection';
      if(c.bond) pair[key]=cap((pair[key]||0)+c.bond);
      if(c.compat) pair.compatibility=cap((pair.compatibility||0)+c.compat);
      if(c.trust)for(const ch of [pair.male,pair.female])ch.trust=cap((ch.trust||0)+c.trust);
      if(c.status||c.care||index!==-1) {
        pair.countyRelationship=pair.countyRelationship||{};
        // 不把某一次选择当作原谅、离婚或变更监护的法律结果。
        if(c.status) pair.countyRelationship.status=c.status;
        if(c.care) pair.countyRelationship.carePlan=c.care;
        if(c.agreement){
          pair.countyRelationship.agreements ||= {};
          pair.countyRelationship.agreements[topicOf(ev)]={note:c.agreement,day:s.day};
        }
        if(c.care&&['parentage','care_follow'].includes(ev.id)){
          const child=nonBiologicalChild(pair);
          if(child){
            child.countyCarePlan=c.care;
            if(ev.id==='parentage'){
              const husband=[pair.male,pair.female].find(p=>p.gender==='M');
              window.FamilyLife.setHusbandKnowledge(eng,pair.id,husband?.id,child.id,true,{save:false});
            }
          }
        }
      }
    }
    log(eng,ev,c.label,c.note,mature);
    eng.saveGame();
    return {ok:true,msg:c.note};
  }
  function termsFor(p,draft={}) {
    const price=Object.hasOwn(pricing,draft?.price)?draft.price:'regular';
    const promo=Object.hasOwn(outreach,draft?.promo)?draft.promo:'board';
    const backup=p.outdoor && draft?.backup===true;
    const fee=p.cost+outreach[promo].cost+(backup?BACKUP_FEE:0);
    const ticket=Math.max(1,Math.round(p.rate*pricing[price].ratio));
    return {price,promo,backup,fee,ticket};
  }
  function forecast(eng,p,draft={},badWeather=wet(eng.state)) {
    const s=eng.state, terms=termsFor(p,draft);
    const local=s.scenes[p.scene]?.familiarity||0;
    const sheltered=Boolean(p.outdoor&&badWeather&&terms.backup);
    const capCount=sheltered?Math.min(p.capacity,8):p.capacity;
    const raw=4+local/13+(s.skills.planning||0)/24+(eng.getTotalReputation()||0)/110
      +pricing[terms.price].turnout+outreach[terms.promo].turnout-(p.outdoor&&badWeather?(sheltered?1:5):0);
    const volunteer=p.id!=='skillswap'&&volunteerCredits(eng)>0&&draft.volunteer!==false;
    const turnout=cap(Math.round(raw+(volunteer?2:0)),1,capCount), low=cap(turnout-2,1,capCount),high=cap(turnout+2,1,capCount);
    return {low,high,turnout,capCount,sheltered,volunteer,...terms,breakEven:Math.ceil(terms.fee/terms.ticket)};
  }
  function plan(eng,id,draft={}) {
    const s=eng.state,b=data(s),p=programs.find(x=>x.id===id);
    if(!p||!window.GAME_CONFIG.SCENES[p.scene]) return {ok:false,msg:'活动不存在。'};
    if(b.program || s.day<b.lastAgenda+7)return {ok:false,msg:'周历最多安排一场活动，每七天可再预约。'};
    if(s.level<window.GAME_CONFIG.SCENES[p.scene].unlockLevel)return {ok:false,msg:'先解锁活动场地。'};
    const term=termsFor(p,draft);
    if(s.money<term.fee)return {ok:false,msg:'经费不足，可换宣传方案或不订备用场地。'};
    deltaMoney(eng,term.fee,0);
    b.program={id,day:s.day+1,prepaid:term.fee,price:term.price,promo:term.promo,backup:term.backup,ticket:term.ticket,
      volunteer:id!=='skillswap'&&volunteerCredits(eng)>0,runId:'program_'+b.serial++};
    b.lastAgenda=s.day;
    eng.saveGame();
    return {ok:true,msg:'已预约明天，预付 ¥'+term.fee+'。'};
  }

  function calendar(eng) {
    const s=eng.state,b=data(s), c=collabView(eng), days=[];
    const week=window.GAME_CONFIG.WEEKDAYS||[];
    for(let day=s.day;day<s.day+7;day++){
      const cards=[];
      if(b.program?.day===day){
        const p=programs.find(x=>x.id===b.program.id);
        if(p)cards.push({type:'booking',label:p.name+' · 活动结算'});
      }
      if(c?.active.due===day) cards.push({type:'deadline',label:c.def.name+' · 截止'});
      if(c?.ready && day===s.day)cards.push({type:'claim',label:'联办已达标，可领取合作款'});
      const fits=(day===Math.max(s.day,b.lastAgenda+7))&&(!b.program||day>b.program.day);
      if(fits)cards.push({type:'open',label:day===s.day?'今天可以预约':'下一场可预约'});
      const visits=b.programLog.filter(r=>r?.runId&&!r.followup&&r.day+3===day);
      for(const r of visits)cards.push({type:'deadline',label:r.name+' · 复盘最后一天'});
      days.push({day,weekday:week[(day-1)%7]||'',today:day===s.day,cards});
    }
    return days;
  }

  function collabView(eng) {
    const s=eng.state, active=data(s).collab;
    const def=active && collaborations.find(x=>x.id===active.id);
    if(!def)return null;
    const progress=def.task==='familiarity'?Math.max(0,(s.scenes[def.scene]?.familiarity||0)-active.baseline)
      : (def.task==='international'?(active.registrations||[]).length:active.letters||0);
    const target=def.task==='familiarity' ? Math.min(def.target,Math.max(0,100-active.baseline)) : def.target;
    const complete=active.best>=def.headcount && progress>=target;
    return {def,active,progress,target,complete,ready:s.day<=active.due&&complete};
  }
  function collabStart(eng,id) {
    const s=eng.state,b=data(s),def=collaborations.find(x=>x.id===id);
    if(!def)return {ok:false,msg:'找不到该联办项目。'};
    if(b.collab)return {ok:false,msg:'请先完成或退出当前联办项目。'};
    if(s.day<(b.collabCooldowns[id]||0))return {ok:false,msg:'这家店暂时没有新档期。'};
    if(s.level<window.GAME_CONFIG.SCENES[def.scene].unlockLevel)return {ok:false,msg:'须先解锁合作街区。'};
    const base=s.scenes[def.scene]?.familiarity||0;
    if(s.money<def.deposit)return {ok:false,msg:'周转金不足。'};
    deltaMoney(eng,def.deposit,0);
    b.collab={id,start:s.day,due:s.day+def.term,baseline:base,best:0,letters:0,registrations:[]};
    b.collabCooldowns[id]=s.day+14;
    eng.saveGame();
    return {ok:true,msg:'已接联办项目，请在第 '+b.collab.due+' 天前完成两项目标。'};
  }
  function finishCollab(eng,action) {
    const s=eng.state,b=data(s),c=collabView(eng);
    if(!c)return {ok:false,msg:'没有待结算的联办项目。'};
    if(action!=='abandon'&&action!=='expired'&&action!=='claim')return {ok:false,msg:'未知项目操作。'};
    if(action==='claim'&&!c.ready)return {ok:false,msg:'两项条件尚未完成，或已过期限。'};
    if(action==='expired'&&s.day<=c.active.due)return {ok:false,msg:'项目尚未到期。'};
    delete b.collab;
    const completed=action==='claim'||(action==='expired'&&c.complete);
    if(completed){
      deltaMoney(eng,0,c.def.reward);
      eng.changeReputation({reliable:4,prestige:2},c.def.name);
    }
    b.collabLog.unshift({day:s.day,title:c.def.name,result:completed?'达标结款':(action==='expired'?'已到期':'已退出'),net:(completed?c.def.reward:0)-c.def.deposit});
    b.collabLog=b.collabLog.slice(0,8);
    eng.addEventLog('街坊联办',c.def.name+'：'+b.collabLog[0].result,'general');
    eng.saveGame();
    return {ok:true,msg:completed?'两项目标均已完成，联办结款 +¥'+c.def.reward+'。':'联办已结束，筹备支出不退。'};
  }
  function recordRegistration(eng,ch) {
    const s=eng.state,b=data(s),c=b.collab;
    if(c?.id!=='culture'||s.day>c.due||!ch?.isForeign)return;
    const ids=c.registrations||(c.registrations=[]);
    if(!ids.includes(ch.id))ids.push(ch.id);
  }
  function leadFromProgram(eng,p) {
    if(window.A5Residents?.room(eng)<=0)return;
    const ch=eng.generateRandomCharacter(p.scene,{forceRandom:true,forceInternational:p.id==='salon'});
    ch.source=p.name+'回访';ch.walkInType='self';ch.walkInTypeLabel='活动回访';
    eng.state.walkIns.push(ch);
  }
  function followup(eng,runId,id) {
    const s=eng.state,b=data(s),r=b.programLog.find(x=>x&&x.runId===runId),task=followupsFor(r).find(t=>t.id===id);
    if(!r||!task||r.followup||r.day+3<s.day)return {ok:false,msg:'这场活动已经复盘，或回访已过三天。'};
    if(s.money<task.cost)return {ok:false,msg:'没有足够的回访经费。'};
    const p=programs.find(x=>x.id===r.pid);
    if(!p)return {ok:false,msg:'旧活动没有保存场地信息，不能追加回访。'};
    if(id==='callback'&&s.pausedOrders)return {ok:false,msg:'先恢复接单，再邀请来访。'};
    if(id==='callback'&&r.count<4)return {ok:false,msg:'这场活动到场不足四位，暂无合适的新客线索。'};
    r.followup=id;r.net-=task.cost;
    deltaMoney(eng,task.cost,0);
    if(id==='callback')leadFromProgram(eng,p);
    if(id==='thank')for(const member of s.members)if(member.status==='single')member.patience=cap((member.patience||0)+4);
    if(id==='round'&&s.scenes[p.scene])s.scenes[p.scene].familiarity=cap((s.scenes[p.scene].familiarity||0)+7);
    if(id==='volunteer')b.volunteerCredits=2;
    eng.addEventLog('活动复盘',r.name+'：'+task.name,'general');
    eng.saveGame();
    return {ok:true,msg:'已完成复盘：'+task.desc};
  }
  function cancel(eng) {
    const b=data(eng.state),q=b.program;
    if(!q)return {ok:false,msg:'当前没有待办活动。'};
    const refund=Math.floor(q.prepaid*.6);
    // 退款冲减支出，不把自己的预付款计成营业收入。
    eng.state.money+=refund;
    eng.state.stats.totalExpense=Math.max(0,(eng.state.stats.totalExpense||0)-refund);
    delete b.program;eng.saveGame();
    return {ok:true,msg:'已取消，退回 ¥'+refund+'；本周档期仍计入冷却。'};
  }
  function settle(eng) {
    const s=eng.state,b=data(s),q=b.program;
    if(q && s.day>=q.day){
      delete b.program;
      const p=programs.find(x=>x.id===q.id);
      if(p){
        const f=forecast(eng,p,{...q,volunteer:q.volunteer===true}),count=cap(f.turnout+Math.floor(Math.random()*5)-2,1,f.capCount);
        const income=count*(q.ticket||f.ticket), net=income-q.prepaid;
        deltaMoney(eng,0,income);
        if(f.volunteer)b.volunteerCredits=volunteerCredits(eng)-1;
        if(count>=5){
          eng.changeReputation({reliable:2,prestige:(p.id==='salon'?4:2)+(f.price==='premium'?1:0)},p.name);
          if(p.id==='tea'||f.promo==='members')for(const ch of s.members||[])if(ch.status==='single')ch.patience=cap((ch.patience||0)+(p.id==='tea'?5:3));
          if(p.id==='craft')s.skills.planning=cap((s.skills.planning||0)+2,1);
          if(p.id==='market' && s.scenes.market)s.scenes.market.familiarity=cap((s.scenes.market.familiarity||0)+9);
          if(p.id==='swap')s.skills.insight=cap((s.skills.insight||0)+2,1);
          if((p.id==='salon'||p.id==='park'||f.promo==='partner')&&!s.pausedOrders)leadFromProgram(eng,p);
        }
        const joint=b.collab&&collaborations.find(x=>x.id===b.collab.id);
        if(joint && s.day<=b.collab.due && joint.programs.includes(p.id))b.collab.best=Math.max(b.collab.best||0,count);
        b.programLog.unshift({day:s.day,pid:p.id,runId:q.runId||'program_'+b.serial++,name:p.name,count,net,income,
          ticket:q.ticket||f.ticket,prepaid:q.prepaid,sheltered:f.sheltered,price:f.price,promo:f.promo,volunteer:f.volunteer});
        b.programLog=b.programLog.slice(0,8);
        eng.addEventLog('社区周历',p.name+'：到场 '+count+' 人，净收支 '+net+' 元。','general');
      }
    }
    if(b.collab && s.day>b.collab.due)finishCollab(eng,'expired');
    b.inbox=b.inbox.filter(row=>row && byId(row.eventId) && s.day-row.day<=5);
    const count=b.inbox.filter(row=>!adult.includes(byId(row.eventId))).length;
    if(count<3 && (s.day===2 || s.day%3===2)){
      let open=town.filter(ev=>!b.townSeen[ev.id]&&!b.inbox.some(x=>x.eventId===ev.id)&&(!ev.wet||wet(s)));
      if(open.length) enqueue(s,open[Math.floor(Math.random()*open.length)]);
    }
  }
  function evening(eng) {
    const s=eng.state,b=data(s);
    if (!b.adults||s.period!==2||s.day<5||s.day<b.lastAdult+4||readInbox(eng).some(e=>e.mature))return;
    const choices=adult.map(ev=>({ev,row:context(eng,ev)})).filter(a=>a.row);
    if(choices.length) {
      const followUps=choices.filter(a=>a.ev.after);
      const selection=followUps.length?followUps:choices;
      const pick=selection[Math.floor(Math.random()*selection.length)];
      enqueue(s,pick.ev,pick.row);
      b.lastAdult=s.day;
    }
  }
  function sandboxEvent(eng,id) {
    if (!eng.canUseSandboxTools())return {ok:false,msg:'请先进入沙盒工具。'};
    const s=eng.state,b=data(s),ev=byId(id);
    if(!ev)return {ok:false,msg:'找不到测试事件。'};
    let row={};
    if(adult.includes(ev)){
      if(!b.adults)return {ok:false,msg:'先在县城来信开启成人剧情。'};
      row=context(eng,ev,true);
      if(!row&&id==='parentage'){
        // Only this test command seeds a separate child; never relabel an existing one.
        const family=(s.marriages||[]).find(m=>findPair(eng,{pairId:m.id,married:true})&&
          [m.male,m.female].some(p=>p.gender==='M')&&[m.male,m.female].some(p=>p.gender==='F')&&
          window.FamilyLife.reservedChildren(eng,m)<4);
        if(family){
          const mother=[family.male,family.female].find(p=>p.gender==='F');
          family.children ||= [];
          family.children.push({id:'kid_'+(eng.uid++),nickname:'小满',gender:'f',age:0,birthYear:s.year,birthMonth:s.month,
            birthDay:s.dayOfMonth,lastAgedYear:s.year,fromPreMarriage:true,biologicalToHusband:false,
            householdParentIds:[mother.id,'background_parent_'+(eng.uid++)],householdParentLabels:[mother.name,'周明远']});
          window.FamilyGrowth.syncHousehold(family);
          row=context(eng,ev,true);
        }
      }
      if(!row)return {ok:false,msg:'缺少符合条件的成年伴侣、孩子或前置来信，请先使用对应剧本或处理前置情节。'};
    }
    if(b.inbox.length>=12)return {ok:false,msg:'测试来信已满，请先处理几封。'};
    enqueue(s,ev,row);eng.saveGame();
    return {ok:true,msg:'已把「'+ev.title+'」放入县城来信。'};
  }

  function sandboxStory(eng,type) {
    if(!eng.canUseSandboxTools() || !['couple','family','international','senior'].includes(type))return {ok:false,msg:'该剧本仅限沙盒工具。'};
    const s=eng.state,b=data(s);
    const married=type!=='couple';
    const male=eng.generateRandomCharacter(type==='international'?'intl_district':'park',{forceRandom:true,forceInternational:type==='international',gender:'M'});
    const female=eng.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
    if(type==='international' && female.isForeign) {
      female.isForeign=false; female.nationality='本地'; female.ethnicityTag='本地';female.faith='无宗教信仰';
      female.look=null;
    }
    for(const ch of [male,female]) {
      ch.age=type==='senior'?(ch.gender==='M'?75:69):(married?34:27);
      ch.status=married?'married':'dating';
      ch.marriageCount=married?1:0;
      ch.greeted=true;ch.needsParentConfirm=false;ch.unlockedHidden=true;
      if(type==='senior'){ch.look=null;window.PortraitEngine.resolveLook(ch);}
    }
    const id=(married?'mar_':'date_')+(eng.uid++);
    const pair={id,male,female,compatibility:type==='family'?54:83,unrevealedSecrets:[]};
    if(married){
      const children=type==='family'?[{id:'kid_'+(eng.uid++),nickname:'小禾',gender:'f',age:5,birthYear:Math.max(1,s.year-5),birthMonth:2,lastAgedYear:s.year,householdParentIds:[female.id,male.id],householdParentLabels:[female.name,male.name]}]:[];
      Object.assign(pair,{forced:false,satisfaction:65,monthsMarried:24,feeCollected:1000,children,spousePatience:{male:70,female:70},spouseGrievance:{male:'',female:''},revisitHistory:[],warmCount:0,lastRevisit:null});
      s.marriages.unshift(pair);
      eng.applyNewMarriageDistrict(pair);
      window.M3123Harmony?.start(eng,pair);
    }else{
      Object.assign(pair,{affection:85,dates:3,daysDating:21,weeksDating:3,startedDate:eng.getDateString(),lastChatDay:-1,lastDateDay:-1});
      s.dating.unshift(pair);
    }
    // 剧本不替玩家开启成人剧情；用户可在同一个测试面板单独选择。
    if (b.adults && ['family','couple'].includes(type)) enqueue(s,byId(type==='family'?'affair':'kiss'),{married,pairId:id});
    eng.saveGame();return {ok:true,msg:{family:'已建立成年家庭测试剧本。',couple:'已建立成年交往测试剧本。',international:'已生成未归档的跨国夫妻。',senior:'已生成一位 75 岁的在婚长者。'}[type]};

  }

  // 月度风险独立于观众是否开启成人支线。
  function deathRate(age) {
    return Number.isFinite(age)&&age>70 ? cap(.008+(age-71)*.004,.008,.16) : 0;
  }
  function travelingSpouse(m) {
    if (!m || !isAdult(m.male) || !isAdult(m.female) || m.archived || (m.monthsMarried||0)<1) return null;
    if (m.male.isForeign && m.female.isForeign && m.male.nationality===m.female.nationality) return null;
    return [m.male,m.female].find(ch=>ch.isForeign && ch.nationality && ch.nationality!=='本地')||null;
  }
  function returnRate(m) {
    if (!travelingSpouse(m))return 0;
    return cap(.035 + (m.satisfaction<45?.045:0) + (m.compatibility<65?.03:0) + (m.countyRelationship?.status?.includes('分居')?.025:0),0,.14);
  }
  function lifeLog(eng, title, text) {
    const b=data(eng.state);
    b.lifeLog.unshift({day:eng.state.day,title,text});
    b.lifeLog=b.lifeLog.slice(0,15);
    eng.addHandbook(title,text);
  }
  function transition(eng,m,kind) {
    const s=eng.state,i=s.marriages.indexOf(m);
    if(i<0 || !m || eng.isMarriageArchived(m) || !isAdult(m.male) || !isAdult(m.female))return {ok:false,msg:'该婚姻不能办理此变化。'};
    if(kind==='return') {
      const traveler=travelingSpouse(m);
      if(!traveler)return {ok:false,msg:'没有符合条件的跨国夫妻。'};
      m.suddenReturn={id:traveler.id,name:traveler.name,country:traveler.nationality};
      s.marriages.splice(i,1);
      lifeLog(eng,'突然返乡婚变',`${traveler.name}因家事需回${traveler.nationality}长住，分隔两地后两人离婚，再次接受介绍。`);
      eng.handleDivorceReturn(m);
      eng.saveGame();
      return {ok:true,msg:'突发回国导致离异；双方已进入牵线池。'};
    }
    if(kind!=='widow')return {ok:false,msg:'未知家庭变化。'};
    const candidates=[m.male,m.female].filter(ch=>deathRate(ch.age)>0);
    if(!candidates.length)return {ok:false,msg:'家庭中没有年满 71 岁的配偶。'};
    return widow(eng,m,candidates.sort((a,b)=>b.age-a.age)[0]);
  }
  function widow(eng,m,passed) {
    const s=eng.state, i=s.marriages.indexOf(m);
    if(i<0 || !passed || deathRate(passed.age)===0) return {ok:false,msg:'丧偶记录无效。'};
    const survivor=passed===m.male?m.female:m.male;
    if(m.spousePregnancyPlan?.motherId===survivor.id)window.SpousePregnancy.detachOnDivorce(eng,m,'bereavement');
    window.SpousePregnancy.motherDied(eng,passed.id);
    window.HouseholdRelations.endMarriage(eng,m);
    const ch=JSON.parse(JSON.stringify(survivor));
    ch.status='single';ch.marital='丧偶';ch.divorcedReturn=false;
    ch.marriageCount=Math.max(1,Number(ch.marriageCount)||0);
    ch.source='丧偶后自愿重新登记';
    ch.hasKids=Boolean(ch.hasKids||(m.children||[]).length);
    ch.childrenCount=Math.max(ch.childrenCount||0,(m.children||[]).length);
    if(m.countyRelationship?.carePlan) ch.familyCarePlan=m.countyRelationship.carePlan;
    eng.recordExPartner(ch,passed,'配偶离世',{relationType:'spouse',yearsMarried:Math.floor((m.monthsMarried||0)/12)});
    s.marriages.splice(i,1);
    s.members=s.members.filter(member=>member && member.id!==passed.id && member.id!==ch.id);
    s.members.unshift(ch);
    for(const binds of Object.keys(s.pairBonds))if(binds.split('|').includes(passed.id))delete s.pairBonds[binds];
    s.stats.bereavements=(s.stats.bereavements||0)+1;
    window.A5Legacy?.died(eng,passed.id);
    lifeLog(eng,'长者离世',`${passed.name}（${passed.age} 岁）因年迈离世，${ch.name}以丧偶身份重新登记。无退款或口碑惩罚。`);
    eng.saveGame();
    eng.emit('toast',{type:'info',text:`${passed.name}离世，${ch.name}已以丧偶身份回到会员库。`});
    return {ok:true,msg:'已记录丧偶；在世伴侣重新进入牵线池。'};
  }
  function monthlyLife(eng,m,rng=Math.random,{skipDeath=false,protectId=null,protectFavorites=[]}={}) {
    if(!m || m.archived || !isAdult(m.male) || !isAdult(m.female))return null;
    for(const ch of [m.male,m.female]){
      if(skipDeath||ch.id===protectId||ch.age<100&&Array.isArray(protectFavorites)&&protectFavorites.includes(ch.id))continue;
      const p=deathRate(ch.age);
      if(p>0 && rng()<p)return widow(eng,m,ch);
    }
    const r=returnRate(m);
    return r>0&&rng()<r ? transition(eng,m,'return') : null;
  }
  function sandboxLife(eng,kind) {
    if(!eng.canUseSandboxTools())return {ok:false,msg:'这项工具只在沙盒可用。'};
    const m=eng.state.marriages.find(p=>p&&!p.archived&&(kind==='return'?travelingSpouse(p):[p.male,p.female].some(ch=>deathRate(ch?.age)>0)));
    return m ? transition(eng,m,kind) : {ok:false,msg:'没有符合条件的夫妻，先建立对应测试剧本。'};
  }

  window.CountyChronicle={programs,town,adult,adultTopics,topicOf,data,readInbox,setAdults,forecast,plan,cancel,settle,calendar,evening,resolve,invitePrivateStory,sandboxEvent,sandboxStory,deathRate,returnRate,monthlyLife,sandboxLife,pricing,outreach,BACKUP_FEE,collaborations,collabView,collabStart,finishCollab,recordRegistration,followups,followupsFor,volunteerCredits,followup};
})();
