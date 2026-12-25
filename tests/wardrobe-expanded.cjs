const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath:process.env.CHROME_BIN||undefined, args:['--no-sandbox'] });
  try {
    for(const width of [320,390,1280]){
      const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
      const subject=await page.evaluate(()=>{
        const c=GameEngine.state.members.find(c=>c.age>=18&&c.gender==='F')||GameEngine.state.members.find(c=>c.age>=18);
        if(!c)throw Error('No adult registered member');
        c.portraitStyling={style:'elegant',outfit:'daily',accessory:'earring_pearl'};
        PortraitEngine.resolveLook(c);GameEngine.saveGame();
        return {id:c.id,age:c.age,trust:c.trust,face:c.look.templateId,money:GameEngine.state.money};
      });
      const open=async()=>{
        await page.getByRole('button',{name:'现场与档案',exact:false}).click();
        await page.locator(`#pane-dossiers [data-profile-id="${subject.id}"]`).click();
        await page.locator('#portraitCloset summary').click();
      };
      await open();
      const closet=page.locator('#portraitCloset');
      const field=key=>closet.locator(`[data-portrait-style="${key}"]`);
      const getSrc=async()=>{
        const image=page.locator('.profile-modal-portrait img');
        await page.waitForFunction(()=>document.querySelector('.profile-modal-portrait img')?.src.startsWith('data:image/jpeg'));
        await image.evaluate(el=>el.decode());
        assert.deepEqual(await image.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[360,480]);
        return image.getAttribute('src');
      };
      assert.equal(await closet.locator('select').count(),6);
      assert.deepEqual(await closet.locator('.portrait-clothes-field span').allTextContents(),['气质','色调','配饰','面料','妆发与发色','配色']);
      assert.equal(await field('outfit').inputValue(),'daily');
      assert.equal(await field('color').inputValue(),'auto');
      assert.equal(await field('garment').inputValue(),'original');
      assert.equal(await field('hair').inputValue(),'none');
      assert.equal(await closet.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      // Clothing masks load after the first change, so wait for the redrawn portrait.
      const pick=async(key,value)=>{const old=await getSrc();await field(key).selectOption(value);await page.waitForFunction(old=>document.querySelector('.profile-modal-portrait img').getAttribute('src')!==old,old);return getSrc();};
      const original=await getSrc();
      const sultry=await pick('style','sultry');
      const allure=await pick('style','allure');
      assert.equal(new Set([original,sultry,allure]).size,3);
      await pick('style','elegant');
      const presets=['tshirt','skirt','suit','hanfu','qipao','western','knit','trench'];
      const variants=[];
      for(const cut of presets)variants.push(await pick('garment',cut));
      assert.equal(new Set([original,...variants]).size,9);
      // The same garment can independently rotate styling, color, accessories and makeup/hair.
      const hanfu=await pick('garment','hanfu');
      const blue=await pick('color','navy');assert.notEqual(blue,hanfu);
      const formal=await pick('outfit','formal');assert.notEqual(formal,blue);
      assert.equal(await field('garment').inputValue(),'hanfu');assert.equal(await field('color').inputValue(),'navy');
      const jewel=await pick('accessory','jade_pendant');assert.notEqual(jewel,formal);
      const hair=await pick('hair','pearl_comb');assert.notEqual(hair,jewel);
      assert.deepEqual(await page.evaluate(id=>GameEngine.state.members.find(c=>c.id===id).portraitStyling,subject.id),
        {style:'elegant',outfit:'daily',accessory:'earring_pearl'},'preview does not save');
      if(process.env.WARDROBE_PROOF&&width===1280){
        const fs=require('node:fs');
        const data=await page.evaluate(async ({variants,labels})=>{
          const c=document.createElement('canvas');c.width=920;c.height=640;const g=c.getContext('2d');
          g.fillStyle='#eee4d8';g.fillRect(0,0,920,640);
          await Promise.all(variants.map(async (src,i)=>{
            const img=new Image();img.src=src;await img.decode();
            const x=i%4*230,y=Math.floor(i/4)*320;
            g.drawImage(img,x+8,y,214,286);
            g.fillStyle='#322823';g.font='18px sans-serif';g.fillText(labels[i],x+15,y+309);
          }));
          return c.toDataURL('image/png').split(',')[1];
        },{variants,labels:['Short sleeve','Pleated skirt','Suit','Hanfu','Qipao','Western dress','Knitwear','Trench coat']});
        fs.writeFileSync(process.env.WARDROBE_PROOF,Buffer.from(data,'base64'));
      }
      await closet.locator('#btnSavePortraitStyle').click();
      assert.match(await closet.locator('#portraitClosetStatus').innerText(),/已保存/);
      await page.reload();
      await open();
      const state=await page.evaluate(id=>{
        const c=GameEngine.state.members.find(person=>person.id===id),p=PortraitEngine;
        const teen={age:16,gender:'F',look:{templateId:'f_glam_velvet',_v2Resolved:true}};
        return {saved:c.portraitStyling,age:c.age,trust:c.trust,face:c.look.templateId,money:GameEngine.state.money,
          teen:p.resolveLook(teen).templateId,adultStylesAllowed:p.getStylingChoices(teen).style.some(([id])=>['glam','sultry','allure'].includes(id)),teenForgedStyle:p.normalizeStyling(teen,{style:'sultry'}).style};
      },subject.id);
      assert.deepEqual(state,{saved:{style:'elegant',outfit:'formal',accessory:'jade_pendant',garment:'hanfu',hair:'pearl_comb',color:'navy'},
        age:subject.age,trust:subject.trust,face:subject.face,money:subject.money,teen:'f_teen_fresh',adultStylesAllowed:false,teenForgedStyle:'auto'});
      await closet.locator('#btnResetPortraitStyle').click();
      assert.deepEqual(await page.evaluate(id=>GameEngine.state.members.find(c=>c.id===id).portraitStyling,subject.id),
        {style:'auto',outfit:'original',accessory:'auto',garment:'original',hair:'none',color:'auto'});
      assert.deepEqual(errors,[]);
      console.log('PASS',width,'six fields, all garment cuts, legacy defaults, previews, save/reload, reset and portrait identity');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
