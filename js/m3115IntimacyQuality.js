'use strict';
(()=>{
  const labels=['不甚满意','一般体验','基本满意','心满意足'];
  const regular=['hand','oral','chest','foot','vaginal','anal','sm','exposure'];
  const light=new Set(['hand','oral','chest','foot']);
  const key=id=>'p:'+id;
  const n=v=>typeof v==='string'&&/^\d+$/.test(v)?BigInt(v):Number.isSafeInteger(v)&&v>=0?BigInt(v):0n;
  const max=(a,b)=>a>b?a:b;
  const min=(a,b)=>a<b?a:b;
  const row=(e,id)=>e.state.m36Experience?.[key(id)];
  const fmt=v=>v.toLocaleString('zh-CN');
  const portion=(v,cap)=>Math.max(0,Math.min(1,(Number(v)||0)/cap));
  const breadthBonus=(e,id)=>{
    // Reuse the same participant-count rules as the profile; calculate before recording this encounter.
    const total=min(1000000n,window.M386ExperienceDetails?.peopleCount(e,id)??0n), people=Number(total);
    return 7*people/(people+20);
  };
  const bracket=score=>score<40?0:score<60?1:score<80?2:3;
  const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const average=(sum,size)=>size?Number((sum*10n+size/2n)/size)/10:null;
  function counts(details,k){
    // Synthetic preset activities did not record category observations for individual encounters.
    const estimated=(regular.includes(k)?50n*n(details?.fifties):0n)+(k==='vaginal'?n(details?.sources?.contest):0n);
    return max(0n,n(details?.acts?.[k])-estimated);
  }
  const secret=(e,p,effect)=>p?.age>=18&&e.getUnspokenSecretEntries?.(p)?.some(x=>x.effect===effect)===true;
  const trait=(e,p)=>secret(e,p,'oral_master');
  const stageOnly=k=>Object.hasOwn(window.M386ExperienceDetails?.stageDetails||{},k);
  const anal=k=>k==='anal'||stageOnly(k);
  const categoryKeys=()=>[...Object.keys(window.M386ExperienceDetails?.actLabels||{}).filter(k=>!stageOnly(k)),'unclassified'];
  function pleasureTotals(e,id){
    const raw=row(e,id)?.pleasure154||{};
    const categories=Object.fromEntries(categoryKeys().map(k=>{
      const count=n(raw[k]?.count),sum=min(n(raw[k]?.sum),100n*count);
      return [k,{count,sum,mean:average(sum,count)}];
    }));
    const count=Object.values(categories).reduce((a,b)=>a+b.count,0n),sum=Object.values(categories).reduce((a,b)=>a+b.sum,0n);
    return {categories,count,sum,mean:average(sum,count)};
  }
  const eligiblePoints=(details,k,bonus=0)=>counts(details,k)+(k==='oral'?min(counts(details,k),n(bonus)):0n);
  const skill=(details,k,training=0,bonus=0)=>Number(min(100n,eligiblePoints(details,k,bonus)/10n+n(training)));
  const level=(e,id,k,training=0)=>skill(row(e,id)?.details386,k,training,row(e,id)?.oralPracticeBonus133);

  function totals(e,id){
    const saved=row(e,id)?.quality115;
    const bins=labels.map((_,i)=>n(saved?.bins?.[i]));
    const size=bins.reduce((a,b)=>a+b,0n), sum=min(n(saved?.sum),100n*size);
    return {bins,size,sum,mean:average(sum,size)};
  }
  function makeSession(e,people,activity,occurrences){
    const byId=new Map(people.map(p=>[p.id,p])),scores=new Map(),cache=new Map(),oralObserved=new Map(),receipts=[],personal=new Map(),paired=new Map(),observed=new Map();
    function facts(p){
      if(cache.has(p.id))return cache.get(p.id);
      const stat=k=>portion(window.N2?.effectiveStat?.(p.id,k)??p[k],150);
      const tier=window.M3Experience?.forPerson(e,p).level??1;
      const value={
        tier,
        base:15+12*(stat('charm')+stat('appeal')+stat('flirt'))+
          12*portion(window.M3Body?.score?.(p.id,e)??500,1000)+
          12*portion(tier-1,23)+breadthBonus(e,p.id),
        oralMaster:trait(e,p),
        analPreference:secret(e,p,'anal_preference'),
        sweatPreference:secret(e,p,'sweat_preference'),
        likes:new Set(window.M386ExperienceDetails?.preference(e,p.id)||[])
      };
      cache.set(p.id,value);
      return value;
    }
    function rate(p,peer,types,qty){
      const self=facts(p), other=facts(peer);
      const extra=types.length?types.reduce((sum,k)=>{
        const mastery=level(e,p.id,k,row(e,p.id)?.classTraining125?.[k])/100;
        return sum+13*mastery+(other.likes.has(k)?6+6*mastery:0)+(k==='oral'&&self.oralMaster?8:0)+(anal(k)&&self.analPreference?10:0);
      },0)/types.length:0;
      const condition=window.M3174ProfileHealth?.multiplier(e,[p,peer],types)??1;
      const value=Math.max(self.tier>=24?100:self.tier>=21?90:0,Math.min(100,Math.round(condition*(self.base+extra+(self.sweatPreference&&peer.job==='农民工'&&peer.age>=18&&(!types.length||types.some(k=>!stageOnly(k)))?8:0))))),bin=bracket(value);
      const q=scores.get(p.id)||{...totals(e,p.id)};
      const times=BigInt(qty);
      q.sum+=BigInt(value)*times;q.bins[bin]+=times;scores.set(p.id,q);
      receipts.push({id:p.id,peer:peer.id,value,qty});
    }
    function feel(p,peer,types,times){
      const self=facts(p),other=peer?facts(peer):null;
      const data=personal.get(p.id)||pleasureTotals(e,p.id).categories;
      for(const k of types.length?types:['unclassified']){
        if(!Object.hasOwn(data,k))continue;
        const mastery=peer&&k!=='unclassified'?level(e,peer.id,k,row(e,peer.id)?.classTraining125?.[k])/100:0;
        const condition=window.M3174ProfileHealth?.multiplier(e,[p,peer],types)??1;
        const value=Math.round(Math.max(self.tier>=24?100:self.tier>=21?80:0,Math.min(100,condition*(35+(other?.base??self.base)*.42+10*mastery+
          (self.likes.has(k)?12:0)+(anal(k)&&self.analPreference?18:0)+(self.sweatPreference&&peer?.job==='农民工'&&peer.age>=18?18:0)))));
        data[k].sum+=BigInt(value)*times;data[k].count+=times;
      }
      personal.set(p.id,data);
    }
    function pair(a,b,types,qty=1){
      if(!byId.has(a.id)||!byId.has(b.id)||a.id===b.id||!Number.isSafeInteger(qty)||qty<=0)return;
      rate(a,b,types,qty);rate(b,a,types,qty);
      const categories=[...new Set(types)].filter(k=>Object.hasOwn(window.M386ExperienceDetails?.actLabels||{},k)),times=BigInt(qty);
      const scored=categories.filter(k=>!stageOnly(k));
      for(const [p,peer] of [[a,b],[b,a]]){
        // An explicitly recorded show is not an unclassified intimate interaction.
        if(scored.length||!categories.length)feel(p,peer,scored,times);
        paired.set(p.id,(paired.get(p.id)||0n)+times);
        const track=observed.get(p.id)||new Map();
        for(const k of categories)track.set(k,(track.get(k)||0n)+times);
        observed.set(p.id,track);
      }
      if(types.includes('oral'))for(const p of [a,b])if(facts(p).oralMaster){
        oralObserved.set(p.id,(oralObserved.get(p.id)||0n)+BigInt(qty));
      }
    }
    function fields(id,next){
      const prior=row(e,id), then=prior?.details386, q=scores.get(id);
      const special=['contest','fifty','feast'].includes(activity);
      const use=Object.keys(window.M386ExperienceDetails?.actLabels||{}).reduce((sum,k)=>{
        const qty=max(0n,counts(next,k)-counts(then,k));
        return sum+qty*BigInt(light.has(k)?1:regular.includes(k)?2:3);
      },0n);
      const loss=special?1n:use||BigInt(occurrences);
      const p=byId.get(id),remaining=max(0n,BigInt(occurrences)-(paired.get(id)||0n));
      if(p&&remaining){
        let covered=0n;
        if(!special)for(const k of Object.keys(window.M386ExperienceDetails?.actLabels||{})){
          const measured=min(remaining,max(0n,counts(next,k)-counts(then,k)-(observed.get(id)?.get(k)||0n)));
          if(measured){if(!stageOnly(k))feel(p,null,[k],measured);covered=max(covered,measured);}
        }
        if(remaining>covered)feel(p,null,[],remaining-covered);
      }
      const owned=personal.get(id);
      const newOral=next&&!special?min(oralObserved.get(id)||0n,max(0n,counts(next,'oral')-counts(then,'oral'))):0n;
      return {bodyWear115:(n(prior?.bodyWear115)+loss).toString(),
        ...(newOral?{oralPracticeBonus133:min(1000n,min(n(prior?.oralPracticeBonus133),counts(then,'oral'))+newOral).toString()}:{}),
        ...(q?{quality115:{sum:q.sum.toString(),bins:q.bins.map(String)}}:{}),
        ...(owned?{pleasure154:Object.fromEntries(Object.entries(owned).filter(([,v])=>v.count>0n).map(([k,v])=>
          [k,{count:v.count.toString(),sum:v.sum.toString()}]))}:{})};
    }
    function notify(){
      const id=window.N2?.actor?.()?.id;
      if(!byId.has(id)||typeof document==='undefined')return;
      const state=e.state, after=row(e,id), tally=n(after?.actual335);
      const lines=new Map();
      for(const r of receipts.filter(r=>r.id===id)){
        const item=lines.get(r.peer)||{name:byId.get(r.peer).name,sum:0,qty:0};
        item.sum+=r.value*r.qty;item.qty+=r.qty;lines.set(r.peer,item);
      }
      queueMicrotask(()=>{
        if(e.state!==state||window.N2?.actor?.()?.id!==id)return;
        // Some paths replace the ledger on failed writes. Do not show receipts for rolled-back settlements.
        if(row(e,id)!==after){
          const count=n(row(e,id)?.actual335);
          if(count<tally||(count===tally&&row(e,id)?.bodyWear115!==after?.bodyWear115))return;
        }
        const prior=pending.get(e);
        const isSame=prior?.actor===id&&prior.state===state;
        const rows=isSame?prior.rows:new Map();
        for(const [peer,item] of lines){
          const old=rows.get(peer);
          rows.set(peer,old?{...item,sum:item.sum+old.sum,qty:item.qty+old.qty}:item);
        }
        pending.set(e,{actor:id,state,rows});
        if(isSame)return;
        queueMicrotask(()=>{
          const batch=pending.get(e);pending.delete(e);
          if(!batch||batch.state!==e.state||window.N2?.actor?.()?.id!==id)return;
          const text=[...batch.rows.values()].map(({name,sum,qty})=>{
            const s=Math.round(sum/qty);
            return name+'：'+s+' 分 · '+labels[bracket(s)]+(qty>1?'（'+qty+' 次平均）':'');
          });
          if(text.length)window.GameUI?.toast?.('对方满意度｜'+text.join('；'),'jade');
          else window.GameUI?.toast?.('已记入经历；无可单独评估的对象。','jade');
        });
      });
    }
    return {pair,fields,notify};
  }
  const pending=new WeakMap();
  function pleasureMarkup(e,id){
    const score=pleasureTotals(e,id);
    const label=k=>k==='unclassified'?'未分类':window.M386ExperienceDetails.actLabels[k];
    const format=x=>x===null?'暂无记录':x.toFixed(1)+' 分';
    const cells=Object.entries(score.categories).filter(([k,v])=>k!=='unclassified'||v.count>0n).map(([k,v])=>
      '<div><dt>'+html(label(k).replace(/（[^（）]*）$/,''))+'</dt><dd>'+format(v.mean)+(v.count?' <small>· '+fmt(v.count)+' 次</small>':'')+'</dd></div>').join('');
    return '<details class="profile-fold" id="m3154Pleasure"><summary>性快感 <span class="profile-fold-meta">'+
      format(score.mean)+'</span></summary><div class="m386-fold-content"><p>总分：<strong>'+format(score.mean)+
      '</strong> · '+fmt(score.count)+' 条分类评分</p><dl class="m399-performance-list">'+cells+'</dl>'+
      '<p class="m386-caption">这是你自己的评分，不是对方满意度。总分按各分类记录次数加权；一场选多项，每项各记一次；舞台表演不计入。未记录具体分类时列入「未分类」。从本版本起记录，不回填旧评分。</p></div></details>';
  }
  function markup(e,id){
    const q=totals(e,id), d=row(e,id)?.details386, cats=Object.entries(window.M386ExperienceDetails?.actLabels||{}).filter(([k])=>!stageOnly(k));
    const metric=(name,value)=>'<div class="m386-metric"><dt>'+name+'</dt><dd>'+value+'</dd></div>';
    const prog=cats.map(([k,label])=>{
      const learned=window.M3125CategorySchool?.learned(e,id,k)||0, current=level(e,id,k,learned);
      const completed=eligiblePoints(d,k,row(e,id)?.oralPracticeBonus133), left=10n-completed%10n;
      const speed=k==='oral'&&trait(e,window.N2?.lookup?.(id))?2n:1n;
      return '<div class="m386-metric"><dt>'+html(label.replace(/（[^（）]*）$/,''))+'</dt>'+
        '<dd>'+current+' <small>/ 100</small></dd><dd class="m3120-skill-progress">已完成 '+fmt(counts(d,k))+' 次 · '+ (learned?'培训 +'+learned+' · ':'')+(current===100?'已满级':'距下一级 '+((left+speed-1n)/speed)+' 次')+'</dd></div>';
    }).join('');
    return '<section class="m386-stat-sheet m3115-quality" aria-label="亲密活动成长">'+
      '<details class="profile-fold" id="m3115Satisfaction"><summary>性交满意度 <span class="profile-fold-meta">'+
      (q.mean===null?'暂无评分':q.mean.toFixed(1)+' 分')+'</span></summary><div class="m386-fold-content">'+
      '<p>总分：<strong>'+(q.mean===null?'暂无评分':q.mean.toFixed(1)+' / 100')+'</strong> · '+fmt(q.size)+' 次评分</p>'+
      '<dl class="m386-metrics">'+labels.map((l,i)=>metric(l,fmt(q.bins[i])+' <small>次</small>')).join('')+'</dl>'+
      '<p class="m386-caption">显示对方给你的平均分。同一场有多位对象时分别评分；累计对象人数越多，评分加成越高（加成递减，上限 7 分）。旧评分不重算。档位分界：40 / 60 / 80。</p>'+
      '</div></details>'+pleasureMarkup(e,id)+
      '<details class="profile-fold"><summary>分类经验 <span class="profile-fold-meta">'+cats.length+' 项</span></summary><div class="m386-fold-content">'+
      '<dl class="m386-metrics">'+prog+'</dl><p class="m386-caption">性能力 21–23 级时，每次对方满意度至少 90，自己快感至少 80。24 级均为 100。历史均分按原始记录计算。每实际完成同一分类 10 次升 1 点；也可到怡红院培训，两者合计上限 100。培训不计实际次数或性能力指数。经验越高，满意度加成越多；符合对方偏好的分类有额外加成。「嘴强王者」启用期间，指定分类每实际完成 5 次升 1 点。</p></div></details></section>';
  }
  window.M3115IntimacyQuality=Object.freeze({makeSession,skill,level,totals,pleasureTotals,markup});
})();
