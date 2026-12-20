'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8917/M3/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const a={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'m384-a',age:30,name:'市场甲'};
    const b={...a,id:'m384-b',name:'市场乙'};
    e.state.members=[a,b];e.state.money=42000;e.state.day=8;e.state.weather='rainy';e.state.period=0;
    N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=1000;N2.setEnergy(a.id,100);N2.save();
   });
   const get=()=>page.evaluate(()=>{
    const e=GameEngine,p=N2.profile(N2.selectedId());
    return [e.state.money,p.personalBalance,p.energy,p.streetMarket384??null,e.state.day,e.state.period];
   });
   const open=async(scene,period,day)=>{
    await page.evaluate(([scene,period,day])=>{
     const e=GameEngine;if(period!==undefined)e.state.period=period;if(day!==undefined)e.state.day=day;
     N2Town.travel(scene);GameUI.renderAll();
     const h=N2Town.host();GameUI.handleWorldEntityClick({id:h.id,char:h});
    },[scene,period,day]);
    await page.locator('#m384StreetMarketOpen').click();
    assert.equal(await page.locator('#m384StreetMarket').evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
   };
   const act=id=>page.locator('[data-m384-action="'+id+'"]');
   const close=async()=>{await page.locator('[data-m384-close]').click();await page.locator('#n2GossipClose').click();};
   await open('morning_alley');
   assert.match(await page.locator('#m384StreetMarket').innerText(),/米糕 ¥24.*水果杯 ¥29/);
   assert.equal(await page.locator('[data-m384-action]').count(),4);
   await act('buy-mix').click();
   const afterBuy=await get();
   assert.deepEqual(afterBuy.slice(0,3),[42000,894,96]);
   assert.deepEqual(afterBuy[3].stock,{grain:[{n:2,day:8}],fruit:[{n:2,day:8}]});
   assert.deepEqual(afterBuy.slice(4),[8,0]);
   assert.equal(await act('buy-mix').count(),0);
   await close();
   await open('station');
   await act('express').click();
   assert.deepEqual((await get())[3].delivery,{type:'express',target:'nightmarket',until:26});
   await close();
   await open('creative_park',1);
   assert.equal(await act('deliver').count(),0);
   assert.equal(await page.locator('[data-m384-action]').count(),5);
   await act('print-1').click();
   const afterPrint=await get();
   assert.deepEqual(afterPrint.slice(0,3),[42000,1102,79]);
   assert.equal(await act('print-1').count(),0);
   await close();
   await page.evaluate(()=>{GameEngine.state.period=2;GameUI.renderAll();});
   await page.locator('[data-m384-shipment]').click();
   assert.equal(await page.evaluate(()=>GameEngine.state.currentScene),'nightmarket');
   assert.match(await act('sell-canopy').locator('..').innerText(),/卖出米糕 2 份、水果杯 2 份/);
   assert.match(await act('sell-street').locator('..').innerText(),/卖出米糕 2 份、水果杯 1 份/);
   await act('deliver').click();
   await act('sell-canopy').click();
   const afterSell=await get();
   assert.deepEqual(afterSell.slice(0,3),[42000,1604,66]);
   assert.equal(afterSell[3].delivery,null);
   assert.deepEqual(afterSell[3].stock,{grain:[],fruit:[]});
   assert.deepEqual(afterSell.slice(4),[8,2]);
   assert.equal(await page.locator('[data-m384-action]').count(),0);
   await close();
   await page.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await get(),afterSell);
   await open('station',0,9);
   await act('express').click();await close();
   await open('nightmarket',2,10);
   assert.equal(await act('deliver').count(),0);
   assert.match(await page.locator('#m384StreetMarket').innerText(),/过期，无罚款/);
   await close();
   await open('morning_alley',0,11);
   await act('buy-grain').click();await close();
   await open('morning_alley',0,12);
   await act('buy-trial').click();await close();
   await open('nightmarket',2,13);
   assert.match(await page.locator('#m384StreetMarket').innerText(),/库存：米糕 1 · 水果杯 1/);
   await close();
   await page.evaluate(()=>{N2.select(GameUI,'m384-b');N2.setEnergy('m384-b',100);N2.profile('m384-b').personalBalance=25;});
   assert.equal((await get())[3],null);
   await open('morning_alley',0,13);
   assert.equal(await act('buy-mix').isEnabled(),false);
   assert.equal(await act('buy-mix').innerText(),'个人钱包不足。');
   await close();
   await open('nightmarket',2);
   assert.equal(await act('help').isEnabled(),true);
   await page.evaluate(()=>{
    const old=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===GameEngine.currentSaveKey())throw new DOMException('quota','QuotaExceededError');return old.call(this,k,v);};
   });
   const beforeFailure=await get();
   await act('help').click();
   assert.match(await page.locator('#m384StreetMarket [role=status]').innerText(),/均未变动/);
   assert.deepEqual(await get(),beforeFailure);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'street entrances, market, courier, weather, print, expiry, scope, failed save and reload');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
