'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9046',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0],create=(name,gender,orientation,extra={})=>{
      const x=Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
        {name,gender,orientation,age:30,status:'single',needsParentConfirm:false,exes:[],...extra});
      e.state.members.push(x);return x;
    };
    m.male.age=m.female.age=30;
    const a=create('上板女会员','F','hetero',{exes:[{id:'not-related',name:'旧对象'}]}),
      b=create('上板男会员','M','hetero'),c=create('仅同性女会员','F','same_sex'),
      d=create('隐藏第三者','F','hetero'),e1=create('未成年人物','M','hetero',{age:17});
    m.outsideRelations=[{id:'pi_hidden',person:d,lead:'male',state:'hidden'}];
    GameUI.matchboardNoExOnly=true;
    return {a:a.id,b:b.id,c:c.id,d:d.id,e:e1.id,married:m.female.id,mid:m.id};
   });
   const profile=async(id,opts={})=>p.evaluate(({id,opts})=>{
     const x=GameEngine.findCharacterTarget(id,opts);
     GameUI.openCharacterProfileModal(x.char,opts);
   },{id,opts});
   const btn=p.locator('#btnProfilePinMatchboard');
   await profile(seed.a);
   assert.equal(await p.locator('.profile-footer-actions').locator('#btnProfilePinMatchboard').count(),1);
   await btn.click();
   assert.equal(await p.locator('#pane-matchboard').isVisible(),true);
   assert.equal(await p.locator('#selectFemalePin').inputValue(),seed.a);
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   assert.equal(await p.evaluate(()=>GameUI.matchboardNoExOnly),false);
   await profile(seed.b);
   await btn.click();
   assert.equal(await p.locator('#selectMalePin').inputValue(),seed.b);
   await profile(seed.c);
   await btn.click();
   assert.equal(await p.evaluate(()=>GameEngine.state.selectedMaleId),seed.c);
   for(const [id,opts] of [[seed.d,{}],[seed.e,{}],[seed.married,{isMarried:true,marriageId:seed.mid,role:'female'}]]){
     await profile(id,opts);
     assert.equal(await btn.count(),0);
     await p.locator('#btnCloseProfile').click();
   }
   await profile(seed.b);
   await p.evaluate(id=>{GameEngine.findCharacterTarget(id).char.status='dating';},seed.b);
   await btn.click();
   assert.equal(await p.locator('#modalOverlay').isVisible(),true,'stale shortcut must not move ineligible member');
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'pin female/male/same-sex, existing filters, excludes third parties and stale profile');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
