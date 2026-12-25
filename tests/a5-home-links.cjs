'use strict';
// Souvenir shelf, kitchen fish feast, and the next-day reminder of last night.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5Home&&window.A5Trip&&window.A5Fish);
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,o={};
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,job:'教师',orientation:'hetero',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2VisitPreference:true,privateDailyIntimacyPreference:true});
   const me=mk('me','本人甲','M'),wife=mk('wife','爱人乙','F'),pal=mk('pal','友人丙','F');
   me.status=wife.status='married';
   s.members=[pal];s.friends=[];s.dating=[];s.day=40;
   s.marriages=[{id:'m1',male:me,female:wife,satisfaction:70,compatibility:70,children:[],monthsMarried:2,marriedDate:'第1年 1月5日'}];
   CountyChronicle.setAdults(e,true);N2.select(GameUI,'me');N2.recognize(pal);N2.gainRapport('pal',30,{affection:false});
   const p=N2.profile('me');p.personalBalance=5000;p.energy=80;p.energyDay=s.day;
   p.a5Trips=[{to:'sea',from:10,back:13,mate:'',gifted:''}];
   o.noHome=A5Trip.showSouvenir(0).ok;
   p.r4Housing88={home:'apartment',mode:'own',start:1,upgrades:{kitchen:1},lastRecovery:0};
   o.show=A5Trip.showSouvenir(0);
   o.shelf=A5Trip.shelf(p).length;
   p.a5Fish={day:0,casts:0,got:{},prize:false,totalCaught:1,earned:0,feast:1};
   o.feast=A5Home.feastHome();
   o.feastAgain=A5Home.feastHome().ok;
   p.homeAdult86=[{day:39,peer:'wife',act:'candle'}];
   o.remember=A5Home.remember();
   const guest=A5Home.act('tea','pal');
   o.guest=guest.ok&&/海玻璃|细沙|贝壳|伴手礼|看见/.test(guest.msg+' '+guest.line);
   o.guestMsg=guest.msg;
   return o;
  });
  assert.equal(o.noHome,false);
  assert.equal(o.show.ok,true);
  assert.equal(o.shelf,1);
  assert.equal(o.feast.ok,true);
  assert.equal(o.feastAgain,false);
  assert.match(o.remember,/还记得昨晚/);
  assert.equal(o.guest,true);
  await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('housing');});
  assert.match(await page.locator('.r488-housing').innerText(),/伴手礼架/);
  assert.match(await page.locator('[data-home-remember]').innerText(),/还记得/);
  assert.deepEqual(errors,[]);
  console.log('PASS home links: souvenir shelf, kitchen feast, next-day reminder');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
