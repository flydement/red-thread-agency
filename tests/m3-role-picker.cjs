'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://fonts.googleapis.com/**',r=>r.abort());
      await page.goto(process.env.BASE_URL||'http://127.0.0.1:9071',{waitUntil:'domcontentloaded'});
      const {first,second}=await page.evaluate(()=>{
        const e=GameEngine,s=e.state;
        const make=name=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),{
          name,age:28,status:'single',needsParentConfirm:false
        });
        const a=make('秦选择'),b=make('宋换人');
        Object.assign(s,{members:[a,b],marriages:[],friends:[],dating:[]});
        N2.select(GameUI,a.id);
        return {first:a.id,second:b.id};
      });
      const role=page.locator('#n2ActorButton'), search=page.locator('#n2ActorSearch');
      const picker=page.locator('#n2ActorSelect'), confirm=page.locator('#n2ActorConfirm');
      await role.click();
      assert.equal(await picker.inputValue(),first);
      await search.pressSequentially('zzz');
      assert.equal(await confirm.isDisabled(),true,'successive unmatched keystrokes cannot arm switching to the office');
      assert.equal(await page.locator('[data-n2-pick=""]').getAttribute('aria-pressed'),'false');
      assert.equal(await page.evaluate(()=>N2.actor().name),'秦选择');
      await search.fill('');
      assert.equal(await picker.inputValue(),first,'clearing the filter restores the role draft');
      assert.equal(await confirm.isEnabled(),true);
      await picker.selectOption(second);
      await search.fill('秦选择');
      assert.equal(await confirm.isDisabled(),true);
      await search.fill('宋换人');
      assert.equal(await picker.inputValue(),second,'a manually chosen draft survives exclusion and returns with its result');
      await confirm.click();
      await role.click();
      await search.pressSequentially('zz');
      assert.equal(await confirm.isDisabled(),true);
      await page.locator('[data-n2-pick=""]').click();
      assert.equal(await confirm.isEnabled(),true,'an explicit office pick remains possible with any filter');
      await confirm.click();
      assert.match(await role.innerText(),/红娘/);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(`PASS ${width}×${height} role drafts survive search, office switch must be deliberate`);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
