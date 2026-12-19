'use strict';
(function(){
  const levels=Object.freeze([
    [0,'新茶待焙'],[1,'初火沾香'],[3,'新芽试露'],[5,'浅焙生香'],
    [10,'青盏初温'],[15,'玉叶藏香'],[20,'晨露润芽'],[30,'微火养韵'],
    [45,'回甘渐显'],[60,'流香入盏'],[80,'春焙有成'],[100,'熟香初成'],
    [150,'金蕊含香'],[225,'兰韵盈盏'],[325,'月露醇香'],[450,'云焙回甘'],
    [650,'琥珀凝香'],[900,'锦盏流韵'],[1200,'沉香漫席'],[1600,'千焙留香'],
    [2100,'玉炉凝韵'],[2800,'满庭藏香'],[3800,'御焙藏春'],[5000,'阴香皇茶']
  ].map(Object.freeze));
  const N=()=>window.N2, E=()=>window.GameEngine;
  const enabled=(e=E())=>Boolean(e?.state&&window.CountyChronicle?.data(e.state).adults);
  const adult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&
    !['archived','dead','deceased','ordained','arrested'].includes(p.status));
  const entry=(e,id)=>e.state.m36Experience?.['p:'+id];
  function put(e,id,attrs){
    const old=e.state.m36Experience;
    if(!old||typeof old!=='object'||Array.isArray(old))e.state.m36Experience={};
    return e.state.m36Experience['p:'+id]={...entry(e,id),...attrs};
  }
  const cash=n=>'¥'+n.toLocaleString('zh-CN');
  const normalize=v=>typeof v==='string'&&/^\d+$/.test(v)?BigInt(v):
    Number.isSafeInteger(v)&&v>=0?BigInt(v):typeof v==='bigint'&&v>=0n?v:0n;
  const count=(e,id)=>normalize(entry(e,id)?.count);
  function rank(value){
    const n=normalize(value);
    let idx=levels.length-1;
    while(n<BigInt(levels[idx][0]))idx--;
    const level=idx+1;
    const next=levels[level];
    return {count:n,level,title:levels[idx][1],next:next?{at:next[0],title:next[1]}:null};
  }
  const forPerson=(e,p)=>rank(count(e,p.id));
  function record(e,people){
    if(!enabled(e))return;
    const unique=new Set();
    for(const p of people){
      if(!adult(p)||unique.has(p.id))continue;
      unique.add(p.id);put(e,p.id,{count:(count(e,p.id)+1n).toString()});
    }
  }
  function amount(value,p){
    const {level,count:n}=rank(value);
    if(level<12)return 0n;
    const base=level<24?BigInt(level)*100n:n/100n*50n;
    return p.job==='失足妇女'?base*2n:base;
  }
  function quote(p,next=false){
    if(!enabled()||!adult(p))return 0n;
    return amount(count(E(),p.id)+(next?1n:0n),p);
  }
  function settle(p){
    const value=quote(p);
    if(!value)return '';
    const limit=1000000000n, id=p.id;
    const amount=Number(value>limit?limit:value);
    const due=Number(N().balance(id,'personal'));
    // Existing wallet capacity is separate from the uncapped fee formula.
    const credit=Math.max(0,Math.min(amount,Math.floor(Number(limit)-due)));
    return credit&&N().credit(credit,id,{source:'personal'})?
      p.name+' 经验酬金 +'+cash(credit)+(BigInt(credit)<value?'（已达钱包容量）':'')+'。':
      p.name+' 的个人钱包已满，经验酬金未入账。';
  }
  const opted=id=>entry(E(),id)?.mail===true;
  function setMail(value){
    const a=N().actor();
    if(!enabled()||!adult(a)||typeof value!=='boolean')return false;
    put(E(),a.id,{mail:value});N().save();return true;
  }
  function textFor(p){
    const r=forPerson(E(),p);
    return '性能力 '+r.count.toLocaleString('zh-CN')+' 次 · '+r.level+' 级「'+r.title+'」';
  }
  function profileMarkup(p){
    const r=forPerson(E(),p);
    return '<details class="profile-fold county-plan" id="m36Experience"><summary>'+textFor(p)+'</summary>'+
      '<p class="item-desc">'+(r.next?'下一级「'+r.next.title+'」需 '+r.next.at.toLocaleString('zh-CN')+' 次。':
        '已是最高显示等级，次数继续累计；每满 100 次，基础酬金增加 ¥50。')+'</p>'+
      '<p class="item-desc">达到 12 级后，完成宜家酒店或金钱当铺的私密项目可另获经验酬金。'+
        (quote(p)?'按当前次数计算：'+cash(quote(p))+'。':'')+'</p>'+
      '<label class="county-opt"><input type="checkbox" id="m36ReceiveHotel" '+(opted(p.id)?'checked':'')+'> 接收宜家酒店邀约来信</label>'+
      '<p class="item-desc" id="m36MailStatus" role="status">'+(r.level<12?'开关可提前保存，达到 12 级后生效。':'允许熟人或陌生成年人发来邀约；不代表同意入住。')+'</p>'+
      '<details><summary>查看全部 24 级</summary><ol>'+levels.map(([at,name])=>'<li>'+name+' · '+at.toLocaleString('zh-CN')+' 次</li>').join('')+'</ol></details></details>';
  }
  function allowed(e,a,b){
    return adult(a)&&adult(b)&&a.id!==b.id&&N().playable(a)&&N().playable(b)&&
      !window.FamilyLife.related(e,a.id,b.id)&&[a,b].every(p=>
        p.privateCompanionIntimacyPreference!==false&&p.n2HotelPreference!==false&&
        !p.countyHouseholdPressure&&!e.state.marriages?.some(m=>m.forced&&!e.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(p.id)));
  }
  const hash=s=>Array.from(s).reduce((n,c)=>(Math.imul(n,31)+c.codePointAt(0))>>>0,0);
  function offer(a=N().actor()){
    const e=E(),d=e.state.day;
    if(!enabled(e)||!adult(a)||!opted(a.id)||rank(count(e,a.id)).level<12||
      entry(e,a.id)?.handledDay===d)return null;
    const list=N().people().filter(b=>allowed(e,a,b)).sort((x,y)=>x.id.localeCompare(y.id));
    if(!list.length)return null;
    const sender=list[(hash(a.id)+d)%list.length];
    return {to:a.id,from:sender.id,name:sender.name,day:d,known:N().known(sender.id)};
  }
  function valid(invite){
    if(!invite||invite.to!==N().actor()?.id)return false;
    const live=offer();
    return Boolean(live&&live.from===invite.from&&live.day===invite.day);
  }
  function dismiss(invite,{save=true}={}){
    if(!valid(invite))return false;
    put(E(),invite.to,{handledDay:invite.day});
    if(save)N().save();
    return true;
  }
  const unread=id=>N().actor()?.id===id&&offer()?1:0;
  window.M3Experience={enabled,levels,rank,count,forPerson,record,amount,quote,settle,setMail,profileMarkup,textFor,
    cash,offer,valid,dismiss,unread};
})();
