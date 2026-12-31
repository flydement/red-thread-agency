const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
    const e=GameEngine;
    const ch=e.state.members.find(p=>p.age>=18);
    if(!ch)throw Error('adult test member missing');
    Object.assign(ch,{mainTrait:'honest',hiddenTrait:'secret_savings',unlockedHidden:true});
    GameUI.openCharacterProfileModal(ch.id);
    const props=e.state.inventory.prop_trait_coach||0, cash=e.state.money;
    for(const opts of [{},{targetTrait:'honest'},{targetTrait:'__proto__'}]){
      if(e.useShopProp(ch.id,'prop_trait_coach',opts).ok||e.state.money!==cash||(e.state.inventory.prop_trait_coach||0)!==props||ch.mainTrait!=='honest')throw Error('invalid coaching changed state');
    }
    if(!e.useShopProp(ch.id,'prop_trait_coach',{targetTrait:'flirtatious'}).ok||ch.mainTrait!=='flirtatious'||ch.hiddenTrait!=='secret_savings')throw Error('explicit adult coaching broken');
    const minor=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
    minor.age=17;minor.status='single';e.state.members.push(minor);
    if(e.useShopProp(minor.id,'prop_trait_coach',{targetTrait:'flirtatious'}).ok)throw Error('minor allowed adult trait');
  });
  // The attribute editor is now a collapsed <details id="profileAttributeEditor">; open it like a player would.
  await page.locator('#profileAttributeEditor > summary').click();
  const select=page.locator('#profileTargetTrait');
  assert.equal(await select.isVisible(),true);
  assert.equal(await select.inputValue(),'');
  assert.match(await select.locator('option').first().innerText(),/请选择新性格/);
  assert.equal(await select.getByText(/自动蜕变/).count(),0);
  assert.equal(await select.getByText('风骚',{exact:true}).count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS manual coaching and adult-only flirtatious trait; no random option or accidental charges');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
