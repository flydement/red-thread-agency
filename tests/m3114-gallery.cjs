'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={},ctx=vm.createContext({window});
for(const f of ['m387ArtCatalog','m387ArtExhibit'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8'),ctx);
const exhibit=window.M387ArtExhibit,all=window.M387ArtCatalog;
for(const kind of ['oil','photo','form','mix'])for(let i=0;i<8;i++){
 const result=exhibit.collection([],()=>i/8,kind);
 assert.equal(result.length,exhibit.countFor(kind));
 assert(result.every(w=>w.femaleSubject===true&&(kind==='mix'||w.kind===kind)));
 if(kind==='mix')assert.equal(new Set(result.map(w=>w.kind)).size,3);
}
const old=all.filter(w=>w.kind==='photo').slice(0,10).map(w=>w.id),profile={m391ExhibitHall:'photo',m387ExhibitTour:old,personalBalance:500};
assert(exhibit.current(profile).every(w=>w.femaleSubject));
assert.equal(exhibit.current(profile).length,exhibit.countFor('photo'));
assert.equal(profile.personalBalance,500);
assert.equal(profile.m387ExhibitTour,old);
assert.equal(exhibit.countFor('mix'),10);
console.log('PASS: adult-female curation in all halls, 10-part mixed tours, and no-charge old-ticket compatibility');
