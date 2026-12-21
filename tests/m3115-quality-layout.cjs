const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;font:16px sans-serif}main{max-width:620px;margin:auto;padding:12px;box-sizing:border-box}summary{cursor:pointer}</style><main id="profile"></main>');
   await page.addStyleTag({path:path.join(root,'styles-m386-experience.css')});
   for(const f of ['m386ExperienceDetails','m3115IntimacyQuality'])
    await page.addScriptTag({path:path.join(root,'js',f+'.js')});
   await page.evaluate(()=>{
    const e={state:{m36Experience:{'p:test':{quality115:{sum:'242',bins:['0','1','1','2']},details386:{acts:{hand:'19',oral:'1000'}}}}}};
    document.querySelector('#profile').innerHTML=M3115IntimacyQuality.markup(e,'test');
   });
   assert.match(await page.locator('#m3115Satisfaction summary').innerText(),/60\.5 分/);
   await page.locator('#m3115Satisfaction summary').click();
   assert.equal(await page.locator('#m3115Satisfaction .m386-metric').count(),4);
   await page.getByText('分类经验',{exact:false}).first().click();
   assert.equal(await page.locator('details[open] .m386-metric').count(),22);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.equal(await page.evaluate(()=>Array.from(document.querySelectorAll('.m386-metric')).every(el=>el.scrollWidth<=el.clientWidth+1)),true);
   await page.close();
  }
  console.log('M3.115 满意度与分类经验卡片：4 个视口通过');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
