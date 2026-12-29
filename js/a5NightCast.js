'use strict';
// A5.187 新面孔：六位成年人，各有三段故事和一个夜晚。认识以后就是县城里的普通居民，别的玩法也能请。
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
      stay:'红灯下，他说这一次不留底片，只用手记住你。',friend:'他的小影展里，你是唯一没有写价格的那一张。'}
  };
  const KEYS=Object.keys(CAST),CHAPTERS=3,WARM=2;
  window.A5NightCast=kit=>{
  const {at,name,btn,list,line,tip,ending,seedOf}=kit;
  const PLAYS={cast:{name:'新面孔',note:'六位成年人，各有三段故事，一天一段，最后怎么走由你们决定'}};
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
  return Object.freeze({PLAYS,RUN:{cast},CAST,flirtOf,stage,panel,press,continuing});
  };
})();
