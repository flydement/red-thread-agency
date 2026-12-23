'use strict';
// Shared, read-only filter for ordinary role selection and the public directory.
// Callers provide already-visible rows; this module never enumerates hidden data.
(()=>{
 const norm=v=>String(v??'').normalize('NFKC').trim().toLowerCase();
 const unique=(rows,key)=>[...new Set(rows.map(r=>r[key]).filter(v=>typeof v==='string'&&v.trim()))].sort((a,b)=>a.localeCompare(b,'zh'));
 const AGE=[['0:17','17岁及以下'],['18:25','18–25岁'],['26:35','26–35岁'],['36:45','36–45岁'],['46:60','46–60岁'],['61:200','61岁以上'],['unknown','未登记']];
 const FAMILIAR=[['0:19','0–19'],['20:49','20–49'],['50:79','50–79'],['80:100','80–100']];
 const between=(raw,range)=>{
  if(!range)return true;
  if(range==='unknown')return !Number.isFinite(raw);
  const [lo,hi]=range.split(':').map(Number);
  return Number.isFinite(raw)&&raw>=lo&&raw<=hi;
 };
 function matches(row,f={}){
  const terms=norm(f.query).split(/\s+/).filter(Boolean);
  return (!f.gender||row.gender===f.gender)&&between(row.age,f.age)&&
    (!f.job||row.job===f.job)&&(!f.district||row.district===f.district)&&
    (!f.relation||row.relation===f.relation)&&between(row.familiarity,f.familiarity)&&
    terms.every(word=>norm([row.name,row.job,row.district,row.relation,row.group].join(' ')).includes(word));
 }
 function mount(root,rows,onChange,{familiarity=false,gender=true,initial={}}={}){
  const controls=[...(gender?[['gender','性别',[['F','女'],['M','男']]]]:[]),
   ['age','年龄',AGE],['job','职业',unique(rows,'job').map(v=>[v,v])],
   ['district','街区',unique(rows,'district').map(v=>[v,v])],
   ['relation','关系',unique(rows,'relation').map(v=>[v,v])],
   ...(familiarity?[['familiarity','熟悉度',FAMILIAR]]:[])];
  const els={};root.classList.add('r4-person-filters');
  for(const [key,label,options] of controls){
   const wrap=document.createElement('label');wrap.textContent=label;
   const select=document.createElement('select');select.setAttribute('aria-label',label+'筛选');
   select.dataset.personFilter=key;
   select.append(new Option('全部',''),...options.map(([v,t])=>new Option(t,v)));
   if(options.some(([v])=>v===initial[key]))select.value=initial[key];
   wrap.append(select);root.append(wrap);els[key]=select;
   select.addEventListener('change',onChange);
  }
  const reset=document.createElement('button');reset.type='button';reset.className='btn-subtle';reset.textContent='清除高级筛选';
  reset.addEventListener('click',()=>{for(const el of Object.values(els))el.value='';onChange();});
  root.append(reset);
  return {read:()=>Object.fromEntries(Object.entries(els).map(([k,el])=>[k,el.value]))};
 }
 window.R4PeopleFilters={mount,matches};
})();
