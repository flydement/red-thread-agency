'use strict';
(()=>{
 const cfg=window.GAME_CONFIG;
 for(const faith of ['印度教','佛教','道教'])if(!cfg.FAITH_OPTIONS.includes(faith))cfg.FAITH_OPTIONS.push(faith);
 if(!cfg.INTL_ORIGINS.some(r=>r.nationality==='印度'))cfg.INTL_ORIGINS.push({
   nationality:'印度',ethnicityTag:'南亚',
   namesF:['米拉·夏尔马','安娅·梅农','妮莎·帕特尔','卡维娅·拉奥'],
   namesM:['阿琼·梅塔','罗汉·德赛','维韦克·辛格','尼基尔·拉奥']
 });
 const local=[['无宗教信仰',82],['佛教',8],['道教',5],['基督教',3],['穆斯林',1],['印度教',1]];
 const foreign=[['无宗教信仰',41],['基督教',23],['穆斯林',15],['印度教',10],['佛教',8],['道教',3]];
 function roll(foreignRole,rng=Math.random){
   let t=rng()*100;
   return (foreignRole?foreign:local).find(([,w])=>(t-=w)<0)?.[0]||'无宗教信仰';
 }
 const tiles={
   f_m390_india_teal:{name:'微卷短发 · 青色日常衫',region:'india',age:28,top:'#427b73',hairColor:'#29201d',skin:'#ab7151',hair:'long',tile:['studio90-india',0,0]},
   f_m390_india_cream:{name:'低马尾 · 米白短袖衫',region:'india',age:34,top:'#efe3d1',hairColor:'#27201d',skin:'#865238',hair:'bun',tile:['studio90-india',1,0]},
   m_m390_india_sage:{name:'短卷发 · 豆绿 T 恤',region:'india',age:29,top:'#77816b',hairColor:'#25201b',skin:'#a77551',hair:'',tile:['studio90-india',0,1]},
   m_m390_india_denim:{name:'短胡须 · 雾蓝亚麻衫',region:'india',age:36,top:'#53798e',hairColor:'#251e1a',skin:'#a06b47',hair:'',tile:['studio90-india',1,1]}
 };
 window.PORTRAIT_SUMMER=Object.freeze({...window.PORTRAIT_SUMMER,...tiles});
 // Landmarks are relative to each 360×480 cell.
 window.PORTRAIT_FIT=Object.freeze({...window.PORTRAIT_FIT,
   f_m390_india_teal:{eye:[154,158,209,148],ear:[113,175,0,260,165,1],neck:[137,288,232,287,184,306,359],top:42,pin:[115,125,252,119]},
   f_m390_india_cream:{eye:[153,154,210,151],ear:[105,182,1,250,184,1],neck:[140,283,220,283,180,294,360],top:42,pin:[116,126,237,121]},
   m_m390_india_sage:{eye:[157,150,214,151],ear:[106,177,1,253,180,1],neck:[131,278,227,278,179,294,360],top:40,pin:[115,122,252,122]},
   m_m390_india_denim:{eye:[151,150,211,150],ear:[103,176,1,250,182,1],neck:[129,280,223,281,176,294,359],top:45,pin:[113,121,246,121]}
 });
 function ownMarkup(ui,a){
   return '<details class="profile-fold county-plan" id="m390FaithFold"><summary>信仰 · '+ui.escapeAttr(a.faith||'无宗教信仰')+
     '</summary><label class="n2-label">本人信仰 <select id="m390FaithChoice">'+cfg.FAITH_OPTIONS.map(f=>
     '<option value="'+ui.escapeAttr(f)+'" '+((a.faith||'无宗教信仰')===f?'selected':'')+'>'+ui.escapeAttr(f)+'</option>').join('')+
     '</select></label><button type="button" class="btn-subtle" id="m390FaithSave">保存信仰</button>'+
     '<p role="status" class="item-desc" id="m390FaithStatus"></p></details>';
 }
 function setOwn(id,faith){
   const e=window.GameEngine,n=window.N2,self=n.actor();
   if(self?.id!==id||!n.playable(self)||!cfg.FAITH_OPTIONS.includes(faith))return false;
   const people=new Set([self,...(window.FamilyLife.roster(e).get(id)||[])]);
   const prior=[...people].map(p=>[p,p.faith,Object.hasOwn(p,'faith')]);
   for(const p of people)p.faith=faith;
   if(n.save()===false){
     for(const [p,value,had] of prior){if(had)p.faith=value;else delete p.faith;}
     return false;
   }
   return true;
 }
 function mountProfile(a,run=fn=>fn()){
   const form=document.getElementById('m390FaithFold');
   form?.querySelector('#m390FaithSave')?.addEventListener('click',()=>{
     const faith=form.querySelector('#m390FaithChoice').value,status=form.querySelector('#m390FaithStatus');
     if(!run(()=>setOwn(a.id,faith))){status.textContent='未保存，请检查当前角色和存档。';return;}
     form.querySelector('summary').textContent='信仰 · '+faith;status.textContent='已保存。';
     const bio=document.getElementById('m390CurrentFaith');if(bio)bio.textContent=' · '+faith;
   });
 }
 window.M390Culture=Object.freeze({roll,ownMarkup,setOwn,mountProfile});
})();
