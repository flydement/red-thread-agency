'use strict';
// The current practice key is the synchronous write-ahead copy. Keep it readable
// by recovery, export and older clients, even if the browser kills a pending job.
(() => {
  const key='red_thread_agency_m3_practice_v1', flag='m3.practice.partitions';
  function enabled(){ try{return localStorage.getItem(flag)==='on';}catch{return false;} }
  const lock=fn=>navigator.locks.request(flag,fn);
  let tail=Promise.resolve(), error='', rev=0, verified=null, switching=false;
  function status(){
    if(error)return error;
    if(switching)return '正在校验，请稍候。';
    return enabled()?'已启用分区存储，保留本机同步副本。':'使用本机同步存档。';
  }
  function warn(reason){
    error='沙盒分区未同步，请先导出当前进度。'+reason;
    window.GameUI?.toast?.(error,'red');
  }
  function check(result){
    if(!result.ok)throw Error(result.msg||result.code);
    return result;
  }
  async function readVerified(){
    const raw=M3Storage.read(key);
    const saved=check(await R4Idb.readSlot('practice'));
    if(!raw||!R4Idb.matches(raw,saved.raw)||M3Storage.read(key)!==raw)
      throw Error('分区与本机同步副本不同，未自动覆盖。');
    rev=saved.meta.rev;
    verified={raw,partition:saved.raw};
    error='';
  }
  async function prepare(){
    if(!enabled())return;
    try{await lock(readVerified);}
    catch(err){warn(err.message);}
  }
  function read(raw){
    if(!enabled())return raw;
    if(verified?.raw===raw&&!error)return verified.partition;
    throw Error(error||'其他页面已更改沙盒，请刷新后重试。');
  }
  function enqueue(raw){
    if(!enabled()||error)return;
    tail=tail.then(()=>lock(async()=>{
      if(!enabled()||error||M3Storage.read(key)!==raw)return;
      const result=check(await R4Idb.writeIncremental('practice',JSON.parse(raw),rev));
      rev=result.rev;
      verified={raw,partition:raw};
    })).catch(err=>warn(err.message));
  }
  async function toggle(e){
    if(!e.isSandbox()||switching)return;
    switching=true;
    try{
      if(!navigator.locks)throw Error('当前浏览器不支持跨页写锁。');
      if(!e.saveGame())throw Error('本机写入失败。');
      await tail;
      await lock(async()=>{
        const raw=M3Storage.read(key);
        if(!e.isSandbox()||!raw||e.saveBaseline.get(key)!==raw)throw Error('当前档位或进度已变化。');
        if(enabled()){
          await readVerified();
          check(await R4Idb.rollbackToLegacy('practice'));
          localStorage.removeItem(flag);
          verified=null;
        }else{
          check(await R4Idb.migrateFromLegacy('practice',raw,{sourceKey:key}));
          await readVerified();
          localStorage.setItem(flag,'on');
        }
      });
    }catch(err){warn(err.message);}
    finally{switching=false;}
  }
  window.R4PracticeStore={prepare,read,enabled,status,toggle,enqueue,flush:()=>tail};
})();
