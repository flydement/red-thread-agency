'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:width<400?2:1});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(8500);
      await page.route('https://fonts.googleapis.com/**',r=>r.abort());
      await page.goto(process.env.BASE_URL||'http://127.0.0.1:9181',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.GameUI?.world?.entities?.length);
      const l=s=>page.locator(s);
      const ids=await page.evaluate(()=>{
        const e=GameEngine;
        e.enterSandbox('fresh');
        const make=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
          {age:28,status:'single',gender,name,needsParentConfirm:false});
        const a=make('本人甲','F'),b=make('街坊乙','M');
        e.state.members=[a,b];e.state.level=1;e.state.currentScene='shop';e.state.money=3000;
        e.state.sceneCandidates.market=[make('市场新友','M')];
        N2.select(GameUI,a.id);
        return {a:a.id,b:b.id,scenes:Object.keys(GAME_CONFIG.SCENES),office:JSON.stringify(e.state.scenes),balance:N2.balance()};
      });
      assert.equal(ids.scenes.length,22);
      assert.equal(await l('#sceneQuickStrip button:disabled').count(),0);
      assert.equal(await page.evaluate(()=>new Set(Object.values(N2Town.stories).map(r=>r.stamp)).size),22);
      const tap=async([x,y])=>{
        const canvas=l('#pixelCanvas');
        await canvas.scrollIntoViewIfNeeded();
        const r=await canvas.boundingBox();
        await page.touchscreen.tap(r.x+x/640*r.width,r.y+y/360*r.height);
      };
      for(const [index,id] of ids.scenes.entries()){
        await l('#viewMapBtn').click();
        const point=await page.evaluate(id=>{
          const n=GameUI.world.mapNodes.find(n=>n.id===id);
          return [n.x,n.y+26];
        },id);
        await tap(point);
        assert.deepEqual(await page.evaluate(()=>[GameEngine.state.currentScene,GameUI.world.mode]),[id,'scene']);
        if(id==='shop'||id==='market'){
          const nameplate=await page.evaluate(async()=>{
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const b=GameUI.world.entities.find(ent=>ent.id===N2Town.host().id).tagBounds;
            return [(b.left+b.right)/2,(b.top+b.bottom)/2];
          });
          await tap(nameplate);
        }else await l('.n2-board-buttons [data-n2-here]').first().click();
        await l('#n2GossipVisit').waitFor();
        assert.equal(await l('[data-n2-scenery]').getAttribute('data-n2-scenery'),id);
        assert.equal(await l('[data-n2-local=help]').count(),2);
        await l('[data-n2-local=help]').nth(index%2).click();
        assert.equal(await l('[data-n2-local=help]').count(),0);
        assert.equal(await page.evaluate(()=>N2Town.interact(N2Town.host().id,'help',1).ok),false);
        assert.equal(await page.evaluate(()=>N2Town.progress().stamps),index+1);
        if(id==='market'){
          await l('[data-n2-local=chat]').click();
          await l('[data-n2-local=introduce]').click();
          await l('#n2MeetPeer').click();
          await l('#n2ChatGuest').click();
          await l('[data-n2-reply-line]').first().click();
          assert.equal(await l('[data-n2-reply-line]').count(),0);
          await l('#n2CloseContact').click();
        }else await l('#n2GossipClose').click();
      }
      const rights=await page.evaluate(b=>{
        const e=GameEngine,a=N2.actor();
        const denied=[e.togglePausedOrders(true),e.greetSceneCandidate('market','x','x'),e.consultMember(b,'x'),
          e.setPortraitStyling(b,{color:'red'}),e.interactKeyNpc('market','gift'),N2Town.interact('other','gift')];
        return {blocked:denied.every(x=>!x.ok),wallet:N2.balance(),office:e.state.money,logs:JSON.stringify(e.state.scenes,(k,v)=>k==='r4ScheduleStamp'?undefined:v),
          count:N2Town.progress(),today:N2.profile(a.id).personalTodo.done};
      },ids.b);
      assert.equal(rights.blocked,true);
      assert.equal(rights.wallet,ids.balance);
      assert.equal(rights.office,3000);
      assert.equal(rights.logs,ids.office);
      assert.deepEqual(rights.count,{stamps:22,visited:22,total:22});
      assert(!!rights.today.chat&&!!rights.today.help);
      await page.evaluate(()=>N2Town.notebook(GameUI));
      assert.equal(await l('.n2-stamp.is-stamped').count(),22);
      await l('[data-n2-visit=creative_park]').click();
      await page.evaluate(b=>{N2.select(GameUI,b);GameUI.travelAndEnterScene('river_jog');},ids.b);
      assert.equal(await page.evaluate(()=>N2Town.progress().stamps),0);
      await page.evaluate(()=>N2.select(GameUI,''));
      assert.equal(await page.evaluate(()=>GameEngine.state.currentScene),'shop');
      assert.equal(await page.evaluate(()=>GameEngine.travelToScene('station').ok),false);
      await page.evaluate(a=>N2.select(GameUI,a),ids.a);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.N2?.actor());
      assert.deepEqual(await page.evaluate(()=>[N2Town.scene().id,N2Town.progress().stamps]),['creative_park',22]);
      assert.equal(await page.evaluate(()=>N2.claimPersonalTodo().ok),true);
      assert.equal(await page.evaluate(()=>N2.claimPersonalTodo().ok),false);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,'22 touch targets, local stories, referrals, agency isolation and saved personal stamps');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
