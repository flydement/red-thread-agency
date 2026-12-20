'use strict';
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
 const nav=Object.freeze({
  teahouse:{title:'茶馆 · 醒木排书',icon:'✦',lead:'自己排一回评书。先埋伏笔，再接住听客的期待。'},
  nightmarket:{title:'夜市 · 拼一桌宵夜',icon:'◈',lead:'每天来三位不同口味的客人，用摊上的菜拼出一桌。'},
  dock_billiards:{title:'码头 · 一库过关',icon:'◎',lead:'调角度、控力度，让白球借上库碰到花球。'},
  film_studio:{title:'片场 · 无声片剪辑台',icon:'▣',lead:'给三段字幕调入点和时长，让文字跟上画面的动作。'}
 });
 const tea=[
  ['半把钥匙','听客记得：钥匙先出现；敲门声要在开门前；听见潮声后才揭晓门外是谁。',['门开一线，传来潮声','渡口捡到半把钥匙','门外是失踪多年的船工','雨声里有人叩门'],[1,3,0,2]],
  ['伞下的人','留意：捡到伞才能看见名字；去伞铺之后再等失主；等到人才能认出他。',['伞铺师傅认出针脚','旧伞内侧写着一个名字','来取伞的人是幼时同窗','渡口捡到一把旧伞'],[3,1,0,2]],
  ['桥底信','听客想先知道信从哪来，再听到一句暗号；暗号要在相认前，余韵放到最后。',['天亮后桥上再没落下一封信','桥洞里压着一封旧信','来人认出是自己寄丢的信','卖花人念了一句暗号'],[1,3,2,0]]
 ];
 const dishes=[
  ['清汤豆花',8,['不辣','清淡','热食']],['烤鱼串',16,['辣','炭烤','热食']],['梅子银耳',9,['甜','不辣','凉品']],
  ['椒盐豆腐',11,['不辣','炭烤','热食']],['酸辣冷面',13,['辣','凉品']],['芝麻饭团',7,['不辣','清淡']],
  ['桂花小圆子',10,['甜','不辣','热食']],['辣烤菌菇',12,['辣','炭烤','热食']]
 ];
 const menus=[
  [31,[['晚归客','热食','不辣'],['嗜辣客','辣','炭烤'],['想吃甜的','甜','凉品']]],
  [31,[['刚下班','清淡','热食'],['跑完步','辣','凉品'],['带孩子','甜','不辣']]],
  [35,[['老街坊','炭烤','不辣'],['爱甜客','甜','热食'],['尝鲜客','辣','凉品']]]
 ];
 const films=[
  ['雨巷来信',[['窗灯亮／开场字幕','灯第 2 拍亮；第 5 拍敲门前须收掉。',2,3],['门外来客','第 5 拍敲门；门在第 8 拍开。',5,3],['门开见信','第 8 拍门开；第 12 拍切黑。',8,4]]],
  ['码头归船',[['雾里鸣笛','第 1 拍起雾；第 4 拍船头进画。',1,3],['船头进画','第 4 拍进画；第 9 拍缆绳落地。',4,5],['缆绳落地','从第 9 拍起；第 12 拍切黑。',9,3]]],
  ['小店熄灯',[['楼下有人等','第 1 拍见楼下；第 6 拍切到楼上。',1,5],['老板收钥匙','第 6 拍切到楼上；第 10 拍灯灭。',6,4],['灯灭以后','从第 10 拍起；第 12 拍切黑。',10,2]]]
 ];
 const tables=[[[57,130],[273,125]],[[72,135],[250,105]],[[63,113],[282,137]]], scores=['未过关','入门','熟手','招牌'];
 const bind=(r,sel,cb)=>r.querySelectorAll(sel).forEach(el=>el.addEventListener('click',()=>cb(el)));
 const validScore=v=>Number.isInteger(v)&&v>=0&&v<=3?v:0;
 const read=(id,scene)=>S().n2?.profiles?.['p:'+id]?.streetCraft353?.[scene];
 const upTo=(r,now)=>Number.isSafeInteger(r?.day)&&r.day>=1&&r.day<=now;
 const actor=()=>{const a=N().actor();return a&&N().playable(a)&&!a.needsParentConfirm&&!N().isNearDeath(a.id)?a:null;};
 const machine=(scene,day)=>({teahouse:tea,nightmarket:menus,dock_billiards:tables,film_studio:films}[scene])[(day-1)%3];
 function tally(id,scene,day,stars){
  const a=actor();
  if(!a||a.id!==id||S().currentScene!==scene||S().day!==day)return '';
  const old=read(id,scene), rank=scores[stars];
  if(upTo(old,day)&&old.day===day)return '练习成绩：'+rank+'。今天的正式成绩已经保存，不重复登记。';
  const p=N().profile(id), bag=p.streetCraft353;
  if(!bag||typeof bag!=='object'||Array.isArray(bag))p.streetCraft353={};
  p.streetCraft353[scene]={day,last:stars,best:Math.max(upTo(old,day)?validScore(old.best):0,stars),runs:Math.min(999999,(upTo(old,day)&&Number.isSafeInteger(old.runs)&&old.runs>0?old.runs:0)+1)};
  N().save();
  return '正式成绩：'+rank+'。已记入个人档案；今天仍可自由练习。';
 }
 function teaGame(root,[name,clue,pieces,answer],settle){
  let order=[];const box=root.querySelector('[data-craft-board]');
  function draw(){
   box.innerHTML='<h3>'+name+'</h3><p>'+clue+'</p><ol class="m353-storyorder">'+Array.from({length:4},(_,i)=>'<li>'+(order[i]===undefined?'待放入':pieces[order[i]])+'</li>').join('')+'</ol><div class="m353-grid">'+pieces.map((x,i)=>'<button type="button" class="btn-subtle" data-tea-piece="'+i+'" '+(order.includes(i)?'disabled':'')+'>'+x+'</button>').join('')+'</div><div class="county-choices"><button type="button" class="btn-subtle" data-tea-undo '+(order.length?'':'disabled')+'>撤回最后一句</button><button type="button" class="btn-primary" data-tea-submit '+(order.length===4?'':'disabled')+'>拍醒木开讲</button></div>';
   bind(box,'[data-tea-piece]',b=>{order.push(Number(b.dataset.teaPiece));draw();box.querySelector('[data-tea-piece]:not(:disabled),[data-tea-submit]')?.focus();});
   bind(box,'[data-tea-undo]',()=>{order.pop();draw();box.querySelector('[data-tea-piece]:not(:disabled)')?.focus();});
   bind(box,'[data-tea-submit]',()=>{
    const miss=answer.slice(0,3).filter((n,i)=>order.indexOf(n)>order.indexOf(answer[i+1])).map(n=>pieces[n]);
    settle(3-miss.length,miss.length?'伏笔没接上：应该先讲「'+miss.join('」、「')+'」。':'三处伏笔都接上了。最后一句讲完，听客还没舍得散。');
   });
  }
  draw();
 }
 function marketGame(root,[budget,people],settle){
  const pick=new Set(),box=root.querySelector('[data-craft-board]');
  const evaluate=()=>{
   const selected=[...pick].map(i=>dishes[i]), price=selected.reduce((n,d)=>n+d[1],0);
   // A single plate cannot be assigned to more than one person.
   let best=[];
   function match(i,used,done){
    if(i===people.length){if(done.length>best.length)best=done;return;}
    match(i+1,used,done);
    selected.forEach((d,j)=>{if(!used.includes(j)&&people[i].slice(1).every(tag=>d[2].includes(tag)))match(i+1,[...used,j],[...done,i]);});
   }
   match(0,[],[]);
   return {price,best};
  };
  box.innerHTML='<ul class="m353-customers">'+people.map(([n,a,b])=>'<li><strong>'+n+'</strong> '+a+'、'+b+'</li>').join('')+'</ul><p id="m353Budget" aria-live="polite"></p><div class="m353-grid">'+dishes.map(([n,c,t],i)=>'<button type="button" class="btn-subtle" data-dish="'+i+'" aria-pressed="false"><strong>'+n+' · ¥'+c+'</strong><small>'+t.join(' · ')+'</small></button>').join('')+'</div><div class="county-choices"><button type="button" class="btn-primary" data-market-submit>端上桌</button></div>';
  const paint=()=>{
   const {price}=evaluate();
   box.querySelector('#m353Budget').textContent='点了 '+pick.size+'/3 道 · ¥'+price+' / ¥'+budget+'（虚拟预算，不扣个人钱包）'+(price>budget?' · 超支':'');
   box.querySelector('[data-market-submit]').disabled=pick.size!==3||price>budget;
   box.querySelectorAll('[data-dish]').forEach(b=>{const i=+b.dataset.dish;b.disabled=pick.size===3&&!pick.has(i);b.setAttribute('aria-pressed',String(pick.has(i)));});
  };
  bind(box,'[data-dish]',b=>{const i=Number(b.dataset.dish);if(pick.has(i))pick.delete(i);else if(pick.size<3)pick.add(i);paint();});
  bind(box,'[data-market-submit]',()=>{
   const {price,best}=evaluate();
   if(pick.size!==3||price>budget)return;
   settle(best.length,best.length===3?'三个人都吃到了自己点名的口味，还剩 ¥'+(budget-price)+' 预算。':'未照顾到：'+people.filter((p,i)=>!best.includes(i)).map(p=>p[0]).join('、')+'。每位客人需要一道同时满足两项要求的菜。');
  });
  paint();
 }
 function filmGame(root,[name,tracks],settle){
  const box=root.querySelector('[data-craft-board]');
  box.innerHTML='<h3>'+name+'</h3><p>字幕从入点出现，经过所选拍数后收掉。三格边缘不重叠才清楚。</p><div class="m353-timeline" aria-hidden="true">'+Array.from({length:12},(_,i)=>'<span>'+(i+1)+'</span>').join('')+tracks.map((t,i)=>'<i data-film-bar="'+i+'"></i>').join('')+'</div>'+
    tracks.map(([n,clue],i)=>'<fieldset data-track="'+i+'"><legend>'+n+'</legend><small>'+clue+'</small><label>入点 <output>1</output><input aria-label="'+n+'入点" type="range" min="1" max="11" value="1" data-in></label><label>时长 <output>2</output><input aria-label="'+n+'时长" type="range" min="1" max="6" value="2" data-len></label></fieldset>').join('')+'<div class="county-choices"><button type="button" class="btn-primary" data-film-submit>送导演看片</button></div>';
  const values=()=>[...box.querySelectorAll('[data-track]')].map(x=>[+x.querySelector('[data-in]').value,+x.querySelector('[data-len]').value]);
  const paint=()=>values().forEach(([start,len],i)=>{
   const bar=box.querySelector('[data-film-bar="'+i+'"]');
   bar.style.gridColumn=start+' / '+Math.min(13,start+len);bar.style.gridRow=i+2;
   const [a,b]=box.querySelectorAll('[data-track="'+i+'"] output');a.value=start+' 拍';b.value=len+' 拍';
  });
  box.addEventListener('input',paint);
  bind(box,'[data-film-submit]',()=>{
   const cuts=values();
   const good=cuts.map(([s,n],i)=>s===tracks[i][2]&&n===tracks[i][3]&&cuts.every(([t,len],j)=>j===i||s+n<=t||t+len<=s));
   settle(good.filter(Boolean).length,good.every(Boolean)?'字幕和镜头动作刚好接上，没人需要抢着读完。':'要重新卡拍的字幕：'+tracks.filter((t,i)=>!good[i]).map(t=>t[0]).join('、')+'。对照提示检查入点、出点以及重叠。');
  });
  paint();
 }
 // Simple top-rail geometric reflection. The second segment stops at a cushion.
 function trace(start,target,deg,power){
  const rail=16,right=304,bottom=164,r=deg*Math.PI/180;
  const dx=Math.cos(r),dy=Math.sin(r),distance=power*4;
  const t=(start[1]-rail)/dy,side=(right-start[0])/dx;
  const first=Math.min(t,side,distance),head=[start[0]+dx*first,start[1]-dy*first];
  if(t>=side||distance<=t)return {points:[start,head],stars:0,note:distance<=t?'力度不足，没有碰到上库。':'先撞到右库了，角度再往上调整。'};
  const max=Math.min(distance-t,(right-head[0])/dx,(bottom-head[1])/dy);
  const hit=(target[0]-head[0])*dx+(target[1]-head[1])*dy;
  const nearest=Math.max(0,Math.min(max,hit));
  const gap=Math.hypot(target[0]-head[0]-dx*nearest,target[1]-head[1]-dy*nearest);
  const pts=[start,head,[head[0]+dx*max,head[1]+dy*max]];
  return {points:pts,stars:gap<8?3:gap<20?2:1,note:gap<8?'一库命中！':hit>max?'反弹后走得不够远，试试加力或改变角度。':'成功擦到上库，反弹线还没对准花球。'};
 }
 function dockGame(root,[start,target],settle){
  const box=root.querySelector('[data-craft-board]');
  box.innerHTML='<svg class="m353-billiard" viewBox="0 0 320 180" role="img" aria-label="绿色球桌，白球在左下，花球在右下，目标先撞上库"><rect x="4" y="4" width="312" height="172" rx="14" fill="#483327"/><rect x="16" y="16" width="288" height="148" rx="5" fill="#276856"/><path d="M16 16H304" stroke="#eac06c" stroke-width="3"/><polyline fill="none" stroke="#f8e7aa" stroke-width="2" stroke-dasharray="4 5"/><circle cx="'+start[0]+'" cy="'+start[1]+'" r="7" fill="#fff8e5"/><circle cx="'+target[0]+'" cy="'+target[1]+'" r="8" fill="#f4af63" stroke="#782f3e" stroke-width="2"/></svg><p>顶边金线是上库。白球碰上库后要够远，也要找对反弹角。</p><label>上仰角度 <output data-angle-output></output><input aria-label="上仰角度" data-angle type="range" min="12" max="76" value="32"></label><label>力度 <output data-power-output></output><input aria-label="力度" data-power type="range" min="10" max="100" value="60"></label><div class="county-choices"><button type="button" class="btn-primary" data-dock-submit>出杆</button></div>';
  const angle=box.querySelector('[data-angle]'),power=box.querySelector('[data-power]');
  const quote=()=>trace(start,target,+angle.value,+power.value);
  const line=box.querySelector('polyline');
  const paint=()=>{
   box.querySelector('[data-angle-output]').value=angle.value+'°';
   box.querySelector('[data-power-output]').value=power.value+' / 100';
   // Show the aim, but reveal the reflected trajectory only when playing the shot.
   const [a,b]=quote().points;line.setAttribute('points',[a,b].map(p=>p.join(',')).join(' '));
  };
  box.addEventListener('input',paint);
  bind(box,'[data-dock-submit]',()=>{
   const result=quote();
   line.setAttribute('points',result.points.map(p=>p.join(',')).join(' '));
   settle(result.stars,result.note);
  });
  paint();
 }
 const games={teahouse:teaGame,nightmarket:marketGame,dock_billiards:dockGame,film_studio:filmGame};
 function open(ui,onBack){
  const a=actor(),scene=S().currentScene,day=S().day;if(!a||!Object.hasOwn(nav,scene))return;
  const data=machine(scene,day), n=nav[scene], old=read(a.id,scene), already=upTo(old,day)&&old.day===day;
  ui.openModal('<section id="m353Craft" class="n2-street-panel m353-craft m353-'+scene+'"><header class="n2-street-top"><h2 class="section-heading">'+n.title+'</h2><button type="button" class="btn-subtle" data-craft-back>返回负责人</button></header><p class="m353-lead">'+n.lead+'</p><p>第 '+day+' 天 · '+(already?'已登记「'+scores[validScore(old.last)]+'」，现在是练习':'今天可登记一场，提交前可反复调整')+'</p><div data-craft-board></div><div role="status" tabindex="-1" data-craft-result hidden></div><button type="button" class="btn-subtle" data-craft-redo hidden>再练一次</button></section>','n2-street-modal');
  const root=document.querySelector('#m353Craft'), valid=()=>root.isConnected&&actor()?.id===a.id&&S().currentScene===scene&&S().day===day;
  bind(root,'[data-craft-back]',()=>valid()?onBack():ui.closeModal());
  bind(root,'[data-craft-redo]',()=>valid()?open(ui,onBack):ui.closeModal());
  const out=root.querySelector('[data-craft-result]');
  let submitted=false;
  games[scene](root,data,(stars,note)=>{
   if(submitted)return;
   if(!valid()){ui.closeModal();return;}
   const r=tally(a.id,scene,day,stars);
   if(!r)return;
   submitted=true;
   root.querySelectorAll('[data-craft-board] button,[data-craft-board] input').forEach(b=>b.disabled=true);
   out.hidden=false;out.textContent=r+' '+note;root.querySelector('[data-craft-redo]').hidden=false;out.focus();
  });
 }
 function profileMarkup(ui,id){
  if(N().actor()?.id!==id)return '';
  const items=Object.entries(nav).map(([scene,n])=>[n,read(id,scene)]).filter(([,r])=>upTo(r,S().day));
  return '<details class="county-plan" id="m353CraftProfile"><summary>场景专属玩法成绩 · '+items.length+'/4</summary>'+
   (items.length?'<ul class="m348-stats">'+items.map(([n,r])=>'<li><strong>'+n.title+'</strong><span>最佳 '+scores[validScore(r.best)]+' · '+(Number.isSafeInteger(r.runs)?r.runs:0)+' 场</span></li>').join('')+'</ul>':'<p>找茶馆、夜市、码头或片场的负责人，体验独立玩法。</p>')+'</details>';
 }
 window.M3StreetCraft={nav,open,profileMarkup};
})();
