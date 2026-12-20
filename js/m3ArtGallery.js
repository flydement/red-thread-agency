'use strict';
// Commissions are rendered locally from the active character's portrait, not uploaded.
// The save contains only the latest small render recipe for each commission style.
(function(){
  const services=Object.freeze([
    Object.freeze({id:'full-portrait',label:'全身写真',price:500,description:'全身棚拍插画，保留人物脸部特征，搭配画室服装。'}),
    Object.freeze({id:'figure-oil',label:'裸体油画',price:2000,description:'古典人体习作，采用柔光和画布笔触，使用布幔遮挡。'})
  ]);
  const isAdult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18);
  const latest=(profile,service)=>profile?.artCommissions?.[service.id];
  function recipe(actor,service){
    if(!isAdult(actor)||!services.includes(service))return null;
    const portrait=window.PortraitEngine,look=portrait.resolveLook(actor);
    const {id,name,age,gender,isForeign,ethnicityTag,nationality,faith,portraitRole}=actor;
    return {version:1,seed:Math.floor(Math.random()*1e9),style:service.id,template:look.templateId,
      person:{id,name,age,gender,isForeign,ethnicityTag,nationality,faith,portraitRole,
        look:{templateId:look.templateId,_v2Resolved:true,_manualLocked:true,flipX:!!look.flipX,wardrobeIdx:look.wardrobeIdx},
        portraitStyling:portrait.normalizeStyling(actor)}};
  }
  const path=(c,shape,style)=>{c.fillStyle=style;c.fill(new Path2D(shape));};
  const ellipse=(c,x,y,rx,ry,color)=>{
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
  };
  function linear(c,x,y,X,Y,colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function tonal(rgb,a){
    return 'rgb('+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*a)))).join(',')+')';
  }
  function portraitHead(image,look,template,isOil){
    const {eye=[143,159,218,159],top=25}=window.PORTRAIT_FIT?.[template]||{};
    const frame=window.PortraitFraming?.box(template)||{x:0,y:0,w:360,h:480};
    let cx=(eye[0]+eye[2])/2;
    if(look.flipX)cx=360-cx;
    const sx=x=>(x-frame.x)*360/frame.w,sy=y=>(y-frame.y)*480/frame.h;
    const span=Math.max(50,Math.hypot(eye[2]-eye[0],eye[3]-eye[1]));
    const ey=(eye[1]+eye[3])/2;
    const head=document.createElement('canvas');head.width=140;head.height=176;
    const h=head.getContext('2d',{willReadFrequently:true});
    h.drawImage(image,sx(cx-span*1.05),Math.max(0,sy(top-7)),span*2.1*360/frame.w,(ey+span*1.61-top+7)*480/frame.h,0,0,140,176);
    const skin=Array.from(h.getImageData(70,125,1,1).data).slice(0,3);
    if(skin[0]<70||skin[0]-skin[2]<7)skin.splice(0,3,197,153,119);
    if(isOil){
      const img=h.getImageData(0,0,140,176);
      for(let i=0;i<img.data.length;i+=4){
        for(let j=0;j<3;j++){
          const v=img.data[i+j],t=[177,128,93][j];
          img.data[i+j]=Math.round((v*.87+t*.13)/10)*10;
        }
      }
      h.putImageData(img,0,0);
    }
    h.globalCompositeOperation='destination-in';
    const mask=h.createRadialGradient(70,83,41,70,83,69);
    mask.addColorStop(0,'#fff');mask.addColorStop(.81,'#fff');mask.addColorStop(1,'#fff0');
    h.setTransform(1,0,0,1.26,0,-22);h.fillStyle=mask;h.fillRect(0,0,140,176);h.resetTransform();
    return {head,skin};
  }
  function compose(image,look,r){
    const oil=r.style==='figure-oil',m=r.person.gender==='M';
    const canvas=document.createElement('canvas');canvas.width=720;canvas.height=960;
    const c=canvas.getContext('2d');
    let seed=r.seed|0;const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    const {head,skin}=portraitHead(image,look,r.template,oil);
    const skinPaint=linear(c,245,230,481,504,[tonal(skin,.72),tonal(skin,1.17),tonal(skin,.84)]);
    const fabrics=[['#1a2933','#698d86','#283947'],['#392834','#986564','#4d384b'],['#3d3b2c','#a6a178','#615e42']];
    const cloth=linear(c,239,350,485,740,fabrics[Math.abs(r.seed)%3]);
    c.fillStyle=linear(c,0,40,722,850,oil?['#322a25','#9d7754','#3b3029']:['#c5bfac','#eae0c8','#8b8e79']);
    c.fillRect(0,0,720,960);
    if(oil){
      for(let i=0;i<1600;i++){
        const x=random()*720,y=random()*960;
        c.fillStyle=random()>.5?'#efd6af16':'#311f1a22';
        c.fillRect(x,y,9+random()*50,1+random()*5);
      }
      c.fillStyle='#17171138';c.fillRect(25,24,14,913);c.fillRect(681,24,14,913);
    }else{
      c.strokeStyle='#ffffed67';c.lineWidth=4;
      c.beginPath();c.moveTo(107,759);c.lineTo(107,232);c.bezierCurveTo(107,76,616,76,616,232);c.lineTo(616,759);c.stroke();
    }
    ellipse(c,360,838,191,27,oil?'#21190e66':'#30281438');
    if(oil){
      path(c,'M313 226 Q355 256 397 226 L408 278 Q466 283 485 324 Q506 366 487 444 L458 557 L421 547 Q422 508 446 406 Q417 446 427 501 Q443 556 453 576 L271 597 Q308 525 299 467 L264 404 Q274 477 280 532 L252 559 Q220 496 221 389 Q214 309 270 288 L307 277Z',skinPaint);
      path(c,'M281 379 Q322 399 347 417 Q385 418 450 385 Q442 480 438 516 Q438 560 470 619 Q486 668 509 753 Q454 814 413 834 L270 830 Q252 777 229 740 Q226 689 250 624 Q274 564 284 525 Q294 473 281 379Z',linear(c,249,411,482,731,['#92816a','#f1d6ac','#9c7757']));
      path(c,'M294 431 Q349 481 433 411 Q403 473 309 481 L266 560 Q318 492 294 431Z','#f9e8cd61');
      path(c,'M299 531 Q354 558 436 528 Q408 574 329 579 L268 700 Q296 603 299 531Z','#f9e0b941');
      path(c,'M436 553 Q411 603 383 652 Q422 713 445 797 Q449 721 421 646Z','#77554164');
      path(c,'M250 716 Q315 702 385 751 L430 818 Q386 805 348 790 Q294 743 250 763Z','#ecc99e60');
    }else{
      path(c,'M318 229 L400 225 L403 272 Q425 281 443 287 L411 326 L297 322 L277 287 L313 273Z',skinPaint);
      path(c,'M285 467 Q363 488 437 466 L449 611 L410 800 L371 800 L378 613 L355 552 L339 610 L320 800 L281 800 L281 643Z',linear(c,277,480,454,801,['#26282b','#77756c','#333438']));
      path(c,'M281 789 L322 790 L327 818 Q303 837 245 827 Q242 817 257 811Z','#2d2a26');
      path(c,'M369 789 L412 789 L431 813 Q450 824 432 831 L374 830 Q364 824 369 789Z','#2d2a26');
      const shoulder=m?21:0;c.save();c.translate(360,0);c.scale(1+shoulder/180,1);c.translate(-360,0);
      path(c,'M285 280 L320 268 L360 308 L399 269 L439 281 Q475 287 484 337 L500 496 L461 510 L432 392 L441 491 Q371 530 275 499 L283 387 L249 516 L213 501 L228 343 Q234 303 260 291Z',cloth);
      c.restore();
      path(c,'M318 269 L360 306 L399 268 L411 294 L376 362 L357 332 L328 364 L306 296Z','#e9d9b5');
      path(c,'M356 332 L368 332 L371 493 L350 495Z','#c1ad823f');
      for(let y=359;y<482;y+=30)ellipse(c,361,y,3,3,'#e8cda6');
      path(c,'M218 501 L252 508 L250 530 Q237 550 223 541Z',skinPaint);
      path(c,'M460 504 L493 496 L500 527 Q484 550 466 539Z',skinPaint);
    }
    c.drawImage(head,286,113,148,160);
    if(oil){
      for(let i=0;i<1700;i++){
        const x=random()*720,y=random()*960;
        c.fillStyle=random()>.5?'#fdf1db10':'#301a1212';c.fillRect(x,y,1+random()*3,1);
      }
    }
    c.strokeStyle=oil?'#d0a87988':'#fff0d88c';c.lineWidth=2;c.strokeRect(23,23,674,914);
    c.textAlign='center';c.fillStyle=oil?'#f6debf':'#443b32';c.font='24px serif';
    c.fillText(r.person.name.slice(0,30),360,892,540);
    c.font='15px serif';c.fillText(oil?'临江艺术馆 · 人体油画':'临江艺术馆 · 全身写真',360,918);
    return canvas;
  }
  async function render(r){
    if(r?.version!==1||!isAdult(r.person)||!services.some(s=>s.id===r.style))throw new Error('无法读取这件作品。');
    const url=await window.PortraitEngine.loadExactPortrait(r.person,r.template,{retry:true});
    if(!url)throw new Error('当前立绘未能加载，可以重试。未扣款。');
    const image=new Image();image.src=url;await image.decode();
    const canvas=compose(image,window.PortraitEngine.resolveLook(r.person),r);
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!png?.size)throw new Error('画作导出失败，未扣款。');
    return {canvas,png,fileName:(r.person.name||'角色').replace(/[\\/:*?"<>|]/g,'_')+'-'+(r.style==='figure-oil'?'人体油画':'全身写真')+'.png'};
  }
  function download(work){
    const a=document.createElement('a'),url=URL.createObjectURL(work.png);
    a.href=url;a.download=work.fileName;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  window.M3ArtGallery=Object.freeze({services,latest,recipe,render,download});
})();
