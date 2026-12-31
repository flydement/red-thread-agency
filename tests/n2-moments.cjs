'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[844,390],[1366,860]]){
      const p=await browser.newPage({viewport:{width,height}});
      p.setDefaultTimeout(8500);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**',r=>r.abort());
      await p.goto(process.env.BASE_URL||'http://127.0.0.1:9181',{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.GameUI?.world?.entities?.length);
      const [a,b,c]=await p.evaluate(()=>{
        const e=GameEngine;e.enterSandbox('fresh');
        const make=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
          age:29,name,gender,status:'single',orientation:'hetero',willingness:90,wealthTier:2,needsParentConfirm:false,
          isUnmarriedPregnant:false,job:'教师',favorsCrossBorderMarriage:false,n2RelationshipPreference:true
        });
        const a=make('出行甲','M'),b=make('赴约乙','F'),c=make('邻居丙','M');
        e.state.members=[c,b,a];e.state.dating=[];e.state.marriages=[];e.state.friends=[];e.state.money=8888;
        N2.select(GameUI,a.id);N2.talk(c);N2.talk(b);N2.contact(GameUI,b);
        return [a.id,b.id,c.id];
      });
      const l=s=>p.locator(s);
      const switchTo=id=>p.evaluate(id=>N2.select(GameUI,id),id);
      const openLife=tab=>p.evaluate(tab=>N2Life.open(GameUI,tab),tab);
      const snap=()=>p.evaluate(a=>[N2.balance(a,'personal'),GameEngine.state.money],a);
      const fits=async()=>assert(await l('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await l('#n2PeerInvite').click();
      assert.equal(await l('#n2LifePeer').inputValue(),b);
      assert.equal(await l('#n2LifePlace option').count(),16);
      const ids=await p.evaluate(()=>Object.keys(N2Life.places));
      for(const place of ids){
        await l('#n2LifePlace').selectOption(place);
        assert(await l('#n2LifePreview canvas').evaluate(c=>c.getContext('2d').getImageData(16,40,1,1).data[3]===255));
        await fits();
      }
      await l('#n2LifePlace').selectOption('pottery_studio');
      await l('#n2LifeSend').click();
      const rid=await p.evaluate(()=>GameEngine.state.n2Outings.at(-1).id);
      await switchTo(c);
      assert.equal(await p.evaluate(rid=>N2Moments.choose(rid,0).ok,rid),false);
      await switchTo(b);
      await openLife('inbox');
      await l('[data-n2-life-act="accept"]').click();
      await l('[data-n2-life-tab="calendar"]').click();
      await (async()=>{await p.evaluate(()=>{const r=GameEngine.state.n2Outings.at(-1);GameEngine.state.currentScene=N2Moments.scripts[r.place].scene;});await l('[data-n2-life-tab="calendar"]').click();})(); // M3.195 (163544b): sign-in is only possible on site
      await l('[data-n2-life-act="attend"]').click();
      assert.equal(await p.evaluate(rid=>N2Moments.choose(rid,0).ok,rid),false);
      assert.deepEqual(await snap(),[20000,8888]);
      await switchTo(a);
      await l('[data-n2-calendar]').click();
      await (async()=>{await p.evaluate(()=>{const r=GameEngine.state.n2Outings.at(-1);GameEngine.state.currentScene=N2Moments.scripts[r.place].scene;});await l('[data-n2-life-tab="calendar"]').click();})(); // M3.195 (163544b): sign-in is only possible on site
      await l('[data-n2-life-act="attend"]').click();
      await l('[data-n2-moment]').click();await fits();
      assert.deepEqual(await snap(),[19905,8888]);
      await l('[data-n2-moment-choice="1"]').click();
      assert.match(await l('#n2Moment').innerText(),/一对小月亮|对小月亮/);
      assert.equal(await p.evaluate(rid=>N2Moments.choose(rid,0).ok,rid),false);
      await switchTo(c);await openLife('journal');
      assert.equal(await l('[data-n2-moment]').count(),0);
      assert.equal(await p.evaluate(rid=>N2Moments.choose(rid,0).ok,rid),false);
      await switchTo(b);await p.reload({waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.N2?.actor());
      await openLife('journal');await l('[data-n2-moment]').click();
      assert.match(await l('#n2Moment .n2-mine').innerText(),/小月亮/);
      assert.equal(await l('[data-n2-moment-choice]').count(),0);
      await l('#n2MomentGo').click();
      assert.equal(await p.evaluate(()=>GameEngine.state.currentScene),'creative_park');
      assert.deepEqual(await snap(),[19905,8888]);
      await switchTo(a);
      const result=await p.evaluate(b=>{
        N2.gainRapport(b,80);
        const f=N2Relations.relationship(b,'friend',{confirmed:true});
        const friendId=f.friend.id;
        const directWedding=GameEngine.promoteFriendToMarriage(friendId);
        if(directWedding.ok||!GameEngine.state.friends.some(r=>r.id===friendId)||GameEngine.state.dating.length)
          throw new Error('Personal view must not run the agency wedding action');
        const d=N2Relations.relationship(b,'dating',{confirmed:true});
        const date=(spotId,rng=()=>0)=>N2Relations.relationship(b,'date',{spotId,confirmed:true,rng});
        const invalid=date('invented');
        N2.lookup(b).n2OutingPreference=false;
        const refused=date('park_walk');
        delete N2.lookup(b).n2OutingPreference;
        const missed=date('riverside_cycling',()=>1);
        const accepted=date('riverside_cycling');
        return [f.ok,d.ok,invalid.ok,refused.ok,missed.ok,accepted.ok,accepted.momentId];
      },b);
      assert.deepEqual(result.slice(0,6),[true,true,false,false,false,true]);
      assert.deepEqual(await snap(),[19890,8888]);
      await p.evaluate(id=>N2Moments.open(GameUI,id),result[6]);
      assert.match(await l('#n2Moment').innerText(),/骑行道/);
      await l('#n2MomentTalk').click();
      assert.equal(await l('#n2Steps').evaluate(el=>el.open),true,'relationship actions start expanded');
      assert.equal(await l('#n2DateSpot option').count(),14);
      await l('#n2RelativeActor').check();
      await l('#n2RelativeTarget').check();
      await l('#n2DateSpot').selectOption('cinema_date');
      assert.equal(await l('#n2RelativeActor').isChecked(),false);
      assert.equal(await l('#n2RelativeTarget').isChecked(),false);
      await l('[data-n2-relative=date]').click();
      assert.deepEqual(await snap(),[19890,8888]);
      await p.evaluate(()=>{GameEngine.state.dating[0].affection=99;});
      await l('#n2RelativeActor').check();await l('#n2RelativeTarget').check();
      await l('[data-n2-relative=wedding]').click();
      await l('#n2FamilyPanel').waitFor();await fits();
      const mid=await p.evaluate(()=>GameEngine.state.marriages[0].id);
      assert.match(await l('#n2FamilyFeedback').innerText(),/领证/);
      assert.deepEqual(await snap(),[21090,8888]);
      assert.equal(await p.evaluate(()=>GameEngine.state.marriages[0].feeCollected),0);
      await l('[data-n2-together="album"]').click();
      const score=await p.evaluate(()=>GameEngine.state.marriages[0].satisfaction);
      const together=()=>p.evaluate(mid=>N2Relations.household(mid,'together',{activity:'noodles'}).ok,mid);
      await switchTo(b);
      assert.equal(await together(),false);
      await switchTo(c);
      assert.equal(await together(),false);
      await p.evaluate(()=>N2Relations.family(GameUI,GameEngine.state.marriages[0]));
      assert.doesNotMatch(await l('#n2FamilyPanel').innerText(),/满意度|翻一翻老相册/);
      await l('#n2FamilyVisit').click();
      await l('[data-n2-together="garden"]').click();
      assert.equal(await together(),false);
      assert.equal(await p.evaluate(()=>GameEngine.state.marriages[0].satisfaction),score);
      assert.equal(await p.evaluate(([mid,a,b])=>N2Relations.household(mid,'birth',{consentIds:[a,b]}).ok,[mid,a,b]),false);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,'16 previews, completed private memories, 14 dating venues, family and visitor boundaries');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
