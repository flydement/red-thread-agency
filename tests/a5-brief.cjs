'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN});
  const url=process.env.BASE_URL||'http://127.0.0.1:8768/';
  try{
    for(const [width,height] of [[320,760],[390,844],[1280,860]]){
      const p=await b.newPage({viewport:{width,height}}),errors=[];
      p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8500);
      await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
      await p.goto(url);await p.waitForFunction(()=>window.GameUI?.world);
      const $=s=>p.locator(s);
      const seed=await p.evaluate(()=>{
        const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
        CountyChronicle.sandboxStory(e,'family');
        const s=e.state,m=s.marriages[0];m.spousePatience={male:24,female:39};
        const make=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),
          id,gender,age:28,status:'single',job:'营业员',patience:50,orientation:'hetero',n2RelationshipPreference:true});
        s.members=[make('lead','F'),make('peer','M')];s.members[0].patience=33;
        s.commissions=[{id:'soon',title:'明日委托',daysLeft:1,reward:100}];
        const before=JSON.stringify(s),report=e.agencyToday();
        if(before!==JSON.stringify(s))throw Error('report wrote to save');
        const tasks=e.getDailyTodoData();
        for(const row of report.choices)if(row.count!==tasks.counts[row.id])throw Error('task count mismatch '+row.id);
        if(report.next.id!=='low_patience')throw Error('priority');
        m.spousePatience.male=40;
        if(e.agencyToday().next.id!=='urgent_commission')throw Error('missed deadline');
        GameUI.todoFilter='starred';GameUI.todoSearch='old';GameUI.todoCollapsed=true;
        GameUI.setTab('matchboard');
        return [s.money,s.members.length,e.streetRegistrationPlan().people.length];
      });
      const overview=$('.a5-brief');
      await overview.scrollIntoViewIfNeeded();
      assert.equal(await overview.locator('[data-agency-plan]').getAttribute('aria-expanded'),'false');
      await $('[data-agency-plan]').click();
      assert(await $('#a5WeeklyPlan .weekly-goal-strip').isVisible());
      assert(await overview.evaluate(root=>root.scrollWidth<=root.clientWidth+1&&[...root.querySelectorAll('button')].every(b=>b.clientHeight>=44&&b.scrollWidth<=b.clientWidth+1)));
      if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+width+'.png'});
      assert.match(await $('[data-agency-people]').innerText(),new RegExp(seed[2]+' 人'));
      await $('[data-agency-people]').click();assert(await $('#registerAllStreet').isVisible());
      assert.deepEqual(await p.evaluate(()=>[GameEngine.state.money,GameEngine.state.members.length,GameEngine.streetRegistrationPlan().people.length]),seed);
      await p.evaluate(()=>GameUI.navigateDesk('matchboard'));
      await $('[data-agency-todo=urgent_commission]').click();
      assert.deepEqual(await p.evaluate(()=>[GameUI.activeTab,GameUI.manageSubTab,GameUI.todoFilter,GameUI.todoSearch,GameUI.todoCollapsed]),['manage','todo','urgent_commission','',false]);
      assert.match(await $('#manageTodoPage').innerText(),/明日委托/);
      await p.evaluate(()=>GameUI.navigateDesk('matchboard'));
      const pin=async id=>{
        await p.evaluate(()=>A5Finder.open());
        await $('[data-find-star="'+id+'"]').click();await p.keyboard.press('Escape');
      };
      await pin('dossiers');await $('[data-pin-go=dossiers]').click();assert(await $('#registerAllStreet').isVisible());
      await p.evaluate(()=>N2.select(GameUI,'lead'));
      assert.equal(await $('.a5-brief,[data-pin-go=dossiers]').count(),0);
      await pin('a5-desk');assert(await $('[data-pin-go=a5-desk]').isVisible());
      await p.evaluate(()=>{CountyChronicle.setAdults(GameEngine,false);GameUI.renderAll()});
      assert.equal(await $('[data-pin-go=a5-desk]').count(),0);
      await p.evaluate(()=>N2.select(GameUI,''));
      assert.equal(await $('[data-pin-go=dossiers]').count(),1);
      await pin('dossiers');assert.equal(await $('[data-pin-go]').count(),0);
      assert.deepEqual(errors,[]);console.log('PASS',width,'agency queues, weekly plan and pinned navigation');await p.close();
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
