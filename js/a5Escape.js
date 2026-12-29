'use strict';
// A5.195 密室同困：和一位愿意同去的成年人关进三间屋子，照线索推出三位密码。对象不限伴侣，门随时能从里面打开。
// 密码是 1–5 里三个不重复的数字，线索由日期、名单和房间算出，保证只有一个答案；结算时按输入重算。
(() => {
  const {page,pool,saved,int,shuffle,write,face,dots,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,hash,name}=K,KEY='a5Escape',FEE=180,CANDLES=5,ROOMS=3;
  // 每间：[房间, 进门的场面, 打开以后]
  const THEMES={
    bride:['古宅新房',[['轿厅','红灯笼灭了一半，门在身后合上。{x}下意识抓住了你的袖子。','锁开了，{x}的手从袖子滑到了你的手心里。'],['梳妆间','铜镜里只照得见你们两个人。{x}拔下发簪，说线索刻在簪子上。','镜子转开，后面是一条窄道，你们只能贴着走。'],['洞房','两支红烛，一张床，床头也有一把锁。{x}说：「不解开，就得在这里过夜。」','锁开了，门也开了。{x}却伸手，又把门关上了。']]],
    ship:['沉船船舱',[['底舱','水声就在木板外面，灯晃得厉害。{x}站不稳，整个人靠在你身上。','舱门弹开，{x}站稳了，却没有挪开。'],['船长室','只有一把椅子。{x}看了看你，坐到了你腿上：「省地方。」','抽屉开了，里面是一瓶朗姆酒，和一只杯子。'],['救生艇','艇里只容得下两个人侧躺。{x}的呼吸落在你颈边，说看不清密码。','警报停了，四周忽然很静。{x}说：「再躺一会儿，假装还没有得救。」']]],
    stage:['旧剧院后台',[['道具间','到处是面具和假花。{x}戴上一只，隔着面具看你。','柜门开了，掉出来两件戏服，一件比一件薄。'],['换装间','灯只照着屏风，{x}在后面换衣服，影子一清二楚。','「好了吗？」{x}探出头来，「拉链还差一点，你来。」'],['空舞台','追光忽然亮起，只打在你们两个人身上，台下一个人也没有。','幕布落下来，把你们盖在了一起，谁也没有急着掀开。']]],
    vault:['银行金库',[['监控室','屏幕上全是你们自己。{x}凑近屏幕，也凑近了你。','红灯转绿，{x}冲着镜头，飞了一个只给你看的吻。'],['激光走廊','只能贴着地过去。{x}在前面慢慢地爬，回头问你在看哪里。','最后一道光灭了，{x}躺在地上喘气，拉着你也躺了下来。'],['金库','门厚得什么也听不见。{x}说：「在这里喊多大声，都没有人知道。」','门开了。{x}看也没有看那些金条，只看着你。']]]
  };
  const DIGITS=[1,2,3,4,5],ALL=DIGITS.flatMap(a=>DIGITS.flatMap(b=>DIGITS.map(d=>[a,b,d]))).filter(v=>new Set(v).size===3),POS=['第一位','第二位','第三位'];
  function room(c,who,theme,i){
    const seed='esc:'+c.day+':'+c.a.id+':'+who+':'+theme+':'+i,code=ALL[hash(seed)%ALL.length],top=v=>v.indexOf(Math.max(...v)),low=v=>v.indexOf(Math.min(...v)),none=DIGITS.filter(n=>!code.includes(n));
    const rules=[...[[0,1],[0,2],[1,2]].flatMap(([a,b])=>[
      [POS[a]+'加'+POS[b]+'，等于 '+(code[a]+code[b]),v=>v[a]+v[b]===code[a]+code[b]],
      [POS[a]+'比'+POS[b]+(code[a]>code[b]?'大':'小')+' '+Math.abs(code[a]-code[b]),v=>v[a]-v[b]===code[a]-code[b]]]),
      ...[0,1,2].map(a=>[POS[a]+'是'+(code[a]%2?'单数':'双数'),v=>v[a]%2===code[a]%2]),
      ['最大的是'+POS[top(code)],v=>top(v)===top(code)],['最小的是'+POS[low(code)],v=>low(v)===low(code)],
      ...none.map(n=>['没有 '+n,v=>!v.includes(n)])];
    const left=used=>ALL.filter(v=>used.every(r=>r[1](v))).length;let used=[];
    for(const r of shuffle(rules.map((_,n)=>String(n)),seed+':r').map(n=>rules[n])){if(left([...used,r])<left(used))used.push(r);if(left(used)===1)break;}
    used=used.filter(r=>left(used.filter(q=>q!==r))!==1||!(used=used.filter(q=>q!==r))); // 去掉多余的线索
    return {code,clues:used.map(r=>r[0]),unique:left(used)===1};
  }
  const get=c=>{const r=saved(c,KEY)||{};return {day:int(r.day)?r.day:0,done:(Array.isArray(r.done)?r.done:[]).filter(k=>Object.hasOwn(THEMES,k))};};
  // picks 是连着的数字，三个一组；一组 0 表示问了一次提示，也算烧掉一格蜡烛。
  function play(c,who,theme,picks){
    let at=0,burnt=0,hint=false,ok=Array.isArray(picks)&&picks.length<=3*(ROOMS+CANDLES)&&picks.every(n=>int(n,0,5));
    for(let i=0;ok&&i+3<=picks.length;i+=3){
      if(at>=ROOMS||burnt>=CANDLES){ok=false;break;}
      const g=picks.slice(i,i+3),code=room(c,who,theme,at).code;
      if(g.every((n,j)=>n===code[j])){at++;hint=false;}else{burnt++;if(g.every(n=>n===0))hint=true;}
    }
    return {ok,at,burnt,hint,now:ok?picks.slice(picks.length-picks.length%3):[],win:at>=ROOMS,over:at>=ROOMS||burnt>=CANDLES};
  }
  const company=c=>pool(c).filter(p=>N().known(p.id)).sort((a,b)=>N().rapport(b.id)-N().rapport(a.id));
  function run(c,x,consent){
    const r=get(c);
    if(r.day===c.day)return fail('今天已经玩过一场了，明天换一间。');
    if(!Object.hasOwn(THEMES,x.theme||''))return fail('没有这个主题。');
    const p=company(c).find(q=>q.id===x.who);if(!p)return fail('请选一位认识、也愿意来的成年人。');
    if(N().balance(c.a.id,'personal')<FEE)return fail('个人钱包不够支付 ¥'+FEE+'。');
    const s=play(c,p.id,x.theme,x.picks);
    if(!s.ok||!s.over||s.now.length)return fail('还没有走完。');
    if(!['stay','hug','bye'].includes(x.how))return fail('请选择怎么结束。');
    if(x.how==='hug'&&!s.win)return fail('这一场没有逃出去。');
    return K.ending(core,c,'escape',[p.id],consent,{stay:x.how==='stay'},s.win,'蜡烛烧完了，工作人员来开了门，今天先回去吧。',
      p.name+'把最后一把锁，从里面重新扣上：「老板说，这间今晚没有别的客人。」',x.how==='hug'?'你们在出口抱了很久，后面的人等得直咳嗽。':s.win?'你们拍了一张通关照，'+p.name+'没有看镜头，在看你。':p.name+'说，下次一定要逃出去，又说，其实不逃也行。',
      ()=>{N().pay(FEE,c.a.id,{source:'personal',ledger:'gift'});const fresh=s.win&&!r.done.includes(x.theme);c.p[KEY]={day:c.day,done:fresh?[...r.done,x.theme]:r.done};
        return [...(x.how==='hug'?[K.bond(c,p.id,3)+'。']:[]),...(fresh?['第一次逃出「'+THEMES[x.theme][0]+'」，通关 '+(r.done.length+1)+' / '+Object.keys(THEMES).length+'。']:[])];});
  }
  function panel(c,st,E){
    const r=get(c),poor=Number(c.p.personalBalance||0)<FEE,back=btn('back','','不玩了，开门出去','不收钱，也不受罚');
    if(r.day===c.day)return line('今天已经玩过一场了，明天换一间。')+tip('通关 '+r.done.length+' / '+Object.keys(THEMES).length);
    if(!st.theme)return line('三间屋子，三把锁，一支蜡烛，两个人。')+tip('每把锁三位数，1 到 5，不重复，照线索就能推出来。蜡烛五格，猜错或要提示都烧一格。门票 ¥'+FEE+'，走完才收。')+list(Object.entries(THEMES).map(([k,t])=>btn('theme',k,t[0],poor?'个人钱包不够':r.done.includes(k)?'逃出来过':'还没有逃出来过',poor)).join(''));
    const p=company(c).find(q=>q.id===st.who);
    if(!p){const rows=company(c),pages=Math.max(1,Math.ceil(rows.length/8)),n=Math.min(Number(st.at)||0,pages-1);return '<h4>'+THEMES[st.theme][0]+' · 和谁一起？</h4>'+(rows.length?list(rows.slice(n*8,n*8+8).map(q=>btn('who',E(q.id),E(q.name),E(q.job||'')+' · 熟悉度 '+N().rapport(q.id))).join('')+(pages>1?btn('turn',(n+1)%pages,'换一批人',(n+1)+' / '+pages):'')+btn('back','','换一个主题','')):line('还没有合适的熟人，先去认识几位成年人。')+list(btn('back','','换一个主题','')));}
    const picks=st.picks||[],s=play(c,p.id,st.theme,picks),t=v=>E(v.replaceAll('{x}',p.name)),used=c.r.intimateDay===c.day,head=dots(s.at,ROOMS,'第几间')+tip('蜡烛还剩 '+(CANDLES-s.burnt)+' / '+CANDLES+' 格');
    if(s.over)return head+line(s.win?t(THEMES[st.theme][1][ROOMS-1][2]):'最后一格蜡烛灭了。黑暗里，'+E(p.name)+'的手还拉着你。')+list((s.win?btn('end','stay','不出去了，留下来',used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',used)+btn('end','hug','出门，抱一下','不记经历，关系 +3'):'')+btn('end','bye',s.win?'拍张通关照就走':'等人来开门','不记经历'));
    const [title,scene]=THEMES[st.theme][1][s.at],q=room(c,p.id,st.theme,s.at);
    return head+'<h4>'+title+'</h4>'+line(t(scene))+q.clues.map(v=>'<p class="a5-free-last">'+v+'</p>').join('')+(s.hint?tip(E(p.name)+'贴着你的耳朵说：「第一位是 '+q.code[0]+'。」'):'')+
      '<h4 aria-live="polite">密码：'+[0,1,2].map(i=>s.now[i]||'＿').join(' ')+'</h4>'+window.A5Look.seg('data-more="digit"','按数字',DIGITS.map(n=>[String(n),String(n)]),'',E).replace(/data-freeplay-pick="(\d)"/g,(m,n)=>m+' data-v="'+n+'"'+(s.now.includes(Number(n))?' disabled':''))+
      list((s.now.length?btn('undo','','退一位',''):s.hint||s.burnt>=CANDLES-1?'':btn('hint','','让'+E(p.name)+'悄悄告诉你一位','烧掉一格蜡烛'))+back);
  }
  function press(c,st,key,v){
    const picks=st.picks||[];
    if(key==='theme')return {more:{theme:v}};
    if(key==='turn')return {more:{theme:st.theme,at:Number(v)}};
    if(key==='who')return {more:{theme:st.theme,who:v,picks:[]}};
    if(key==='back')return {more:{},msg:st.who?'门从里面打开了，没有人受罚。':''};
    if(key==='undo')return {more:{...st,picks:picks.slice(0,-1)}};
    if(key==='digit'||key==='hint'){
      const next=key==='hint'?[...picks,0,0,0]:[...picks,Number(v)],was=play(c,st.who,st.theme,picks),now=play(c,st.who,st.theme,next);
      const msg=now.at>was.at?THEMES[st.theme][1][was.at][2].replaceAll('{x}',name(st.who)):now.burnt>was.burnt&&key==='digit'?'锁纹丝不动，蜡烛又短了一截。'+name(st.who)+'说：「不急，再靠近一点看。」':'';
      return {more:{...st,picks:next},msg:now.over&&now.win?'最后一把锁开了。':msg};
    }
    return {extra:{theme:st.theme,who:st.who,picks,how:v},who:[st.who]};
  }
  window.A5Escape=page({id:'escape',intro:'和一位愿意同去的成年人，被关进三间屋子。照线索推密码，不用猜。',panel,press,run,expose:{THEMES:Object.keys(THEMES),room:(who,theme,i)=>room(window.A5FreePlay.desk.view(),who,theme,i)}});
})();
