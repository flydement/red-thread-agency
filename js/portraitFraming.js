'use strict';
// Crop only demonstrably distant portrait cards. Keep the original aspect
// ratio, headroom, visual identity, and the measured accessory positions.
window.PortraitFraming=Object.freeze({
  box(id){
    const fit=window.PORTRAIT_FIT?.[id], eye=fit?.eye;
    if(!eye||eye.length!==4||!eye.every(Number.isFinite)||!Number.isFinite(fit.top)||!Number.isFinite(fit.neck?.[5]))return null;
    const [lx,ly,rx,ry]=eye,span=Math.hypot(rx-lx,ry-ly),neck=fit.neck[5];
    // A narrow face alone is not enough: also require short vertical framing.
    if(span<35||span>52.5||neck>243||neck<155)return null;
    const scale=Math.min(1.22,55/span,268/neck);
    if(scale<1.045)return null;
    const w=360/scale,h=480/scale,clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
    const x=clamp((lx+rx-w)/2,0,360-w);
    const y=clamp((ly+ry)/2-142/scale,0,Math.max(0,Math.min(480-h,fit.top-10)));
    return {x,y,w,h,scale};
  }
});
