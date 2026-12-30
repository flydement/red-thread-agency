'use strict';
// A5.197 午夜电台：请一位认识的成年人做嘉宾，三个话题各挑一种说法；三段都合拍，下播以后还可以再见一面。
// 节目由日期和嘉宾算出，结算时重算；收集到的话题存在 a5Radio。
(() => {
  const {page,pool,saved,int,write,face,dots,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,hash,name}=K,KEY='a5Radio',TONES=['温柔','俏皮','直率'];
  // [话题, 嘉宾给的提示, 三种接法, 合拍程度排序, 合拍时的反应]。best 的第一项最合适。
  const TOPICS=[
    ['一首歌的时间','点歌的人说，今晚只想听一首不赶时间的歌。',['把语速放慢，替他把歌名念完。','先点一首更快的，看看他敢不敢跟。','直接问那个人现在在哪里。'],[0,1,2],'他把耳机往你这边推了推，两个人都没有说话。'],
    ['失恋热线','一位听众打进来，第三句话还没有说完就停住了。',['告诉他，停在这里也可以。','把话题转到窗外那只很吵的猫。','追问他到底是谁提的分手。'],[0,2,1],'电流声里，他轻轻笑了一下。'],
    ['夜班的人','导播台亮着三盏灯，都是刚下班的人打来的。',['请他们各说一个今天最想忘掉的瞬间。','说一个更惨的，比一比谁更倒霉。','问他们明天还要不要上班。'],[1,0,2],'三盏灯同时亮着，谁也没有挂断。'],
    ['没有寄出的信','嘉宾从口袋里摸出一张折了四折的纸。',['问他要不要在节目里念。','替他把纸接过来，先问能不能看。','说寄不出去就算了。'],[2,0,1],'他把纸推到你面前，只露出最后一行。'],
    ['一个人看电影','话题是空下来的座位，和没人分享的爆米花。',['说一个人也挺好，至少不用迁就谁。','问他，如果旁边坐一个不说话的人呢。','劝他下次别去了。'],[0,1,2],'他握着话筒，像是终于等到这句。'],
    ['旧同学','提纲上写着「重逢」，嘉宾却把那一页翻了过去。',['把那一页翻回来，照着念。','合上提纲，问他还记不记得谁。','换一个更轻松的话题。'],[1,0,2],'他摘下耳机，认认真真想了一个名字。'],
    ['雨夜来电','雨点打在窗上，听众问能不能只听不说话。',['说可以，今晚的电台不催任何人。','说他这样很扫兴。','问他是不是遇到了什么事。'],[0,1,2],'那边安静了很久，最后只说了一句「你也在就好」。'],
    ['最后一班车','有人在车站打来，背景里是末班车的报站声。',['问他，最想在终点看见谁。','提醒他别坐过站。','说车站的风大，快回去吧。'],[0,2,1],'他笑出声，说这班车忽然不那么冷了。'],
    ['天亮以前','离下播还有一段时间，嘉宾把椅子挪近了一点。',['把最后的话留给他自己说。','替今晚的节目做个很满的总结。','问他下播以后去哪里。'],[2,0,1],'他没有回答，只把下播推迟了三分钟。']
  ].map(([name,cue,lines,best,reply])=>({name,cue,lines,best,reply}));
  const company=c=>pool(c).filter(p=>N().known(p.id)).sort((a,b)=>N().rapport(b.id)-N().rapport(a.id));
  const get=c=>{
    const r=saved(c,KEY)||{},last=r.last&&typeof r.last==='object'&&int(r.last.day)&&typeof r.last.who==='string'&&int(r.last.hits,0,3)?{day:r.last.day,who:r.last.who,hits:r.last.hits,done:r.last.done===true}:null;
    return {day:int(r.day)?r.day:0,seen:(Array.isArray(r.seen)?r.seen:[]).filter(n=>int(n,0,TOPICS.length-1)),fans:int(r.fans)?r.fans:0,last};
  };
  function topics(c,who){
    const seed='radio:'+c.day+':'+c.a.id+':'+who;
    return TOPICS.map((_,i)=>i).sort((a,b)=>hash(seed+':'+a)-hash(seed+':'+b)).slice(0,3);
  }
  function plan(c,who,picks){
    const ts=topics(c,who),ok=Array.isArray(picks)&&picks.length===3&&picks.every(n=>int(n,0,2));
    return {ok,topics:ts,hits:ok?ts.filter((t,i)=>TOPICS[t].best[0]===picks[i]).length:0};
  }
  function run(c,x,consent){
    const r=get(c);
    if(x.step==='show'){
      if(c.e.state.period!==2)return fail('午夜电台，晚上才开播。');
      if(r.day===c.day)return fail('今晚已经播过一档了，明晚再来。');
      const p=company(c).find(q=>q.id===x.who);if(!p)return fail('请选一位认识、也愿意来上节目的成年人。');
      if(consent.length!==2||!consent.includes(p.id))return fail('请和嘉宾一起确认，再开始直播。');
      const s=plan(c,p.id,x.picks);if(!s.ok)return fail('三段节目还没有录完。');
      const low=K.tired(c);if(low)return fail(low);
      return write(c,()=>{
        K.spend(c);N().gainRapport(p.id,s.hits===3?4:s.hits===2?2:1,{affection:false});
        const fresh=s.hits>=2?s.topics:[];
        c.p[KEY]={day:c.day,seen:[...new Set([...r.seen,...fresh])],fans:Math.min(1e9,r.fans+s.hits*10+(s.hits===3?10:0)),last:{day:c.day,who:p.id,hits:s.hits,done:false}};
        return {ok:true,msg:'直播结束，合拍 '+s.hits+' / 3 段。'+(s.hits===3?'听众把电话打爆了，'+p.name+'却没有走。':s.hits===2?'今晚又多了几位常听的人。':'节目平平顺顺地播完了。')};
      });
    }
    if(x.step==='after'){
      const last=r.last;if(r.day!==c.day||!last||last.day!==c.day||last.who!==x.who||last.hits!==3||last.done)return fail('今晚没有等你下播的人。');
      const p=company(c).find(q=>q.id===x.who);if(!p)return fail('对方现在不方便。');
      if(!['stay','chat'].includes(x.how))return fail('请选择下播以后怎么过。');
      return K.ending(core,c,'radio',[p.id],consent,{stay:x.how==='stay'},true,'',
        '直播结束的提示音响了很久。'+p.name+'把耳机扣在你头上，说接下来只播给你一个人听。',
        x.how==='chat'?'你们把两把椅子搬到窗边，分一副耳机，听到天快亮。':'你们在录音间门口挥手，约好下周还是这一档。',
        ()=>{c.p[KEY]={...r,last:{...last,done:true}};return x.how==='chat'?[K.bond(c,p.id,3)+'。']:[];});
    }
    return fail('请重新选择。');
  }
  function panel(c,st,E){
    const r=get(c),used=c.r.intimateDay===c.day,sum=tip('播过的话题 '+r.seen.length+' / '+TOPICS.length+' · 听众 '+r.fans.toLocaleString('zh-CN'));
    if(r.day===c.day){
      const last=r.last,p=last&&N().lookup(last.who);
      if(last?.hits===3&&!last.done&&p)return sum+line('下播以后，'+E(p.name)+'没有走。')+face(p,E,'「今晚的最后一段，不播给别人听。」')+list(btn('stay',E(p.id),'留下来，只播给彼此',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)+btn('chat',E(p.id),'分一副耳机，再坐一会儿','不记经历，关系 +3'));
      return sum+line('今晚的节目已经录完，收音机里只剩下片尾曲。');
    }
    if(c.e.state.period!==2)return sum+line('午夜电台，晚上才开播。');
    if(!st.on){
      const rows=company(c);
      return line('一间小录音室，一位嘉宾，三个话题。每个人都要愿意，节目才开始。')+tip('每段有三种接法，最合拍的那种会多留一位听众。三段都合拍，下播以后还能再见一面。')+
        (rows.length?list(rows.slice(0,12).map(p=>btn('go',E(p.id),'请'+E(p.name)+'做嘉宾',E(p.job||'')+' · 熟悉度 '+N().rapport(p.id))).join('')):line('还没有合适的熟人，先去认识几位成年人。'));
    }
    const p=N().lookup(st.who);if(!p)return sum+line('这位嘉宾现在不在。')+list(btn('back','','换一位嘉宾',''));
    const picks=st.picks||[],ts=topics(c,p.id);
    if(picks.length>=3)return sum+dots(3,3,'节目进度')+line('三段都录完了，红灯还亮着。')+list(btn('end','','结束直播，算今晚的听众',''));
    const t=TOPICS[ts[picks.length]];
    return sum+dots(picks.length,3,'节目进度')+face(p,E,'今晚的嘉宾')+line(t.cue)+list(TONES.map((tone,i)=>btn('tone',i,tone,t.lines[i])).join(''));
  }
  function press(c,st,key,v){
    if(key==='go')return {more:{on:true,who:v,picks:[]},msg:'门上的红灯亮了，今晚只播这一档。'};
    if(key==='back')return {more:{}};
    if(key==='tone'){
      const picks=st.picks||[],t=TOPICS[topics(c,st.who)[picks.length]];
      if(!t||picks.length>=3)return {more:st};
      return {more:{...st,picks:[...picks,Number(v)]},msg:Number(v)===t.best[0]?t.reply:'这一段没有完全对上，节目还是继续往下走。'};
    }
    if(key==='end')return {extra:{step:'show',who:st.who,picks:st.picks},who:[st.who]};
    return {extra:{step:'after',who:v,how:key},who:[v]};
  }
  window.A5Radio=page({id:'radio',intro:'一间录音室，一位愿意来的嘉宾，三个话题。下播以后，话可以只说给一个人听。',panel,press,run,
    expose:{TOPICS:TOPICS.length,plan:(who,picks)=>{const c=window.A5FreePlay.desk.view();return c?plan(c,who,picks):{ok:false,hits:0};}}});
})();