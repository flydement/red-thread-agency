'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const get=file=>fs.readFileSync(path.join(__dirname,'..','js',file),'utf8');
function boot({aDistrict='古榕巷口',bDistrict='古榕巷口',guest=false}={}){
  const a={id:'a',age:26,name:'晨晓',district:aDistrict,styleTag:'quiet'};
  const b={id:'b',age:28,name:'季雨',district:bDistrict,styleTag:'quiet'};
  const e={state:{day:1,period:1,currentScene:'park',members:[a,...(guest?[]:[b])],friends:[],dating:[],marriages:[],n2:{profiles:{},rapport:{}}}};
  const pair=(x,y)=>JSON.stringify([x,y].sort());
  let actor=a,nextSave,pass=true,affection=false;
  const profile=id=>e.state.n2.profiles['p:'+id]||=( {socialSkill:50});
  const rapport=id=>e.state.n2.rapport[pair(id,actor.id)]||0;
  const known=id=>Boolean(rapport(id));
  const gainRapport=(id,amount,opts)=>{
    const before=rapport(id);e.state.n2.rapport[pair(id,actor.id)]=Math.min(100,before+amount);
    if(opts?.affection===true)affection=true;
    return rapport(id)-before;
  };
  const sc={id:'park',approaches:[{cost:0,bonusStyle:['quiet']}],district:'东门老街'};
  const w={GameEngine:e,GAME_CONFIG:{STYLE_TAGS:[],SCENES:{park:sc}},N2Town:{nearby:()=>guest?[b]:[],scene:()=>sc,stories:{park:{open:['打招呼']}}},N2:{
    actor:()=>actor,lookup:id=>e.state.members.find(p=>p.id===id),selectedId:()=>actor.id,profile,rapport,known,gainRapport,
    talk(p,{limit=Infinity}={}){if(!pass)return {ok:false,msg:'不方便'};gainRapport(p.id,Math.min(8,limit));return {ok:true};},
    personalProgress(){},conversationKing:()=>false,walletMode:()=>'personal',save(){nextSave=JSON.parse(JSON.stringify(e.state));return true;}
  }};
  const cx=vm.createContext({window:w});
  for(const script of ['n2Talk.js','n2Conversation.js'])vm.runInContext(get(script),cx,{filename:script});
  return {a,b,e,w,snapshot:()=>nextSave,reverse:()=>{actor=b;},block:()=>{pass=false;},unblock:()=>{pass=true;},rapport,
    affinity:()=>affection,begin:(id='b',topic='daily')=>w.N2Talk.begin(id,topic)};
}
{
  const g=boot(),first=g.begin();
  assert.equal(first.ok,true);assert.equal(first.gain,11);assert.equal(first.neighborGain,3);
  assert.match(first.msg,/同街区初聊.*\+3/);assert.equal(g.affinity(),false);
  const after=g.snapshot();assert.equal(Object.values(after.n2.firstChatPairs115).length,1);
  after.n2.profiles['p:a'].dialogue=[];g.e.state=after;g.reverse();
  g.a.name='改名以后';g.b.name='另一个新名字';g.e.state.day=2;
  assert.equal(g.w.N2Talk.begin('a','daily').neighborGain,0);
}
{
  const g=boot({bDistrict:'东门老街'});
  assert.equal(g.begin().neighborGain,0);
  g.e.state.n2.profiles['p:a'].dialogue=[];
  g.a.district=g.b.district='新街区';g.e.state.day++;
  assert.equal(g.begin().neighborGain,0);
}
{
  const g=boot();g.b.n2TalkPreference=false;
  assert.equal(g.begin().ok,false);assert.equal(g.e.state.n2.firstChatPairs115,undefined);
  g.b.n2TalkPreference=true;g.block();assert.equal(g.begin().ok,false);assert.equal(g.e.state.n2.firstChatPairs115,undefined);
  g.unblock();assert.equal(g.begin().neighborGain,3);
}
{
  const g=boot();g.e.state.n2.profiles['p:b']={dialogue:[{peer:g.a.id,day:1,seq:1}]};
  assert.equal(g.begin().neighborGain,0);assert.equal(g.rapport('b'),8);
}
{
  const g=boot();g.e.state.friends.push({male:g.a,female:g.b});
  assert.equal(g.begin().neighborGain,0);
}
{
  const g=boot();g.e.state.n2Conversation={ordinary:{'["b","a"]':{stage:1}}};
  assert.equal(g.begin().neighborGain,0);
}
{
  const g=boot({guest:true}),result=g.w.N2Talk.approach('b',0,'personal');
  assert.equal(result.ok,true);assert.equal(result.neighborGain,3);assert.equal(g.rapport('b'),17);
  assert.match(result.msg,/投缘 \+6.*同街区初聊/);assert.equal(g.begin().neighborGain,0);
}
{
  const g=boot();g.w.N2.gainRapport('b',20,{affection:false});
  const result=g.w.N2Conversation.interact('b','deepen');
  assert.equal(result.ok,true);assert.match(result.msg,/同街区初聊.*\+3/);assert.equal(g.rapport('b'),28);
  assert.equal(g.begin().neighborGain,0);
}
{
  const g=boot();g.w.N2.gainRapport('b',91,{affection:false});
  const out=g.begin();assert.equal(out.neighborGain,1);assert.equal(out.rapport,100);
}
console.log('PASS first chat: normal, guest, deepening, legacy, persistence, failure, shared pair, and cap');
