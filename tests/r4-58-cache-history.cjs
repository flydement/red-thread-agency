'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const stale={
 'js/n2Town.js':'m3.211','js/n2Street.js':'m3.220','js/m3Clothing.js':'m3.220','js/m3PartnerInvites.js':'r4.39',
 'js/m3169IndustryStage.js':'r4.38','js/m3174ProfileHealth.js':'r4.38'
};
for(const [asset,old] of Object.entries(stale)){
 const match=[...html.matchAll(/(?:src|href)="((?:js|styles)[^"?#]+)\?v=([^"]+)"/g)].find(m=>m[1]===asset);
 assert(match&&match[2]!==old,asset+' historical cache key must be refreshed');
 assert(fs.existsSync(path.join(root,asset)),asset);
}
console.log('PASS six historical asset cache keys');
