'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {chromium}=require('playwright');
const local=file=>path.join(__dirname,'..',file);
const code=(file)=>fs.readFileSync(local(file),'utf8');
{
  const male={id:'m',gender:'M',age:28},female={id:'f',gender:'F',age:28},teen={id:'t',age:17,gender:'M'};
  const duplicate={...male};
  const people=[male,female,teen];
  const w={FamilyLife:{roster:()=>new Map([['m',[male,duplicate]],['f',[female]],['t',[teen]]])}};
  vm.runInContext(code('js/engine.js'),vm.createContext({window:w}));
  const e=w.GameEngine;
  e.state={members:people,marriages:[],n2:{profiles:{}}};e.saveGame=()=>true;
  assert(e.getUnspokenSecretPresets(male).includes('我是阳痿'));assert(!e.getUnspokenSecretPresets(male).includes('石女一个'));
  assert(e.getUnspokenSecretPresets(female).includes('石女一个'));assert(!e.getUnspokenSecretPresets(female).includes('我是阳痿'));
  assert(!e.getUnspokenSecretPresets(teen).includes('我是阳痿'));
  assert.equal(e.addUnspokenSecret('m','石女一个').ok,false);
  assert.equal(e.addUnspokenSecret('f','我是阳痿','foreign').ok,false);
  assert.equal(e.addUnspokenSecret('t','我是阳痿').ok,false);
  assert.equal(e.addUnspokenSecret('m','自填文字','male_intimacy_difficulty').ok,false);
  assert.equal(e.addUnspokenSecret('m','我是阳痿').ok,true);
  assert.equal(e.addUnspokenSecret('f','石女一个').ok,true);
  assert.equal(e.getUnspokenSecretEntries('m')[0].effect,'male_intimacy_difficulty');
  assert.equal(e.getUnspokenSecretEntries('f')[0].effect,'female_intimacy_difficulty');
  assert.equal(duplicate.unspokenSecrets[0].effect,'male_intimacy_difficulty');
  assert.equal(e.state.n2.profiles['p:m'].unspokenSecrets[0].effect,'male_intimacy_difficulty');
  const changes=e.evaluateUnspokenSecretBonus(male,female);
  assert.deepEqual([changes.score,changes.chat,changes.chance],[0,0,0]);
  male.age=17;assert.equal(e.getUnspokenSecretEntries('m').length,0);male.age=28;
  assert.equal(e.removeUnspokenSecret('m','我是阳痿').ok,true);assert.equal(e.getUnspokenSecretEntries('m').length,0);
  assert.equal(e.addUnspokenSecret('m','随手记下','foreign').ok,true);
  assert.equal(e.getUnspokenSecretEntries('m')[0].effect,'foreign');
  console.log('PASS secret age/gender constraints, snapshot, removal and no unrelated bonus');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height,cols] of [[320,760,2],[390,844,2],[844,390,4],[1280,900,4]]){
      const page=await browser.newPage({viewport:{width,height}});
      await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}#modalSheet{width:min(96vw,55rem);margin:auto;max-height:80vh;overflow:auto}</style><div id="modalSheet"></div><div id="deskBody"><div id="pane-manage"></div></div>');
      await page.addStyleTag({path:local('styles-n2-life.css')});
      await page.addScriptTag({path:local('js/m3Marriage.js')});
      await page.evaluate(()=>{
        const a={id:'a',name:'苏禾',age:28,gender:'F',trust:80,unspokenSecrets:['石女一个']};
        const mate={id:'b',name:'小陆',age:29,gender:'M',trust:77,unspokenSecrets:['我是阳痿']};
        const m={id:'m',male:mate,female:a,satisfaction:71,compatibility:80,harmony:54};
        const state={day:7,marriages:[m]};
        window.GameEngine={state,isMarriageArchived:()=>false};
        window.N2={actor:()=>a,playable:p=>Boolean(p?.id),balance:()=>600};
        const aOnly={outside:[{owner:a.id},{owner:a.id}],private:[{owner:a.id}]},mateOnly={outside:[{owner:mate.id}],private:[{owner:mate.id},{owner:mate.id}]};
        const all=[aOnly,mateOnly];
        window.scopes=[];
        window.HouseholdRelations={adults:()=>true,profileOutsideCases:(eng,id)=>{window.scopes.push(['outside',id]);
          return all.flatMap(x=>x.outside).filter(x=>x.owner===id);}};
        window.PrivateCompanion={count:(eng,id)=>{window.scopes.push(['private-companion',id]);
          return all.flatMap(x=>x.private).filter(x=>x.owner===id).length;}};
        window.RelationshipDisclosure={list:()=>({options:[]})};
        window.MarriageReconciliation={pending:()=>false};
        window.M3123Harmony={value:(eng,x)=>x.harmony};
        window.ui={escapeAttr:String,openModal(s){document.getElementById('modalSheet').innerHTML=s;},
          closeModal(){document.getElementById('modalSheet').innerHTML='';},setTab(tab){window.target=[tab,this.manageSubTab];}};
        M3Marriage.open(ui);
      });
      const card=page.locator('.m3123-marriage-metrics div');
      assert.equal(await card.count(),4);
      assert.equal(await page.locator('[data-m3123-harmony]').innerText(),'54 / 100');
      const positioning=await card.evaluateAll(els=>els.map(el=>[Math.round(el.getBoundingClientRect().top),Math.round(el.getBoundingClientRect().width)]));
      assert.equal(positioning.filter(x=>x[0]===positioning[0][0]).length,cols);
      assert(Math.max(...positioning.map(x=>x[1]))-Math.min(...positioning.map(x=>x[1]))<=1);
      await page.getByText('和谐度规则',{exact:true}).click();
      assert.match(await page.locator('.m3123-harmony-rules').innerText(),/每日 −10.*每次 \+1/);
      assert.match(await page.locator('.m3123-harmony-rules').innerText(),/连续 7 个游戏日.*第 8 天/);
      assert.doesNotMatch(await page.locator('#m3Marriage').innerText(),/石女一个|我是阳痿/);
      assert.equal(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
      const outside=page.getByRole('button',{name:/第三者 本人参与 · 2 段/});
      const companion=page.getByRole('button',{name:/私密伴侣 本人参与 · 1 段/});
      assert.deepEqual(await page.evaluate(()=>scopes),[['outside','a'],['private-companion','a']]);
      await outside.click();
      assert.deepEqual(await page.evaluate(()=>target),['manage','outside']);
      assert.equal(await page.locator('#m3Marriage').count(),0);
      await page.evaluate(()=>M3Marriage.open(ui));
      await companion.click();
      assert.deepEqual(await page.evaluate(()=>target),['manage','private-companion']);
      await page.evaluate(()=>{M3Marriage.open(ui);GameEngine.state={...GameEngine.state};});
      await outside.click();
      assert.deepEqual(await page.evaluate(()=>target),['manage','private-companion']);
      assert.equal(await page.locator('#m3Marriage').count(),1);
      await page.close();console.log('PASS',width,height);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
