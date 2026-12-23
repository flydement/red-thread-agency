'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const window={};
const ctx=vm.createContext({window});
for(const file of ['js/portraitCatalog.js','js/portraitSummer.js','js/portraitFit.js','js/a5Portraits.js']){
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
}
const rows=window.PORTRAIT_A56;
const ids=Object.keys(rows);
assert.equal(ids.length,192);
assert.equal(ids.filter(id=>id.startsWith('m_')).length,96);
assert.equal(ids.filter(id=>id.startsWith('f_')).length,96);
const groups={
  m_guoren:id=>id.startsWith('m_a56_m_guoren_'),
  m_huaren:id=>id.startsWith('m_a56_m_huaren_'),
  m_india:id=>id.startsWith('m_a56_m_india_'),
  m_west:id=>id.startsWith('m_a56_m_west_'),
  f_guoren:id=>id.startsWith('f_a56_f_guoren_'),
  f_jk:id=>id.startsWith('f_a56_f_jk_'),
  f_sg:id=>id.startsWith('f_a56_f_sg_'),
  f_id:id=>id.startsWith('f_a56_f_id_'),
  f_west:id=>id.startsWith('f_a56_f_west_'),
  f_india:id=>id.startsWith('f_a56_f_india_')
};
for(const [name,pred] of Object.entries(groups)){
  const n=ids.filter(pred).length;
  assert.ok(n>=12, name+' count '+n);
}
for(const id of ids){
  const row=rows[id];
  assert.ok(row.age>=21, id+' age');
  assert.ok(window.PORTRAIT_SUMMER[id], id+' merged');
  assert.ok(window.PORTRAIT_FIT[id], id+' fit');
  const [pack,col,rowi]=row.tile;
  const file=path.join(root,'assets/portraits/unified',pack+'.webp');
  assert.ok(fs.existsSync(file), file);
  assert.ok(col>=0&&col<4&&rowi>=0&&rowi<3, id+' tile');
}
assert.equal(rows.m_a56_m_india_01.region,'india');
assert.equal(rows.m_a56_m_west_01.region,'west');
assert.equal(rows.f_a56_f_india_01.region,'india');
assert.equal(rows.f_a56_f_west_01.region,'west');
assert.equal(rows.f_a56_f_sg_01.region,'sea');
assert.equal(rows.f_a56_f_id_01.region,'sea');
assert.equal(rows.f_a56_f_jk_01.region,'jp');
assert.equal(rows.f_a56_f_jk_09.region,'kr');
assert.equal(rows.m_a56_m_guoren_01.region,null);
assert.equal(rows.m_a56_m_huaren_01.region,null);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.match(html,/A5\.\d+ 预览/);
assert.match(html,/js\/a5Portraits\.js\?v=a5\.\d+/);
console.log('PASS a5 portraits catalog, counts, ages and atlas files');
