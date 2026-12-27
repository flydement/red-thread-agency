'use strict';
// The finder only navigates. No automatic purchases, slot changes or role switches.
(()=>{
  const desk=window.M3Desk,ui=window.GameUI;
  const byId=id=>document.getElementById(id);
  const esc=s=>ui.escapeAttr(String(s));
  const click=id=>()=>byId(id)?.click();
  const showTab=(tab,section)=>ui.navigateDesk(tab,section);
  function routes(c){
    const personal=!!c.actorId,items=[];
    function add(id,label,group,keywords,go){items.push({id,label,group,keywords,go});}
    const home=personal?'个人生活':'红娘经营';
    const manage=(id,label,keywords,group=home)=>add(id,label,group,keywords,()=>showTab('manage',id));
    const tool=(id,title,words)=>add(id,title,'系统工具',words,click(id));
    add('matchboard',personal?'个人行动':'红线牵线板',home,personal?'首页 今天':'相亲 匹配 推荐 配对 介绍 约会',()=>showTab('matchboard'));
    add('dossiers',personal?'现场与来往':'现场与档案',home,personal?'联络簿 聊天 联系人':'全街区 一键加入会员 入会 登记 新客 档案册 摸底',()=>showTab('dossiers'));
    add('marriages',personal?'访问家庭':'婚后与口碑',home,'夫妻 回访 家庭',()=>showTab('marriages'));
    manage('todo',personal?'我的待办':'经营待办','任务 领取 补贴 活动');
    if(personal){
      add('work','工作与成长',home,'上班 工资 打工',()=>window.N2Work.open(ui));
      add('profile','我的档案',home,'个人资料 属性 立绘 头像',()=>window.N2.openOwnProfile(ui));
      add('plan','生活计划',home,'自动 行程 计划',()=>window.M3LifePlan.open(ui));
      for(const [id,label,words] of [['clinic','华佗诊所','治疗 健康 护理'],['hongxing','红星饭店','吃饭 补充精力'],['bathhouse','东北澡堂子','整洁 洗澡']]){
        add(id,label,home,words,()=>window.N2Street.openShop(ui,id));
      }
      if(c.adult)add('evening','今晚与后续','感情与夜晚','待续 回合 继续 未完成 约定',()=>window.A5Evening.open());
      if(c.adult)manage('a5-desk','成人安排台','成人 安排台 意愿 收集 成就 互动 场次 待续 日程','感情与夜晚');
      manage('radio','八卦电台','街坊 传闻');
    }else{
      manage('overview','经营工具','店铺 升级 招聘 登记费 道具');
      manage('dating','交往','约会 交往中');
      manage('married','结婚','婚姻 在婚');
    }
    manage('friends','朋友','好友 社交','关系台账');
    if(c.ageOK){
      manage('anonymous','匿名者','匿名 台账 成人','关系台账');
      manage('outside','第三者','婚外 关系 成人','关系台账');
      manage('neighbors','友邻','邻居 成人','关系台账');
      manage('private-companion','私密伴侣','伴侣 成人','关系台账');
    }
    manage('monastic','出家','还俗 寺庙','关系台账');
    for(const item of desk.catalog())items.push({...item,go:()=>desk.open(item.id)});
    add('street',personal?'临江县商业街':'选人逛商业街','县城与生活','商店 购物',click('n2CommerceStreet'));
    add('calendar',personal?'个人周历':'社区周历','县城与生活','日历 行程',click('openCountyBtn'));
    add('inbox',personal?'个人来信':'县城来信','县城与生活','信箱 消息',click('openInboxBtn'));
    tool('n2ActorButton','切换人物','身份 主角 选人物 红娘 收藏');
    tool('openDebugBtn','沙盒与存档','自主 开关 人口上限 测试');
    tool('openFormalSaveBtn','正式存档','导入 导出 备份');
    tool('openPersonalSettingsBtn','个人设置','意愿 钱包');
    if(window.A5World3D)add('world3d','3D 试玩开关','系统工具','3d 立体 视角 镜头 地图 2d',()=>window.A5World3D.toggle());
    return items;
  }
  const pinKey=c=>'a5.shortcuts.v1.'+c.slot+'.'+c.role;
  const limit=6;
  function readPins(c){
    try{
      const ids=JSON.parse(localStorage.getItem(pinKey(c)));
      if(Array.isArray(ids))return [...new Set(ids.filter(id=>typeof id==='string'))].slice(0,limit);
    }catch{/* unavailable or invalid preferences */}
    return [];
  }
  const blocked=()=>document.querySelector('dialog[open],.modal-overlay:not(.is-hidden),.encounter-drawer:not(.is-hidden)');
  // Starred routes are local preferences. Saved places, actions and recent
  // contacts continue to belong to the individual resident in R4QuickActions.
  function mount(pane){
    const root=pane?.querySelector('[data-a5-pins]');
    if(!root)return;
    const c=desk.context(),ids=readPins(c);
    const rows=ids.length?routes(c).filter(item=>ids.includes(item.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)):[];
    root.innerHTML=rows.length?`<nav class="a5-pin-nav" aria-label="星标功能">
      ${rows.map(item=>`<button type="button" data-pin-go="${esc(item.id)}">${esc(item.label)}</button>`).join('')}
      <button type="button" data-edit-pins>管理星标</button></nav>`:'';
    root.onclick=event=>{
      const b=event.target.closest('button');
      if(!b||!root.isConnected||blocked()||!desk.current(c))return;
      if(b.hasAttribute('data-edit-pins'))return open();
      const id=b.dataset.pinGo;
      const fresh=readPins(c).includes(id)&&routes(desk.context()).find(row=>row.id===id);
      if(fresh)fresh.go();
      else {mount(pane);ui.toast('当前星标已变化，请重新选择。','warn');}
    };
  }
  function open(){
    if(!window.GameEngine?.state||blocked())return;
    ui.setUtilityMore(false);
    const c=desk.context(),items=routes(c);
    const dialog=document.createElement('dialog');
    dialog.className='a5-finder';
    dialog.setAttribute('aria-labelledby','a5FindTitle');
    dialog.innerHTML=`<header><h2 id="a5FindTitle">找功能 <small>${c.role} · ${window.GameEngine.isSandbox()?'沙盒':'正式档'}</small></h2>
      <button type="button" data-dismiss>关闭</button></header>
      <div class="a5-find-tools"><input type="search" aria-label="搜索功能" placeholder="${c.actorId?'搜工作、健康、托管…':'搜入会、登记费、约会…'}" autocomplete="off" enterkeyhint="go" autofocus>
      <button type="button" data-stars aria-pressed="false">★ 常用</button></div>
      <p role="status"></p><div class="a5-find-list"></div>`;
    const input=dialog.querySelector('input'),results=dialog.querySelector('.a5-find-list');
    const status=dialog.querySelector('[role=status]'),toggle=dialog.querySelector('[data-stars]');
    let pinned=readPins(c),onlyStars=false;
    function draw(){
      const filtered=items.filter(row=>(!onlyStars||pinned.includes(row.id))&&desk.matches(row,input.value));
      const groups=new Map();
      for(const item of filtered){
        const group=pinned.includes(item.id)?'我的常用':item.group;
        if(!groups.has(group))groups.set(group,[]);
        groups.get(group).push(item);
      }
      status.textContent=filtered.length?`${filtered.length} 项 · 点星标固定常用功能，最多 ${limit} 项`:
        onlyStars&&!input.value?'还没有常用功能，取消筛选后点星标添加。':'没有匹配项，试试其他关键词或取消筛选。';
      const order=[...groups.keys()].sort((a,b)=>Number(b==='我的常用')-Number(a==='我的常用'));
      const liveTag=id=>{
        if(id==='autoplay'&&window.A5AutoPlay?.config?.().enabled)return window.A5AutoPlay.isIdleRunning()?'挂机中':'已开';
        if(id==='free'&&window.A5Free?.config?.().on)return '已开';
        if(id==='world3d'&&window.A5World3D?.view?.())return '3D 开';
        return '';
      };
      results.innerHTML=order.map(name=>`<section><h3>${esc(name)}</h3><div>${groups.get(name).map(item=>{
        const on=pinned.includes(item.id),tag=liveTag(item.id);
        return `<div class="a5-find-row"><button type="button" data-find-go="${esc(item.id)}"><span>${esc(item.label)}</span>${tag?`<em class="a5-find-badge">${esc(tag)}</em>`:''}</button>
        <button type="button" data-find-star="${esc(item.id)}" aria-label="${esc(item.label)}加入常用" aria-pressed="${on}">${on?'★':'☆'}</button></div>`;
      }).join('')}</div></section>`).join('');
    }
    input.oninput=()=>{draw();results.scrollTop=0;};
    input.onkeydown=event=>{
      if(event.isComposing)return;
      if(event.key==='Enter'){event.preventDefault();results.querySelector('[data-find-go]')?.click();}
      if(event.key==='ArrowDown'){event.preventDefault();results.querySelector('[data-find-go]')?.focus();}
    };
    toggle.onclick=()=>{onlyStars=!onlyStars;toggle.setAttribute('aria-pressed',String(onlyStars));input.oninput();};
    results.onkeydown=event=>{
      if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
      const btns=[...results.querySelectorAll('[data-find-go]')];
      const idx=btns.indexOf(event.target.closest?.('[data-find-go]'));
      if(idx<0)return;
      event.preventDefault();
      if(event.key==='ArrowDown'&&idx+1<btns.length)btns[idx+1].focus();
      else if(event.key==='ArrowUp')(idx>0?btns[idx-1]:input).focus();
    };
    results.onclick=event=>{
      const button=event.target.closest('button');
      if(!button||!dialog.open)return;
      const id=button.dataset.findGo||button.dataset.findStar;
      const fresh=desk.current(c)&&routes(desk.context()).find(item=>item.id===id);
      if(!fresh){dialog.close();ui.toast('当前身份或功能已变化，请重新查找。','warn');return;}
      if(button.dataset.findGo){dialog.close();fresh.go();return;}
      const remove=pinned.includes(id);
      if(!remove&&pinned.length>=limit){status.textContent='已固定 6 项，请先取消一项。';return;}
      const next=remove?pinned.filter(key=>key!==id):[...pinned,id];
      try{localStorage.setItem(pinKey(c),JSON.stringify(next));}
      catch{status.textContent='浏览器无法保存常用功能，仍可直接打开。';return;}
      pinned=next;
      if(ui.activeTab==='matchboard')mount(byId('pane-matchboard'));
      draw();
      (results.querySelector('[data-find-star="'+id+'"]')||toggle).focus();
    };
    dialog.querySelector('[data-dismiss]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    draw();
    dialog.showModal();
  }
  window.A5Finder={mount,open};
  byId('a5Find').onclick=open;
  const mini=byId('a5MiniBar');
  if(mini){
    const find=document.createElement('button');
    find.type='button';find.className='a5-mini-find';find.textContent='找功能';
    find.onclick=open;mini.append(find);
  }
  document.addEventListener('keydown',event=>{
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&event.key.toLowerCase()==='k'&&!event.isComposing&&
        !event.target.closest?.('input,textarea,select,[contenteditable]')&&!blocked()){
      event.preventDefault();open();
    }
  });
})();
