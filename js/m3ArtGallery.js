'use strict';
// Save only order metadata and the avatar's look at the time of purchase.
(function(){
  const artwork=Object.freeze({title:'《维纳斯的诞生》',artist:'亚历山大·卡巴内尔',year:1875,
    source:'https://www.metmuseum.org/art/collection/search/435831',
    url:'assets/gallery/cabanel-birth-of-venus-1875.jpg',assetId:'met-435831'});
  const services=Object.freeze([
    Object.freeze({id:'full-portrait',label:'全身写真 · 头像导出',price:500,description:'直接导出当前角色的游戏头像（JPG），不再另画全身。'}),
    Object.freeze({id:'figure-oil',label:'裸体油画 · 经典名画',price:2000,description:'卡巴内尔《维纳斯的诞生》（1875），大都会艺术博物馆公有领域藏品。不替换画中人物。',artwork})
  ]);
  const isAdult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18);
  const publicCount=(eng,id)=>{
    const n=eng?.state?.n2?.profiles?.['p:'+id]?.artFigureModelCount;
    return Number.isSafeInteger(n)&&n>0?n:0;
  };
  const reactionChance=.20,impressionPenalty=6;
  function currentPartner(eng,id){
    for(const [kind,field] of [['marriages','satisfaction'],['dating','affection']]){
      for(const pair of eng.state[kind]||[]){
        if(!pair||kind==='marriages'&&eng.isMarriageArchived(pair))continue;
        const other=pair.male?.id===id?pair.female:pair.female?.id===id?pair.male:null;
        if(isAdult(other)&&other.id!==id&&!other.dead&&!other.deceased)
          return {pair,other,field,label:kind==='marriages'?'婚姻满意度':'交往好感'};
      }
    }
    return null;
  }
  function reactToFigureWork(eng,id,rng=Math.random){
    const partner=currentPartner(eng,id);
    if(!partner||rng()>=reactionChance)return '';
    const {pair,other,field,label}=partner;
    const before=Math.min(100,Math.max(0,Number.isFinite(pair[field])?pair[field]:60));
    pair[field]=Math.max(0,before-6);
    return ' '+other.name+'得知这次公开的人体写生工作后有些介意。'+
      (before>0?label+' -'+(before-pair[field])+'。':'');
  }
  const firstImpression=(eng,viewer,target,bond)=>isAdult(viewer)&&isAdult(target)&&viewer.id!==target.id&&
    !(Number(bond?.dates)>0)&&publicCount(eng,target.id)>0?impressionPenalty:0;
  const latest=(profile,service)=>profile?.artCommissions?.[service.id];
  function recipe(actor,service){
    if(!isAdult(actor)||!services.includes(service))return null;
    if(service.artwork)return {version:2,style:service.id,assetId:artwork.assetId};
    const portrait=window.PortraitEngine,look=portrait.resolveLook(actor);
    const {id,name,age,gender,isForeign,ethnicityTag,nationality,faith,portraitRole}=actor;
    return {version:2,style:service.id,template:look.templateId,
      person:{id,name,age,gender,isForeign,ethnicityTag,nationality,faith,portraitRole,
        look:{templateId:look.templateId,_v2Resolved:true,_manualLocked:true,flipX:!!look.flipX,wardrobeIdx:look.wardrobeIdx},
        portraitStyling:portrait.normalizeStyling(actor)}};
  }
  function revoke(work){
    if(work?.url?.startsWith('blob:'))URL.revokeObjectURL(work.url);
  }
  async function render(r){
    if(![1,2].includes(r?.version)||!services.some(s=>s.id===r.style))throw new Error('无法读取这件作品。');
    const oil=r.style==='figure-oil';
    if(!oil&&!isAdult(r.person))throw new Error('无法读取角色头像。');
    const source=oil?artwork.url:await window.PortraitEngine.loadExactPortrait(r.person,r.template,{retry:true,mode:'avatar'});
    if(!source)throw new Error('图片加载失败。');
    const response=await fetch(source);
    if(!response.ok)throw new Error('图片加载失败。');
    const blob=await response.blob();
    if(!blob.size||blob.type!=='image/jpeg')throw new Error('无法读取图片文件。');
    const url=URL.createObjectURL(blob),preview=new Image();
    preview.alt=oil?artwork.title+' · '+artwork.artist:r.person.name+'的游戏头像';
    preview.src=url;
    try{await preview.decode();}
    catch(error){URL.revokeObjectURL(url);throw error;}
    const fileName=oil?'卡巴内尔-维纳斯的诞生-1875.jpg':(r.person.name||'角色').replace(/[\\/:*?"<>|]/g,'_')+'-头像.jpg';
    return {preview,url,blob,fileName};
  }
  function download(work){
    const a=document.createElement('a'),url=URL.createObjectURL(work.blob);
    a.href=url;a.download=work.fileName;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  window.M3ArtGallery=Object.freeze({services,latest,recipe,render,download,revoke,publicCount,currentPartner,reactionChance,reactToFigureWork,firstImpression});
})();
