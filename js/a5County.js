'use strict';
// 临江生活簿。只在点击操作时创建个人记录。
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const pages=[],jobs=[],commands=new Map();
  const button=(k,t)=>'<button type="button" class="btn-subtle" data-county="'+k+'">'+t+'</button>';
  const esc=t=>window.GameUI.escapeAttr(String(t));
  const cash=n=>'¥'+Number(n||0).toLocaleString('zh-CN');
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  function context(){
    const e=E(),s=e.state,a=N().actor();
    if(!a||!N().selectedId()||a.age<18||!N().playable(a))return null;
    const p=N().profile(a.id),r=p.county65||{};
    return {e,s,a,p,r,day:s.day};
  }
  function act(c,key){
    const now=context();
    if(!now||now.s!==c.s||now.a.id!==c.a.id||now.day!==c.day||!commands.has(key))return;
    const result=window.M3VenueInvites.saveAction(now.e,()=>{
      now.p.county65=now.r;
      const msg=commands.get(key)(now);
      return msg?{ok:true,msg}:{ok:false,msg:'条件已变化，未执行。'};
    });
    if(result.ok)window.GameUI.renderAll();
    return result.msg;
  }
  function open(){
    const c=context(),ui=window.GameUI;
    if(!c)return ui.toast('请切换到成年个人身份。','warn');
    ui.openModal('<section id="county65" class="county65"></section>','n2-street-modal');
    const root=document.getElementById('county65');
    function metrics(x){
      const {e,s,a,p,r}=x;
      const energy=Math.max(0,Math.min(100,Math.round(Number(N().getEnergy?.(a.id)??100))));
      const rep=window.M3TownEffects?.reputation?.(e,a)||{name:'初出茅庐',score:0,progress:0};
      const homes=(window.R4Housing?.read?.(p)?.mode==='own'?1:0)+(window.A5Rental?.read?.(p)?.length||0);
      const shops=Object.keys(window.R4Enterprise?.read?.(p)||{}).length;
      const ties=[['配偶',s.marriages],['交往',s.dating],['朋友',s.friends]].reduce((n,[kind,rows])=>n+list(rows).filter(row=>row&&!row.archived&&!row.pendingConfirmation&&!(kind==='配偶'&&e.isMarriageArchived?.(row))&&(row.male?.id===a.id||row.female?.id===a.id)).length,0);
      const gen=window.A5Legacy?.config?.(p)?.gen||1;
      const weather=e.getCurrentWeather?.()?.name||'晴';
      const trend=window.M3TownEffects?.trend?.(e)?.tag||'';
      return {energy,rep,homes,shops,ties,gen,weather,trend};
    }
    const badgeFor=(name,x)=>{
      const {s,a,p,r}=x;
      if(name==='街坊生活')return x.e.isSandbox()?'沙盒':s.countyAuto?'运行中':'已暂停';
      if(name==='长久记忆')return list(p.keepsakes72).length+' 条';
      if(name==='我的关系网')return metrics(x).ties+' 位';
      if(name==='临江新闻')return r.join===x.day?'今日已参':'可参加';
      if(name==='连锁经营')return '团队 '+Math.min(5,count(r.skill))+'/5';
      if(name==='家庭成长与传承')return '笔记 '+count(r.lessons)+'/5';
      if(name==='人生目标与结局'){
        const done=endings.filter((_,i)=>Boolean(r.endings?.[i])).length;
        return '已收录 '+done+'/'+endings.length;
      }
      return '';
    };
    function draw(note=''){
      const x=context();if(!x||x.a.id!==c.a.id||x.s!==c.s)return;
      const m=metrics(x),a=x.a;
      const expanded=[...root.querySelectorAll('details[open]')].map(d=>d.dataset.page);
      const face=window.A5Free?.face?.(a)||'<i class="a5-seal" aria-hidden="true">'+esc((a.name||'我')[0])+'</i>';
      const meta=[a.age+' 岁',a.edu,a.job].filter(Boolean).join(' · ');
      root.innerHTML='<header class="c65-hero">'+
          '<div class="c65-hero-main">'+face+'<div class="c65-hero-copy"><strong>'+esc(a.name)+(m.gen>1?'<span class="a5-legacy-gen">第 '+m.gen+' 代</span>':'')+'</strong><span class="c65-hero-meta">'+esc(meta)+'</span><span class="c65-hero-sub">第 '+x.day+' 天 · '+esc(m.weather)+(m.trend?' · '+esc(m.trend):'')+'</span></div></div>'+
          '<div class="c65-hero-cash"><small>个人钱包</small><strong>'+cash(x.p.personalBalance)+'</strong></div>'+
        '</header>'+
        '<div class="c65-kpis">'+
          '<button type="button" class="c65-kpi" data-county="daily"><small>当前精力</small><strong>'+m.energy+'<span>/100</span></strong><i class="c65-bar"><b style="width:'+m.energy+'%"></b></i></button>'+
          '<button type="button" class="c65-kpi" data-county="trend"><small>个人口碑</small><strong>'+esc(m.rep.name)+'</strong><span class="c65-kpi-sub">'+m.rep.score+' 分</span></button>'+
          '<button type="button" class="c65-kpi" data-county="housing"><small>房产与产业</small><strong>'+m.homes+' 房 · '+m.shops+' 店</strong><span class="c65-kpi-sub">查看资产</span></button>'+
          '<button type="button" class="c65-kpi" data-county="growth"><small>已确认关系</small><strong>'+m.ties+' 位</strong><span class="c65-kpi-sub">成长档案</span></button>'+
        '</div>'+
        '<p role="status">'+esc(note)+'</p>'+
        '<nav class="c65-nav" aria-label="生活簿快捷入口">'+
          button('autoplay','全自动人生')+button('legacy','传给下一代')+button('trip','出门旅行')+button('wallet','钱包流水')+button('housing','房产生活')+button('growth','成长档案')+
        '</nav>'+
        pages.map(([name,fn],i)=>{
          const badge=badgeFor(name,x);
          return '<details class="c65-card" data-page="'+i+'" '+(expanded.includes(String(i))||(!note&&!i)?'open':'')+'><summary><span>'+name+'</span>'+(badge?'<em>'+esc(badge)+'</em>':'')+'</summary><div class="c65-card-body">'+fn(x)+'</div></details>';
        }).join('');
      root.onclick=ev=>{
        const key=ev.target.closest('[data-county]')?.dataset.county;
        if(!key)return;
        if(['trip','wallet','growth','legacy','autoplay','housing','daily','trend'].includes(key))return window.M3Desk.open(key);
        const msg=act(x,key);if(root.isConnected)draw(msg||'请重新打开生活簿。');
      };
    }
    draw();
  }
  const events=[];
  const list=x=>Array.isArray(x)?x:[];
  function record(s,text){
    s.countyNews=[{day:s.day,text},...list(s.countyNews)].slice(0,40);
  }
  function dawn(e){
    const s=e.state;
    if(s.countyDay===s.day)return;
    if(s.countyAuto===true&&!e.isSandbox()){
      s.countyDay=s.day;
      for(const run of events)run(e,s);
    }
  }
  commands.set('toggle',({s,e})=>{
    if(e.isSandbox())return;
    s.countyAuto=s.countyAuto!==true;
    return s.countyAuto?'明早起街坊自主活动。':'已暂停，不影响已有记录。';
  });
  pages.push(['街坊生活',({s,e})=>e.isSandbox()?'沙盒请使用原有的「人物自主」设置。':
    '<p>全县共用 · 默认关闭。启用后每日安排街坊工作和往来，随时可暂停。</p>'+
    button('toggle',s.countyAuto?'暂停自主生活':'开启自主生活')+
    list(s.countyNews).slice(0,8).map(n=>'<p>第 '+count(n?.day)+' 天 · '+esc(n?.text)+'</p>').join('')]);
  const available=(s,p)=>p?.id&&p.id!==s.n2?.actorId&&p.age>=18&&!p.needsParentConfirm&&!p.countyHouseholdPressure&&!window.A5Trip?.away(p.id)&&!N().isNearDeath?.(p.id);
  events.push((e,s)=>{
    const pool=list(s.members),size=pool.length;
    let paid=0;
    for(let i=0;i<size&&paid<3;i++){
      const a=pool[(s.day*3+i)%size],p=s.n2?.profiles?.['p:'+a?.id];
      if(!p||!a?.job||a.age>=65||/学生|复读|待业|无业|退休/.test(a.job)||p.countyShift===s.day||!available(s,a))continue;
      const shifts=count(p.countyShifts),wage=90+Math.min(6,Math.floor(shifts/5))*10;
      if(!N().credit(wage,a.id,{source:'personal',ledger:'work'}))continue;
      p.countyShift=s.day;p.countyShifts=shifts+1;paid++;
      record(s,a.name+' · '+a.job+' 出勤 '+p.countyShifts+' 天，工资 '+cash(wage));
    }
  });
  events.push((e,s)=>{
    const ok=p=>available(s,p)&&p.n2OutingPreference!==false&&p.n2TalkPreference!==false;
    const friends=list(s.friends);
    let row;
    for(let i=0;i<friends.length;i++){
      const f=friends[(s.day+i)%friends.length];
      if(f&&!f.archived&&!f.pendingConfirmation&&f.familiarity<100&&Number.isFinite(f.familiarity)&&ok(f.male)&&ok(f.female)){row=f;break;}
    }
    if(row){
      row.familiarity=Math.min(100,row.familiarity+2);
      record(s,row.male.name+'和'+row.female.name+'相约散步，熟悉度 '+row.familiarity);
    }
    if(!s.n2?.actorId||!window.N2Life||s.day%2)return;
    const place=s.day%4?'park':'teahouse';
    const from=list(s.members).find(p=>ok(p)&&window.N2Life.mayReceive(p.id,place,s.day+1));
    if(from)window.N2Life.receive(from.id,place,s.day+1);
  });
  pages.push(['长久记忆',({p})=>list(p.keepsakes72).slice(0,48).map(x=>{
    const who=x&&N().lookup(x.id);
    return who?'<p>第 '+count(x.day)+' 天 · '+esc(who.name)+' · '+esc(x.text)+'</p>':'';
  }).join('')||'赴约、帮忙和久别重逢会留下记忆。']);
  pages.push(['我的关系网',({s,a,e})=>{
    const links=[];
    for(const [name,rows,field] of [['配偶',s.marriages,'satisfaction'],['交往',s.dating,'affection'],['朋友',s.friends,'familiarity']]){
      for(const row of list(rows)){
        if(!row||row.archived||row.pendingConfirmation||name==='配偶'&&e.isMarriageArchived(row))continue;
        const who=row.male?.id===a.id?row.female:row.female?.id===a.id?row.male:null;
        if(who)links.push('<p>'+name+' · '+esc(who.name)+' · '+({配偶:'满意度',交往:'好感',朋友:'熟悉度'})[name]+' '+count(row[field])+'</p>');
      }
    }
    return links.join('')||'暂无已确认的关系。';
  }]);
  const news=['旧书摊义卖','修桥志愿日','河岸花市','邻里厨房'];
  const event=day=>news[Math.floor((day-1)/3)%news.length];
  commands.set('join',({day,r,a})=>{
    if(r.join===day||window.A5Trip?.away(a.id)||N().getEnergy(a.id)<=5)return;
    N().setEnergy(a.id,N().getEnergy(a.id)-5);r.join=day;r.visits=count(r.visits)+1;
    N().gainRapport&&N().people().filter(x=>x.id!==a.id&&N().known(x.id)).slice(0,2).forEach(x=>N().gainRapport(x.id,1,{affection:false}));
    return '参加了'+event(day)+'，精力 −5。';
  });
  pages.push(['临江新闻',({day,r,s})=>'<p>今日天气 · '+esc(E()?.getCurrentWeather?.().name||'晴')+' · '+event(day)+'，还剩 '+(3-(day-1)%3)+' 天。活动累计 '+count(r.visits)+' 次。</p>'+
    (r.join===day?'今天已参加':button('join','参加 · 精力 −5，最多两位熟人熟悉度 +1'))]);
  const branches=p=>Object.values(window.R4Enterprise.read(p)).filter(b=>b.staff>0);
  commands.set('train',({day,r,p,a})=>{
    if(r.course===day||!branches(p).length||count(r.skill)>=5||!N().pay(300,a.id,{source:'personal',ledger:'course75'}))return;
    r.course=day;r.skill=Math.min(5,count(r.skill)+(window.A5Study?.fast(E(),a.id,a)?10:1));
    return '店员培训完成，所有有帮工的分店需求提高。';
  });
  pages.push(['连锁经营',({p,r,day})=>{
    const n=branches(p).length,skill=Math.min(5,count(r.skill));
    return '<p>有人值班的分店 '+n+' 家 · 团队 '+skill+' / 5 级</p><p>每级让有帮工的店需求 +1。培训后两店以上联营再 +2。</p>'+
      (n&&skill<5&&r.course!==day?button('train','培训一次 ¥300'):'每天限一次，需要在岗帮工。');
  }]);
  const children=({e,a})=>window.FamilyLife.forParent(e,a.id).filter(x=>x.child&&x.parents.some(p=>p.id===a.id));
  const graduate=c=>children(c).map(x=>window.FamilyLife.status(c.e,x)).find(x=>x.adult&&x.grown?.person&&N().playable(x.grown.person))?.grown.person;
  commands.set('mentor',c=>{
    const {r,day,a}=c;
    if(!children(c).length||r.lesson===day||count(r.lessons)>=5||N().getEnergy(a.id)<=5)return;
    N().setEnergy(a.id,N().getEnergy(a.id)-5);
    r.lesson=day;r.lessons=count(r.lessons)+1;
    return '把今天学到的本事，写进了家里的笔记。';
  });
  commands.set('pass',c=>{
    const {a,r}=c,b=graduate(c);
    if(!b||r.heir||count(r.lessons)<5||!N().pay(1000,a.id,{source:'personal',ledger:'legacy77'}))return;
    if(!N().credit(1000,b.id,{source:'personal',ledger:'legacy77'}))return;
    const q=N().profile(b.id);q.county65||={};
    q.county65.skill=Math.max(count(q.county65.skill),Math.min(5,count(r.skill)));
    r.heir=b.id;
    return '已传给'+b.name+'经营经验和 ¥1,000。';
  });
  pages.push(['家庭成长与传承',c=>{
    const {r,day,e}=c,rows=children(c),b=graduate(c);
    if(!rows.length)return '目前没有已登记的子女。';
    return rows.map(x=>'<p>'+esc(x.child.nickname||'孩子')+' · '+Math.floor(e.getChildAgeMonths(x.child)/12)+' 岁</p>').join('')+
      '<p>家庭笔记 '+count(r.lessons)+' / 5 · 每天可记录一次。写满后可向首位已独立的成年子女传承经营等级，并转交 ¥1,000。每位家长一次。</p>'+
      (r.heir?'已传承':count(r.lessons)<5?r.lesson===day?'今天已记录':button('mentor','记录心得 · 精力 −5'):b?button('pass','传给'+esc(b.name)+' · ¥1,000'):'等待子女成年并独立。');
  }]);
  const endings=[
    ['山海来信','去过 4 个不同目的地',c=>window.A5Trip.been(c.p).size,4,'你把沿途的纪念品摆在窗台。每逢下雨，屋里就仿佛有了潮声。'],
    ['满街灯火','两家有帮工的店，完成 3 级团队培训',c=>branches(c.p).length>=2?count(c.r.skill):0,3,'收摊时，两条街的伙计都来找你吃夜宵。你把明天的钥匙交给了他们。'],
    ['街坊的老朋友','参加 12 次县城活动',c=>count(c.r.visits),12,'老街修好那天，大家在桥头留了个位置，等你一起拍合影。'],
    ['家书有继','完成一次家庭传承',c=>Number(!!c.r.heir),1,'晚饭后，孩子翻开你的笔记，在末页写下了自己的第一行。']
  ];
  endings.forEach(([name,,progress,need],i)=>commands.set('end'+i,c=>{
    if(c.r.endings?.[i]||progress(c)<need)return;
    c.r.endings={...c.r.endings,[i]:c.day};
    return '已收录「'+name+'」，仍可继续生活。';
  }));
  pages.push(['人生目标与结局',c=>'<div class="c65-endings">'+endings.map(([name,hint,progress,need,text],i)=>{
    const done=Boolean(c.r.endings?.[i]),cur=Math.min(need,progress(c)),pct=Math.round((done?1:cur/need)*100);
    return '<article class="c65-ending'+(done?' is-done':'')+'"><h4>'+name+(done?'<em>已收录</em>':'<em>'+cur+'/'+need+'</em>')+'</h4>'+
      '<i class="c65-bar"><b style="width:'+pct+'%"></b></i>'+
      (done?'<p>第 '+count(c.r.endings[i])+' 天 · '+text+'</p>':
        '<p>'+hint+'</p>'+(cur>=need?button('end'+i,'收录本章'):''))+'</article>';
  }).join('')+'</div>']);
  window.A5County={open,dawn,act,context};
})();
