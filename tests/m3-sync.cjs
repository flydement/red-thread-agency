'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');

test('password-only authentication, two independent slots and atomic conflict check',async()=>{
  const {default:worker}=await import('../sync-worker/index.mjs');
  const crypt=await import('../js/m3SyncCrypto.mjs');
  const db=new DatabaseSync(':memory:');
  try{
    db.exec(fs.readFileSync(path.join(__dirname,'../sync-worker/drizzle/0001_vault.sql'),'utf8'));
    const secret=crypt.generate(),a=await crypt.derive(secret),b=await crypt.derive(secret);
    assert.equal(a.token,b.token);
    const env={
      AUTH_SHA256:createHash('sha256').update(a.token).digest('hex'),
      DB:{prepare(sql){const st=db.prepare(sql);return {bind(...args){
        return {first:async()=>st.get(...args),run:async()=>({meta:{changes:Number(st.run(...args).changes)}})};
      }};}}
    };
    const call=(slot,method='GET',{token=a.token,body,origin='https://flydement.github.io'}={})=>worker.fetch(
      new Request('https://sync.invalid/v1/save/'+slot,{method,headers:{Origin:origin,
        ...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
        body:body&&JSON.stringify(body)}),env);
    assert.equal((await call('formal','OPTIONS',{token:''})).status,204);
    assert.equal((await call('formal','GET',{token:''})).status,401);
    assert.equal((await call('formal','GET',{token:(await crypt.derive(crypt.generate())).token})).status,401);
    assert.equal((await call('formal','GET',{origin:'https://elsewhere.invalid'})).status,404);
    assert.deepEqual(await (await call('formal')).json(),{revision:0});
    const first='{"saveMode":"normal","day":3,"name":"只存在本地的测试人物"}';
    const next='{"saveMode":"normal","day":5}';
    const practice='{"saveMode":"practice","day":12}';
    const put=async(slot,revision,raw)=>call(slot,'PUT',{body:{revision,ciphertext:await crypt.seal(a.key,raw,slot,revision+1)}});
    assert.equal((await put('formal',0,first)).status,200);
    assert.equal((await put('practice',0,practice)).status,200);
    const row=await (await call('formal')).json();
    assert(!row.ciphertext.includes('测试人物'));
    assert.equal(await crypt.open(b.key,row.ciphertext,'formal',1),first);
    await assert.rejects(crypt.open(b.key,row.ciphertext,'practice',1));
    await assert.rejects(crypt.open(b.key,row.ciphertext,'formal',2));
    await assert.rejects(crypt.open((await crypt.derive(crypt.generate())).key,row.ciphertext,'formal',1));
    const replies=await Promise.all([put('formal',1,next),put('formal',1,next)]);
    assert.deepEqual(replies.map(x=>x.status).sort(),[200,409]);
    const latest=await (await call('formal')).json();
    assert.equal(latest.revision,2);
    assert.equal(await crypt.open(a.key,latest.ciphertext,'formal',2),next);
    const other=await (await call('practice')).json();
    assert.equal(other.revision,1);
    assert.equal(await crypt.open(a.key,other.ciphertext,'practice',1),practice);
    assert.equal((await call('formal','PUT',{body:{revision:2,ciphertext:'x'.repeat(900001)}})).status,413);
  }finally{db.close();}
});

test('only the signed-in owner can initialize the empty vault, and retries never change its password',async()=>{
  const {default:worker}=await import('../sync-worker/index.mjs');
  const {derive,generate}=await import('../js/m3SyncCrypto.mjs');
  const db=new DatabaseSync(':memory:');
  try{
    for(const f of ['0001_vault.sql','0002_enrollment.sql'])db.exec(fs.readFileSync(path.join(__dirname,'../sync-worker/drizzle',f),'utf8'));
    const env={OWNER_EMAIL:'owner@example.invalid',DB:{prepare(sql){const st=db.prepare(sql);return {
      first:async()=>st.get(),bind(...args){return {first:async()=>st.get(...args),run:async()=>({meta:{changes:Number(st.run(...args).changes)}})}}
    };}}};
    const base='https://sync.invalid',digest=t=>createHash('sha256').update(t).digest('hex');
    const {token}=await derive(generate()),verifier=digest(token);
    const call=(who,value)=>worker.fetch(new Request(base+'/setup',{method:'POST',headers:{Origin:base,'Content-Type':'application/json',
      ...(who?{'oai-authenticated-user-id':'platform-identity','oai-authenticated-user-email':who}:{})},body:JSON.stringify({verifier:value})}),env);
    assert.equal((await call(null,verifier)).status,403);
    assert.equal((await call('other@example.invalid',verifier)).status,403);
    assert.equal((await call('owner@example.invalid',verifier)).status,200);
    assert.equal((await call('owner@example.invalid',verifier)).status,200);
    assert.equal((await call('owner@example.invalid','f'.repeat(64))).status,409);
    const check=await worker.fetch(new Request(base+'/v1/save/formal',{headers:{Origin:'https://flydement.github.io',
      Authorization:'Bearer '+token}}),env);
    assert.equal(check.status,200);
    assert.deepEqual(await check.json(),{revision:0});
  }finally{db.close();}
});
