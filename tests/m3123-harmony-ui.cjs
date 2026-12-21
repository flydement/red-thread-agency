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
        const aOnly=[{id:'o1',owner:a,row:{person:{id:'c',name:'赵姐'}}},{id:'o2',owner:a,row:{person:{id:'d',name:'王语'}}}];
        const mateOnly=[{id:'ox',owner:mate,row:{person:{id:'x',name:'不能泄露的姓名'}}}];
        const threads=[{id:'pa',participantIds:['a','e'],people:[a,{id:'e',name:'何苑'}]},
          {id:'px',participantIds:['b','g'],people:[mate,{id:'g',name:'配偶的隐藏对象'}]},
          {id:'pc',participantIds:['a','f'],people:[a,{id:'f',name:'已经结束的人'}],ended:true}];
        const all=[...aOnly,...mateOnly];
        window.scopes=[];window.endCalls=[];
        window.HouseholdRelations={adults:()=>true,profileOutsideCases:(eng,id)=>{window.scopes.push(['outside',id]);
          return all.filter(x=>x.owner.id===id&&!x.ended);},endByParticipant:(eng,id,actor,opts)=>{
          if(opts.confirmed!==true||actor!=='a'||id!=='o1')return {ok:false,msg:'拒绝'};
          window.endCalls.push(['outside',id,actor]);all.find(x=>x.id===id).ended=true;return {ok:true,msg:'第三者往来已结束'};
        }};
        window.PrivateCompanion={count:(eng,id)=>{window.scopes.push(['private-companion',id]);
          return threads.filter(x=>x.participantIds.includes(id)).length;},snapshot:()=>({threads}),end:(eng,id,actor,opts)=>{
          if(opts.confirmed!==true||actor!=='a'||id!=='pa')return {ok:false,msg:'拒绝'};
          window.endCalls.push(['private-companion',id,actor]);threads.find(x=>x.id===id).ended=true;return {ok:true,msg:'私密伴侣往来已结束'};
        }};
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
      const companion=page.getByRole('button',{name:/私密伴侣 本人参与 · 2 段/});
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
      await page.evaluate(()=>M3Marriage.open(ui));
      assert.doesNotMatch(await page.locator('#m3Marriage').innerText(),/不能泄露的姓名|配偶的隐藏对象|已经结束的人/);
      for(const [kind,who,relation] of [['outside','赵姐','第三者'],['private-companion','何苑','私密伴侣']]){
        const own=page.locator('article').filter({has:page.locator('[data-m3123-marriage-ledger="'+kind+'"]')});
        await own.locator('summary').click();
        await own.getByRole('button',{name:'结束与 '+who+' 的'+relation+'往来'}).click();
        const dialog=page.getByRole('dialog');
        assert.match(await dialog.innerText(),/不收费.*记录与子女计划保留/);
        await dialog.getByRole('button',{name:'取消'}).click();
        await own.getByRole('button',{name:'结束与 '+who+' 的'+relation+'往来'}).click();
        await dialog.getByRole('button',{name:'确认结束'}).click();
        assert.match(await page.locator('#m3MarriageFeedback').innerText(),/已结束/);
      }
      assert.deepEqual(await page.evaluate(()=>endCalls),[['outside','o1','a'],['private-companion','pa','a']]);
      await page.close();console.log('PASS',width,height);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
