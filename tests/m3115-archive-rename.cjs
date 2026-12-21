'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const local=file=>path.join(__dirname,'..',file);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height}});
      await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}#modalSheet{width:min(96vw,50rem);margin:auto;height:74vh;overflow:auto}button{min-height:44px}</style><div id="modalOverlay"><div id="modalSheet"></div></div>');
      for(const css of ['styles-n2.css','styles-m3109-life-plan.css'])await page.addStyleTag({path:local(css)});
      for(const script of ['js/sceneArt.js','js/familyLife.js','js/n2Street.js']) await page.addScriptTag({path:local(script)});
      await page.evaluate(()=>{
        const actor={id:'p1',age:26,name:'钟小雨',district:'东门老街',history:['大专']};
        const copy={...actor},other={id:'p2',age:25,name:'孟桐',district:'东门老街'},profile={personalBalance:2200,balance:6000,lastScene:'ktv'};
        const record={day:1,who:actor.id,nameAtTime:actor.name},pair={id:'r1',male:copy,female:other};
        const state={day:2,period:0,currentScene:'park',money:6000,members:[actor,other],friends:[pair],records:[record]};
        let current=actor;
        window.GameEngine={state,isMarriageArchived:()=>false};
        window.GAME_CONFIG={MAIN_TRAITS:{},SCENES:{market:{district:'东门老街'},park:{district:'沿江绿道'},walk:{district:'沿江绿道'},tea:{district:'古榕巷口'}}};
        window.N2={actor:()=>current,playable:p=>Boolean(p?.id),profile:()=>profile,energyText:()=>100,
          walletLabel:()=>'事务所共用钱包',walletMode:()=>'shared',
          balance:(id,source)=>source==='personal'?profile.personalBalance:state.money,
          pay(fee,id,{source}){if(source!=='personal'||id!==current.id||fee>profile.personalBalance)return false;profile.personalBalance-=fee;return true;},
          save:()=>{window.attempts++;if(window.failSave)return false;window.saved=JSON.parse(JSON.stringify(state));return true;}};
        window.ui={openModal(html){document.getElementById('modalSheet').innerHTML=html;},escapeAttr:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),renderAll(){}};
        Object.assign(window,{attempts:0,saved:null,setActor:()=>{current=other;},wallet:profile});
        N2Street.open(ui);
      });
      const card=page.locator('.n2-storefront[data-n2-street=archive]');
      await card.scrollIntoViewIfNeeded();
      const offset=await card.evaluate(el=>el.getBoundingClientRect().top-document.getElementById('modalSheet').getBoundingClientRect().top);
      assert.equal(await card.locator('canvas').evaluate(canvas=>canvas.getContext('2d').getImageData(60,65,1,1).data[3]),255);
      await card.click();
      assert.equal(await page.locator('#n2StreetTitle').innerText(),'档案管理局');
      assert.equal(await page.locator('#n2StreetBalance').innerText(),'¥2,200');
      const input=page.getByLabel('新姓名');
      const pay=page.getByRole('button',{name:'支付 ¥500 并改名'});
      const status=page.locator('#m3115RenameStatus');
      await input.fill('<不合法>');
      await pay.click();
      assert.match(await status.innerText(),/请输入/);
      await input.fill('钟小雨');
      await input.press('Enter');
      assert.match(await status.innerText(),/相同/);
      assert.equal(await page.evaluate(()=>attempts),0);
      await input.fill(' 夏然 ');
      await page.evaluate(()=>window.failSave=true);
      await pay.click();
      assert.match(await status.innerText(),/未写入/);
      assert.deepEqual(await page.evaluate(()=>[GameEngine.state.members[0].name,GameEngine.state.friends[0].male.name,wallet.personalBalance]),['钟小雨','钟小雨',2200]);
      await page.evaluate(()=>{window.failSave=false;wallet.personalBalance=499;});
      await pay.click();
      assert.match(await status.innerText(),/余额不足/);
      assert.equal(await page.evaluate(()=>attempts),1);
      await page.evaluate(()=>wallet.personalBalance=2200);
      await pay.click();
      assert.match(await page.getByRole('status',{name:''}).filter({hasText:'已改名'}).innerText(),/夏然/);
      assert.equal(await page.locator('#n2StreetBalance').innerText(),'¥1,700');
      assert.deepEqual(await page.evaluate(()=>[saved.members[0].id,saved.members[0].name,saved.members[0].history,saved.friends[0].male.name,saved.friends[0].id,saved.records[0].nameAtTime,saved.money,attempts]),['p1','夏然',['大专'],'夏然','r1','钟小雨',6000,2]);
      assert.equal(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      const destination=page.locator('#m3127DistrictRows'),move=page.getByRole('button',{name:'支付 ¥1,000 并更改街区'});
      const districtStatus=page.locator('#m3115DistrictStatus');
      assert.deepEqual(await destination.locator('[data-m3127-district]').evaluateAll(els=>els.map(e=>e.dataset.m3127District)),['沿江绿道','古榕巷口']);
      assert.ok(await move.isDisabled());
      assert.equal(await page.evaluate(()=>attempts),2);
      await page.getByRole('searchbox',{name:'搜索街区'}).fill('绿道');
      assert.equal(await destination.locator('[data-m3127-district]').count(),1);
      await destination.locator('[data-m3127-district="沿江绿道"]').click();
      await page.evaluate(()=>window.failSave=true);
      await move.click();
      assert.match(await districtStatus.innerText(),/未写入/);
      assert.deepEqual(await page.evaluate(()=>[GameEngine.state.members[0].district,GameEngine.state.friends[0].male.district,wallet.personalBalance]),['东门老街','东门老街',1700]);
      await page.evaluate(()=>window.failSave=false);
      await move.click();
      assert.match(await page.getByRole('status',{name:''}).filter({hasText:'登记街区已更改'}).innerText(),/沿江绿道/);
      assert.equal(await page.locator('#n2StreetBalance').innerText(),'¥700');
      assert.deepEqual(await page.evaluate(()=>[saved.members[0].district,saved.members[1].district,saved.friends[0].male.district,saved.friends[0].id,saved.currentScene,wallet.lastScene,saved.money,attempts]),['沿江绿道','东门老街','沿江绿道','r1','park','ktv',6000,4]);
      await page.getByRole('button',{name:'返回商业街'}).click();
      const restored=await card.evaluate(el=>el.getBoundingClientRect().top-document.getElementById('modalSheet').getBoundingClientRect().top);
      assert(Math.abs(restored-offset)<3);
      await card.click();
      await input.fill('秋照');
      await page.evaluate(()=>setActor());
      await pay.click();
      assert.match(await status.innerText(),/已切换/);
      assert.equal(await page.evaluate(()=>wallet.personalBalance),700);
      await page.close();
      console.log('PASS',width,height);
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
