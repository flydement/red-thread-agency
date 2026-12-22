'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    const page = await browser.newPage();
    await page.route('https://fonts.googleapis.com/**', route=>route.abort());
    await page.goto(process.env.BASE_URL);
    const result = await page.evaluate(async ()=>{
      const e = GameEngine, s = e.state;
      const rows = Array.from({length:100},(_,i)=>({
        ...s.members[i%s.members.length],id:'test'+i,gender:i%2?'F':'M',age:22+i%15,
        status:'single',orientation:'hetero',preferIntl:false,isForeign:false
      }));
      s.members = rows;
      s.friends = [{male:rows[0],female:rows[1]}];
      s.platonicFriends = [{ids:[rows[2].id,rows[3].id]}];
      s.pairBonds = {};
      const seeded = e.getOrInitBond(rows[4].id,rows[5].id);
      seeded.dates=2;
      seeded.bonusA=15;
      const initial = JSON.stringify(s.pairBonds);
      const scan = e.scanBestMatch();
      scan.next();
      scan.return();
      const untouched = JSON.stringify(s.pairBonds) === initial;
      let winner, score = -Infinity;
      for (const a of rows.filter(x=>x.gender==='M')) for (const b of rows.filter(x=>x.gender==='F')) {
        if (!RelationshipOrientation.mutual(a,b) || e.isFriendPair(a.id,b.id)) continue;
        const pair = e.evaluatePair(a.id,b.id);
        if (pair.preferenceReason) continue;
        const left = pair.maleView.total, right = pair.femaleView.total;
        const value = (left+right)/2*.55 + Math.min(left,right)*.45;
        if (value > score) { score=value; winner=[a.id,b.id,Math.round(score)]; }
      }
      const count = Object.keys(s.pairBonds).length;
      s.pairBonds = JSON.parse(initial);
      const recommendation = await M3Tools.suggest();
      const selected = [s.selectedMaleId,s.selectedFemaleId,recommendation.combined];
      const first = await M3Tools.suggest({allowFreePair:true});
      const key = first.pair.maleId+'|'+first.pair.femaleId;
      const second = e.recommendBestPair({allowFreePair:true,cycle:true,currentPairKey:key});
      const cycled = first.topCount===5 && key!==second.pair.maleId+'|'+second.pair.femaleId;
      return {untouched,count,winner,selected,cycled,
        bonds:Object.keys(s.pairBonds).length, dates:s.pairBonds['test4|test5'].dates};
    });
    assert.ok(result.untouched && result.count>2000);
    assert.deepEqual(result.selected,result.winner);
    assert.equal(result.dates,2);
    assert.ok(result.cycled);
    assert.ok(result.bonds<=4);
    console.log('PASS streamed recommendations match exhaustive scores, preserve existing dates and skip unused bonds');
  } finally {await browser.close();}
})();
