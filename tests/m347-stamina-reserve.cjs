'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try {
    for(const viewport of [{width:320,height:760},{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
      const p=await browser.newPage({viewport}),errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**',r=>r.abort());
      await p.goto(process.env.BASE_URL||'http://127.0.0.1:9311',{waitUntil:'domcontentloaded'});
      const [id,peer]=await p.evaluate(()=>{
        const e=GameEngine;e.enterSandbox('fresh');e.state.day=10;
        const make=(name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,age:32,status:'single'});
        const a=make('精力测试甲','F'),b=make('普通角色乙','M');
        e.state.members=[a,b];N2.select(GameUI,a.id);N2.recognize(b);
        Object.assign(N2.profile(a.id),{energy:70,personalBalance:1000});N2.save();
        return [a.id,b.id];
      });
      const current=()=>p.evaluate(id=>N2.getEnergy(id),id);
      await p.evaluate(()=>N2.openOwnProfile(GameUI));
      await p.locator('#n2OwnGoSettings').click();
      await p.locator('#n2ProfileUnspokenSecrets summary').click();
      await p.locator('#n2ProfileOpenSecrets').click();
      const preset=p.locator('[data-secret-preset]').filter({hasText:'超强精力者'});
      await preset.click();
      assert.equal(await preset.getAttribute('aria-pressed'),'true');
      assert.equal(await current(),570);
      assert.equal(await p.evaluate(([id,peer])=>{
        const e=GameEngine;return e.evaluateUnspokenSecretBonus(N2.lookup(id),N2.lookup(peer)).chance;
      },[id,peer]),0);
      await p.locator('#n2SecretBackProfile').click();
      await p.locator('#n2SettingsProfile').click();
      assert.match(await p.locator('.profile-attr-card').filter({hasText:'精力'}).innerText(),/570\/600/);
      const spent=await p.evaluate(id=>[N2.spendEnergy(id,120,'工作').after,N2.profile(id).energy],id);
      assert.deepEqual(spent,[450,70]);
      await p.evaluate(id=>{GameEngine.addUnspokenSecret(id,'备用名称','stamina_reserve');N2.save();},id);
      assert.equal(await current(),450);
      await p.reload({waitUntil:'domcontentloaded'});assert.equal(await current(),450);
      const toggle=await p.evaluate(id=>{
        N2.removeUnspokenSecret(id,'备用名称');N2.removeUnspokenSecret(id,'超强精力者');
        const before=N2.getEnergy(id);
        N2.addUnspokenSecret(id,'超强精力者');return [before,N2.getEnergy(id)];
      },id);
      assert.deepEqual(toggle,[70,450]);
      await p.evaluate(()=>N2Street.open(GameUI,'hongxing'));
      await p.locator('[data-n2-street=hongxing]').click();
      await p.locator('[data-n2-street=stirfry]').click();
      assert(await current()>450);
      const after=await p.evaluate(([id,peer])=>{
        const before=N2.getEnergy(id);N2.dailyEnergyRecover(11);const once=N2.getEnergy(id);
        N2.dailyEnergyRecover(11);const twice=N2.getEnergy(id);
        const publicView=N2.energyMarkup(id,false);
        N2.setEnergy(id,-100);const down=N2.getEnergy(id);N2.setEnergy(id,0);N2.dailyEnergyRecover(12);
        return [once>before,once===twice,publicView.includes('/100'),down,N2.getEnergy(id),N2.getEnergy(peer)];
      },[id,peer]);
      assert.deepEqual(after,[true,true,true,-100,0,100]);
      await p.evaluate(()=>N2Street.clinic(GameUI));
      await p.locator('[data-n2-street=recovery]').click();
      assert.equal(await current(),600);
      assert.deepEqual(errors,[]);
      console.log('PASS',viewport.width,viewport.height,'reserve enable/consume/save/toggle/recover, solo privacy and cap');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
