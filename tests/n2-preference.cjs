'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for (const [width,height] of [[390,844],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8977',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state&&GameUI.world);
   if(!await p.evaluate(()=>Boolean(window.RelationshipBackground))){
    if(process.env.BACKGROUND_SOURCE)await p.addScriptTag({content:fs.readFileSync(process.env.BACKGROUND_SOURCE,'utf8')});
    else if(process.env.N2_TEST_BACKGROUND_STUB==='1')await p.evaluate(()=>{
     const options=[{id:'all',label:'全部'},{id:'japan',label:'日本人'}];
     window.RelationshipBackground={options,get:p=>p.pref||'all',set(e,p,value){p.pref=value;e.saveGame();return {ok:true};},
       bonus(a,b){return a.pref==='japan'&&b.nationality==='日本'?3:0;},
       markup(ui,p){return '<label>背景偏好<select data-background-pref>'+options.map(o=>'<option value="'+o.id+'"'+(o.id===(p.pref||'all')?' selected':'')+'>'+o.label+'</option>').join('')+'</select></label>';}};
    });
    else throw Error('Load the shared RelationshipBackground module or specify BACKGROUND_SOURCE.');
   }
   const ids=await p.evaluate(()=>{
    const e=GameEngine,s=e.state;
    const mk=(name,gender,nationality)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{name,gender,nationality,age:29,status:'single',needsParentConfirm:false});
    const a=mk('偏好本人','M','中国'),j=mk('日本街坊','F','日本'),k=mk('韩国街坊','F','韩国');
    s.members=[a,j,k];s.marriages=[];s.dating=[];s.friends=[];GameUI.renderAll();e.saveGame();
    return {a:a.id,j:j.id,k:k.id,id:RelationshipBackground.options.find(o=>o.label==='日本人').id};
   });
   const el=s=>p.locator(s);
   await el('#n2ActorButton').click();await el('#n2ActorSelect').selectOption(ids.a);await el('#n2ActorConfirm').click();
   await el('#n2PersonalSettings').click();
   await el('[data-background-pref]').selectOption(ids.id);await el('#n2SaveSettings').click();
   if(await el('#n2CloseSettings').isVisible())await el('#n2CloseSettings').click(); // settings now stay open after saving
   await el('#pane-matchboard [data-n2-tab=dossiers]').click();
   const contact=id=>el('#pane-dossiers .n2-person-main[data-n2-person="'+id+'"]'); // cards also carry a 认识 shortcut with the same attribute
   await contact(ids.j).click();
   assert.equal(await el('[data-background-pref]').count(),0);
   await el('[data-n2-relative=talk]').click();
   // Both contacts get the same-district first-chat bonus (额外熟悉度 +3); the background preference adds 3 more for the Japanese neighbour.
   assert.equal(await p.evaluate(id=>N2.rapport(id),ids.j),15); // first chat in the same district is +12 now, plus the +3 background bonus
   await el('#n2RelativeClose').click();await contact(ids.k).click();
   await el('[data-n2-relative=talk]').click();
   // (no preference bonus for the Korean neighbour)
   assert.equal(await p.evaluate(id=>N2.rapport(id),ids.k),12);
   const invites=await p.evaluate(()=>{
    const e=GameEngine,a=N2.actor(),random=Math.random,original=e.registerMember;
    const make=(id,nationality,refusal=false)=>({id,name:id,nationality,gender:'F',age:30,willingness:60,n2InvitePreference:refusal?false:undefined});
    const chosen=make('n2_test_chosen','日本'),unmatched=make('n2_test_unmatched','韩国'),refused=make('n2_test_refused','日本',true);
    const oldWalkIns=e.state.walkIns;
    e.state.walkIns=[...oldWalkIns,chosen,unmatched,refused];
    let registrations=0;
    e.registerMember=()=>{registrations++;return {ok:true,fee:0};};
    const key=p=>JSON.stringify([a.id,p.id].sort());
    const old=e.state.n2.rapport;
    e.state.n2.rapport={...old,[key(chosen)]:20,[key(unmatched)]:20,[key(refused)]:20};
    try{
      Math.random=()=>.755;
      const yes=N2.invite(chosen).ok,no=N2.invite(unmatched).ok;
      Math.random=()=>0;
      return {yes,no,refused:N2.invite(refused).ok,registrations};
    }finally{Math.random=random;e.registerMember=original;e.state.n2.rapport=old;e.state.walkIns=oldWalkIns;e.saveGame();}
   });
   assert.deepEqual(invites,{yes:true,no:false,refused:false,registrations:1});
   await p.reload({waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.GameEngine?.state&&window.N2?.actor());
   if(!await p.evaluate(()=>Boolean(window.RelationshipBackground))&&process.env.BACKGROUND_SOURCE)
    await p.addScriptTag({content:fs.readFileSync(process.env.BACKGROUND_SOURCE,'utf8')});
   if(await p.evaluate(()=>Boolean(window.RelationshipBackground)))
    assert.equal(await p.evaluate(()=>RelationshipBackground.get(N2.actor())),ids.id);
   assert.equal(await p.evaluate(id=>N2.rapport(id),ids.j),15);
   console.log('PASS N2 own preference, no target editing, matched/unmatched rapport, reload',width,height);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
