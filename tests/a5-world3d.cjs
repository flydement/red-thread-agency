'use strict';
// A5.148 3D trial: off by default, same clicks and walking as 2D, camera, streets, reload and every fallback.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{await Promise.all([[390,844,2],[1280,800,1]].map(async([width,height,deviceScaleFactor])=>{
  const page=await b.newPage({viewport:{width,height},deviceScaleFactor}),errors=[],libs=[];page.setDefaultTimeout(60000);let block=false;
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('three.module'))libs.push(r.url());});
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'&&!(block&&r.request().url().includes('three.module'))?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5World3D&&window.N2),live=on=>page.waitForFunction(x=>Boolean(A5World3D.view()?.active)===x,on);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');GameUI.closeModal?.();document.querySelectorAll('dialog[open]').forEach(d=>d.close());GameUI.switchWorldView('scene');
   window.hits=[];const w=GameUI.world;w.cb.onInteractEntity=x=>hits.push(x.id);w.cb.onSelectMapScene=id=>hits.push('go:'+id);M3Tools.graphics.motion=false;
  });
  const toggle=page.locator('[data-3d-toggle]'),cv=page.locator('#pixelCanvas'),hits=()=>page.evaluate(()=>hits.splice(0));
  assert.equal(libs.length,0);assert.equal(await toggle.innerText(),'3D 试玩');assert.equal(await page.locator('#world3d').count(),0);
  // nothing of ours may sit on the 2D picture
  assert.equal(await page.evaluate(()=>{const r=GameUI.world.canvas.getBoundingClientRect();let n=0;for(let i=1;i<20;i++)for(let j=1;j<12;j++)if(document.elementFromPoint(r.left+r.width*i/20,r.top+r.height*j/12)?.closest('.a5-3d-bar,.a5-3d-toggle'))n++;return n;}),0);
  await toggle.click();await live(true);assert.equal(await toggle.innerText(),'回到 2D');assert.equal(libs.length,1);
  // a tap only sets where to walk; the walk itself starts with the next drawn frame, which can be late without a GPU
  const settle=()=>page.waitForFunction(()=>{const v=A5World3D.view();return ['yaw','pitch','zoom'].every(k=>v.cam[k]===v.goal[k])&&!GameUI.world.player.walking&&!GameUI.world.player.pendingTarget&&Math.hypot(GameUI.world.player.tx-GameUI.world.player.x,GameUI.world.player.ty-GameUI.world.player.y)<=3.2;});
  const shot=async n=>{if(process.env.SHOT)await page.locator('.world-panel').screenshot({path:process.env.SHOT+n+width+'.png'});};
  await settle();await page.waitForTimeout(400);await shot('shop');
  // where something is on screen, in page pixels
  const tap=async(fn,arg)=>{const q=await page.evaluate(([f,a])=>{const v=A5World3D.view(),p=(0,eval)('('+f+')')(v,a),r=GameUI.world.canvas.getBoundingClientRect();return p&&{x:r.left+p.x/640*r.width,y:r.top+p.y/360*r.height};},[fn.toString(),arg]);assert(q,'on screen');await page.mouse.click(q.x,q.y);return q;};
  const body=(v,id)=>{const e=GameUI.world.entities.find(x=>x.id===id),[x,z]=v.stage.feet(e.liveX??e.x,e.y);return v.screen(x,.7,z);};
  const people=await page.evaluate(()=>GameUI.world.entities.filter(e=>e.sprite).map(e=>e.id));assert(people.length>=2);
  for(const id of people.slice(0,2)){await tap(body,id);await page.waitForFunction(()=>hits.length);assert.deepEqual(await hits(),[id]);await settle();}
  await tap(v=>v.screen(-1.2,2.7,-1.1));await page.waitForFunction(()=>hits.length);assert.deepEqual(await hits(),['prop_board']);
  await tap(v=>v.screen(-7,2,-.2));await page.waitForFunction(()=>hits.length);assert.deepEqual(await hits(),['prop_cabinet']);
  // the floor: walk to the spot that was tapped
  await tap(v=>v.screen(-1,0,5.6));await settle();const at=await page.evaluate(()=>[GameUI.world.player.x,GameUI.world.player.y]);assert(Math.abs(at[0]-288)<9&&Math.abs(at[1]-307)<9,String(at));assert.deepEqual(await hits(),[]);
  // dragging turns the camera and is not a tap; people can still be picked afterwards
  const box=await cv.boundingBox(),mx=box.x+box.width*.5,my=box.y+box.height*.8;await page.mouse.move(mx,my);await page.mouse.down();await page.mouse.move(mx-70,my,{steps:6});await page.mouse.up();await settle();
  const turned=await page.evaluate(()=>[A5World3D.view().cam.yaw,GameUI.world.player.x]);assert(turned[0]>.3);assert.equal(turned[1],at[0]);
  await shot('turned');await tap(body,people[1]);await page.waitForFunction(()=>hits.length);assert.deepEqual(await hits(),[people[1]]);await settle();
  // keys follow the camera: with a quarter turn, "right" moves away into the room
  assert.deepEqual(await page.evaluate(()=>{const v=A5World3D.view(),y=v.cam.yaw;v.cam.yaw=Math.PI/2;const r=v.steer(1,0).map(n=>Math.round(n));v.cam.yaw=y;return r;}),[0,-1]);
  for(const k of ['in','in','out','left','right'])await page.locator('[data-3d-cam='+k+']').click();await page.locator('[data-3d-cam=reset]').click();await settle();assert.deepEqual(await page.evaluate(()=>[A5World3D.view().cam.yaw,A5World3D.view().cam.zoom]),[0,1]);
  assert.equal(await page.evaluate(()=>{const v=A5World3D.view();for(let i=0;i<20;i++){v.turn(1);v.zoom(2);}const g={...v.goal};v.reset();return g.yaw<1&&g.zoom<=2.6;}),true);
  // the map: every street is there, a building or its label can be tapped
  await page.evaluate(()=>GameUI.switchWorldView('county_map'));await page.waitForFunction(()=>A5World3D.view().map===true);await settle();await page.waitForTimeout(400);await shot('map');
  assert.equal(await page.evaluate(()=>GameUI.world.mapNodes.every(n=>A5World3D.view().stage.boxes.has(n.id)&&A5World3D.view().place(n))),true);
  await tap((v,id)=>{const n=GameUI.world.mapNodes.find(x=>x.id===id),c=v.stage.boxes.get(id);return v.screen((c.min.x+c.max.x)/2,.6,(c.min.z+c.max.z)/2);},'market');await page.waitForFunction(()=>hits.length);assert.deepEqual(await hits(),['go:market']);
  await tap((v,id)=>{const p=v.place(GameUI.world.mapNodes.find(x=>x.id===id));return {x:p.x,y:p.y+26};},'film_studio');await page.waitForFunction(()=>hits.length);assert.deepEqual(await hits(),['go:film_studio']);
  await page.evaluate(()=>{GameEngine.state.period=2;GameUI.world.rebuildEntities();});await page.waitForFunction(()=>A5World3D.view().period===2);await page.waitForTimeout(300);await shot('night');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  // since A5.151 other streets are 3D too, each with its own set, and the agency comes back unchanged
  for(const id of ['market','shop']){
   await page.evaluate(x=>GameUI.world.setMode('scene',x),id);await page.waitForFunction(x=>{const v=A5World3D.view();return v?.active&&v.key==='scene:'+x&&v.stage===v.stages[v.key];},id);
   assert.equal(await toggle.innerText(),'回到 2D');assert(await page.locator('.a5-3d-bar').isVisible());assert(await page.locator('#world3d').isVisible());
  }
  // remembered after a reload; turning it off is remembered too
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.waitForFunction(()=>A5World3D.view());
  await page.evaluate(()=>{GameUI.closeModal?.();document.querySelectorAll('dialog[open]').forEach(d=>d.close());GameUI.world.setMode('scene','shop');});await live(true);
  await toggle.click();assert.equal(await page.locator('#world3d').count(),0);assert.equal(await page.evaluate(()=>localStorage.getItem('a5.view3d')),'0');
  // a lost picture goes back to 2D
  await toggle.click();await live(true);await page.evaluate(()=>document.getElementById('world3d').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());await page.waitForFunction(()=>!A5World3D.view());assert.equal(await toggle.innerText(),'3D 试玩');
  // so does a failed download
  block=true;await page.reload({waitUntil:'domcontentloaded'});await ready();assert.equal(await page.evaluate(()=>A5World3D.start()),false);assert.equal(await toggle.innerText(),'3D 试玩');assert.equal(await page.locator('#world3d').count(),0);
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 world 3d: default off, taps, walking, camera, map, 3D streets, reload and fallbacks');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
