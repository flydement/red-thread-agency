'use strict';
(()=>{
  const has=rows=>Array.isArray(rows)&&rows.some(r=>(r?.text??r)==='快速学习');
  function fast(e,id,person){
    return has(e?.state?.n2?.profiles?.['p:'+id]?.unspokenSecrets)||has(person?.unspokenSecrets);
  }
  window.A5Study=Object.freeze({fast});
})();
