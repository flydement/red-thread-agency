'use strict';
const {readFileSync,existsSync}=require('node:fs'),{resolve}=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=resolve(__dirname,'..');
function catalogAndRules(){
  const actor={id:'a',name:'试衣员',gender:'F',age:32},profile={bodyCare:{baseScore:1000,equipped:{}}};
  const e={state:{day:1,n2:{profiles:{'p:a':profile}}}};
  let products;
  const w={GameEngine:e,HouseholdRelations:{adults:()=>true},N2:{actor:()=>actor,lookup:()=>actor,playable:()=>true,profile:()=>profile,save:()=>true},
    N2Items:{registerAll:rows=>{products=rows},getItem:id=>products.find(r=>r.id===id),removeItem:()=>({ok:true})}};
  for(const path of ['m3Clothing.js','m3Body.js']){
    vm.runInNewContext(readFileSync(resolve(base,'js',path),'utf8'),{window:w});
  }
  const shop=w.M3Clothing,b=w.M3Body,maxByPart=[];
  assert.equal(new Set(products.map(r=>r.id)).size,products.length);
  for(const [part] of shop.categories){
    const row=shop.catalog.filter(r=>r.type==='equipment'&&r.part===part).sort((a,z)=>z.points-a.points)[0];
    assert.ok(row,part);maxByPart.push(row);
  }
  assert.equal(maxByPart.reduce((s,r)=>s+r.points,0),1000);
  assert.equal(maxByPart.length,12);
  const used=maxByPart.map(r=>b.use(actor.id,r.part,r.id));
  assert.ok(used.every(r=>r.ok));
  assert.equal(b.score(actor.id),2000);assert.equal(b.capacity(actor.id),2000);
  assert.ok(b.slots(actor.id).bottom&&b.slots(actor.id).hips);
  const cheaper=shop.productArt('m3126_cotton-shorts'),preview=b.preview('a',cheaper,s=>s);
  assert.equal(preview.beforeCapacity,2000);
  assert.equal(preview.afterCapacity,1937);
  assert.match(preview.art,/data-m314-wear="bottom"/);
  assert.match(preview.art,/data-m314-wear="hips"/);
  assert.ok(!b.use('a','bottom',cheaper.id).ok);
  assert.ok(b.use('a','bottom',cheaper.id,{replace:'m3126_atelier-shorts'}).ok);
  assert.equal(b.capacity('a'),1937);
  e.state.m36Experience={'p:a':{bodyWear115:'17'}};
  assert.equal(b.foundation('a'),983);assert.equal(b.score('a'),1920);
  const newRows=products.filter(r=>r.id.startsWith('m3126_'));
  assert.equal(newRows.length,22);
  assert.equal(new Set(newRows.map(r=>r.image)).size,newRows.length);
  for(const row of newRows){
    assert.equal(row.image,'assets/m3-catalog/studio126/'+row.id.slice(6)+'.webp');
    assert(existsSync(resolve(base,row.image)),row.id);
  }
  assert.equal(new Set(products.map(r=>r.image)).size,products.length,'Every SKU gets unique product art');
  for(const r of products){
    assert.match(r.image,/^assets\/m3-catalog\/.*\.webp$/,r.id);
    const image=readFileSync(resolve(base,r.image));
    assert.equal(image.subarray(0,4).toString(),'RIFF',r.id);
    assert.equal(image.subarray(8,12).toString(),'WEBP',r.id);
    if(r.wearArt) assert.match(r.wearArt,/^data:image\/svg\+xml/,r.id);
    if(r.type==='consumable'||r.adultOnly&&r.part==='pelvis')assert.equal(r.wearArt,'',r.id);
  }
  assert.equal(shop.productArt('m321_adult_3').image,'assets/m3-catalog/travel-massager.webp');
  assert.equal(shop.productArt('m330_pelvis_soft').image,'assets/m3-catalog/studio-audit/soft-device.webp');
  assert.equal(shop.productArt('m330_pelvis_wipes').image,'assets/m3-catalog/studio-audit/sealed-wipes.webp');
  for(const slot of Object.values(profile.bodyCare.equipped))slot.points=1000;
  assert.equal(b.capacity(actor.id),2000);assert.equal(b.score(actor.id),1983);
  profile.bodyCare.equipped={pelvis:{id:'rta_lace_underwear',name:'旧内搭',points:8}};
  assert.equal(b.slots(actor.id).hips.id,'rta_lace_underwear');assert.equal(b.slots(actor.id).pelvis,undefined);
  console.log('PASS all 12 slots, achievable cap, imported excess safety, replacement, wear/progress and product-only adult art');
}
async function actualShop(){
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
      await page.goto(process.env.BASE_URL||'http://127.0.0.1:9446/',{waitUntil:'domcontentloaded'});
      await page.evaluate(()=>{
        GameEngine.enterSandbox('fresh');CountyChronicle.setAdults(GameEngine,true);
        const e=GameEngine,p={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'test-outfit',name:'林小晴',age:32,gender:'F',status:'single'};
        e.state.members=[p];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
        N2.select(GameUI,p.id);N2.profile(p.id).personalBalance=50000;N2Street.openShop(GameUI,'clothing');
      });
      const search=async s=>{await page.locator('#m327ShopQuery').fill(s);await page.locator('#m327ShopSearch button[type=submit]').click();};
      if(width===320){
        const assets=await page.evaluate(async()=>{
          const result=await Promise.all(M3Clothing.catalog.map(async item=>{
            const img=new Image();img.src=item.image;
            try{await img.decode();return img.naturalWidth===img.naturalHeight?null:item.id+' non-square';}
            catch{return item.id+' failed to decode';}
          }));
          return result.filter(Boolean);
        });
        assert.deepEqual(assets,[]);
      }
      await search('轻柔款');
      const propCard=page.locator('.m314-product').filter({hasText:'轻柔款情趣设备'});
      const propSrc=await propCard.locator('img').getAttribute('src');
      await propCard.getByRole('button',{name:'查看装备预览',exact:true}).click();
      const propDialog=page.locator('dialog[open]');
      assert.equal(await propDialog.locator('.m3-catalog-preview-thumb').getAttribute('src'),propSrc);
      assert.equal(await propDialog.locator('[data-m314-wear]').count(),0);
      await propDialog.getByRole('button',{name:'返回商品',exact:true}).click();
      await search('短裤');
      const card=page.locator('.m314-product').filter({hasText:'临江工坊 · 靛蓝短裤'});
      assert.equal(await card.count(),1);
      await card.scrollIntoViewIfNeeded();
      const thumb=card.locator('.m323-shop-thumb');
      assert.match(await thumb.getAttribute('src'),/studio126\/atelier-shorts\.webp$/);
      await thumb.evaluate(async el=>{await el.decode();if(!el.naturalWidth||!el.naturalHeight)throw new Error('Missing product drawing')});
      if(process.env.QA_DIR&&width===320)await page.screenshot({path:process.env.QA_DIR+'/shop-320.png'});
      const preview=page.locator('[data-n2-street=preview-m3126_atelier-shorts]');await preview.click();
      const dialog=page.locator('dialog[open]');
      assert.match(await dialog.innerText(),/500 \/ 1000 → 595 \/ 1095/);
      assert.equal(await dialog.locator('[data-m314-wear=bottom]').count(),1);
      assert.match(await dialog.locator('[data-m314-wear=bottom]').getAttribute('href'),/^data:image\/svg\+xml/);
      assert.ok(await dialog.locator('[data-m368-model-art=female]').isVisible());
      if(process.env.QA_DIR&&width===320)await page.screenshot({path:process.env.QA_DIR+'/preview-320.png'});
      await dialog.getByText('返回商品',{exact:true}).click();
      await card.locator('[data-n2-street=buy-m3126_atelier-shorts]').click();
      assert.equal(await page.evaluate(()=>N2Items.getCount('m3126_atelier-shorts','test-outfit')),1);
      await page.locator('[data-n2-street=clothing-new]').click();
      assert.match(await page.locator('#m310PartHeading').innerText(),/下装/);
      await page.locator('[data-m310-item]').first().click();
      assert.match(await page.locator('#m310Score').innerText(),/595 \/ 1095/);
      assert.equal(await page.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
      assert.deepEqual(errors,[]);await page.close();console.log('PASS actual shop/search/preview/buy/wear viewport',width,height);
    }
  }finally{await browser.close()}
}
catalogAndRules();
if(process.env.BROWSER==='1')actualShop().catch(error=>{console.error(error);process.exitCode=1});
