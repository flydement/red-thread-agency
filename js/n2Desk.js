'use strict';
(()=>{
  const N=()=>window.N2,T=()=>window.N2Town,E=()=>window.GameEngine;
  const portrait=(p,avatar=false)=>window.PortraitEngine.renderPortraitSVG(p,{mode:avatar?'avatar':'card',decorative:true,ignoreDivorce:true});
  const thumb=p=>`<span class="avatar-thumb">${portrait(p,true)}</span>`;
  const deskState=new WeakMap();
  const familyFilters=[['all','全部'],['married','家庭'],['dating','交往']];
  function draft(a){
    const s=E().state;
    if(!deskState.has(s))deskState.set(s,new Map());
    const list=deskState.get(s);
    if(!list.has(a.id))list.set(a.id,{query:'',filter:'all',page:0});
    return list.get(a.id);
  }
  function scenePeople(ui){
    const sc=T().scene(),host=T().host(sc);
    const npc=ui.world.entities.find(row=>row.id===host.id)?.char||{...host,...host.appearance};
    return [{p:npc,role:'host',label:host.name,note:T().read().stamp?'已集章':'街坊小事'},
      ...(sc.id==='shop'?T().guests().map(p=>({p,role:'contact',label:p.name,note:'同桌茶客'})):[]),
      ...T().nearby().map(p=>({p,role:'guest',label:sc.id==='shop'?p.name:window.N2Talk.viewName(p),
        note:N().known(p.id)?'再聊聊':sc.id==='shop'?'来访街坊':'打个招呼'}))];
  }
  function nearby(ui){
    const esc=ui.escapeAttr,sc=T().scene(),peers=scenePeople(ui);
    return `<div class="n2-heading"><h2>${esc(sc.name)} · 现场</h2><small>${peers.length} 人</small></div>
      <div class="n2-here">${peers.map(({p,role,label,note})=>
        `<button type="button" data-n2-here="${esc(p.id)}" class="n2-here-${role}">
          ${thumb(p)}<span><strong>${esc(label)}</strong><small>${esc(note)}</small></span></button>`).join('')}
      </div>`;
  }
  function relationship(a,id){
    const s=E().state;
    const match=r=>(r.male.id===id&&r.female.id===a.id)||(r.female.id===id&&r.male.id===a.id);
    if(s.marriages.some(m=>!E().isMarriageArchived(m)&&match(m)))return '我的伴侣';
    if(s.dating.some(match))return '交往中';
    if(window.PrivateCompanion?.linked?.(E(),a.id).some(x=>x.person.id===id))return '私密伴侣';
    if(s.friends.some(match))return '我的朋友';
    return '';
  }
  function home(ui,a,task){
    const esc=ui.escapeAttr,p=N().profile(a.id),sc=T().scene(),row=T().read(),d=draft(a);
    const peers=scenePeople(ui);
    const known=N().people().filter(q=>q.id!==a.id&&N().known(q.id)&&N().status(q.id)!=='第三者');
    const here=new Set(peers.map(r=>r.p.id));
    for(const q of known){
      if(!here.has(q.id))peers.push({p:q,role:'contact',label:q.name,note:relationship(a,q.id)||'我的熟人'});
    }
    const preferred=d.scene===sc.id?d.focus:null;
    const item=peers.find(r=>r.p.id===preferred)||peers[0];
    const {p:q,label,role}=item;
    const index=peers.indexOf(item),host=role==='host',met=N().known(q.id),turn=window.N2Talk.last(q.id);
    const line=host?(row.helped===E().state.day?'今天可多亏了你，坐下来歇歇吧。':T().stories[sc.id].line):
      turn?.say||(met?'有段日子没见了，最近忙什么呢？':'你好呀，一起坐坐吗？');
    const count=Number(!!task.done.chat)+Number(!!(task.done.help||task.done.visit));
    const recent=N().lookup(p.lastPeer);
    const latest=recent&&recent.id!==a.id&&recent.id!==q.id&&N().known(recent.id)?window.N2Talk.last(recent.id):null;
    const plan=window.N2Life.upcoming?.(a.id);
    const shipment=window.M3StreetMarket?.pending(a.id),market=window.M3StreetMarket?.cards[sc.id];
    const adultOn=window.HouseholdRelations?.adults?.(E())===true;
    const selfMar=E().state.marriages?.find(m=>!E().isMarriageArchived(m)&&[m.male,m.female].some(x=>x?.id===a.id))||null;
    const selfPreg=N().pregnancySummary?.(E(),a,adultOn,selfMar)||null;
    const selfEnergy=Number(a.age)>=18?(N().getEnergy?N().getEnergy(a.id):100):null;
    const selfSuccubusDays=Number(a.age)>=18?(N().succubusTrainingRemainingDays?N().succubusTrainingRemainingDays(a.id):0):0;
    return `<div class="n2-heading"><h2>${esc(sc.name)}</h2>
      <button type="button" class="n2-link" data-n2-tab="manage" data-n2-todo>${task.claimed?'今日已领取 ¥45':count===2?'领取今日补贴 ¥45':'今日已完成 '+count+' / 2'} ›</button></div>
      <div class="n2-board">
        <div class="n2-board-pair">
          <button type="button" class="n2-person-card n2-photo is-self" data-n2-person="${esc(a.id)}" title="点击查看我的档案">
            <span class="n2-photo-frame">${portrait(a)}</span>
            <strong>${esc(a.name)} <em>我</em></strong>
            <small>${esc(a.job||'未登记')} · ${a.age} 岁</small>
            ${selfEnergy!==null?`<small class="n2-energy-pill${selfEnergy<=0?' is-empty':''}">精力 ${N().energyText(a.id,selfEnergy)}</small>`:''}
            ${window.M3Body?`<small class="m310-home-value">身体值 ${window.M3Body.score(a.id)} / ${window.M3Body.capacity(a.id)}</small>`:''}
            ${selfSuccubusDays>0?`<small class="n2-succubus-badge">性奴魅魔培训 · 剩 ${selfSuccubusDays} 天</small>`:''}
            ${selfPreg?`<small class="n2-preg-pill">怀孕中 · ${esc(selfPreg.source)} · 剩 ${selfPreg.remaining} 天</small>`:''}
            <span class="n2-photo-hint">查看我的档案 ›</span>
          </button>
          <button type="button" class="n2-photo" data-n2-here="${esc(q.id)}" title="点击与${esc(label)}互动">
            <span class="n2-photo-frame">${portrait(q)}</span>
            <strong>${esc(label)}</strong>
            <small>${host?'街坊好感 '+(row.favor||0):met?'熟悉度 '+N().rapport(q.id):esc(item.note)}</small>
            <span class="n2-photo-hint">${host?'对话与帮忙 ›':met?'继续聊聊 ›':'认识一下 ›'}</span>
          </button>
        </div>
        <div class="n2-board-note">
          <p>${esc(line)}</p>
          <div class="n2-board-buttons">
            <button type="button" class="btn-primary" data-n2-here="${esc(q.id)}">${host?'和'+esc(label)+'聊聊':met?'接着聊':'打个招呼'}</button>
            ${peers.length>1?`<button type="button" class="btn-subtle" id="n2NextPeer" data-next="${esc(peers[(index+1)%peers.length].p.id)}">换一位 · ${index+1}/${peers.length}</button>`:''}
          </div>
        </div>
      </div>
      ${latest?`<button class="n2-continue" type="button" data-n2-here="${esc(recent.id)}">${thumb(recent)}
        <span><strong>接着和${esc(recent.name)}聊</strong><small>${esc(latest.say)}</small></span><b>›</b></button>`:''}
      ${plan?`<button class="n2-continue" type="button" data-n2-calendar><span><strong>${esc(plan.title)}</strong><small>${esc(plan.note)}</small></span><b>›</b></button>`:''}
      ${shipment?`<button type="button" class="n2-continue" data-m384-shipment><span><strong>${esc(shipment.title)}</strong><small>${esc(shipment.note)} · 前往交件</small></span><b>›</b></button>`:''}
      ${market?`<button type="button" class="n2-continue" data-m384-market><span><strong>${esc(market[0])}</strong><small>${esc(market[1])}</small></span><b>›</b></button>`:''}
      <button type="button" class="n2-continue" data-m348-street><span><strong>${esc(sc.shortName)} · 街景活动</strong><small>普通活动 · 两人私密邀约 · 多人夜场</small></span><b>›</b></button>
      ${window.A5AdultDesk?.ageOk(N().actor())&&window.HouseholdRelations?.adults(E())?`<div class="a5n-street">${window.A5StreetAffairs?.has(sc.id)?'<button type="button" class="n2-continue" data-a5-affair><span><strong>街头艳遇</strong><small>伴侣或在这里认识的人</small></span><b>›</b></button>':''}${window.A5StreetShow?.has(sc.id)?'<button type="button" class="n2-continue" data-a5-show><span><strong>街头小剧场</strong><small>登台表演或坐下来看</small></span><b>›</b></button>':''}</div>`:''}
      <div class="n2-board-links">
        <button type="button" class="btn-subtle" data-n2-tab="dossiers">现场与来往</button>
        <button type="button" class="btn-subtle" data-n2-tab="marriages">访问家庭</button>
        <button type="button" class="btn-subtle" data-n2-wardrobe>立绘衣橱</button>
        <button type="button" class="btn-jade" data-n2-street>逛商业街</button>
      </div>`;
  }
  const contactAges=[['under18','18 岁以下',0,17],['18-25','18–25 岁',18,25],
    ['26-35','26–35 岁',26,35],['36-45','36–45 岁',36,45],['46plus','46 岁及以上',46,Infinity]];
  const contactDistrict=q=>String(q.district||'').trim()||'未登记';
  const contactCountry=q=>String(q.nationality||'').trim()||'中国';
  const contactSubject=q=>String(q.studySubject||'').trim();
  const contactCareerCat=q=>window.R4CareerPath?.classifyJob?.(q.job)||'other';
  function links(s,id){
    const out=new Map();
    for(const [rows,label] of [[s.friends,'朋友'],[s.dating,'交往'],[s.marriages,'伴侣']]){
      for(const row of rows||[]){
        if(rows===s.marriages&&E().isMarriageArchived(row))continue;
        const peer=row.male?.id===id?row.female:row.female?.id===id?row.male:null;
        if(peer?.id)out.set(peer.id,label);
      }
    }
    return out;
  }
  function trackContacts(e){
    const s=e.state,id=s.n2?.actorId;
    if(!id)return;
    const p=s.n2.profiles?.['p:'+id];if(!p)return;
    const now=links(s,id),old=new Map(p.contactLinks133||[]);
    const events=[];
    for(const peer of new Set([...old.keys(),...now.keys()])){
      if(old.get(peer)!==now.get(peer))events.push({day:s.day,peer,was:old.get(peer)||'',now:now.get(peer)||''});
    }
    if(!events.length)return;
    p.contactLinks133=Array.from(now);
    p.contactHistory133=[...events,...(p.contactHistory133||[])].slice(0,120);
  }
  function contacts(ui,a,members){
    const d=draft(a),esc=ui.escapeAttr;
    d.members=members;
    const districts=[...new Set(members.map(contactDistrict))].sort((x,y)=>x.localeCompare(y,'zh-CN'));
    const countries=[...new Set(members.map(contactCountry))].sort((x,y)=>x==='中国'?-1:y==='中国'?1:x.localeCompare(y,'zh-CN'));
    const subjects=[...new Set(members.map(contactSubject).filter(Boolean))].sort((x,y)=>x==='社会学'?-1:y==='社会学'?1:x.localeCompare(y,'zh-CN'));
    const adultOn=window.HouseholdRelations?.adults?.(E())===true&&a.age>=18;
    const careerCats=(window.R4CareerPath?.categories||[]).filter(c=>!c.adultOnly||adultOn).map(c=>[c.id,c.name]);
    const options=(label,rows)=>`<option value="">${label}</option>${rows.map(([id,name])=>
      `<option value="${esc(id)}">${esc(name)}</option>`).join('')}`;
    return `${nearby(ui)}<div class="n2-heading"><h2>我的联络簿</h2><small id="n2ContactCount" role="status"></small></div>
      <p class="item-desc n2-contact-hint">点头像看资料。认识的人可以直接聊天或约出门。</p>
      <div class="n2-search n2-contact-search">
        <input type="search" aria-label="搜索人物" id="n2FindPerson" placeholder="姓名、国家、学科、职业、街区、关系">
        <select id="n2ContactScope" aria-label="认识情况"><option value="all">全部会员</option><option value="known">已认识</option>
          <option value="close">我的关系</option><option value="new">未认识</option></select>
        <details id="n2ContactFilters"${d.contactOpen?' open':''}>
          <summary>更多筛选 <small id="n2ContactFilterCount" hidden></small></summary>
          <div class="n2-contact-filter-grid">
            <label>性别<select data-contact-filter="gender">${options('不限性别',[['F','女'],['M','男']])}</select></label>
            <label>年龄<select data-contact-filter="age">${options('不限年龄',contactAges)}</select></label>
            <label>关系状态<select data-contact-filter="status">${options('不限状态',[['single','单身'],['dating','交往中'],['married','已婚']])}</select></label>
            <label>国家<select data-contact-filter="country">${options('不限国家',countries.map(v=>['country:'+v,v]))}</select></label>
            <label>学科<select data-contact-filter="subject">${options('不限学科',subjects.map(v=>['subject:'+v,v]))}</select></label>
            ${careerCats.length?`<label>职业大类<select data-contact-filter="careerCat">${options('不限职业大类',careerCats)}</select></label>`:''}
            <label>登记街区<select data-contact-filter="district">${options('不限街区',districts.map(v=>['district:'+v,v]))}</select></label>
            <label>排序<select data-contact-filter="sort">${options('默认排序',[['rapport_desc','熟悉度从高到低'],['age_asc','年龄从小到大'],['age_desc','年龄从大到小']])}</select></label>
          </div>
        </details>
        <button type="button" class="btn-subtle" id="n2ContactReset" hidden>清空搜索与筛选</button>
      </div>
      <details id="contactTools133"><summary>批量管理与关系图</summary>
        <p>可跨页勾选，分类和备注可用上方搜索框查找。保护仅用于沙盒自动离世和搬迁。</p>
        <div class="county-choices">${['收藏','取消收藏','保护','解除保护','全选本页','清空选择'].map(x=>`<button class="btn-subtle" data-batch="${x}">${x}</button>`).join('')}</div>
        <label class="n2-label">分类<input maxlength="16" data-group></label>
        <label class="n2-label">备注<input maxlength="80" data-memo></label>
        <button class="btn-subtle" data-batch="分类">设置分类</button>
        <button class="btn-subtle" data-batch="备注">设置备注</button>
        <p role="status" data-picked></p><div data-network></div>
      </details>
      <div class="n2-people" id="n2ContactResults"></div>
      <p class="item-desc" id="n2ContactsEmpty" hidden>没有符合条件的联系人。</p>
      <nav class="m3112-contact-pager" id="n2ContactPager" aria-label="联络簿分页" hidden>
        <button type="button" class="btn-subtle" data-contact-page="-1">上一页</button>
        <span id="n2ContactPage" aria-live="polite"></span>
        <button type="button" class="btn-subtle" data-contact-page="1">下一页</button>
      </nav>`;
  }
  function contactCard(ui,a,q){
    const esc=ui.escapeAttr,rel=relationship(a,q.id),familiar=N().known(q.id);
    const gender=q.gender==='F'?'女':q.gender==='M'?'男':'',country=contactCountry(q);
    const moodTag=familiar&&window.A5Memory?.tag(q.id)||'';
    return `<div class="n2-person-card" data-person-id="${esc(q.id)}">
      <button type="button" class="n2-avatar-btn" data-n2-profile="${esc(q.id)}" title="查看${esc(q.name)}的个人资料" aria-label="查看${esc(q.name)}的个人资料">${thumb(q)}</button>
      <button type="button" class="n2-person-main" data-n2-person="${esc(q.id)}"><span><span class="n2-contact-head"><strong>${esc(q.name)}</strong>${moodTag}</span><small>${q.age} 岁${gender?' · '+gender:''}${country!=='中国'?' · '+esc(country):''} · ${esc(T().job(q,a))}</small>
      <small class="n2-contact-status">${rel||N().status(q.id)} · ${familiar?'熟悉度 '+N().rapport(q.id):'未认识'}</small></span></button>
      <span class="a5-contact-acts"><button type="button" class="btn-subtle" data-n2-person="${esc(q.id)}" aria-label="和${esc(q.name)}${familiar?'聊天':'打招呼'}">${familiar?'聊天':'认识'}</button>
      ${familiar?`<button type="button" class="btn-subtle" data-a5-invite="${esc(q.id)}" aria-label="约${esc(q.name)}出门">邀约</button>`:''}</span></div>`;
  }
  function families(ui,a,rows,datingRows=[]){
    const esc=ui.escapeAttr;
    const openThirds=m=>window.N2Relations?.publicThirdParties?window.N2Relations.publicThirdParties(m):(m.outsideRelations||[]).filter(r=>r&&r.person?.id&&!r.promoted&&r.state!=='hidden'&&(r.state==='open'||r.state==='discovered'||r.state==='pressured'||r.exposed===true));
    const own=m=>[m.male.id,m.female.id].includes(a.id);
    const isThirdHome=m=>openThirds(m).some(r=>r.person.id===a.id);
    const isHome=m=>own(m)||isThirdHome(m);
    const canVisit=m=>isHome(m)||[m.male.id,m.female.id].some(id=>N().known(id));
    const rank=m=>isHome(m)?0:canVisit(m)?1:2;
    const sortedMar=[...rows].sort((x,y)=>rank(x)-rank(y));
    const sortedDat=[...datingRows].sort((x,y)=>rank(x)-rank(y));
    return `<section id="n2FamilyDirectory"><div class="n2-heading"><h2>访问家庭</h2><small id="n2FamilySearchCount" role="status"></small></div>
      <div class="n2-search"><input type="search" id="n2FamilySearch" aria-label="搜索家庭或交往成员" placeholder="按成员姓名搜索"></div>
      <div id="n2FamilyFilters" role="group" aria-label="关系类型">${familyFilters.map(([id,label])=>
        `<button type="button" class="btn-subtle" data-family-filter="${id}" aria-pressed="${(draft(a).familyFilter||'all')===id}">${label}</button>`).join('')}</div>
      <p class="item-desc">先和其中一位成员认识，就可以拜访、聊天或一起小聚。</p>
      <div class="n2-heading" data-family-heading="married"><h2>已婚家庭</h2><small></small></div>
      <div class="n2-families">${sortedMar.map(m=>{
        const tp=openThirds(m).map(r=>r.person).filter(Boolean);
        const names=[m.male.name,m.female.name,...tp.map(p=>p.name+'（公开第三者）')].join(' · ');
        const note=own(m)?'我的家 · 满意度 '+Number(m.satisfaction||0)+'/100':isThirdHome(m)?'我的家（公开第三者） · 满意度 '+Number(m.satisfaction||0)+'/100':canVisit(m)?'认识的已婚家庭 · 可以拜访':'先打个招呼';
        return `<button class="n2-neighbor" type="button" data-family-page-item="married" data-family-name="${esc(names)}" data-n2-family="${esc(m.id)}">
          <span class="n2-neighbor-pair">${thumb(m.male)}${thumb(m.female)}${tp.slice(0,2).map(p=>thumb(p)).join('')}</span>
          <span><strong>${esc(names)}</strong>
          <small>${note}</small></span>
          <b>›</b>
        </button>`;
      }).join('')}</div>
      <div class="n2-heading" data-family-heading="dating" style="margin-top:14px;"><h2>交往中的情侣</h2><small></small></div>
      <div class="n2-families">${sortedDat.map(d=>`
        <button class="n2-neighbor" type="button" data-family-page-item="dating" data-family-name="${esc(d.male.name+' · '+d.female.name)}" data-n2-dating-visit="${esc(d.id)}">
          <span class="n2-neighbor-pair">${thumb(d.male)}${thumb(d.female)}</span>
          <span><strong>${esc(d.male.name)} · ${esc(d.female.name)}</strong>
          <small>${own(d)?'我的交往 · 感情 '+Number(d.affection||0)+'/100':canVisit(d)?'认识的交往情侣 · 可以拜访':'先打个招呼'}</small></span>
          <b>›</b>
        </button>`).join('')}</div>
      <p class="item-desc" id="n2FamilyEmpty" hidden>没有符合条件的家庭或情侣。</p>
      <nav class="m3112-contact-pager" id="n2FamilyPager" aria-label="访问家庭分页" hidden>
        <button type="button" class="btn-subtle" data-family-step="-1">上一页</button>
        <span id="n2FamilyPage" aria-live="polite"></span>
        <button type="button" class="btn-subtle" data-family-step="1">下一页</button>
      </nav></section>
      <div class="county-choices"><button type="button" class="btn-subtle" data-n2-tab="dossiers">联系朋友</button>
      <button type="button" class="btn-subtle" data-n2-host>去帮街坊的忙</button></div>`;
  }
  function bind(ui,el,a){
    const d=draft(a),sc=T().scene();
    const active=()=>N().actor()?.id===a.id&&T().scene()===sc;
    el.querySelectorAll('[data-n2-here]').forEach(btn=>btn.onclick=()=>{
      if(!active()||!btn.isConnected)return;
      const id=btn.dataset.n2Here;
      d.focus=id;d.scene=sc.id;
      if(window.N2Gossip.source(id))return window.N2Gossip.open(ui,id);
      N().contact(ui,N().lookup(id)||T().nearby().find(q=>q.id===id));
    });
    const next=el.querySelector('#n2NextPeer');
    if(next)next.onclick=()=>{
      if(!active())return;
      d.focus=next.dataset.next;d.scene=sc.id;
      ui.renderActiveTab();el.querySelector('#n2NextPeer')?.focus({preventScroll:true});
    };
    el.querySelector('[data-m384-market]')?.addEventListener('click',()=>{
      if(!active())return;
      window.M3StreetMarket.open(ui,()=>window.N2Gossip.open(ui,T().host().id));
    });
    el.querySelector('[data-m384-shipment]')?.addEventListener('click',()=>{
      if(!active())return;
      const shipment=window.M3StreetMarket.pending(a.id);
      if(!shipment)return;
      if(T().scene().id!==shipment.target){
        const trip=T().travel(shipment.target);
        if(!trip.ok){ui.toast?.(trip.msg,'warn');return;}
        ui.renderAll();
      }
      window.M3StreetMarket.open(ui,()=>window.N2Gossip.open(ui,T().host().id));
    });
    el.querySelector('[data-a5-show]')?.addEventListener('click',()=>active()&&window.A5StreetShow.open(sc.id));
    el.querySelector('[data-a5-affair]')?.addEventListener('click',()=>active()&&window.A5StreetAffairs.open(sc.id));
    el.querySelector('[data-m348-street]')?.addEventListener('click',()=>active()&&window.M3StreetPlay.open(ui));
    el.querySelector('[data-n2-wardrobe]')?.addEventListener('click',()=>active()&&wardrobe(ui,a));
    el.querySelector('[data-n2-calendar]')?.addEventListener('click',()=>active()&&window.N2Life.open(ui));
    const family=el.querySelector('#n2FamilyDirectory');
    if(family){
      const input=family.querySelector('#n2FamilySearch'),pager=family.querySelector('#n2FamilyPager');
      const prev=pager.querySelector('[data-family-step="-1"]'),next=pager.querySelector('[data-family-step="1"]');
      const items=[...family.querySelectorAll('[data-family-page-item]')];
      const filters=[...family.querySelectorAll('[data-family-filter]')],allowedFilters=new Set(familyFilters.map(([id])=>id));
      if(!allowedFilters.has(d.familyFilter))d.familyFilter='all';
      const normal=v=>String(v||'').normalize('NFKC').trim().toLowerCase();
      input.value=d.familyQuery||'';
      function updateFamilies(reset=false){
        if(reset)d.familyPage=0;
        d.familyQuery=input.value;
        const key=normal(d.familyQuery),filter=d.familyFilter;
        const matched=items.filter(el=>(filter==='all'||el.dataset.familyPageItem===filter)&&normal(el.dataset.familyName).includes(key));
        for(const btn of filters)btn.setAttribute('aria-pressed',String(btn.dataset.familyFilter===filter));
        const pages=Math.ceil(matched.length/6);
        d.familyPage=Math.max(0,Math.min(d.familyPage||0,pages-1));
        const shown=new Set(matched.slice(d.familyPage*6,d.familyPage*6+6));
        for(const row of items)row.hidden=!shown.has(row);
        for(const head of family.querySelectorAll('[data-family-heading]')){
          const kind=head.dataset.familyHeading;
          head.hidden=![...shown].some(row=>row.dataset.familyPageItem===kind);
          head.querySelector('small').textContent=matched.filter(row=>row.dataset.familyPageItem===kind).length+(kind==='married'?' 户':' 对');
        }
        family.querySelector('#n2FamilySearchCount').textContent='符合 '+matched.length+' 组';
        const empty=family.querySelector('#n2FamilyEmpty');
        empty.hidden=matched.length>0;
        empty.textContent=filter==='married'?'没有符合条件的家庭。':filter==='dating'?'没有符合条件的交往情侣。':'没有符合条件的家庭或情侣。';
        pager.hidden=pages<=1;prev.disabled=!d.familyPage;next.disabled=d.familyPage+1>=pages;
        family.querySelector('#n2FamilyPage').textContent=pages?'第 '+(d.familyPage+1)+' / '+pages+' 页':'';
      }
      input.addEventListener('input',()=>updateFamilies(true));
      for(const btn of filters)btn.onclick=()=>{
        if(!active()||d.familyFilter===btn.dataset.familyFilter)return;
        d.familyFilter=btn.dataset.familyFilter;updateFamilies(true);
      };
      pager.onclick=event=>{
        const btn=event.target.closest('[data-family-step]');
        if(btn&&!btn.disabled&&active()){d.familyPage+=Number(btn.dataset.familyStep);updateFamilies();}
      };
      updateFamilies();
    }
    const search=el.querySelector('#n2FindPerson'),select=el.querySelector('#n2ContactScope');
    if(!search||!select)return;
    search.value=d.query;
    select.value=d.filter==='married'?'all':d.filter;
    const details=el.querySelector('#n2ContactFilters'),resetButton=el.querySelector('#n2ContactReset');
    const filters=[...details.querySelectorAll('[data-contact-filter]')];
    const saved=d.contactFilters||{};
    for(const field of filters){
      const value=saved[field.dataset.contactFilter];
      if([...field.options].some(option=>option.value===value))field.value=value;
    }
    details.addEventListener('toggle',()=>{d.contactOpen=details.open;});
    const grid=el.querySelector('#n2ContactResults'),pager=el.querySelector('#n2ContactPager');
    if(!grid||!pager)return;
    const prev=pager.querySelector('[data-contact-page="-1"]'),nextPage=pager.querySelector('[data-contact-page="1"]');
    const normal=value=>String(value||'').normalize('NFKC').trim().toLowerCase();
    const tools=el.querySelector('#contactTools133'),picked=new Set(),state=E().state;
    const actorProfile=N().profile(a.id),escText=ui.escapeAttr,meta=id=>actorProfile.contactNotes133?.['p:'+id]||{};
    const count=()=>tools.querySelector('[data-picked]').textContent='已选 '+picked.size+' 人';
    const network=()=>{
      const edge=(id,label)=>{
        const q=N().lookup(id);
        return q?`<button class="btn-subtle" data-linked="${escText(id)}">${escText(a.name)} → ${escText(label)} → ${escText(q.name)}</button>`:'';
      };
      tools.querySelector('[data-network]').innerHTML='<h4>当前关系</h4><div class="county-choices">'+
        [...links(state,a.id)].map(([id,label])=>edge(id,label)).join('')+'</div><h4>每日关系变化</h4>'+
        (actorProfile.contactHistory133||[]).map(r=>edge(r.peer,'第 '+r.day+' 天 '+(r.was||'初次记录')+' → '+(r.now||'结束'))).join('');
    };
    tools.ontoggle=()=>{if(tools.open){N().withDirectory(network);count();}update();};
    tools.onclick=event=>{
      if(!active()||state!==E().state)return;
      const {batch,linked}=event.target.dataset;
      if(linked){const peer=N().lookup(linked);if(peer)N().openPeerProfile(ui,peer);return;}
      if(!batch)return;
      if(batch==='清空选择')picked.clear();
      else if(batch==='全选本页')grid.querySelectorAll('[data-contact-select]').forEach(x=>picked.add(x.dataset.contactSelect));
      else if(picked.size){
        const r=window.M3VenueInvites.saveAction(E(),()=>{
          const favorites=new Set(state.n2.favorites||[]),safe=new Set(state.protected133||[]);
          for(const id of picked){
            if(!N().lookup(id))return {ok:false,msg:'人物已离开，请重新选择。'};
            if(batch==='收藏')favorites.add(id);
            if(batch==='取消收藏')favorites.delete(id);
            if(batch==='保护')safe.add(id);
            if(batch==='解除保护')safe.delete(id);
            if(['分类','备注'].includes(batch)){
              const field=batch==='分类'?'group':'memo';
              actorProfile.contactNotes133??={};
              actorProfile.contactNotes133['p:'+id]={...meta(id),[field]:tools.querySelector('[data-'+field+']').value.trim()};
            }
          }
          state.n2.favorites=[...favorites];state.protected133=[...safe];
          return {ok:true,msg:'已保存 '+picked.size+' 人的设置。'};
        },'保存失败，设置已撤回。');
        ui.toast?.(r.msg,r.ok?'jade':'warn');
      }
      count();update();
    };
    grid.onchange=event=>{
      const id=event.target.dataset.contactSelect;if(!id)return;
      if(event.target.checked)picked.add(id);else picked.delete(id);count();
    };
    function update(reset=false){
      if(state!==E().state)return;
      return N().withDirectory(()=>{if(active())drawContacts(reset);});
    }
    function drawContacts(reset){
      if(reset)d.page=0;
      d.query=search.value;d.filter=select.value;
      const f=d.contactFilters=Object.fromEntries(filters.map(field=>[field.dataset.contactFilter,field.value]));
      const key=normal(d.query),words=key.split(/\s+/),age=contactAges.find(([id])=>id===f.age);
      const filterCount=filters.filter(field=>field.value).length;
      const badge=details.querySelector('#n2ContactFilterCount');
      badge.hidden=!filterCount;badge.textContent='已选 '+filterCount+' 项';
      resetButton.hidden=!d.query&&d.filter==='all'&&!filterCount;
      const matches=(d.members||[]).filter(q=>{
        if(d.filter==='known'&&!N().known(q.id))return false;
        if(d.filter==='new'&&N().known(q.id))return false;
        if(d.filter==='close'&&!relationship(a,q.id))return false;
        if(f.gender&&q.gender!==f.gender)return false;
        if(age&&(q.age==null||!(q.age>=age[2]&&q.age<=age[3])))return false;
        if(f.country&&'country:'+contactCountry(q)!==f.country)return false;
        if(f.subject&&'subject:'+contactSubject(q)!==f.subject)return false;
        if(f.careerCat&&contactCareerCat(q)!==f.careerCat)return false;
        if(f.district&&'district:'+contactDistrict(q)!==f.district)return false;
        if(f.status){
          const status=N().status(q.id);
          const id=status==='已婚'?'married':status==='交往'?'dating':'single';
          if(id!==f.status)return false;
        }
        // 空格隔开多个词，全部符合才列出。
        if(!key)return true;
        const country=contactCountry(q),catLabel=window.R4CareerPath?.catName?.(contactCareerCat(q))||'';
        const text=normal([q.name,meta(q.id).group,meta(q.id).memo,country,country!=='中国'?'外籍 外国人':'',q.ethnicityTag||'',contactSubject(q),T().job(q,a),catLabel,contactDistrict(q),N().status(q.id),relationship(a,q.id)||'',N().known(q.id)?'已认识':'未认识'].join(' '));
        return words.every(word=>text.includes(word));
      });
      if(f.sort==='rapport_desc')matches.sort((x,y)=>(N().known(y.id)?N().rapport(y.id):-1)-(N().known(x.id)?N().rapport(x.id):-1));
      else if(f.sort==='age_asc')matches.sort((x,y)=>(Number(x.age)||999)-(Number(y.age)||999));
      else if(f.sort==='age_desc')matches.sort((x,y)=>(Number(y.age)||0)-(Number(x.age)||0));
      const perPage=6,pages=Math.ceil(matches.length/perPage);
      d.page=Math.min(Math.max(0,Number(d.page)||0),Math.max(0,pages-1));
      const range=matches.slice(d.page*perPage,(d.page+1)*perPage);
      grid.innerHTML=range.map(q=>{
        const tags=[meta(q.id).group,meta(q.id).memo,state.protected133?.includes(q.id)?'已保护':'',N().isFavorite(q.id)?'已收藏':''].filter(Boolean);
        const checkbox=tools.open?`<label><input type="checkbox" data-contact-select="${escText(q.id)}" ${picked.has(q.id)?'checked':''}> 选择 ${escText(q.name)}</label>`:'';
        const card=contactCard(ui,a,q);
        return checkbox||tags.length?`<div style="min-width:0;overflow-wrap:anywhere">${checkbox} <small>${escText(tags.join(' · '))}</small>${card}</div>`:card;
      }).join('');
      el.querySelector('#n2ContactsEmpty').hidden=matches.length>0;
      el.querySelector('#n2ContactCount').textContent=matches.length?'符合 '+matches.length+' 位':'没有符合筛选的会员';
      pager.hidden=pages<=1;prev.disabled=d.page===0;nextPage.disabled=d.page+1>=pages;
      pager.querySelector('#n2ContactPage').textContent=pages?'第 '+(d.page+1)+' / '+pages+' 页':'';
    }
    grid.onclick=event=>{
      const btn=event.target.closest('[data-n2-profile],[data-n2-person],[data-a5-invite]');
      if(!btn||!active())return;
      event.stopPropagation();
      if(btn.dataset.a5Invite){if(N().lookup(btn.dataset.a5Invite))window.N2Life.open(ui,'invite','',btn.dataset.a5Invite);return;}
      const person=N().lookup(btn.dataset.n2Profile||btn.dataset.n2Person);
      if(person){if(btn.dataset.n2Profile)N().openPeerProfile(ui,person);else N().contact(ui,person);}
    };
    pager.onclick=event=>{
      const btn=event.target.closest('[data-contact-page]');
      if(!btn||btn.disabled||!active())return;
      d.page+=Number(btn.dataset.contactPage);update();
    };
    search.addEventListener('input',event=>{if(!event.isComposing)update(true);});
    search.addEventListener('compositionend',()=>update(true));
    for(const field of [select,...filters])field.addEventListener('change',()=>update(true));
    resetButton.onclick=()=>{
      search.value='';select.value='all';
      for(const field of filters)field.value='';
      update(true);search.focus({preventScroll:true});
    };
    update();
  }
  function wardrobe(ui,a){
    if(N().actor()?.id!==a.id)return;
    if(window.N2Street?.wardrobe)return window.N2Street.wardrobe(ui);
    ui.openModal(`<section id="n2Closet">
      <header class="n2-sheet-head"><h2>${ui.escapeAttr(a.name)}的立绘衣橱</h2>
        <button type="button" class="btn-subtle" id="n2ClosetClose">关闭</button></header>
      <div class="n2-fitting">
        <div class="profile-modal-portrait">${portrait(a)}</div>
        <div id="portraitCloset">
          <p class="item-desc">先试穿预览，保存需支付 ¥120 服装配饰费，红娘与个人模式实时同步。</p>
          ${ui.wardrobeFields(a)}
        </div>
      </div></section>`,'n2-closet-sheet');
    document.getElementById('modalSheet').scrollTop=0;
    document.getElementById('n2ClosetClose').onclick=()=>ui.closeModal();
    ui.bindWardrobe(a,{},true,{fee:120});
  }
  window.N2Desk={trackContacts,home,contacts,families,bind,wardrobe};
})();
