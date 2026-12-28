'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']}),url=process.env.BASE_URL||'http://127.0.0.1:8768/';
 try{
  for(const [width,height,permanent] of [[390,844,false],[844,390,true]]){
   const p=await b.newPage({viewport:{width,height}});let attempts=0,down=true;
   const faults=[];p.on('pageerror',e=>faults.push(e.message));
   await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='127.0.0.1')return r.abort();
    if(u.pathname.endsWith('/a56-f-guoren-1.webp')){attempts++;if(down&&(permanent||attempts===1))return r.abort();}return r.continue();});
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.GameUI?.world);
   await p.evaluate(()=>{
    const people=['周晓敏','陆佳怡','赵舒然','冯翠翠'].map((name,i)=>({id:'portrait-retry-'+i,name,age:30,gender:'F',look:{templateId:`f_a56_f_guoren_0${i+1}`,_v2Resolved:true,_manualLocked:true,acc:'none'}}));
    const section=document.createElement('section');section.id='portrait-retry';document.body.append(section);
    window.retryPortraitFixture=people;window.retryPortraitBefore=JSON.stringify(people);
    section.innerHTML=people.map(person=>PortraitEngine.renderPortraitSVG(person,{mode:'avatar'})).join('');
   });
   const rendered=()=>p.waitForFunction(()=>[...document.querySelectorAll('#portrait-retry img')].every(i=>i.complete&&i.naturalWidth>0&&i.src.startsWith('data:image/jpeg')&&!i.dataset.portraitRequest),{timeout:30000});
   if(permanent){
    await p.waitForFunction(()=>[...document.querySelectorAll('#portrait-retry img')].every(i=>i.src.includes(encodeURIComponent('立绘暂不可用'))),{timeout:30000});
    assert.equal(attempts,3,'retry must be bounded and shared by four portraits');
    assert.equal(await p.evaluate(()=>new Set([...document.querySelectorAll('#portrait-retry img')].map(i=>i.src)).size),4,'failed portraits must not show the same real person');
    down=false;await p.evaluate(()=>window.dispatchEvent(new Event('online')));
   }
   await rendered();assert.equal(attempts,permanent?4:2,'shared group request');
   assert.equal(await p.evaluate(()=>new Set([...document.querySelectorAll('#portrait-retry img')].map(i=>i.src)).size),4,'each original face restored');
   assert.equal(await p.evaluate(()=>JSON.stringify(window.retryPortraitFixture)===window.retryPortraitBefore),true,'no stored look changes');
   assert.deepEqual(faults,[]);await p.close();console.log('PASS',width,height,permanent?'bounded failure and online recovery':'one dropped request recovered');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
