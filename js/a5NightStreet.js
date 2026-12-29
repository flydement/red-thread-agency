'use strict';
// A5.192 商业街的「夜色一条街」：午夜俱乐部的门口，加八家花钱的店。同行和收礼的人不限伴侣，愿不愿意由对方自己定。
// 每家店每天一次；带人喝酒、水疗、吃饭以后，当晚可以再问一次要不要留下。拍下的东西会给俱乐部添名气。
(() => {
  const {page,pool,saved,int,write,face,core,K}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {btn,list,line,tip,at,hash,name}=K,KEY='a5NightStreet',cash=n=>'¥'+n.toLocaleString('zh-CN');
  // 每档：[名称, 价钱, 关系, 场面]。night 表示当晚可以留下；gift 表示送给对方，会记在收藏里。
  const SHOPS={
    wine:{name:'夜阑酒窖',char:'酒',note:'地下三层，越往下越贵',night:true,ask:'今晚开哪一瓶？',tiers:[
      ['店家的散酒',280,2,'{x}喝得很慢，每喝一口，都要先看你一眼。'],['二十年的陈酿',1280,4,'只有一只杯子。{x}在你喝过的地方，又喝了一口。'],['包下整个酒窖',5800,7,'门从里面锁上了。{x}靠着冰凉的石墙，说热的时候，解开了领口。']]},
    dinner:{name:'天台私宴',char:'宴',note:'全城最高的一张桌子',night:true,ask:'今晚怎么安排？',tiers:[
      ['靠窗的双人位',980,3,'桌布很长，{x}的脚尖在底下，碰到了你的小腿，没有收回去。'],['包下天台，请一把小提琴',3600,5,'一曲终了，乐手识趣地走了。{x}坐到了你这一边。'],['关掉整栋楼的灯',12800,9,'全城都在你们脚下。{x}在风里贴紧你，问你敢不敢在这里吻一次。']]},
    spa:{name:'云端水疗',char:'泉',note:'双人房，毛巾是热的',night:true,ask:'今天做哪一种？',tiers:[
      ['双人足浴',360,2,'{x}怕痒，笑着往你这边躲，躲着躲着就不走了。'],['花瓣双人池',1680,4,'水面全是花瓣，什么也看不清。{x}说，看不清才好。'],['顶层套房，整晚不限时',6800,7,'技师教完手法就退了出去。{x}趴在你面前，说后背先来。']]},
    boat:{name:'夜航画舫',char:'舫',note:'船开出去，就没有别人了',night:true,ask:'今晚坐哪一条船？',tiers:[
      ['乌篷小船',420,2,'船一晃，{x}就跌进了你怀里。后来船不晃了，{x}也没有起来。'],['挂满灯笼的画舫',2200,4,'灯笼的红光落在{x}肩上，船夫背对着你们，一直没有回头。'],['包下整条船，开到江心',8800,8,'岸上的灯都看不见了。{x}把披肩铺在甲板上，说今晚的月亮，要躺着看。']]},
    cinema:{name:'最后一排影院',char:'影',note:'座位只有两个，片子不重要',night:true,ask:'今晚看哪一场？',tiers:[
      ['最后一排的情侣座',260,2,'片子讲了什么，谁也不记得。{x}只记得你的手放在哪里。'],['两个人的小厅',1380,4,'片尾的字走完了，灯没有亮。{x}说，再坐一会儿。'],['包场，放一部没有公映的',5200,7,'银幕上的人吻在一起，{x}偏过头来看你：「他们演得没有我们好。」']]},
    silk:{name:'丝缕内衣坊',char:'丝',note:'只量一次尺寸，永远替你记着',gift:true,ask:'送哪一件？',tiers:[
      ['真丝睡袍',520,3,'{x}隔着帘子试了很久，最后只伸出一只手，要你替自己系带子。'],['黑色蕾丝',1480,5,'{x}合上盒子，脸红得不敢看你，却问：「你想什么时候看？」'],['按尺寸定做的一整套',4600,8,'{x}说谁也不许看，过了一会儿又说：「你除外。」']]},
    jewel:{name:'暗香珠宝行',char:'珠',note:'柜台后面，还有一间贵宾室',gift:true,ask:'送哪一样？',tiers:[
      ['珍珠耳坠',1200,4,'{x}侧过头，让你替自己戴上。你的呼吸落在那只耳朵上，它红了。'],['贴身的细腰链',4800,6,'{x}把它藏在衣服底下，只有你们两个人知道它在那里。'],['独一无二的红宝石',28800,10,'{x}半天没有说话，最后把它贴在心口：「凉的。你来焐热。」']]},
    lot:{name:'红绳拍卖行',char:'槌',note:'三天一件，过时不候'}
  };
  const LOTS=[['民国歌女的檀木屏风',6000,'屏风上还留着一个口红印。'],['一张会响的雕花大床',12000,'拍卖师咳了一声，说它很结实。'],['没有寄出的一百封情书',5000,'最后一封只有一个字：来。'],['半面金箔舞会面具',8000,'另外半面，据说在她情人的棺材里。'],['旧上海的留声机',7000,'只有一张唱片，曲子慢得让人脸红。'],['一幅背对画师的裸背油画',18000,'画师一生只画过这一个人。'],['水晶吊灯',22000,'灯影落在人身上，像一层薄纱。'],['一把没有锁的钥匙',4000,'附了一张纸条：你会知道的。'],['一面背后刻字的铜镜',6500,'刻的是：只许你看。'],['名伶穿过的绣花鞋',9000,'鞋底写着一个不该出现的名字。'],['一箱没有标签的陈酒',11000,'据说喝过的人，都结婚了，或者私奔了。'],['半本烧焦的日记',5500,'烧掉的，都是最要紧的那几页。'],['一座会走错时间的座钟',14000,'每到午夜，就停一个钟头。'],['一匹月白色的旧绸缎',10000,'裁缝说，它只适合贴着皮肤。']];
  const WALKS=['谁都没有叫车。{x}牵着你，走进了街角还亮着灯的那家酒店。','{x}说鞋子磨脚，要你背。背到楼下，又说楼梯也走不动。','下起了小雨，你们躲进门洞里，{x}贴着你的耳朵说：「别等雨停了。」','{x}一路没有说话，开门的时候，钥匙掉了两次。'];
  const BIDS=[['按起拍价举牌',1],['加价一半',1.5],['直接翻倍',2]];
  const get=c=>{const r=saved(c,KEY)||{};return {used:r.used&&typeof r.used==='object'&&!Array.isArray(r.used)?r.used:{},gifts:(Array.isArray(r.gifts)?r.gifts:[]).filter(x=>x&&typeof x.name==='string'&&typeof x.item==='string').slice(-60),lots:(Array.isArray(r.lots)?r.lots:[]).filter(i=>int(i,0,LOTS.length-1)),last:r.last&&int(r.last.day)&&typeof r.last.who==='string'&&SHOPS[r.last.shop]?.night?r.last:null};};
  const round=c=>Math.floor(c.day/3);
  function lotOf(c,r){
    const left=LOTS.map((_,i)=>i).filter(i=>!r.lots.includes(i));if(!left.length)return null;
    const seed='lot:'+round(c)+':'+c.a.id,i=at(left,seed),[title,base,text]=LOTS[i];
    return {i,title,base,text,rival:Math.round(base*[.9,1.2,1.4,1.9][hash(seed+':r')%4])};
  }
  const usedUp=(c,r,shop)=>Object.hasOwn(r.used,shop)&&r.used[shop]===(shop==='lot'?round(c):c.day);
  const mate=(c,r)=>{const p=r.last&&r.last.day===c.day&&!r.last.done?N().lookup(r.last.who):null;return p&&!core.block(c,p,true)?p:null;};
  const company=c=>pool(c).filter(p=>N().known(p.id)).sort((a,b)=>N().rapport(b.id)-N().rapport(a.id));
  function run(c,x,consent){
    const r=get(c),put=row=>{c.p[KEY]={...r,...row};};
    if(x.step==='buy'){
      const s=Object.hasOwn(SHOPS,x.shop)?SHOPS[x.shop]:null,t=s?.tiers?.[x.tier];if(!t)return fail('店里没有这一样。');
      if(usedUp(c,r,x.shop))return fail('今天已经来过'+s.name+'了，明天再来。');
      const p=company(c).find(q=>q.id===x.who);if(!p)return fail('请选一位认识、也愿意来的成年人。');
      if(!consent.includes(p.id))return fail('要对方自己愿意才行。');
      return write(c,()=>{
        if(!N().pay(t[1],c.a.id,{source:'personal',ledger:'gift'}))return fail('个人钱包不够支付 '+cash(t[1])+'。');
        N().gainRapport(p.id,t[2],{affection:false});
        put({used:{...r.used,[x.shop]:c.day},...(s.gift?{gifts:[...r.gifts,{name:p.name,item:t[0],day:c.day}].slice(-60)}:{last:{day:c.day,who:p.id,shop:x.shop}})});
        return {ok:true,msg:t[3].replaceAll('{x}',p.name)+' 花了 '+cash(t[1])+'，熟悉度 +'+t[2]+'。'};
      });
    }
    if(x.step==='bid'){
      if(usedUp(c,r,'lot'))return fail('这一件已经落槌了，等下一件。');
      const lot=lotOf(c,r),b=BIDS[x.tier];if(!lot)return fail('好东西都已经在你家里了。');if(!b)return fail('请先决定怎么出价。');
      const price=Math.round(lot.base*b[1]);
      if(N().balance(c.a.id,'personal')<price)return fail('个人钱包不够支付 '+cash(price)+'。');
      if(price<lot.rival)return write(c,()=>{put({used:{...r.used,lot:round(c)}});return {ok:true,msg:'后排有人举了 '+cash(lot.rival)+'，槌子落下，不是你的。没有花钱。'};});
      const club=window.A5NightClub?.get(),fame=Math.max(1,Math.round(lot.base/3000));
      return write(c,()=>{
        if(!N().pay(price,c.a.id,{source:'personal',ledger:'gift'}))return fail('个人钱包不够支付 '+cash(price)+'。');
        put({used:{...r.used,lot:round(c)},lots:[...r.lots,lot.i]});
        if(club)c.p.a5NightClub={...club,fame:Math.min(999,club.fame+fame)};
        return {ok:true,msg:'落槌，'+lot.title+'归你了，花了 '+cash(price)+'。'+(club?'它摆进了午夜俱乐部，名气 +'+fame+'。':'先收在家里。')};
      });
    }
    if(x.step==='night'){
      const p=mate(c,r);if(!p)return fail('今晚没有人在等你。');
      if(c.e.state.period!==2)return fail('等天黑了再说。');
      return K.ending(core,c,'streetNight',[p.id],consent,{stay:true},true,'','从'+SHOPS[r.last.shop].name+'出来，'+at(WALKS,'walk:'+c.day+p.id).replaceAll('{x}',p.name),'',()=>{put({last:{...r.last,done:true}});return [];});
    }
    return fail('请重新选择。');
  }
  function panel(c,st,E){
    const r=get(c),money=Number(c.p.personalBalance||0),s=Object.hasOwn(SHOPS,st.shop||'')?SHOPS[st.shop]:null,wallet=tip('个人钱包 '+cash(money)),out=btn('back','','去别家看看','')+btn('street','','回到商业街','');
    const p=mate(c,r),used=c.r.intimateDay===c.day;
    const after=p?'<h4>今晚还没有结束</h4>'+face(p,E,'刚从'+SHOPS[r.last.shop].name+'出来')+list(btn('night','','问对方，要不要留下',c.e.state.period!==2?'等天黑了再说':used?'今天的亲密结算已经用过':'两个人再确认一次，每人经历 +1',c.e.state.period!==2||used)):'';
    if(!s)return wallet+after+list(btn('club','','午夜俱乐部',window.A5NightClub?.get()?'你的店':'空屋出租')+Object.entries(SHOPS).map(([k,v])=>btn('shop',k,v.name,usedUp(c,r,k)?(k==='lot'?'这一件已经落槌':'今天来过了'):v.note)).join('')+btn('street','','回到商业街',''))+
      (r.lots.length?'<h4>拍下的 · '+r.lots.length+' 件</h4>'+r.lots.map(i=>'<p class="a5-free-last">'+LOTS[i][0]+'</p>').join(''):'')+(r.gifts.length?'<h4>送出的礼物</h4>'+r.gifts.slice(-6).reverse().map(g=>'<p class="a5-free-last">'+E(g.item)+' · 给'+E(g.name)+'</p>').join(''):'');
    const head='<h4>'+s.name+'</h4>'+wallet;
    if(st.shop==='lot'){
      const lot=lotOf(c,r);if(!lot)return head+line('好东西都已经在你家里了。')+list(out);
      if(usedUp(c,r,'lot'))return head+line('这一件已经落槌了，三天一件，等下一件。')+list(out);
      return head+line(lot.title+'。'+lot.text)+tip('起拍价 '+cash(lot.base)+'，只能举一次牌。没拍到不花钱；拍到了会给俱乐部添名气。')+list(BIDS.map(([t,m],i)=>{const n=Math.round(lot.base*m);return btn('bid',i,t,cash(n)+(money<n?' · 钱不够':''),money<n);}).join('')+out);
    }
    if(usedUp(c,r,st.shop))return head+line('今天已经来过了，明天再来。')+after+list(out);
    const t=s.tiers[st.tier];
    if(!t)return head+line(s.ask)+list(s.tiers.map((x,i)=>btn('tier',i,x[0],cash(x[1])+' · 熟悉度 +'+x[2]+(money<x[1]?' · 钱不够':''),money<x[1])).join('')+out);
    const rows=company(c),pages=Math.max(1,Math.ceil(rows.length/8)),n=Math.min(Number(st.at)||0,pages-1);
    return head+line(t[0]+'，'+cash(t[1])+'。'+(s.gift?'送给谁？':'和谁一起？'))+(rows.length?list(rows.slice(n*8,n*8+8).map(q=>btn('buy',E(q.id),E(q.name),E(q.job||'')+' · 熟悉度 '+N().rapport(q.id))).join('')+(pages>1?btn('turn',(n+1)%pages,'换一批人',(n+1)+' / '+pages):'')+btn('shop',st.shop,'换一样','')):line('还没有合适的熟人，先去认识几位成年人。')+list(out));
  }
  function press(c,st,key,v){
    if(key==='street')return {go:ui=>window.N2Street.open(ui)};
    if(key==='club')return {go:()=>window.M3Desk.open('club')};
    if(key==='back')return {more:{}};
    if(key==='shop')return {more:{shop:v}};
    if(key==='tier')return {more:{shop:st.shop,tier:Number(v)}};
    if(key==='turn')return {more:{...st,at:Number(v)}};
    if(key==='bid')return {extra:{step:'bid',tier:Number(v)},keep:{shop:'lot'}};
    if(key==='night'){const p=mate(c,get(c));return {extra:{step:'night'},who:p?[p.id]:[]};}
    return {extra:{step:'buy',shop:st.shop,tier:st.tier,who:v},who:[v],keep:{shop:st.shop}};
  }
  const desk=page({id:'nightstreet',intro:'商业街入夜以后才热闹的那一段。每家店每天去一次。',panel,press,run});
  // 商业街页面上的门面。shop 为空时从总览进。
  let door='';
  const render=(body,ui)=>{const shop=door;door='';return desk.render(body,ui,'',shop?{shop}:{});};
  const card=(id,char,title,text)=>'<button type="button" class="n2-storefront a5-night-door" data-night-door="'+id+'"><span class="a5-night-sign" aria-hidden="true">'+char+'</span><strong>'+title+'</strong><small>'+text+'</small></button>';
  const section=()=>desk.available()?'<div class="n2-storefronts">'+card('club','夜','午夜俱乐部',window.A5NightClub.get()?'进自己的店 ›':'空屋出租 · 开一家店 ›')+Object.entries(SHOPS).map(([k,s])=>card(k,s.char,s.name,(s.tiers?cash(s.tiers[0][1])+' 起':'三天一件')+' ›')).join('')+card('escape','困','密室同困','¥180 ›')+'</div>':'';
  function bind(root,guard){
    for(const x of root.querySelectorAll('[data-night-door]'))x.onclick=guard(()=>{
      if(!desk.available())return;
      if(['club','escape'].includes(x.dataset.nightDoor))return window.M3Desk.open(x.dataset.nightDoor);
      door=x.dataset.nightDoor;window.M3Desk.open('nightstreet');
    });
  }
  window.A5NightStreet=Object.freeze({...desk,render,section,bind,lot:()=>{const c=window.A5FreePlay.desk.view();return lotOf(c,get(c));}});
})();
