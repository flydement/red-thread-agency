'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[390,844],[844,390],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5Residents&&window.N2);
  const result=await page.evaluate(()=>{
   const e=GameEngine,R=A5Residents;e.enterSandbox('fresh');const s=e.state;
   const mk=(name,age=32)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,populationNewcomer:true}),{name,age,status:'single',greeted:true,patience:1});
   const actor=mk('当前玩家'),fav=mk('收藏居民'),ordinary=mk('普通居民');
   s.members=[actor,fav,ordinary];s.friends=[];s.dating=[];s.marriages=[];s.walkIns=[];s.sceneCandidates={};
   N2.select(GameUI,actor.id);N2.toggleFavorite(fav.id);
   const originalSave=e.saveGame;e.saveGame=()=>false;
   let failed,failedStill;
   try{failed=N2.toggleFavorite(fav.id);failedStill=s.n2.favorites.includes(fav.id);}finally{e.saveGame=originalSave;}
   if(failed.ok||!failedStill)throw Error('failed favorite change must not be reported or applied');
   e.settleWeekly();const weekly=[Boolean(N2.lookup(actor.id)),Boolean(N2.lookup(fav.id)),Boolean(N2.lookup(ordinary.id)),fav.patience];
   const randomDeath=mk('随机居民甲');s.members.push(randomDeath);
   R.setup({death:{on:true,rate:100,picks:[]},move:{on:false}});
   R.dawn(e,()=>0);
   const death=[Boolean(N2.lookup(fav.id)),Boolean(N2.lookup(randomDeath.id))];
   // Family random move cannot take a favorite away via their spouse.
   CountyChronicle.sandboxStory(e,'family');const m=s.marriages[0];N2.toggleFavorite(m.female.id);
   const randomMove=mk('随机居民乙');s.members.push(randomMove);
   R.setup({death:{on:false},move:{on:true,rate:100,how:'family',picks:[]}});
   R.dawn(e,()=>0);
   const move=[Boolean(N2.lookup(fav.id)),Boolean(N2.lookup(randomMove.id)),Boolean(N2.lookup(m.female.id)),Boolean(N2.lookup(m.male.id))];
   R.setup({move:{on:false},natural:true});
   fav.age=99;s.day=31;R.naturalCycle(e,{rng:()=>0});
   const at99=Boolean(N2.lookup(fav.id));
   fav.age=100;s.day=61;R.naturalCycle(e,{rng:()=>0});
   const gone=s.a5Departed[fav.id],preserved=s.n2.favorites.includes(fav.id);
   // Older saves can have a missing favorite without a surviving full character.
   s.n2.favorites.push('legacy-missing-favorite');
   e.saveGame();N2.chooser(GameUI);
   return {weekly,death,move,at99,age:gone?.age,cause:gone?.cause,preserved,favId:fav.id};
  });
  assert.deepEqual(result.weekly,[true,true,false,1]);assert.deepEqual(result.death,[true,false]);assert.deepEqual(result.move,[true,false,true,true]);
  assert(result.at99&&result.preserved);assert.equal(result.age,100);assert.equal(result.cause,'natural');
  const history=page.getByText('历史或暂不可选择的收藏',{exact:false});await history.click();
  assert(await page.getByText('收藏居民 · 自然离世 · 100 岁',{exact:true}).isVisible());
  assert(await page.getByText('历史收藏 2 · 人物不在册，旧存档可能已缺失该档案',{exact:true}).isVisible());
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world&&window.N2);
  assert.equal(await page.evaluate(id=>GameEngine.state.n2.favorites.includes(id)&&GameEngine.state.a5Departed[id]?.age===100,result.favId),true);
  assert.deepEqual(errors,[]);console.log('PASS',width,height,'favorite patience retention, random departure and family protection, age 100 archive and reload');await page.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
