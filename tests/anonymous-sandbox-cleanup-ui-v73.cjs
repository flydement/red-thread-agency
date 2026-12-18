const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8974');
  const f=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const pair=AnonymousLedger.sandboxPair(e);
   const [remove,protectedId]=pair.ids;
   const x=e.state.members.find(p=>p.id===remove),y=e.state.members.find(p=>p.id===protectedId);
   x.name='待清理测试角色';y.name='保留关联测试角色';
   const regular=e.state.members.find(p=>!p.anonymousSandboxFixture);
   e.state.platonicFriends=[{ids:[regular.id,protectedId]}];
   e.saveGame();
   return {remove,protectedId,regular:regular.id};
  });
  await p.locator('#openDebugBtn').click();
  await p.locator('#anonymousCleanupSection summary').click();
  const panel=p.locator('#anonymousCleanupSection');
  assert.match(await panel.innerText(),/将删除：待清理测试角色/);
  assert.match(await panel.innerText(),/保留关联测试角色/);
  assert.equal(await p.evaluate(id=>GameEngine.state.members.some(p=>p.id===id),f.remove),true);
  await p.locator('#anonymousCleanupConfirm').click();
  assert.match(await panel.innerText(),/暂无可以删除/);
  await p.reload();
  const alive=await p.evaluate(f=>[f.remove,f.protectedId,f.regular].map(id=>GameEngine.state.members.some(p=>p.id===id)),f);
  assert.deepEqual(alive,[false,true,true]);
  console.log('PASS Android-size cleanup preview, confirmed deletion, protected relationship and normal member retained after reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
