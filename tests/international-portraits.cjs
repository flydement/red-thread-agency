// npm install playwright in an external test directory, then set NODE_PATH to its node_modules.
// Start a static server; BASE_URL and optional CHROME_BIN can override the defaults.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.BASE_URL || 'http://127.0.0.1:8769';
const saveKey = 'red_thread_agency_save_v1';

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined, args:['--no-sandbox']});
  try {
    let prior;
    if (process.env.OLD_BASE_URL) {
      const old = await browser.newPage();
      await old.goto(process.env.OLD_BASE_URL, {waitUntil:'domcontentloaded'});
      await old.waitForFunction(() => window.GameEngine?.state);
      prior = await old.evaluate(key => {
        const e=window.GameEngine, cfg=window.GAME_CONFIG;
        const ch=e.instantiateCharacter(cfg.HANDCRAFTED_CHARACTERS.find(x=>x.id==='hc_intl_emily'),true);
        ch.unlockedHidden=true;
        e.state.members.push(ch);
        e.state.money=43123;
        e.saveGame();
        return JSON.parse(localStorage.getItem(key));
      },saveKey);
      await old.close();
    }
    const paths = fs.readdirSync(path.join(__dirname,'../assets/portraits/intl-photo'));
    assert.equal(paths.length,30);
    assert.equal(paths.filter(x=>x.startsWith('f_')).length,20);
    for (const viewport of [{width:1280,height:900},{width:390,height:844}]) {
      const page=await browser.newPage({viewport});
      const errors=[], requests=[], missing=[];
      page.on('pageerror', e=>errors.push(String(e)));
      page.on('request',r=> {if(r.url().includes('/intl-photo/')) requests.push(r.url());});
      page.on('response',r=> {if(r.status()>=400) missing.push(r.url());});
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.PortraitEngine?.ready);
      await page.waitForTimeout(200);
      assert.equal(requests.length,0,'local startup is not downloading international photos');
      await page.getByRole('button',{name:'国际街区',exact:false}).first().click();
      await page.getByRole('button',{name:'现场与档案',exact:false}).click();
      const first=page.locator('.scene-entity-card').filter({hasNotText:'玛雅老板娘'}).first();
      await first.waitFor();
      assert.match(await page.locator('#footerSceneName').textContent(),/国际文化街/);
      await page.waitForFunction(()=>Array.from(document.querySelectorAll('.scene-entity-card img')).every(i=>i.complete && i.naturalWidth===200));
      await first.getByRole('button',{name:'走近交谈'}).click();
      await page.locator('#encounterDrawer:not(.is-hidden)').waitFor({timeout:12000});
      await page.waitForFunction(()=>document.querySelector('#encounterPortrait img')?.naturalWidth===360);
      if (process.env.SCREENSHOTS) await page.screenshot({path:`/tmp/rt-encounter-${viewport.width}.png`});
      await page.locator('#closeEncounterBtn').click();

      const checked=await page.evaluate(async ({paths,prior,saveKey})=>{
        const e=window.GameEngine, p=window.PortraitEngine, cfg=window.GAME_CONFIG;
        const local=e.state.members.find(x=>!x.isForeign);
        const oldTpl=p.resolveLook(local).templateId;
        if(oldTpl.includes('_intl_')) throw Error('Local character incorrectly uses foreign portrait');
        const authored=cfg.HANDCRAFTED_CHARACTERS.filter(x=>x.isForeign);
        if(authored.length!==25||authored.filter(x=>x.gender==='F').length!==18) throw Error('Authored guest roster count');
        for(const sample of authored){
          const ch=e.instantiateCharacter(sample);
          if(ch.look.templateId!==sample.preferredTemplateId) throw Error('Named picture mismatch: '+sample.id);
        }
        for(const group of ['白人','黑人','东亚','东南亚']) for(const gender of ['F','M']) {
          for(let j=0;j<12;j++) {
            const ch=e.generateRandomCharacter('intl_district',{forceInternational:true,gender,ethnicityTag:group,faith:'无宗教信仰'});
            const matching=p.getTemplatesByGender(gender,ch);
            if(ch.age<18||ch.gender!==gender||ch.ethnicityTag!==group||!matching.includes(ch.look.templateId)) throw Error('Random spawn filters');
            if(matching.some(x=>/f_intl_(black_(muslim|ochre)|sea_nora)/.test(x))) throw Error('Incorrect headscarf template selection');
          }
        }
        const cases=paths.map(f=>{
          const id=f.replace('.webp','');
          const ethnicity=id.includes('_black_')?'黑人':id.includes('_sea_')?'东南亚':(/_(jp|kr)_/.test(id)?'东亚':'白人');
          const ch={id,name:id,gender:id[0].toUpperCase(),isForeign:true,age:32,nationality:id.includes('_jp_')?'日本':id.includes('_kr_')?'韩国':'',ethnicityTag:ethnicity,faith:'穆斯林',preferredTemplateId:id};
          const picked=p.resolveLook(ch).templateId;
          if(picked!==id) throw Error('Unreachable template: '+id+' > '+picked);
          p.renderPortraitSVG(ch);
          return ch;
        });
        const delay=ms=>new Promise(r=>setTimeout(r,ms));
        let done=false;
        for(let n=0;n<75;n++){
          await delay(100);
          if(cases.every(c=>p.renderPortraitSVG(c).includes('data:image/jpeg'))){done=true;break;}
        }
        if(!done) throw Error('Missing composed portrait');
        const ch=cases.find(x=>x.id==='f_intl_jp_kaori');
        const calm=p.renderPortraitSVG(ch);
        if(calm===p.renderPortraitSVG(ch,{mood:'heart'})) throw Error('Mood effect not rendered');
        if(p.getAvatarCanvasImage(ch)===p.getAvatarCanvasImage(cases.find(x=>x.id==='f_intl_jp_haruka'))) throw Error('Avatar cache collision');
        if(prior) localStorage.setItem(saveKey,JSON.stringify(prior));
        return cases.length;
      },{paths,prior,saveKey});
      assert.equal(checked,30);
      if(prior){
        await page.reload({waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>window.PortraitEngine?.ready);
        const restored=await page.evaluate(()=>{
          const e=window.GameEngine,ch=e.state.members.find(x=>x.id==='hc_intl_emily');
          return {money:e.state.money,unlocked:ch.unlockedHidden,template:window.PortraitEngine.resolveLook(ch).templateId};
        });
        assert.deepEqual(restored,{money:43123,unlocked:true,template:'f_intl_white_chris'});
      }
      assert.deepEqual(errors,[]);
      assert.deepEqual(missing.filter(u=>!u.endsWith('favicon.ico')),[]);
      await page.close();
      console.log(`PASS ${viewport.width}px · street → dossier → encounter; all 30 pictures + mood effects + filters${prior?' + real previous-version save':''}`);
    }
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
