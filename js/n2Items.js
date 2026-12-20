'use strict';
/*
 * N2 我的物品 / 道具背包系统框架
 * -------------------------------------------------
 * - 道具注册表（ITEM_REGISTRY）：默认留空，后续按需求注册具体道具，不凭空编造付费道具。
 * - 单个道具定义字段：
 *   {
 *     id: string,           // 唯一标识（必填）
 *     name: string,         // 道具名称（必填）
 *     desc: string,         // 道具说明
 *     image: string,        // 立绘/缩略图 URL（可选，留空显示 icon 占位图）
 *     icon: string,         // 占位图标（可选，默认 '🎒'）
 *     targetScene: string,  // 去使用跳转目标：
 *                           //   - GAME_CONFIG.SCENES 场景 id（如 'shop'、'park' 等）
 *                           //   - 'street:<shopId>' 跳转商业街指定店铺
 *                           //   - 'tab:<tabId>' 切换指定标签页
 *     targetLabel: string,  // 目标场景显示文案（可选）
 *     buyLocation: string,  // 购买地点说明（可选，后续补充）
 *     price: number         // 预留价格字段（可选）
 *     type: string          // consumable（默认）或 equipment
 *     statEffects: object   // 装备时独立增加 charm/appeal/flirt，不写回基础属性
 *     wearArt: string       // 可选：匹配 300×390 全身图的透明 SVG 图层
 *     bodyEffects: object   // 可选：按部位设置点数；装备可用 0 点纯外观
 *   }
 * - 存档字段：state.n2.profiles['p:<actorId>'].items = { [itemId]: count }
 *   旧存档无该字段时自动视为 {}。
 */
