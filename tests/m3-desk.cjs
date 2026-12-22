'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    const page = await browser.newPage({viewport:{width:320,height:760}});
    const errors = [];
    page.setDefaultTimeout(10000);
    page.on('pageerror', err=>errors.push(err.message));
    page.on('dialog', dialog=>{errors.push('Unexpected native dialog: '+dialog.type());return dialog.dismiss();});
    await page.route('https://fonts.googleapis.com/**', route=>route.abort());
    await page.goto(process.env.BASE_URL);
    const tab = id=>page.locator('[data-view-id="'+id+'"]').click();
    const board = page.locator('#m3Board');
    if (!await page.locator('#m3Desk').isVisible()) await page.click('#utilityMoreBtn');
    await page.click('#m3Desk');
    await board.locator('meter').first().waitFor();
    for (const id of ['population','tasks','annual','graphics','people','saves']) {
      await tab(id);
      assert.ok(await board.evaluate(b=>b.scrollWidth <= b.clientWidth+1),id+' overflow');
    }
    await tab('people');
    await board.locator('[data-person-id]').first().click();
    await board.locator('[aria-label="会员分组"]').fill('春季重点');
    await board.locator('[data-group]').click();
    assert.match(await board.innerText(),/已保存/);
    await tab('graphics');
    await board.locator('select').selectOption('eco');
    await tab('saves');
    await board.locator('[data-copy]').click();
    await board.getByText('已创建恢复点。').waitFor();
    const old = await page.evaluate(()=>GameEngine.state.money);
    await page.evaluate(()=>{GameEngine.state.money+=123;GameEngine.saveGame();});
    const restore=board.locator('[data-points] .county-plan').filter({hasText:'手动'}).getByText('恢复此进度');
    await restore.click();
    const confirm=page.locator('#r4ConfirmDialog');
    await confirm.getByRole('heading',{name:'恢复进度'}).waitFor();
    await confirm.locator('[data-r4-cancel]').click();
    assert.equal(await page.evaluate(()=>GameEngine.state.money),old+123);
    await restore.click();
    await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),confirm.locator('[data-r4-ok]').click()]);
    assert.deepEqual(await page.evaluate(()=>[GameEngine.state.money,GameEngine.state.members[0].dossierGroup,M3Tools.graphics.mode]),[old,'春季重点','eco']);
    assert.equal(await page.evaluate(()=>GameEngine.enterSandbox('fresh').ok),true);
    await page.evaluate(()=>{GameUI.openSandboxModal();});
    const start = await page.evaluate(()=>GameEngine.state.day);
    await page.getByText('⏩ 时间快进',{exact:true}).click();
    await page.click('#sbFastMonth');
    const progress = page.locator('#m3Progress');
    await progress.getByText('暂停',{exact:true}).click();
    const day = await page.evaluate(()=>GameEngine.state.day);
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(()=>GameEngine.state.day),day);
    await progress.getByText('继续',{exact:true}).click();
    await progress.waitFor({state:'detached',timeout:60000});
    assert.equal(await page.evaluate(()=>GameEngine.state.day),start+30);
    const report = await page.evaluate(async ()=>{
      const e=GameEngine,s=e.state;
      s.stats.totalIncome+=250;
      e.settleYearEnd();
      const report=s.annualReports[0];
      return [report.totalIncome>=250, (await M3Backups.list('practice')).every(x=>JSON.parse(x.data).saveMode==='practice')];
    });
    assert.deepEqual(report,[true,true]);
    const retention = await page.evaluate(async ()=>{
      const e = GameEngine;
      for (let n=0;n<5;n++) {
        e.state.money=12300+n;
        if (!await M3Backups.checkpoint(e,'手动')) return [];
      }
      const points = await M3Backups.list('practice');
      return points.filter(r=>r.reason==='手动').map(r=>JSON.parse(r.data).money);
    });
    assert.deepEqual(retention,[12304,12303,12302]);
    assert.deepEqual(errors,[]);
    console.log('PASS mobile desk, grouping, settings, backup restore, slot isolation, pause/resume and annual totals');
  } finally {await browser.close();}
})();
