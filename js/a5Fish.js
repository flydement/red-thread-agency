'use strict';
// A5.60 江边垂钓：每天五竿。咬钩后看鱼的动静，三步里做对两步就能上岸。
// 当天每一竿遇到什么、怎么挣扎，由日期、人物和竿数决定，读档不会改变。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg}),CASTS=5,ENERGY=3,PRIZE=600;
  const hash=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>0;};
  const SPOTS={river_jog:'绿道栈桥',park:'公园江滩',dock_billiards:'老码头'};
  const BAITS={worm:{name:'蚯蚓',cost:5,text:'什么鱼都吃一点'},corn:{name:'酒泡玉米',cost:10,text:'大块头喜欢'},shrimp:{name:'活河虾',cost:20,text:'引得来凶猛的鱼'}};
  // 鱼：名称、最小和最大厘米、单价、饵、限定街区或天气。
  const FISH=[
    ['crucian','鲫鱼',12,28,18,['worm','corn']],['minnow','白条',8,18,8,['worm']],['loach','泥鳅',10,20,12,['worm']],
    ['goby','黄颡鱼',12,26,28,['worm','shrimp']],['carp','鲤鱼',30,70,40,['corn'],{}],['grass','草鱼',40,90,48,['corn']],
    ['bream','鳊鱼',20,45,32,['corn','worm']],['perch','鲈鱼',22,50,55,['shrimp']],['mandarin','鳜鱼',20,48,75,['shrimp'],{spot:'dock_billiards'}],
    ['catfish','大鲶鱼',45,110,70,['shrimp'],{night:true}],['eel','河鳗',35,80,85,['worm','shrimp'],{rain:true}],['koi','走失的锦鲤',30,60,60,['corn'],{spot:'park'}]
  ].map(([id,name,min,max,price,bait,only={}])=>Object.freeze({id,name,min,max,price,bait,only}));
  // 鱼的动静和该做的事。
  const PULLS=[['线猛地一沉，往江心窜','loose'],['竿尖一点一点地抖，没有大动静','hold'],['线忽然松了，鱼正朝岸边游','reel'],['浮漂被拖得横着跑','loose'],['鱼停在水底不动了','hold'],['水面翻起一朵浪，它没力气了','reel']];
  const MOVES={loose:'放一点线',hold:'稳住不动',reel:'赶紧收线'};
  const read=p=>{
    const r=p?.a5Fish&&typeof p.a5Fish==='object'?p.a5Fish:{},got={};
    for(const f of FISH){const n=r.got?.[f.id];if(Number.isSafeInteger(n)&&n>=f.min&&n<=f.max)got[f.id]=n;}
    const num=v=>Number.isSafeInteger(v)&&v>0?v:0;
    return {day:Number.isSafeInteger(r.day)?r.day:0,casts:Number.isSafeInteger(r.casts)?Math.max(0,Math.min(CASTS,r.casts)):0,got,prize:r.prize===true,
      totalCaught:num(r.totalCaught),earned:num(r.earned),feast:Math.min(9,num(r.feast))};
  };
  function view(){
    const e=E(),a=N()?.actor();if(!a||!N().selectedId())return null;const p=N().profile(a.id),r=read(p),s=e.state;
    return {e,a,p,r,day:s.day,spot:s.currentScene,used:r.day===s.day?r.casts:0};
  }
  function gate(c){
    if(!c)return '先选择一位人物，用个人身份来钓鱼。';
    return window.A5Trip?.block(c.a.id)||(!Object.hasOwn(SPOTS,c.spot)?'先到江边来。':'')||(c.used>=CASTS?'今天的五竿用完了，明天再来。':'')||
      (N().isNearDeath?.(c.a.id)?'先去诊所恢复身体。':'')||(N().getEnergy(c.a.id)<=ENERGY?'精力不足，需要多于 '+ENERGY+' 点。':'');
  }
  // 这一竿会遇到的鱼和三次动静。
  function bite(c,bait){
    const s=c.e.state,rain=/rain|storm/.test(s.weather),seed='fish:'+c.day+':'+c.a.id+':'+c.used+':'+bait;
    const pool=FISH.filter(f=>f.bait.includes(bait)&&(!f.only.spot||f.only.spot===c.spot)&&(!f.only.night||s.period===2)&&(!f.only.rain||rain));
    // 越贵的鱼越少见。
    const weights=pool.map(f=>Math.round(1000/(10+f.price))),total=weights.reduce((x,y)=>x+y,0);let n=hash(seed)%total,i=0;while(n>=weights[i])n-=weights[i++];
    const f=pool[i],roll=hash(seed+':cm')%1000/1000;
    return {fish:f,cm:Math.round(f.min+(f.max-f.min)*roll*roll),pulls:[0,1,2].map(k=>PULLS[hash(seed+':p'+k)%PULLS.length])};
  }
  function land(bait,moves){
    const c=view(),no=gate(c);if(no)return fail(no);
    if(!Object.hasOwn(BAITS,bait)||!Array.isArray(moves)||moves.length!==3||moves.some(m=>!Object.hasOwn(MOVES,m)))return fail('这一竿还没钓完。');
    const cost=BAITS[bait].cost;if(N().balance(c.a.id,'personal')<cost)return fail('个人钱包余额不足 ¥'+cost+'。');
    const b=bite(c,bait),f=b.fish,hits=moves.filter((m,i)=>m===b.pulls[i][1]).length,ok=hits>=2,span=(b.cm-f.min)/(f.max-f.min),pay=ok?Math.round(f.price*(.7+.6*span)):0;
    const isRare=ok&&f.price>=60;
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(!N().pay(cost,c.a.id,{source:'personal',ledger:'fish_cost'}))return fail('支付失败。');
      if(pay&&!N().credit(pay,c.a.id,{source:'personal',ledger:'fish_sale'}))return fail('个人钱包余额已达上限。');
      N().setEnergy(c.a.id,N().getEnergy(c.a.id)-ENERGY);
      const got={...c.r.got},fresh=ok&&!got[f.id],best=ok&&b.cm>(got[f.id]||0);if(best)got[f.id]=b.cm;
      c.p.a5Fish={day:c.day,casts:c.used+1,got,prize:c.r.prize,
        totalCaught:c.r.totalCaught+(ok?1:0),earned:c.r.earned+pay,feast:Math.min(9,c.r.feast+(isRare?1:0))};
      return {ok:true,caught:ok,fish:f.id,cm:b.cm,pay,msg:ok?'钓上一条 '+b.cm+' 厘米的'+f.name+'，卖了 ¥'+pay+'。'+(fresh?'鱼谱新增一种！':best?'破了自己的纪录！':'')+(isRare?' 另留了一条鲜货可带回家加餐！':''):'线一松，鱼跑了。看准它的动静再动手。'};
    },'保存失败，这一竿不算，未扣费。');
  }
  function cookRare(home=false){
    const c=view();if(!c)return fail('先选择一位人物。');
    if(c.r.feast<1)return fail('目前没有留下的稀有鲜鱼，钓到鳜鱼、大鲶鱼、河鳗或锦鲤即可获得。');
    const kitchen=Boolean(window.R4Housing?.active?.(c.p,c.e.state.day)&&window.R4Housing.read(c.p)?.upgrades?.kitchen>0);
    if(home&&!kitchen)return fail('家里要先添置厨房设备，才能做鱼宴。');
    if(home&&c.p.homeFeastDay===c.e.state.day)return fail('今天已经在家做过鱼宴了。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const gain=home&&kitchen?18:15,beforeE=N().getEnergy(c.a.id),afterE=Math.min(100,beforeE+gain);
      N().setEnergy(c.a.id,afterE);
      const notes=['精力 +'+(afterE-beforeE)];
      const e=c.e,m=e.state.marriages?.find(r=>!e.isMarriageArchived(r)&&[r.male?.id,r.female?.id].includes(c.a.id));
      const d=!m&&e.state.dating?.find(r=>[r.male?.id,r.female?.id].includes(c.a.id));
      const row=m||d;
      if(row){
        const field=m?'satisfaction':'affection',was=Number.isFinite(row[field])?row[field]:50,bonus=home&&kitchen?3:2;
        row[field]=Math.min(100,was+bonus);
        if(row[field]>was)notes.push((m?'家庭满意度':'伴侣好感')+' +'+(row[field]-was));
      }
      c.p.a5Fish={...c.r,feast:c.r.feast-1};
      if(home)c.p.homeFeastDay=c.e.state.day;
      return {ok:true,msg:(home?'在家灶上做了一桌鱼宴。':'炖了一锅鲜掉眉毛的江鱼汤！')+notes.join(' · ')+'。'};
    },'保存失败，鲜鱼未消耗。');
  }
  function claim(){
    const c=view();if(!c)return fail('先选择一位人物。');if(c.r.prize)return fail('奖励已经领过了。');
    if(Object.keys(c.r.got).length<FISH.length)return fail('鱼谱还没集齐。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(!N().credit(PRIZE,c.a.id,{source:'personal',ledger:'fish_sale'}))return fail('个人钱包余额已达上限。');
      c.p.a5Fish={...c.r,prize:true};return {ok:true,msg:'集齐整本鱼谱，钓友会送来 ¥'+PRIZE+'。'};
    });
  }
  const summary=()=>{const c=view();return c?'鱼谱 '+Object.keys(c.r.got).length+' / '+FISH.length+(c.used<CASTS?' · 剩 '+(CASTS-c.used)+' 竿':' · 今日已收竿'):'';};
  const where=f=>f.only.spot?'只在'+SPOTS[f.only.spot]:f.only.night?'只在晚上':f.only.rain?'只在下雨天':f.bait.map(b=>BAITS[b].name).join('、');
  function render(body,ui,note='',play=null){
    const c=view(),esc=ui.escapeAttr,no=gate(c),s=E().state;if(!c){body.innerHTML='<p>'+no+'</p>';return;}
    const at=Object.hasOwn(SPOTS,c.spot),n=Object.keys(c.r.got).length,pct=Math.round(n/FISH.length*100);
    const b=play&&!no?bite(c,play.bait):null,scene=id=>window.GAME_CONFIG.SCENES[id].shortName||SPOTS[id];
    const rain=/rain|storm/.test(s.weather),night=s.period===2;
    const hints=[
      rain&&'雨天 · 河鳗出没',
      night&&'夜晚 · 大鲶鱼出没',
      c.spot==='dock_billiards'&&'老码头 · 鳜鱼钓点',
      c.spot==='park'&&'公园江滩 · 锦鲤钓点'
    ].filter(Boolean);
    const pips=Array.from({length:CASTS},(_,i)=>'<i class="a5-fish-pip'+(i<CASTS-c.used?' is-left':'')+'"></i>').join('');
    const canCatchNow=f=>(!f.only.spot||f.only.spot===c.spot)&&(!f.only.night||night)&&(!f.only.rain||rain);
    const stepPips=b?'<div class="a5-step-dots" aria-label="拉竿进度">'+[0,1,2].map(i=>'<i class="'+(i<play.moves.length?'is-done':i===play.moves.length?'is-now':'')+'"></i>').join('')+'</div>':'';
    body.innerHTML='<section class="a5-fish"><div class="a5-fish-hero"><div><h3>江边垂钓</h3><small>'+(at?SPOTS[c.spot]:'未在江边钓点')+(c.r.totalCaught?' · 累计 '+c.r.totalCaught+' 条 · ¥'+c.r.earned.toLocaleString('zh-CN'):'')+'</small></div><div class="a5-fish-casts"><small>今日余竿 '+(CASTS-c.used)+'/'+CASTS+'</small><div class="a5-fish-pips">'+pips+'</div></div></div>'+
      (hints.length?'<div class="a5-fish-hints">'+hints.map(h=>'<span class="a5-fish-hint">'+esc(h)+'</span>').join('')+'</div>':'')+
      '<p role="status" data-fish-msg>'+esc(note)+'</p>'+
      (b?'<div class="a5-fish-stage">'+stepPips+'<p class="a5-tg-line">'+(play.moves.length?'':'咬钩了！')+b.pulls[play.moves.length][0]+'。</p><p class="item-desc">第 '+(play.moves.length+1)+' / 3 步 · 做对两步就能上岸（每竿精力 '+ENERGY+'）</p><div class="a5-tg-list">'+Object.entries(MOVES).map(([k,v])=>'<button type="button" data-fish-move="'+k+'"><strong>'+v+'</strong></button>').join('')+'</div></div>':
        '<p class="item-desc">'+(at?SPOTS[c.spot]+' · 今天还剩 '+(CASTS-c.used)+' 竿 · 每竿精力 '+ENERGY:'能下竿的地方：'+Object.values(SPOTS).join('、')+'。')+'</p>'+
        (c.r.feast?'<div class="county-choices" style="margin:4px 0 6px"><button type="button" class="btn-subtle" data-fish-feast>🍲 鲜鱼加餐（存 '+c.r.feast+' 份 · 精力+15 / 伴侣+2）</button></div>':'')+
        (!at?'<div class="a5-tg-list">'+Object.keys(SPOTS).map(id=>'<button type="button" data-fish-go="'+id+'"><strong>去'+SPOTS[id]+'</strong><small>'+esc(scene(id))+'</small></button>').join('')+'</div>':
          no?'<p class="item-desc">'+esc(no)+'</p>':'<h4>选饵下竿</h4><div class="a5-tg-list">'+Object.entries(BAITS).map(([k,x])=>'<button type="button" data-fish-bait="'+k+'" '+(N().balance(c.a.id,'personal')<x.cost?'disabled':'')+'><strong>'+x.name+'</strong><small>¥'+x.cost+' · '+x.text+'</small></button>').join('')+'</div>'))+
      '<div class="a5-fish-book-head"><h4>鱼谱 · '+n+' / '+FISH.length+'</h4><small>收集度 '+pct+'%</small></div><i class="a5-goal-bar is-total"><b style="width:'+pct+'%"></b></i>'+
      (n===FISH.length&&!c.r.prize?'<button type="button" class="btn-primary" data-fish-prize>领取集齐奖励 ¥'+PRIZE+'</button>':'')+
      '<ul class="a5-fish-book">'+FISH.map(f=>{
        const got=Boolean(c.r.got[f.id]),rare=f.price>=60,nowOk=at&&canCatchNow(f);
        const tag=rare?'<em class="a5-fish-tag is-rare">稀有</em>':nowOk&&!got?'<em class="a5-fish-tag is-now">可钓</em>':'';
        return '<li class="'+(got?'is-got':'')+(rare?' is-rare':'')+'"><strong>'+(got?f.name:'？？？')+tag+'</strong><small>'+(got?'最大 '+c.r.got[f.id]+' 厘米 · 参考 ¥'+f.price:where(f))+'</small></li>';
      }).join('')+'</ul></section>';
    const live=()=>body.isConnected&&E().state===s&&s.day===c.day&&N().actor()?.id===c.a.id;
    const on=(q,fn)=>{for(const x of body.querySelectorAll(q))x.onclick=()=>{if(live())fn(x);};};
    on('[data-fish-go]',x=>{const r=window.N2Town.travel(x.dataset.fishGo);if(r.ok)ui.renderAll();render(body,ui,r.ok?'到'+SPOTS[x.dataset.fishGo]+'了。':r.msg);});
    on('[data-fish-bait]',x=>render(body,ui,'',{bait:x.dataset.fishBait,moves:[]}));
    on('[data-fish-move]',x=>{const moves=[...play.moves,x.dataset.fishMove];if(moves.length<3)return render(body,ui,'',{bait:play.bait,moves});const r=land(play.bait,moves);if(r.ok)ui.renderAll();render(body,ui,r.msg);});
    on('[data-fish-feast]',()=>{const r=cookRare();if(r.ok)ui.renderAll();render(body,ui,r.msg);});
    on('[data-fish-prize]',()=>{const r=claim();if(r.ok)ui.renderAll();render(body,ui,r.msg);});
  }
  window.A5Fish=Object.freeze({FISH,SPOTS,BAITS,CASTS,read,view,bite,land,cookRare,claim,summary,render});
})();
