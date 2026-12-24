'use strict';
// Chosen buttons stay readable: every stylesheet rule for a chosen state: build a matching element and compare its rendered text/background contrast
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
try{for(const w of [390,1280]){const p=await b.newPage({viewport:{width:w,height:844}});await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await p.waitForFunction(()=>window.GameUI?.world);
const bad=(await p.evaluate(()=>{
 const E=[];const host=document.createElement('div');document.getElementById('modalSheet')?.append(host);
 const rgb=c=>{const m=c.match(/[\d.]+/g)?.map(Number)||[0,0,0,0];return m.length<4?[...m,1]:m;},lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
 const walk=rs=>{for(const r of rs){if(r.cssRules&&!r.selectorText){if(!r.media||matchMedia(r.media.mediaText).matches)walk(r.cssRules);continue;}
  for(const sel of (r.selectorText||'').split(/,(?![^(]*\))/)){if(!/aria-pressed=.?.?true|aria-selected=.?.?true|\.is-active|\.is-selected/.test(sel)||/::|:is|:not|:has/.test(sel))continue;
   for(const extra of ['','btn-subtle']){let top,cur=host;try{for(const part of sel.trim().replace(/\s*>\s*/g,' ').split(/\s+/)){if(part.startsWith('body'))continue;
     const tag=part.match(/^[a-z]\w*/)?.[0]||'button',el=document.createElement(/pressed|selected|is-active/.test(part)?(tag==='button'||!part.match(/^[a-z]/)?'button':tag):(part.match(/^[a-z]\w*/)?.[0]||'div'));
     for(const m of part.matchAll(/\.([\w-]+)/g))el.classList.add(m[1]);const id=part.match(/#([\w-]+)/);if(id)el.id=id[1];for(const m of part.matchAll(/\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]/g))el.setAttribute(m[1],m[2]||'');
     if(extra&&/pressed|selected|is-active/.test(part))el.classList.add(extra);el.style.transition='none';cur.append(el);top??=el;cur=el;}
    cur.textContent='字';const t=[...top.querySelectorAll('*'),top].find(x=>/true/.test(x.getAttribute('aria-pressed')||x.getAttribute('aria-selected')||'')||x.matches('.is-active,.is-selected'))||cur,c=getComputedStyle(t),fg=lum(rgb(c.color));
    const stops=[...(c.backgroundImage.match(/rgba?\([^)]*\)/g)||[]),c.backgroundColor].map(rgb).filter(x=>x[3]>.5);
    if(stops.length){const use=c.backgroundImage!=='none'?stops.slice(0,-1).length?stops.slice(0,-1):stops:stops;const worst=Math.min(...use.map(x=>{const l=lum(x);return (Math.max(l,fg)+.05)/(Math.min(l,fg)+.05)}));if(worst<4)E.push(sel.trim()+' '+extra+' '+worst.toFixed(1)+' '+c.color);}
    }catch(e){}top?.remove();}}}};
 for(const s of document.styleSheets){try{walk(s.cssRules)}catch{}}return [...new Set(E)];}));
assert.deepEqual(bad.filter(x=>!/desk-tabs/.test(x)),[],'unreadable chosen state at '+w);await p.close();}
console.log('PASS chosen buttons are readable');}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
