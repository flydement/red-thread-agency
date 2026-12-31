const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
     const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
     e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
     const m=e.state.marriages[0];m.male.name='宋先生';m.female.name='现任配偶长姓名窄屏换行';
     const hidden=h.sandboxAdd(e,m.id,'male','F','all').row;
     hidden.person.name='尚未曝光关系';
     m.male.exes=[{name:'旧伴侣',label:'前配偶'}];
     function person(name,gender,orientation='hetero'){
       return Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender}),{name,gender,orientation,age:30});
     }
     const friend=person('好友赵同学','F');
     const i=person('先生一','M','same_sex'),j=person('先生二','M','same_sex');
     const single=person('只有自己','F');
     e.state.members.unshift(single);
     e.state.friends.push({id:'friend_test',male:m.male,female:friend});
     e.state.dating.push({id:'dating_test',male:i,female:j,affection:60,compatibility:65});
     e.saveGame();GameUI.setTab('marriages');
     return {mid:m.id,single:single.id,friend:friend.id,spouse:m.female.id};
   });
   const current=p.locator('#profileCurrentRelationships');
   await p.locator(`[data-profile-married="${f.mid}:male"]`).first().click();
   // N2.18 (b14b468): the matchmaker's view of a participant also lists that person's third-party relation,
   // tagged 关联秘密第三者 while unexposed. Former partners stay out of 当前关系.
   assert.match(await current.innerText(),/3 人/);
   assert.match(await current.innerText(),/现任配偶 · 夫妻/);
   assert.match(await current.innerText(),/好友赵同学[\s\S]*朋友/);
   assert.match(await current.innerText(),/尚未曝光关系\s*关联秘密第三者/);
   assert.doesNotMatch(await current.innerText(),/旧伴侣/);
   assert.equal(await current.locator('img:visible').count(),3);
   await p.waitForFunction(()=>[...document.querySelectorAll('#profileCurrentRelationships img')].every(e=>e.complete&&e.naturalWidth>0));
   assert.equal(await current.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   const spouse=current.locator(`[data-current-profile="${f.spouse}"]`);
   await spouse.locator('img').click();
   assert.match(await p.locator('.profile-modal-head h2').innerText(),/现任配偶长姓名/);
   assert.match(await current.innerText(),/宋先生/);
   assert.doesNotMatch(await current.innerText(),/尚未曝光/,'spouse profile does not list the husband\'s hidden relation');
   assert.equal(await p.locator('#profileOutsideRelations').count(),0);
   await p.locator('#btnCloseProfile').click();
   assert.equal(await spouse.evaluate(e=>e===document.activeElement),true);
   const friend=current.locator(`[data-current-profile="${f.friend}"]`);
   await friend.focus();await friend.press('Enter');
   assert.match(await p.locator('.profile-modal-head h2').innerText(),/好友赵同学/);
   assert.match(await current.innerText(),/宋先生[\s\S]*朋友/);
   await p.locator('#btnCloseProfile').click();
   await p.locator('#btnCloseProfile').click();
   await p.locator('[data-tab="manage"]').click();
   await p.locator('[data-msub="dating"]').click();
   await p.locator('[data-dating-profile="dating_test"][data-role="male"]').click();
   assert.match(await current.innerText(),/先生二[\s\S]*现任男朋友 · 交往中/);
   await p.locator('#btnCloseProfile').click();
   await p.evaluate(id=>GameUI.openCharacterProfileModal(id),f.single);
   assert.match(await current.innerText(),/暂无配偶/);
   assert.equal(await current.locator('img').count(),0);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width+'×'+height,'spouse, dating, friendship, empty state, private separation, images, keyboard/back and sizing');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
