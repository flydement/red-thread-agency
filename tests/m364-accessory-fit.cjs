'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const checks=await page.evaluate(()=>{
   const fits=PORTRAIT_FIT,all=[...Object.keys(PORTRAIT_SUMMER),...Object.keys(PORTRAIT_RETRO),...Object.keys(PORTRAIT_ATLAS),...Object.values(PORTRAIT_NPC).map(n=>n.template)];
   const ok=all.every(k=>{
    const a=fits[k];if(!a)return false;
    const [lx,ly,rx,ry]=a.eye,[aL,,aR,,nx,ny,sy]=a.neck;
    return lx>=0&&rx<=360&&lx<rx&&ly>45&&ry>45&&ly<255&&ry<255&&aL<nx&&nx<aR&&ny>Math.max(ly,ry)+30&&ny<sy&&
     a.clip.every(([y,l,r],i)=>y>=0&&y<480&&l>=0&&l<r&&r<=360&&(!i||y>a.clip[i-1][0]));
   });
   const samples=[
     ['f_m363_local_b_04','stethoscope',false],['f_m363_local_b_04','stethoscope',true],
     ['f_m363_local_b_04','jade_pendant',false],['f_m363_local_b_04','gold_chain',true],
     ['f_m363_local_b_04','pearl_necklace',false],['f_m363_local_b_04','glasses_gold',false],
     ['f_m363_local_b_04','silk_scarf',false],['f_m363_local_b_04','earring_pearl',false],
     ['f_m363_local_b_04','hair_clip',false],['f_m363_reference_01','glasses_gold',false],
     ['m_sunny_founder','glasses_black',false],['m_rugged_worker','baseball_cap',false],
     ['f_artist_gentle','beret_hat',false],['f_m363_local_a_01','apron_cloth',false],
     ['f_refined_snob','camellia_brooch',false],['m_handsome_casual','pocket_square',false],
     ['m_honest_tech','lanyard',false],['f_m363_local_c_07','star_pin',true],
     ['f_m363_local_b_04','none',false,'pearl_comb'],['f_m363_local_b_04','none',true,'jade_pin'],
     ['f_m363_local_b_04','none',false,'silk_band'],['f_m363_local_b_04','none',true,'side_fringe'],
     ['f_m363_local_b_04','hairpin_pearl',true],['f_m363_local_b_04','hairpin_flower',false],
     ['f_m363_local_b_04','ribbon_bow',true],['f_m363_local_c_03','silver_earring',false],
     ['m_sport_coach','wool_scarf',false],['f_artist_gentle','glasses_round',false]
   ];
   document.body.innerHTML='<main id="samples"></main>';
   const g=document.getElementById('samples');
   g.style='display:grid;grid-template-columns:repeat(4,1fr);gap:2px;background:white;';
   function render(key,acc,flip,hair,avatar=false) {
    const c={id:'fit-'+key,name:key,gender:key[0].toUpperCase(),age:28,look:{templateId:key,acc,flipX:flip,_v2Resolved:true},
      portraitStyling:{hair:hair||'none'}};
    return PortraitEngine.renderPortraitSVG(c,{mode:avatar?'avatar':'card'});
   }
   for(const [i,[key,acc,flip,hair]] of samples.entries()){
    const label=document.createElement('div');
    label.dataset.sample=String(i);
    label.style='font:9px/11px sans-serif;min-width:0;overflow:hidden;';
    label.innerHTML=render(key,acc,flip,hair,true)+render(key,acc,flip,hair)+render(key,'none',flip)+
      '<span>'+acc+(flip?' mirrored':'')+(hair?' '+hair:'')+'</span>';
    label.children[0].style.display='none';
    label.children[2].style.display='none';
    g.append(label);
   }
   return {ok,count:all.length,unique:new Set(all).size};
  });
  assert.deepEqual(checks,{ok:true,count:240,unique:240});
  await page.waitForFunction(()=>[...document.querySelectorAll('#samples img')].every(i=>i.complete&&!i.dataset.portraitRequest&&i.src.startsWith('data:image/jpeg')));
  const diffs=await page.evaluate(()=>{
   const pixels=im=>{const c=document.createElement('canvas');c.width=360;c.height=480;const x=c.getContext('2d');x.drawImage(im,0,0);return x.getImageData(0,0,360,480).data;};
   return [...document.querySelectorAll('[data-sample]')].map(el=>{
    const [avatar,img,raw]=el.querySelectorAll('img'),a=pixels(img),b=pixels(raw);
    let count=0,xsum=0,ysum=0;
    for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>=55){count++;xsum+=(i/4)%360;ysum+=Math.floor(i/1440);}}
    return {count,x:xsum/Math.max(count,1),y:ysum/Math.max(count,1),avatar:avatar.naturalWidth};
   });
  });
  const neck=await page.evaluate(()=>PORTRAIT_FIT.f_m363_local_b_04.neck);
  for(const idx of [0,1,2,3,4]) {
   const a=diffs[idx],cx=idx===1||idx===3?360-neck[4]:neck[4];
   assert.ok(a.count>20&&Math.abs(a.x-cx)<40&&a.y>=neck[5]-14&&a.y<=neck[5]+80,JSON.stringify({idx,a,neck}));
  }
  assert.ok(diffs[5].count>20&&diffs[5].y<190);
  assert.equal(diffs[9].count,0,'native reference glasses are not drawn a second time');
  assert.ok(diffs.every(r=>r.avatar===200));
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'/tmp/m364-accessories-mobile.png',fullPage:true});
  console.log('PASS all 240 fit records; mirrored necklaces, photographed fixture, native glasses, hats, hair pieces, avatars');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
