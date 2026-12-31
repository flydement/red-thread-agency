'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try {
    for(const [width,height] of [[320,760],[844,390],[1280,900]]){
      const p=await b.newPage({viewport:{width,height}}), errors=[];
      p.setDefaultTimeout(8500);
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**',r=>r.abort());
      await p.goto(process.env.BASE_URL||'http://127.0.0.1:9328',{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.N2&&GameUI?.world);
      const fixture=await p.evaluate(()=>{
        const e=GameEngine; const make=(name,g)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender:g,youngAdult:true}),{name,age:29,status:'single',patience:90,job:'教师',mainTrait:'stable',needsParentConfirm:false});
        const a=make('自立计划','F'), t=make('临江同行','M'), c=make('街坊','F');
        e.state.members=[a,t,c];e.state.day=1;e.state.money=8888;N2.select(GameUI,a.id);
        N2.setWalletMode(a.id,'shared');N2Work.work();
        return {a:a.id,t:t.id,c:c.id};
      });
      const button=p.locator('[data-m3-life-plan]');
      await button.click(); await p.locator('[data-m3-plan=career]').click();
      assert.match(await p.locator('#m3LifePlan').innerText(),/0 \/ 2/);
      assert(await p.locator('#m3PlanClaim').isDisabled());
      assert.equal(await p.evaluate(()=>M3LifePlan.start('town').ok),false);
      const doShift=async d=>{
        await p.evaluate(day=>{GameEngine.state.day=day;N2.save();},d);
        await p.locator('#m3PlanJump').click();
        await p.locator('#n2WorkShift').click();
        await p.locator('#n2WorkBack').click();
      };
      await doShift(2); assert.match(await p.locator('#m3LifePlan').innerText(),/1 \/ 2/);
      await doShift(3);
      const amounts=()=>p.evaluate(id=>[N2.balance(id,'personal'),GameEngine.state.money],fixture.a);
      const before=await amounts();
      await p.locator('#m3PlanClaim').click();assert.match(await p.locator('#m3PlanFeedback').innerText(),/准时到岗/);
      assert.deepEqual(await amounts(),[before[0]+120,before[1]]);
      assert.equal(await p.evaluate(()=>M3LifePlan.claim().ok),false);
      await p.reload({waitUntil:'domcontentloaded'});await button.click();
      // M3.109 (2b4b9d4): routes are cards inside a collapsed 查看路线 fold while the next period is locked.
      assert.equal(await p.locator('#m3LifePlan .m3109-plan-cards').isVisible(),false);
      await p.locator('#m3LifePlan .m3109-plan-fold > summary',{hasText:'查看路线'}).click();
      const careerCard=p.locator('#m3LifePlan .m3109-plan-card').filter({has:p.locator('h3',{hasText:'立足临江'})});
      assert.equal(await careerCard.locator('.m3109-plan-card-head span').innerText(),'1/3');
      await p.evaluate(({a,c})=>{
        N2.select(GameUI,c); if(M3LifePlan.view().tiers.career!==0)throw Error('Shared progress');
        N2.select(GameUI,a);GameEngine.state.day=8;N2.save();GameUI.renderAll();
      },fixture);
      await button.click();await p.locator('[data-m3-plan=town]').click();
      const help=()=>p.locator('[data-n2-local=help]').first().click();
      for(const id of ['park','market']){
        await p.evaluate(id=>{const out=N2Town.travel(id);if(!out.ok)throw Error(out.msg);N2Gossip.open(GameUI,N2Town.host().id);},id);
        await help();await p.locator('#n2GossipClose').click();
      }
      await button.click();await p.locator('#m3PlanClaim').click();
      assert.match(await p.locator('#m3PlanFeedback').innerText(),/街坊帮手/);
      await p.locator('#m3PlanClose').click();
      await p.evaluate(({a,t})=>{
        GameEngine.state.day=15;N2.save();GameUI.renderAll();N2.talk(N2.lookup(t));
        GameEngine.state.n2Outings=[];N2.save();
      },fixture);
      await button.click();await p.locator('[data-m3-plan=social]').click();
      const id=await p.evaluate(({a,t})=>{
        const out=N2Life.send(t,'park',GameEngine.state.day);
        if(!out.ok)throw Error(out.msg);
        const r=GameEngine.state.n2Outings.at(-1);
        // M3.195 (163544b): attendance is only recorded on site, so stand at the outing's scene first.
        GameEngine.state.currentScene=N2Moments.scripts[r.place].scene;
        N2.select(GameUI,t);
        for(const kind of ['accept','attend']){const decision=N2Life.decide(r.id,kind);if(!decision.ok)throw Error(decision.msg);}
        N2.select(GameUI,a);return r.id;
      },fixture);
      await button.click();assert(await p.locator('#m3PlanClaim').isDisabled());
      await p.evaluate(id=>{const out=N2Life.decide(id,'attend');if(!out.ok)throw Error(out.msg);GameUI.closeModal();GameUI.renderAll();},id);
      await button.click();await p.locator('#m3PlanClaim').click();
      assert.match(await p.locator('#m3PlanFeedback').innerText(),/相约出门/);
      assert(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      assert.deepEqual(errors,[]);
      await p.close();console.log('PASS',width,height,'three real activity chains, actor scope, wallet separation, progression and reload');
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
