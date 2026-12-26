'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await b.newPage();
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5AutoPlay);
  const stats=await page.evaluate(days=>{
    const e=GameEngine,T=A5AutoPlay;e.enterSandbox('fresh');
    const s=e.state;s.members=Array.from({length:1000},(_,i)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'test'+i,status:'single',age:30}));
    N2.select(GameUI,'test0');N2.profile('test0').personalBalance=10000;
    if(!T.setup({enabled:true,romance:false,marry:false,children:false,divorce:false,study:false}).ok)throw Error('setup');
    let writes=0,rosters=0,draws=0;const write=e.writeLiveSave,roster=FamilyLife.roster,draw=GameUI.renderAll;
    FamilyLife.roster=function(...args){rosters++;return roster.apply(this,args)};
    GameUI.renderAll=function(...args){draws++;return draw.apply(this,args)};
    e.writeLiveSave=function(...args){writes++;return write.apply(this,args)};
    const start=performance.now(),r=T.autoPlayDays(days),ms=Math.round(performance.now()-start);
    return {ok:r.ok,days:r.days,writes,rosters,draws,ms,reports:T.config().reports.length,msg:r.msg};
  },Number(process.env.A5_DAYS||7));
  console.log(stats);assert(stats.ok);assert.equal(stats.days,Number(process.env.A5_DAYS||7));assert.equal(stats.writes,1);assert(stats.reports<=30);
  assert(stats.rosters<300*(stats.days+1),'per-person roster rebuild');assert(stats.draws<=1,'intermediate screen redraws');
  await page.evaluate(()=>{
    const s=GameEngine.state,[a,b,c,d,guest]=s.members;
    s.members=[d];
    s.marriages=[{id:'pair',male:a,female:b,outsideRelations:[{person:c,lead:'male',state:'hidden'}]}];
    s.friends=[];s.dating=[];
    s.privateCompanionThreads=[{id:'secret',guest,participantIds:[a.id,guest.id],affinity:60}];
    s.n2.rapport={};
    const people=[a,b,c,d,guest];
    const read=()=>people.map(p=>[N2.status(p.id),N2.known(p.id)]);
    const verify=(viewer)=>{
      s.n2.actorId=viewer.id;
      if(N2.actor()?.id!==viewer.id)throw Error('missing viewer');
      const before=read(),after=N2.withDirectory(()=>N2.withDirectory(read));
      if(JSON.stringify(before)!==JSON.stringify(after))throw Error('different contacts in indexed view');
      return after;
    };
    if(verify(a)[4][0]!=='私密伴侣'||verify(b)[4][0]!=='街坊')throw Error('private guest scope');
    if(!verify(c)[0][1]||verify(c)[1][1])throw Error('hidden relationship scope');
    try{N2.withDirectory(()=>{throw Error('interrupt')})}catch{}
    s.marriages[0].outsideRelations[0].state='public';
    if(!verify(c)[1][1])throw Error('stale public relationship');
    s.friends=[{id:'friends',male:a,female:d}];
    if(verify(a)[3][0]!=='朋友')throw Error('new friendship');
    s.dating=s.friends;s.friends=[];
    if(verify(a)[3][0]!=='交往')throw Error('stale friendship');
  });
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
