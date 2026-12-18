const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const width of [320,1280]){
   const page=await browser.newPage({viewport:{width,height:840}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
   const result=await page.evaluate(async ({proof,width})=>{
    const pe=window.PortraitEngine, e=window.GameEngine;
    const cuts=['original','tshirt','skirt','suit','hanfu','qipao','western'];
    const parse=markup=>{const box=document.createElement('div');box.innerHTML=markup;return box.firstElementChild;};
    const records=[];
    for(const gender of ['F','M']){
      const person=e.state.members.find(p=>p.gender===gender&&p.age>=18);
      if(!person)throw Error('Missing adult seed character '+gender);
      const stage=document.createElement('div');stage.style.cssText='position:fixed;left:-5000px;top:0';document.body.append(stage);
      const parts=cuts.map(garment=>{
        const styling={style:'auto',outfit:'original',garment,color:'navy',accessory:'none',hair:'none'};
        const full=parse(pe.renderPortraitSVG(person,{styling}));
        const avatar=parse(pe.renderPortraitSVG(person,{styling,mode:'avatar'}));
        stage.append(full,avatar);return {garment,full,avatar};
      });
      for(let n=0;n<130&&parts.some(x=>!x.full.src.startsWith('data:image/jpeg')||!x.avatar.src.startsWith('data:image/jpeg'));n++)
        await new Promise(r=>setTimeout(r,25));
      const pixels=(img,w,h)=>{
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0,w,h);
        return ctx.getImageData(0,0,w,h).data;
      };
      const difference=(a,b,w,box)=>{
        let sum=0,count=0;
        for(let y=box[1];y<box[3];y++)for(let x=box[0];x<box[2];x++){
          const i=(y*w+x)*4;sum+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);count+=3;
        }
        return sum/count;
      };
      const partsDecoded=[];
      for(const x of parts){
        await Promise.all([x.full.decode(),x.avatar.decode()]);
        partsDecoded.push({...x,bust:pixels(x.full,360,480),thumb:pixels(x.avatar,46,46)});
      }
      const brow=[123,103,237,192],thumbFace=[14,10,32,21];
      const clothing=[45,275,315,440], thumbClothing=[7,33,39,46];
      let minBust=255,minThumb=255,maxFace=0,maxAvatarFace=0;
      const pairs=[];
      for(let i=0;i<partsDecoded.length;i++)for(let j=i+1;j<partsDecoded.length;j++){
        const a=partsDecoded[i],b=partsDecoded[j];
        const bust=difference(a.bust,b.bust,360,clothing),thumb=difference(a.thumb,b.thumb,46,thumbClothing);
        minBust=Math.min(minBust,bust);minThumb=Math.min(minThumb,thumb);
        maxFace=Math.max(maxFace,difference(a.bust,b.bust,360,brow));
        maxAvatarFace=Math.max(maxAvatarFace,difference(a.thumb,b.thumb,46,thumbFace));
        pairs.push([a.garment,b.garment,Math.round(bust*10)/10,Math.round(thumb*10)/10]);
      }
      let sheet=null;
      if(proof&&width===1280&&gender==='F'){
        const c=document.createElement('canvas');c.width=1120;c.height=305;const g=c.getContext('2d');
        g.fillStyle='#eee4d8';g.fillRect(0,0,c.width,c.height);
        for(const [i,x] of parts.entries()){
          g.drawImage(x.full,160*i+5,0,150,200);
          g.drawImage(x.avatar,160*i+9,211,70,70);
          g.drawImage(x.avatar,160*i+93,225,46,46);
          g.font='13px sans-serif';g.fillStyle='#362c27';g.fillText(x.garment,160*i+10,298);
        }
        sheet=c.toDataURL('image/png').split(',')[1];
      }
      const hairKeys=['none','side_fringe','gathered_bun','tied_pony'];
      const styles=hairKeys.map(hair=>{
        const img=parse(pe.renderPortraitSVG(person,{styling:{hair,accessory:'none',garment:'suit'}}));
        stage.append(img);return img;
      });
      await Promise.all(styles.map(img=>img.decode()));
      const originalHair=pixels(styles[0],360,480);
      const hairstyleChanges=styles.slice(1).map(img=>{
        const changed=pixels(img,360,480);
        return {hair:difference(originalHair,changed,360,[49,45,313,307]),
          eyes:difference(originalHair,changed,360,[130,143,228,172])};
      });
      let hairSheet=null;
      if(proof&&width===1280&&gender==='F'){
        const c=document.createElement('canvas');c.width=720;c.height=258;const g=c.getContext('2d');
        g.fillStyle='#eee4d8';g.fillRect(0,0,c.width,c.height);
        g.fillStyle='#362c27';g.font='13px sans-serif';
        styles.forEach((img,i)=>{g.drawImage(img,180*i,0,180,240);g.fillText(hairKeys[i],180*i+8,254);});
        hairSheet=c.toDataURL('image/png').split(',')[1];
      }
      records.push({gender,minBust,minThumb,maxFace,maxAvatarFace,pairs,sheet,hairSheet,hairstyleChanges,
        dimensions:parts.map(x=>[x.full.naturalWidth,x.full.naturalHeight,x.avatar.naturalWidth,x.avatar.naturalHeight])});
      stage.remove();
    }
    return records;
   },{proof:Boolean(process.env.WARDROBE_VISIBILITY_PROOF),width});
   for(const r of result){
      if(r.sheet)fs.writeFileSync(process.env.WARDROBE_VISIBILITY_PROOF,Buffer.from(r.sheet,'base64'));
      if(r.hairSheet)fs.writeFileSync(process.env.WARDROBE_VISIBILITY_PROOF.replace('.png','-hair.png'),Buffer.from(r.hairSheet,'base64'));
      const {sheet,hairSheet,pairs,dimensions,...summary}=r;
      console.log(width,summary,pairs);
      assert(dimensions.every(x=>JSON.stringify(x)==='[360,480,200,200]'));
      assert(r.maxFace<1.25,'garment does not move or repaint the face');
      assert(r.maxAvatarFace<1.3,'avatar face remains in the same position');
      assert(r.minBust>7,'all seven variants differ in the full portrait fabric');
      assert(r.minThumb>6,'all seven variants remain distinct in the actual 46px avatar');
      assert(r.hairstyleChanges.every(s=>s.hair>1.35&&s.eyes<1.3),'hair shape changes while eyes retain their look');
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
 } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
