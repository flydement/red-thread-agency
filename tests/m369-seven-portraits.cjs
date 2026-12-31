'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ['--no-sandbox'] });
  try {
    for (const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]) {
      const page = await browser.newPage({ viewport: {width,height} });
      const errors = [], atlasStatuses = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.url().includes('summer69-seven.webp?v=371')) atlasStatuses.push(r.status()); });
      await page.route('https://fonts.googleapis.com/**', r => r.abort());
      const base = process.env.BASE_URL;
      await page.goto(base, {waitUntil:'domcontentloaded'});
      assert.match(await page.locator('#gameVersion').innerText(), /^(M3|R4|A5)\.\d+/); // the seven portraits still ship in every later build
      await page.evaluate(() => {
        const rows = Object.entries(PORTRAIT_SUMMER).filter(([,p]) => p.tile[0] === 'summer69-seven');
        const options = PortraitEngine.getTemplatesByGender('F',{id:'dress-test',gender:'F',age:29});
        if (rows.length !== 7) throw Error('Missing new portrait templates');
        const output = document.createElement('div');
        output.id = 'portrait-smoke';
        output.hidden = true;
        document.body.append(output);
        for (const [templateId,info] of rows) {
          const fit = PORTRAIT_FIT[templateId];
          if (!options.includes(templateId) || !fit || fit.eye[0]>=fit.eye[2] || fit.clip.length<8) throw Error('Invalid fit: '+templateId);
          for (const accessory of ['glasses_gold','hairpin_flower']) {
            const c = {id:templateId+accessory,name:info.name,gender:'F',age:info.age,
              look:{templateId,_v2Resolved:true,_manualLocked:true},portraitStyling:{accessory}};
            output.insertAdjacentHTML('beforeend',PortraitEngine.renderPortraitSVG(c));
          }
        }
        const teen={id:'teen',gender:'F',age:17,look:{templateId:rows[0][0],_v2Resolved:true}};
        if(teen.look.templateId===PortraitEngine.resolveLook(teen).templateId) throw Error('Adult portrait eligible for teen');
      });
      await page.waitForFunction(()=>[...document.querySelectorAll('#portrait-smoke img')].length===14 &&
        [...document.querySelectorAll('#portrait-smoke img')].every(i=>i.naturalWidth===360&&i.src.startsWith('data:image/jpeg')));
      assert.ok(atlasStatuses.includes(200));
      await page.goto(new URL('portraits-summer.html#seven',base).href,{waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('#grid figure').count(),7);
      assert.equal(await page.locator('[data-filter=seven]').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('#grid .art').first().evaluate(n=>n.style.backgroundSize),'300% 300%');
      await page.waitForFunction(()=>document.querySelector('#grid .art').style.backgroundImage.includes('summer69-seven.webp?v=371'));
      assert.deepEqual(errors,[]);
      console.log(width+'x'+height+': seven portraits and fitted accessories render; gallery deep link works');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
