'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
      const p=await b.newPage({viewport:{width,height}}),errors=[];
      p.on('pageerror',error=>errors.push(error.message));
      await p.route('https://fonts.googleapis.com/**',route=>route.abort());
      await p.goto(process.env.BASE_URL||'http://127.0.0.1:9482/',{waitUntil:'domcontentloaded'});
      await p.evaluate(()=>{
        const e=GameEngine;
        e.enterSandbox('fresh');
        const base=e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true});
        const person=(id,name,gender,age,district)=>({...base,id,name,gender,age,district,status:'single'});
        const actor=person('self','联络簿测试','F',32,'东街');
        const people=[
          ['hit','同名甲','F',26,'东街'],['wrongSex','同名乙','M',30,'东街'],['wrongAge','同名丙','F',36,'东街'],
          ['wrongPlace','同名丁','F',35,'西街'],['wrongStatus','同名戊','F',30,'东街'],['unknown','同名己','F',30,'东街'],
          ['job','其他人','M',25,undefined],['datingPeer','交往测试','M',32,'西街']
        ].map(x=>person(...x));
        e.state.members=[actor,...people];
        e.state.marriages=[];
        e.state.dating=[{male:people[7],female:people[4],id:'dating-test',affection:50}];
        e.state.friends=[];
        N2.select(GameUI,actor.id);
        people.slice(0,5).forEach(q=>N2.recognize(q));
      });
      await p.locator('[data-tab=dossiers]').click();
      const cards=p.locator('#n2ContactResults [data-person-id]');
      const ids=()=>cards.evaluateAll(rows=>rows.map(row=>row.dataset.personId));
      const field=key=>p.locator('[data-contact-filter='+key+']');
      const page=p.locator('#n2ContactPage');
      assert.equal(await cards.count(),5);
      await p.locator('#n2ContactPager [data-contact-page="1"]').click();
      assert.match(await page.innerText(),/2 \/ 2/);
      await p.locator('#n2ContactFilters summary').click();
      await field('district').selectOption('district:未登记');
      assert.deepEqual(await ids(),['job']);
      await field('district').selectOption('district:东街');
      await field('gender').selectOption('F');
      await field('age').selectOption('26-35');
      await field('status').selectOption('single');
      await p.locator('#n2ContactScope').selectOption('known');
      await p.locator('#n2FindPerson').fill('同名');
      assert.deepEqual(await ids(),['hit']);
      assert.match(await p.locator('#n2ContactFilterCount').innerText(),/4 项/);
      await p.evaluate(()=>GameUI.renderActiveTab());
      assert.deepEqual(await ids(),['hit']);
      await field('status').selectOption('dating');
      assert.deepEqual(await ids(),['wrongStatus']);
      await p.locator('#n2FindPerson').fill('无此人');
      assert.equal(await cards.count(),0);
      assert(await p.locator('#n2ContactsEmpty').isVisible());
      await p.locator('#n2ContactReset').click();
      assert.equal(await cards.count(),5);
      assert.match(await page.innerText(),/1 \/ 2/);
      assert.equal(await p.locator('#n2FindPerson').inputValue(),'');
      assert.equal(await p.locator('#n2ContactScope').inputValue(),'all');
      assert.equal(await field('district').inputValue(),'');
      assert.equal(await p.locator('#n2ContactReset').isVisible(),false);
      assert(await p.locator('.n2-contact-search').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('PASS contact search, filter intersection, missing district, reset and layout',width,height);
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
