'use strict';
// A5.34 workshop commissions: three customers a day, pick the cloth and colour they hint at, earn pay and fame.
(() => {
  const ORDERS=3,ENERGY=8,PAY=[80,200,360],FAME=[0,1,3];
  const LEVELS=Object.freeze([[0,'学徒',0],[30,'裁缝',.05],[90,'名匠',.10],[200,'大师',.15]]);
  const CLOTHS=Object.freeze({linen:'亚麻',silk:'真丝',wool:'羊毛',denim:'牛仔布'});
  const COLOURS=Object.freeze({red:'朱红',green:'松绿',ivory:'米白',navy:'藏蓝'});
  const CLOTH_HINTS={linen:['夏天穿，要透气吸汗','天热出门，越清爽越好'],silk:['赴宴用，要有光泽、垂得下来','想要滑滑的，灯下会发亮'],
    wool:['入冬穿，暖和最要紧','早晚风大，得厚实保暖'],denim:['天天干活，要耐磨耐脏','搬货上工穿，结实第一']};
  const COLOUR_HINTS={red:['家里办喜事，要喜庆的颜色','想要一眼就热闹的颜色'],green:['喜欢松树竹子那样的颜色','想要像山里春天的颜色'],
    ivory:['素净些，像刚煮好的豆浆','要浅、要柔，配什么都行'],navy:['稳重点，深一些不显脏','像夜里的江水那样深']};
  const GUESTS=['茶馆掌柜','中学老师','早点摊主','出租车司机','花店老板','退休会计','乐队鼓手','邮局大姐','木工师傅','药店店员'];
  const WANTS=['外套','围裙','衬衫','长裙','马甲','披肩','短褂','礼服'];
  const N=()=>window.N2,E=()=>window.GameEngine;
  const int=(v,max)=>Number.isSafeInteger(v)&&v>0?Math.min(v,max):0;
  const read=id=>{
    const r=N().profile(id)?.a5Workshop,day=E().state.day;
    return {fame:int(r?.fame,99999),total:int(r?.total,999999),day,done:r?.day===day&&r.done&&typeof r.done==='object'&&!Array.isArray(r.done)?r.done:{}};
  };
  const level=fame=>LEVELS.filter(row=>fame>=row[0]).at(-1);
  const discount=id=>N().profile(id)?level(read(id).fame)[2]:0;
  function orders(id){
    let seed=[...String(id)+'|'+E().state.day].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,17);
    const next=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
    const cloths=Object.keys(CLOTHS),colours=Object.keys(COLOURS),start=next(GUESTS.length);
    return Array.from({length:ORDERS},(_,i)=>{
      const cloth=cloths[next(4)],colour=colours[next(4)];
      return {index:i,guest:GUESTS[(start+i*3)%GUESTS.length],want:WANTS[next(WANTS.length)],cloth,colour,
        hint:CLOTH_HINTS[cloth][next(2)]+'；'+COLOUR_HINTS[colour][next(2)]+'。'};
    });
  }
  function make(actorId,index,cloth,colour){
    const n=N(),a=n.actor(),fail=msg=>({ok:false,msg});
    if(!a||a.id!==actorId||!(a.age>=18)||!n.playable(a)||n.isNearDeath(actorId))return fail('当前角色不能接工坊委托。');
    const order=orders(actorId)[index],now=read(actorId);
    if(!order||!Object.hasOwn(CLOTHS,cloth)||!Object.hasOwn(COLOURS,colour))return fail('请先选好布料和颜色。');
    if(Object.hasOwn(now.done,index))return fail('这单今天已经交货。');
    const energy=n.canSpendEnergy(actorId,'工坊委托');
    if(!energy.ok)return fail(energy.msg);
    if(n.getEnergy(actorId)<ENERGY)return fail('精力不足，做一单需要 '+ENERGY+' 点精力。');
    const hits=Number(order.cloth===cloth)+Number(order.colour===colour),p=n.profile(actorId);
    const nextDone={...now.done,[index]:hits};
    const perfectStreak=Object.keys(nextDone).length===ORDERS&&Object.values(nextDone).every(v=>v===2);
    const totalPay=PAY[hits]+(perfectStreak?200:0),totalFame=FAME[hits]+(perfectStreak?2:0);
    const before=structuredClone(p),undo=()=>{for(const key of Object.keys(p))delete p[key];Object.assign(p,before);};
    try{
      if(!n.credit(totalPay,actorId,{source:'personal',ledger:'craft75'}))throw Error('wallet');
      n.spendEnergy(actorId,ENERGY,'工坊委托');
      p.a5Workshop={fame:Math.min(99999,now.fame+totalFame),total:now.total+1,day:now.day,done:nextDone};
      if(n.save()===false)throw Error('save');
    }catch{undo();return fail('存档未写入，工钱、精力和名气均未变动。');}
    const was=level(now.fame),is=level(p.a5Workshop.fame);
    return {ok:true,hits,streak:perfectStreak,msg:order.guest+['摇摇头：布料和颜色都不是我想要的。','点点头：差一点点就完全合心意了。','连声叫好：就是我想要的样子！'][hits]+
      ' 工钱 +¥'+totalPay+'，名气 +'+totalFame+(perfectStreak?'（🎉 今日三单全中 · 口碑爆单额外 +¥200、名气 +2）':'')+(is!==was?'，升为「'+is[1]+'」，套装定制享 '+(100-is[2]*100)/10+' 折。':'。')};
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  function markup(actor){
    if(!(actor?.age>=18))return '';
    const r=read(actor.id),now=level(r.fame),next=LEVELS.find(row=>row[0]>r.fame),left=ORDERS-Object.keys(r.done).length;
    const pick=(i,kind,label,map)=>'<div class="a5k-pick" role="radiogroup" aria-label="'+label+'">'+Object.entries(map).map(([key,name])=>
      '<label class="a5k-chip"><input type="radio" name="a5k-'+kind+'-'+i+'" value="'+key+'"><span class="a5k-'+kind+'-'+key+'">'+name+'</span></label>').join('')+'</div>';
    return '<section class="county-plan a5k" id="a5Workshop"><h3>每日委托 · 今天还有 '+left+' 单</h3>'+
      '<p class="item-desc">听客人的描述，选对布料和颜色。全对 ¥'+PAY[2]+'，对一样 ¥'+PAY[1]+'；今日三单全中触发「口碑爆单」额外奖 ¥200、名气 +2；每单 '+ENERGY+' 点精力。</p>'+
      '<p class="a5k-fame"><strong>'+now[1]+'</strong><progress max="'+(next?next[0]:r.fame||1)+'" value="'+r.fame+'"></progress><small>名气 '+r.fame+(next?' / '+next[0]+' 升为'+next[1]:' · 最高级')+
        (now[2]?' · 套装 '+(100-now[2]*100)/10+' 折':'')+'</small></p>'+
      orders(actor.id).map(o=>Object.hasOwn(r.done,o.index)?
        '<article class="a5k-order is-done"><strong>'+o.guest+' · '+o.want+'</strong><p>已交货 · '+['不太满意','比较满意','非常满意'][int(r.done[o.index],2)]+'（合适的是'+CLOTHS[o.cloth]+' · '+COLOURS[o.colour]+'）</p></article>':
        '<article class="a5k-order" data-a5k-order="'+o.index+'"><strong>'+o.guest+' · 想做一件'+o.want+'</strong><p>“'+esc(o.hint)+'”</p>'+
        pick(o.index,'cloth','布料',CLOTHS)+pick(o.index,'colour','颜色',COLOURS)+
        '<button type="button" class="btn-primary" data-a5k-make="'+o.index+'" disabled>选好布料和颜色</button></article>').join('')+'</section>';
  }
  function bind(root,actor,done){
    const box=root.querySelector('#a5Workshop'),state=E().state,day=state.day;
    if(!box)return;
    const chosen=(card,kind)=>card.querySelector('input[name^="a5k-'+kind+'-"]:checked')?.value;
    box.addEventListener('change',ev=>{
      const card=ev.target.closest('[data-a5k-order]'),button=card?.querySelector('[data-a5k-make]');
      if(!button)return;
      button.disabled=!(chosen(card,'cloth')&&chosen(card,'colour'));
      if(!button.disabled)button.textContent='开工交货';
    });
    box.addEventListener('click',ev=>{
      const button=ev.target.closest('[data-a5k-make]');
      if(!button||button.disabled||!root.isConnected||state!==E().state||day!==state.day||N().actor()?.id!==actor.id)return;
      const card=button.closest('[data-a5k-order]');
      done(make(actor.id,Number(button.dataset.a5kMake),chosen(card,'cloth'),chosen(card,'colour')),'#a5Workshop');
    });
  }
  window.A5Workshop=Object.freeze({CLOTHS,COLOURS,LEVELS,orders,read,make,discount,markup,bind});
})();
