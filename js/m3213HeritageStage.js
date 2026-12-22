'use strict';
// Purely decorative seven-act stage. No save writes, gameplay calculations or external assets.
(()=>{
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rect=(x,y,w,h,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+extra+'/>';
  const path=(d,fill,extra='')=>'<path d="'+d+'" fill="'+fill+'" '+extra+'/>';
  const windows=(x,y,n,step=26)=>Array.from({length:n},(_,i)=>rect(x+i*step,y,13,19,'#dba56a')+rect(x+i*step+5,y,3,19,'#785244')+rect(x+i*step,y+8,13,3,'#785244')).join('');
  const roof=(x,y,w,fill='#5d5250')=>path('M'+(x-8)+' '+(y+18)+' L'+x+' '+y+' H'+(x+w)+' L'+(x+w+8)+' '+(y+18)+' Z',fill);
  const lantern=(x,y)=>rect(x+6,y-9,2,9,'#56413a')+rect(x,y,14,17,'#b63a37','class="m3213-warm-lamp"')+rect(x+3,y+2,8,13,'#e1a348')+rect(x+4,y+17,6,4,'#59413b');
  const brickwork=(x,y,w,h)=>Array.from({length:Math.ceil(h/10)},(_,i)=>{
    const line=rect(x,y+i*10,w,1,'#7e6d62','opacity=".27"');
    const joints=Array.from({length:Math.floor(w/25)},(_,j)=>rect(x+((i%2)*12)+j*25,y+i*10,1,10,'#7e6d62','opacity=".2"')).join('');
    return line+joints;
  }).join('');
  const oldStreet=(warm)=>[
    rect(0,0,480,178,warm?'#dbac7c':'#b9d0c9'),
    path('M0 45 H70 V19 H118 V43 H159 V28 H207 V60 H260 V22 H314 V44 H367 V17 H411 V38 H480 V110 H0 Z',warm?'#a9826c':'#799e9b'),
    rect(0,46,128,83,'#be9b7b'),roof(0,30,122),rect(0,65,128,63,'#c3a182'),brickwork(0,65,128,63),windows(15,76,3,35),
    rect(352,44,128,85,'#c2ac8b'),roof(353,31,128),brickwork(352,63,128,66),windows(364,69,3,35),
    rect(145,50,190,9,'#674641'),roof(146,38,188,'#6d5048'),rect(151,58,12,66,'#795347'),rect(316,58,12,66,'#795347'),
    rect(207,57,66,17,'#a64b3c'),rect(215,64,50,3,'#e5c185'),lantern(167,65),lantern(297,65),
    path('M0 129 H480 V178 H0 Z',warm?'#bda58b':'#b8c1a8'),
    Array.from({length:6},(_,i)=>rect(i*90,142+(i%2)*12,52,3,'#8f8776','opacity=".45"')).join('')
  ].join('');
  const bridge=(rain)=>[
    rect(0,0,480,178,rain?'#4c607c':'#e7a86d'),
    !rain?'<circle cx="349" cy="45" r="30" fill="#ffe0a0" class="m3213-stage-sun"/>':path('M0 22 H82 V15 H159 V28 H245 V9 H347 V20 H410 V13 H480 V57 H0 Z','#40516a'),
    rain?path('M383 0 L367 31 H382 L361 65 L396 26 H380 L394 0 Z','#dce7f7','class="m3213-stage-lightning" opacity=".16"'):'',
    path('M0 99 L57 65 L97 84 L151 42 L209 81 L269 58 L332 92 L406 61 L480 86 V125 H0 Z',rain?'#555f70':'#ad7864'),
    rect(0,117,480,61,rain?'#3d6070':'#a78d75'),
    Array.from({length:8},(_,i)=>rect((i*67)%440,132+(i%3)*15,48,2,rain?'#88adbd':'#f0cf91','opacity=".7" class="m3213-stage-water"')).join(''),
    path('M-12 116 H59 Q240 16 421 116 H492 V136 H418 Q240 42 62 136 H-12 Z','#887c71'),
    path('M0 115 H60 Q240 13 420 115 H480 V121 H417 Q240 26 63 121 H0 Z','#d1c1a2'),
    Array.from({length:13},(_,i)=>rect(42+i*33,95-Math.max(0,Math.round(44*(1-((i-6)/6)**2))),4,18,'#675849')).join('')
  ].join('');
  const inn=()=>[
    rect(0,0,480,178,'#273951'),rect(0,0,480,115,'#584d4c'),rect(0,112,480,66,'#9a7157'),
    rect(143,13,194,92,'#926547'),rect(151,20,178,77,'#253956'),rect(155,24,170,69,'#30485e'),
    '<circle cx="292" cy="42" r="15" fill="#e6d5a2"/>',path('M155 69 H192 V57 H223 V71 H261 V61 H287 V74 H325 V93 H155 Z','#25354b'),
    rect(237,20,6,77,'#8a654d'),rect(151,58,178,5,'#8a654d'),
    rect(20,17,75,89,'#805f4d'),rect(29,27,57,55,'#b9a076'),rect(31,54,54,4,'#7a5e48'),
    rect(365,45,80,63,'#8f694c'),rect(390,29,25,27,'#e9be69','class="m3213-warm-lamp"'),rect(401,55,4,27,'#634b40'),rect(382,81,43,4,'#5b453d'),
    rect(98,118,286,10,'#76553f'),rect(115,128,9,30,'#594338'),rect(361,128,9,30,'#594338')
  ].join('');
  const breakfast=()=>[
    rect(0,0,480,178,'#f1d6a0'),rect(0,31,480,82,'#c19b7c'),brickwork(0,31,480,82),
    roof(0,10,480,'#985e46'),rect(138,38,204,27,'#a54b39'),rect(154,48,172,5,'#f3d795'),
    rect(0,115,480,63,'#a9997d'),rect(9,79,462,13,'#815e48'),rect(15,92,450,31,'#9d7758'),
    ...[78,145,212].map((x,i)=>rect(x,80,48,8,'#856342')+rect(x+4,69,40,11,'#d2ad77')+rect(x+7,64,34,4,'#e0bd85')+'<g class="m3213-stage-steam steam'+i+'"><path d="M'+(x+18)+' 63 C'+(x+2)+' 53 '+(x+34)+' 47 '+(x+18)+' 33" stroke="#fff6df" stroke-width="5" stroke-linecap="round" fill="none" opacity=".75"/></g>'),
    rect(337,64,24,15,'#f1deb6'),rect(360,67,7,7,'#e0c999'),rect(374,74,43,5,'#dba86d')
  ].join('');
  const house=()=>[
    rect(0,0,480,178,'#a4b4a5'),path('M0 81 L76 42 L120 68 L173 42 L237 80 L295 45 L354 67 L420 34 L480 69 V130 H0 Z','#6d8276'),
    rect(66,55,348,74,'#b6a48b'),brickwork(66,70,348,59),
    path('M47 57 L77 38 H173 L184 30 H235 L249 43 H316 L328 35 H399 L433 58 H298 L278 52 H216 L197 59 Z','#6b6460'),
    rect(102,69,20,60,'#817765'),rect(353,69,22,60,'#817765'),rect(212,69,59,60,'#665b53'),
    path('M0 130 H480 V178 H0 Z','#b6ae8b'),path('M12 135 L37 117 L61 135 Z M291 149 L319 129 L350 149 Z M424 126 L447 103 L467 126 Z','#82786a'),
    rect(20,35,15,94,'#665c4f'),path('M0 16 H47 V24 H73 V46 H15 V40 H0 Z','#6b8268'),rect(445,43,13,88,'#665c4f'),path('M413 29 H480 V61 H436 V49 H413 Z','#6b8268')
  ].join('');
  const labels=['古街暖灯','老巷光影','落日石桥','客栈夜窗','早餐晨光','古宅檐影','雷雨重逢'];
  const drawings=[()=>oldStreet(true),()=>oldStreet(false),()=>bridge(false),inn,breakfast,house,()=>bridge(true)];
  const effects=['lamps','shade','sunset','window','steam','shadow','rain'];
  const roles=[['演员1 · 街坊'],['演员2 · 街坊','演员3 · 讲解员'],['陪坐者'],['演员4 · 旅客'],['演员5 · 店主'],
    ['演员6 · 借宿者','演员7 · 借宿者','演员8 · 志愿者','演员9 · 街坊','演员10 · 街坊'],['演员4 · 旅客','演员11 · 族谱保管人']];
  function markup({index,actor,peers,speaker,portrait,entering=false,fade=false}){
    const people=[actor,...peers],current=people.find(p=>p.id===speaker)||actor;
    const art=drawings[index]?.()||'';
    return '<section class="m3213-stage stage-'+effects[index]+(entering?' m3214-entering':'')+(fade?' m3214-fading':'')+'" data-story-stage="'+(index+1)+'" aria-label="'+labels[index]+'">'+
      '<div class="m3213-stage-art" aria-hidden="true"><svg viewBox="0 0 480 178" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">'+art+'</svg><div class="m3213-stage-atmosphere"></div></div>'+
      '<div class="m3213-stage-heading"><span class="m3213-stage-label">'+labels[index]+'</span><span class="m3213-stage-speaking" role="status">当前：'+esc(current.name)+'</span></div>'+
      '<div class="m3213-stage-cast" role="list" style="--stage-count:'+people.length+'">'+people.map((p,position)=>{
        const speaking=p.id===current.id;
        return '<div role="listitem" class="m3213-stage-slot'+(speaking?' is-speaking':'')+'" style="--stage-slot:'+position+'" data-stage-actor="'+esc(p.id)+'"'+(speaking?' aria-current="true"':'')+'>'+
          '<span class="m3213-stage-avatar">'+portrait(p)+'</span><span class="m3213-stage-name">'+esc(p.name)+'</span><small>'+(position===0?'主角':roles[index]?.[position-1]||'本幕演员')+'</small></div>';
      }).join('')+'</div>'+(fade?'<div class="m3214-fade-overlay" aria-hidden="true">场景淡出</div>':'')+'</section>';
  }
  window.M3213HeritageStage=Object.freeze({markup});
})();
