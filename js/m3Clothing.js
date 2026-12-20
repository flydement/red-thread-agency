'use strict';
(function(){
  // Each illustration and worn layer uses the same cut and palette.
  const svg=(box,art)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'">'+art+'</svg>');
  const categories=Object.freeze([['head','头戴'],['upper','身穿'],['feet','脚穿'],['legs','腿部'],['pelvis','贴身下装'],['chest','贴身上装']].map(Object.freeze));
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
  const catalog=Object.freeze(definitions.map(([id,name,part,price,points,box,art,desc,statEffects={}])=>Object.freeze({
    id,name,part,price,points,desc,image:svg(box,art),wearArt:svg('0 0 300 390',art),type:'equipment',
    bodyEffects:Object.freeze({[part]:points}),statEffects:Object.freeze(statEffects),buyLocation:'服装店',targetLabel:'我的外观'
  })));
  const N=()=>window.N2,I=()=>window.N2Items;
  function buy(actorId,key,source){
    const n=N(),a=n.actor(),row=catalog.find(x=>x.id===key);
    if(!row||!a||a.id!==actorId||!n.playable(a)||n.isNearDeath(actorId)||source!==n.walletMode(actorId))
      return {ok:false,msg:'主角或钱包已切换，或当前无法购买，请返回重试。'};
    if(I().getCount(key,actorId)>=999999)return {ok:false,msg:'持有数量已满，未扣款。'};
    if(!n.pay(row.price,actorId,{source}))return {ok:false,msg:'余额不足，未扣款。'};
    I().addItem(key,1,actorId);
    return {ok:true,msg:'已购买「'+row.name+'」，已放入背包。装备后才显示在人物身上。'};
  }
  I().registerAll(catalog);
  window.M3Clothing=Object.freeze({categories,catalog,buy});
})();
