const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9014');
   const seed=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');c.sandboxStory(e,'family');
    const s=e.state,a=s.marriages[0],b=s.marriages[1];
    const person=a.male,peer=b.female;
    peer.name='仅供验证不可出现在次数列表的对象';
    s.anonymousCounts={[person.id]:5};
    s.neighborAffairs=[{id:'neighbor_stats',status:'secret',participantIds:[person.id,peer.id],affection:80,deepCount:3,safeCount:7,ordinaryCount:4,history:[]}];
    s.privateCompanionThreads=[{id:'pc_stats',participantIds:[person.id,peer.id],intimateCount:9,chatCount:12,giftCount:2}];
    e.saveGame();
    return {id:person.id,mid:a.id,peerName:peer.name,original:JSON.stringify({money:s.money,sat:a.satisfaction,
      anonymous:s.anonymousCounts,neighbors:s.neighborAffairs,private:s.privateCompanionThreads})};
   });
   async function view(){
    await p.evaluate(({mid})=>{
     const m=GameEngine.state.marriages.find(x=>x.id===mid);
     GameUI.openCharacterProfileModal(m.male,{isMarried:true,marriageId:mid,role:'male'});
    },seed);
    const personal=p.locator('#profilePersonalDetails');
    const stats=personal.locator('#profileActivityStats');
    assert.equal(await stats.isVisible(),false);
    await personal.locator('summary').click();
    const result=await stats.locator('[data-profile-activity-stat]').evaluateAll(els=>els.map(e=>({
      id:e.dataset.profileActivityStat,label:e.querySelector('dt').textContent,number:Number(e.querySelector('dd').textContent.trim().split(/[^\d]/)[0])
    })));
    for(const [label,value] of [[/匿名/,5],[/安全交流/,7],[/普通交流/,4],[/深入交流/,3],[/私密沟通|私密交流/,9]])
     assert.ok(result.some(r=>label.test(r.label)&&r.number===value),`${label}: ${JSON.stringify(result)}`);
    assert.ok(!String(await stats.innerText()).includes(seed.peerName));
    assert.equal(await stats.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    assert.equal(await p.evaluate(({mid})=>{
     const s=GameEngine.state,a=s.marriages.find(x=>x.id===mid);
     return JSON.stringify({money:s.money,sat:a.satisfaction,anonymous:s.anonymousCounts,neighbors:s.neighborAffairs,private:s.privateCompanionThreads});
    },seed),seed.original,'viewing a profile must not alter saves or discover anything');
    await p.locator('#btnCloseProfile').click();
    return result;
   }
   const before=await view();
   await p.reload();
   assert.deepEqual(await view(),before);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'personal activity groups clear, no overflow, identity or changes, persisted counts');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
