'use strict';
// Every free-play loop must be finishable by clicking the page, not only through the API.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5FreePlay&&window.N2);
  const o=await page.evaluate(()=>{
   const e=GameEngine,o={runs:{}},one=q=>document.querySelector('.a5-freeplay '+q),all=q=>[...document.querySelectorAll('.a5-freeplay '+q)];
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,job:'教师',orientation:'bisexual',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,anonymousPreference:true,n2TalkPreference:true});
   const count=()=>Number(M3Experience.count(e,'me'));
   const seed=(more=()=>{})=>{
    e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);
    const me=mk('me','本人甲','M');s.members=[me];for(let i=0;i<12;i++)s.members.push(mk('p'+i,'友人'+i,i%2?'M':'F'));
    const young=mk('young','青年戊','F');young.age=19;s.members.push(young);
    s.friends=[];s.dating=[];s.marriages=[];s.day=40;s.period=2;s.currentScene='nightclub';N2.select(GameUI,'me');
    for(const x of s.members.slice(1)){N2.recognize(x);N2.gainRapport(x.id,50,{affection:false});}
    const p=N2.profile('me');p.energy=90;p.energyDay=40;p.personalBalance=5000;p.r4Housing88={home:'apartment',mode:'own',start:1,upgrades:{},lastRecovery:0};
    s.dating=[{id:'d1',male:me,female:s.members[1],affection:70,compatibility:80}];
    s.privateCompanionThreads=[{id:'t1',participantIds:['me','p2'],affinity:70}];
    s.neighborAffairs=[{id:'n1',participantIds:['me','p3'],status:'secret',affection:80},{id:'n2',participantIds:['me','p4'],status:'secret',affection:80}];
    p.a5Gather={day:39,stayIds:['p5'],stays:1,total:1};p.a5FreePlay={lastCrew:['me','p6']};more(s,p);
    GameUI.closeModal?.();M3Desk.open('freeplay');
   };
   const msg=()=>one('[data-freeplay-msg]').innerText;
   const open=id=>{const x=one('[data-freeplay-play]');if([...x.options].find(v=>v.value===id).disabled)throw Error(id+' 不能选');x.value=id;x.onchange();};
   const guests=n=>{for(let i=0;i<n;i++)all('[data-freeplay-guest]')[i].click();};
   const act=text=>{const list=all('[data-freeplay-go]'),x=list.find(v=>v.innerText.includes(text));if(!x)throw Error('没有按钮 '+text+'：'+list.map(v=>v.innerText));if(x.disabled)throw Error('不能点 '+x.innerText);x.click();return msg();};
   const again=()=>one('[data-freeplay-reconfirm]').click();
   const nextDay=()=>{const s=e.state;s.day++;const p=N2.profile('me');p.energy=90;p.energyDay=s.day;M3Desk.open('freeplay');};
   const run=(name,fn,add=1)=>{const before=count();let error='';try{fn();}catch(x){error=x.message;}o.runs[name]=[error,count()-before,add,error?'':msg()];};
   // 直接结算
   for(const [id,n,text] of [['night',1,'请每个人确认'],['theatre',2,'开场'],['companion',1,'引荐'],['tea',0,'各自确认'],['morning',0,'再确认一次'],['move',0,'换到家里']]){seed();run(id,()=>{open(id);guests(n);act(text);});}
   seed();run('morningTea',()=>{open('morning');act('喝杯茶');},0);
   seed((s,p)=>{p.a5Trip={to:'sea',from:40,back:43,mate:'p0',log:[],night:0};});run('trip',()=>{open('trip');guests(1);act('第三人');});
   seed();run('seatJoin',()=>{open('night');guests(1);const x=one('[data-freeplay-seat]');x.value='join';x.onchange();act('请每个人确认');o.crew=N2.profile('me').a5FreePlay.lastCrew.length;});
   seed();run('anon',()=>{open('anon');guests(2);act('坐下聊聊');one('[data-freeplay-tick]').click();act('升级');});
   seed();run('street',()=>{open('street');guests(2);act('记下这一街');});
   seed();run('late',()=>{open('late');guests(2);act('发出邀请');nextDay();open('late');one('[data-freeplay-tick]').click();act('记下今天到的人');act('只和已到的人');});
   // 会被打断的玩法，每个收场都走一遍
   const held={doorbell:[['访客加入',1],['今晚结束',0]],walls:[['一起参加',1],['今晚结束',0]],checkout:[['加时',1],['散场',0]],rainstay:[['留下过夜',1],['等雨停',0]],phonecall:[['先接电话',1],['稍后回',1],['今晚结束',0]],rewrite:[['加一位',1],['换到家里',1],['维持原样',1],['散场',0]],watchturn:[['伴侣加入',1],['继续旁观',1],['今晚停止',0]],exseat:[['旧人留下',1],['旧人离开',1]],restart:[['散场',0]]};
   for(const [id,ends] of Object.entries(held))for(const [text,add] of ends){seed();run(id+'·'+text,()=>{
    open(id);guests(id==='restart'?2:1);act('开始');
    if(!all('[data-freeplay-go]').every(x=>x.disabled))throw Error('没有要求重新确认');
    again();act(text);},add);}
   seed();run('expose',()=>{open('expose');act('坦白');o.exposed=e.state.neighborAffairs[0].status;},0);
   seed();run('restartLater',()=>{open('restart');guests(2);act('开始');again();act('另约明天');nextDay();open('restart');act('赴约');});
   seed();run('restartDrop',()=>{open('restart');guests(2);act('开始');again();act('另约明天');nextDay();open('restart');act('取消另约');o.dropped=N2.profile('me').a5FreePlay.restartWait;},0);
   seed();run('clash',()=>{open('clash');guests(1);act('开始');act('改到明天');nextDay();open('clash');act('赴约');},2);
   seed();run('clashThere',()=>{open('clash');guests(1);act('开始');all('[data-freeplay-go]')[2].click();});
   // 真实原因要告诉玩家，且不扣钱
   seed();open('checkout');guests(1);act('开始');again();N2.setEnergy('me',1);const cash=N2.profile('me').personalBalance;o.tired=[act('加时'),N2.profile('me').personalBalance===cash];
   seed();open('checkout');guests(1);act('开始');again();act('加时');o.fee=N2.profile('me').personalBalance;o.ledger=N2.profile('me').r4Wallet81?.rows?.[0]?.kind;
   seed();open('night');const ids=()=>all('[data-freeplay-guest]').map(x=>x.dataset.freeplayGuest);o.names=ids();one('[data-freeplay-page="1"]').click();o.names.push(...ids());
   o.faces=all('[data-freeplay-guest]').every(x=>x.parentElement.querySelector('.a5-face').innerHTML);
   one('[data-freeplay-page="0"]').click();guests(4);o.full=all('[data-freeplay-guest]').filter(x=>!x.checked).every(x=>x.disabled);
   return o;
  });
  for(const [k,v] of Object.entries(o.runs)){assert.equal(v[0],'',k+' '+v[0]);assert.equal(v[1],v[2],k+' '+v[3]);}
  assert.equal(o.crew,3);assert.equal(o.exposed,'exposed');assert.equal(o.dropped,null);
  assert.match(o.tired[0],/精力/);assert.equal(o.tired[1],true);assert.equal(o.fee,4920);assert.equal(o.ledger,'gather');
  assert.equal(o.names.includes('young'),false);assert.equal(o.names.includes('p0'),false);assert.equal(o.names.length,11);assert.equal(o.full,true);assert.equal(o.faces,true);
  assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS free play UI: every loop and ending by clicks, reasons, wallet note, gates and layout');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
