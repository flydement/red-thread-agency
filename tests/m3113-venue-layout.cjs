'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
 const p=await b.newPage({viewport:{width,height}});p.on('pageerror',e=>console.error(e));
 await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;padding:12px}</style><div id="modalSheet"></div>');
 await p.addStyleTag({path:path.join(__dirname,'../styles-m348-street.css')});
 await p.evaluate(()=>{
  const a={id:'a',age:28,name:'林晓薇'},b={id:'b',age:30,name:'陆振东'},p={a:{},b:{}};
  window.N2={actor:()=>a,lookup:id=>id===a.id?a:b,profile:id=>p[id],people:()=>[a,b],known:()=>true,playable:()=>true,isNearDeath:()=>false,rapport:()=>100,gainRapport:()=>4,save(){}};
  window.GameEngine={state:{day:2,period:0,currentScene:'mahjong',m354VenueInvites:[{from:'a',to:'b',scene:'mahjong',choice:0,day:2,status:'booked'}]}};
  window.CountyChronicle={data:()=>({adults:true})};window.HouseholdRelations={adults:()=>true};window.FamilyLife={related:()=>false};
  window.GAME_CONFIG={SCENES:{mahjong:{shortName:'麻将馆'}}}; // venue names come from GAME_CONFIG.SCENES since M3.113
  window.RelationshipOrientation={mutual:()=>true};
  window.M3StreetPlay={quote:()=>({energy:6,price:60})};
  window.ui={escapeAttr:s=>String(s).replaceAll("&","&amp;").replaceAll(String.fromCharCode(34),"&quot;"),openModal(s){document.getElementById('modalSheet').innerHTML=s;},renderAll(){},closeModal(){}};
 });
 await p.addScriptTag({path:path.join(__dirname,'../js/m3VenueInvites.js')});
 await p.evaluate(()=>{GameEngine.state.period=M3VenueInvites.venues.mahjong[1][1];M3VenueInvites.open(ui,()=>{});});
 const submit=p.getByRole('button',{name:'完成本次赴约'}),cancel=p.getByRole('button',{name:'取消预约'});
 assert(await submit.isDisabled());assert(await cancel.isEnabled());
 const [x,y]=await Promise.all([submit.boundingBox(),cancel.boundingBox()]);
 assert.equal(x.y,y.y);assert(Math.abs(x.width-y.width)<1);
 await p.locator('[name=consent]').first().check();assert(await submit.isDisabled());
 await p.locator('[name=consent]').last().check();assert(await submit.isEnabled());
 await submit.click();await p.waitForFunction(()=>GameEngine.state.m354VenueInvites[0].status==='met',null,{timeout:3000});
 assert.equal(await p.evaluate(()=>GameEngine.state.m354VenueInvites[0].status),'met');
 assert(await p.getByRole('button',{name:'到这里就好'}).isVisible());
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.close();console.log('PASS',width,height);
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
