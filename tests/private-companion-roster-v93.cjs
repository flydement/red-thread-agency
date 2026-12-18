const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9019');
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,pc=PrivateCompanion;
    e.enterSandbox('fresh');c.setAdults(e,true);
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
     name,age:32,status:'single',isUnmarriedPregnant:false,privateCompanionPreference:true,privateCompanionIntimacyPreference:true
    });
    const x=mk('当前身份','M'),y=mk('当前关系对象','F'),z=mk('另一段身份','M'),w=mk('另一段关系对象','F'),none=mk('没有既有关系','F');
    e.state.members.push(x,y,z,w,none);
    const make=(a,b)=>{for(let i=0;i<6;i++)if(!pc.social(e,a.id,b.id,'topic','reconcile').ok)throw Error('seed rapport');
     const r=pc.start(e,a.id,b.id,{confirmed:true});if(!r.ok)throw Error(r.msg);return r.id;};
    const a=make(x,y),bb=make(z,w);
    z.countyHouseholdPressure=true;
    e.state.privateCompanionThreads.push({id:'old-readonly',participantIds:['away-one','away-two'],originalPeople:[{id:'away-one',name:'旧记录甲'},{id:'away-two',name:'旧记录乙'}],intimateCount:5});
    e.saveGame();GameUI.showPrivateCompanionDesk({actorId:x.id});return {a,b:bb,x:x.id,z:z.id,none:none.id};
   });
   const desk=p.locator('#privateCompanionDesk'), rows=desk.locator('[data-pc-thread-row]');
   const row=id=>desk.locator(`[data-pc-thread-row="${id}"]`);
   const all=desk.locator('[data-pc-list-scope=all]'),mine=desk.locator('[data-pc-list-scope=mine]');
   assert.equal(await all.getAttribute('aria-pressed'),'true');
   assert.equal(await rows.count(),3);
   assert.equal(await rows.first().getAttribute('data-pc-thread-row'),f.a);
   assert.match(await row('old-readonly').innerText(),/旧记录甲.*仅查看记录/s);
   await mine.click();assert.equal(await rows.count(),1);
   await desk.locator('#pcActor').selectOption(f.none);
   assert.match(await desk.locator('.pc-thread-list').innerText(),/当前身份没有关系记录/);
   await all.click();assert.equal(await rows.count(),3);
   const other=row(f.b).locator('[data-pc-thread]');
   assert.match(await other.innerText(),/以 另一段身份 互动/);
   await other.click();
   assert.equal(await desk.locator('#pcActor').inputValue(),f.z);
   assert.match(await desk.locator('#pcActive').innerText(),/与 另一段关系对象 沟通/);
   assert.equal(await desk.locator('#pcIntimate').isEnabled(),true,'unrelated pressure no longer prevents independent confirmation');
   assert.equal(await rows.first().getAttribute('data-pc-thread-row'),f.b);
   assert.equal(await desk.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload();
   await p.locator('[data-tab=manage]').click();await p.locator('[data-msub=private-companion]').click();
   assert.equal(await rows.count(),3,'all existing relationships visible regardless of actor after reload');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'global roster, identity scope and empty state, explicit actor switch, readonly history and no overflow');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
