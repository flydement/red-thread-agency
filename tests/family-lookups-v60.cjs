const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {resolve}=require('node:path');

const world={GAME_CONFIG:{SCENES:{shop:{},park:{},market:{}}},
 HouseholdRelations:{adults:eng=>eng.state.adults===true}};
runInNewContext(readFileSync(resolve(__dirname,'../js/familyLife.js'),'utf8'),{window:world});
const life=world.FamilyLife;
let reads=0;
const families=600,count=4;
const marriages=Array.from({length:families},(_,i)=>{
 const children=Array.from({length:count},(_,j)=>({id:'child'+i+'_'+j,nickname:'孩子'+i+'_'+j,age:18+(j%2)}));
 return {id:'m'+i,male:{id:'x'+i,name:'家庭'+i},female:{id:'y'+i,name:'另一位'+i},get children(){reads++;return children;}};
});
const eng={state:{adults:true,marriages,day:15,level:1,independentChildren:[],childLifeArchive:[],secretFamilyRecords:[]},
 isMarriageArchived:r=>!!r.archived,findCharacterTarget:()=>null,getChildAgeMonths:child=>child.age*12};
const ids=marriages.flatMap(m=>m.children.map(c=>c.id));
const secret={id:'pr',status:'born',exposed:false,child:{id:'secret-child',age:18},parentIds:['x0'],parentNames:['家庭0']};
eng.state.secretFamilyRecords.push(secret);
function measure(fn){reads=0;const before=performance.now();const result=fn();return {result,reads,ms:performance.now()-before};}
const single=measure(()=>ids.map(id=>life.view(eng,id)?.child));
const batch=measure(()=>{const view=life.publicLookup(eng);return ids.map(id=>view(id)?.child);});
assert.deepEqual(batch.result,single.result);
assert.equal(single.reads,families*ids.length);
assert.equal(batch.reads,families);
assert.equal(life.publicLookup(eng)(secret.child.id),null);
assert.equal(life.view(eng,secret.child.id,'x0').child,secret.child);
assert.equal(life.view(eng,secret.child.id,'y0'),null);
secret.exposed=true;
assert.equal(life.publicLookup(eng)(secret.child.id).child,secret.child);
const prior=marriages[0].children[0];
eng.state.childLifeArchive.push({key:prior.id,child:{age:0},parents:[],careIds:[]});
assert.equal(life.publicLookup(eng)(prior.id).child,prior);
marriages[0].children[0]={...prior,age:24};
assert.equal(life.publicLookup(eng)(prior.id).child.age,24);
console.log(`Family roster: ${single.reads.toLocaleString()} → ${batch.reads.toLocaleString()} household reads; ${single.ms.toFixed(1)} → ${batch.ms.toFixed(1)} ms (synthetic, ${families} households / ${ids.length} children).`);

eng.state.independentChildren=ids.slice(0,120).map((key,i)=>({key,person:{id:'adult'+i,familyLifeKey:key,age:20},registered:i===0}));
const sync=measure(()=>life.syncScenes(eng));
assert.equal(sync.reads,families);
const people=Object.values(eng.state.sceneCandidates).flat();
assert.equal(people.length,119);
assert.equal(new Set(people.map(p=>p.id)).size,119);
const singleChild=eng.state.independentChildren[1];
const scene=life.currentScene(eng,singleChild);
const old=eng.state.sceneCandidates[scene];
const newer=[];
const record=marriages[0].children[1];
record.age=25;
const refresh=measure(()=>life.afterSceneRefresh(eng,scene,newer,old));
assert.equal(refresh.reads,families);
assert.equal(newer.find(r=>r.id===singleChild.person.id).age,25);
assert.equal(newer.find(r=>r.id===singleChild.person.id),old.find(r=>r.id===singleChild.person.id));
console.log('Independent population: a single household read per operation; anonymous visibility, canonical live state, and scene membership preserved.');
