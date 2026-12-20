'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errs=[],assets=[],base=process.env.BASE_URL;
  p.on('pageerror',e=>errs.push(e.message));
  p.on('response',r=>{if(r.url().includes('/summer63-'))assets.push([r.url(),r.status()]);});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(base,{waitUntil:'domcontentloaded'});
  const out=await p.evaluate(({subset})=>{
   const e=GameEngine;e.enterSandbox('fresh');e.state.currentScene='police_compound';
   const s=PORTRAIT_SUMMER,keys=Object.keys(s),byRegion={};
   for(const id of keys){const m=s[id],key=m.region||'local';byRegion[key]=(byRegion[key]||0)+1;}
   const create=(i,patch={})=>({...e.generateRandomCharacter('teahouse',{gender:'F',forceRandom:true,youngAdult:true}),...patch,id:'char_'+(980000+i)});
   const pool=new Set(),shown=new Set(),before=new Set();
   const faces=[];
   for(let i=1;i<=13;i++){
    const c=create(i,{age:28,isForeign:false,preferredTemplateId:null,look:{}});
    const selected=PortraitEngine.rotateStreetPortrait(c,pool,shown);
    faces.push(selected);
    if(i<5)before.add(selected);
   }
   const next=new Set(),nextIds=[];
   for(let i=20;i<=23;i++)nextIds.push(PortraitEngine.rotateStreetPortrait(create(i,{age:28,isForeign:false,look:{}}),before,next));
   const requested=[
    ['jp','日本','东亚'],['kr','韩国','东亚'],['sea','泰国','东南亚'],
    ['west','法国','白人'],['africa','尼日利亚','黑人']
   ];
   const countries=requested.map(([region,nationality,ethnicityTag],i)=>{
    const c=create(200+i,{age:29,isForeign:true,nationality,ethnicityTag,preferredTemplateId:null,look:{}});
    const got=PortraitEngine.rotateStreetPortrait(c,new Set(),new Set());
    return [region,s[got]?.region||null,PortraitEngine.resolveLook(c).templateId===got];
   });
   const manual=create(400,{age:31,isForeign:false,look:{_manualLocked:true,_v2Resolved:true,templateId:'f_cool_teacher'}});
   const teen=create(401,{age:17,isForeign:false,look:{_v2Resolved:true,templateId:'f_cool_teacher'}});
   const known=create(402,{age:31,isForeign:false,look:{_v2Resolved:true,templateId:'f_refined_snob'}});
   const manualId=PortraitEngine.rotateStreetPortrait(manual,new Set(),new Set());
   const teenId=PortraitEngine.rotateStreetPortrait(teen,new Set(),new Set());
   const newRef=create(403,{age:29,isForeign:false,greeted:false,look:{_v2Resolved:true,templateId:'f_m363_reference_01'}});
   const oldId=PortraitEngine.resolveLook(known).templateId;
   e.state.usedHandcraftedIds=GAME_CONFIG.HANDCRAFTED_CHARACTERS.map(c=>c.id);
   e.state.sandboxSpawn={enabled:true,minAge:28,maxAge:28,femalePct:100};
   e.refreshSceneCandidates('police_compound');
   const first=e.state.sceneCandidates.police_compound.map(c=>c.look.templateId);
   e.refreshSceneCandidates('police_compound');
   const second=e.state.sceneCandidates.police_compound.map(c=>c.look.templateId);
   GameUI.openEncounter({type:'candidate',char:newRef,x:100,y:90});
   return {count:keys.length, female:keys.filter(id=>id.startsWith('f_')).length,byRegion,faces,unique:new Set(faces).size,nextUnique:nextIds.every(id=>!before.has(id)),countries,manualId,teenId,oldId,first,second};
  },{subset:Boolean(process.env.SUBSET)});
  assert.ok(out.count>=(process.env.SUBSET?49:100));
  assert.ok(out.female>=49);assert.equal(out.unique,13);assert.ok(out.nextUnique);
  assert.equal(out.oldId,'f_refined_snob');assert.equal(out.manualId,'f_cool_teacher');assert.ok(!out.teenId.includes('m363'));
  assert.equal(out.second.some(k=>out.first.includes(k)),false);
  if(!process.env.SUBSET){
   assert.ok(out.count-out.byRegion.local>=48);
   for(const [wanted,got,stable] of out.countries){assert.equal(wanted,got);assert.ok(stable);}
  }
  await p.waitForFunction(()=>{const i=document.querySelector('#encounterPortrait img');return i?.complete&&i.naturalWidth===360&&!i.dataset.portraitRequest&&i.src.startsWith('data:image/jpeg');});
  assert.ok(assets.some(([url,status])=>url.includes('reference')&&status===200));
  assert.ok(assets.every(([,s])=>s<400));
  if(width===390){
   await p.screenshot({path:'/tmp/m363-actual.png'});
   await p.goto(new URL('portraits-summer.html',base).href,{waitUntil:'domcontentloaded'});
   assert.equal(await p.locator('#grid figure').count(),out.count);
   await p.locator('[data-filter="f"]').click();
   assert.equal(await p.locator('#grid figure').count(),out.female);
   if(!process.env.SUBSET){await p.locator('[data-filter="intl"]').click();assert.equal(await p.locator('#grid figure').count(),out.count-out.byRegion.local);}
  }
  assert.deepEqual(errs,[]);console.log('PASS',width,height,out.count,'assets, age/profile retention, street rotation, foreign matching and rendered reference portrait');await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
