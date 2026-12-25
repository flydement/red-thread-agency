'use strict';
// Decoration, weekly upkeep and home activities. Homes from older saves are never charged; no debt; one reward a day.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Home);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,H=A5Home,o={};
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,job:'教师',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,n2VisitPreference:true,willingness:80});
   const me=mk('me','本人甲','M'),wife=mk('wife','爱人乙','F'),pal=mk('pal','友人丙','M'),far=mk('far','生人丁','F');
   for(const p of [me,wife])p.status='married';for(const p of [pal,far])p.status='single';
   s.members=[pal,far];s.friends=[];s.dating=[];s.day=40;
   const m={id:'mar_t',male:me,female:wife,satisfaction:60,compatibility:70,children:[],monthsMarried:2,marriedDate:'第1年 1月5日 周一 · 上午',unrevealedSecrets:[]};s.marriages=[m];
   N2.select(GameUI,'me');N2.recognize(pal);N2.gainRapport('pal',30,{affection:false});
   const p=N2.profile('me'),home=()=>p.r4Housing88,cash=()=>p.personalBalance;p.personalBalance=100000;p.energy=90;
   const night=()=>{s.day++;p.energyDay=s.day;p.energy=50;R4Housing.recoverDay(e);return p.energy-50;};
   o.none=[H.act('movie').ok,H.decorate('rest').ok,H.upkeep('pay').ok];
   // a home from an older save: same recovery, never a fee
   p.r4Housing88={home:'apartment',mode:'own',start:1,upgrades:{bed:1,sofa:1,kitchen:0},lastRecovery:0};
   const m0=cash();o.old=[night(),night(),night(),cash()-m0,'decor' in home()];
   // decorating
   const m1=cash();o.deco=[H.decorate('nope').ok,H.decorate('rest').ok,m1-cash(),home().decor.until-s.day,H.decorate('rest').ok,home().upgrades.bed];
   o.boost=night()-o.old[0];
   // manual by default: it pauses without a charge, and the home keeps working
   const m2=cash();for(let i=0;i<8;i++)night();o.lapse=[m2-cash(),night()-o.old[0],H.summary(),home().home];
   o.pay=[H.upkeep('pay').ok,m2-cash(),home().decor.until-s.day,night()-o.old[0]];
   o.prepay=[H.upkeep('pay').ok,H.upkeep('pay').ok];
   // auto renewal: once per seven days, never twice for the same day, never into debt
   H.upkeep('auto');const u=home().decor.until,m3=cash();while(s.day<u-1)night();o.before=m3-cash();night();o.auto=[m3-cash(),home().decor.until-s.day];
   R4Housing.recoverDay(e);o.twice=m3-cash();for(let i=0;i<14;i++)night();o.two=m3-cash();
   p.personalBalance=100;for(let i=0;i<9;i++)night();o.poor=[cash(),night()-o.old[0],Boolean(home())];
   p.personalBalance=100000;N2.save();H.upkeep('pay');o.ledger=p.r4Wallet81?.rows?.[0]?.kind;
   // the real overnight route: charged once and labelled in the wallet
   home().decor.until=s.day+1;N2.save();const c9=cash(),d9=s.day;s.period=2;e.advancePeriod('测试');o.real=[s.day-d9,c9-cash(),home().decor.until-s.day,p.r4Wallet81.rows[0].kind];GameUI.closeModal?.();
   // activities: furniture, style bonus, shared once-a-day record with 回家看看
   p.energy=90;o.need=[H.actBlock('dinner'),H.actBlock('garden'),H.actBlock('kids')];
   H.decorate('family');p.energy=90;const sat=m.satisfaction,en=N2.getEnergy('me'),mv=H.act('movie');o.movie=[mv.ok,m.satisfaction-sat,en-N2.getEnergy('me'),H.act('movie').ok,N2Relations.household('mar_t','together',{activity:'cards'}).ok];
   s.day++;const s2=m.satisfaction;o.shared=[N2Relations.household('mar_t','together',{activity:'cards'}).ok,H.act('movie').ok,m.satisfaction-s2];
   s.day++;m.children=[{id:'kid',name:'小宝',age:4}];p.energy=90;const s3=m.satisfaction;o.kids=[H.act('kids').ok,m.satisfaction-s3];
   s.day++;const no=(set,undo)=>{set();const r=H.act('movie').ok;undo();return r;};
   o.rules=[no(()=>wife.n2VisitPreference=false,()=>wife.n2VisitPreference=true),no(()=>m.forced=true,()=>m.forced=false),no(()=>wife.countyHouseholdPressure=true,()=>wife.countyHouseholdPressure=false),no(()=>p.energy=2,()=>p.energy=90)];
   // guests: known people only, never the partner, once a day
   o.guests=H.guests().map(x=>x.id);const r0=N2.rapport('pal'),c0=cash();H.decorate('guest');const c1=cash();
   o.guest=[H.act('tea','far').ok,H.act('tea').ok,H.act('tea','pal').ok,N2.rapport('pal')-r0,c1-cash(),H.act('tea','pal').ok];
   // adult hosting: willing unattached adults only, asks first, shares the daily visit
   CountyChronicle.data(s).adults=true;H.decorate('rest');const N=A5NightGather;pal.gender='F';for(const x of [me,wife,pal])Object.assign(x,{orientation:'bisexual',privateDailyIntimacyPreference:true,openRelationshipPreference:true,openRelationshipMode:'yes'});
   const bar=(set,undo)=>{set();const r=H.actBlock('stay','pal');undo();return r;};s.day++;p.energy=90;
   o.adult=[N.available(),H.actBlock('stay','pal'),H.actBlock('stay')];
   o.bars=[bar(()=>pal.age=17,()=>pal.age=32),bar(()=>{pal.age=18;pal.job='高中生';},()=>{pal.age=32;pal.job='教师';}),bar(()=>pal.privateDailyIntimacyPreference=false,()=>pal.privateDailyIntimacyPreference=true),bar(()=>pal.orientation='same_sex',()=>pal.orientation='bisexual'),bar(()=>wife.openRelationshipMode='no',()=>wife.openRelationshipMode='yes')].map(Boolean);
   const until=want=>{do s.day++;while(N.yes(pal,s.day,'home:stay')!==want);p.energy=90;pal.energy=90;N2.profile('pal').energy=90;p.personalBalance=100000;};
   until(false);let r9=N2.rapport('pal'),x9=JSON.stringify(pal.privateHistory??null),q9=H.act('stay','pal');o.shy=[q9.ok,q9.agreed,/摇头/.test(q9.line),90-p.energy,N2.rapport('pal')-r9,JSON.stringify(pal.privateHistory??null)===x9,H.act('tea','pal').ok];
   until(true);r9=N2.rapport('pal');const w9=e.writeLiveSave,j9=()=>JSON.stringify([p,pal,me]);const b9=j9();e.writeLiveSave=()=>{throw Error('full');};o.hostFail=[H.act('stay','pal').ok,j9()===b9];e.writeLiveSave=w9;
   q9=H.act('stay','pal');o.host=[q9.ok,q9.agreed,p.energy<90,N2.rapport('pal')-r9,H.act('stay','pal').ok,q9.msg];
   // the partner: away, watching or joining, and only if willing
   const until2=(a,b)=>{do s.day++;while(N.yes(pal,s.day,'home:stay')!==a||N.yes(wife,s.day,'home:seat')!==b);p.energy=90;for(const x of [wife,pal]){x.energy=90;N2.profile(x.id).energy=90;}};
   const real=PrivateHistory.recordMany,crews=[];o.seats=[];window.PrivateHistory=Object.freeze({...PrivateHistory,recordMany:(e,l,x)=>{crews.push(l.map(y=>y.id).sort().join());return real(e,l,x);}});
   for(const [seat,ok] of [['away',true],['watch',true],['join',true],['join',false]]){until2(true,ok);const r=H.act('stay','pal',seat);o.seats.push([r.ok,r.seat||r.msg,/爱人乙/.test(r.line||'')]);}
   o.crews=crews;until2(true,true);const deny=(set,undo,seat='join')=>{set();const r=H.act('stay','pal',seat);undo();return r.ok;};
   o.noSeat=[deny(()=>{},()=>{},'nope'),deny(()=>wife.age=17,()=>wife.age=32),deny(()=>wife.privateDailyIntimacyPreference=false,()=>wife.privateDailyIntimacyPreference=true,'watch'),deny(()=>wife.orientation='hetero',()=>wife.orientation='bisexual')];
   s.day++;p.energy=90;r9=N2.rapport('pal');o.talk=[H.act('talk','pal').ok,90-p.energy,N2.rapport('pal')-r9];
   // a failed save changes nothing
   s.day++;p.energy=90;const snap=JSON.stringify([s.marriages,s.n2.profiles,s.n2.rapport]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};
   o.failed=[H.act('movie').ok,H.act('tea','pal').ok,H.decorate('rest').ok,H.upkeep('auto').ok,JSON.stringify([s.marriages,s.n2.profiles,s.n2.rapport])===snap];e.writeLiveSave=w;
   // moving out of a decorated place drops only the decoration
   p.personalBalance=5000000;o.move=[R4Housing.action('me','buy','courtyard').ok,home().decor===undefined,home().upgrades.sofa,H.actBlock('garden')];
   // a broken record is ignored
   o.bad=R4Housing.read({r4Housing88:{home:'room',mode:'own',start:1,decor:{style:'x',until:9}}}).decor===undefined;
   // ended rent: no more upkeep
   p.r4Housing88={home:'room',mode:'rent',start:s.day,until:s.day+2,upgrades:{},lastRecovery:0,decor:{style:'rest',until:s.day+2,auto:true}};const c5=cash();night();night();night();night();o.rent=c5-cash();
   p.r4Housing88={home:'courtyard',mode:'own',paid:2200000,start:1,upgrades:{bed:1,sofa:1,kitchen:1},lastRecovery:s.day};s.day++;p.energy=95;
   e.saveGame();return o;
  });
  assert.deepEqual(o.none,[false,false,false]);
  assert.deepEqual(o.old,[16,16,16,0,false]);assert.deepEqual(o.deco,[false,true,6000,7,false,1]);assert.equal(o.boost,5);
  assert.deepEqual(o.lapse,[0,0,'装修待维护','apartment']);assert.deepEqual(o.pay,[true,150,7,5]);assert.deepEqual(o.prepay,[true,false]);
  assert.equal(o.before,0);assert.deepEqual(o.auto,[150,7]);assert.equal(o.twice,150);assert.equal(o.two,450);assert.deepEqual(o.poor,[100,0,true]);assert.equal(o.ledger,'home_upkeep');assert.deepEqual(o.real,[1,150,7,'home_upkeep']);
  assert.deepEqual(o.need,['需要厨房设备','需要小院住宅','家里还没有孩子。']);
  assert.deepEqual(o.movie,[true,4,3,false,false]);assert.deepEqual(o.shared,[true,false,3]);assert.deepEqual(o.kids,[true,5]);assert.deepEqual(o.rules,[false,false,false,false]);
  assert.deepEqual(o.guests,['pal']);assert.deepEqual(o.guest,[false,false,true,5,20,false]);assert.deepEqual(o.failed,[false,false,false,false,true]);
  assert.deepEqual(o.adult,[true,'','']);assert.deepEqual(o.bars,[true,true,true,true,true]);assert.deepEqual(o.shy,[true,false,true,2,2,true,false]);assert.deepEqual(o.hostFail,[false,true]);assert.deepEqual(o.host.slice(0,5),[true,true,true,4,false],o.host[5]);assert.deepEqual(o.talk,[true,4,4]);assert.deepEqual(o.seats,[[true,'away',true],[true,'watch',true],[true,'join',true],[true,'away',true]]);assert.deepEqual(o.crews,['me,pal','me,pal','me,pal,wife','me,pal']);assert.deepEqual(o.noSeat,[false,false,false,false]);
  assert.deepEqual(o.move,[true,true,1,'']);assert(o.bad);assert.equal(o.rent,0);

  // by hand after a reload
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('housing');});
  const el=page.locator('.r488-housing');const choose=async(kind,id)=>{await el.locator('[data-home-open='+kind+']').click();await el.locator('[data-home-choose='+kind+'][data-id='+id+']').click();};
  assert.equal(await el.locator('[data-home-choose]:visible').count(),0,'closed until asked');await choose('act','garden');assert(await el.locator('[data-home-host]').isHidden());await el.locator('[data-home-act=garden]').click();
  assert.match(await el.locator('[data-home-msg]').innerText(),/月季[\s\S]*家庭满意度 \+4/);assert(await el.locator('[data-home-choose=act][data-id=dinner]').evaluate(x=>x.disabled&&x.querySelector('small').textContent.length>3));
  await choose('act','stay');assert.equal(await el.locator('[data-home-guest]').count(),1);assert.match(await el.locator('[data-home-act=stay]').innerText(),/亲密招待[\s\S]*先问对方/);await el.locator('[data-home-seat][data-freeplay-pick=watch]').click();assert.equal(await el.locator('[data-home-seat][aria-pressed=true]').innerText().then(x=>/旁观/.test(x)),true);await el.locator('[data-home-mate]').evaluate(x=>x.scrollIntoView({block:'end'}));if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'c.png'});
  await choose('act','table');await el.locator('[data-home-find]').fill('没有这个人');assert.match(await el.locator('[data-home-list]').innerText(),/没有找到/);await el.locator('[data-home-find]').fill('友人');await el.locator('[data-home-guest=pal]').check();assert.equal(await el.locator('[data-home-who]').innerText(),'友人丙');assert(await el.locator('[data-home-host] .a5-face').first().isVisible());assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));assert(await el.locator('[data-home-guest=pal]').evaluate(x=>x.offsetWidth<=20&&x.closest('label').querySelector('span:last-child').offsetWidth>40),'the name has room');await el.locator('[data-home-act=table]').click();assert.match(await el.locator('[data-home-msg]').innerText(),/友人丙连添了两碗饭/);
  if(process.env.SHOT){await page.screenshot({path:process.env.SHOT+width+'a.png'});}
  assert(!(await el.locator('[data-home-fee=auto]').isVisible().catch(()=>false)));await page.locator('[data-view-tab=decor]').click();  await choose('style','family');await el.locator('[data-home-style=family]').click();await el.locator('[data-home-fee=auto]').click();
  assert(await el.locator('[data-home-msg]').evaluate(x=>{const r=x.getBoundingClientRect(),b=x.closest('.r4-standard-modal-body').getBoundingClientRect();return r.top>=b.top&&r.bottom<=b.bottom;}),'the result is on screen');
  assert.match(await el.locator('.a5-tg-day').innerText(),/团圆[\s\S]*自动续费/);assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  if(process.env.SHOT){await el.locator('.a5-tg-day').evaluate(x=>{const b=x.closest('.r4-standard-modal-body');b.scrollTop+=x.getBoundingClientRect().top-b.getBoundingClientRect().top-120;});await page.screenshot({path:process.env.SHOT+width+'b.png'});}
  await page.evaluate(()=>{GameUI.closeModal();N2Relations.family(GameUI,GameEngine.state.marriages[0]);});
  assert.match(await page.locator('#n2FamilyPanel').innerText(),/一起打理小院 · 明天再来/);assert(!(await page.locator('#n2FamilyPanel').innerText()).includes('undefined'));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 home: decoration, upkeep, activities, old homes, no debt, rollback and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
