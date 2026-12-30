'use strict';
// A5.195 夜色图鉴：把各个成人页面的收集进度放在一处，只读别处的记录；这里只存领过几颗星的奖金。
(() => {
  const {page,saved,int,write}=window.A5Programs,N=()=>window.N2,fail=msg=>({ok:false,msg}),{btn,list,line,tip}=window.A5FreeMore.kit,KEY='a5NightBook',PRIZE=600;
  const rows=v=>Array.isArray(v)?v:[],vals=v=>v&&typeof v==='object'&&!Array.isArray(v)?Object.values(v).filter(Boolean):[],uniq=v=>new Set(v).size,num=n=>int(n)?n:0;
  // [名称, 去哪一页, 总数, 现在收集了多少]
  const SETS=[
    ['今夜剧场的收场','freeplay',()=>Object.keys(window.A5FreeMore.show.ENDS).length,c=>uniq(rows(c.r.eveningEnds).filter(k=>Object.hasOwn(window.A5FreeMore.show.ENDS,k)))],
    ['新面孔的结局','freeplay',()=>Object.keys(window.A5FreeMore.cast.CAST).length,c=>vals(c.r.castBook).filter(x=>x.end).length],
    ['私奔去过的地方','elope',()=>window.A5Elope.PLACES,c=>uniq(rows(c.p.a5ElopeAlbum).map(x=>x?.place).filter(Boolean))],
    ['俱乐部听完的故事','club',()=>5,c=>vals(saved(c,'a5NightClub')?.regulars).filter(x=>x.s===3).length],
    ['拍下的藏品','nightstreet',()=>14,c=>uniq(rows(saved(c,'a5NightStreet')?.lots))],
    ['送出的礼物','nightstreet',()=>12,c=>rows(saved(c,'a5NightStreet')?.gifts).length],
    ['逃出的密室','escape',()=>window.A5Escape.THEMES.length,c=>uniq(rows(saved(c,'a5Escape')?.done).filter(k=>window.A5Escape.THEMES.includes(k)))],
    ['牵手成功','dateshow',()=>3,c=>num(saved(c,'a5DateShowLog')?.pairs)],
    ['信箱里见过面的人','nightmail',()=>9,c=>num(saved(c,'a5NightMail')?.met)],
    ['别墅里玩过的花样','villa',()=>12,c=>uniq(rows(saved(c,'a5Villa')?.seen).filter(n=>int(n,0,11)))],
    ['夜班车上的故事','taxi',()=>window.A5NightTaxi.TRIPS,c=>uniq(rows(saved(c,'a5NightTaxi')?.seen).filter(n=>int(n,0,window.A5NightTaxi.TRIPS-1)))],
    ['电台播过的话题','radio',()=>window.A5Radio.TOPICS,c=>uniq(rows(saved(c,'a5Radio')?.seen).filter(n=>int(n,0,window.A5Radio.TOPICS-1)))],
    ['写真留下的布景','portrait',()=>window.A5PortraitNight.LOOKS,c=>uniq(rows(saved(c,'a5PortraitNight')?.seen).filter(n=>int(n,0,window.A5PortraitNight.LOOKS-1)))],
    ['放映室看过的片子','film',()=>window.A5Film.FILMS,c=>uniq(rows(saved(c,'a5Film')?.seen).filter(n=>int(n,0,window.A5Film.FILMS-1)))]
  ];
  const TITLES=[[0,'初来乍到'],[4,'夜里认得路的人'],[10,'常客'],[17,'夜色的主人'],[25,'整条街都为你留灯'],[33,'长夜本身'],[42,'长夜与你']];
  const read=c=>SETS.map(([title,go,all,have])=>{const max=all(),n=Math.min(max,have(c));return {title,go,max,n,stars:Math.floor(n*3/max)};});
  const total=list=>list.reduce((s,x)=>s+x.stars,0),claimed=c=>Math.min(SETS.length*3,num(saved(c,KEY)?.claimed)),titleOf=n=>TITLES.filter(t=>n>=t[0]).at(-1)[1];
  function run(c,x){
    if(x.step!=='claim')return fail('请重新选择。');
    const stars=total(read(c)),fresh=stars-claimed(c);if(fresh<=0)return fail('还没有新的星星。');
    return write(c,()=>{if(!N().credit(fresh*PRIZE,c.a.id,{source:'personal',ledger:'goal'}))return fail('奖金没有入账。');c.p[KEY]={claimed:stars};return {ok:true,msg:'新添 '+fresh+' 颗星，奖金 ¥'+(fresh*PRIZE).toLocaleString('zh-CN')+'。现在的称号是「'+titleOf(stars)+'」。'};});
  }
  function panel(c){
    const all=read(c),stars=total(all),fresh=stars-claimed(c),next=TITLES.find(t=>t[0]>stars);
    return line('「'+titleOf(stars)+'」')+tip('星星 '+stars+' / '+SETS.length*3+(next?'，再有 '+(next[0]-stars)+' 颗升到「'+next[1]+'」':'，全部收齐了')+'。每颗星奖金 ¥'+PRIZE+'，只发一次。')+
      list((fresh>0?btn('claim','','领取 '+fresh+' 颗星的奖金','¥'+(fresh*PRIZE).toLocaleString('zh-CN')):'')+all.map(x=>btn('go',x.go,x.title,'<span aria-label="'+x.stars+' 颗星">'+'★'.repeat(x.stars)+'☆'.repeat(3-x.stars)+'</span> '+x.n+' / '+x.max)).join(''));
  }
  const press=(c,st,key,v)=>key==='go'?{go:()=>window.M3Desk.open(v)}:{extra:{step:key}};
  window.A5NightBook=page({id:'nightbook',intro:'夜里走过的地方，遇见的人，都记在这里。点一行就能过去。',panel,press,run,expose:{read:()=>read(window.A5FreePlay.desk.view())}});
})();
