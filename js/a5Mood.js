'use strict';
// A5.60 今日心情：伴侣每天有一种心情，读懂了就涨默契。默契越高，收到的悄悄话越多。
// 年龄、关系和意愿沿用「我们的日子」的判断；文字亲昵但不写亲密过程，不计亲密次数。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const hash=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>0;};
  const WAYS={hold:'抱一抱，什么也不说',listen:'坐下来，听{p}说完',space:'倒杯水，让{p}静一会儿',flirt:'凑到耳边，说句悄悄话',help:'把手边的家务接过来'};
  const MOODS={
    cling:{name:'想撒娇',best:'hold',signs:['{p}从背后走过来，把下巴搁在你肩上，也不说要干嘛。','{p}拽着你的袖口晃了两下：「今天好像特别冷。」'],yes:'{p}把脸埋进你颈窝里，闷闷地说：「再抱一会儿。」'},
    heavy:{name:'有心事',best:'listen',signs:['{p}把手机翻过来扣在桌上，叹了口气，又冲你笑了笑。','{p}说了句「没事」，可汤都凉了还没动。'],yes:'{p}说了很久，说到最后自己先笑了：「讲出来就好多了。」'},
    tired:{name:'累坏了',best:'help',signs:['{p}进门连鞋都没换，靠着墙闭了一会儿眼。','水池里堆着碗，{p}看了一眼，又看了一眼。'],yes:'{p}窝在沙发里看你忙，小声说：「有你真好。」'},
    quiet:{name:'想静一静',best:'space',signs:['{p}戴着耳机看窗外，听见你来，点了点头。','{p}合上书：「我没生气，就是今天说了太多话。」'],yes:'过了半小时，{p}自己坐到你旁边，肩膀挨着肩膀。'},
    spark:{name:'心动得厉害',best:'flirt',signs:['{p}洗完澡，头发还滴着水，看你的眼神比平时久。','{p}替你理了理领口，手却没有拿开。'],yes:'{p}的耳朵一下子红了，把灯调暗了一格：「……再说一遍。」'},
    jealous:{name:'吃醋了',best:'hold',signs:['「听说你和{x}一起出去了？」{p}语气很平，筷子却戳着碗底。','{p}忽然问：「{x}……人挺好的吧？」'],yes:'{p}在你怀里哼了一声：「下次先带我去。」'}
  };
  const MISS={hold:'{p}轻轻拍了拍你的背，还是有点心不在焉。',listen:'{p}想了想：「好像也没什么好说的。」',space:'{p}看着你走开，欲言又止。',flirt:'{p}被逗笑了，不过很快又安静下来。',help:'{p}说了声谢谢，目光还停在别处。'};
  const LEVELS=[[0,'刚刚靠近'],[20,'心照不宣'],[45,'一个眼神就懂'],[75,'离不开的人'],[100,'天生一对']];
  const LETTERS=[
    {need:20,name:'夹在书里的便签',text:'今天你系围裙的样子，我偷偷看了三次。第三次你发现了，我说在看锅。其实不是。'},
    {need:45,name:'压在枕头下的信',text:'夜里醒来，你的手还搭在我腰上。窗外有车灯扫过去，我数着你的呼吸，舍不得再睡着。'},
    {need:60,name:'半夜醒来的消息',text:'刚才雷声很大，你迷迷糊糊翻身把我拉进怀里，嘴里还念着别着凉。我看着屏幕亮了又暗，觉得这辈子大概就认定你了。'},
    {need:75,name:'只给你看的一页',text:'我以前不习惯有人离我这么近。现在你一整天不在，我会去闻你挂在门后的那件外套。别笑我。回来的时候，先抱我，再说话。'},
    {need:100,name:'最长的一封',text:'我想把每一个晚上都这样过：关了灯，说些没用的话，说着说着就不说了。天亮之前谁也不许先起。以后很多很多年，都照这个来。'}
  ];
  const view=()=>window.M3PartnerInvites?.view()||null;
  const read=c=>{const r=c.pair.a5Mood&&typeof c.pair.a5Mood==='object'&&!Array.isArray(c.pair.a5Mood)?c.pair.a5Mood:{};return {day:Number.isSafeInteger(r.day)?r.day:0,bond:Math.max(0,Math.min(100,Number(r.bond)||0)),pick:Object.hasOwn(WAYS,r.pick)?r.pick:'',mood:Object.hasOwn(MOODS,r.mood)?r.mood:'',who:typeof r.who==='string'?r.who:''};};
  const level=b=>LEVELS.filter(([n])=>b>=n).length-1;
  // 吃醋只看真实记录：最近两天和别人逛过节会，或刚和别人旅行回来。
  function rival(c){
    const p=N().profile(c.own.id),fair=p.a5Fair,trip=window.A5Trip?.history(p)[0];
    if(fair?.walked&&fair.walked!==c.other.id&&c.day-fair.day>=0&&c.day-fair.day<=2){const q=N().lookup(fair.walked);if(q)return q.name;}
    return trip?.mate&&trip.mate!==c.other.name&&c.day-trip.back>=0&&c.day-trip.back<=2?trip.mate:'';
  }
  function today(c){
    const r=read(c);if(r.day===c.day&&r.mood)return {id:r.mood,who:r.who,pick:r.pick};
    const who=rival(c);if(who)return {id:'jealous',who,pick:''};
    const ids=['cling','heavy','tired','quiet','spark'];return {id:ids[hash('mood:'+c.day+':'+c.other.id+':'+c.own.id)%ids.length],who:'',pick:''};
  }
  const fill=(t,c,m)=>t.replaceAll('{p}',c.other.name).replaceAll('{x}',m.who||'别人');
  const sign=(c,m)=>fill(MOODS[m.id].signs[c.day%2],c,m);
  function blocked(c){
    if(!c)return '须满 18 岁、开启成人剧情，并有现任伴侣。';
    return window.A5Trip?.block(c.own.id)||(window.A5Trip?.away(c.other.id)?'对方正在外地旅行。':'')||(c.pair.forced?'这段关系并非自愿，不适合这样相处。':'')||
      ([c.own,c.other].some(p=>p.countyHouseholdPressure)?'有一方正承受家庭压力，先照顾好彼此。':'')||([c.own,c.other].some(p=>N().isNearDeath?.(p.id))?'有人身体不适，先好好休息。':'')||window.A5Memory?.block(c.other.id)||'';
  }
  function answer(way){
    const c=view(),no=blocked(c);if(no)return fail(no);if(!Object.hasOwn(WAYS,way))return fail('请选择一种回应。');
    const m=today(c),r=read(c);if(m.pick)return fail('今天已经回应过了，明天再看看TA。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      const hit=MOODS[m.id].best===way,f=c.married?'satisfaction':'affection',was=Number.isFinite(c.pair[f])?c.pair[f]:50,up=hit?1+Math.floor(level(r.bond)/2):0;
      const bond=Math.min(100,r.bond+(hit?5:1));c.pair[f]=Math.min(100,was+up);
      c.pair.a5Mood={day:c.day,bond,pick:way,mood:m.id,who:m.who};
      const got=c.pair[f]-was,fresh=LETTERS.find(l=>r.bond<l.need&&bond>=l.need);
      return {ok:true,hit,msg:fill(hit?MOODS[m.id].yes:MISS[way],c,m)+' 默契 +'+(bond-r.bond)+(got?' · '+(c.married?'满意度':'好感度')+' +'+got:'')+(hit?'':' · TA今天是「'+MOODS[m.id].name+'」')+(fresh?' · 收到「'+fresh.name+'」':'')};
    });
  }
  const available=()=>Boolean(view());
  const summary=()=>{const c=view();return c?(today(c).pick?'默契 '+read(c).bond+' / 100':'看看TA今天怎么了'):'';};
  function render(body,ui,note='',open=-1){
    const c=view(),esc=ui.escapeAttr,no=blocked(c);if(!c){body.innerHTML='<p>'+no+'</p>';return;}
    const r=read(c),m=today(c),lv=level(r.bond),next=LEVELS[lv+1],gotLetters=LETTERS.filter(l=>r.bond>=l.need).length;
    const face=window.A5Free?.face?.(c.other)||'';
    const relVal=Math.round(Number.isFinite(c.pair[c.married?'satisfaction':'affection'])?c.pair[c.married?'satisfaction':'affection']:50);
    const hero=`<div class="a5-mood-hero"><div class="a5-mood-peer">${face}<div><h3>${esc(c.other.name)} · 今日心情</h3><small>${LEVELS[lv][1]} · 默契 ${r.bond}/100</small></div></div><span class="a5g-state${m.pick?' is-off':''}">${m.pick?'今日已回应':'待回应'}</span></div>`;
    const kpis=`<div class="a5-ledger-kpis" aria-label="伴侣默契概览">
      <div class="is-hi"><span>当前默契</span><strong>${r.bond} / 100</strong></div>
      <div><span>${c.married?'婚姻满意度':'恋爱甜蜜度'}</span><strong>${relVal} / 100</strong></div>
      <div><span>已收悄悄话</span><strong>${gotLetters} / ${LETTERS.length}</strong></div>
    </div>`;
    const quickBtns=`<div class="a5g-quick" style="margin:8px 0">${window.A5FreePlay?.available?.()?`<button type="button" class="btn-subtle" data-mood-photo>📸 邀 ${esc(c.other.name)} 拍私房写真</button>`:''}<button type="button" class="btn-subtle" data-mood-moments>🌙 去夜话 · 伴侣</button></div>`;
    const bondBar=`<div class="a5m-prog" style="margin:8px 0 4px"><div class="a5m-prog-head"><span>默契进度 · ${LEVELS[lv][1]}${next?'（下一档 '+next[0]+'：'+next[1]+'）':'（已满档）'}</span><strong>${r.bond}%</strong></div><i role="presentation"><b style="width:${r.bond}%"></b></i></div>`;
    body.innerHTML='<section class="a5-moodday">'+hero+kpis+'<p role="status" data-mood-msg>'+esc(note)+'</p><p class="a5-tg-line">'+esc(sign(c,m))+'</p>'+
      (no?'<p class="item-desc">'+esc(no)+'</p>':m.pick?'<p class="item-desc">今天是「'+MOODS[m.id].name+'」，你选了：'+esc(fill(WAYS[m.pick],c,m))+'。明天再来看看TA。</p>':
        '<div class="a5-tg-list">'+Object.entries(WAYS).map(([k,v])=>'<button type="button" data-mood-way="'+k+'"><strong>'+esc(fill(v,c,m))+'</strong></button>').join('')+'</div>')+
      quickBtns+bondBar+'<p class="item-desc">每天回应一次：读懂了 +5，没读懂 +1，不会倒扣。</p>'+
      '<div class="a5-fish-book-head"><h4>TA写给你的 · '+gotLetters+' / '+LETTERS.length+'</h4><small>已解锁 '+Math.round(gotLetters/LETTERS.length*100)+'%</small></div><div class="a5-tg-list">'+LETTERS.map((l,i)=>'<button type="button" data-mood-letter="'+i+'" '+(r.bond<l.need?'disabled':'')+'><strong>'+l.name+'</strong><small>'+(r.bond<l.need?'默契 '+l.need+' 收到':open===i?'合上':'打开')+'</small></button>'+(open===i&&r.bond>=l.need?'<blockquote class="a5-mood-letter">'+l.text+'</blockquote>':'')).join('')+'</div></section>';
    const live=()=>{const n=view();return body.isConnected&&n&&n.pair===c.pair&&n.day===c.day&&n.own.id===c.own.id;};
    for(const b of body.querySelectorAll('[data-mood-way]'))b.onclick=()=>{if(!live())return;const x=answer(b.dataset.moodWay);if(x.ok)ui.renderAll();render(body,ui,x.msg);};
    for(const b of body.querySelectorAll('[data-mood-letter]'))b.onclick=()=>{if(live())render(body,ui,'',open===+b.dataset.moodLetter?-1:+b.dataset.moodLetter);};
    body.querySelector('[data-mood-photo]')?.addEventListener('click',()=>{if(!live())return;window.A5FreePlay.focus('photo',{more:{peer:c.other.id}});window.M3Desk.open('freeplay');});
    body.querySelector('[data-mood-moments]')?.addEventListener('click',()=>{if(!live())return;window.M3Desk.open('moments');});
  }
  window.A5Mood=Object.freeze({MOODS,WAYS,LETTERS,available,summary,today:()=>{const c=view();return c&&today(c);},bond:()=>{const c=view();return c?read(c).bond:0;},blocked:()=>blocked(view()),answer,render});
})();
