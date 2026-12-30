'use strict';
// A5.197 午夜电台、夜色写真、午夜放映室：规则、收集、确认、年龄门槛、原子回滚、损坏存档和窄屏。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,700],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5Radio&&window.A5PortraitNight&&window.A5Film&&window.A5NightBook);
  const o=await page.evaluate(()=>{
   const e=GameEngine,o={runs:{},wide:[]},one=q=>document.querySelector('.a5-program '+q),all=q=>[...document.querySelectorAll('.a5-program '+q)],need=(ok,why)=>{if(!ok)throw Error(why);};
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,job:'教师',orientation:'bisexual',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,anonymousPreference:true,n2TalkPreference:true});
   let at='';const open=id=>{at=id;M3Desk.open(id);need(one('[data-freeplay-msg]'),id+' 没有打开');const box=document.getElementById('m3Board');if(box&&box.scrollWidth>box.clientWidth+2)o.wide.push(id);};
   const seed=(id)=>{e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);s.members=[mk('me','本人甲','M')];for(let i=0;i<8;i++)s.members.push(mk('p'+i,'友人'+i,i%2?'M':'F'));s.members.push({...mk('young','青年戊','F'),age:17});
    s.friends=[];s.marriages=[];s.dating=[];s.privateCompanionThreads=[];s.neighborAffairs=[];s.day=40;s.period=2;N2.select(GameUI,'me');if(s.n2)s.n2.rapport={};for(const x of s.members)delete N2.profile(x.id).health174;
    const p=N2.profile('me');for(const k of ['a5FreePlay','a5Radio','a5PortraitNight','a5Film','a5NightBook'])delete p[k];p.energy=90;p.energyDay=40;p.personalBalance=50000;GameUI.closeModal?.();if(id)open(id);};
   const P=()=>N2.profile('me'),know=n=>{for(let i=0;i<n;i++){const x=e.state.members[i+1];N2.recognize(x);N2.gainRapport(x.id,30,{affection:false});}};
   const btns=key=>all('[data-more='+key+']'),has=(key,v)=>btns(key).some(x=>(v===undefined||x.dataset.v===String(v))&&!x.disabled);
   const press=(key,v)=>{const x=btns(key).find(q=>v===undefined||q.dataset.v===String(v));if(!x||x.disabled)throw Error('不能点 '+key+' '+v+'：'+document.querySelector('.a5-program')?.innerText.slice(0,200));x.click();const m=document.getElementById('m3Board');if(m&&m.scrollWidth>m.clientWidth+2)o.wide.push(at+key);return one('[data-freeplay-msg]').innerText;};
   const next=()=>{e.state.day++;e.state.period=2;const p=P();p.energy=90;p.energyDay=e.state.day;open(at);};
   const combos=()=>[0,1,2].flatMap(a=>[0,1,2].flatMap(b=>[0,1,2].map(c=>[a,b,c])));
   const winning=fn=>combos().find(p=>fn(p).hits===3);
   const run=(name,fn)=>{try{seed();fn();o.runs[name]='';}catch(x){o.runs[name]=x.message;}};

   run('radio',()=>{know(4);open('radio');press('go','p0');const win=winning(p=>A5Radio.plan('p0',p));need(win,'电台没有全合拍');for(const n of win)press('tone',n);press('end');
    need(P().a5Radio.last.hits===3&&P().a5Radio.seen.length===3&&P().a5Radio.fans===40,'电台结算');
    need(!A5Radio.finish({step:'show',who:'p0',picks:win},['me','p0']).ok,'一天两档');
    need(!A5Radio.finish({step:'show',who:'young',picks:win},['me','young']).ok,'未成年嘉宾');
    need(!A5Radio.finish({step:'show',who:'p0',picks:win},['me']).ok,'没有嘉宾确认');
    press('stay','p0');need(P().a5FreePlay.intimateDay===e.state.day&&P().a5Radio.last.done,'下播收尾');
    need(!A5Radio.finish({step:'after',who:'p0',how:'stay'},['me','p0']).ok,'下播两次');});
   run('radioDay',()=>{know(2);e.state.period=0;open('radio');need(!btns('go').length,'白天开播');need(!A5Radio.finish({step:'show',who:'p0',picks:[0,0,0]},['me','p0']).ok,'白天直接结算');});
   run('portrait',()=>{know(4);next();open('portrait');press('go','p1');const win=winning(p=>A5PortraitNight.plan('p1',p));need(win,'写真没有全合拍');for(const n of win)press('shot',n);const cash=P().personalBalance;press('end');
    need(P().personalBalance===cash-260&&P().a5PortraitNight.last.hits===3&&P().a5PortraitNight.seen.length===3&&P().a5PortraitNight.albums===1,'写真结算');
    need(!A5PortraitNight.finish({step:'show',who:'p1',picks:win},['me','p1']).ok,'一天两辑');
    need(!A5PortraitNight.finish({step:'show',who:'young',picks:win},['me','young']).ok,'未成年入镜');
    press('frame','p1');need(P().a5PortraitNight.last.done,'写真收尾');});
   run('portraitPoor',()=>{know(2);next();P().personalBalance=0;open('portrait');need(!has('go','p0'),'没钱也能拍');const win=winning(p=>A5PortraitNight.plan('p0',p));need(!A5PortraitNight.finish({step:'show',who:'p0',picks:win},['me','p0']).ok,'没钱直接结算');});
   run('film',()=>{know(4);next();open('film');press('film',0);for(const id of ['p0','p1'])one('[data-more-mine='+id+']').click();press('go');const win=winning(p=>A5Film.plan(['p0','p1'],0,p));need(win,'放映室没有全合拍');for(const n of win)press('pick',n);const cash=P().personalBalance;press('end');
    need(P().personalBalance===cash-120&&P().a5Film.last.hits===3&&P().a5Film.seen.join()=== '0'&&P().a5Film.nights===1,'放映室结算');
    need(!A5Film.finish({step:'show',ids:['p0','p1'],film:0,picks:win},['me','p0','p1']).ok,'一天两场');
    need(!A5Film.finish({step:'show',ids:['p0'],film:0,picks:win},['me','p0']).ok,'一人开场');
    need(!A5Film.finish({step:'show',ids:['p0','young'],film:0,picks:win},['me','p0','young']).ok,'未成年观众');
    press('walk','p0');need(P().a5Film.last.done,'散场收尾');});
   run('nightbook',()=>{know(3);const p=P();p.a5Radio={day:1,seen:[0,1,2,3,4,5,6,7,8],fans:0,last:null};p.a5PortraitNight={day:1,seen:[0,1,2,3,4,5,6,7,8],albums:3,last:null};p.a5Film={day:1,seen:[0,1,2,3,4,5],nights:6,last:null};open('nightbook');const rows=A5NightBook.read();
    need(rows.length===14,'图鉴项数 '+rows.length);need(rows.find(x=>x.go==='radio').n===9&&rows.find(x=>x.go==='portrait').n===9&&rows.find(x=>x.go==='film').n===6,'新收集没有读到');need(rows.reduce((s,x)=>s+x.stars,0)===9,'新星星数');press('go','film');need(document.querySelector('[data-program=film]'),'图鉴跳转');});
   run('damaged',()=>{know(3);const p=P();p.a5Radio={day:'x',seen:'bad',fans:-1,last:5};p.a5PortraitNight={day:'x',seen:[99,'x'],albums:-1,last:null};p.a5Film={day:'x',seen:'bad',nights:-1,last:{day:'x'}};for(const id of ['radio','portrait','film','nightbook']){open(id);need(all('[data-more]').length>0,id+' 损坏存档打不开');}need(A5NightBook.read().every(x=>Number.isFinite(x.stars)&&x.stars>=0),'图鉴损坏数据');});
   run('gates',()=>{seed();CountyChronicle.setAdults(e,false);for(const m of [A5Radio,A5PortraitNight,A5Film])need(!m.available()&&!m.finish({step:'start'},['me']).ok,'关闭成人剧情仍可用');});
   return o;
  });
  for(const [k,v] of Object.entries(o.runs))assert.equal(v,'',k+' '+v);
  assert.deepEqual(o.wide,[]);assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS a5 adult modules: radio, portrait night and film, consent, age gates, money, collection, rollback and mobile');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});