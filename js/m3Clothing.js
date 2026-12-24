'use strict';
(function(){
  // Studio product photography and geometrically fitted transparent worn layers.
  const svg=(box,art)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'">'+art+'</svg>');
  const categories=Object.freeze([['head','头戴'],['neck','颈饰'],['upper','身穿'],['hands','手饰'],['chest','贴身上装'],['belly','腹部'],['waist','腰饰'],['hips','臀部 · 内搭'],['bottom','下装'],['pelvis','私密部位'],['legs','腿部'],['feet','脚穿']].map(Object.freeze));
  const kinds=Object.freeze({daily:'日常',style:'性感穿搭',adult:'成人情趣'});
  const artBox={head:'95 2 112 54',neck:'122 78 59 42',upper:'82 75 136 110',hands:'78 169 43 38',chest:'116 78 68 65',belly:'126 147 48 42',waist:'113 155 74 43',hips:'113 184 74 51',legs:'116 212 68 129',feet:'103 323 94 42'};
  const accents={
    neck:'<path d="M130 86q20 27 40 0" fill="none" stroke-width="4"/><path d="m150 103 5 6-5 7-5-7z"/>',
    hands:'<path d="M88 180q8 5 19 7l-2 5q-13-3-19-8z"/><circle cx="99" cy="186" r="3" fill="#f6e8cd"/>',
    belly:'<path d="m150 155 4 7 8 2-6 5 1 8-7-4-7 4 1-8-6-5 8-2z"/>',
    waist:'<path d="M124 162q26 7 52 0l3 9q-29 8-58 0z"/><rect x="144" y="163" width="12" height="10" rx="2" fill="#f6e8cd"/>'
  };
  const boxed=(main,edge,style)=>'<g stroke="'+edge+'" stroke-width="2.5"><rect x="14" y="20" width="68" height="58" rx="12" fill="'+main+'"/><path d="M15 42h66" opacity=".55"/><path d="'+(style==='adult'?'M40 45q0-9 8-9t8 9v2m-18 0h20v15H38z':'M48 35v29m-14-14h28m-23-9 18 18m-18 0 18-18')+'" stroke="#fff1d5" fill="none" stroke-linecap="round"/></g>';
  function themed(part,main,edge){
    if(part==='head')return hat(main,edge,'#dfc09e');
    if(part==='upper')return top(main,edge,'#f0e6c9',false);
    if(part==='feet')return shoes(main,edge,'#ebdcc3');
    if(part==='chest')return bralette.replace('#aa738b',main).replace('#66526b',edge);
    if(part==='hips')return underwear.replace('#826286',main).replace('#534658',edge);
    if(part==='legs')return hosiery.replace('#645a73',main).replace('#4c4557',edge);
    return '<g stroke="'+edge+'" stroke-linejoin="round" fill="'+main+'">'+accents[part]+'</g>';
  }
  const hat=(main,shade,band)=>`<g stroke="#3a3635" stroke-linejoin="round" stroke-width="2">
    <path d="M120 37q0-14 8-19 11-8 24-8 14 1 23 9 5 5 5 18z" fill="${main}"/>
    <path d="M119 33q30 8 62-1l2 8q-34 10-66 0z" fill="${band}"/>
    <path d="M119 37q29 7 63-2 12 2 13 8-7 9-45 9-30 0-42-8-1-4 11-7z" fill="${main}"/>
    <path d="M115 43q35 10 70-1" fill="none" stroke="${shade}"/>
    <path d="M140 19q12-4 22 0" stroke="#fff2ce" opacity=".7" fill="none"/></g>`;
  const beret=`<g stroke="#452e3b" stroke-width="2" stroke-linejoin="round">
    <path d="M122 28q-8-11 7-15 20-10 40-3 15 5 15 15 1 10-9 14-23 7-51-1z" fill="#9b3f62"/>
    <path d="M123 34q23 5 52-1l1 7q-28 8-51 0z" fill="#6e304d"/>
    <path d="M149 10l1-5 5 1-1 5" fill="#6e304d"/>
    <path d="M129 20q16-8 35-6" fill="none" stroke="#d17a91"/></g>`;
  const top=(main,edge,trim,long)=>`<g stroke="#344544" stroke-width="2" stroke-linejoin="round">
    <path d="${long?'M136 89L119 92 104 101 91 144 109 151 122 123 126 167Q150 173 174 167L178 123 191 151 209 144 196 101 181 92 164 89Q150 102 136 89Z':
      'M136 89L121 91 102 103 93 131 110 137 121 121 126 166Q150 172 174 166L179 121 190 137 207 131 198 103 179 91 164 89Q150 102 136 89Z'}" fill="${main}"/>
    <path d="M136 89l14 12 14-12 4 3-8 13-10-4-10 4-8-13z" fill="${trim}"/>
    <path d="M150 103v61m-17-24h11m14 0h9m-38 26q22 4 43 0" fill="none" stroke="${edge}"/>
    <circle cx="154" cy="112" r="1.8" fill="#e8d39c"/><circle cx="154" cy="124" r="1.8" fill="#e8d39c"/>
    <circle cx="154" cy="136" r="1.8" fill="#e8d39c"/></g>`;
  const shoes=(main,edge,laces)=>`<g stroke="#353a40" stroke-width="2" stroke-linejoin="round">
    <path d="M132 330q6 3 14 0l1 12q0 13-16 16h-15q-8-2-4-9l13-10z" fill="${main}"/>
    <path d="M154 330q7 3 14 0l7 9 13 10q4 7-4 9h-15q-16-3-16-16z" fill="${main}"/>
    <path d="M112 351q14 3 34-6m8 0q20 9 34 6" stroke="${edge}" stroke-width="3" fill="none"/>
    <path d="M128 340l10 2m-13 1 12 3m25-4 10-2m-9 6 12-3" stroke="${laces}" fill="none"/></g>`;
  const hosiery=`<g fill="#645a73" fill-opacity=".79" stroke="#4c4557" stroke-width="1.5">
    <path d="M123 218q10 6 25 5l-3 62-1 46q-4 7-13 3l-2-43z"/>
    <path d="M177 218q-10 6-25 5l3 62 1 46q4 7 13 3l2-43z"/>
    <path d="M124 219q13 5 23 5m6 0q12 0 23-5" stroke="#a28aaf" fill="none"/></g>`;
  const underwear=`<g fill="#826286" stroke="#534658" stroke-width="1.6" stroke-linejoin="round">
    <path d="M123 193q27 8 54 0l-1 17q-14 1-20 18h-12q-6-17-20-18z"/>
    <path d="M124 196q27 7 52 0m-45 11q13 7 19 14 6-7 19-14" fill="none" stroke="#d6bfce"/></g>`;
  const bralette=`<g fill="#aa738b" stroke="#66526b" stroke-width="1.6" stroke-linejoin="round">
    <path d="M128 89l5-3 7 20h20l7-20 5 3-5 22 8 10-2 12q-23 5-46 0l-2-12 8-10z"/>
    <path d="M127 129q23 5 46 0m-36-21q13 10 26 0" fill="none" stroke="#f2d4d8"/></g>`;
  const definitions=[
    ['rta_fern_cap','松绿色软帽','head',160,10,'95 2 112 54',hat('#627960','#405446','#d7bc81'),'宽软帽檐和浅色帽带。'],
    ['rta_berry_beret','莓色贝雷帽','head',220,14,'104 0 90 50',beret,'斜戴圆顶，搭一圈深莓色帽边。'],
    ['rta_jade_shirt','青玉短袖衫','upper',290,18,'82 76 136 109',top('#6b968c','#47786f','#e3ecd8',false),'翻领短袖，正面排扣。'],
    ['rta_ink_jacket','墨蓝旅行夹克','upper',430,26,'81 75 138 110',top('#536b85','#384b65','#bfc9d2',true),'深蓝外套，配浅色翻领和双侧口袋。'],
    ['rta_cream_sneakers','米白帆布鞋','feet',180,12,'103 323 94 42',shoes('#eddec1','#ddd5c3','#786858'),'浅色帆布鞋身，带对比色鞋带。'],
    ['rta_brown_walkers','栗棕系带鞋','feet',260,18,'103 323 94 42',shoes('#986c53','#473d3a','#e3cbaa'),'栗棕鞋面和深色鞋底。'],
    ['rta_silk_stockings','丝质丝袜','legs',190,8,'116 212 68 129',hosiery,'腿部装备，带独立属性加成。',{appeal:6,flirt:3}],
    ['rta_lace_underwear','情趣内裤','hips',230,8,'113 184 74 51',underwear,'臀部内搭，带独立属性加成。',{appeal:7,flirt:5}],
    ['rta_lace_bra','性感文胸','chest',280,10,'116 78 68 65',bralette,'胸部装备，带独立属性加成。',{appeal:8,flirt:4}]
  ];
  // Body points, charm, appeal and flirt are separate from consent and pregnancy rules.
  const additions=[
    ['head','帆布遮阳帽','深红缎带礼帽','桂花发膜',90,720,130,'#8b6048','#903950',5,30,7,3,4,2],
    ['neck','棉麻方巾','黑绒颈带','山茶颈霜',100,880,190,'#679286','#513d57',5,34,10,3,6,4],
    ['upper','白棉工装衫','酒红丝绒衫','衣物香氛',150,2200,300,'#b8b3a0','#7b354e',10,52,13,7,10,4],
    ['hands','木珠手链','宝石手链','山羊奶护手霜',80,1350,100,'#9c795b','#7a587f',4,30,6,3,5,3],
    ['chest','柔棉背心','月影蕾丝胸衣','清润身体乳',120,1180,150,'#9ba7ae','#873b62',7,34,9,2,11,6],
    ['belly','棉质暖腹贴','星芒肚脐饰','云杉润肤油',110,960,170,'#b58a61','#9875a0',7,32,9,2,6,5],
    ['waist','棕皮腰带','金丝链腰饰','柚香护理膏',130,1450,250,'#8e6656','#c19a57',9,39,12,4,8,6],
    ['pelvis','舒适棉质底裤','酒红缎面内搭','温和护理包',90,860,140,'#779389','#923951',5,28,8,1,10,7],
    ['legs','厚棉长袜','月影过膝丝袜','马栗舒缓凝露',80,1050,220,'#7d859e','#65435f',6,36,11,1,10,7],
    ['feet','街坊便鞋','漆皮细跟鞋','薄荷足浴盐',110,1650,120,'#99966d','#a94755',7,40,8,5,8,4]
  ].flatMap(([part,ordinary,elegant,care,basic,premium,supply,baseColor,styleColor,a,b,c,charm,appeal,flirt])=>[
    ['m321_'+part+'_daily',ordinary,part==='pelvis'?'hips':part,basic,a,artBox[part==='pelvis'?'hips':part],themed(part==='pelvis'?'hips':part,baseColor,'#454241'),'日常装备；性价比优先。',{charm},'daily'],
    ['m321_'+part+'_style',elegant,part==='pelvis'?'hips':part,premium,b,artBox[part==='pelvis'?'hips':part],themed(part==='pelvis'?'hips':part,styleColor,'#423247'),'精品穿搭；替换时移除原来的装备加成。',{charm:charm+2,appeal,flirt},'style'],
    ['m321_'+part+'_care',care,part,supply,c,'0 0 96 96',boxed(baseColor,'#564538','care'),'一次性护理；使用后提升基础身体值，不占装备槽。',{},'daily','consumable']
  ]);
  // Real-world silhouettes in the same muted, outlined vector style as the clothing.
  const pump=(color,label)=>`<path d="M43 24v-9h10v4h13v5H51" fill="#57544e"/><rect x="38" y="24" width="20" height="9" rx="2" fill="#8e8173"/><path d="M39 33h18q12 0 12 12v32q0 6-6 6H33q-6 0-6-6V45q0-12 12-12z" fill="${color}"/><rect x="32" y="49" width="32" height="17" rx="3" fill="${label}"/><path d="M38 55h20m-18 5h16" opacity=".35"/>`;
  const jar=(color,cap,detail='')=>`<path d="M25 41h46v32q0 8-8 9H33q-8-1-8-9z" fill="${color}"/><rect x="22" y="35" width="52" height="12" rx="4" fill="${cap}"/><path d="M31 72q17 5 34 0" fill="none" stroke="#fff1d6" opacity=".65"/>${detail}`;
  const flask=(color,cap)=>`<path d="M41 34h14q13 3 13 15v28q0 6-6 6H34q-6 0-6-6V49q0-12 13-15z" fill="${color}"/><rect x="39" y="19" width="18" height="16" rx="2" fill="${cap}"/><path d="M34 53q14 4 28 0v17q-14 4-28 0z" fill="#e9dbc4"/>`;
  const illustrations={
    'choker':'<ellipse cx="48" cy="43" rx="34" ry="15" fill="#a65b63"/><ellipse cx="48" cy="40" rx="29" ry="9" fill="#f0e7d5"/><rect x="44" y="27" width="8" height="7" rx="2" fill="#ccac68"/><path d="M48 68c-15-9-7-17 0-10 7-7 15 1 0 10z" fill="#c8a053"/>',
    'wrist-ribbons':'<g fill="#9c4b5a"><ellipse cx="48" cy="37" rx="33" ry="10"/><ellipse cx="48" cy="60" rx="33" ry="10"/></g><path d="M21 36q15-6 22 1-10 7-22-1zm32 1q9-7 22-1-12 8-22 1zM21 59q15-6 22 1-10 7-22-1zm32 1q9-7 22-1-12 8-22 1z" fill="#643640"/><rect x="43" y="31" width="10" height="12" rx="2" fill="#d5b177"/><rect x="43" y="54" width="10" height="12" rx="2" fill="#d5b177"/>',
    'pearl-jewelry':'<path d="M24 18q-12 38 24 41 36-3 24-41m-51 23q5 29 27 27 22 2 27-27M23 51q9 28 25 28 16 0 25-28" fill="none" stroke="#a18454"/><path d="M21 29q-3 22 27 29 30-7 27-29M22 47q8 22 26 21 18 1 26-21M27 60q9 19 21 19t21-19" stroke="#f9e8bf" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 5" fill="none"/>',
    'travel-massager':'<path d="M18 58c0-14 23-28 44-26 11 1 18 7 17 16-1 15-25 25-46 25-9 0-15-6-15-15z" fill="#784d69"/><path d="M24 56q13-15 33-17" fill="none" stroke="#ad7b8c"/><circle cx="60" cy="54" r="4" fill="#ad7b8c"/><path d="M33 71q24 3 41-11" fill="none" stroke="#563851"/>',
    'quiet-massager':'<path d="M19 62c0-12 13-20 27-24 13-4 21-16 29-12 10 5 2 16-1 24-6 18-17 26-36 24-11-1-19-5-19-12z" fill="#9c83a2"/><path d="M20 63q20 14 46-2l-4 8q-23 17-42-1z" fill="#bfaa85"/><path d="M28 54q11-10 27-13" fill="none" stroke="#c5aac7"/><circle cx="61" cy="52" r="3" fill="#c5aac7"/>',
    'eye-mask':'<path d="M17 42q31-16 62 0v13q-31-13-62 0z" fill="#9b5f70"/><path d="M23 38q25-10 50 0v18q-1 13-13 11l-12-7-12 7q-12 2-13-11z" fill="#bd8190"/><path d="M28 43q20-8 40 0" fill="none" stroke="#ebbbc0"/>',
    'personal-gel':pump('#ac748b','#e9d5c7'),
    'massage-oil':flask('#a36d44','#c3a064'),
    'care-pouch':'<rect x="15" y="30" width="57" height="35" rx="10" fill="#855b73"/><path d="M17 38h53m-9 0v6" fill="none" stroke="#e0b56f"/><path d="m52 53 27 2-1 22-29-3z" fill="#f1e3ce"/><path d="m57 50 25 4-2 20-25-3z" fill="#f9edd9"/><path d="m59 56 19 3m-19 3 18 3" opacity=".35"/>',
    'moon-chain':'<ellipse cx="48" cy="45" rx="34" ry="19" fill="none" stroke="#a98950"/><ellipse cx="48" cy="45" rx="34" ry="19" fill="none" stroke="#dcc080" stroke-dasharray="0 5" stroke-linecap="round" stroke-width="4"/><path d="M49 62v5m3 0q-11 6-2 13 8 2 9-4-10 2-7-9z" fill="#d2ac58"/>',
    'support-cushion':'<path d="m18 40 40-8 22 28-40 10-22-9z" fill="#a77283"/><path d="m18 40 22 30 40-10v8l-40 12-22-10z" fill="#865667"/><path d="m23 42 33-6 18 23-33 8z" fill="none" stroke="#cb9ca5" stroke-dasharray="2 3"/>',
    'rose-candle':'<path d="M24 37h39l-3 38q-16 5-33 0z" fill="#ad6b70"/><ellipse cx="43.5" cy="37" rx="19.5" ry="8" fill="#edbeb2"/><path d="M44 37v-6" fill="none"/><ellipse cx="68" cy="63" rx="9" ry="20" transform="rotate(-25 68 63)" fill="#c8a577"/>',
    'massage-balm':jar('#a0809d','#c2b0af','<path d="M33 60q16-10 30 0-15 10-30 0z" fill="#e7c899"/>'),
    'hair-serum':flask('#a7ae85','#72815d')+'<path d="M43 19v-5q0-5 5-5t5 5v5" fill="#72815d"/>',
    'neck-mask':'<path d="m17 30 54-7 6 41-54 7z" fill="#a6aa83"/><path d="m26 37 55-3 2 39-55 4z" fill="#f1e6cf"/><path d="m30 41 47-2m-45 33 46-3m-33-18 17-1" fill="none" stroke="#999c7b"/>',
    'body-scrub':jar('#87a9ac','#dbddcb','<path d="M36 58h24v9H36z" fill="#d2ded4"/><path d="M39 63h18" opacity=".45"/>'),
    'hand-cream':'<path d="M28 24h40l-9 46H37z" fill="#e2c88d"/><path d="M28 24h40v6H28zm9 46h22v10H37z" fill="#eee0be"/><path d="M39 44q9-7 18 0-9 7-18 0zm3 8h12" fill="#a08361" opacity=".67"/>',
    'body-balm':jar('#c58e95','#d9aaa8','<path d="M34 59q14-8 28 0-14 9-28 0z" fill="#e9b8aa"/>'),
    'warm-compress':'<rect x="20" y="26" width="56" height="47" rx="6" fill="#c88957"/><rect x="25" y="31" width="46" height="37" rx="4" fill="#da9d66" stroke-dasharray="2 3"/><path d="M39 57q-4-5 0-11m9 11q-4-5 0-11m9 11q-4-5 0-11" fill="none" stroke="#f6d5ac"/>',
    'leg-lotion':pump('#7b8967','#e3dfbe'),
    'foot-salts':jar('#8888a3','#bbb2c0','<path d="m40 60 6-7 5 7-5 7zm11 4 5-5 5 5-5 6z" fill="#d0c2db"/>'),
    'care-lotion':pump('#c99756','#f0dbac')
  };
  const productIcon=key=>svg('0 0 96 96',`<g data-product="${key}"><ellipse cx="48" cy="82" rx="30" ry="4" fill="#76604f" opacity=".13"/><g stroke="#51453f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${illustrations[key]}</g></g>`);

  const premiumCare=[
    ['hair-serum','青柚发丝精华','head',280,16],
    ['neck-mask','双片保湿颈膜','neck',420,23],
    ['body-scrub','海盐身体磨砂膏','upper',640,31],
    ['hand-cream','乳木果手霜','hands',65,4],
    ['body-balm','玫瑰润肤膏','chest',390,20],
    ['warm-compress','桂皮暖腹贴','belly',75,5],
    ['leg-lotion','积雪草舒缓乳','legs',510,25],
    ['foot-salts','薰衣草矿盐泡脚粉','feet',260,14],
    ['care-lotion','琥珀滋养身体乳','waist',980,46]
  ].map(([artKey,name,part,price,points])=>[
    'm322_'+artKey,name,part,price,points,null,'','一次性护理：使用后增加基础身体值，不占装备槽。',{},'daily','consumable',artKey
  ]);
  const maskArt='<g fill="#b67785" stroke="#724554" stroke-width="1.5"><path d="M128 49q22-5 44 0l-2 10q-9 4-15 0-5-4-10 0-6 4-15 0z"/><path d="M133 51q6-2 12-1m10 0q6-1 12 1" stroke="#efbec5" fill="none"/></g>';
  const pearlArt='<g fill="none" stroke-width="2.2" stroke-linecap="round"><path d="M136 89q14 25 28 0" stroke="#a58a52"/><path d="M131 102q19 22 38 0m-40 6q21 24 42 0" stroke="#fff0cb" stroke-dasharray="0 4"/></g>';
  const chainArt='<g fill="none" stroke="#ae8a43" stroke-width="2.5" stroke-linecap="round"><path d="M125 163q25 11 50 0" stroke-dasharray="1 4"/><path d="M153 171q-4 8 4 9-3-4-1-8"/></g>';
  const adultEquipment=[
    ['m321_adult_0','choker','缎面情趣颈饰','neck',480,15,5,7,themed('neck','#743d53','#ad8252'),'缎面颈饰配黄铜心形吊坠。'],
    ['m321_adult_1','wrist-ribbons','丝带情趣腕饰','hands',680,20,7,10,themed('hands','#833844','#aa7d53'),'有金属扣的酒红色丝带腕饰。'],
    ['m321_adult_2','pearl-jewelry','珍珠情趣胸饰','chest',1280,35,13,16,pearlArt,'多层珠链，可搭配外衣。'],
    ['m321_adult_3','travel-massager','旅行款情趣玩具','pelvis',1880,44,15,20,'','小巧的旅行款，装备后以商品缩略图标记。'],
    ['m321_adult_4','quiet-massager','静音款情趣玩具','pelvis',4200,70,20,30,'','静音进阶款，与旅行款占同一槽。'],
    ['m322_eye-mask','eye-mask','玫瑰缎面眼罩','head',250,12,3,4,maskArt,'轻薄玫瑰色缎面配柔软束带。'],
    ['m322_moon-chain','moon-chain','月弧情趣腰链','waist',1750,42,12,14,chainArt,'黄铜细链，配弯月吊饰。'],
    ['m322_support-cushion','support-cushion','绒面情趣靠垫','belly',2450,52,6,12,'','用配件图标标在腹部；不更改身形。']
  ].map(([id,artKey,name,part,price,points,appeal,flirt,art,desc])=>[
    id,name,part,price,points,null,art,desc,{appeal,flirt},'adult','equipment',artKey
  ]);
  const adultConsumables=[
    ['personal-gel','水基润滑凝露','pelvis',180,11],
    ['massage-oil','琥珀按摩油','upper',360,18],
    ['care-pouch','随身清洁湿巾','hands',100,6],
    ['rose-candle','晚香氛围蜡烛','belly',290,15],
    ['massage-balm','紫雾按摩膏','legs',760,35]
  ].map(([artKey,name,part,price,points])=>[
    'm322_'+artKey,name,part,price,points,null,'','一次性情趣护理用品，使用后增加基础身体值。',{},'adult','consumable',artKey
  ]);
  // Longer cuts cover the mannequin; product art depicts only the garments or packaging.
  const innerLayer=(fill,trim,cut)=>`<g fill="${fill}" stroke="#574e4c" stroke-width="1.6" stroke-linejoin="round">
    <path d="${cut==='short'?'M125 189q25 8 50 0l4 39-24 2-5-10-5 10-24-2z':cut==='high'?'M127 177q23 7 46 0l5 29q-15 3-22 22h-12q-4-18-22-22z':'M123 192q27 8 54 0l-1 16q-13 3-20 20h-12q-6-15-20-20z'}"/>
    <path d="${cut==='high'?'M126 185q24 7 48 0':'M123 198q27 8 54 0'}" fill="none" stroke="${trim}" stroke-width="3"/>
    <path d="M140 203q10 4 20 0" stroke="${trim}" fill="none" opacity=".7"/>
  </g>`;
  const hipItems=[
    ['rib','灰蓝罗纹内裤',65,4,'#8396ad','#c6d6dd','brief',{charm:1}],
    ['boxer','墨绿平角内裤',125,8,'#546c59','#b9be96','short',{charm:3}],
    ['high','燕麦高腰内裤',240,12,'#ba9775','#f1dfbe','high',{charm:4}],
    ['silk','海棠丝缎内裤',620,22,'#995b73','#e4b6bb','brief',{appeal:6,flirt:4}],
    ['trim','珍珠滚边内搭',1320,38,'#60597b','#f4dfc6','high',{charm:6,appeal:10,flirt:7}]
  ].map(([key,name,price,points,fill,trim,cut,stats])=>[
    'm330_hips_'+key,name,'hips',price,points,'112 172 76 66',innerLayer(fill,trim,cut),
    ({short:'平角版型，裤脚有撞色细节。',high:'高腰版型，搭配撞色包边。',brief:'轻薄三角版型，配对比色腰带。'})[cut],
    stats,stats.appeal?'style':'daily','equipment'
  ]);
  const razor='<g><path d="M44 32h10l4 46H39z" fill="#7b9b8f"/><rect x="26" y="23" width="44" height="13" rx="4" fill="#9da3a7"/><path d="M32 29h32m-23 16h14m-14 7h14" fill="none"/></g>';
  const wrappedDevice=(fill,edge,seal,form)=>`<g><rect x="15" y="20" width="66" height="56" rx="12" fill="${fill}"/>
    <path d="M16 46h64" opacity=".45"/>
    ${form===0?`<circle cx="48" cy="51" r="13" fill="${edge}"/><circle cx="48" cy="51" r="6" fill="${fill}"/>`:
      form===1?`<rect x="31" y="45" width="33" height="12" rx="6" fill="${edge}"/><path d="M52 47v8" stroke="${seal}"/>`:
        `<path d="M35 56q-6-12 9-14 12-3 19 10-11 10-28 4z" fill="${edge}"/><path d="m43 51 8-3" stroke="${seal}"/>`}
    <rect x="37" y="23" width="22" height="6" rx="3" fill="${seal}"/></g>`;
  const privateGear=[
    ['loop','柔韧环形情趣配件',420,14,4,6,'#a57d8d','#795d75','#e3c1bb',0],
    ['mini','迷你静音情趣设备',1080,26,8,12,'#7b829d','#4f566d','#d5c5ab',1],
    ['soft','轻柔款情趣设备',2780,56,16,23,'#b299ad','#75546b','#efd0b0',2]
  ].map(([key,name,price,points,appeal,flirt,fill,edge,seal,form])=>{
    illustrations['m330-'+key]=wrappedDevice(fill,edge,seal,form);
    return ['m330_pelvis_'+key,name,'pelvis',price,points,null,'',
      '私密部位专用装备，保留至更换。人物图上仅显示商品图标。',
      {appeal,flirt},'adult','equipment','m330-'+key];
  });
  const privateCare=[
    ['razor','一次性剃毛刀',35,3,'daily',razor],
    ['wipes','私密洁护湿巾',75,6,'daily',illustrations['care-pouch']],
    ['cream','私处美容霜',240,14,'daily',jar('#b191a0','#e7c7bb','<path d="M38 56h20v10H38z" fill="#eddbc5"/>')],
    ['soothe','私密舒缓凝露',460,23,'daily',pump('#9eb2a1','#e4e2c7')],
    ['travel','旅行护理套装',780,35,'daily',boxed('#9aa99c','#4b625b','care')],
    ['pleasure','快感液',320,12,'adult',flask('#855b73','#b99968')+'<path d="M47 47l4 7 4 2-4 3-4 7-3-7-5-3 5-2z" fill="#f7dfb9"/>']
  ].map(([key,name,price,points,kind,art])=>{
    illustrations['m330-'+key]=art;
    return ['m330_pelvis_'+key,name,'pelvis',price,points,null,'',
      key==='pleasure'?'虚构游戏道具：使用后增加基础身体值，不改变人物意愿或关系。':'一次性外观护理：使用后增加基础身体值，不占装备槽。',
      {},kind,'consumable','m330-'+key];
  });
  // New product thumbnails and layered mannequin art are separate. All garment
  // thumbnails depict the garment only; the mannequin always keeps its opaque base.
  const fabricGroup=(main,trim,outline,detail)=>`<g stroke="#4c4944" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${outline}" fill="${main}"/><g fill="none" stroke="${trim}">${detail}</g></g>`;
  const casualT=(main,trim)=>fabricGroup(main,trim,
    'M138 89Q150 98 162 89L179 92 201 105 209 130 193 137 179 122 176 172Q150 179 124 172L121 122 107 137 91 130 99 105 121 92Z',
    '<path d="M134 90Q150 108 166 90M94 128l15 6m97-6-15 6m-64 35q24 6 46 0m-43-23 2 13m36-26-2 16"/>');
  const tank=(main,trim)=>fabricGroup(main,trim,
    'M126 89l11-1q0 14 13 15 13-1 13-15l11 1q-1 25 9 28l-6 21-1 35q-26 8-52 0l-1-35-6-21q10-3 9-28z',
    '<path d="M132 91q-1 23-13 29m49-29q1 23 13 29m-48-31q0 18 17 20 17-2 17-20m-38 81q21 6 42 0m-33-42v34m12-38v42m11-38v33" opacity=".8"/>');
  const camisole=(main,trim)=>fabricGroup(main,trim,
    'M129 111l4-22 5 1-4 20q8-1 16 5 8-6 16-5l-4-20 5-1 4 22 7 10-3 29 2 22q-28 5-54 0l2-22-3-29z',
    '<path d="M125 122q9-9 25 0 16-9 25 0m-48 46q22 6 46 0m-42-32 1 18m36-12-1 13"/>');
  const shorts=(main,trim,cut)=>fabricGroup(main,trim,
    cut==='brief'?'M126 175q24 7 48 0l6 28q-16 1-23 22h-14q-7-21-23-22z':
      cut==='hot'?'M126 175q24 7 48 0l7 47-25 3-6-10-6 10-25-3z':
      'M125 177q25 7 50 0l7 66-26 2-6-21-6 21-26-2z',
    '<path d="M125 186q25 8 50 0m-25 7v20m-23-19q4 5 11 7m36-7q-4 5-11 7"/><circle cx="150" cy="193" r="1.8" fill="#f4dfb4"/>');
  const thongProduct=(main,trim,pearls)=>`<path d="M16 32q11-5 26 7h12q15-12 26-7l-1 7q-12 2-17 11L50 72h-4L34 50q-5-9-17-11z" fill="${main}"/>
    <path d="M18 35q10-2 21 7m39-7q-10-2-21 7m-15 3q6 3 12 0" fill="none" stroke="${trim}"/>
    ${pearls?'<path d="M45 49q3 10 3 21m-25-35 15 7m35-7-15 7" fill="none" stroke="#fbefd1" stroke-width="4" stroke-dasharray="0 5"/>':''}`;
  const laceProduct=(main,trim)=>`<path d="M15 30q33 8 66 0l-3 15Q62 49 54 72H42Q34 49 18 45z" fill="${main}"/>
    <path d="M17 34q31 7 62 0m-52 13q5-5 10 0 5-5 11 0 6-5 11 0 6-5 10 0m-26 16q5-5 10 0" stroke="${trim}" fill="none"/>
    <path d="M25 39l12 13m1-10 10 13m10-13-10 13m23-16-12 13" stroke="${trim}" opacity=".6"/>`;
  const n126=(id,name,part,price,points,box,art,desc,{kind='daily',stats={},icon=''}={})=>{
    const code='wardrobe126-'+id;
    if(icon)illustrations[code]=icon;
    return ['m3126_'+id,name,part,price,points,box,art,desc,stats,kind,'equipment',icon?code:''];
  };
  const newWardrobe=[
    n126('linen-shirt','浅茶亚麻短袖', 'upper',980,38,artBox.upper,top('#aa8d6a','#796952','#eee0bd',false),'亚麻翻领、短袖和直身下摆。'),
    n126('cream-tee','米白圆领 T恤','upper',1480,55,artBox.upper,casualT('#d9c8a5','#8d806a'),'经典圆领，双线袖口。'),
    n126('jade-tank','青黛罗纹背心','upper',2180,72,artBox.upper,tank('#658c82','#b4bc9c'),'无袖罗纹面料，肩带较宽。'),
    n126('rose-cami','豆沙缎面吊带','upper',3280,86,artBox.upper,camisole('#a36d77','#e3b8a6'),'细肩带和缎面滚边。',{kind:'style',stats:{charm:4,appeal:7}}),
    n126('navy-tee','临江工坊 · 墨蓝 T恤','upper',9600,110,artBox.upper,casualT('#415c73','#9eb3b2'),'企织圆领，配有耐穿的双线袖口。',{stats:{charm:8}}),
    n126('cotton-shorts','雾蓝棉布短裤','bottom',980,32,'110 169 80 82',shorts('#7593a9','#c0cdd4','short'),'宽松膝上裤，有侧袋与裤脚压线。'),
    n126('black-hot-shorts','黑莓高腰热裤','bottom',2150,63,'110 169 80 63',shorts('#564657','#c69fa8','hot'),'高腰短版外穿裤，保留不透明内衬。',{kind:'style',stats:{appeal:7}}),
    n126('sport-triangle','海盐运动三角裤','bottom',1690,49,'110 169 80 63',shorts('#57777b','#dfc39a','brief'),'运动外穿版型，腰带和腿口为撞色设计。'),
    n126('atelier-shorts','临江工坊 · 靛蓝短裤','bottom',8700,95,'110 169 80 82',shorts('#3d586e','#d2b591','short'),'独立下装，与臀部内搭分槽。',{stats:{charm:7}}),
    n126('satin-thong','覆盆子缎面丁字裤','hips',1180,29,null,innerLayer('#984e67','#e7b7ac','brief'),'商品图按版型绘制；模特只显示不透明内搭。',{kind:'adult',stats:{appeal:5},icon:thongProduct('#984e67','#e7b7ac',false)}),
    n126('pearl-thong','香槟珍珠丁字裤','hips',2940,54,null,innerLayer('#a59178','#fae6ba','high'),'细滚边与珠线装饰。模特以不透明内搭示意。',{kind:'adult',stats:{appeal:9,flirt:4},icon:thongProduct('#a59178','#fae6ba',true)}),
    n126('lace-brief','烟紫蕾丝内裤','hips',1780,42,null,innerLayer('#887394','#dec8dd','high'),'花边与完整内衬。',{kind:'style',stats:{appeal:6},icon:laceProduct('#887394','#dec8dd')}),
    n126('atelier-brief','临江工坊 · 白茶棉质内裤','hips',7400,85,'112 172 76 66',innerLayer('#d8c8a6','#a98863','high'),'宽腰边、高腰内搭，足量不透明衬里。',{stats:{charm:6}}),
    n126('wool-cap','临江工坊 · 栗色羊毛帽','head',6900,75,artBox.head,hat('#806148','#5c4436','#d5b07b'),'浅金帽带和软檐。',{stats:{charm:6}}),
    n126('green-scarf','临江工坊 · 雾松方巾','neck',7200,80,artBox.neck,themed('neck','#6d8a80','#d2b887'),'缎面细线刺绣颈巾。',{stats:{charm:6}}),
    n126('amber-bracelet','临江工坊 · 琥珀手链','hands',5100,55,artBox.hands,themed('hands','#b08b51','#674f43'),'琥珀暖色与铜扣。',{stats:{charm:5}}),
    n126('linen-inner','临江工坊 · 棉麻贴身背心','chest',8150,90,artBox.chest,bralette.replace('#aa738b','#bdad94').replace('#66526b','#776a60'),'独立贴身上装，可与外衣搭配。',{stats:{charm:6}}),
    n126('thermal-patch','临江工坊 · 双层暖腹带','belly',5700,60,null,'','柔软棉布夹层，商品图标显示在腹部。',{icon:'<rect x="17" y="34" width="62" height="33" rx="10" fill="#ab8065"/><rect x="29" y="39" width="38" height="23" rx="6" fill="#d6ad87" stroke-dasharray="2 3"/><path d="M36 46q12 10 24 0m-24 8h24" fill="none" stroke="#f8eacb"/>'}),
    n126('brown-belt','临江工坊 · 栗棕皮带','waist',7700,80,artBox.waist,themed('waist','#9a6a50','#654637'),'对比车线与哑光扣。',{stats:{charm:6}}),
    n126('lined-pocket','临江工坊 · 贴身收纳袋','pelvis',6600,70,null,'','轻便织物收纳袋，人物图只显示商品图标。',{icon:'<path d="M25 42h46l4 21q-1 8-12 8H32q-11 0-11-8z" fill="#748478"/><path d="M25 47h46m-30 0v6m-8 13h30" fill="none" stroke="#e8d1a0"/><path d="M39 42v-7q9-7 18 0v7" fill="none"/>'}),
    n126('warm-socks','临江工坊 · 石墨长袜','legs',8400,90,artBox.legs,hosiery.replace('#645a73','#566b6b').replace('#a28aaf','#a5b9af'),'不透明长袜，可在独立下装下叠穿。',{stats:{charm:7}}),
    n126('trail-shoes','临江工坊 · 米咖步行鞋','feet',11200,110,artBox.feet,shoes('#ab7f64','#6f5148','#eddbb5'),'厚质鞋底、双线鞋面和棉质鞋带。',{stats:{charm:8}})
  ];
  Object.assign(illustrations,{
    'm330-loop':'<ellipse cx="47" cy="51" rx="31" ry="22" transform="rotate(-17 47 51)" fill="#ad8094"/><ellipse cx="47" cy="51" rx="21" ry="13" transform="rotate(-17 47 51)" fill="#efe6d7"/><path d="M21 50q3-13 18-18" fill="none" stroke="#e2b6be"/>',
    'm330-mini':'<rect x="17" y="41" width="62" height="17" rx="9" transform="rotate(-20 48 50)" fill="#7c8e9a"/><path d="m60 37 5 14m-39-2 23-8" fill="none" stroke="#d9cdad"/><circle cx="55" cy="48" r="2" fill="#e1d7bf"/>',
    'm330-soft':'<path d="M22 65C20 49 34 35 52 39q8 2 15-8 11-8 14 3c3 18-13 38-32 42q-22 5-27-11z" fill="#ae8ca1"/><path d="M29 61q2-12 18-16m-13 27 17-2" fill="none" stroke="#dfb4bf"/><circle cx="62" cy="55" r="3" fill="#e5c7c5"/>'
  });

  // Catalog art is deliberately separate from the transparent worn layer. Historic inventory
  // references the same SKU and resolves the current photographs without migration.
  const photography=Object.freeze({
    'rta_fern_cap':'olive-hat','rta_berry_beret':'wine-beret',
    'rta_jade_shirt':'jade-shirt','rta_ink_jacket':'navy-jacket',
    'rta_cream_sneakers':'cream-sneakers','rta_brown_walkers':'brown-shoes',
    'rta_silk_stockings':'mauve-stockings','rta_lace_underwear':'lace-briefs','rta_lace_bra':'lace-bralette',
    'm321_head_daily':'linen-sunhat','m321_head_style':'wine-hat','m321_head_care':'hair-mask-daily',
    'm321_neck_daily':'linen-scarf','m321_neck_style':'velvet-choker','m321_neck_care':'neck-cream-daily',
    'm321_upper_daily':'cotton-shirt','m321_upper_style':'velvet-shirt','m321_upper_care':'fragrance',
    'm321_hands_daily':'wood-bracelet','m321_hands_style':'crystal-bracelet','m321_hands_care':'milk-hand-cream',
    'm321_chest_daily':'cotton-tank','m321_chest_style':'floral-bralette','m321_chest_care':'pearl-body-lotion',
    'm321_belly_daily':'heat-pouch','m321_belly_style':'star-charm','m321_belly_care':'amber-oil',
    'm321_waist_daily':'coffee-belt','m321_waist_style':'gold-chain','m321_waist_care':'citrus-balm',
    'm321_pelvis_daily':'teal-briefs','m321_pelvis_style':'wine-satin-briefs','m321_pelvis_care':'dual-sachets',
    'm321_legs_daily':'tall-socks','m321_legs_style':'plum-stockings','m321_legs_care':'care-spray',
    'm321_feet_daily':'cloth-loafers','m321_feet_style':'wine-heels','m321_feet_care':'mint-foot-salt',
    'm330_hips_rib':'rib-briefs','m330_hips_boxer':'cotton-boxers','m330_hips_high':'oatmeal-briefs',
    'm330_hips_silk':'satin-briefs','m330_hips_trim':'pearl-briefs',
    'm330_pelvis_loop':'sealed-rose','m330_pelvis_mini':'sealed-navy','m330_pelvis_soft':'toiletry-carton',
    'm330_pelvis_razor':'mint-razor','m330_pelvis_wipes':'zip-pouch',
    'm330_pelvis_cream':'green-cream','m330_pelvis_soothe':'soothing-gel',
    'm330_pelvis_travel':'travel-pouch','m330_pelvis_pleasure':'purple-dropper'
  });
  const correctedStudio=Object.freeze({
    'rta_ink_jacket':'ink-jacket',
    'm330_pelvis_loop':'flex-loop',
    'm330_pelvis_mini':'mini-device',
    'm330_pelvis_soft':'soft-device',
    'm330_pelvis_wipes':'sealed-wipes'
  });
  // Any new product needs a dedicated photograph; the illustration remains a
  // fallback only, never an override of a valid product photo.
  const studio=(id,artKey)=>correctedStudio[id]?'assets/m3-catalog/studio-audit/'+correctedStudio[id]+'.webp':
    photography[id]?'assets/m3-catalog/studio65/'+photography[id]+'.webp':
    artKey?'assets/m3-catalog/'+artKey+'.webp':'';

  // M3.126 garments use the same neutral studio treatment as the older catalogue.
  // These WebP assets are garment-only; keep the fitted SVG layer for the mannequin.
  const wardrobeStudio=id=>id.startsWith('m3126_')?'assets/m3-catalog/studio126/'+id.slice(6)+'.webp':'';

  // Work in the named body slots' original coordinates. Tinted gradient fills
  // give highlights and thickness to shaped seams without moving any SVG path.
  const shade=(hex,target,amount)=>{
    const n=Number.parseInt(hex.slice(1),16);
    return '#'+[16,8,0].map(shift=>Math.round(((n>>shift)&255)*(1-amount)+target*amount).toString(16).padStart(2,'0')).join('');
  };
  function worn(art,part){
    const defs=new Map();
    const fabric=['head','upper','chest','hips','bottom','legs','feet'].includes(part);
    const painted=art.replace(/\b(fill|stroke)="(#[0-9a-f]{6})"/gi,(_,prop,hex)=>{
      const id='cloth'+hex.slice(1).toLowerCase();
      if(!defs.has(id))defs.set(id,'<linearGradient id="'+id+'" x1="0" x2="1" y1="0" y2=".75"><stop stop-color="'+
        shade(hex,248,.31)+'"/><stop offset=".37" stop-color="'+hex+'"/><stop offset=".72" stop-color="'+
        shade(hex,39,.12)+'"/><stop offset="1" stop-color="'+shade(hex,32,.30)+'"/></linearGradient>');
      return prop+'="url(#'+id+')"';
    });
    if(!defs.size)return svg('0 0 300 390',art);
    const texture=fabric?'<filter id="surface" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'+
      '<feTurbulence type="fractalNoise" baseFrequency=".44" numOctaves="2" seed="8" result="noise"/>'+
      '<feColorMatrix in="noise" type="matrix" values="0 0 0 0 .23  0 0 0 0 .19  0 0 0 0 .14  .07 .06 .05 0 0" result="grain"/>'+
      '<feComposite in="grain" in2="SourceAlpha" operator="in" result="clipped"/>'+
      '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="clipped"/></feMerge></filter>':'';
    return svg('0 0 300 390','<defs>'+[...defs.values()].join('')+texture+'</defs><g'+(texture?' filter="url(#surface)"':'')+'>'+painted+'</g>');
  }

  const catalog=Object.freeze([...definitions,...additions,...premiumCare,...adultEquipment,...adultConsumables,...hipItems,...privateGear,...privateCare,...newWardrobe].map((
    [id,name,part,price,points,box,art,desc,statEffects={},kind=(statEffects.appeal?'style':'daily'),type='equipment',artKey='']
  )=>Object.freeze({
    id,name,part,price,points,desc,image:wardrobeStudio(id)||studio(id,artKey)||(artKey?productIcon(artKey):svg(box,art)),artKey,
    wearArt:type==='equipment'&&art?worn(art,part):'',type,kind,adultOnly:kind==='adult',
    bodyEffects:Object.freeze({[part]:points}),statEffects:Object.freeze(statEffects),buyLocation:'服装店',targetLabel:'我的外观'
  })));
  // A separate fictional fashion collection. Fixed bonuses are stored in the existing
  // equipment slots, never in base attributes; the private-slot token is an abstract collectible.
  const red='#963b4a',gold='#c9a76b',dark='#5e2938';
  const workshopDefs=[
    ['head','朱砂礼帽',hat(red,dark,gold),'95 2 112 54'],
    ['neck','绯红缎带项圈','<g stroke="#5e2938" stroke-width="1.6"><path d="M137 81q13 4 26 0l2 8q-15 6-30 0z" fill="#963b4a"/><rect x="147" y="83" width="7" height="7" rx="2" fill="#c9a76b"/></g>','126 75 48 26'],
    ['upper','蕾丝吊带衫',camisole(red,gold),artBox.upper],
    ['hands','玫瑰蕾丝手套','<g stroke="#5e2938" stroke-width="1.4" fill="#963b4a"><path d="M94 175l14 6-4 11-2 12-4 1-1-10-3 9-3-1 2-12-4 7-3-2 2-11z"/><path d="M94 177l11 5m-13 4 11 5m-9-11 4 13" fill="none" stroke="#c9a76b"/></g>','83 171 29 36'],
    ['chest','半杯胸罩',tank(red,gold),'0 0 96 96','<g stroke="#5e2938" stroke-width="1.7" stroke-linejoin="round"><path d="M18 46l4-23 5 1-3 22m48 0 3-22 5-1-3 23" fill="none" stroke="#963b4a"/><path d="M16 48q15-4 32 3 17-7 32-3l-4 13q-11 12-28 1-17 11-28-1z" fill="#963b4a"/><path d="M16 48q13 24 32 3 19 21 32-3M21 62q13 9 27 0 14 9 27 0" fill="none" stroke="#c9a76b"/></g>'],
    ['belly','金桂腹饰',themed('belly',gold,dark),artBox.belly],
    ['waist','鎏金腰链',themed('waist',gold,dark),artBox.waist],
    ['hips','蕾丝丁字裤',innerLayer(red,gold,'brief'),'0 0 96 96',thongProduct(red,gold,true)],
    ['legs','酒红丝质丝袜',themed('legs',red,dark),artBox.legs],
    ['feet','漆红舞鞋',shoes(red,dark,gold),artBox.feet],
    ['pelvis','91.色域丹','','0 0 96 96'],
    ['bottom','酒红热裤',shorts(red,gold,'hot'),'110 169 80 63']
  ];
  const tokenArt='<g stroke="#69313c" stroke-width="2" stroke-linejoin="round"><ellipse cx="48" cy="81" rx="28" ry="4" fill="#8e7462" opacity=".22" stroke="none"/><rect x="18" y="29" width="60" height="45" rx="10" fill="#963b4a"/><path d="M19 42q29-10 58 0" stroke="#d5b578" fill="none"/><circle cx="48" cy="54" r="13" fill="#c9a76b"/><path d="m48 45 3 6 7 3-7 3-3 6-3-6-7-3 7-3z" fill="#963b4a"/></g>';
  const workshop=Object.freeze(workshopDefs.map(([part,label,art,box,thumbArt])=>{
    const rare=part==='pelvis',points=rare?500:50,bonus=rare||part==='bottom'?10:9;
    return Object.freeze({id:'m3219_red_'+part,name:'红杏出墙·'+label,part,price:rare?50000:5000,points,
      desc:rare?'虚构收藏徽记；在外观页以商品缩略图显示，不含实际用法。':'同系列绯红与暖金设计，独立装备加成。',
      image:'assets/m3-catalog/studio219/'+part+'.webp',productSVG:svg(box,thumbArt||art||tokenArt),wearArt:art?worn(art,part):'',type:'equipment',kind:'style',adultOnly:true,
      bodyEffects:Object.freeze({[part]:points}),statEffects:Object.freeze({charm:bonus,appeal:bonus,flirt:bonus}),
      buyLocation:'红杏工坊',targetLabel:'我的外观'});
  }));
  // Two further themes share the red set's slots, cuts and attribute ceiling, with their own balance and palette.
  const themeSet=(key,title,main,edge,trim,names,{price,points,token,tokenPrice,stats,note})=>Object.freeze(workshopDefs.map(([part,,art,box,thumbArt])=>{
    const rare=part==='pelvis',recolor=art=>art.replaceAll(red,main).replaceAll(dark,edge).replaceAll(gold,trim);
    return Object.freeze({id:'a5_'+key+'_'+part,name:title+'·'+names[part],part,price:rare?tokenPrice:price,points:rare?token:points,
      desc:rare?'虚构收藏徽记；在外观页以商品缩略图显示，不含实际用法。':note,
      image:'assets/m3-catalog/studio-'+key+'/'+part+'.webp',productSVG:svg(box,recolor(thumbArt||art||tokenArt)),wearArt:art?worn(recolor(art),part):'',
      type:'equipment',kind:'style',adultOnly:true,bodyEffects:Object.freeze({[part]:rare?token:points}),statEffects:Object.freeze(stats),
      buyLocation:'红杏工坊',targetLabel:'我的外观'});
  }));
  const moonSet=themeSet('moon','月白清欢','#9cc5be','#54807a','#d0ad69',{head:'青瓷礼帽',neck:'月白缎领',upper:'天青吊带衫',hands:'竹影蕾丝手套',chest:'青萝胸衣',
    belly:'莲叶腹饰',waist:'碧珠腰链',hips:'雾青内搭',legs:'月白长袜',feet:'青釉舞鞋',pelvis:'月华徽记',bottom:'湖绿热裤'},
    {price:4000,points:40,token:400,tokenPrice:40000,stats:{charm:12,appeal:6,flirt:4},note:'月白与青瓷色系列，魅力加成更高，价格更实惠。'});
  const inkSet=themeSet('ink','墨夜流金','#363c66','#1f2341','#d0a85c',{head:'夜航礼帽',neck:'墨绒缎领',upper:'星河吊带衫',hands:'夜蔷薇手套',chest:'墨羽胸衣',
    belly:'流金腹饰',waist:'星坠腰链',hips:'夜色内搭',legs:'墨蓝长袜',feet:'漆夜舞鞋',pelvis:'流金徽记',bottom:'午夜热裤'},
    {price:7000,points:60,token:600,tokenPrice:60000,stats:{charm:7,appeal:12,flirt:12},note:'墨蓝与流金系列，性感与风骚加成更高。'});
  const workshopSets=Object.freeze([
    Object.freeze({id:'red',name:'红杏出墙',rows:workshop,tone:'绯红与暖金'}),
    Object.freeze({id:'moon',name:'月白清欢',rows:moonSet,tone:'月白与青瓷'}),
    Object.freeze({id:'ink',name:'墨夜流金',rows:inkSet,tone:'墨蓝与流金'})]);
  const workshopRows=Object.freeze(workshopSets.flatMap(set=>set.rows));
  const workshopLimits=Object.freeze({body:1000,charm:100,appeal:100,flirt:100});
  const workshopSupply=Object.freeze({
    id:'m3219_body_token',name:'欲仙丸',part:'upper',price:20000,points:500,
    desc:'虚构游戏消耗品。使用一次，基础身体值增加 500（不超过 1000），不占装备槽。',
    image:'assets/m3-catalog/studio219/body-token.webp',wearArt:'',type:'consumable',kind:'daily',adultOnly:true,
    bodyEffects:Object.freeze({upper:500}),statEffects:Object.freeze({}),buyLocation:'红杏工坊',targetLabel:'我的外观'
  });
  const workshopBalm=Object.freeze({...workshopSupply,id:'a5_body_balm',name:'玉容膏',price:7000,points:150,
    desc:'虚构游戏消耗品。使用一次，基础身体值增加 150（不超过 1000），不占装备槽。',
    image:'assets/m3-catalog/studio-moon/body-token.webp',bodyEffects:Object.freeze({upper:150})});
  const workshopSupplies=Object.freeze([workshopSupply,workshopBalm]);
  const byId=new Map([...catalog,...workshopRows,...workshopSupplies].map(row=>[row.id,row]));
  const legacyAdultArt=new Map(adultEquipment.filter(([id])=>id.startsWith('m321_')).map(([id,name])=>[name,byId.get(id)]));
  const movedUnderwear=['rta_lace_underwear','m321_pelvis_daily','m321_pelvis_style'].map(id=>byId.get(id));
  const oldSlotItem=(id,name)=>movedUnderwear.find(row=>id===row.id||(!id&&name===row.name));
  // Early history entries did not store the SKU. Resolve only matching names at their recorded slot.
  const productArt=(id,name,part)=>byId.get(id)||(part?((part==='pelvis'||part==='hips')&&oldSlotItem(id,name)||catalog.find(row=>row.part===part&&row.name===name)):legacyAdultArt.get(name));
  const N=()=>window.N2,I=()=>window.N2Items;
  const canView=(row,a)=>!row.adultOnly||Boolean(a?.age>=18&&window.HouseholdRelations?.adults(window.GameEngine));
  const quote=(row,id)=>(workshopRows.includes(row)||workshopSupplies.includes(row))?row.price:row.adultOnly?(N().adultFee(id,row.price)):row.price;
  function buy(actorId,key,source){
    const n=N(),a=n.actor(),row=byId.get(key);
    if(!row||!a||a.id!==actorId||!n.playable(a)||n.isNearDeath(actorId)||source!==n.walletMode(actorId))
      return {ok:false,msg:'主角或钱包已切换，或当前无法购买，请返回重试。'};
    if(workshopRows.includes(row)||workshopSupplies.includes(row))return {ok:false,msg:'请前往红杏工坊定制。'};
    if(!canView(row,a))return {ok:false,msg:'仅限开启成人剧情的成年主角购买。'};
    if(I().getCount(key,actorId)>=999999)return {ok:false,msg:'持有数量已满，未扣款。'};
    if(!n.pay(quote(row,actorId),actorId,{source}))return {ok:false,msg:'余额不足，未扣款。'};
    I().addItem(key,1,actorId);
    return {ok:true,msg:'已购买「'+row.name+'」，已放入背包。请到「我的外观」使用。'};
  }
  const workshopOwned=(id,row)=>I().getCount(row.id,id)>0||window.M3Body?.slots(id)?.[row.part]?.id===row.id;
  // Fame earned with daily commissions lowers the price of the themed sets, never of supplies.
  const workshopPrice=(id,row)=>Math.round(row.price*(1-(window.A5Workshop?.discount(id)||0)));
  function orderWorkshop(actorId,keys){
    const n=N(),a=n.actor(),e=window.GameEngine;
    const fail=msg=>({ok:false,msg});
    if(!a||a.id!==actorId||!n.playable(a)||n.isNearDeath(actorId)||!canView(workshop[0],a))return fail('仅开启成人剧情的成年当前角色可定制。');
    const unique=[...new Set(Array.isArray(keys)?keys:[])];
    if(!unique.length||unique.some(key=>!workshopRows.some(row=>row.id===key)))return fail('没有有效的定制项目。');
    const rows=workshopRows.filter(row=>unique.includes(row.id)&&!workshopOwned(actorId,row));
    if(!rows.length)return fail('所选装备已拥有或已穿戴，不重复扣费。');
    const cost=rows.reduce((sum,row)=>sum+workshopPrice(actorId,row),0);
    if(n.balance(actorId,'personal')<cost)return fail('个人钱包余额不足，未扣款。');
    const p=n.profile(actorId),priorItems=p.items,balance=p.personalBalance;
    const bag={...priorItems};rows.forEach(row=>{bag[row.id]=1;});
    try{
      p.items=bag;p.personalBalance=balance-cost;
      if(n.save()===false)throw Error('save failed');
    }catch{
      if(priorItems===undefined)delete p.items;else p.items=priorItems;
      p.personalBalance=balance;
      return fail('存档未写入，费用和道具均未变动。');
    }
    return {ok:true,msg:'已定制 '+rows.length+' 件，个人钱包支出 ¥'+cost.toLocaleString('zh-CN')+'。装备已放入背包。'};
  }
  function orderWorkshopSupply(actorId,key=workshopSupply.id){
    const n=N(),a=n.actor(),row=workshopSupplies.find(item=>item.id===key)||workshopSupply,fail=msg=>({ok:false,msg});
    if(!a||a.id!==actorId||!n.playable(a)||n.isNearDeath(actorId)||!canView(row,a))return fail('仅开启成人剧情的成年当前角色可购买。');
    const count=I().getCount(row.id,actorId);
    if(count>=999999)return fail('持有数量已满，未扣款。');
    if(n.balance(actorId,'personal')<row.price)return fail('个人钱包余额不足，未扣款。');
    const p=n.profile(actorId),prior=p.items,balance=p.personalBalance;
    try{
      p.items={...prior,[row.id]:count+1};p.personalBalance=balance-row.price;
      if(n.save()===false)throw Error('save failed');
    }catch{
      if(prior===undefined)delete p.items;else p.items=prior;
      p.personalBalance=balance;
      return fail('存档未写入，费用和道具均未变动。');
    }
    return {ok:true,msg:'已购买「'+row.name+'」，个人钱包支出 ¥'+row.price.toLocaleString('zh-CN')+'。请在我的外观中使用。'};
  }
  function workshopSetCount(actorId){
    const slots=window.M3Body?.slots?.(actorId)||{};
    return Math.max(...workshopSets.map(set=>set.rows.filter(row=>slots[row.part]?.id===row.id).length));
  }
  const wornSet=actorId=>{
    const slots=window.M3Body?.slots?.(actorId)||{};
    return workshopSets.map(set=>({set,count:set.rows.filter(row=>slots[row.part]?.id===row.id).length})).sort((a,b)=>b.count-a.count)[0].set;
  };
  function workshopReaction(actorId,scene='street'){
    const a=N().lookup?.(actorId)||N().actor?.();
    if(!a||a.id!==actorId||!canView(workshop[0],a))return null;
    const count=workshopSetCount(actorId);
    if(count<3)return null;
    const tier=count>=workshop.length?12:count>=6?6:3;
    const other={
      moon:{theatre:['后台有人赞这抹青瓷色清雅脱俗。','追光一落，月白与青瓷如水波漾开，台下屏息。','十二件「月白清欢」齐上身，满场只剩一片月色。'],
        date:['对方说你今天像刚泡开的青茶，让人想慢慢坐下来。','月白的衣角轻轻一晃，对方看得忘了接话。','全套「月白清欢」相衬，今晚的话题温柔得停不下来。'],
        street:['路过的茶客回头，说这颜色真养眼。','青瓷与月白层层叠叠，巷口的风都慢了下来。','十二件齐穿走过老街，像一幅会走路的水墨。']},
      ink:{theatre:['墨蓝一上台，灯光师忍不住多打了一束光。','流金在夜色里闪动，掌声一浪接一浪。','十二件「墨夜流金」登场，全场安静了整整三秒。'],
        date:['对方低声说，这身墨蓝很危险，也很好看。','流金的细链一晃，空气里多了几分暧昧。','全套「墨夜流金」在身，今晚谁也舍不得先说再见。'],
        street:['夜市的灯落在墨蓝缎面上，引来不少目光。','流金与夜色相映，连摄影师都追过来问能不能拍一张。','十二件齐穿走过长街，像把整片夜空披在了身上。']}
    }[wornSet(actorId).id];
    const lines={
      theatre:{
        3:'后台议论纷纷：这套绯红缀饰一上灯就抢了风头。',
        6:'半套「红杏出墙」在舞台追光下格外醒目，台下掌声久久未歇。',
        12:'十二件全套齐鸣，全场都记住了今晚这抹绯红暖金。'
      },
      date:{
        3:'对方多看了你两眼，笑着说今晚的搭配很用心。',
        6:'暧昧的目光总落在你身上，连对话都慢了半拍。',
        12:'全套「红杏出墙」气场全开，今晚的约会注定让人难忘。'
      },
      street:{
        3:'路人频频回头，街角的暖灯也像在为你打光。',
        6:'街头橱窗映出绯红与暖金的层次，回头率一路飙升。',
        12:'十二件齐穿走过街市，连老店掌柜都忍不住赞一声绝配。'
      }
    };
    return {count,total:workshop.length,tier,text:other?(other[scene]||other.street)[tier===3?0:tier===6?1:2]:(lines[scene]||lines.street)[tier]};
  }
  I().registerAll([...catalog,...workshopRows,...workshopSupplies]);
  window.M3Clothing=Object.freeze({categories,kinds,catalog,workshop,workshopSets,workshopRows,workshopSupply,workshopSupplies,workshopPrice,workshopLimits,buy,canView,quote,productArt,oldSlotItem,workshopOwned,workshopSetCount,workshopReaction,orderWorkshop,orderWorkshopSupply});
})();
