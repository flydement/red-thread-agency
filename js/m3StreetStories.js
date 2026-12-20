'use strict';
// Two short, location-specific assignments per street. No changes to existing event totals.
(()=>{
 const cards=Object.freeze({
  shop:['红豆邮差', ['雨把门牌号打湿了，收信人早年开过裁缝铺。你先往哪儿找？',['问隔壁布店的老板','把信塞进最近的门缝','等红豆挑一户人家'],'布店老板认出旧铺号，给你指了路。'],['老太太回了信，却没写现住址。怎样下次还能送到？',['请她在回执上写一个愿意留下的投递点','把她家的地址抄到街口','以后都投到旧铺里'],'她选了布店代收，来往信件总算有了着落。']],
  market:['收摊算盘',['同样一斤菜，早市打九折，晚市八折但要另付两元。原价十元，该买哪份？',['早市九折','晚市八折','两份一样贵'],'九元比十元少一元，摊主把账记清了。'],['收摊还剩一筐易坏的菜，今晚不能冷藏。怎么处理？',['先问附近食堂能否当天接收','留在摊上明早原价卖','拿水泡到明早'],'食堂接了这筐菜，当晚就用上了。']],
  park:['榕下领舞',['新来的街坊一直踩不上副歌，你先怎么带？',['把步子拆开，先跟拍不转身','直接跳最快的版本','换站位但不解释'],'慢四拍一数，原来大家在第二拍走早了。'],['广场另一半有孩子在练轮滑，舞队快站满了。怎么排？',['往榕树一侧排短列，留出通道','占满广场再开场','让轮滑队穿过舞队'],'两边都能练，过路人也不用绕行。']],
  milktea:['青梅试饮',['试饮客说太甜但喜欢桂花香，先改哪项？',['减糖，桂花用量不变','加糖，减掉桂花','把桂花和糖都加倍'],'桂花还在，青梅的酸味终于出来了。'],['要比较两杯青梅配方，只差糖量。怎么试更公平？',['同温同量，随机贴甲乙标签','把便宜的放到冰箱里','告诉大家哪杯是老板推荐'],'没人被名字带偏，结果比第一天更清楚。']],
  teachers:['银杏借书角',['推荐卡要让没看过的人也想借书。写什么？',['写谁可能喜欢它，留住结局','把最后一章抄上去','只写馆藏编号'],'读者沿推荐卡找到了自己想读的那本。'],['两人都借了同一本，只有一册。怎么安排？',['商量先后，给下一位留预约单','让后来者自己找前一位要','把两张卡一起撤下'],'预约卡挂好了，下一个读者不用白跑。']],
  industrial:['旧厂牌复刻',['厂牌褪色，只剩几个字。先找哪个线索？',['借一张正面旧合影比对缺字','凭印象把字补满','把剩下的字磨掉'],'合影背面还写着旧厂的全称。'],['补好的字有新旧色差，要保留这段历史。怎么办？',['保留可辨认的旧字，补字注明年份','把原牌刷掉重做一块','把新字说成原件'],'老工人一眼能认出哪些字还是当年的。']],
  station:['末班路线图',['旧时刻表标着星期六停运，旅客今天周六，又想去码头。怎么指路？',['先查今天仍有的其他线路','按旧表让他等原来的车','请他直接到终点站碰碰运气'],'绕一站能到码头，旅客不用再等空车。'],['要做一张新路线卡，让外地人看懂换乘。该留什么？',['标出换乘站、方向和末班时间','只画沿途名胜','只写线路昵称'],'拿到卡的人顺着站名就找到了车。']],
  mahjong:['白玉残局',['出一题给第一次来的棋友，怎样让他看清残局？',['把起手局面摆出来，再讲轮到谁','把解法先念一遍','请他猜哪边先摆棋'],'他看懂了局势，追问还有没有别的解法。'],['有人走出不同解法也能赢，怎么办？',['复盘验证后把第二解写下','直接判输','悄悄换掉一枚棋子'],'白玉棋桌上留了两套解法，后来的人有得选。']],
  teahouse:['醒木双回',['评书上回埋了半把钥匙。续讲时先接哪条线？',['回到那扇只开了一半的门','临时增加三个陌生主角','把故事从头念一遍'],'听客认出了伏笔，一下就安静下来。'],['结尾要留余味，但也要兑现伏笔。怎么收？',['让钥匙开门，门后是谁只留一个暗示','忘掉钥匙，改讲一桩新案','把下回所有细节讲完'],'醒木落下，大家还在猜门后是谁。']],
  nightmarket:['夜市拼味',['一位客人明确不吃辣。拼两摊时怎样照顾？',['分开调味，交给各人自己加','把辣酱拌匀说不辣','只把辣椒撇掉'],'同桌都能尝，也没人牺牲自己的口味。'],['盲评有人只吃到凉了的那串，怎么补评？',['按出炉顺序补一份同温的','把那票直接作废','贴上摊名再评分'],'补评公平了，两家最后只差一票。']],
  nightclub:['末曲点唱台',['想让不会跳的客人也加入，开场放哪首？',['节拍清楚、动作能重复的歌','最难的独舞曲','没有明显节拍的长前奏'],'只学两步也能进拍，舞池终于热起来。'],['末曲突然切断，怎么自然收场？',['跟着还在的鼓点带大家拍完最后四拍','把音乐音量突然拉满','催所有人立刻换一支舞'],'最后四拍整齐收住，大家自己鼓了掌。']],
  ktv:['临江合唱本',['抢答有人不认识歌名却会唱下一句，规则怎么定？',['事先说好歌名或下一句都算','只在最后临时改','看是谁回答再决定'],'两队都知道怎么得分，冷门歌也有人接。'],['合唱时主歌太低、副歌太高，怎么分配？',['让不同音域的人分唱两段','所有人都唱最高声部','只把伴奏调大'],'主歌有人接，副歌也终于唱上去了。']],
  morning_alley:['早巷两碗',['两张订单都写了豆浆，一甜一咸。如何避免端错？',['在碗托写甜咸并复核订单','靠碗的重量猜','先端出去再说'],'两碗都送对了，摊主也省了返工。'],['第三桌要一份现炸油条却还要等两锅，怎么回复？',['说清等待时间，让客人决定等或换','先收钱，不提等待','把冷油条当现炸端上去'],'客人愿意等，还先点了一碗热豆浆。']],
  creative_park:['版画双印',['两色版叠印总偏半指，先修哪一步？',['在纸和版上设对位角标','换成更厚的颜料','把图案全部扩大'],'对准角标后，窗框的两条线重合了。'],['试印最好看但只有一张，要做小批量。怎样处理？',['记下套色顺序和压力，再按样试印','每次换顺序碰碰运气','把唯一试印裁成几张'],'每张略有纹理变化，却保住了第一张的颜色。']],
  river_jog:['桥灯夜跑',['同行的人跑不动了，但想完成路线。怎么调整？',['改跑走交替，约定下盏灯集合','继续同样配速','只告诉对方终点在哪'],'你们没丢掉任何人，也看见了桥边白鹭。'],['有两盏灯坏了，哪段适合做终点？',['前方亮着且有人行通道的桥头','坏灯后最暗那段','车道中间的最近点'],'第二天路线重新画过，新人也走得明白。']],
  old_town_lane:['门环旧影',['照片里左门环是铜的，窗上三格；哪扇门最吻合？',['三格窗下那扇铜环门','四格窗下的铜环门','三格窗下的铁环门'],'门与照片对上，墙上那块砖也在。'],['想补拍同一角度，老住户不想入镜。怎么办？',['等过路空档，只拍门面','趁老人没看见抓拍','把照片直接挂上墙'],'同角度照片留下了，住户也愿意再讲老故事。']],
  office_plaza:['午歇线索社',['谜面写「不在高处，杯底才看见」。从哪里找？',['翻咖啡杯垫','查看顶楼','问最早离开的人'],'杯垫下面果然有一行字。'],['同事只有十分钟休息，第二关怎么布置？',['留一条可在附近解完的备用线索','安排横穿三条街','加一轮长会再公布答案'],'有人赶着回去，仍来得及最后揭晓。']],
  bistro_alley:['无酒精留声杯',['客人要清爽、不甜、无酒精。基底选哪种？',['苏打水与柑橘皮','糖浆配奶油','甜果汁多加糖'],'烤橙闻起来甜，喝起来却很清爽。'],['两杯一款有蜂蜜，一款没有，要怎么分给不同偏好的客人？',['先标清配方，再交给客人选择','杯子摆好就让他们猜','只看杯子颜色推荐'],'大家拿到自己想要的那杯，吧台也不用重做。']],
  police_compound:['院外公告索引',['线索只说「最常见的告示背面」。先去哪儿？',['院外公开公告栏','进入办公室翻文件','到远处找巡逻车'],'公告栏背面有箭头，路线都在公开区域。'],['有人走偏问能不能抄近路穿过办公室，怎么答？',['指回公开路线并补一个路标','带他穿过办公区','把最后答案告诉他'],'路线更好认了，游戏没有打扰正常办公。']],
  dock_billiards:['码头借位球',['目标球直线被挡，想试一库。先找什么？',['大致找等角反弹的撞库点','直接加大力气','把挡球推开'],'入射接近反弹角，第一杆差一点就进。'],['借位方向对了，但球总跑过头。下一杆先改哪项？',['减少力度，保持瞄点','加倍发力','同时改力度、瞄点和站姿'],'球慢了下来，稳稳沿原线进袋。']],
  intl_district:['双城明信片',['对方发音听不清，你想学会家乡话里的问候。怎么问？',['请对方慢说一句，并请教意思','假装听懂直接换题','只猜对方来自哪国'],'你学会了招呼，回信还用上了它。'],['寄出前发现地址顺序与本地相反。如何核对？',['请收件人按当地格式确认','一律照本地习惯改','只写城市不写门牌'],'明信片终于能按正确格式寄出。']],
  film_studio:['无声片新声',['画中人拎着空篮却咧着嘴，想配喜剧。哪句最贴画面？',['我买了满满一篮今天的风。','我正在整理十页报表。','刚才电梯坏了三次。'],'全场笑在空篮摇晃的那一拍。'],['下一幕只有三秒，台词太长怎么办？',['留最有力的一句，按画面的停顿进','把所有字挤在三秒里','盖住演员的停顿继续念'],'最后一句刚好跟着门关上，灯亮时还有人回味。']]
 });
 const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const raw=id=>S().n2?.profiles?.['p:'+id]?.streetStories351;
 const read=(id,scene)=>{
  const r=raw(id)?.[scene];
  return r&&Number.isSafeInteger(r.started)&&r.started>=1&&r.started<=S().day&&[0,1].includes(r.first)?r:null;
 };
 const complete=r=>Number.isSafeInteger(r?.ended)&&r.ended>r.started&&r.ended<=S().day&&[0,1].includes(r.second);
 const cash=[25,45,80], labels=['热心参与','街坊熟手','负责人点赞'];
 const check=()=>{const a=N().actor();return a&&N().playable(a)&&!a.needsParentConfirm&&!N().isNearDeath(a.id)?a:null;};
 const ordered=(scene,step,day)=>{const i=(Object.keys(cards).indexOf(scene)+step+day)%3;return [i,(i+1)%3,(i+2)%3];};
 function choose(actor,scene,day,step,choice){
  const a=check(),s=S();
  if(!a||a.id!==actor||s.currentScene!==scene||s.day!==day||!Object.hasOwn(cards,scene)||![0,1,2].includes(choice))return false;
  const r=read(actor,scene);
  if(step===0&&!r){
   const p=N().profile(actor);if(!object(p.streetStories351))p.streetStories351={};p.streetStories351[scene]={started:day,first:Number(choice===0)};
  }else if(step===1&&r&&day>r.started&&!complete(r)){
   const second=Number(choice===0);
   const reward=Math.max(0,Math.min(cash[r.first+second],1e9-N().balance(actor,'personal')));
   if(reward&&!N().credit(reward,actor,{source:'personal'}))return false;
   r.ended=day;r.second=second;r.reward=reward;
  }else return false;
  N().save();
  return true;
 }
 function status(id,scene){
  const r=read(id,scene);
  return complete(r)?labels[r.first+r.second]:!r?'两回合 · 免费':S().day>r.started?'第二回合可做':'明天回来续篇';
 }
 function statsMarkup(ui,id){
  if(N().actor()?.id!==id)return '';
  const esc=ui.escapeAttr, started=Object.keys(cards).filter(sc=>read(id,sc)), n=started.filter(sc=>complete(read(id,sc))).length;
  return `<details class="county-plan" id="m351StoryStats"><summary>街坊故事小册 · ${n}/${Object.keys(cards).length} 街区</summary>
   <p>从街景负责人对话领取。每个故事分两天，完成才领酬，不计入同伴活动次数。</p>
   ${started.length?`<ul class="m348-stats">${started.map(sc=>`<li><strong>${esc(cards[sc][0])}</strong><span>${esc(status(id,sc))}</span></li>`).join('')}</ul>`:''}</details>`;
 }
 function open(ui,onBack){
  const a=check(), scene=S().currentScene, day=S().day, entry=Object.hasOwn(cards,scene)&&cards[scene];
  if(!a||!entry)return;
  const esc=ui.escapeAttr,r=read(a.id,scene),done=complete(r),step=r?1:0,waiting=!!r&&!done&&day===r.started;
  const stage=entry[step+1],score=r?.first+(r?.second??0);
  const feedback=(idx,correct)=>correct?entry[idx+1][2]:'负责人把这次没解决的地方记了下来，下次按新的办法试。';
  ui.openModal(`<section id="m351StreetStory" class="n2-street-panel m348-panel">
    <header class="n2-street-top"><h2 class="section-heading">${esc(entry[0])}</h2><button type="button" class="btn-subtle" data-m351-back>返回负责人</button></header>
    <p>街坊故事小册 · ${done?'已完成 2/2':waiting?'已完成 1/2':'第 '+(step+1)+' 回合 / 2'} · 免费</p>
    ${r?`<div class="county-plan"><h3>第一回合</h3><p>${esc(feedback(0,r.first))}</p></div>`:''}
    ${done?`<div class="county-plan"><h3>${labels[score]} · 第二回合已结案</h3><p>${esc(feedback(1,r.second))}</p><p>个人钱包已入账 ¥${r.reward??cash[score]}，不重复发放。</p></div>`:
     waiting?`<div class="county-plan"><h3>第 ${r.started+1} 天起可回访</h3><p>之后哪天来都可以，没到场不扣分。</p></div>`:
     `<fieldset class="m348-pick"><legend>${esc(stage[0])}</legend>
      ${ordered(scene,step,day).map(i=>`<button type="button" class="btn-subtle m351-story-choice" data-m351-choice="${i}">${esc(stage[1][i])}</button>`).join('')}</fieldset>
      <p>选定即记录。两回都完成后按表现获得 ¥25–80，每街区一次。</p>`}
    </section>`,'n2-street-modal');
  const root=document.querySelector('#m351StreetStory');
  const here=()=>a.id===N().actor()?.id&&S().currentScene===scene&&root.isConnected;
  root.querySelector('[data-m351-back]').onclick=()=>here()?onBack():ui.closeModal();
  root.querySelectorAll('[data-m351-choice]').forEach(b=>b.onclick=()=>{
   if(!here()||day!==S().day)return ui.closeModal();
   if(choose(a.id,scene,day,step,Number(b.dataset.m351Choice))){ui.renderAll?.();open(ui,onBack);}
  });
 }
 window.M3StreetStories={cards,open,status,statsMarkup};
})();
