'use strict';
// A5.190 午夜俱乐部：开一家只接待成年人的小店，添房间、请人手、挑主题，每晚处理三件事。店员只做本职，私下的事由每个人自己决定。
// A5.191 多了熟客、贵客的请求、对街的「月色」和店的等级，文字都在 a5ClubLife.js。
(() => {
  const {page,pool,saved,int,shuffle,write,face,dots,checks,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,at,name,hash}=K,{LEVELS,DECOR,STORIES,VIPS,MOVES}=window.A5ClubLife,KEY='a5NightClub',OPEN=3000,WAGE=80,REGULAR=2,VIP_FAME=5,RIVAL_NIGHTS=3,WINS=5,DECOR_COST=1200;
  const ROOMS={bar:['吧台',1500,'能办双人夜，请调酒的人'],stage:['小舞台',2500,'能办舞台夜，请驻唱和领舞'],bath:['汤池',4000,'能办汤池夜'],suite:['楼上的房间',6000,'打烊以后，可以请客人留下']};
  const ROLES={door:['门口接待','',/主持|老师|店长|导购/],bar:['调酒','bar',/调酒|酒|茶/],sing:['驻唱','stage',/驻唱|歌|琴|音乐/],dance:['领舞','stage',/舞|健身|教练/]};
  const THEMES={
    quiet:['静夜',260,{},'灯压得很低，只放老唱片，说话要贴着耳朵。'],mask:['假面夜',340,{fame:8},'进门先戴上面具，十二点以前，谁也不许问名字。'],couple:['双人夜',380,{room:'bar'},'每张桌子只摆两把椅子，坐下来才知道对面是谁。'],
    show:['舞台夜',480,{room:'stage'},'追光只有一束，落在谁身上，谁就得留下一支舞。'],bath:['汤池夜',620,{room:'bath'},'水汽漫到门口，浴袍的带子都系得很松。'],secret:['不留名之夜',820,{room:'suite',fame:30},'手机都锁进柜子里，今晚发生的事，出了门就不算数。'],
    allnight:['通宵夜',1050,{level:3},'没有打烊的钟点，困了就靠在旁边的人身上。'],blind:['熄灯夜',560,{room:'bar',fame:15},'整晚不开灯，每个人手腕上系一只小铃铛，听声音找人。'],velvet:['耳语夜',720,{room:'suite',level:2},'今晚不许大声说话。想说什么，就凑到对方耳边去说。'],moon:['两店同欢',1300,{wins:WINS},'两家店在街中间搭了一条长桌，老板娘坐在你旁边，替你挡酒。']
  };
  const EVENTS=[
    ['{x}和{y}看上了同一个位子，谁也不肯让。',['把两个人都请过去，添一把椅子','让先来的坐','都请到门外冷静'],0,'后来那张小沙发上，挤了三个人。'],
    ['{x}喝得有点急，手搭在{y}肩上，{y}往后缩了缩。',['当没看见','走过去，给{x}换一杯水，把人带开','把音乐调大'],1,'{y}松了口气，冲你举了举杯。'],
    ['{x}小声问你，能不能帮忙，把一张纸条递给{y}。',['「自己去。」','念给全场听','先问{y}愿不愿意收'],2,'{y}看完纸条，耳朵红了，把它折进了袖口。'],
    ['灯忽然全灭了，屋里一阵笑声。',['点上蜡烛，说今晚就这样','赶紧修电闸','请大家先回家'],0,'烛光一亮，好几个人都换了位子。'],
    ['{x}跳到一半，把外套扔给了{y}，全场都在起哄。',['关掉追光','让{x}自己决定，跳到哪里为止','催{x}继续'],1,'{x}在最好的地方停下来，鞠了一躬，掌声比哪一次都响。'],
    ['{x}靠在吧台上，说今晚不想一个人回去。',['「要不要介绍个人给你？」','「早点睡。」','陪{x}坐一会儿，听完再说'],2,'说着说着，{y}也坐了过来，谁也没有再提回去的事。'],
    ['有位客人想偷拍，被{x}看见了。',['请他删掉，送他出门','劝{x}别计较','装作不知道'],0,'门关上以后，屋里反而更放得开了。'],
    ['{x}和{y}在走廊里吻得忘了时间，挡住了路。',['咳一声，指指空着的包间','大声请他们让开','绕远路'],0,'包间的门帘落了下来，晃了很久。'],
    ['{x}的面具掉了，{y}认出了{x}，两个人都愣住了。',['替他们介绍名字','把面具捡起来，重新替{x}戴上','让他们先走一个'],1,'{y}轻声说：「我什么也没有看见。」然后伸出了手。'],
    ['{x}问你，店里最贵的是什么。',['「酒。」','「楼上的房间。」','「你愿意留下来的时间。」'],2,'{x}笑了，把杯子推到了你这一边。'],
    ['{x}和{y}打赌，谁先脸红谁就输，两个人对着看了十分钟。',['替他们计时，把灯再调暗一点','说这样不好玩','猜谁会输'],0,'最后是一起红的。裁判说，那就一起受罚。'],
    ['{x}的裙扣松了，{y}看见了，不知道该不该说。',['大声提醒{x}','递给{y}一件外套，让{y}去说','装作没看见'],1,'{y}替{x}披上外套，两个人就这样，披着同一件外套坐到了散场。'],
    ['{x}想在吧台上跳舞，又怕没有人看。',['清空吧台，伸手扶{x}上去','说吧台会塌','叫别人先跳'],0,'{y}站在底下，一整支舞都没有眨眼。'],
    ['{x}说{y}的嘴唇看起来很软，说完自己先愣住了。',['替{x}道歉','赶紧换话题','看看{y}，等{y}自己回答'],2,'{y}想了一会儿：「要不要确认一下？」'],
    ['洗手间门口排着队，{x}和{y}从同一扇门里走了出来。',['带头鼓掌','递过去一面镜子，指指领口的口红','记下名字'],1,'两个人对着镜子笑了很久，谁也没有把口红擦干净。'],
    ['{x}喝着喝着哭了，说今天是分手一周年。',['送一杯不要钱的，坐下来听','放一首快歌','请{x}去别处哭'],0,'{y}默默把纸巾推过来，后来又把肩膀借了出来。'],
    ['{y}说想被{x}蒙上眼睛喂一颗樱桃，{x}看向你。',['「店里没有樱桃。」','「要不要，{x}自己说了算。」','「快喂快喂。」'],1,'{x}把樱桃含在自己嘴里，问{y}：「那你来拿？」'],
    ['快打烊了，{x}和{y}还隔着一张空桌子，谁也不肯先过去。',['催他们结账','各送一杯酒','把那张空桌子搬走'],2,'中间什么也没有了，两个人看着对方，都笑了出来。']
  ];
  const AFTER=['招牌灯灭了，楼上的灯亮着。{x}和你一起上了楼，每个人都重新说了愿意。','椅子都倒扣在桌上，只有楼上还放着音乐。{x}脱了鞋，说地板是温的，床应该更暖。','{x}在楼梯上停下来，回头问你还等什么。那段楼梯，你们走了很久才走完。','外面下起了雨，{x}说正好，走不了了。其实门口就放着伞，谁也没有提。'];
  const NEED=[0,2,4,6]; // 第几段故事要来过几次
  const regularsOf=v=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([,x])=>x&&int(x.v,0,999)&&int(x.s,0,3)&&int(x.d)).slice(0,80)):{};
  // 旧存档没有等级、熟客这些字段，读的时候补上。
  const get=c=>{const r=saved(c,KEY);return r&&int(r.fame)&&int(r.nights)&&Array.isArray(r.rooms)&&r.staff&&typeof r.staff==='object'?{...r,level:int(r.level,1,4)?r.level:1,decor:Object.hasOwn(DECOR,r.decor||'')?r.decor:'',regulars:regularsOf(r.regulars),vip:int(r.vip)?r.vip:0,rival:int(r.rival)?r.rival:0,wins:int(r.wins,0,WINS)?r.wins:0}:null;};
  const favourite=id=>at(['quiet','mask','couple','show','bath','secret'],'fav:'+id);
  const storyOf=id=>STORIES[hash('story:'+id)%STORIES.length];
  const say=(t,row)=>t.replace(/\{([xvs])\}/g,(m,k)=>row[k]||m);
  const staffOf=(c,r)=>Object.fromEntries(Object.keys(ROLES).map(k=>[k,Object.hasOwn(r.staff,k)?N().lookup(r.staff[k]):null]).filter(([,p])=>p&&p.id!==c.a.id&&!core.block(c,p,false)));
  const lockOf=(r,t)=>{const n=THEMES[t][2];return n.room&&!r.rooms.includes(n.room)?'需要'+ROOMS[n.room][0]:n.fame&&r.fame<n.fame?'名气到 '+n.fame+' 才能办':n.level&&r.level<n.level?'店升到 '+n.level+' 级才能办':n.wins&&r.wins<n.wins?'要先和对街讲和':'';};
  function tonight(c){
    const r=get(c),team=r?Object.values(r.staff):[],level=r?.level||1,seed='club:'+c.day+':'+c.a.id,all=shuffle(pool(c).filter(p=>!team.includes(p.id)),seed);
    // 熟客优先来两位，其余的位子留给别人。
    const old=all.filter(p=>r?.regulars[p.id]?.v>=REGULAR).slice(0,2),guests=[...old,...all.filter(p=>!old.includes(p))].slice(0,3+level);
    if(guests.length<2)return null;
    return {guests,events:shuffle(EVENTS.map((_,i)=>String(i)),seed+':e').slice(0,level>=3?4:3).map((i,n)=>{const e=EVENTS[i],[x,y]=shuffle(guests,seed+':p'+n),t=s=>s.replaceAll('{x}',x.name).replaceAll('{y}',y.name);return {text:t(e[0]),replies:e[1].map(t),best:e[2],good:t(e[3])};})};
  }
  const lastOf=(c,r)=>r?.last&&r.last.day===c.day&&Array.isArray(r.last.guests)?r.last:null;
  const canInvite=(c,r)=>{const l=lastOf(c,r);return l&&!l.done&&l.hits>=2&&r.rooms.includes('suite')?l.guests.map(id=>N().lookup(id)).filter(p=>p&&!core.block(c,p,true)):[];};
  function vipOf(c,r){
    if(r.fame<VIP_FAME||r.vip===c.day)return null;
    const seed='vip:'+c.day+':'+c.a.id,q=at(VIPS,seed),team=Object.values(r.staff),v=shuffle(pool(c).filter(p=>!team.includes(p.id)),seed)[0],s=q.role?staffOf(c,r)[q.role]:null;
    return v?{q,v,s,why:q.role&&!s?'需要先有'+ROLES[q.role][0]:'',row:{v:v.name,s:s?.name||'店员'}}:null;
  }
  function rivalOf(c,r){
    if(r.nights<RIVAL_NIGHTS||r.wins>=WINS||c.day-r.rival<2)return null;
    const seed='rival:'+c.day+':'+c.a.id,team=Object.entries(staffOf(c,r)),q=at(MOVES.filter(m=>!m.poach||team.length),seed),who=team.length?at(team,seed+':who'):null;
    return {q,role:who?.[0]||'',row:{s:who?.[1].name||'店员'}};
  }
  const regulars=(c,r)=>Object.entries(r.regulars).filter(([,x])=>x.v>=REGULAR).map(([id,x])=>({p:N().lookup(id),x})).filter(o=>o.p&&!core.block(c,o.p,true));
  const pay=(c,n)=>N().pay(n,c.a.id,{source:'personal',ledger:'work'});
  function run(c,x,consent){
    const r=get(c),put=row=>{c.p[KEY]={...r,...row};};
    if(x.step==='open'){
      if(r)return fail('店已经开着了。');
      return write(c,()=>pay(c,OPEN)?(c.p[KEY]={fame:0,nights:0,rooms:[],staff:{},last:null},{ok:true,msg:'午夜俱乐部挂上了牌子。只有一间屋子、六把椅子，灯却很好看。'}):fail('个人钱包不够支付 ¥'+OPEN+'。'));
    }
    if(!r)return fail('先把店开起来。');
    if(x.step==='room'){
      if(!Object.hasOwn(ROOMS,x.room))return fail('没有这种房间。');
      if(r.rooms.includes(x.room))return fail('已经有了。');
      const [title,price]=ROOMS[x.room];return write(c,()=>{if(!pay(c,price))return fail('个人钱包不够支付 ¥'+price+'。');put({rooms:[...r.rooms,x.room]});return {ok:true,msg:title+'装好了，花了 ¥'+price+'。'};});
    }
    if(x.step==='hire'){
      if(!Object.hasOwn(ROLES,x.role))return fail('没有这个位置。');
      const room=ROLES[x.role][1],p=x.who&&N().lookup(x.who);
      if(!x.who)return write(c,()=>{put({staff:Object.fromEntries(Object.entries(r.staff).filter(([k])=>k!==x.role))});return {ok:true,msg:'这个位置先空着。'};});
      if(room&&!r.rooms.includes(room))return fail('需要先有'+ROOMS[room][0]+'。');
      if(!p||p.id===c.a.id||!N().known(p.id)||core.block(c,p,false))return fail('请不到这个人。');
      if(!consent.includes(p.id))return fail('要对方自己点头才行。');
      if(Object.entries(r.staff).some(([k,id])=>k!==x.role&&id===p.id))return fail(p.name+'已经在别的位置上了。');
      return write(c,()=>{put({staff:{...r.staff,[x.role]:p.id}});return {ok:true,msg:p.name+'答应来做'+ROLES[x.role][0]+'，每晚 ¥'+WAGE+'。'};});
    }
    if(x.step==='night'){
      if(c.e.state.period!==2)return fail('晚上才开门。');
      if(lastOf(c,r))return fail('今晚已经打烊了。');
      if(!Object.hasOwn(THEMES,x.theme)||lockOf(r,x.theme))return fail('今晚办不了这个主题。');
      const t=tonight(c);if(!t)return fail('愿意来的客人太少，先多认识几个人。');
      if(!Array.isArray(x.picks)||x.picks.length!==t.events.length||x.picks.some(k=>![0,1,2].includes(k)))return fail('今晚的事还没有处理完。');
      const low=K.tired(c);if(low)return fail(low);
      const hits=t.events.filter((e,i)=>e.best===x.picks[i]).length,team=Object.entries(staffOf(c,r)),match=team.filter(([k,p])=>ROLES[k][2].test(p.job||'')).length;
      const fans=t.guests.filter(p=>r.regulars[p.id]?.v>=REGULAR&&favourite(p.id)===x.theme);
      const income=THEMES[x.theme][1]+hits*90+r.rooms.length*40+(team.length+match)*70-team.length*WAGE+(r.level-1)*80+(r.decor&&DECOR[r.decor][2].includes(x.theme)?80:0)+fans.length*60,fame=hits+(match?1:0);
      return write(c,()=>{
        K.spend(c);if(!N().credit(income,c.a.id,{source:'personal',ledger:'work'}))return fail('今晚的账没有记上。');
        for(const p of t.guests)if(N().known(p.id)||N().recognize(p))N().gainRapport(p.id,hits,{affection:false});
        const come=hits>=2?Object.fromEntries(t.guests.map(p=>{const o=r.regulars[p.id]||{v:0,s:0,d:0};return [p.id,{...o,v:Math.min(999,o.v+(fans.includes(p)?2:1))}];})):{};
        put({regulars:{...r.regulars,...come},nights:r.nights+1,fame:Math.min(999,r.fame+fame),last:{day:c.day,theme:x.theme,hits,guests:t.guests.map(p=>p.id)}});
        return {ok:true,msg:THEMES[x.theme][0]+'打烊了。收入 ¥'+income+'，名气 +'+fame+'。'+(fans.length?fans.map(p=>p.name).join('、')+'说，今晚像是专门为自己办的。':'')+(hits===t.events.length?'客人走的时候，都在问明晚开不开。':hits>=2?'有几位客人，走得很慢。':'今晚有点乱，明晚会更好。')};
      });
    }
    if(x.step==='after'){
      const ok=canInvite(c,r).map(p=>p.id),ids=[...new Set(x.ids||[])];
      if(!ok.length)return fail('今晚没有人留下来。');
      if(!ids.length||ids.length>3||ids.some(id=>!ok.includes(id)))return fail('请选 1 到 3 位今晚的客人。');
      if(!['stay','talk'].includes(x.how))return fail('请选择怎么过。');
      const who=ids.map(name).join('、');
      return K.ending(core,c,'clubAfter',ids,consent,{stay:x.how==='stay'},true,'',at(AFTER,'clubAfter:'+c.day).replaceAll('{x}',who),'你开了一瓶没有写进酒单的酒，和'+who+'一直聊到天亮。',()=>{c.p[KEY]={...r,last:{...r.last,done:true}};return [];});
    }
    if(x.step==='level'){
      const next=LEVELS[r.level+1];if(!next)return fail('已经是最高一级了。');
      if(r.fame<next[1])return fail('名气到 '+next[1]+' 才能扩店。');
      return write(c,()=>{if(!pay(c,next[2]))return fail('个人钱包不够支付 ¥'+next[2]+'。');put({level:r.level+1});return {ok:true,msg:'扩店完成，现在是「'+next[0]+'」。'+next[3]+'。'};});
    }
    if(x.step==='decor'){
      if(!Object.hasOwn(DECOR,x.room))return fail('没有这种装潢。');
      if(r.level<2)return fail('店升到 2 级才能换装潢。');
      if(r.decor===x.room)return fail('现在就是这个样子。');
      return write(c,()=>{if(!pay(c,DECOR_COST))return fail('个人钱包不够支付 ¥'+DECOR_COST+'。');put({decor:x.room});return {ok:true,msg:DECOR[x.room][1]};});
    }
    if(x.step==='vip'||x.step==='rival'){
      if(c.e.state.period!==2)return fail('晚上才开门。');
      if(![0,1,2].includes(x.pick))return fail('先想好怎么做。');
      if(x.step==='vip'){
        const o=vipOf(c,r);if(!o)return fail('今晚没有贵客。');if(o.why)return fail(o.why+'。');
        const hit=x.pick===o.q.best,money=hit?o.q.pay:Math.round(o.q.pay/4);
        return write(c,()=>{if(!N().credit(money,c.a.id,{source:'personal',ledger:'work'}))return fail('这笔账没有记上。');put({vip:c.day,fame:Math.min(999,r.fame+(hit?2:0))});
          return {ok:true,msg:(hit?say(o.q.good,o.row):o.v.name+'坐了一会儿就走了，只付了茶钱。')+' 收入 ¥'+money+(hit?'，名气 +2。':'。')};});
      }
      const o=rivalOf(c,r);if(!o)return fail('对街今晚很安静。');
      const hit=x.pick===o.q.best,won=hit&&r.wins+1>=WINS;
      return write(c,()=>{put({rival:c.day,wins:r.wins+(hit?1:0),fame:hit?Math.min(999,r.fame+(won?15:2)):Math.max(0,r.fame-2),staff:!hit&&o.q.poach?Object.fromEntries(Object.entries(r.staff).filter(([k])=>k!==o.role)):r.staff});
        return {ok:true,msg:say(hit?o.q.good:o.q.bad,o.row)+(hit?' 名气 +'+(won?15:2)+'。':' 名气 -'+Math.min(2,r.fame)+'。')+(won?'老板娘把「月色」的钥匙放在你手心：「斗累了。以后一起开吧。」解锁了「两店同欢」。':'')};});
    }
    if(x.step==='story'||x.step==='regular'){
      const o=regulars(c,r).find(v=>v.p.id===x.who);if(!o)return fail('这位还不是熟客。');
      if(!consent.includes(o.p.id))return fail('要对方自己愿意才行。');
      if(c.e.state.period!==2)return fail('晚上才开门。');
      if(o.x.d===c.day)return fail('今晚已经陪过'+o.p.name+'了，明晚再来。');
      const keep=row=>({regulars:{...r.regulars,[o.p.id]:{...o.x,...row,d:c.day}}});
      if(x.step==='story'){
        if(o.x.s>=3)return fail('故事已经讲完了。');
        if(o.x.v<NEED[o.x.s+1])return fail(o.p.name+'再来几次，才会往下说。');
        if(![0,1,2].includes(x.pick))return fail('先想好怎么回应。');
        const b=storyOf(o.p.id).beats[o.x.s],hit=x.pick===b[2];
        return write(c,()=>{N().gainRapport(o.p.id,hit?4:1,{affection:false});put(keep({s:o.x.s+(hit?1:0)}));return {ok:true,msg:hit?say(b[3],{x:o.p.name}):o.p.name+'笑了笑，把话题岔开了。明晚可以再试一次。'};});
      }
      if(o.x.s<3)return fail('先听完'+o.p.name+'的故事。');
      if(!['stay','talk'].includes(x.how))return fail('请选择怎么过。');
      return K.ending(core,c,'clubRegular',[o.p.id],consent,{stay:x.how==='stay'},true,'','客人都走了，'+o.p.name+'反锁了店门，把那张最软的沙发，拉到了唯一亮着的灯下。',o.p.name+'帮你把杯子一只一只擦干，擦到最后一只，你们的手碰到了一起。',()=>{put(keep({}));return x.how==='talk'?[K.bond(c,o.p.id,2)+'。']:[];});
    }
    return fail('请重新选择。');
  }
  const VIEWS=[['night','今晚'],['people','熟客'],['shop','店里']];
  function panel(c,st,E){
    const r=get(c),cash='个人钱包 ¥'+Number(c.p.personalBalance||0).toLocaleString('zh-CN');
    if(!r)return line('老街尽头有一间空屋子，房东说，晚上做什么都行。')+tip(cash)+list(btn('open','','租下来，挂上牌子','¥'+OPEN,c.p.personalBalance<OPEN)+btn('street','','回到商业街',''));
    if(st.theme){
      const t=tonight(c),picks=st.picks||[],n=picks.length,all=t?.events.length;
      if(!t)return line('愿意来的客人太少，先多认识几个人。')+list(btn('back','','回到店里',''));
      if(n===all)return dots(all,all,'今晚的事')+line('最后一位客人推门出去，风铃响了一声。')+list(btn('close','','打烊，算今晚的账',''));
      const e=t.events[n];return dots(n,all,'今晚的事')+(n?'':line(THEMES[st.theme][3])+tip('今晚的客人：'+t.guests.map(p=>E(p.name)+(r.regulars[p.id]?.v>=REGULAR?'（熟客）':'')).join('、')))+line(E(e.text))+list(e.replies.map((s,i)=>btn('do',i,E(s))).join('')+btn('back','','今晚不开了','不扣钱'));
    }
    if(st.role){
      const taken=Object.values(r.staff),rows=pool(c).filter(p=>N().known(p.id)&&!taken.includes(p.id)).sort((a,b)=>ROLES[st.role][2].test(b.job||'')-ROLES[st.role][2].test(a.job||'')||N().rapport(b.id)-N().rapport(a.id)).slice(0,8);
      return '<h4>请谁来做'+ROLES[st.role][0]+'</h4>'+tip('只做本职，每晚 ¥'+WAGE+'。对口的职业收入更高。')+list(rows.map(p=>btn('hire',E(p.id),E(p.name),E(p.job||'')+(ROLES[st.role][2].test(p.job||'')?' · 对口':''))).join('')+(r.staff[st.role]?btn('hire','','先空着',''):'')+btn('back','','回到店里',''));
    }
    const team=staffOf(c,r),l=lastOf(c,r),night=c.e.state.period===2,stay=canInvite(c,r),mine=(st.mine||[]).filter(id=>stay.some(p=>p.id===id)),used=c.r.intimateDay===c.day;
    const view=st.view||'night',top=tip(LEVELS[r.level][0]+' · 名气 '+r.fame+' · 开过 '+r.nights+' 晚 · '+cash)+window.A5Look.seg('data-more-set="view"','午夜俱乐部',VIEWS,view,E);
    const ask=(key,q,row)=>line(E(say(q.text,row)))+list(q.replies.map((s,i)=>btn(key,i,E(say(s,row)))).join(''));
    if(view==='people'){
      const rows=regulars(c,r),o=rows.find(v=>v.p.id===st.who);
      if(!o)return top+(rows.length?tip('来过 '+REGULAR+' 次就是熟客。每人三段故事，一晚一段。')+list(rows.sort((a,b)=>b.x.v-a.x.v).slice(0,20).map(({p,x})=>btn('reg',E(p.id),E(p.name),'来过 '+x.v+' 次 · '+(x.s>=3?'故事讲完了':'故事 '+x.s+' / 3'))).join('')):line('还没有熟客。同一位客人在顺利的晚上来过 '+REGULAR+' 次，就会记住这里。'));
      const {p,x}=o,b=storyOf(p.id).beats[x.s],back=btn('back','','看看别的熟客',''),head=top+face(p,E,storyOf(p.id).name+' · 来过 '+x.v+' 次')+tip('最喜欢'+THEMES[favourite(p.id)][0]+'，办的时候会多花钱，也会来得更勤。')+dots(x.s,3,'第几段故事');
      if(!night)return head+line('白天门关着，晚上再来。')+list(back);
      if(x.d===c.day)return head+line('今晚已经陪过'+E(p.name)+'了，明晚再来。')+list(back);
      if(!b)return head+line(E(p.name)+'等到了最后，没有要走的意思。')+list(btn('regular','stay','锁上店门，留下过夜',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)+btn('regular','talk','一起擦完杯子','不记经历，关系 +2')+back);
      if(x.v<NEED[x.s+1])return head+line(E(p.name)+'再来 '+(NEED[x.s+1]-x.v)+' 次，才会往下说。')+list(back);
      const t=s=>E(say(s,{x:p.name}));return head+line(t(b[0]))+list(b[1].map((s,i)=>btn('story',i,t(s))).join('')+back);
    }
    if(view==='shop'){
      const next=LEVELS[r.level+1];
      return top+'<h4>扩店</h4>'+(next?list(btn('level','','升到「'+next[0]+'」',r.fame<next[1]?'名气到 '+next[1]:'¥'+next[2].toLocaleString('zh-CN')+' · '+next[3],r.fame<next[1]||c.p.personalBalance<next[2])):line('已经是最高一级，整条街都知道这里。'))+
        '<h4>装潢</h4>'+list(Object.entries(DECOR).map(([k,d])=>btn('decor',k,d[0],r.level<2?'店升到 2 级':r.decor===k?'现在的样子':'¥'+DECOR_COST+' · 适合'+d[2].map(x=>THEMES[x][0]).join('、'),r.level<2||r.decor===k||c.p.personalBalance<DECOR_COST)).join(''))+shop();
    }
    const vip=night&&vipOf(c,r),foe=night&&rivalOf(c,r);
    return top+
      (stay.length?'<h4>打烊以后 · 可以请 1 到 3 位留下</h4>'+checks(stay,mine,3,E)+list(btn('after','stay','上楼，留下过夜',!mine.length?'先选人':used?'今天的亲密结算已经用过':'每个人再确认一次，每人经历 +1',!mine.length||used)+btn('after','talk','开瓶酒，聊到天亮',mine.length?'不记经历':'先选人',!mine.length)):'')+
      '<h4>今晚办什么</h4>'+(l?line('今晚已经打烊，明晚再开。'):!night?line('白天门关着，晚上再来。'):list(Object.entries(THEMES).map(([k,t])=>{const no=lockOf(r,k);return btn('theme',k,t[0],no||'底价 ¥'+t[1],Boolean(no));}).join('')))+
      (vip?'<h4>贵客的请求</h4>'+(vip.why?line(E(say(vip.q.text,vip.row)))+tip(vip.why+'。'):ask('vip',vip.q,vip.row)):'')+(foe?'<h4>对街的「月色」 · '+r.wins+' / '+WINS+'</h4>'+ask('rival',foe.q,foe.row):'')+list(btn('street','','回到商业街',''));
    function shop(){return '<h4>人手</h4>'+list(Object.entries(ROLES).map(([k,x])=>{const no=x[1]&&!r.rooms.includes(x[1])?'需要'+ROOMS[x[1]][0]:'';return btn('role',k,x[0],no||(team[k]?E(team[k].name):'还没有人'),Boolean(no));}).join(''))+
      '<h4>房间</h4>'+list(Object.entries(ROOMS).map(([k,x])=>r.rooms.includes(k)?btn('room',k,x[0],'已经有了',true):btn('room',k,'添'+x[0],'¥'+x[1]+' · '+x[2],c.p.personalBalance<x[1])).join(''));}
  }
  function press(c,st,key,v){
    if(key==='street')return {go:ui=>window.N2Street.open(ui)};
    if(key==='back')return {more:{view:st.view}};
    if(key==='reg')return {more:{view:'people',who:v}};
    if(key==='theme')return {more:{theme:v,picks:[]}};
    if(key==='role')return {more:{view:'shop',role:v}};
    if(key==='do'){const e=tonight(c).events[(st.picks||[]).length],k=Number(v);return {more:{...st,picks:[...(st.picks||[]),k]},msg:k===e.best?e.good:'场面缓了一会儿，才慢慢热起来。'};}
    if(key==='hire')return {extra:{step:'hire',role:st.role,who:v},who:v?[v]:[],keep:{view:'shop'}};
    if(key==='vip'||key==='rival')return {extra:{step:key,pick:Number(v)}};
    if(key==='story')return {extra:{step:key,who:st.who,pick:Number(v)},who:[st.who],keep:{view:'people',who:st.who}};
    if(key==='regular')return {extra:{step:key,who:st.who,how:v},who:[st.who],keep:{view:'people'}};
    if(key==='close')return {extra:{step:'night',theme:st.theme,picks:st.picks}};
    if(key==='after')return {extra:{step:'after',ids:st.mine||[],how:v},who:st.mine||[]};
    return {extra:{step:key,room:v},keep:{view:key==='open'?'night':'shop'}};
  }
  window.A5NightClub=page({id:'club',intro:'一家只接待成年人的小店。添房间、请人手，每晚挑一个主题。',panel,press,run,expose:{tonight,storyOf,vip:()=>{const c=window.A5FreePlay.desk.view();return vipOf(c,get(c));},rival:()=>{const c=window.A5FreePlay.desk.view();return rivalOf(c,get(c));},get:()=>get(window.A5FreePlay.desk.view())}});
})();
