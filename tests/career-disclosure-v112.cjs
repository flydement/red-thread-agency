'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}), errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9045',{waitUntil:'domcontentloaded'});
   const seed=await page.evaluate(()=>{
    const e=GameEngine;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    CountyChronicle.sandboxStory(e,'family');CountyChronicle.sandboxStory(e,'family');
    const [strict,easy]=e.state.marriages,local=GAME_CONFIG.SCENES.market.district;
    Object.assign(strict.female,{age:30,job:'失足妇女',district:local,name:'职业验收甲'});
    Object.assign(strict.male,{age:35,relationshipConcern:'strict',trust:88});
    Object.assign(easy.female,{age:30,job:'假货推销员',district:local,name:'主动告知乙'});
    Object.assign(easy.male,{age:35,relationshipConcern:'easy',trust:86});
    strict.satisfaction=90;strict.compatibility=86;easy.satisfaction=85;easy.compatibility=82;
    const newPerson=(gender,name,job,relationshipConcern)=>{
      const p=e.generateRandomCharacter('market',{gender,youngAdult:true,forceRandom:true});
      Object.assign(p,{age:31,name,job,relationshipConcern,gender,district:local,orientation:'hetero',status:'single',needsParentConfirm:false});
      return p;
    };
    const mf=newPerson('F','相亲对象甲','黑市掮客','auto'), mm=newPerson('M','相亲对象乙','教师','normal');
    const d1=newPerson('M','交往对象甲','地下赌场跑腿','auto'),d2=newPerson('F','交往对象乙','店员','normal');
    const dating={id:'dating_career_test',male:d1,female:d2,affection:90,compatibility:86};
    e.state.members.push(mm,mf);e.state.dating.push(dating);
    e.state.selectedMaleId=mm.id;e.state.selectedFemaleId=mf.id;
    e.state.currentScene='market';e.state.money=18000;e.saveGame();
    GameUI.matchboardFreePair=true;GameUI.setTab('matchboard');
    return {strict:strict.id,easy:easy.id,worker:strict.female.id,known:easy.female.id,spouse:strict.male.id, dating:dating.id, dateActor:d1.id,
      a:mf.id,b:mm.id,datesPeer:d2.id};
   });
   const board=page.locator('#pane-matchboard [data-career-disclosure]').filter({hasText:'相亲对象甲'});
   await board.locator('summary').click();
   await board.locator('[data-career-choice=hidden]').click();
   assert.match(await board.innerText(),/较高|更高/);
   const ifKnown=await page.evaluate(({a,b})=>{
     const e=GameEngine,d=CareerDisclosure,p=e.findCharacterTarget(a).char,q=e.findCharacterTarget(b).char;
     Math.random=()=>.99;
     const hidden=d.known(e,p,q).state;
     const open=d.set(e,a,b,'disclosed',()=>.99);
     return [hidden,open.ok,d.matchImpact(e,q,p),d.set(e,a,b,'hidden').ok];
   },seed);
   assert.ok(ifKnown[2]>0&&ifKnown[2]<12);assert.deepEqual([ifKnown[0],ifKnown[1],ifKnown[3]],['hidden',true,false]);
   const snapshots=await page.evaluate(({dating,dateActor,datesPeer,strict,easy,worker,known})=>{
    const e=GameEngine,d=CareerDisclosure,one=e.state.marriages.find(m=>m.id===strict),two=e.state.marriages.find(m=>m.id===easy);
    const open=e.state.dating.find(m=>m.id===dating);
    const date=d.set(e,dateActor,datesPeer,'disclosed',()=>.99);
    const voluntary=d.set(e,known,two.male.id,'disclosed',()=>0);
    GameUI.openCharacterProfileModal(one.female,{isMarried:true,marriageId:strict,role:'female'});
    return {date:date.ok,dateGood:open.affection,easy:voluntary.ok,easyScore:two.satisfaction,counts:CareerDisclosure.radioCases(e,GAME_CONFIG.SCENES.market.district).length};
   },seed);
   assert.deepEqual(snapshots,{date:true,dateGood:84,easy:true,easyScore:85,counts:0});
   const profile=page.locator('#modalSheet [data-career-disclosure]');
   await profile.locator('summary').click();
   await profile.locator('[data-career-choice=hidden]').click();
   assert.match(await profile.innerText(),/已设为暂不告知/);
   assert.equal(await profile.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await page.reload({waitUntil:'domcontentloaded'});
   const after=await page.evaluate(({strict,easy,worker,spouse})=>{
    const e=GameEngine,d=CareerDisclosure,m=e.state.marriages.find(m=>m.id===strict);
    const other=e.state.marriages.find(m=>m.id===easy);
    const initial=d.known(e,m.female,m.male).state;
    const seenByOther=d.known(e,m.female,other.male);
    const out=GossipRadio.broadcast(e,'market',()=>0);
    const repeated=GossipRadio.broadcast(e,'market',()=>0);
    return {initial,other:Boolean(seenByOther),msg:out.msg,pending:out.pending,
      money:e.state.money,still:e.state.marriages.includes(m),sat:m.satisfaction,
      easyScore:other.satisfaction,repeat:repeated.ok,cost:e.state.stats.totalExpense,
      refused:!MarriageReconciliation.resolve(e,strict,'paid',()=>0).ok};
   },seed);
   assert.match(after.msg,/职业验收甲.*失足妇女/);
   assert.deepEqual({...after,msg:''},{initial:'hidden',other:false,msg:'',pending:1,money:15000,still:true,
     sat:54,easyScore:85,repeat:false,cost:3000,refused:true});
   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS',width,height,'all stages, partner-only, old save reload, exact public exposure, easy/strict fallouts');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
