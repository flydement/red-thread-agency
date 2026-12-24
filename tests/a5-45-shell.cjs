const assert=require('node:assert/strict');
let id='a',active='first',notify,frame;
const listeners=[],actor={},desk={getBoundingClientRect:()=>({top:156-window.scrollY})};
const tabs={prepend(){},querySelector:()=>({dataset:{tab:active}}),addEventListener:(_,fn)=>listeners.push(fn)};
global.window={N2:{selectedId:()=>id},matchMedia:()=>({matches:true}),scrollY:300,
  scrollTo:({top})=>window.scrollY=top,addEventListener(){}};
global.document={body:{append(){},dataset:{}},createElement:()=>({setAttribute(){},querySelectorAll:()=>[{},{}],querySelector:()=>({}),classList:{toggle(){}}}),
  querySelector:q=>q==='.desk-tabs'?tabs:desk,getElementById:k=>k==='n2ActorButton'?actor:null};
global.MutationObserver=class{constructor(fn){this.fn=fn}observe(el){if(el===actor)notify=this.fn}};
global.requestAnimationFrame=fn=>frame=fn;
require('../js/a5Shell.js');
function click(tab){
  const e={target:{closest:()=>({dataset:{tab}})}};
  listeners[0](e);active=tab;listeners[1](e);notify();frame();
  return window.scrollY;
}
assert.equal(click('second'),100);
window.scrollY=450;
assert.equal(click('first'),300);
assert.equal(click('first'),100);
assert.equal(click('second'),450);
window.scrollY=600;
click('first');
id='b';notify();
assert.equal(click('second'),100);
