'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8885/M3/',{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
    const e=GameEngine,pc=PrivateCompanion;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
     name,age:32,gender,status:'single',marital:'未婚',orientation:'bi',isUnmarriedPregnant:false,privateCompanionPreference:true
    });
    const a=mk('本人甲','M'),b=mk('本人往来乙','F'),c=mk('别人丙','M'),d=mk('别人往来丁','F'),x=mk('没有往来戊','F'),y=mk('待开通己','F');
    e.state.members.push(a,b,c,d,x,y);
    // Keep ordinary-friend and private-companion rows independent for this render fixture.
    const base={familiarity:30,compatibility:55,weeksKnown:1};
    e.state.friends=[{...base,id:'friend-own',male:a,female:b},{...base,id:'friend-other',male:c,female:d}];
    const warm=(from,to)=>{for(let i=0;i<8;i++){const r=pc.social(e,from.id,to.id,'topic','reconcile');if(!r.ok)throw Error(r.msg);}};
    const make=(from,to)=>{warm(from,to);const r=pc.start(e,from.id,to.id,{confirmed:true});if(!r.ok)throw Error(r.msg);return r.id;};
    const own=make(a,b),other=make(c,d);warm(a,y);
    window.selectLedgerTest=(id,tab)=>{
      N2.select(GameUI,id);GameUI.manageSubTab=tab;GameUI.setTab('manage');
    };
    window.selectLedgerTest(a.id,'friends');
    return {a:a.id,b:b.id,c:c.id,x:x.id,y:y.id,own,other};
   });
   const host=p.locator('#pane-manage'),badge=(tab)=>host.locator('[data-msub="'+tab+'"]');
   // M3.102 renders tab counts as a separate badge (<span>朋友</span><small>1</small>); read it back as "朋友 (1)".
   const badgeText=async(tab)=>(await badge(tab).innerText()).trim().replace(/\s*\n\s*(\d+)$/,' ($1)');
   assert.equal(await badgeText('friends'),'朋友 (1)');
   assert.match(await host.locator('h2').innerText(),/朋友台账 \(1 对\)/);
   assert.equal(await host.locator('[data-friend-card]').count(),1);
   assert.doesNotMatch(await host.locator('[data-friend-card]').innerText(),/别人/);
   await badge('private-companion').click();
   const pc=host.locator('#privateCompanionDesk'),list=pc.locator('.pc-thread-list');
   assert.equal(await badgeText('private-companion'),'私密伴侣 (1)');
   assert.equal(await pc.locator('.relationship-tab-count').innerText(),'1');
   assert.equal(await list.locator('[data-pc-thread-row]').count(),1);
   assert.doesNotMatch(await list.innerText(),/别人/);
   await pc.locator('#pcTarget').selectOption(f.y);
   await pc.locator('#pcConfirm').check();
   await pc.locator('#pcStart').click();
   assert.equal(await badgeText('private-companion'),'私密伴侣 (2)','badge updates immediately after opening a new thread');
   assert.equal(await pc.locator('.pc-list-head .county-tag').innerText(),'2 / 2');
   await p.evaluate(id=>window.selectLedgerTest(id,'private-companion'),f.x);
   assert.equal(await badgeText('private-companion'),'私密伴侣 (0)');
   assert.equal(await badgeText('friends'),'朋友 (0)');
   assert.equal(await list.locator('[data-pc-thread-row]').count(),0);
   assert.doesNotMatch(await list.innerText(),/切换到全部关系/);
   assert.equal(await pc.locator('#pcActive').count(),0);
   await p.evaluate(id=>window.selectLedgerTest(id,'private-companion'),f.c);
   assert.equal(await badgeText('private-companion'),'私密伴侣 (1)');
   assert.match(await list.innerText(),/别人往来丁/);
   assert.doesNotMatch(await list.innerText(),/本人往来乙/);
   await p.evaluate(()=>window.selectLedgerTest('','private-companion'));
   assert.equal(await pc.locator('.relationship-tab-count').innerText(),'3');
   assert.equal(await list.locator('[data-pc-thread-row]').count(),3);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'friends, companion counts, zero, instant update, role switch and agency');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
