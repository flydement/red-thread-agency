'use strict';
// A5.190 club, dating show, night mail and elopement: played by clicks with people who are not partners.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,700],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5Elope&&window.M3Desk);
  const o=await page.evaluate(()=>{
   const e=GameEngine,o={runs:{},wide:[]},one=q=>document.querySelector('.a5-program '+q),all=q=>[...document.querySelectorAll('.a5-program '+q)],need=(ok,why)=>{if(!ok)throw Error(why);};
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,job:'教师',orientation:'bisexual',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,anonymousPreference:true,n2TalkPreference:true});
   let at='';const open=id=>{at=id;M3Desk.open(id);need(one('[data-freeplay-msg]'),id+' 没有打开');};
   const seed=(id,more=()=>{})=>{
    e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);s.members=[mk('me','本人甲','M')];for(let i=0;i<8;i++)s.members.push(mk('p'+i,'友人'+i,i%2?'M':'F'));s.members.push({...mk('young','青年戊','F'),age:17});
    s.friends=[];s.marriages=[];s.dating=[];s.privateCompanionThreads=[];s.neighborAffairs=[];s.day=40;s.period=2;N2.select(GameUI,'me');if(s.n2)s.n2.rapport={};for(const x of s.members)delete N2.profile(x.id).health174;
    const p=N2.profile('me');for(const k of ['a5FreePlay','a5NightClub','a5NightStreet','a5DateShow','a5DateShowLog','a5NightMail','a5Elope','a5ElopeAlbum','a5Trip'])delete p[k];p.energy=90;p.energyDay=40;p.personalBalance=50000;more(s,p);GameUI.closeModal?.();if(id)open(id);
   };
   const P=()=>N2.profile('me'),count=()=>Number(M3Experience.count(e,'me')),know=n=>{for(let i=0;i<n;i++){const x=e.state.members[i+1];N2.recognize(x);N2.gainRapport(x.id,30,{affection:false});}};
   const btns=key=>all('[data-more='+key+']'),has=(key,v)=>btns(key).some(x=>(v===undefined||x.dataset.v===String(v))&&!x.disabled);
   const press=(key,v)=>{const x=btns(key).find(q=>v===undefined||q.dataset.v===String(v));if(!x||x.disabled)throw Error('不能点 '+key+' '+v+'：'+document.querySelector('.a5-program')?.innerText.slice(0,200));x.click();const m=document.getElementById('m3Board');if(m.scrollWidth>m.clientWidth+2)o.wide.push(at+key);return one('[data-freeplay-msg]').innerText;};
   const next=()=>{e.state.day++;e.state.period=2;const p=P();p.energy=90;p.energyDay=e.state.day;open(at);};
   const run=(name,add,fn)=>{let error='',was=0;try{seed();was=count();fn();}catch(x){error=x.message;}o.runs[name]=[error,count()-was,add];};

   const view=v=>one('[data-more-set=view][data-freeplay-pick='+v+']').click();
   const night=(good=true,theme='quiet')=>{press('theme',theme);for(const x of A5NightClub.tonight({e,a:N2.actor(),day:e.state.day,p:P()}).events)press('do',good?x.best:(x.best+1)%3);return press('close');};
   run('club',3,()=>{know(8);open('club');press('open');need(P().personalBalance===47000,'开店价');view('shop');for(const r of ['bar','stage','bath','suite'])press('room',r);need(P().personalBalance===33000,'房间价');
    press('role','bar');press('hire','p0');view('night');need(!A5NightClub.finish({step:'hire',role:'sing',who:'p0'},['me','p0']).ok&&!A5NightClub.finish({step:'hire',role:'sing',who:'p1'},['me']).ok&&!A5NightClub.finish({step:'hire',role:'sing',who:'young'},['me','young']).ok,'请人规则');
    const cash=P().personalBalance;need(/收入/.test(night()),'没有打烊');need(P().personalBalance===cash+260+270+160+70-80&&A5NightClub.get().fame===3,'账不对 '+(P().personalBalance-cash));need(!A5NightClub.finish({step:'night',theme:'quiet',picks:[0,0,0]},['me']).ok,'一晚开两次');
    const g=A5NightClub.get().last.guests.slice(0,3);need(!A5NightClub.finish({step:'after',ids:g,how:'stay'},['me',g[0]]).ok,'没有确认');for(const id of g)one('[data-more-mine="'+id+'"]').click();press('after','stay');need(!has('after','stay'),'还能再请');});
   run('clubBad',0,()=>{know(8);open('club');press('open');need(!has('theme','secret')&&!A5NightClub.finish({step:'night',theme:'show',picks:[0,0,0]},['me']).ok,'没解锁');night(false);need(A5NightClub.get().fame===0&&!has('after'),'乱了也能留人');e.state.day++;e.state.period=0;open('club');need(!btns('theme').length,'白天也开');});

   const own=(row={})=>{know(8);P().a5NightClub={fame:20,nights:4,rooms:['bar','stage','bath','suite'],staff:{door:'p1',bar:'p2',sing:'p3',dance:'p4'},last:null,rival:39,...row};open('club');},wrong=k=>(k+1)%3;
   run('clubRegular',1,()=>{own({regulars:{p0:{v:4,s:0,d:0},p5:{v:1,s:0,d:0}}});view('people');need(btns('reg').length===1,'熟客名单');press('reg','p0');const S=A5NightClub.storyOf('p0').beats;
    press('story',wrong(S[0][2]));need(A5NightClub.get().regulars.p0.s===0&&!A5NightClub.finish({step:'story',who:'p0',pick:S[0][2]},['me','p0']).ok,'答错也过');
    for(let i=0;i<2;i++){next();view('people');press('reg','p0');press('story',S[i][2]);}next();view('people');press('reg','p0');need(!btns('story').length&&!A5NightClub.finish({step:'regular',who:'p0',how:'stay'},['me','p0']).ok,'来得不够也往下说');
    P().a5NightClub.regulars.p0.v=6;open('club');view('people');press('reg','p0');press('story',S[2][2]);next();need(!A5NightClub.finish({step:'regular',who:'p0',how:'stay'},['me']).ok,'没有确认');view('people');press('reg','p0');press('regular','stay');});
   run('clubFans',0,()=>{own();night();const g=A5NightClub.get();need(g.last.guests.length===4&&g.last.guests.every(id=>g.regulars[id].v===1)&&!g.last.guests.some(id=>['p1','p2','p3','p4'].includes(id)),'来客不对');next();night(false);need(Object.values(A5NightClub.get().regulars).every(x=>x.v===1),'乱的晚上也记');});
   run('clubVip',0,()=>{own();const o=A5NightClub.vip(),cash=P().personalBalance;press('vip',o.q.best);need(P().personalBalance===cash+o.q.pay&&A5NightClub.get().fame===22&&!btns('vip').length,'贵客结算');next();const m=A5NightClub.vip(),was=P().personalBalance;press('vip',wrong(m.q.best));need(P().personalBalance===was+Math.round(m.q.pay/4)&&A5NightClub.get().fame===22,'答错结算');
    own({staff:{}});for(let i=0;i<30&&!A5NightClub.vip()?.why;i++)next();need(A5NightClub.vip().why&&!btns('vip').length&&!A5NightClub.finish({step:'vip',pick:0},['me']).ok,'缺人也接');});
   run('clubRival',0,()=>{own({rival:0,vip:40});need(!has('theme','moon'),'没讲和');for(let i=0;i<30&&!A5NightClub.rival()?.q.poach;i++)next();const o=A5NightClub.rival();press('rival',wrong(o.q.best));need(!A5NightClub.get().staff[o.role]&&A5NightClub.get().fame===18&&!btns('rival').length,'挖人');
    for(let i=0;i<5;i++){next();next();press('rival',A5NightClub.rival().q.best);}need(A5NightClub.get().wins===5&&A5NightClub.get().fame===41&&has('theme','moon'),'没有讲和');next();next();need(!btns('rival').length,'讲和还来');});
   run('clubLevel',0,()=>{own({fame:40});const cash=P().personalBalance;view('shop');need(!has('decor'),'一级也能换');press('level');press('decor','velvet');press('level');need(P().personalBalance===cash-18200&&!has('level'),'扩店价');view('night');press('theme','allnight');const t=A5NightClub.tonight({e,a:N2.actor(),day:e.state.day,p:P()});need(t.events.length===4&&t.guests.length===4,'四件事 '+t.guests.length);need(!A5NightClub.finish({step:'night',theme:'allnight',picks:[0,0,0]},['me']).ok,'少处理一件');for(const x of t.events)press('do',x.best);press('close');need(A5NightClub.get().nights===5,'没有打烊');});

   const street=()=>{N2Street.open(GameUI);const m=document.getElementById('n2StreetPanel');need(m,'商业街没开');return m;},doorTo=id=>{const x=street().querySelector('[data-night-door='+id+']');need(x,'没有门 '+id);x.click();at=id;};
   run('streetClub',0,()=>{know(3);need(street().querySelectorAll('[data-night-door]').length===9,'门面数');const m=document.getElementById('modalSheet');if(m.scrollWidth>m.clientWidth+2)o.wide.push('street');doorTo('club');need(document.querySelector('[data-program=club]'),'没进俱乐部');press('open');one('[data-more=street]').click();need(/自己的店/.test(document.querySelector('[data-night-door=club]').innerText),'没有回街');});
   run('streetSpend',1,()=>{know(3);for(const [i,k] of ['silk','jewel','spa'].entries()){doorTo(k);const cash=P().personalBalance,was=N2.rapport('p1');press('tier',1);press('buy','p1');need(P().personalBalance===cash-[1480,4800,1680][i]&&(N2.rapport('p1')>was||was===100),k+' 价钱');need(!btns('tier').length&&!A5NightStreet.finish({step:'buy',shop:k,tier:0,who:'p1'},['me','p1']).ok,k+' 一天两次');}
    need(P().a5NightStreet.gifts.length===2&&!A5NightStreet.finish({step:'night'},['me']).ok,'没有确认');press('night');need(!A5NightStreet.finish({step:'night'},['me','p1']).ok,'留下两次');});
   run('streetRules',0,()=>{know(2);const f=(shop,tier,who,c=['me',who])=>A5NightStreet.finish({step:'buy',shop,tier,who},c).ok;need(!f('wine',0,'p7')&&!f('wine',0,'young')&&!f('wine',0,'p0',['me'])&&!f('wine',9,'p0')&&!f('nope',0,'p0'),'规则');P().personalBalance=300;need(!f('wine',1,'p0')&&P().personalBalance===300,'没钱也卖');doorTo('wine');need(has('tier',0)&&!has('tier',1),'没钱没有拦');e.state.period=0;need(f('wine',0,'p0')&&!A5NightStreet.finish({step:'night'},['me','p0']).ok,'白天留下');});
   run('streetLot',0,()=>{own({vip:40});P().personalBalance=90000;let won=0,lost=0;for(let d=0;d<8;d++){const l=A5NightStreet.lot(),cash=P().personalBalance,fame=A5NightClub.get().fame;doorTo('lot');press('bid',0);if(l.base>=l.rival){won++;need(P().personalBalance===cash-l.base&&A5NightClub.get().fame>fame,'拍到结算');}else{lost++;need(P().personalBalance===cash,'没拍到也扣钱');}need(!btns('bid').length,'举两次');e.state.day+=3;e.state.period=2;}need(P().a5NightStreet?.lots?.length===won&&won+lost===8,'收藏数');});

   const date=(id,good)=>{press('who',id);press('date',good?A5DateShow.taste(id):(A5DateShow.taste(id)+1)%3);};
   run('show',2,()=>{open('dateshow');press('start');const id=P().a5DateShow.cast[0];need(P().a5DateShow.cast.length===7&&!P().a5DateShow.cast.includes('young'),'名单不对');
    for(let i=0;i<6;i++){if(i)next();date(id,true);need(!A5DateShow.finish({step:'date',who:id,pick:0},['me',id]).ok,'一天约两次');if(i===1){press('who',id);press('visit','stay');}}
    need(!A5DateShow.finish({step:'final',who:id,how:'stay'},['me',id]).ok,'当天就选');next();press('who',id);const m=press('final','stay');need(/牵手成功/.test(m)&&P().a5DateShow===null&&P().a5DateShowLog.pairs===1,'没有收尾');});
   run('showNo',0,()=>{open('dateshow');press('start');const [x,y]=P().a5DateShow.cast;for(let i=0;i<6;i++){if(i)next();date(x,false);}need(!A5DateShow.finish({step:'visit',who:y,how:'stay'},['me',y]).ok,'不熟也能敲门');next();press('who',y);need(/再多几天/.test(press('final','stay'))&&P().a5DateShow===null,'没有心动也答应');});

   run('mail',1,()=>{open('nightmail');const id=A5NightMail.fresh()[0];need(id!=='young'&&!N2.known(id),'应该是陌生人');press('match',id);need(N2.known(id),'没有认识');for(let i=0;i<3;i++){if(i){next();press('who',id);}press('chat',A5NightMail.best(id));need(!A5NightMail.finish({step:'chat',who:id,pick:0},['me',id]).ok,'一天两句');}
    press('date','stay');need(P().a5NightMail.met===1&&!P().a5NightMail.threads.length,'没有收尾');});
   run('mailRules',0,()=>{open('nightmail');for(let i=0;i<3;i++){press('match',A5NightMail.fresh()[0]);press('back');}need(!btns('match').length,'超过三个');const id=P().a5NightMail.threads[0].id;need(!A5NightMail.finish({step:'date',who:id,how:'stay'},['me',id]).ok&&!A5NightMail.finish({step:'match',who:'young'},['me','young']).ok,'规则');press('who',id);press('drop');need(P().a5NightMail.threads.length===2,'没有收起');});

   const go=(good,how)=>{const k=btns('place')[0].dataset.v;press('place',k);press('do',good?A5Elope.best(k):(A5Elope.best(k)+1)%3);return press('end',how);};
   run('elope',5,()=>{know(3);open('elope');const cash=P().personalBalance;press('start','p1');need(P().personalBalance===cash-800,'车票价');for(let i=0;i<5;i++){if(i)next();const m=go(true,'stay');need(/留下了/.test(m),'没有纪念');}need(P().a5Elope===null&&P().a5ElopeAlbum.length===5&&new Set(P().a5ElopeAlbum.map(x=>x.place)).size===5,'没有走完');});
   run('elopeMiss',0,()=>{know(3);open('elope');press('start','p0');const k=btns('place')[0].dataset.v,bad=(A5Elope.best(k)+1)%3;need(!A5Elope.finish({step:'night',place:k,pick:bad,how:'stay'},['me','p0']).ok&&!A5Elope.finish({step:'night',place:k,pick:A5Elope.best(k),how:'stay'},['me']).ok,'规则');go(false,'hold');need(!A5Elope.finish({step:'night',place:k,pick:0,how:'hold'},['me','p0']).ok,'一晚两次');next();press('home');need(P().a5Elope===null,'没有回家');});

   seed('elope');know(1);o.gates=[A5Elope.finish({step:'start',who:'p7'},['me','p7']).ok,A5Elope.finish({step:'start',who:'p0'},['me']).ok,A5Elope.finish({step:'start',who:'young'},['me','young']).ok,A5NightClub.finish({step:'room',room:'bar'},['me']).ok];
   seed('',(s,p)=>{for(const x of s.members.slice(1))x.privateDailyIntimacyPreference=false;});o.unwilling=[A5DateShow.finish({step:'start'},['me']).ok,A5NightMail.fresh().length];
   {seed();know(3);const w=e.writeLiveSave,was=[P().personalBalance];e.writeLiveSave=()=>{throw Error('full');};o.rollback=[A5NightClub.finish({step:'open'},['me']).ok,A5DateShow.finish({step:'start'},['me']).ok,A5NightMail.finish({step:'match',who:A5NightMail.fresh()[0]},['me',A5NightMail.fresh()[0]]).ok,A5Elope.finish({step:'start',who:'p0'},['me','p0']).ok,P().personalBalance===was[0]&&!P().a5NightClub&&!P().a5DateShow&&!P().a5Elope];e.writeLiveSave=w;}
   seed('',(s,p)=>{p.a5NightClub={fame:1,nights:1,rooms:[],staff:{},level:'9',decor:7,regulars:{p0:null,p1:{v:'x'}},wins:-3,rival:'z',last:5};p.a5NightStreet={used:[1],gifts:[null,{}],lots:[99,'x'],last:{day:'x'}};p.a5DateShow=[1];p.a5NightMail={threads:[null,{id:3}],met:-1};p.a5Elope={mate:'gone',start:1,last:1,album:[]};p.a5ElopeAlbum='bad';});o.damaged=['nightstreet','club','dateshow','nightmail','elope'].map(id=>{open(id);return all('[data-more]').length>0;});
   seed();CountyChronicle.setAdults(e,false);N2Street.open(GameUI);o.noDoors=document.querySelectorAll('[data-night-door]').length;o.off=[A5NightStreet,A5NightClub,A5DateShow,A5NightMail,A5Elope].some(x=>x.available()||x.finish({step:'start'},['me']).ok);
   seed('club');press('open');return o;
  });
  for(const [k,v] of Object.entries(o.runs)){assert.equal(v[0],'',k+' '+v[0]);}
  const counts=Object.fromEntries(Object.entries(o.runs).map(([k,v])=>[k,v[1]]));
  assert.deepEqual(counts,{club:3,clubBad:0,clubRegular:1,clubFans:0,clubVip:0,clubRival:0,clubLevel:0,streetClub:0,streetSpend:1,streetRules:0,streetLot:0,show:2,showNo:0,mail:1,mailRules:0,elope:5,elopeMiss:0});delete o.runs;
  assert.deepEqual(o,{wide:[],gates:[false,false,false,false],unwilling:[false,0],rollback:[false,false,false,false,true],damaged:[true,true,true,true,true],off:false,noDoors:0});
  if(process.env.SHOT)for(const id of ['club','dateshow','nightmail','elope']){await page.evaluate(id=>{for(const x of GameEngine.state.members.slice(1,5))N2.recognize(x);if(id==='dateshow')A5DateShow.finish({step:'start'},['me']);M3Desk.open(id);document.querySelector('.a5-program').scrollIntoView();},id);await page.screenshot({path:process.env.SHOT+width+id+'.png'});if(id==='club')for(const v of ['night','people','shop']){await page.evaluate(v=>{const p=N2.profile('me');p.a5NightClub={fame:20,nights:4,rooms:['bar'],staff:{bar:'p2'},last:null,rival:0,regulars:{p0:{v:4,s:1,d:0},p5:{v:2,s:0,d:0}}};M3Desk.open('club');document.querySelector('[data-more-set=view][data-freeplay-pick='+v+']').click();if(v==='people')document.querySelector('[data-more=reg]').click();for(const t of document.querySelectorAll('.toast,#toast'))t.remove();},v);await page.locator('.a5-program').screenshot({path:process.env.SHOT+width+'-'+v+'.png'});}}
  // every scene: three replies, a valid best answer, no unknown placeholder left in the text
  const L=await page.evaluate(()=>{const L=A5ClubLife,ok=(replies,best)=>replies.length===3&&best>=0&&best<3,rows=[...L.STORIES.flatMap(s=>s.beats.map(b=>[b[1],b[2]])),...L.VIPS.map(v=>[v.replies,v.best]),...L.MOVES.map(m=>[m.replies,m.best])];
   return {bad:rows.filter(r=>!ok(...r)).length,beats:L.STORIES.every(s=>s.beats.length===3),marks:[...new Set(JSON.stringify(L).match(/\{[a-z]\}/g))].sort().join(''),size:[L.STORIES.length,L.VIPS.length,L.MOVES.length]};});
  assert.deepEqual(L,{bad:0,beats:true,marks:'{s}{v}{x}',size:[7,10,8]});
  if(process.env.SHOT){await page.evaluate(()=>{N2Street.open(GameUI);document.querySelector('[data-night-door]').scrollIntoView({block:'center'});});await page.screenshot({path:process.env.SHOT+width+'-street.png'});await page.evaluate(()=>document.querySelector('[data-night-door=wine]').click());await page.screenshot({path:process.env.SHOT+width+'-wine.png'});}
  assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS a5 programs: club, dating show, night mail and elopement with non-partners, consent, limits, money, rollback and damaged data');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
