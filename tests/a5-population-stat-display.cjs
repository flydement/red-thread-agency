'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/m386ExperienceDetails.js'),'utf8'),{window});
const engine={state:{day:1,n2:{profiles:{}},m36Experience:{'p:a':{details386:{
 covered:'10977',dem:{local:'12779',unknown:'168',black:'491',white:'464',sea:'230',japan:'55',korea:'130',india:'30',same:'118',genderUnknown:'556'},
 shared:{'p:b':'2','p:c':'1'},peerAges:{'p:b':35,'p:c':40}
}}}}};
const D=window.M386ExperienceDetails;
const before=JSON.stringify(engine.state);
const report=D.report(engine,'a',10977n),markup=D.statsMarkup(engine,'a',10977n,report);
assert.equal(report.peerOccurrences,14347n);
assert.equal(report.backgrounds.opposite,14229n);
assert.equal(report.backgrounds.same,118n);
assert.equal(report.peerOccurrences,report.backgrounds.opposite+report.backgrounds.same);
assert.match(markup,/累计互动次数 10,977 次/);
assert.match(markup,/参与对象 · 2 人 · 14,347 人次/);
assert.match(markup,/国人<\/dt><dd>12,947/);
assert.equal(JSON.stringify(engine.state),before);
console.log('PASS separate interaction and object occurrence display, no persisted history changes');
