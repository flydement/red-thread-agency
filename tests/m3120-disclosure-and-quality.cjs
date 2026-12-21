'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9443/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:32,gender,status:'single'});
   const people=[make('sender','F'),make('recipient','M'),make('outsider','M')];
   e.state.members=people;e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,'sender');N2.gainRapport('recipient',25);N2.profile('sender').preferred3111=['hand'];N2.save();
   N2Conversation.open(GameUI,N2.lookup('recipient'));
  });
  const fold=p.locator('#n2VoluntaryDisclosure');
  await fold.locator('summary').click();
  assert.equal(await fold.locator('[data-n2-disclosure]').count(),2);
  assert.equal(await fold.locator('[data-m3120-offer]').count(),1);
  assert.deepEqual(await fold.locator('.m3120-disclosure-group h4').allTextContents(),['关系与边界']);
  const boundary=fold.locator('[data-m3120-offer="boundaries"]');
  assert.ok(await boundary.getByRole('button').isDisabled());
  await boundary.getByRole('checkbox').check();
  assert.equal(await fold.locator('[data-m3120-offer="currentBond"]').count(),0);
  await boundary.getByRole('button').click();
  assert.match(await boundary.innerText(),/待对方答复/);
  await p.evaluate(()=>{
   const data=GameEngine.state.n2Conversation;
   if(data.requests.length!==1||data.requests[0].kind!=='boundaries'||data.requests[0].snapshot)throw Error('premature disclosure');
   if(N2Conversation.request('recipient','currentBond').ok)throw Error('unexpected ability to ask for sender-only category');
   for(const key of ['private','children','pastBond','currentBond'])
     if(N2Conversation.offer('recipient',key,{confirmed:true}).ok)throw Error('empty category still allowed: '+key);
   N2.profile('sender').preferred3111=[];
   N2.select(GameUI,'outsider');
   if(N2Conversation.respond(data.requests[0].id,true).ok)throw Error('wrong recipient');
   N2.select(GameUI,'recipient');N2Conversation.mail(GameUI);
  });
  assert.equal(await p.locator('#n2DisclosureMail').getByText('手交',{exact:false}).count(),0);
  const replies=p.locator('.m3154-mail-actions button');
  assert.equal(await replies.count(),2);
  const boxes=await replies.evaluateAll(nodes=>nodes.map(n=>[n.getBoundingClientRect().width,n.getBoundingClientRect().height,n.scrollWidth,n.clientWidth,getComputedStyle(n).whiteSpace]));
  assert(Math.abs(boxes[0][0]-boxes[1][0])<=1);
  assert(boxes.every(([,h,s,c,w])=>h>=44&&s<=c+1&&w==='nowrap'));
  assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await p.getByRole('button',{name:'我愿意听取'}).click();
  assert.ok(await p.locator('#n2DisclosureMail').getByText('本人偏好：手交',{exact:true}).isVisible());
  assert.ok(await p.locator('#n2DisclosureMail').getByText(/仍需当次确认/).isVisible());
  await p.evaluate(()=>{N2.select(GameUI,'sender');N2.openOwnProfile(GameUI);});
  const card=p.locator('.m3115-quality');
  await card.getByText('分类经验',{exact:false}).first().click();
  assert.equal(await card.locator('details[open] .m386-metric:visible').count(),21);
  assert.equal(await card.locator('details[open] .m386-metrics').evaluate(el=>{
   const [a,b,c]=Array.from(el.children).map(item=>item.getBoundingClientRect());
   return getComputedStyle(el).display==='grid'&&Math.abs(a.top-b.top)<2&&c.top>a.bottom&&b.left>a.right;
  }),true);
  assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.deepEqual(errors,[]);
  await p.close();
 }
 console.log('M3.120 分类卡双列与自愿坦白单项、指定接收人、快照，4 个视口通过');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
