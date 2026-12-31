'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try {
    for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
      const p=await b.newPage({viewport:{width,height}}), errors=[];
      p.on('pageerror',err=>errors.push(err.message));
      await p.route('https://fonts.googleapis.com/**',r=>r.abort());
      await p.goto(process.env.BASE_URL||'http://127.0.0.1:9300',{waitUntil:'domcontentloaded'});
      const f=await p.evaluate(()=>{
        const e=GameEngine; e.enterSandbox('fresh'); CountyChronicle.setAdults(e,false);CountyChronicle.sandboxStory(e,'family');
        CountyChronicle.setAdults(e,true);if(!e.state.marriages.length)CountyChronicle.sandboxStory(e,'family');
        CountyChronicle.setAdults(e,false);
        const m=e.state.marriages[0];m.male.age=m.female.age=31;
        m.satisfaction=65;m.compatibility=65;m.male.trust=m.female.trust=60;m.female.relationshipConcern='easy';
        const t=Object.assign(e.generateRandomCharacter('park',{gender:'F',youngAdult:true,forceRandom:true}),{name:'未公开测试人物',age:30});
        m.outsideRelations=[{id:'m3_outside',lead:'male',person:t,state:'hidden',privateInvite:true,consent:{lead:true,third:true,partner:null},decisions:[]}];
        const n=Object.assign(e.generateRandomCharacter('park',{gender:'F',youngAdult:true,forceRandom:true}),{name:'友邻测试人物',age:30,status:'single'});
        e.state.members.push(n);
        e.state.neighborAffairs=[{id:'m3_neighbor',participantIds:[m.male.id,n.id],status:'secret',affection:75,originals:[{id:m.male.id,spouseId:m.female.id,marriageId:m.id}]}];
        e.state.money=30000;N2.select(GameUI,m.male.id);
        N2.setWalletMode(m.male.id,'shared');N2.profile(m.male.id).personalBalance=9999;N2.save();GameUI.renderAll();
        return {id:m.id,a:m.male.id,c:m.female.id};
      });
      const ui=p.locator('#m3Marriage'),open=()=>p.locator('[data-m3-marriage]').click();
      const state=()=>p.evaluate(({a,id})=>{
        const m=GameEngine.state.marriages.find(x=>x.id===id);
        return {agency:GameEngine.state.money,mine:N2.balance(a,'personal'),sat:m?.satisfaction,step:m?.m3Repair?.step,exposure:Boolean(m?.exposureChoice),ended:GameEngine.state.neighborAffairs[0].status};
      },f);
      await open();await ui.locator('#m3MarriageEnable').click();
      assert.match(await ui.innerText(),/2 条待告知/);
      // M3.122 (0fcc869): disclosures are ticked individually; the buttons stay disabled until one is chosen.
      const pickFirst=()=>ui.locator('[data-m3122-incident]').first().check();
      await pickFirst();await ui.locator('[data-m3-confess=paid]').click();
      // A failed disclosure is now reported next to the selection (#m3122Selection) instead of the panel header.
      assert.match(await ui.locator('#m3122Selection').innerText(),/个人钱包不足.*未告知，也未扣费/);
      assert.equal((await state()).agency,30000);assert.equal((await state()).mine,9999);
      await p.evaluate(a=>{N2.profile(a).personalBalance=24000;},f.a);
      await pickFirst();await ui.locator('[data-m3-confess=paid]').click();
      assert.match(await ui.locator('#m3MarriageFeedback').innerText(),/毫不介意/);
      assert.equal((await state()).mine,14000);assert.equal((await state()).agency,30000);
      await ui.locator('[data-m3-end-affair]').click();await ui.locator('#m3EndNow').click();
      assert.equal((await state()).ended,'ended');
      assert.match(await ui.innerText(),/1 条待告知/);
      await pickFirst();await ui.locator('[data-m3-confess=plain]').click();
      assert.match(await ui.locator('#m341Confession > summary').innerText(),/暂无待告知/);
      await ui.locator('#m3RepairStart').click();await ui.locator('#m3RepairStep').click();
      assert(await ui.locator('#m3RepairStep').isDisabled());
      await p.evaluate(()=>{GameEngine.state.day+=1;N2.save();});
      await p.reload({waitUntil:'domcontentloaded'});await open();
      await ui.locator('#m3RepairHelp').click();assert.equal((await state()).mine,13740);
      await p.evaluate(()=>{GameEngine.state.day+=1;N2.save();});
      await p.reload({waitUntil:'domcontentloaded'});await open();
      await ui.locator('#m3RepairStep').click();assert.equal((await state()).step,3);
      assert.equal((await state()).sat,76);
      await p.evaluate(({id,c})=>{
        const e=GameEngine,m=e.state.marriages.find(x=>x.id===id);m.female.relationshipConcern='strong';
        MarriageReconciliation.request(e,m,m.female,{kind:'neighbor'});
        N2.select(GameUI,c);
      },f);
      await open();assert.equal(await ui.locator('[data-m3-crisis=paid]').count(),0);
      await ui.locator('[data-m3-crisis=divorce]').click();await ui.locator('#m3DivorceCancel').click();
      assert.equal((await state()).exposure,true);
      await p.evaluate(a=>{N2.select(GameUI,a);Math.random=()=>0;},f.a);
      await open();await ui.locator('[data-m3-crisis=paid]').click();
      const result=await state();assert.equal(result.exposure,false);assert.equal(result.sat,44);assert.equal(result.mine,3740);assert.equal(result.agency,30000);
      assert(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
      assert.deepEqual(errors,[]);await p.close();
      console.log('PASS',width,height,'private disclosure, end affair, three-step recovery, protected choice and wallet');
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
