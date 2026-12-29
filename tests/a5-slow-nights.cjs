'use strict';
// A5.179 oil, traffic lights, dice and seven letters: played by clicks, with consent, ages, refusals and rollback.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,700],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5FreeMore?.slow&&window.A5FreePlay);
  const o=await page.evaluate(()=>{
   const e=GameEngine,o={runs:{},wide:[]},S=A5FreeMore.slow,F=A5FreePlay,one=q=>document.querySelector('.a5-freeplay '+q),all=q=>[...document.querySelectorAll('.a5-freeplay '+q)];
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,job:'教师',orientation:'bisexual',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,anonymousPreference:true,n2TalkPreference:true});
   const seed=(more=()=>{})=>{
    e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);const me=mk('me','本人甲','M');
    s.members=[me];for(let i=0;i<4;i++)s.members.push(mk('p'+i,'友人'+i,i%2?'M':'F'));s.members.push({...mk('young','青年戊','F'),age:17});
    s.friends=[];s.marriages=[];s.privateCompanionThreads=[];s.neighborAffairs=[];s.day=40;s.period=2;N2.select(GameUI,'me');
    for(const x of s.members.slice(1)){N2.recognize(x);N2.gainRapport(x.id,50,{affection:false});}
    s.dating=[{id:'d1',male:me,female:s.members[1],affection:50,compatibility:80}];
    for(const x of s.members)delete N2.profile(x.id).health174; // each case starts healthy
    const p=N2.profile('me');p.energy=90;p.energyDay=40;p.personalBalance=5000;p.r4Housing88={home:'apartment',mode:'own',start:1,upgrades:{},lastRecovery:0};delete p.a5FreePlay;delete p.a5Trip;more(s,p);GameUI.closeModal?.();M3Desk.open('freeplay');
   };
   const rec=()=>N2.profile('me').a5FreePlay||{},count=()=>Number(M3Experience.count(e,'me')),ctx=()=>({day:e.state.day,a:N2.actor(),r:rec()}),love=()=>e.state.dating[0].affection;
   const play=id=>{if(!one('[data-freeplay-play]'))one('[data-freeplay-open]').click();return one('[data-freeplay-play="'+id+'"]');};
   const open=id=>{const x=play(id);if(x.disabled)throw Error(id+' 不能选 '+x.innerText);x.click();};
   const guests=(...ids)=>{for(const id of ids)all('[data-freeplay-guest]').find(x=>x.dataset.freeplayGuest===id).click();};
   const has=(key,v)=>all('[data-more='+key+']').some(x=>x.dataset.v===v&&!x.disabled);
   const press=(key,v)=>{const x=all('[data-more='+key+']').find(q=>v===undefined||q.dataset.v===v);if(!x)throw Error('没有 '+key+' '+v+'：'+one('')?.parentElement?.innerText);if(x.disabled)throw Error('不能点 '+x.innerText);x.click();const m=document.getElementById('m3Board');if(m.scrollWidth>m.clientWidth+2)o.wide.push(key+v);return one('[data-freeplay-msg]').innerText;};
   const set=(k,v)=>one('[data-more-set='+k+'][data-freeplay-pick='+v+']').click();
   const nextDay=(n=1)=>{const s=e.state;s.day+=n;s.period=2;const p=N2.profile('me');p.energy=60;p.energyDay=s.day;M3Desk.open('freeplay');};
   const run=(name,add,fn)=>{let error='',was=0;try{seed();was=count();fn();}catch(x){error=x.message;}o.runs[name]=[error,count()-was,add];};
   const need=(ok,why)=>{if(!ok)throw Error(why);};
   const until=ok=>{for(let i=0;i<80&&!ok();i++)nextDay();need(ok(),'没有等到合适的一天');};

   // oil
   const oil=(scent,good=true)=>{open('oil');set('scent',scent);guests('p0');press('start');for(const r of S.oilRounds(ctx(),'p0'))press('pick',good?r.best:['soft','firm','hold','ask'].find(k=>k!==r.best));};
   const fav=S.favorite('p0'),other=Object.keys(S.SCENTS).find(k=>k!==fav);
   run('oilStay',1,()=>{oil(fav);const m=press('end','stay');need(m.includes(A5FreeMore.night.scene(e.state.day,'oil',['p0'])),'没有夜色');need(rec().scents.p0===fav&&/最喜欢/.test(m),'没有记住香');nextDay();open('oil');guests('p0');need(/你记得/.test(one('').innerText),'没有提示记住的香');});
   run('oilSleep',0,()=>{oil(other);need(!press('end','sleep').includes(A5FreeMore.night.scene(e.state.day,'oil',['p0'])),'没留下也写了夜色');need(love()===52,'关系 '+love());need(!rec().scents.p0,'不该记住');need(F.finish('oil',['p0'],['me','p0'],{}).ok===false,'同一天又做');});
   run('oilCold',0,()=>{oil(other,false);need(!has('end','stay')&&!has('end','sleep'),'没放松也能留下');press('end','bye');});
   run('oilStop',0,()=>{open('oil');guests('p0');press('start');press('pick','soft');press('stop');need(!rec().oil,'停下不该算做过');});

   // traffic lights
   const lights=(role,picks)=>{open('signal');set('role',role);guests('p0');press('start');for(const k of picks)press('pick',k);};
   const signs=()=>S.signalRounds(ctx(),'p0').map(r=>r.best);
   run('signalStay',1,()=>{lights('lead',signs());press('end','stay');});
   run('signalHold',0,()=>{lights('lead',signs());press('end','hold');need(love()===52,'关系 '+love());});
   run('signalRed',0,()=>{
    until(()=>signs().includes('red'));const at=signs().indexOf('red'),picks=signs().slice(0,at).concat('green');lights('lead',picks);
    need(all('[data-more]').length===1&&has('end','bye'),'闯了红灯还能继续');const try2=end=>F.finish('signal',['p0'],['me','p0'],{role:'lead',picks,end}).ok;need(!try2('stay')&&!try2('hold'),'直接提交也不行');
    const was=love();press('end','bye');need(love()===was&&rec().signal===e.state.day,'闯红灯不加关系');});
   run('signalFollow',1,()=>{lights('follow',['green','yellow','green','yellow','green']);press('end','stay');});
   run('signalOwnRed',0,()=>{lights('follow',['green','red']);need(!has('end','stay'),'自己说停还能留下');need(!F.finish('signal',['p0'],['me','p0'],{role:'follow',picks:['green','red'],end:'stay'}).ok,'直接提交也不行');press('end','hold');});

   // dice
   const dice=(ids,good)=>{open('dice');guests(...ids);press('start');for(const r of S.diceRounds(ctx(),ids))press('pick',good?r.best:['full','soft','skip'].find(k=>k!==r.best));};
   run('diceGroup',3,()=>{dice(['p0','p1','p2'],true);press('end','stay');});
   run('diceCold',0,()=>{dice(['p1'],false);need(!has('end','stay'),'气氛不够也能留下');press('end','bye');});

   // seven letters
   const write=good=>{open('letters');const x=S.noteOf(ctx(),'p0');press('write',good?x.best:['tease','sweet','blank'].find(k=>k!==x.best));};
   run('lettersFull',1,()=>{for(let i=0;i<7;i++){if(i)nextDay();write(true);need(!all('[data-more=write]').length,'一晚写了两张');need(has('meet','hug')===i>=2,'见面时间不对 '+i);}
    need(rec().letters.heat===14&&rec().letters.nights===7,'心跳不对');nextDay();open('letters');need(!all('[data-more=write]').length,'第八张');const m=press('meet','close');need(/订成一本/.test(m)&&rec().letters===null&&rec().lettersTotal===1&&love()===58,'没有收尾 '+love());});
   run('lettersHug',0,()=>{for(let i=0;i<3;i++){if(i)nextDay();write(false);}need(!has('meet','close')&&!F.finish('letters',[],['me','p0'],{step:'meet',close:true}).ok,'心跳不够');press('meet','hug');need(love()===53,'关系 '+love());});
   run('lettersDrop',0,()=>{write(true);press('drop');need(rec().letters===null,'没有收起');});
   run('lettersRules',0,()=>{const f=x=>F.finish('letters',[],['me','p0'],x).ok;need(!f({step:'meet',close:false}),'没写就见面');e.state.period=0;need(!f({peer:'p0',tone:'sweet'}),'白天也能写');e.state.period=2;need(!F.finish('letters',[],['me','p1'],{peer:'p1',tone:'sweet'}).ok,'写给了别人');need(f({peer:'p0',tone:'sweet'})&&!f({peer:'p0',tone:'sweet'}),'一晚两张');nextDay(15);open('letters');need(!all('[data-more=meet],[data-more=drop]').length,'过期还在');});

   // safe word: only what both agreed to, and hearing the word always stops everything
   const all5=Object.keys(S.KINDS),yes=S.agreed(ctx(),'p0',all5),no=all5.filter(k=>!yes.includes(k)),mine=yes.slice(0,2),safeSigns=()=>S.safeRounds(ctx(),'p0',mine,'maple').map(r=>r.best);
   const safe=picks=>{open('safe');guests('p0');for(const k of mine)one('[data-more-mine='+k+']').click();press('start');for(const k of picks)press('pick',k);};
   need(mine.length===2,'需要两样都同意的');const care=S.care('','p0');
   run('safeStay',1,()=>{until(()=>!safeSigns().includes('stop'));safe(safeSigns());press('end','stay:'+care);});
   run('safeHeard',0,()=>{until(()=>safeSigns().includes('stop'));const i=safeSigns().indexOf('stop');safe(safeSigns().slice(0,i+1));need(!all('[data-more=end]').some(x=>x.dataset.v.startsWith('stay')),'停了还能留下');const was=love();press('end','rest:'+care);need(love()===was+3,'照顾没有算');});
   run('safeDeaf',0,()=>{until(()=>safeSigns().includes('stop'));const i=safeSigns().indexOf('stop'),picks=safeSigns().slice(0,i).concat('on');safe(picks);need(all('[data-more]').length===1,'没听见还能继续');for(const end of ['stay:hug','rest:hug'])need(!F.finish('safe',['p0'],['me','p0'],{kinds:mine,word:'maple',picks,end}).ok,'直接提交也不行');const was=love();press('end','bye');need(love()===was,'不该加关系');});
   o.limits=[no.every(k=>!S.safeRounds(ctx(),'p0',[k,...mine],'maple').some(r=>r.kind===k)),F.finish('safe',['p0'],['me','p0'],{kinds:['ice'],word:'maple',picks:['on'],end:'rest:hug'}).ok];

   // bath
   const bath=()=>{open('bath');guests('p0');press('start');};
   run('bathStay',1,()=>{bath();press('pick',String(S.warmth(ctx(),'p0')));press('end','stay');});
   run('bathCold',0,()=>{bath();const t=S.warmth(ctx(),'p0');for(const k of [0,1,2,3,4].filter(k=>k!==t).slice(0,3))press('pick',String(k));need(!has('end','stay')&&!has('end','wash'),'水凉了还能留下');need(!F.finish('bath',['p0'],['me','p0'],{picks:[t,t],end:'stay'}).ok,'伪造');press('end','bye');});
   seed((s,p)=>{delete p.r4Housing88;});o.noHome=F.finish('bath',['p0'],['me','p0'],{picks:[S.warmth(ctx(),'p0')],end:'stay'}).ok;

   // the room: things are paid for once, tastes are learned and remembered
   const R=A5FreeMore.nest,want=Object.fromEntries(Object.keys(R.SLOTS).map(s=>[s,R.taste('p0',s)])),price=s=>R.SLOTS[s].items[want[s]][1];
   const stock=()=>{let paid=0;for(const s in want)if(price(s)){open('room');press('buy',s+':'+want[s]);paid+=price(s);}return paid;},lay=()=>{open('room');for(const s in want)set(s,want[s]);guests('p0');press('start');};
   run('roomStay',1,()=>{const cash=N2.profile('me').personalBalance,paid=stock();need(cash-N2.profile('me').personalBalance===paid,'价钱不对');const s=Object.keys(want).find(price);if(s)need(!F.finish('room',[],['me'],{step:'buy',item:s+':'+want[s]}).ok,'买了两次');
    lay();press('end','stay');nextDay();open('room');guests('p0');need(/你记得/.test(one('').innerText),'没有记住喜好');});
   run('roomHold',0,()=>{stock();lay();press('end','hold');need(love()===54,'关系 '+love());});
   run('roomMiss',0,()=>{const bad=Object.fromEntries(Object.keys(want).map(s=>[s,Object.keys(R.SLOTS[s].items).find(k=>k!==want[s])]));N2.profile('me').a5FreePlay={roomOwned:Object.entries(bad).map(x=>x.join(':'))};M3Desk.open('freeplay');open('room');for(const s in bad)set(s,bad[s]);guests('p0');press('start');need(!has('end','stay')&&!has('end','hold'),'不合心意也能留下');press('end','bye');});
   seed((s,p)=>{p.personalBalance=10;});o.shop=[F.finish('room',[],['me'],{step:'buy',item:'light:candle'}).ok,F.finish('room',[],['me'],{step:'buy',item:'light:toString'}).ok,F.finish('room',['p0'],['me','p0'],{set:{light:'stars',sound:'jazz',cloth:'silk'},end:'stay'}).ok,N2.profile('me').personalBalance];

   // the letter box
   const boxOf=ids=>R.boxRounds(ctx(),ids),post=(ids,good)=>{open('box');guests(...ids);press('start');for(const r of boxOf(ids))press('pick',good?r.who:ids.find(x=>x!==r.who));};
   run('boxStay',3,()=>{post(['p0','p1','p2'],true);press('end',String(boxOf(['p0','p1','p2'])[1].want));});
   run('boxCold',0,()=>{const ids=['p0','p1'];post(ids,false);need(all('[data-more=end]').length===1,'没猜中也能挑');const rs=boxOf(ids);need(!F.finish('box',ids,['me',...ids],{picks:rs.map(r=>ids.find(x=>x!==r.who)),end:String(rs[0].want)}).ok,'伪造');press('end','bye');});
   seed();o.boxOne=F.finish('box',['p0'],['me','p0'],{picks:['p0','p0','p0'],end:'bye'}).ok;

   // night scenes: every slot filled, and they change from night to night
   const lines=Array.from({length:40},(_,i)=>[A5FreeMore.night.scene(i,'oil',['p0']),A5FreeMore.night.scene(i,'dice',['p0','p1'])]).flat();o.night=[lines.every(t=>!/[{}]|undefined/.test(t)),new Set(lines).size>40];

   // cards, close dance and holding back
   const H=A5FreeMore.heat,begin=id=>{open(id);guests('p0');press('start');},hands=()=>{const d=H.deck(ctx(),'p0');return [0,1,2,3,4].map(i=>d[i+1]>d[i]?'hi':'lo');};
   run('cardsStay',1,()=>{begin('cards');for(const k of hands())press('pick',k);press('end','stay');});
   run('cardsLose',0,()=>{begin('cards');for(const k of hands())press('pick',k==='hi'?'lo':'hi');need(!has('end','stay'),'全输还能留下');press('end','robe');need(love()===52,'关系 '+love());});
   const dance=good=>{begin('slowdance');for(const s of H.songs(ctx(),'p0')){need(!all('[data-more=pick]').length,'没看舞步就能跳');press('seen');for(const k of s)press('pick',good?k:k==='left'?'right':'left');}};
   run('danceStay',1,()=>{dance(true);press('end','stay');});
   run('danceMiss',0,()=>{dance(false);need(!has('end','stay'),'没跟上还能留下');press('end','sway');});
   const zone=()=>{const seek=p=>{const h=H.heatOf(ctx(),'p0',p).heat;if(h>=80&&h<100)return p;if(h>=100||p.length===6)return null;for(const k of Object.keys(H.MOVES)){const r=seek([...p,k]);if(r)return r;}return null;};return seek([]);};
   run('edgeStay',1,()=>{const p=zone();begin('edge');for(const k of p)press('pick',k);press('end','stay');});
   run('edgeTease',0,()=>{const p=zone();begin('edge');for(const k of p)press('pick',k);press('end','tease');need(love()===53,'关系 '+love());});
   run('edgeBurst',0,()=>{begin('edge');const p=[];while(H.heatOf(ctx(),'p0',p).heat<100){p.push('kiss');press('pick','kiss');}need(all('[data-more]').length===1,'过头还能继续');for(const end of ['stay','tease'])need(!F.finish('edge',['p0'],['me','p0'],{picks:p,end}).ok,'直接提交也不行');need(!F.finish('edge',['p0'],['me','p0'],{picks:[...p,'breathe'],end:'stay'}).ok,'过头之后不能降回来');press('end','bye');});
   seed();o.heat=[F.finish('cards',['p0'],['me'],{picks:hands(),end:'stay'}).ok,F.finish('cards',['young'],['me','young'],{picks:hands(),end:'stay'}).ok,F.finish('slowdance',['p0'],['me','p0'],{picks:['left'],end:'stay'}).ok,F.finish('edge',['p0'],['me','p0'],{picks:['toString'],end:'bye'}).ok];

   // hidden kiss, auction and matching pairs
   const T=A5FreeMore.tease,duo=['p0','p1'],spot=()=>T.hidden(ctx(),'p0'),raw=(id,ids,picks,end='stay')=>F.finish(id,ids,['me',...ids],{picks,end}).ok;
   run('trailStay',1,()=>{begin('trail');press('pick',String((spot()+1)%9));press('pick',String(spot()));press('end','stay');});
   run('trailSwap',0,()=>{begin('trail');press('pick',String(spot()));press('end','swap');need(love()===52,'关系 '+love());});
   run('trailMiss',0,()=>{const w=spot(),miss=[0,1,2,3,4,5].filter(k=>k!==w).slice(0,4);begin('trail');for(const k of miss)press('pick',String(k));need(all('[data-more]').length===1,'没找到还能留下');need(!raw('trail',['p0'],miss)&&!raw('trail',['p0'],[...miss,w])&&!raw('trail',['p0'],[w,(w+1)%9]),'伪造');press('end','bye');});
   const best=()=>T.lots(ctx(),duo).map(l=>l.bid>4?0:l.bid>2?4:2),bids=ks=>{open('auction');guests(...duo);press('start');for(const k of ks)press('pick',String(k));};
   run('auctionStay',2,()=>{bids(best());press('end','stay');});
   run('auctionLose',0,()=>{bids([0,0,0]);need(!has('end','stay'),'没拍到也能留下');need(!raw('auction',duo,[6,6,6])&&!raw('auction',duo,[99,99,99])&&!raw('auction',['p0'],best()),'超出筹码');press('end','bye');});
   const seek=()=>{const at={};T.board(ctx(),'p0').forEach((k,i)=>(at[k]||=[]).push(i));return Object.values(at).flat();};
   run('pairsStay',1,()=>{begin('pairs');for(const k of seek())press('pick',String(k));press('end','stay');});
   run('pairsMiss',0,()=>{const s=seek(),miss=Array.from({length:14},(_,i)=>i%2?s[2]:s[0]);begin('pairs');for(const k of miss)press('pick',String(k));need(!has('end','stay')&&!has('end','keep'),'没配上还能留下');need(!raw('pairs',['p0'],miss)&&!raw('pairs',['p0'],[s[0],s[0],s[2],s[2],s[4],s[4],s[6],s[6]])&&!raw('pairs',['p0'],s.slice(0,6)),'伪造');press('end','bye');});
   seed();o.tease=[F.finish('trail',['p0'],['me'],{picks:[spot()],end:'stay'}).ok,raw('trail',['young'],[T.hidden(ctx(),'young')]),F.finish('auction',duo,['me','p0'],{picks:best(),end:'stay'}).ok];

   // writing on the back, ten dark seconds and one candle
   const G=A5FreeMore.glow,words=()=>G.written(ctx(),'p0'),rawG=(id,ids,extra)=>F.finish(id,ids,['me',...ids],{end:'stay',...extra}).ok;
   run('backStay',1,()=>{begin('backnote');for(const w of words())press('pick',w.ch);press('end','stay');});
   run('backMiss',0,()=>{const miss=words().map(w=>w.options.find(k=>k!==w.ch));begin('backnote');for(const k of miss)press('pick',k);need(!has('end','stay')&&!rawG('backnote',['p0'],{picks:miss}),'没猜中还能留下');press('end','reply');need(love()===52,'关系 '+love());});
   const trio=['p0','p1','p2'],dark=()=>{open('blackout');guests(...trio);press('start');};
   run('darkStay',3,()=>{const {who,of}=G.room(ctx(),trio);need(new Set(Object.values(of).map(String)).size===3,'特征重复');dark();for(const id of trio)press('look','0:'+id);need(!all('[data-more=look]').length,'多看了一次');press('guess',who);press('end','stay');});
   run('darkMiss',0,()=>{const {who}=G.room(ctx(),trio),wrong=trio.find(x=>x!==who);dark();press('guess',wrong);need(all('[data-more]').length===1,'认错还能留下');need(!rawG('blackout',trio,{picks:[],guess:wrong})&&!rawG('blackout',trio,{picks:['9:p0'],guess:who})&&!rawG('blackout',trio,{picks:[],guess:'me'}),'伪造');press('end','bye');});
   const tries=ok=>{const p=G.plan(ctx(),'p0'),ks=Object.keys(p),goal=G.target(p),add=(s,k)=>s.reduce((n,x)=>n+p[x][k],0);for(let m=1;m<64;m++){const s=ks.filter((_,i)=>m>>i&1),t=add(s,'cost'),w=add(s,'warm');if(t<=10&&(ok?w>=goal&&s.every(k=>w-p[k].warm<goal):w<goal&&ks.every(k=>s.includes(k)||t+p[k].cost>10)))return s;}return null;};
   run('candleStay',1,()=>{begin('candle');for(const k of tries(true))press('pick',k);press('end','stay');});
   run('candleRelight',0,()=>{begin('candle');for(const k of tries(true))press('pick',k);press('end','relight');need(love()===52,'关系 '+love());});
   run('candleOut',0,()=>{until(()=>tries(false));const s=tries(false);begin('candle');for(const k of s)press('pick',k);need(!has('end','stay')&&!has('end','relight'),'灭了还能留下');need(!rawG('candle',['p0'],{picks:s})&&!rawG('candle',['p0'],{picks:Object.keys(G.plan(ctx(),'p0'))}),'伪造');press('end','bye');});
   o.reach=Array.from({length:60},(_,d)=>{const p=G.plan({...ctx(),day:d},'p0');return G.target(p)>0;}).every(Boolean);
   seed();o.glow=[F.finish('backnote',['p0'],['me'],{picks:words().map(w=>w.ch),end:'stay'}).ok,rawG('backnote',['young'],{picks:G.written(ctx(),'young').map(w=>w.ch)}),F.finish('blackout',trio,['me','p0','p1'],{picks:[],guess:G.room(ctx(),trio).who,end:'stay'}).ok];

   // new faces: met once, one chapter a day, then residents anyone can invite
   const C=A5FreeMore.cast,face=k=>e.state.members.filter(p=>p.nightCast===k),pickWho=k=>{open('cast');press('who',k);},chapter=(k,good)=>{pickWho(k);const r=rec().castBook[k],b=C.CAST[k].beats[r.step];press('talk',String(good?b[2]:(b[2]+1)%3));};
   run('castStay',1,()=>{const was=e.state.members.length;pickWho('singer');press('meet','singer');const p=face('singer')[0];need(e.state.members.length===was+1&&p.age>=24&&p.age<=36&&p.name==='沈夜阑'&&PrivateHistory.grown(p)&&N2.known(p.id),'人物不对');need(!F.finish('cast',[],['me'],{step:'meet',key:'singer'}).ok,'认识了两次');
    for(let i=0;i<3;i++){if(i)nextDay();chapter('singer',true);need(!all('[data-more=talk]').length,'一天两段');need(!F.finish('cast',[p.id],['me',p.id],{step:'talk',key:'singer',pick:0}).ok,'直接提交两段');}
    need(!F.finish('cast',[p.id],['me',p.id],{step:'end',key:'singer',how:'stay'}).ok,'当天就结局');nextDay();pickWho('singer');const m=press('end','stay');need(rec().castBook.singer.end==='stay'&&m.includes(C.CAST.singer.stay)&&m.includes(A5FreeMore.night.scene(e.state.day,'castEnd',[p.id])),'没有收尾');});
   run('castAgain',2,()=>{pickWho('rider');press('meet','rider');for(let i=0;i<3;i++){if(i)nextDay();chapter('rider',true);}nextDay();pickWho('rider');press('end','stay');const id=face('rider')[0].id;
    need(!F.finish('cast',[id],['me',id],{step:'end',key:'rider',how:'friend'}).ok,'一天见两次');nextDay();pickWho('rider');need(C.AFTER.rider.some(t=>one('').innerText.includes(t)),'没有后来的场面');const was=N2.rapport(id);press('end','friend');need(N2.rapport(id)>was&&rec().castBook.rider.end==='stay','关系没有加');nextDay();pickWho('rider');press('end','stay');});
   run('castFriend',0,()=>{pickWho('barman');press('meet','barman');for(let i=0;i<3;i++){if(i)nextDay();chapter('barman',false);}nextDay();pickWho('barman');need(!has('end','stay')&&!F.finish('cast',[face('barman')[0].id],['me',face('barman')[0].id],{step:'end',key:'barman',how:'stay'}).ok,'不熟也能留下');press('date');nextDay();pickWho('barman');press('date');nextDay();pickWho('barman');need(has('end','stay'),'约了两次还不行');press('end','friend');});
   run('castEveryone',0,()=>{for(const k in C.CAST){pickWho(k);press('meet',k);}need(Object.keys(C.CAST).every(k=>face(k).length===1&&face(k)[0].gender===C.CAST[k].gender),'人数不对');
    N2.select(GameUI,'p0');M3Desk.open('freeplay');need(F.finish('cast',[],['p0'],{step:'meet',key:'singer'}).ok&&face('singer').length===1,'换主角重复生成');N2.select(GameUI,'me');M3Desk.open('freeplay');open('evening');const box=one('[data-freeplay-find=guest]');box.value='裴砚';box.oninput();guests(face('inker')[0].id);press('start');need(/裴砚用指节/.test(one('').innerText),'没有自己的开场');});
   seed();{const w=e.writeLiveSave,n=e.state.members.length;e.writeLiveSave=()=>{throw Error('full');};const r=F.finish('cast',[],['me'],{step:'meet',key:'dancer'}).ok;e.writeLiveSave=w;o.castSafe=[r,e.state.members.length===n,!rec().castBook,F.finish('cast',[],['me'],{step:'meet',key:'toString'}).ok];}
   o.castText=Object.keys(C.CAST).length===14&&Object.keys(C.CAST).every(k=>C.AFTER[k]?.length===2)&&Object.values(C.CAST).every(x=>x.beats.length===3&&x.beats.every(b=>b[1].length===3&&[0,1,2].includes(b[2])));

   // the evening: a limit heard in act one binds act three
   const W=A5FreeMore.show,ev=(mood,good,third)=>{open('evening');set('mood',mood);guests('p0');press('start');const s=W.show(ctx(),'p0',mood);for(const a of s.acts)press('pick',good?a.best:['soft','tease','lead'].find(k=>k!==a.best));press('pick',s[third]||s.options.find(k=>k!==s.limit&&k!==s.like));return s;};
   for(const mood of ['slow','play','bold','rain','away','again','steal'])run('evening·'+mood,1,()=>{ev(mood,true,'like');press('end','stay');need(rec().eveningEnds.join()===mood,'收场不对');});
   run('eveningNear',1,()=>{ev('slow',true,'other');press('end','stay');need(rec().eveningEnds.join()==='near','收场不对');});
   run('eveningLimit',0,()=>{const s=ev('bold',true,'limit');need(all('[data-more]').length===1,'踩了界限还能继续');for(const end of ['stay','hold'])need(!F.finish('evening',['p0'],['me','p0'],{mood:'bold',picks:[s.acts[0].best,s.acts[1].best,s.limit],end}).ok,'直接提交也不行');const was=love();press('end','bye');need(love()===was&&!rec().eveningEnds,'不该加关系');});
   run('eveningMiss',0,()=>{ev('play',false,'like');need(!has('end','stay'),'不合拍还能留下');press('end','hold');need(love()===52,'关系 '+love());});
   seed();{const s=W.show(ctx(),'p0','slow'),picks=[...s.acts.map(a=>a.best),s.like];o.evening=[F.finish('evening',['p0'],['me'],{mood:'slow',picks,end:'stay'}).ok,F.finish('evening',['young'],['me','young'],{mood:'slow',picks,end:'stay'}).ok,F.finish('evening',['p0'],['me','p0'],{mood:'constructor',picks,end:'stay'}).ok,F.finish('evening',['p0'],['me','p0'],{mood:'slow',picks:picks.slice(0,2),end:'stay'}).ok];}

   // kiss code, reading fists and the secret vote
   const K=A5FreeMore.wit,rawK=(id,ids,picks,end='stay')=>F.finish(id,ids,['me',...ids],{picks,end}).ok,swap=a=>[a[1],a[0],a[2],a[3]];
   run('lockStay',1,()=>{const w=K.code(ctx(),'p0');begin('lock');for(const k of [...swap(w),...w])press('pick',k);press('end','stay');});
   run('lockMiss',0,()=>{const w=K.code(ctx(),'p0'),miss=Array.from({length:5},()=>swap(w)).flat();begin('lock');for(const k of miss)press('pick',k);need(all('[data-more]').length===1,'没打开还能留下');need(!rawK('lock',['p0'],miss)&&!rawK('lock',['p0'],w.slice(0,3))&&!rawK('lock',['p0'],[...w,...w])&&!rawK('lock',['p0'],[w[0],w[0],w[0],w[0]]),'伪造');press('end','bye');});
   const wins=()=>{const p=[];while(p.length<5)p.push(K.beat(K.fists(ctx(),'p0',p)[p.length]));return p;};
   run('fistStay',1,()=>{begin('fist');for(const k of wins())press('pick',k);const m=press('end','stay');need(/你看出来了/.test(m)&&rec().fistHabits.join()==='p0','没有记住习惯');nextDay();open('fist');guests('p0');need(/你记得/.test(one('').innerText),'没有提示');});
   run('fistLose',0,()=>{const p=[];while(p.length<5)p.push(K.beat(K.beat(K.fists(ctx(),'p0',p)[p.length])));begin('fist');for(const k of p)press('pick',k);need(!has('end','stay')&&!rawK('fist',['p0'],p),'全输还能留下');press('end','hug');need(love()===52&&!rec().fistHabits?.length,'关系 '+love());});
   run('voteStay',3,()=>{const vs=K.votes(ctx(),trio);need(vs.every(v=>{const n={};for(const x of Object.values(v.look))n[x]=(n[x]||0)+1;return Object.keys(n).every(x=>x===v.top||n[x]<n[v.top]);}),'票数不唯一');open('vote');guests(...trio);press('start');for(const v of vs)press('pick',v.top);press('end','stay');});
   run('voteMiss',0,()=>{const miss=K.votes(ctx(),duo).map(v=>['me',...duo].find(x=>x!==v.top));open('vote');guests(...duo);press('start');for(const k of miss)press('pick',k);need(all('[data-more]').length===1&&!rawK('vote',duo,miss)&&!rawK('vote',duo,['p5','p5','p5']),'没猜中还能留下');press('end','bye');});
   seed();o.wit=[F.finish('lock',['p0'],['me'],{picks:K.code(ctx(),'p0'),end:'stay'}).ok,rawK('lock',['young'],K.code(ctx(),'young')),F.finish('vote',duo,['me','p0'],{picks:K.votes(ctx(),duo).map(v=>v.top),end:'stay'}).ok];

   // rules hold when the page is skipped
   const oilOf=(id,who,extra={})=>F.finish('oil',[id],who,{scent:fav,picks:S.oilRounds(ctx(),id).map(r=>r.best),end:'stay',...extra}).ok,diceOf=(ids,who)=>F.finish('dice',ids,who,{picks:S.diceRounds(ctx(),ids).map(r=>r.best),end:'stay'}).ok;
   seed();o.consent=[oilOf('p0',['me']),diceOf(['p0','p1'],['me','p0'])];o.minor=[oilOf('young',['me','young']),diceOf(['p0','young'],['me','p0','young'])];
   seed(s=>{s.members[2].privateDailyIntimacyPreference=false;});o.unwilling=oilOf('p1',['me','p1']);
   seed(s=>{s.members[1].age=17;});o.minorMate=play('letters').disabled;
   seed();o.forged=[F.finish('oil',['p0'],['me','p0'],{scent:'x',picks:[],end:'stay'}).ok,F.finish('dice',['p0'],['me','p0'],{picks:['full','full','full','constructor'],end:'stay'}).ok,F.finish('signal',['p0'],['me','p0'],{role:'follow',picks:['green'],end:'stay'}).ok];
   const snap=()=>JSON.stringify([e.state.m36Experience,rec(),love()]),was=snap(),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};o.rollback=[oilOf('p0',['me','p0']),F.finish('letters',[],['me','p0'],{peer:'p0',tone:'sweet'}).ok,snap()===was];e.writeLiveSave=w;
   seed((s,p)=>{p.a5FreePlay={letters:{peer:'p0',from:'x',heat:99},scents:['bad'],oil:1};});open('letters');o.damaged=has('write','sweet');open('oil');
   o.scripts=Object.values(A5FreeMore.SCRIPTS).every(s=>s.beats.length===3&&s.beats.every(x=>x[1].length===3&&[0,1,2].includes(x[2])));
   // menu: every play sits in exactly one short group, and each tab shows its own list
   seed();if(!one('[data-freeplay-play]'))one('[data-freeplay-open]').click();
   const ids=all('[data-freeplay-play]').map(x=>x.dataset.freeplayPlay),want25=Object.keys(A5FreeMore.PLAYS),sizes=all('[data-freeplay-group]').map(g=>g.querySelectorAll('[data-freeplay-play]').length);
   o.menu=[want25.length===30&&want25.every(id=>ids.filter(x=>x===id).length===1),new Set(ids).size===ids.length,Math.max(...sizes)<=11];
   o.tabs=all('[data-freeplay-tab]').map((t,i)=>{one('[data-freeplay-tab="'+i+'"]').click();const open=all('[data-freeplay-group]').filter(g=>!g.hidden),m=document.getElementById('m3Board');if(m.scrollWidth>m.clientWidth+2)o.wide.push('tab'+i);return open.length===1&&open[0].dataset.freeplayGroup===String(i);});
   seed();open('oil');guests('p0');press('start');return o;
  });
  for(const [k,v] of Object.entries(o.runs)){assert.equal(v[0],'',k+' '+v[0]);assert.equal(v[1],v[2],k+' count');}
  assert.equal(Object.keys(o.runs).length,66);delete o.runs;
  assert.deepEqual(o,{wide:[],limits:[true,false],noHome:false,shop:[false,false,false,10],boxOne:false,night:[true,true],heat:[false,false,false,false],wit:[false,false,false],castSafe:[false,true,true,false],castText:true,evening:[false,false,false,false],tease:[false,false,false],menu:[true,true,true],tabs:[true,true,true,true,true,true],reach:true,glow:[false,false,false],consent:[false,false],minor:[false,false],unwilling:false,minorMate:true,forged:[false,false,false],rollback:[false,false,true],damaged:true,scripts:true});
  if(process.env.SHOT){await page.evaluate(()=>{const q=s=>document.querySelector('.a5-freeplay '+s);if(!q('[data-freeplay-tab]'))q('[data-freeplay-open]').click();q('[data-freeplay-tab="3"]').click();q('.a5-play-tabs').scrollIntoView();});await page.screenshot({path:process.env.SHOT+width+'menu.png'});}
  assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS a5 slow nights: oil, lights, dice, letters, safe word, bath, room, box, cards, dance, holding back, hidden kiss, auction, pairs, back writing, blackout, candle, new faces, the evening, kiss code, fists, votes, consent, ages, refusals, rollback and damaged data');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
