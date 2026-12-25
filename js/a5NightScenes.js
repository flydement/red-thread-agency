'use strict';
// A5.36 夜话扩展：动态场景画、长篇连载、情趣骰子与夜色画册。
// 画面只画环境与穿着整齐的剪影，不画性爱；文字含蓄，淡出处理。资格与意愿检查全部沿用 M3AdultMoments。
(()=>{
  const wrap=(id,label,defs,art)=>'<svg class="a5n-art a5n-is-'+id+'" viewBox="0 0 320 150" role="img" aria-label="'+label+'" preserveAspectRatio="xMidYMid slice"><defs>'+defs+'</defs>'+art+'</svg>';
  const sky=(id,top,low)=>'<linearGradient id="a5n-'+id+'" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient>';
  const glow=(id,color)=>'<radialGradient id="a5n-'+id+'"><stop stop-color="'+color+'" stop-opacity=".85"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>';
  const back=id=>'<rect width="320" height="150" fill="url(#a5n-'+id+')"/>';
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const stars=n=>many(n,i=>'<circle class="a5n-twinkle" style="animation-delay:-'+(i*.37%3).toFixed(2)+'s" cx="'+(i*67+13)%320+'" cy="'+(i*29+9)%74+'" r="'+(i%3?.8:1.4)+'" fill="#fff3cf"/>');
  const candle=(x,y,h,d)=>'<circle class="a5n-flicker" style="animation-delay:-'+d+'s" cx="'+x+'" cy="'+(y-h-8)+'" r="34" fill="url(#a5n-flame)"/><rect x="'+(x-5)+'" y="'+(y-h)+'" width="10" height="'+h+'" rx="2" fill="#f3dfc0"/>'+
    '<path class="a5n-flame" style="animation-delay:-'+d+'s;transform-origin:'+x+'px '+(y-h)+'px" d="M'+x+' '+(y-h-16)+'q7 9 0 15q-7-6 0-15z" fill="#ffd27a"/>';
  // 两个穿戴整齐的人影：长裙与西装。
  const couple='<g class="a5n-sway" fill="#1c0f18"><circle cx="150" cy="58" r="9"/><path d="M139 70q11-6 21 0l4 28-3 40h-9l-3-32-4 32h-9l1-40z"/><circle cx="171" cy="62" r="8.5"/><path d="M163 53q9-8 17 1q4 12-1 20l-5-10z"/><path d="M164 73q8-5 15 1l2 24 12 40h-35l7-40z"/><path d="M158 76l20 4-1 5-20-3zM166 82l-22 6 1 4 22-5z"/></g>';
  const SCENES=Object.freeze({
    candle:['烛光晚餐',()=>wrap('candle','烛光轻轻摇动',sky('c1','#3b1620','#170a12')+glow('flame','#ffb650'),back('c1')+'<rect y="118" width="320" height="32" fill="#4a1f25"/><path d="M0 118h320" stroke="#a5663f"/>'+candle(118,118,34,.2)+candle(160,118,46,.9)+candle(204,118,28,1.5)+many(6,i=>'<ellipse cx="'+(40+i*46)+'" cy="'+(130+i%3*5)+'" rx="5" ry="2.6" fill="#a3303d"/>'))],
    rain:['雨夜窗边',()=>wrap('rain','雨水顺着窗玻璃滑落',sky('r1','#22304a','#121826')+glow('flame','#ffb650'),back('r1')+many(9,i=>'<circle class="a5n-twinkle" style="animation-delay:-'+i*.5+'s" cx="'+(20+i*36)+'" cy="'+(70+i*23%50)+'" r="'+(7+i%4*3)+'" fill="'+['#f2b45c','#d9676a','#6fa3c9'][i%3]+'" opacity=".4"/>')+many(26,i=>'<path class="a5n-rain" style="animation-delay:-'+(i*.31%1.6).toFixed(2)+'s" d="M'+(i*47+8)%320+' -20v'+(14+i%4*5)+'" stroke="#bcd3ea" stroke-width="1.2" opacity=".65"/>')+'<path d="M0 0h320v150h-320zM10 10v130h145v-130zM165 10v130h145v-130z" fill="#2a1a18" fill-rule="evenodd"/>')],
    moon:['月光窗帘',()=>wrap('moon','月光下窗帘轻轻飘动',sky('m1','#1d2550','#3b2a55')+glow('moon','#fff0c4'),back('m1')+stars(18)+'<circle cx="160" cy="44" r="44" fill="url(#a5n-moon)"/><circle cx="160" cy="44" r="17" fill="#fff3d2"/><path d="M0 128q80-14 160-4t160-4v30h-320z" fill="#140f24"/><g class="a5n-curtain"><path d="M0 0h96q-8 40-30 74t-26 76h-40z" fill="#8d3f55"/><path d="M22 0q-2 80-10 150M50 0q-6 70-28 150M76 0q-12 60-42 120" stroke="#6b2b42" fill="none" stroke-width="3"/></g><g class="a5n-curtain is-right"><path d="M320 0h-96q8 40 30 74t26 76h40z" fill="#8d3f55"/><path d="M298 0q2 80 10 150M270 0q6 70 28 150M244 0q12 60 42 120" stroke="#6b2b42" fill="none" stroke-width="3"/></g>')],
    neon:['霓虹江岸',()=>wrap('neon','江对岸的霓虹灯明灭',sky('n1','#241640','#5a2450'),back('n1')+many(11,i=>'<rect x="'+i*30+'" y="'+(34+i*37%46)+'" width="26" height="90" fill="#1b1230"/>'+many(6,k=>'<rect class="a5n-twinkle" style="animation-delay:-'+((i*3+k)*.41%3).toFixed(2)+'s" x="'+(i*30+5+k%2*10)+'" y="'+(44+i*37%46+(k>>1)*13)+'" width="5" height="6" fill="'+['#ffcf70','#ff7f9c','#7fd4e8'][(i+k)%3]+'"/>'))+'<rect y="112" width="320" height="38" fill="#2a1838"/>'+many(12,i=>'<path class="a5n-ripple" style="animation-delay:-'+i*.4+'s" d="M'+(i*27+4)+' '+(119+i%4*7)+'h20" stroke="'+['#ffcf70','#ff7f9c','#7fd4e8'][i%3]+'" stroke-width="2" stroke-linecap="round"/>'))],
    spring:['温泉白雾',()=>wrap('spring','温泉上白雾升起',sky('s1','#1f3a44','#6b8f8c'),back('s1')+stars(10)+'<path d="M0 86l50-40 44 30 48-46 60 48 44-28 74 44v60h-320z" fill="#1c3036"/><ellipse cx="160" cy="124" rx="140" ry="24" fill="#8fc2bd"/><ellipse cx="160" cy="121" rx="118" ry="16" fill="#b5dad3"/>'+many(9,i=>'<circle cx="'+(24+i*34)+'" cy="'+(i%2?142:136)+'" r="'+(12+i%3*4)+'" fill="#3b4b4c"/>')+many(7,i=>'<ellipse class="a5n-steam" style="animation-delay:-'+i*.8+'s" cx="'+(60+i*33)+'" cy="112" rx="24" ry="12" fill="#f3fbf8" opacity=".35"/>'))],
    fire:['壁炉火光',()=>wrap('fire','壁炉里的火苗跳动',sky('f1','#3a1c18','#1a0d0d')+glow('flame','#ff9a3d'),back('f1')+'<path d="M92 34h136v116h-136z" fill="#6d3a2c"/><path d="M80 26h160v12h-160z" fill="#8d5038"/><path d="M110 60q50-26 100 0v90h-100z" fill="#1b0c0a"/><circle class="a5n-flicker" cx="160" cy="118" r="62" fill="url(#a5n-flame)"/>'+[[138,.1,'#e2552f'],[160,.6,'#ff9a3d'],[180,1.1,'#e2552f'],[152,.4,'#ffd27a'],[168,.9,'#ffd27a']].map(([x,d,c],i)=>'<path class="a5n-flame" style="animation-delay:-'+d+'s;transform-origin:'+x+'px 142px" d="M'+x+' '+(i<3?82:108)+'q18 30 0 58q-18-28 0-58z" fill="'+c+'"/>').join('')+'<path d="M122 140h76v8h-76z" fill="#4b2a1c"/>')],
    dance:['灯下共舞',()=>wrap('dance','两个人影在灯下慢慢共舞',sky('d1','#5b2438','#26111f')+glow('moon','#ffe0a3'),back('d1')+'<circle class="a5n-flicker" cx="160" cy="70" r="84" fill="url(#a5n-moon)" opacity=".7"/><ellipse cx="160" cy="138" rx="96" ry="9" fill="#1c0f18" opacity=".6"/>'+couple+many(8,i=>'<text class="a5n-note" style="animation-delay:-'+i*.7+'s" x="'+(30+i*37)+'" y="112" fill="#ffd9a0" font-size="'+(11+i%3*3)+'">'+(i%2?'♪':'♫')+'</text>'))],
    wine:['两杯红酒',()=>wrap('wine','两只酒杯轻轻相碰',sky('w1','#441a26','#1b0a13')+glow('flame','#ffb650'),back('w1')+'<circle class="a5n-flicker" cx="160" cy="60" r="70" fill="url(#a5n-flame)" opacity=".5"/>'+[['',1],[' is-right',-1]].map(([c,k])=>'<g class="a5n-clink'+c+'"><g transform="translate('+(160-k*30)+' 28) rotate('+k*9+')"><path d="M-20 0h40q3 40-17 46v36h13v5h-32v-5h13v-36q-20-6-17-46z" fill="#ffffff2e" stroke="#ffe9cf" stroke-width="1.6"/><path d="M-19 16h38q-1 24-19 28q-18-4-19-28z" fill="#a3203a"/></g></g>').join('')+'<path class="a5n-twinkle" d="M160 16v14M152 23h16" stroke="#fff3cf" stroke-width="2"/>')],
    silk:['丝绸流光',()=>wrap('silk','丝绸像水一样起伏',sky('k1','#6d1f36','#2c0d1c'),back('k1')+many(6,i=>'<path class="a5n-silk" style="animation-delay:-'+i*.9+'s" d="M-40 '+(20+i*22)+'q50-26 100 0t100 0t100 0t100 0v26q-50 22-100 0t-100 0t-100 0t-100 0z" fill="'+['#a83a55','#8e2b46','#c25a70'][i%3]+'" opacity=".62"/>'))],
    stars:['山顶星空',()=>wrap('stars','山顶小屋上方星空闪烁',sky('t1','#0f1738','#33406e'),back('t1')+stars(46)+'<path class="a5n-meteor" d="M250 12l-34 20" stroke="#fff3cf" stroke-width="2" stroke-linecap="round"/><path d="M0 120l70-44 60 40 70-54 120 62v26h-320z" fill="#10162c"/><path d="M128 122v-20l24-16 24 16v20z" fill="#3b2623"/><rect class="a5n-flicker" x="144" y="104" width="16" height="12" fill="#ffc869"/>')],
    dawn:['清晨床头',()=>wrap('dawn','晨光照进房间，床头两只杯子冒着热气',sky('a1','#f3b98a','#f8e2c4')+glow('moon','#fff6d8'),back('a1')+'<circle class="a5n-flicker" cx="226" cy="44" r="56" fill="url(#a5n-moon)"/><path d="M168 8h116v82h-116zM224 8v82M168 48h116" fill="none" stroke="#a8714e" stroke-width="5"/><rect y="106" width="320" height="44" fill="#8d5a40"/><path d="M0 106h320" stroke="#c08a62" stroke-width="3"/>'+[70,112].map((x,i)=>'<path d="M'+x+' 82h26v18q0 6-6 6h-14q-6 0-6-6z" fill="'+(i?'#b3464c':'#f7efe2')+'"/><path d="M'+(x+26)+' 87q10 0 8 8t-9 5" fill="none" stroke="'+(i?'#b3464c':'#f7efe2')+'" stroke-width="3"/><path class="a5n-steam" style="animation-delay:-'+i*1.3+'s" d="M'+(x+13)+' 78q-7-8 0-15t0-15" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>').join(''))],
    club:['夜店舞池',()=>wrap('club','舞池彩灯旋转，人影晃动',sky('u1','#2a1052','#0d0620'),back('u1')+[['#ff5c8d',70],['#ffd166',160],['#5cc8ff',250]].map(([c,x],i)=>'<path class="a5n-beam" style="animation-delay:-'+i*1.1+'s;transform-origin:'+x+'px 0" d="M'+x+' 0l-34 150h68z" fill="'+c+'" opacity=".28"/>').join('')+'<circle cx="160" cy="20" r="13" fill="#d9dcef"/><path d="M147 20h26M160 7v26M151 11l18 18M169 11l-18 18" stroke="#8d92b8"/>'+many(13,i=>'<g class="a5n-bob" style="animation-delay:-'+(i*.23%1).toFixed(2)+'s" fill="#0a0416"><circle cx="'+(10+i*25)+'" cy="'+(112+i%3*5)+'" r="7"/><path d="M'+(-1+i*25)+' 150q0-30 11-30t11 30z"/>'+(i%3?'':'<path d="M'+(16+i*25)+' 124l9-22 4 2-7 24z"/>')+'</g>'))],
    factory:['工业区夜班',()=>wrap('factory','厂房亮着灯，烟囱冒着白烟',sky('i1','#2b2f4a','#b0603f'),back('i1')+stars(10)+'<path d="M0 150v-52l40-20v20l40-20v20l40-20v72zM190 150v-60h130v60z" fill="#1d1b26"/><path d="M212 90v-54h16v54zM246 90v-66h18v66z" fill="#2a2632"/>'+[220,255].map((x,k)=>many(3,i=>'<circle class="a5n-steam" style="animation-delay:-'+(i*1.8+k)+'s" cx="'+(x+i*4)+'" cy="'+(k?20:32)+'" r="'+(9+i*3)+'" fill="#e8dcd4" opacity=".5"/>')).join('')+many(12,i=>'<rect class="a5n-twinkle" style="animation-delay:-'+i*.4+'s" x="'+(i<6?10+i*18:200+(i-6)*19)+'" y="112" width="11" height="14" fill="#ffc869"/>'))],
    shopfront:['打烊的门面',()=>wrap('shopfront','卷帘门半掩，门缝透出暖光',sky('p1','#2a1f33','#4a2b30')+glow('flame','#ffb650'),back('p1')+'<rect x="50" y="34" width="220" height="104" fill="#5a2f28"/><path d="M40 22h240l10 18h-260z" fill="#a3303d"/><path d="M40 22l-10 18h26l6-18zM100 22l-4 18h26l2-18zM160 22v18h26l-2-18zM220 22l4 18h26l-6-18z" fill="#f3dfc0" opacity=".85"/><rect x="74" y="54" width="172" height="84" fill="#ffd58a"/><circle class="a5n-flicker" cx="160" cy="118" r="60" fill="url(#a5n-flame)"/><g class="a5n-shutter"><rect x="74" y="46" width="172" height="56" fill="#8c8a93"/>'+many(7,i=>'<path d="M74 '+(53+i*8)+'h172" stroke="#6a6872" stroke-width="2"/>')+'</g><rect y="138" width="320" height="12" fill="#1f1720"/>'+[62,258].map((x,i)=>'<g class="a5n-clink'+(i?' is-right':'')+'"><path d="M'+x+' 40v10" stroke="#e8c26d" stroke-width="2"/><ellipse cx="'+x+'" cy="60" rx="11" ry="10" fill="#d8403f"/></g>').join(''))],
    stalls:['收摊的菜市场',()=>wrap('stalls','傍晚的菜摊，灯泡轻轻摇晃',sky('v1','#e79a5b','#7a3f45'),back('v1')+[['#b3464c',6],['#3f7d6b',112],['#c98a2e',218]].map(([c,x],k)=>'<path d="M'+x+' 40h96l8 20h-112z" fill="'+c+'"/><path d="M'+(x+4)+' 60v78M'+(x+92)+' 60v78" stroke="#4a2b22" stroke-width="4"/><path d="M'+(x-2)+' 104h100v34h-100z" fill="#7b4a30"/>'+many(9,i=>'<circle cx="'+(x+8+i*10)+'" cy="'+(100-i%2*7)+'" r="7" fill="'+[['#e8604c','#f0a24a'],['#6ea84f','#8cc152'],['#f2b05e','#d9676a']][k][i%2]+'"/>')+'<g class="a5n-bulb" style="transform-origin:'+(x+48)+'px 60px;animation-delay:-'+k+'s"><path d="M'+(x+48)+' 60v14" stroke="#3a2420"/><circle cx="'+(x+48)+'" cy="79" r="13" fill="#ffe39a" opacity=".35"/><circle cx="'+(x+48)+'" cy="79" r="5" fill="#fff0b8"/></g>').join('')+'<rect y="138" width="320" height="12" fill="#3a2226"/>')],
    office:['加班的写字楼',()=>wrap('office','落地窗外灯火，桌上台灯亮着',sky('o1','#17203f','#3a3a63')+glow('flame','#ffd27a'),back('o1')+many(9,i=>'<rect x="'+(8+i*35)+'" y="'+(30+i*31%40)+'" width="28" height="90" fill="#10162c"/>'+many(6,k=>'<rect class="a5n-twinkle" style="animation-delay:-'+((i*5+k)*.33%3).toFixed(2)+'s" x="'+(13+i*35+k%2*11)+'" y="'+(38+i*31%40+(k>>1)*13)+'" width="6" height="6" fill="#ffd98a"/>'))+'<path d="M0 0v118M107 0v118M213 0v118M320 0v118" stroke="#0b0f1f" stroke-width="7"/><rect y="116" width="320" height="34" fill="#4b3329"/><circle class="a5n-flicker" cx="106" cy="94" r="42" fill="url(#a5n-flame)"/><path d="M92 116h28M106 116v-24l-14-12M82 84l18-12 6 12z" stroke="#e8c26d" stroke-width="3" fill="#e8c26d"/><path d="M160 88h58v28h-58zM150 116h78v4h-78z" fill="#1c2030"/><path d="M165 93h48v19h-48z" fill="#8fb7d9"/><path d="M250 100h16v16h-16z" fill="#f7efe2"/><path class="a5n-steam" d="M258 98q-6-7 0-13t0-13" stroke="#fff" stroke-width="3" fill="none"/>')],
    billiard:['老码头台球巷',()=>wrap('billiard','低垂的灯照着台球桌，白球来回滚动',sky('b1','#2b1b16','#120b0a')+glow('flame','#ffd27a'),back('b1')+'<g class="a5n-bulb" style="transform-origin:160px 0"><path d="M160 0v24" stroke="#8a6a4a" stroke-width="2"/><path d="M128 40q32-32 64 0z" fill="#3f7d6b"/><ellipse cx="160" cy="41" rx="30" ry="4" fill="#ffe39a"/></g><circle class="a5n-flicker" cx="160" cy="84" r="86" fill="url(#a5n-flame)" opacity=".6"/><path d="M62 70h196l40 62h-276z" fill="#6d3a2c"/><path d="M72 76h176l32 48h-240z" fill="#23705a"/>'+[[190,92,'#c33b4e'],[208,98,'#e8b23d'],[204,86,'#3f5aa8'],[222,92,'#1c1c22'],[96,112,'#d9676a']].map(([x,y,c])=>'<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+c+'"/>').join('')+'<circle class="a5n-roll-ball" cx="110" cy="98" r="6" fill="#fff8ea"/><path d="M20 146l74-42" stroke="#d9a76a" stroke-width="4" stroke-linecap="round"/>')],
    station:['末班车站台',()=>wrap('station','夜里的站台，列车亮着灯停靠',sky('z1','#1b2440','#4a3550'),back('z1')+stars(12)+'<path d="M0 30h320v10h-320z" fill="#3a2a30"/><path d="M36 40v84M284 40v84" stroke="#3a2a30" stroke-width="7"/><g class="a5n-bulb" style="transform-origin:160px 40px"><path d="M160 40v10" stroke="#8a6a4a" stroke-width="2"/><circle cx="160" cy="60" r="11" fill="#fff6e0" stroke="#7d1a1e" stroke-width="3"/><path d="M160 60v-7M160 60h5" stroke="#3a2420" stroke-width="2"/></g><g class="a5n-train"><rect x="20" y="76" width="280" height="44" rx="8" fill="#2f6b5e"/><path d="M20 106h280" stroke="#e8c26d" stroke-width="4"/>'+many(7,i=>'<rect class="a5n-twinkle" style="animation-duration:6s;animation-delay:-'+i*.7+'s" x="'+(32+i*38)+'" y="84" width="26" height="15" rx="3" fill="#ffdf94"/>')+'</g><rect y="122" width="320" height="28" fill="#5b4a48"/><path d="M0 125h320" stroke="#e8c26d" stroke-width="2"/><path d="M226 128h22v15h-22zM232 128v-5h10v5" fill="#8d4a33" stroke="#5c2c1f" stroke-width="2"/>')],
    mask:['假面舞会',()=>wrap('mask','两张面具在彩灯下晃动',sky('q1','#2b1748','#120a22')+glow('moon','#ffd98a'),back('q1')+many(12,i=>'<circle class="a5n-twinkle" style="animation-delay:-'+i*.3+'s" cx="'+(14+i*27)+'" cy="'+(16+Math.abs(i-5.5)*2.2)+'" r="4" fill="'+['#ffcf70','#ff7f9c','#7fd4e8'][i%3]+'"/>')+[['',104,'#c33b4e'],[' is-right',216,'#3f5aa8']].map(([c,x,f])=>'<g class="a5n-clink'+c+'"><g transform="translate('+x+' 80)"><path d="M-44-12q22-16 44-4q22-12 44 4q2 32-22 32q-14 0-22-14q-8 14-22 14q-24 0-22-32z" fill="'+f+'" stroke="#e8c26d" stroke-width="2.5"/><ellipse cx="-20" cy="0" rx="10" ry="6" fill="#120a22"/><ellipse cx="20" cy="0" rx="10" ry="6" fill="#120a22"/></g></g>').join(''))]
  });
  const art=id=>Object.hasOwn(SCENES,id)?SCENES[id][1]():'';
  const MAP=Object.freeze({text:'neon',hands:'neon',dance:'dance',cook:'candle',wine:'wine',carry:'dance',massage:'candle',whisper:'neon',kiss:'rain',robe:'silk',
    rain:'rain',shirt:'candle',blackout:'candle',trip:'stars',promise:'dawn',firsttime:'moon',hotel:'moon',fantasy:'mask',meng:'wine',xu:'dance',he:'silk',lu:'fire',jiang:'dawn',duan:'neon',
    morning:'dawn',wake:'dawn',bath:'spring',shower:'spring',spring:'spring',hello:'neon',gaze:'neon',close:'dance',drink:'wine',night:'moon',stay:'dawn'});
  const NIGHT=['moon','silk','fire','candle'];
  const sceneFor=key=>MAP[key]||NIGHT[[...String(key)].reduce((n,c)=>n+c.charCodeAt(0),0)%NIGHT.length];

  // 长篇：每天一章，选择累积「温柔 / 大胆」，决定结局。
  const ch=(title,scene,text,soft,bold,sex=false)=>Object.freeze({title,scene,text,sex,choices:Object.freeze([Object.freeze({tone:0,label:soft[0],text:soft[1]}),Object.freeze({tone:1,label:bold[0],text:bold[1]})])});
  const SERIALS=Object.freeze([
    {id:'suite',name:'江景套房',need:40,blurb:'一次说走就走的周末，一间能看见整条江的房间。',chapters:[
      ch('入住','neon','前台递来一张房卡，指尖碰了碰。电梯里只有{a}和{b}，数字一层一层往上跳，谁都没有说话。',['先去看窗外的江','{b}把脸贴在玻璃上，呼出一小团白雾，写下两个人的名字。{a}从身后伸手，在中间补了一颗歪歪的心。'],['电梯里就牵过来','门刚合上，{a}的手已经找到{b}的腰。到了二十八楼，两个人都忘了按开门。']),
      ch('客房晚餐','candle','餐车推进来，盖子底下只有一份甜点，两把勺子。{b}说：「我故意只点了一份。」',['你一口，我一口','最后一口推来推去，奶油沾到了嘴角。{a}用拇指擦掉，想了想，自己尝了。'],['让对方闭上眼睛','{b}闭着眼等那一勺甜，等来的却是更软的东西。「骗子。」话是这么说，眼睛却没睁开。']),
      ch('浴缸里的江','spring','浴缸就在落地窗边，水汽漫上来，江上的灯都晕成了一团。{a}背对着门问：「水正好，你来不来？」',['隔着门陪对方聊天','一扇门，两边的影子靠在一起。水凉了两回，{b}才发现自己的手一直贴在门上。'],['关掉灯，走进去','灯一关，只剩江面的光在天花板上晃。水漫出来一地，肩膀贴着肩膀，心跳比水声响。']),
      ch('不拉窗帘','moon','夜很深了，整座城都在脚下。{b}躺在月光里，轻轻喊了一声{a}的名字，尾音拖得很长。',['慢慢来，一整夜都是我们的','吻从额头开始，走得很慢，每停一处都要问一句「可以吗」。答案一次比一次轻，最后化成了抱紧的手臂。'],['「别等了」','衣服从门口一路落到床边。月光照着起伏的被子，江上有船鸣笛，正好盖住了一声没忍住的叫唤。'],true)],
      ends:['退房那天，{b}把写过名字的那扇窗拍了下来：「以后每年都来写一次。」','退房时，{a}多付了一天房费。那张「请勿打扰」，又挂了整整一天。','两个人各偷了一颗薄荷糖，约好下次换一条江，再看一次夜。']},
    {id:'masquerade',name:'假面之夜',need:60,blurb:'戴上面具，假装互不相识，再认识一次。',chapters:[
      ch('陌生人','mask','老剧场办假面舞会。{a}隔着人群看见一张蓝面具，明知道底下是谁，还是走过去问：「一个人来的？」',['认真自我介绍一遍','「我叫……今晚叫我月亮吧。」{b}忍着笑伸出手。{a}握住，吻在手背上：「幸会，月亮。」'],['只说一句「跟我走」','{b}歪着头打量了三秒，把酒杯塞进{a}手里：「那要看你舞跳得怎么样。」']),
      ch('一支舞','dance','灯暗下来，音乐很慢。隔着面具，熟悉的眼睛忽然变得陌生，看一眼就会心跳漏拍。',['只跳舞，不越界','手规规矩矩放在腰上，可越规矩，越想知道再往下会怎样。一曲结束，两个人都出了一层薄汗。'],['贴着耳朵说悄悄话','「你的手在抖。」「因为你靠得太近。」「那我退开？」「不许。」']),
      ch('后台走廊','silk','后台挂满戏服，绸缎擦过手臂，凉凉的。外面还在鼓掌，{b}抓住{a}的领口，把人拉进了衣架后面。',['先摘下彼此的面具','面具落进掌心，{b}的脸红得厉害：「原来是你啊。」「一直都是我。」这一吻，比陌生人的更要命。'],['面具留着，只吻嘴唇','隔着面具磕磕碰碰，两个人都在笑。绸缎从架子上滑下来，正好把人盖在里面。']),
      ch('回家以后','fire','钥匙转了三次才打开门。面具还歪在脸上，{b}靠着门板，低声问：「陌生人，要进来坐坐吗？」',['「要，而且不想走了」','坐是没有坐成。炉火映着两个人的影子，慢慢叠成一个。那一夜很长，长到火都熄了，人还没睡。'],['把戏演到底','「你叫什么来着？」「你待会儿自己喊。」后来果然喊了，一遍又一遍，嗓子都哑了。'],true)],
      ends:['两张面具并排挂在床头。{b}说：「再遇见一百次，我还是会跟你走。」','从那以后，谁先戴上面具，谁就说了算。那两张面具，磨得比什么都快。','面具收进抽屉，留了一条缝。两个人都知道，总有一天还会再打开。']},
    {id:'pact',name:'四夜之约',need:75,blurb:'四个晚上，四条规矩，谁先忍不住谁就输。',chapters:[
      ch('第一夜：只许看','candle','规矩写在便签上：今晚只许看，不许碰。{b}坐在烛光另一头，慢慢把头发放了下来。',['看着，说出喜欢的地方','「眼睛。」「还有？」「耳朵后面那颗痣。」{a}一样一样数下去，{b}先捂住了脸。'],['故意解开一颗扣子','只一颗而已。{a}的喉结动了动，攥着椅子扶手，指节都白了。「犯规。」「规矩里没写。」']),
      ch('第二夜：只许听','rain','今晚关灯，隔着枕头，只许说话。窗外下着雨，{b}的声音比雨还轻。',['讲第一次心动的时候','原来是同一天，同一场雨，同一个屋檐。黑暗里两只手找了半天，最后只勾住了小指。'],['讲现在最想做的事','{b}说得很慢，一句一停。说到第三句，{a}把被子拉过头顶：「别说了，我要输了。」']),
      ch('第三夜：只许碰一处','silk','每人只能选一处。{a}想了很久，{b}已经把手伸过来：「我选好了。」',['选手心','指尖在手心里画圈，写字，让对方猜。写到第三个字，两个人都没再笑。'],['选后颈','掌心覆上去的那一刻，{b}整个人都软了。只是一处，却好像哪里都被碰到了。']),
      ch('第四夜：没有规矩','moon','便签被撕掉了。{a}和{b}面对面站着，忍了三天的话、三天的手，全都到了边上。',['先抱很久','抱到心跳变成同一个节奏，才慢慢倒进床里。每一下都温柔，每一下都是攒了三天的想念。'],['一秒也不等','谁先动的手，后来争了很久都没有结论。床单皱成一团，那三天的账，一笔一笔全讨了回来。'],true)],
      ends:['便签背面多了一行小字：「第五夜：你在就好。」','第五夜，两个人又写了新的规矩。没有一条撑过十分钟。','四张便签夹进书里，谁都说是对方输了，谁都赢得很高兴。']}
  ].map(x=>Object.freeze({...x,chapters:Object.freeze(x.chapters),ends:Object.freeze(x.ends)})));
  const CHAPTER_GAIN=4;

  const DICE=Object.freeze({
    act:Object.freeze([['从背后抱住','{x}从背后抱住{y}，下巴搁在肩窝里，呼吸一下一下落在颈侧。'],['亲吻后颈','{x}拨开{y}颈后的头发，轻轻吻了一下，等那阵颤过去，又吻了一下。'],['蒙眼喂酒','{x}用围巾蒙住{y}的眼睛，杯沿慢慢送到唇边。酒洒了一点，没有浪费。'],['解开三颗扣子','{x}只解三颗，一颗比一颗慢。{y}数到三，忽然希望规则是四颗。'],
      ['说一句真心话','{x}贴着{y}耳朵说了一句真心话。话很短，{y}的脸红了很久。'],['冰块游戏','{x}含着一小块冰凑过来，凉意从{y}的锁骨滑下去，很快就化了。'],['互相按摩','{x}把掌心搓热，从{y}的肩膀揉到腰窝，力道越来越慢，话也越来越少。'],['慢舞一曲','{x}牵着{y}慢慢转圈，脚步越来越小，最后只剩下抱着。']].map(Object.freeze)),
    place:Object.freeze([['沙发上','沙发陷下去一块，抱枕掉了一地，谁也没捡。','fire'],['厨房里','灶上的水开了又凉，灯一直亮着。','candle'],['阳台上','夜风很凉，两个人就靠得更紧一点。','neon'],['浴室门口','水汽漫出来，镜子上留下半个手印。','spring'],['窗帘后面','月光从缝里漏进来，照见两双交叠的脚。','moon'],['地毯上','毯子很软，时间也跟着软了下来。','silk']].map(Object.freeze))
  });
  const DICE_MODES=Object.freeze({all:'全部混合',soft:'温和浪漫',role:'角色扮演',bold:'进阶挑战'});
  const DICE_THEMED=Object.freeze({
    soft:Object.freeze([['从背后抱住','{x}从背后抱住{y}，下巴搁在肩窝里，呼吸一下一下落在颈侧。'],['慢舞一曲','{x}牵着{y}慢慢转圈，脚步越来越小，最后只剩下抱着。'],['互相按摩','{x}把掌心搓热，从{y}的肩膀揉到腰窝，力道越来越慢，话也越来越少。'],['说一句真心话','{x}贴着{y}耳朵说了一句真心话。话很短，{y}的脸红了很久。']].map(Object.freeze)),
    role:Object.freeze([['假面初遇','{x}压低声音装作今晚刚认识的陌生人，向{y}发出邀舞，眼神却早就出卖了熟悉。'],['私人调酒师','{x}替{y}调了一杯特调，附在耳边念出今晚的隐藏酒单。'],['深夜来访客','{x}轻轻敲响房门，问{y}今晚愿不愿意收留一位迷路的旅人。'],['蒙眼喂酒','{x}用围巾蒙住{y}的眼睛，杯沿慢慢送到唇边。酒洒了一点，没有浪费。']].map(Object.freeze)),
    bold:Object.freeze([['解开三颗扣子','{x}只解三颗，一颗比一颗慢。{y}数到三，忽然希望规则是四颗。'],['冰块游戏','{x}含着一小块冰凑过来，凉意从{y}的锁骨滑下去，很快就化了。'],['亲吻后颈','{x}拨开{y}颈后的头发，轻轻吻了一下，等那阵颤过去，又吻了一下。'],['一分钟不许躲','{x}贴近耳廓数到六十，{y}的呼吸越来越乱，却一步也没退。']].map(Object.freeze))
  });
  let diceMode='all';
  const DICE_NEED=40,DICE_GAIN=3;
  const M=()=>window.M3AdultMoments,E=()=>window.GameEngine;
  const hash=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;return (h^h>>>13)>>>0;};
  const names=c=>({a:c.row.male.name,b:c.row.female.name});
  const fill=(t,v)=>t.replace(/\{([abxy])\}/g,(_,k)=>v[k]);
  const raw=(e,id)=>e.state.m3Moments?.[id]||{};
  const paths=v=>Array.isArray(v)?v.filter(x=>x===0||x===1).slice(0,4):[];
  const album=(e,id)=>(Array.isArray(raw(e,id).scenes)?raw(e,id).scenes:[]).filter((x,i,a)=>Object.hasOwn(SCENES,x)&&a.indexOf(x)===i);
  const addScene=(e,id,scene)=>[...new Set([...album(e,id),scene])];
  const pairOf=(e,id)=>M().pairs(e).find(x=>x.id===id);
  const gate=(e,c,need)=>!c?'没有找到这对成年伴侣。':M().blocked(e,c)||(c.closeness<need?'两人还没到这一步，亲密度需达到 '+need+'。':'');
  function raise(c,gain){
    const field=c.kind==='dating'?'affection':'satisfaction',next=Math.min(100,c.closeness+gain);
    c.row[field]=next;return (c.kind==='dating'?'感情度':'满意度')+' +'+(next-c.closeness)+'（当前 '+next+'）';
  }
  function serialView(e,c,id){
    const s=SERIALS.find(x=>x.id===id);if(!s)return null;
    const path=paths(raw(e,c.id).serial?.[id]),bold=path.filter(Boolean).length,over=path.length>=s.chapters.length;
    return {s,path,over,today:raw(e,c.id).serialDay===e.state.day,chapter:over?null:s.chapters[path.length],ending:over?s.ends[bold<2?0:bold>2?1:2]:''};
  }
  function read(e,pairId,id,choice){
    const c=pairOf(e,pairId),s=SERIALS.find(x=>x.id===id),bad=gate(e,c,s?.need??101);
    if(bad)return {ok:false,msg:bad};
    const v=serialView(e,c,id);
    if(v.over)return {ok:false,msg:'这个故事已经写完了。'};
    if(v.today)return {ok:false,msg:'今天已经读过一章，明天再继续。'};
    const pick=v.chapter.choices[choice];if(!pick)return {ok:false,msg:'请选择一个走向。'};
    const unfit=v.chapter.sex?M().sexBlocked(e,c):'';if(unfit)return {ok:false,msg:unfit};
    return e.commitGameplay('relationship','adultSerial',()=>{
      if(v.chapter.sex&&!window.PrivateHistory.record(e,c.row))throw Error('这次没有记录成功，请稍后再试。');
      const old=raw(e,pairId),msg=raise(c,CHAPTER_GAIN);
      e.state.m3Moments={...e.state.m3Moments,[pairId]:{...old,serialDay:e.state.day,serial:{...old.serial,[id]:[...v.path,choice]},scenes:addScene(e,pairId,v.chapter.scene)}};
      e.saveGame();
      const now=serialView(e,c,id);
      return {ok:true,scene:v.chapter.scene,text:fill(pick.text+(now.over?' '+now.ending:''),names(c)),msg:msg+(v.chapter.sex?' · 双方各 +1 次':'')+(now.over?' · 全篇完':'')};
    });
  }
  function dice(e,c,mode=diceMode){
    const m=Object.hasOwn(DICE_MODES,mode)?mode:'all';
    const d=raw(e,c.id).dice,now=d?.day===e.state.day?d:{},turn=now.turn===1?1:0,seed=[c.id,e.state.day,turn].join(':')+(m==='all'?'':':'+m);
    const pool=m==='all'?DICE.act:DICE_THEMED[m];
    const act=pool[hash(seed+':act')%pool.length],place=DICE.place[hash(seed+':place')%DICE.place.length],first=hash(seed+':who')%2,n=names(c);
    return {turn,mode:m,done:now.done===true,x:first?n.b:n.a,y:first?n.a:n.b,act,place};
  }
  function roll(e,pairId,action,mode=diceMode){
    const c=pairOf(e,pairId),bad=gate(e,c,DICE_NEED);if(bad)return {ok:false,msg:bad};
    const d=dice(e,c,mode);
    if(d.done)return {ok:false,msg:'今天的骰子已经用过了，明天再掷。'};
    if(action==='again'&&d.turn)return {ok:false,msg:'每天只能重掷一次。'};
    if(!['again','do'].includes(action))return {ok:false,msg:'没有找到这项内容。'};
    return e.commitGameplay('relationship','adultDice',()=>{
      const old=raw(e,pairId),go=action==='do',msg=go?raise(c,DICE_GAIN):'';
      e.state.m3Moments={...e.state.m3Moments,[pairId]:{...old,dice:{day:e.state.day,turn:go?d.turn:1,done:go},...(go?{scenes:addScene(e,pairId,d.place[2])}:{})}};
      e.saveGame();
      return go?{ok:true,scene:d.place[2],text:fill(d.act[1],d)+d.place[1],msg}:{ok:true,text:'骰子又滚了一圈，换了一个新的组合。',msg:'今天不能再重掷'};
    });
  }

  let opened='';
  const esc=x=>window.GameUI.escapeAttr(String(x));
  function serialMarkup(e,c){
    const why=M().blocked(e,c),unfit=why?'':M().sexBlocked(e,c);
    return '<p class="a5m-note">每天读一章，你的选择会改变结局。每章 +'+CHAPTER_GAIN+'。</p>'+SERIALS.map(s=>{
      const v=serialView(e,c,s.id),lock=c.closeness<s.need,open=!lock&&!v.over&&!v.today&&!why,off=v.chapter?.sex&&unfit;
      return '<article class="a5m-story a5n-serial'+(open?' is-open':'')+'" data-a5n-serial="'+s.id+'">'+(open?art(v.chapter.scene):'')+
        '<header><strong>'+esc(s.name)+'</strong><small>'+(lock?'亲密度 '+s.need+' 解锁':v.over?'已完结':'第 '+(v.path.length+1)+' / '+s.chapters.length+' 章')+'</small></header>'+
        '<i class="a5n-steps" role="presentation">'+s.chapters.map((_,i)=>'<b'+(i<v.path.length?' class="is-on"':'')+'></b>').join('')+'</i>'+
        (open?'<h4>'+esc(v.chapter.title)+(v.chapter.sex?' <small>各记 1 次</small>':'')+'</h4><p>'+esc(fill(v.chapter.text,names(c)))+'</p>'+(off?'<p class="a5m-why">'+esc(unfit)+'</p>':'')+
          '<div class="a5m-choices">'+v.chapter.choices.map((q,i)=>'<button type="button" class="btn-subtle" data-a5n-read="'+s.id+'" data-choice="'+i+'"'+(off?' disabled':'')+'>'+esc(q.label)+'</button>').join('')+'</div>':
          '<p>'+esc(v.over?fill(v.ending,names(c)):v.today&&!lock?'今天已经读过一章，明天继续。':s.blurb)+'</p>')+
        (v.path.length?'<details><summary>重读前文</summary>'+v.path.map((k,i)=>'<p><strong>'+esc(s.chapters[i].title)+'</strong><br>'+esc(fill(s.chapters[i].text+' '+s.chapters[i].choices[k].text,names(c)))+'</p>').join('')+'</details>':'')+'</article>';
    }).join('');
  }
  function diceMarkup(e,c){
    const why=M().blocked(e,c),lock=c.closeness<DICE_NEED,d=dice(e,c);
    return '<section class="a5m-card" id="a5nDice"><h3>情趣骰子</h3>'+(lock?'<p>亲密度 '+DICE_NEED+' 解锁。</p>':
      '<div class="a5m-choices" role="group" aria-label="骰子主题" style="margin-bottom:6px">'+Object.entries(DICE_MODES).map(([k,v])=>'<button type="button" class="btn-subtle" data-a5n-dice-mode="'+k+'" aria-pressed="'+(d.mode===k)+'">'+v+'</button>').join('')+'</div>'+
      '<div class="a5n-dice"><span><small>谁主动</small>'+esc(d.x)+'</span><span><small>做什么</small>'+esc(d.act[0])+'</span><span><small>在哪里</small>'+esc(d.place[0])+'</span></div>'+
      (d.done?'<p>今天已经掷过了，明天再来。</p>':'<p class="item-desc">切换上方主题可即时预览不同风格；每天可免费重掷 1 次。</p><div class="a5m-choices"><button type="button" class="btn-primary" data-a5n-dice="do"'+(why?' disabled':'')+'>两人都点头 · +'+DICE_GAIN+'</button><button type="button" class="btn-subtle" data-a5n-dice="again"'+(why||d.turn?' disabled':'')+'>'+(d.turn?'今天已重掷':'换一个（每天一次）')+'</button></div>'))+'</section>';
  }
  function albumMarkup(e,c){
    const have=album(e,c.id),all=Object.keys(SCENES);if(!have.includes(opened))opened='';
    return '<p class="a5m-note">一起经历过的夜晚会留下一幅动态场景，已收集 '+have.length+' / '+all.length+'。</p>'+(opened?'<figure class="a5n-view">'+art(opened)+'<figcaption>'+esc(SCENES[opened][0])+'</figcaption></figure>':'')+
      '<div class="a5n-album">'+all.map(id=>have.includes(id)?'<button type="button" data-a5n-scene="'+id+'" aria-pressed="'+(opened===id)+'">'+art(id)+'<span>'+esc(SCENES[id][0])+'</span></button>':'<span class="is-locked"><b aria-hidden="true">？</b><span>未收集</span></span>').join('')+'</div>';
  }
  function bind(body,e,c,done,again){
    body.querySelectorAll('[data-a5n-read]').forEach(b=>b.onclick=()=>done(read(e,c.id,b.dataset.a5nRead,Number(b.dataset.choice))));
    body.querySelectorAll('[data-a5n-dice]').forEach(b=>b.onclick=()=>done(roll(e,c.id,b.dataset.a5nDice,diceMode)));
    body.querySelectorAll('[data-a5n-dice-mode]').forEach(b=>b.onclick=()=>{diceMode=b.dataset.a5nDiceMode;again();});
    body.querySelectorAll('[data-a5n-scene]').forEach(b=>b.onclick=()=>{opened=b.dataset.a5nScene;again();body.querySelector('.a5n-view')?.scrollIntoView({block:'nearest'});});
  }
  window.A5NightScenes=Object.freeze({SCENES,SERIALS,DICE,DICE_MODES,art,sceneFor,album,addScene,serialView,read,dice,roll,serialMarkup,diceMarkup,albumMarkup,bind});
})();
