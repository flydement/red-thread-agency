'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const steps={
  async 17(p){
    const summary=await p.evaluate(async()=>{
      const e=GameEngine, formal=e.currentSaveKey(), original=localStorage.getItem(formal);
      if(!e.enterSandbox('copy').ok)throw Error('sandbox');
      const write=e.writeLiveSave;
      e.writeLiveSave=()=>{throw Error('simulated write failure')};
      GameUI.openSandboxModal();
      document.getElementById('r4AutonomyEnabled').click();
      if(R4Scheduler.getConfig(e).enabled)throw Error('unsaved toggle retained');
      GameUI.closeModal();
      e.writeLiveSave=write;
      const s=e.state, start=s.day, year=s.year;
      s.members=Array.from({length:20},(_,i)=>({
        ...e.generateRandomCharacter('park',{youngAdult:true,forceRandom:true}),
        id:'r417-'+i,status:'single',age:28,patience:75,needsParentConfirm:false
      }));
      R4Scheduler.setEnabled(e,true);
      for(const cat of R4Scheduler.CATEGORIES)R4Scheduler.setCategory(e,cat,true);
      const t=performance.now();
      for(let q=0;q<4;q++){
        const out=e.fastForwardDays(90);
        if(!out.ok||out.advancedDays!==90)throw Error('quarter '+q+': '+out.msg);
        if(R4Health.inspect(s).length)throw Error('health '+JSON.stringify(R4Health.inspect(s)));
        await new Promise(resolve=>setTimeout(resolve,0));
      }
      const events=s.r4AutonomySummary.length;
      const roundtrip=e.importSaveJSON(e.exportSaveJSON());
      const end=e.state.day;
      const restored=roundtrip.ok && R4Scheduler.getConfig(e).enabled && e.state.r4AutonomySummary.length===events;
      const exited=e.exitSandbox().ok;
      return {days:end-start,years:s.year-year,events,restored,formal:exited&&original===localStorage.getItem(formal)
        && !Object.hasOwn(e.savePayload(),'r4Autonomy'),ms:Math.round(performance.now()-t)};
    });
    console.log(summary);
    assert.equal(summary.days,360);
    assert.equal(summary.years,1);
    assert(summary.events>0&&summary.events<=150&&summary.restored&&summary.formal);
  },
  async 16(p){
    for(const fallback of [false,true]){
      const sample=await p.evaluate(fallback=>{
        R4Worker.setForceFallback(fallback);
        const e=GameEngine;
        e.state.members=Array.from({length:1000},(_,i)=>({...e.state.members[0],id:'p'+i,
          name:'样本'+i,district:'片区'+(i%5),age:30,gender:i%2?'M':'F'}));
        M3Desk.open('population');
        return R4Worker.metrics().runs;
      },fallback);
      await p.waitForSelector('#m3Board [data-ready=true]',{state:'attached'});
      assert.equal(await p.locator('[data-ready=true] meter').count(),5);
      assert.deepEqual(await p.evaluate(async()=>{
        const out=await R4Worker.rankPreferences([[30,60],[80,80],[90,70],[80,80]]).promise;
        return [out.result.index,out.workerUsed];
      }),[1,!fallback]);
      const expected=await p.evaluate(()=>{
        GameUI.closeModal();
        GameUI.openFormalSaveModal();
        document.querySelector('#sbExportSave').closest('details').open=true;
        return GameEngine.exportSaveJSON();
      });
      for(const selector of ['#sbExportSave','#r4Pack']){
        const [file]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);
        const data=await require('node:fs/promises').readFile(await file.path(),'utf8');
        const raw=selector==='#r4Pack'?await p.evaluate(v=>M3Storage.decode(v),data):data;
        assert.equal(raw===expected||JSON.stringify(JSON.parse(raw),null,2)===expected,true);
      }
      const metrics=await p.evaluate(()=>{GameUI.closeModal();return R4Worker.metrics();});
      assert(metrics.runs>=sample+3);
      console.log({fallback,chars:expected.length,compressionMs:metrics.lastMs});
    }
  },
  async 15(p){
    await p.evaluate(()=>{
      const e=GameEngine;
      e.enterSandbox('fresh');
      const person=(id,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
        name:id,id,age:30,status:'single',patience:55,needsParentConfirm:false,hasKids:false,isUnmarriedPregnant:false,district:'原居地'});
      Object.assign(e.state,{members:[person('actor','M'),person('rest','F')],
        friends:[{id:'friend',male:person('left','M'),female:person('right','F'),familiarity:50}],
        selectedMaleId:null,selectedFemaleId:null,day:7,period:0,dayOfMonth:1});
      CountyChronicle.sandboxStory(e,'family');
      e.state.marriages[0].satisfaction=51;
      N2.select(GameUI,'actor');
      GameUI.openSandboxModal();
    });
    await p.check('#r4AutonomyEnabled');
    for(const cat of ['daily','career','social','relocation','romanceFamily'])
      await p.check('[data-r4-autonomy-cat="'+cat+'"]');
    const result=await p.evaluate(()=>{
      GameUI.closeModal();
      const e=GameEngine,s=e.state;
      const before=s.money;
      e.advancePeriod();
      e.advancePeriod();
      const actor=s.members.find(x=>x.id==='actor'), npc=s.members.find(x=>x.id==='rest');
      const checks=[actor.patience===55,!actor.r4TrainingDays,actor.district==='原居地',
        npc.patience===56,npc.r4TrainingDays===1,npc.district!=='原居地',
        s.friends[0].familiarity===51,s.money===before];
      e.advancePeriod();
      const categories=s.r4AutonomySummary.map(x=>x.category);
      R4Scheduler.setEnabled(e,false);
      for(let i=0;i<6;i++)e.advancePeriod();
      return {checks,categories,count:s.r4AutonomySummary.length};
    });
    assert.deepEqual(result,{checks:Array(8).fill(true),categories:['daily','career','relocation','social','romanceFamily'],count:5});
  },
  async 14(p){
    const before=await p.evaluate(async()=>{
      const e=GameEngine;
      e.enterSandbox('fresh');
      GameUI.openSandboxModal();
      document.querySelector('#r4StorageToggle').click();
      return localStorage.getItem('red_thread_agency_r4_save_v1');
    });
    await p.waitForFunction(()=>R4PracticeStore.enabled(),null,{timeout:5000});
    const saved=await p.evaluate(async()=>{
      const e=GameEngine;
      e.state.money=12345;
      e.saveGame();
      e.state.money=23456;
      e.saveGame();
      await R4PracticeStore.flush();
      const slot=await R4Idb.readSlot('practice');
      return [slot.meta.rev>1,slot.payload.money];
    });
    assert.deepEqual(saved,[true,23456]);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>GameUI.world);
    const result=await p.evaluate(async()=>{
      const e=GameEngine,money=e.state.money;
      const formal=localStorage.getItem('red_thread_agency_r4_save_v1');
      await R4PracticeStore.toggle(e);
      const meta=await R4Idb.getMeta('practice');
      return [money,formal,R4PracticeStore.enabled(),meta.meta.status,JSON.parse(M3Storage.read(e.currentSaveKey())).money];
    });
    assert.deepEqual(result,[23456,before,false,'rolled_back',23456]);
  },
  async 13(page){
    const checks=await page.evaluate(()=>{
      const e=GameEngine;
      e.enterSandbox('fresh');
      const char=e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true});
      e.state.walkIns=[char];
      e.state.money=100000;
      e.saveGame();
      const write=e.writeLiveSave, emit=e.emit, before=JSON.stringify(e.state);
      let published=0, durable=false;
      e.emit=(name)=>{
        if(name==='member_added'){
          published++;
          durable=JSON.parse(M3Storage.read(e.currentSaveKey())).members.some(m=>m.id===char.id);
        }
      };
      e.writeLiveSave=()=>{throw Error('quota')};
      const fail=e.registerMember(char);
      const rollback=!fail.ok&&fail.rolledBack&&published===0&&JSON.stringify(e.state)===before;
      e.writeLiveSave=write;
      const done=e.registerMember(e.state.walkIns[0]);
      const again=e.registerMember(char);
      const fee=e.state.money===100000+done.fee&&again.fee===0;
      const money=e.state.money;
      e.writeLiveSave=()=>{throw Object.assign(Error('conflict'),{saveConflict:true})};
      const shop=e.buyShopProp(GAME_CONFIG.SHOP_PROPS[0].id);
      const conflict=shop.code==='conflict'&&money===e.state.money;
      e.emit=emit;
      CountyChronicle.sandboxStory(e,'family');
      const id=e.state.marriages[0].id;
      const split=e.adviseDivorce(id);
      return [rollback,done.ok,published===1,durable,fee,conflict,split.rolledBack,e.state.marriages.some(x=>x.id===id)];
    });
    assert.deepEqual(checks,Array(8).fill(true));
  },
  async 12(page){
    const results=await page.evaluate(()=>{
      const e=GameEngine;
      e.enterSandbox('fresh');
      CountyChronicle.setAdults(e,true);
      CountyChronicle.sandboxStory(e,'family');
      const m=e.state.marriages[0];
      m.outsideRelations=['alpha','beta'].map(id=>({id,lead:'male',state:'hidden',person:{id,name:id,age:30}}));
      const scan=viewerId=>{
        const opts={viewerId,isMatchmaker:false};
        return JSON.stringify([R4Index.getFamily(e,m.id,opts),R4Index.getFamilies(e,opts),
          ...['marriage','third_party'].map(type=>R4Index.getRelationsByType(e,type,opts))]);
      };
      const bystander=scan('visitor'), party=scan('alpha');
      const before=R4Index.stats(e).hits;
      const links=GameUI.currentProfileRelationships(m.male.id,{viewerId:'visitor',isMatchmaker:false});
      const hit=R4Index.stats(e).hits>before;
      m.outsideRelations[1].exposed=true;
      return [!bystander.includes('alpha')&&!bystander.includes('beta'),party.includes('alpha')&&!party.includes('beta'),
        hit,links.every(x=>x.kind!=='third_party'),scan('visitor').includes('beta')];
    });
    assert.deepEqual(results,[true,true,true,true,true]);
  },
};
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const n of process.argv.length>2?process.argv.slice(2):Object.keys(steps)){
      const p=await browser.newPage(),errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**',r=>r.abort());
      await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>GameUI.world);
      await steps[n](p);
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('PASS R4.'+n);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
