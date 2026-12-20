'use strict';
(function(){
  // Photo packshots are separate from the small illustrated on-body overlays.
  const svg=(box,art)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'">'+art+'</svg>');
  const categories=Object.freeze([['head','头戴'],['neck','颈饰'],['upper','身穿'],['hands','手饰'],['chest','贴身上装'],['belly','腹部'],['waist','腰饰'],['pelvis','贴身下装'],['legs','腿部'],['feet','脚穿']].map(Object.freeze));
  const kinds=Object.freeze({daily:'日常',style:'性感穿搭',adult:'成人情趣'});
  const artBox={head:'95 2 112 54',neck:'122 78 59 42',upper:'82 75 136 110',hands:'78 169 43 38',chest:'116 78 68 65',belly:'126 147 48 42',waist:'113 155 74 43',pelvis:'113 184 74 51',legs:'116 212 68 129',feet:'103 323 94 42'};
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
    if(part==='pelvis')return underwear.replace('#826286',main).replace('#534658',edge);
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
    ['rta_lace_underwear','情趣内裤','pelvis',230,8,'113 184 74 51',underwear,'私密部位装备，带独立属性加成。',{appeal:7,flirt:5}],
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
    ['m321_'+part+'_daily',ordinary,part,basic,a,artBox[part],themed(part,baseColor,'#454241'),'日常装备；性价比优先。',{charm},'daily'],
    ['m321_'+part+'_style',elegant,part,premium,b,artBox[part],themed(part,styleColor,'#423247'),'精品穿搭；替换时移除原来的装备加成。',{charm:charm+2,appeal,flirt},'style'],
    ['m321_'+part+'_care',care,part,supply,c,'0 0 96 96',boxed(baseColor,'#564538','care'),'一次性护理；使用后提升基础身体值，不占装备槽。',{},'daily','consumable']
  ]);
  const photos='assets/m3-catalog/';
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
  ].map(([photo,name,part,price,points])=>[
    'm322_'+photo,name,part,price,points,null,'','一次性护理：使用后增加基础身体值，不占装备槽。',{},'daily','consumable',photo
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
  ].map(([id,photo,name,part,price,points,appeal,flirt,art,desc])=>[
    id,name,part,price,points,null,art,desc,{appeal,flirt},'adult','equipment',photo
  ]);
  const adultConsumables=[
    ['personal-gel','水基润滑凝露','pelvis',180,11],
    ['massage-oil','琥珀按摩油','upper',360,18],
    ['care-pouch','随身清洁湿巾','hands',100,6],
    ['rose-candle','晚香氛围蜡烛','belly',290,15],
    ['massage-balm','紫雾按摩膏','legs',760,35]
  ].map(([photo,name,part,price,points])=>[
    'm322_'+photo,name,part,price,points,null,'','一次性情趣护理用品，使用后增加基础身体值。',{},'adult','consumable',photo
  ]);
  const catalog=Object.freeze([...definitions,...additions,...premiumCare,...adultEquipment,...adultConsumables].map((
    [id,name,part,price,points,box,art,desc,statEffects={},kind=(statEffects.appeal?'style':'daily'),type='equipment',photo='']
  )=>Object.freeze({
    id,name,part,price,points,desc,image:photo?photos+photo+'.webp?v=1':svg(box,art),photo:Boolean(photo),
    wearArt:type==='equipment'&&art?svg('0 0 300 390',art):'',type,kind,adultOnly:kind==='adult',
    bodyEffects:Object.freeze({[part]:points}),statEffects:Object.freeze(statEffects),buyLocation:'服装店',targetLabel:'我的外观'
  })));
  const byId=new Map(catalog.map(row=>[row.id,row]));
  const legacyAdultArt=new Map(adultEquipment.filter(([id])=>id.startsWith('m321_')).map(([id,name])=>[name,byId.get(id)]));
  const productArt=(id,name)=>byId.get(id)||legacyAdultArt.get(name);
  const N=()=>window.N2,I=()=>window.N2Items;
  const canView=(row,a)=>!row.adultOnly||Boolean(a?.age>=18&&window.HouseholdRelations?.adults(window.GameEngine));
  const quote=(row,id)=>row.adultOnly?(N().adultFee(id,row.price)):row.price;
  function buy(actorId,key,source){
    const n=N(),a=n.actor(),row=byId.get(key);
    if(!row||!a||a.id!==actorId||!n.playable(a)||n.isNearDeath(actorId)||source!==n.walletMode(actorId))
      return {ok:false,msg:'主角或钱包已切换，或当前无法购买，请返回重试。'};
    if(!canView(row,a))return {ok:false,msg:'仅限开启成人剧情的成年主角购买。'};
    if(I().getCount(key,actorId)>=999999)return {ok:false,msg:'持有数量已满，未扣款。'};
    if(!n.pay(quote(row,actorId),actorId,{source}))return {ok:false,msg:'余额不足，未扣款。'};
    I().addItem(key,1,actorId);
    return {ok:true,msg:'已购买「'+row.name+'」，已放入背包。请到「我的外观」使用。'};
  }
  I().registerAll(catalog);
  window.M3Clothing=Object.freeze({categories,kinds,catalog,buy,canView,quote,productArt});
})();
