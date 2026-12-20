'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try {
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const p=await b.newPage({viewport});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.url().includes('/m3-catalog/')&&r.status()>=400)errors.push(r.url());});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   const counts=await p.evaluate(async()=>{
    const rows=M3Clothing.catalog;
    const key=N2Items.getItem('sex_key');
    const keyImg=new Image();
    keyImg.src=key.image;await keyImg.decode();
    if(keyImg.naturalWidth!==220||key.price!==1000||key.targetScene!=='street:pawn')throw Error('Heart key art or gameplay changed');
    const results=await Promise.all(rows.map(async q=>{
     const img=new Image();
     img.src=q.image;
     try{await img.decode();return {id:q.id,ok:img.naturalWidth>=160&&img.naturalWidth===img.naturalHeight};}
     catch{return {id:q.id,ok:false};}
    }));
    const equipped=rows.filter(q=>q.wearArt);
    const gradients=equipped.filter(q=>decodeURIComponent(q.wearArt).includes('linearGradient'));
    return {results,total:rows.length,unique:new Set(rows.map(q=>q.image)).size,equipped:equipped.length,gradients:gradients.length};
   });
   assert.ok(counts.total>=70,JSON.stringify(counts));
   assert.equal(counts.unique,counts.total);
   assert.ok(counts.gradients>=27,JSON.stringify(counts));
   assert.deepEqual(counts.results.filter(x=>!x.ok),[]);
   await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    CountyChronicle.setAdults(e,false);
    const a={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),name:'写实装备档',age:31,status:'single'};
    e.state.members=[a];N2.select(GameUI,a.id);
    const profile=N2.profile(a.id);
    const old='data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E';
    profile.bodyCare={baseScore:500,equipped:{legs:{id:'rta_silk_stockings',name:'丝质丝袜',points:8,image:old,wearArt:old,statEffects:{appeal:6,flirt:3}}},history:[
     {part:'legs',item:'丝质丝袜',itemId:'rta_silk_stockings',day:1,gain:8,type:'equipment',image:old}
    ]};
    N2.save();
    M3Body.open(GameUI,{selected:'legs'});
   });
   const panel=p.locator('#m310Body');
   const wear=panel.locator('[data-m314-wear=legs]');
   assert.match(decodeURIComponent(await wear.getAttribute('href')),/linearGradient/);
   assert.equal(await wear.getAttribute('width'),'300');
   assert.equal(await wear.getAttribute('height'),'390');
   await p.screenshot({path:'/tmp/m365-studio-worn-'+viewport.width+'.png'});
   const hist=panel.locator('.m310-history img').first();
   await hist.scrollIntoViewIfNeeded();
   assert.match(await hist.getAttribute('src'),/studio65\/mauve-stockings\.webp$/);
   assert.equal(await hist.evaluate(el=>el.clientWidth===el.clientHeight),true);
   assert.equal(await p.evaluate(()=>M3Body.score(N2.actor().id)),508);
   await p.screenshot({path:'/tmp/m365-studio-body-'+viewport.width+'.png'});
   await p.evaluate(()=>N2Street.openShop(GameUI,'clothing'));
   const shop=p.locator('#n2StreetPanel');
   await shop.locator('#m321ShopPart').selectOption('head');
   const thumb=shop.locator('.m314-product img').first();
   assert.match(await thumb.getAttribute('src'),/studio65/);
   await thumb.evaluate(img=>img.decode());
   assert.equal(await thumb.evaluate(img=>img.clientWidth===img.clientHeight),true);
   assert.ok(await shop.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   await p.screenshot({path:'/tmp/m365-studio-shop-'+viewport.width+'.png'});
   assert.deepEqual(errors,[]);
   console.log('PASS',viewport.width,viewport.height,counts.total,'SKUs',counts.unique,'unique product photos',counts.gradients,'shaded worn assets');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
