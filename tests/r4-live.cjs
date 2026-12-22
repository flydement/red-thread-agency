'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const steps={
  async 12(page){
    const results=await page.evaluate(()=>{
      const e=GameEngine;
      e.enterSandbox('fresh');
      CountyChronicle.setAdults(e,true);
      CountyChronicle.sandboxStory(e,'family');
      const m=e.state.marriages[0];
      m.outsideRelations=['alpha','beta'].map(id=>({id,lead:'male',state:'hidden',person:{id,name:id,age:30}}));
      const scan=viewerId=>{
        const opts={viewerId,isMatchmaker:false};
        return JSON.stringify([R4Index.getFamily(e,m.id,opts),R4Index.getFamilies(e,opts),
          ...['marriage','third_party'].map(type=>R4Index.getRelationsByType(e,type,opts))]);
      };
      const bystander=scan('visitor'), party=scan('alpha');
      const before=R4Index.stats(e).hits;
      const links=GameUI.currentProfileRelationships(m.male.id,{viewerId:'visitor',isMatchmaker:false});
      const hit=R4Index.stats(e).hits>before;
      m.outsideRelations[1].exposed=true;
      return [!bystander.includes('alpha')&&!bystander.includes('beta'),party.includes('alpha')&&!party.includes('beta'),
        hit,links.every(x=>x.kind!=='third_party'),scan('visitor').includes('beta')];
    });
    assert.deepEqual(results,[true,true,true,true,true]);
  },
};
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const n of process.argv.length>2?process.argv.slice(2):Object.keys(steps)){
      const p=await browser.newPage(),errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**',r=>r.abort());
      await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>GameUI.world);
      await steps[n](p);
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('PASS R4.'+n);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
