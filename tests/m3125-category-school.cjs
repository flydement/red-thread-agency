'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const file=name=>path.join(__dirname,'..',name);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
      const p=await browser.newPage({viewport:{width,height}});
      await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}#modalSheet{overflow:auto;width:min(96vw,48rem);height:74vh;margin:auto}button{min-height:44px}</style><div id="modalOverlay"><div id="modalSheet"></div></div>');
      for(const css of ['styles-n2.css','styles-m3109-life-plan.css'])await p.addStyleTag({path:file(css)});
      for(const src of ['sceneArt','privateHistory','m3117ArchiveReset','m386ExperienceDetails','m3Experience','m3115IntimacyQuality','m3125CategorySchool','n2Street'])
        await p.addScriptTag({path:file('js/'+src+'.js')});
      await p.evaluate(()=>{
        const a={id:'a',age:28,name:'小林',gender:'F',mainTrait:'gentle',intimacyConfirmed:true,sexualHistoryLocked:true};
        const b={id:'b',age:27,name:'陈铭',gender:'M',mainTrait:'gentle'};
        const wallet={personalBalance:150000000,preferred3111:['oral']};
        const profiles={'p:a':wallet,'p:b':{personalBalance:10,preferred3111:['oral']}};
        const state={day:1,period:0,money:123,n2:{actorId:'a',profiles},marriages:[],countyV28:{adults:true},
          m36Experience:{'p:a':{count:'25',actual335:'25',rankEvents335:'25',trainingPoints:'50',details386:{acts:{chest:'980',oral:'10'}},bodyWear115:'40'}}};
        window.GameEngine={state,isMarriageArchived:()=>false};
        window.GAME_CONFIG={MAIN_TRAITS:{gentle:{name:'温和'}}};
        window.CountyChronicle={data:()=>state.countyV28};
        window.HouseholdRelations={adults:()=>state.countyV28.adults};
        window.FamilyLife={roster:()=>new Map([['a',[a]],['b',[b]]])};
        window.ProfileActivityStats={intimacySnapshot:()=>({})};
        Object.assign(window,{a,b,wallet,writes:0,failSave:false});
        window.N2={actor:()=>state.n2.actorId==='a'?a:b,lookup:id=>id==='a'?a:b,playable:x=>Boolean(x?.id),profile:id=>profiles['p:'+id],
          effectiveStat:()=>80,energyText:()=>100,walletMode:()=>'shared',walletLabel:()=>'红娘共用',
          balance:(id,source)=>source==='personal'?profiles['p:'+id].personalBalance:state.money,
          pay(amount,id,{source}){if(source!=='personal'||profiles['p:'+id].personalBalance<amount)return false;profiles['p:'+id].personalBalance-=amount;return true;},
          save:()=>{window.writes++;return !window.failSave;}};
        window.ui={openModal(s){document.getElementById('modalSheet').innerHTML=s;},escapeAttr:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),renderAll(){}};
        window.baseStats=()=>[M3Experience.forPerson(GameEngine,a).level,String(M3Experience.summary(GameEngine,'a').total),String(M3Experience.trainingStats(GameEngine,'a').points)];
        window.testRating=()=>{
          const assess=M3115IntimacyQuality.makeSession(GameEngine,[a,b],'spouse',1);
          assess.pair(a,b,['oral'],1);
          return Number(assess.fields('a',state.m36Experience['p:a'].details386).quality115.sum);
        };
        window.baseRating=testRating();window.base=baseStats();
        N2Street.open(ui);
      });
      const store=p.locator('.n2-storefront[data-n2-street=category-school]');
      await store.scrollIntoViewIfNeeded();
      const startOffset=await store.evaluate(el=>el.getBoundingClientRect().top-document.getElementById('modalSheet').getBoundingClientRect().top);
      assert.equal(await store.locator('canvas').evaluate(el=>el.getContext('2d').getImageData(61,48,1,1).data[3]),255);
      await store.click();
      assert.equal(await p.locator('#n2StreetTitle').innerText(),'怡红院');
      assert.equal(await p.locator('#n2StreetBalance').innerText(),'¥150,000,000');
      const opts=p.locator('[data-m3125-category]');
      const category=k=>p.locator('[data-m3125-category][value="'+k+'"]');
      const price=(k,v)=>p.locator('[data-m3125-choice="'+k+'"] [data-m3125-tier][value="'+v+'"]');
      assert.equal(await opts.count(),18);assert.equal(await p.locator('#m3125Enroll select').count(),0);
      const submit=p.getByRole('button',{name:'报名并支付'});
      assert.equal(await submit.isDisabled(),true);
      for(const [k,v] of [['oral','10000'],['hand','500'],['chest','5000']]){
        await category(k).check();await price(k,v).check();
      }
      assert.equal(await category('foot').isDisabled(),true);
      assert.equal(await p.locator('[data-m3125-total]').innerText(),'¥15,500');
      assert.match(await p.locator('[data-m3125-quote]').innerText(),/\+2（第 4 天起）/);
      await p.evaluate(()=>window.failSave=true);await submit.click();
      assert.match(await p.locator('[data-m3125-message]').innerText(),/未扣款/);
      assert.deepEqual(await p.evaluate(()=>[wallet.personalBalance,GameEngine.state.money,M3125CategorySchool.courses(GameEngine,'a').length]),[150000000,123,0]);
      await p.evaluate(()=>window.failSave=false);await submit.click();
      assert.match(await p.locator('#n2StreetFeedback').innerText(),/15,500/);
      assert.equal(await p.locator('.m3125-active-course').count(),3);assert.equal(await p.locator('[data-m3125-collect]').count(),0);
      assert.equal(await p.evaluate(()=>M3125CategorySchool.quote(GameEngine,'a',[{category:'anal',price:500}]).ok),false);
      assert.equal(await p.evaluate(()=>M3125CategorySchool.collect(GameEngine,'a','hand',{state:GameEngine.state,quotedDue:2}).ok),false);
      await p.evaluate(()=>{GameEngine.state.day=2;N2Street.openShop(ui,'category-school');});
      const hand=p.locator('[data-m3125-collect=hand]');
      await p.evaluate(()=>window.failSave=true);await hand.click();
      assert.match(await p.locator('[data-m3125-message]').innerText(),/成果尚未领取/);
      assert.equal(await p.evaluate(()=>M3125CategorySchool.learned(GameEngine,'a','hand')),0);
      await p.evaluate(()=>window.failSave=false);await hand.click();
      assert.equal(await p.evaluate(()=>M3125CategorySchool.learned(GameEngine,'a','hand')),1);
      assert.equal(await category('oral').isDisabled(),true);
      await category('foot').check();await price('foot','2000').check();await submit.click();
      assert.equal(await p.evaluate(()=>wallet.personalBalance),149982500);
      await p.evaluate(()=>{GameEngine.state.day=4;N2Street.openShop(ui,'category-school');});
      await p.locator('[data-m3125-collect=chest]').click();
      assert.deepEqual(await p.evaluate(()=>[M3125CategorySchool.learned(GameEngine,'a','chest'),M3125CategorySchool.level(GameEngine,'a','chest')]),[2,100]);
      await p.evaluate(()=>{GameEngine.state.day=5;N2Street.openShop(ui,'category-school');});
      await p.locator('[data-m3125-collect=foot]').click();
      assert.equal(await p.evaluate(()=>M3125CategorySchool.learned(GameEngine,'a','foot')),5);
      await p.evaluate(()=>{GameEngine.state.day=8;N2Street.openShop(ui,'category-school');});
      await p.locator('[data-m3125-collect=oral]').click();
      const updated=await p.evaluate(()=>({learned:M3125CategorySchool.learned(GameEngine,'a','oral'),
        level:M3125CategorySchool.level(GameEngine,'a','oral'),rating:testRating(),baseRating,stats:baseStats(),base,
        body:GameEngine.state.m36Experience['p:a'].bodyWear115,markup:M3115IntimacyQuality.markup(GameEngine,'a')}));
      assert.equal(updated.learned,50);assert.equal(updated.level,51);assert(updated.rating>updated.baseRating);assert.deepEqual(updated.stats,updated.base);
      assert.equal(updated.body,'40');assert.match(updated.markup,/培训 \+50/);assert.equal(await category('chest').isDisabled(),true);
      await category('anal').check();await price('anal','500').check();await submit.click();
      const reset=await p.evaluate(()=>{
        const e=GameEngine,r=M3117ArchiveReset.administer(e,'a',{phrase:'销声匿迹',expectedState:e.state,expectedRevision:0});
        return {ok:r.ok,level:M3125CategorySchool.level(e,'a','oral'),courses:M3125CategorySchool.courses(e,'a').map(c=>c.category),
          body:e.state.m36Experience['p:a'].bodyWear115};
      });
      assert.deepEqual(reset,{ok:true,level:0,courses:['anal'],body:'40'});
      const stale=await p.evaluate(()=>{const e=GameEngine,old=e.state;old.n2.actorId='b';return M3125CategorySchool.enroll(e,'a',[{category:'oral',price:500}],{state:old,quotedTotal:500}).ok;});
      assert.equal(stale,false);
      await p.evaluate(()=>{GameEngine.state.n2.actorId='a';N2Street.openShop(ui,'category-school');});
      assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      await p.getByRole('button',{name:'返回商业街'}).click();
      const offset=await store.evaluate(el=>el.getBoundingClientRect().top-document.getElementById('modalSheet').getBoundingClientRect().top);
      assert(Math.abs(startOffset-offset)<3);
      await p.close();console.log('PASS',width,height);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