(()=>{
  const E=()=>window.GameEngine, N=()=>window.N2;
  const registry=new Map();

  // 默认预留空列表；后续可在此数组或通过 window.N2Items.register(...) 添加正式道具。
  const SEX_KEY_SVG='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fdf6ec"/><stop offset="100%" stop-color="#f5e6d8"/></linearGradient><linearGradient id="rose" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f4a8be"/><stop offset="100%" stop-color="#d56888"/></linearGradient><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e3b679"/><stop offset="100%" stop-color="#a87035"/></linearGradient></defs><rect width="96" height="96" rx="20" fill="url(#bg)" stroke="#e5cfb8" stroke-width="2"/><g transform="rotate(-38 48 48)"><path d="M48 45 C40 42 36 47 40 52 C43 55 46 53 48 49 C50 53 53 55 56 52 C60 47 56 42 48 45 Z" fill="#f3a6bc" stroke="#c85c7b" stroke-width="1.2"/><path d="M45 50 C39 58 34 62 31 66 M51 50 C57 58 61 63 65 65" fill="none" stroke="#e486a2" stroke-width="2.6" stroke-linecap="round"/><rect x="45.5" y="42" width="5" height="36" rx="2.5" fill="url(#gold)" stroke="#8c5826" stroke-width="1.2"/><path d="M50.5 64 h9 a2 2 0 0 1 0 4 h-9 M50.5 71 h6.5 a2 2 0 0 1 0 4 h-6.5" fill="none" stroke="url(#gold)" stroke-width="3.6" stroke-linecap="round"/><path d="M48 40 C48 40 31 31 31 21 C31 14 37 10 42.5 10 C45.8 10 47.4 12.2 48 14.2 C48.6 12.2 50.2 10 53.5 10 C59 10 65 14 65 21 C65 31 48 40 48 40 Z" fill="url(#rose)" stroke="#b8506f" stroke-width="1.8" stroke-linejoin="round"/><path d="M48 33 C48 33 38 27 38 21.5 C38 18 40.8 16 43.2 16 C45.4 16 47.1 17.5 48 19.2 C48.9 17.5 50.6 16 52.8 16 C55.2 16 58 18 58 21.5 C58 27 48 33 48 33 Z" fill="#fdf6ec" stroke="#d1738f" stroke-width="1.2"/><circle cx="41.5" cy="18" r="1.8" fill="#fff" opacity="0.8"/></g></svg>');
  const ITEM_REGISTRY=[
    {
      id:'sex_key',
      name:'道具·性钥匙',
      desc:'用于解锁并参加金钱当铺「五十度灰」活动（使用消耗 1 个）。点击「去使用」将前往金钱当铺。',
      image:SEX_KEY_SVG,
      icon:'🗝️',
      targetScene:'street:pawn',
      targetLabel:'金钱当铺',
      buyLocation:'名媛管理铺',
      price:1000
    }
  ];

  function normalizeDef(def){
    if(!def||typeof def!=='object')return null;
    const id=typeof def.id==='string'?def.id.trim():'';
    if(!id)return null;
    const type=def.type==='equipment'?'equipment':'consumable';
    const bodyEffects={};
    for(const [part,points] of Object.entries(def.bodyEffects||{})){
      if(['head','neck','upper','hands','chest','belly','waist','hips','pelvis','legs','feet'].includes(part)&&
        Number.isSafeInteger(points)&&points>=(type==='equipment'?0:1)&&points<=1000)bodyEffects[part]=points;
    }
    return {
      id,
      type,
      statEffects:Object.freeze(Object.fromEntries(['charm','appeal','flirt'].flatMap(key=>{
        const n=def.statEffects?.[key];
        return type==='equipment'&&Number.isSafeInteger(n)&&n>0?[[key,n]]:[];
      }))),
      adultOnly:def.adultOnly===true,
      wearArt:typeof def.wearArt==='string'?def.wearArt:'',
      bodyEffects:Object.freeze(bodyEffects),
      name:typeof def.name==='string'&&def.name.trim()?def.name.trim():id,
      desc:typeof def.desc==='string'?def.desc.trim():'',
      image:typeof def.image==='string'?def.image.trim():'',
      icon:typeof def.icon==='string'&&def.icon.trim()?def.icon.trim():'🎒',
      targetScene:typeof def.targetScene==='string'?def.targetScene.trim():'',
      targetLabel:typeof def.targetLabel==='string'?def.targetLabel.trim():'',
      buyLocation:typeof def.buyLocation==='string'?def.buyLocation.trim():'',
      price:Number.isFinite(def.price)&&def.price>=0?Math.round(def.price):0
    };
  }

  function register(def){
    const item=normalizeDef(def);
    if(!item)return false;
    registry.set(item.id,item);
    return true;
  }

  function registerAll(list){
    if(!Array.isArray(list))return 0;
    let count=0;
    for(const def of list)if(register(def))count++;
    return count;
  }

  registerAll(ITEM_REGISTRY);

  function listRegistry(){
    return Array.from(registry.values()).map(x=>({...x}));
  }

  function getItem(itemId){
    if(typeof itemId!=='string')return null;
    const found=registry.get(itemId.trim());
    return found?{...found}:null;
  }

  function clampCount(v){
    return Number.isFinite(v)&&v>0?Math.min(999999,Math.floor(v)):0;
  }

  function resolveActorId(actorId){
    return typeof actorId==='string'&&actorId.trim()?actorId.trim():(N()?.actor?.()?.id||'');
  }

  function readRawBag(actorId){
    const id=resolveActorId(actorId);
    if(!id)return {};
    const prof=E()?.state?.n2?.profiles?.['p:'+id];
    const items=prof?.items;
    return items&&typeof items==='object'&&!Array.isArray(items)?items:{};
  }

  function ensureBag(actorId){
    const id=resolveActorId(actorId);
    if(!id||!N()?.profile)return null;
    const p=N().profile(id);
    if(!p.items||typeof p.items!=='object'||Array.isArray(p.items))p.items={};
    return p.items;
  }

  function getInventory(actorId){
    const raw=readRawBag(actorId);
    const out={};
    for(const [k,v] of Object.entries(raw)){
      const c=clampCount(Number(v));
      if(c>0)out[k]=c;
    }
    return out;
  }

  function getCount(itemId,actorId){
    if(typeof itemId!=='string'||!itemId.trim())return 0;
    const raw=readRawBag(actorId);
    return clampCount(Number(raw[itemId.trim()]));
  }

  function totalCount(actorId){
    return Object.values(getInventory(actorId)).reduce((s,c)=>s+c,0);
  }

  function getOwnedItems(actorId){
    const bag=getInventory(actorId);
    const list=[];
    for(const [id,count] of Object.entries(bag)){
      const def=getItem(id)||{
        id,
        type:'consumable',
        name:id,
        desc:'该道具说明待后续版本补充。',
        image:'',
        icon:'🎒',
        targetScene:'',
        targetLabel:'',
        buyLocation:'',
        price:0
      };
      list.push({...def,count});
    }
    return list;
  }

  function addItem(itemId,amount=1,actorId){
    const key=typeof itemId==='string'?itemId.trim():'';
    const delta=clampCount(Number(amount));
    if(!key||delta<=0)return {ok:false,count:0,msg:'道具或数量无效。'};
    const bag=ensureBag(actorId);
    if(!bag)return {ok:false,count:0,msg:'当前未选择主角。'};
    bag[key]=clampCount((Number(bag[key])||0)+delta);
    N()?.save?.();
    return {ok:true,count:bag[key]};
  }

  function removeItem(itemId,amount=1,actorId,{save=true}={}){
    const key=typeof itemId==='string'?itemId.trim():'';
    const delta=clampCount(Number(amount));
    if(!key||delta<=0)return {ok:false,count:0,msg:'道具或数量无效。'};
    const bag=ensureBag(actorId);
    if(!bag)return {ok:false,count:0,msg:'当前未选择主角。'};
    const cur=clampCount(Number(bag[key]));
    if(cur<delta)return {ok:false,count:cur,msg:'持有数量不足。'};
    const next=cur-delta;
    if(next>0)bag[key]=next;
    else delete bag[key];
    if(save)N()?.save?.();
    return {ok:true,count:next};
  }

  function escText(ui,v){
    return ui?.escapeAttr?ui.escapeAttr(String(v??'')):String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function targetLabelFor(item){
    if(item?.targetLabel)return item.targetLabel;
    const t=item?.targetScene||'';
    if(!t)return '';
    if(t.startsWith('street:'))return '商业街 · '+t.slice(7);
    if(t.startsWith('tab:'))return t.slice(4);
    const sc=window.GAME_CONFIG?.SCENES?.[t];
    return sc?.shortName||sc?.name||t;
  }

  function renderPortrait(ui,item,large=false){
    const cls=large?'n2-item-portrait is-large':'n2-item-portrait';
    if(item?.image){
      return `<div class="${cls}"><img src="${escText(ui,item.image)}" alt="${escText(ui,item.name||'道具')}" loading="lazy"></div>`;
    }
    return `<div class="${cls} is-placeholder" aria-hidden="true"><span>${escText(ui,item?.icon||'🎒')}</span></div>`;
  }

  function useItem(ui,itemId,actorId){
    const item=getItem(itemId);
    const count=getCount(itemId,actorId);
    if(count<=0){
      const msg='当前未持有该道具。';
      ui?.toast?.(msg,'warn');
      return {ok:false,msg};
    }
    if(item?.adultOnly&&!available(item,N()?.actor?.()))return {ok:false,msg:"成人剧情未开启。"};
    const bodyPart=Object.keys(item?.bodyEffects||{})[0];
    if(bodyPart&&window.M3Body){
      if(resolveActorId(actorId)!==N()?.actor?.()?.id)return {ok:false,msg:'请以持有道具的角色身份使用。'};
      window.M3Body.open(ui,{selected:bodyPart,onBack:()=>openListModal(ui),backLabel:'返回我的物品'});
      return {ok:true,type:'body'};
    }
    const target=item?.targetScene||'';
    if(!target){
      const msg='该道具暂未配置使用场景，敬请期待后续更新。';
      ui?.toast?.(msg,'warn');
      return {ok:false,msg};
    }
    // 1. 商业街店铺跳转：street:<shopId>
    if(target.startsWith('street:')){
      const shopId=target.slice(7).trim();
      if(shopId&&typeof window.N2Street?.openShop==='function'){
        ui?.closeModal?.();
        window.N2Street.openShop(ui,shopId);
        return {ok:true,target,type:'street'};
      }
      if(shopId&&typeof window.N2Street?.open==='function'){
        ui?.closeModal?.();
        window.N2Street.open(ui,shopId);
        return {ok:true,target,type:'street'};
      }
      if(typeof window.N2Street?.open==='function'){
        ui?.closeModal?.();
        window.N2Street.open(ui);
        return {ok:true,target,type:'street'};
      }
      const msg='商业街场景暂未开放，请稍后再试。';
      ui?.toast?.(msg,'warn');
      return {ok:false,msg};
    }
    // 2. 标签页跳转：tab:<tabId>
    if(target.startsWith('tab:')){
      const tabId=target.slice(4).trim();
      if(tabId&&(typeof ui?.switchTab==='function'||typeof ui?.setTab==='function')){
        ui?.closeModal?.();
        if(typeof ui.switchTab==='function')ui.switchTab(tabId);
        else ui.setTab(tabId);
        return {ok:true,target,type:'tab'};
      }
      const msg='目标页面暂未开放，请稍后再试。';
      ui?.toast?.(msg,'warn');
      return {ok:false,msg};
    }
    // 3. 标准地图场景跳转：GAME_CONFIG.SCENES[target]
    const scenes=window.GAME_CONFIG?.SCENES;
    if(scenes&&Object.hasOwn(scenes,target)&&typeof window.N2Town?.travel==='function'){
      const res=window.N2Town.travel(target);
      if(res?.ok){
        ui?.closeModal?.();
        window.N2Town?.refresh?.(ui);
        ui?.renderAll?.();
        ui?.toast?.(`已前往「${scenes[target].shortName||scenes[target].name||target}」。`,'jade');
        return {ok:true,target,type:'scene'};
      }
      const msg=res?.msg||'目标场景暂未开放，请稍后再试。';
      ui?.toast?.(msg,'warn');
      return {ok:false,msg};
    }
    const msg='目标场景暂未开放，请稍后再试。';
    ui?.toast?.(msg,'warn');
    return {ok:false,msg};
  }

  const available=(item,a)=>!item.adultOnly||Boolean(a?.age>=18&&window.HouseholdRelations?.adults(E()));

  function openDetailModal(ui,itemId,opts={}){
    const a=N()?.actor?.();
    if(!a||!ui?.openModal)return;
    const item=getOwnedItems(a.id).find(x=>x.id===itemId&&available(x,a));
    if(!item){
      openListModal(ui,{...opts,feedback:'未找到该道具或当前未持有。'});
      return;
    }
    const esc=v=>escText(ui,v);
    const tLabel=Object.keys(item.bodyEffects||{}).length?'我的外观':targetLabelFor(item);
    ui.openModal(`<section class="n2-items-modal n2-item-detail" aria-label="道具详情">
      <div class="n2-sheet-head">
        <h2 class="section-heading">${esc(item.name)}</h2>
        <span class="n2-item-count-badge">持有 ×${item.count}</span>
      </div>
      <div class="n2-item-detail-hero">
        ${renderPortrait(ui,item,true)}
        <div class="n2-item-detail-meta">
          <p class="item-desc"><strong>类型：</strong>${item.type==='equipment'?'装备道具':'消耗道具'}</p>
          <p class="n2-item-detail-desc">${esc(item.desc||'暂无道具说明。')}</p>
          <p class="item-desc"><strong>购买地点：</strong>${esc(item.buyLocation||'待后续开放')}</p>
          <p class="item-desc"><strong>使用去向：</strong>${esc(tLabel||'暂未配置场景')}</p>
        </div>
      </div>
      ${opts.feedback?`<p class="n2-feedback" role="status">${esc(opts.feedback)}</p>`:''}
      <div class="county-choices n2-item-actions">
        <button type="button" class="btn-primary" id="n2ItemUseBtn">去使用</button>
        <button type="button" class="btn-subtle" id="n2ItemBackBtn">返回列表</button>
        <button type="button" class="btn-subtle" id="n2ItemCloseBtn">关闭</button>
      </div>
    </section>`);
    document.getElementById('n2ItemUseBtn')?.addEventListener('click',()=>{
      const res=useItem(ui,item.id,a.id);
      if(!res?.ok)openDetailModal(ui,item.id,{...opts,feedback:res?.msg||'目标场景暂未开放。'});
    });
    document.getElementById('n2ItemBackBtn')?.addEventListener('click',()=>openListModal(ui,{...opts,feedback:''}));
    document.getElementById('n2ItemCloseBtn')?.addEventListener('click',()=>ui.closeModal?.());
  }

  function openListModal(ui,opts={}){
    const a=N()?.actor?.();
    if(!a||!ui?.openModal)return;
    const esc=v=>escText(ui,v);
    const owned=getOwnedItems(a.id).filter(item=>available(item,a));
    const total=owned.reduce((s,x)=>s+x.count,0);
    ui.openModal(`<section class="n2-items-modal" aria-label="我的物品">
      <div class="n2-sheet-head">
        <h2 class="section-heading">我的物品 · ${esc(a.name)}</h2>
        <span class="n2-item-count-badge">共 ${total} 件</span>
      </div>
      <p class="item-desc">点击道具可查看详情并前往对应场景使用。服装和护理道具可以在商业街购买。</p>
      ${opts.feedback?`<p class="n2-feedback" role="status">${esc(opts.feedback)}</p>`:''}
      ${owned.length?`<div class="n2-items-grid">${owned.map(item=>`
        <button type="button" class="n2-item-card" data-n2-item-id="${esc(item.id)}">
          ${renderPortrait(ui,item,false)}
          <div class="n2-item-info">
            <div class="n2-item-title-row">
              <strong>${esc(item.name)}</strong>
              <span class="n2-item-qty">×${item.count}</span>
            </div>
            <p class="n2-item-desc">${item.type==='equipment'?'装备道具':'消耗道具'} · ${esc(item.desc||'暂无说明。')}</p>
          </div>
        </button>`).join('')}</div>`:
        `<div class="empty-state-box n2-items-empty">
          <div class="n2-items-empty-icon" aria-hidden="true">🎒</div>
          <p class="item-desc"><strong>背包里还没有任何道具</strong></p>
          <p class="item-desc">到商业街的服装店挑选装备或护理道具。</p>
        </div>`}
      <div class="county-choices n2-item-actions">
        ${opts.onBack?`<button type="button" class="btn-subtle" id="n2ItemsOriginBtn">${esc(opts.backLabel||'返回')}</button>`:''}
        <button type="button" class="btn-subtle" id="n2ItemsCloseBtn">关闭</button>
      </div>
    </section>`);
    document.querySelectorAll('[data-n2-item-id]').forEach(btn=>{
      btn.addEventListener('click',()=>openDetailModal(ui,btn.dataset.n2ItemId,{...opts,feedback:''}));
    });
    if(opts.onBack)document.getElementById('n2ItemsOriginBtn')?.addEventListener('click',opts.onBack);
    document.getElementById('n2ItemsCloseBtn')?.addEventListener('click',()=>ui.closeModal?.());
  }

  window.N2Items=Object.freeze({
    register,
    registerAll,
    listRegistry,
    getItem,
    getInventory,
    getCount,
    totalCount,
    getOwnedItems,
    addItem,
    removeItem,
    useItem,
    openListModal,
    openDetailModal
  });
})();
