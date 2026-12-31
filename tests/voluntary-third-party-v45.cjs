const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  try {
    for(const [width,hidden] of [[320,true],[390,false],[1280,true]]){
      const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<900});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      await p.goto(url,{waitUntil:'domcontentloaded'});
      const f=await p.evaluate(hidden=>{
        const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
        e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
        const m=e.state.marriages[0];m.male.orientation='hetero';
        e.state.money=10000;e.state.talkPoints=8;
        let res;
        if(hidden){
          const woman=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
          Object.assign(woman,{age:28,orientation:'hetero',status:'single',needsParentConfirm:false});
          e.state.members.push(woman);
          res=h.inviteSecret(e,m.id,'male',woman.id,'force');
        }else res=h.inviteOpen(e,m.id,'male','F',{force:true});
        if(!res.ok)throw Error(res.msg);
        const row=res.row;row.person.name='第三方测试人物';row.person.age=28;row.person.isUnmarriedPregnant=false;row.person.deskVoluntaryPreference=false;
        const paid=h.payPressureSupport(e,m.id,row.id);
        if(!paid.ok)throw Error(paid.msg);
        if(!hidden){
          m.female.name='婚姻原配';
          const r=h.planPressureBirth(e,m.id,row.id);
          if(!r.ok)throw Error(r.msg);
        }
        e.saveGame();
        GameUI.manageSubTab='outside';GameUI.setTab('manage');
        return {row:row.id,mid:m.id,third:row.person.id,owner:m.male.id,cash:e.state.money,points:e.state.talkPoints,
          support:row.person.pressureSupportReceived};
      },hidden);
      await p.locator('#officeScope').selectOption('voluntary');
      assert.match(await p.locator('#officeCount').innerText(),/1 段待确认意愿/);
      await p.locator(`[data-office-case="${f.row}"]`).click();
      await p.locator('#officeVoluntary').click();
      assert.match(await p.locator('#officeFeedback').innerText(),/不愿自愿继续/);
      assert.equal(await p.locator('#officeVoluntary').isDisabled(),false);
      const check=()=>p.evaluate(f=>{
        const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===f.mid),row=m.outsideRelations[0];
        return {state:row.state,coerced:row.coerced,third:row.consent.third,partner:row.consent.partner,money:e.state.money,points:e.state.talkPoints,
          pressure:!!m.female.countyHouseholdPressure,plan:h.pregnanciesInHousehold(e,m)[0]?.kind||null,activeSupport:h.pressureSupportStatus(e,m,row)?.active||false,
          past:row.person.pressureSupportReceived,wasCoerced:!!row.wasCoerced};
      },f);
      assert.deepEqual(await check(),{state:hidden?'hidden':'pressured',coerced:true,third:false,partner:false,money:f.cash,points:f.points,
        pressure:!hidden,plan:hidden?null:'pressure_birth',activeSupport:true,past:f.support,wasCoerced:false});
      await p.evaluate(({mid,row})=>{
        const e=GameEngine,h=HouseholdRelations,r=e.state.marriages.find(x=>x.id===mid).outsideRelations[0];
        r.person.deskVoluntaryPreference=true;
        GameUI.openRelationshipCase(row);
      },f);
      await p.locator('#officeVoluntary').click();
      assert.match(await p.locator('#officeVoluntaryState').innerText(),/自主同意/);
      assert.equal(await p.locator('#officePressureSupport').count(),0);
      const expected={state:hidden?'hidden':'discovered',coerced:false,third:true,partner:false,money:f.cash,points:f.points,
        pressure:false,plan:hidden?null:'pressure_birth',activeSupport:false,past:f.support,wasCoerced:true};
      assert.deepEqual(await check(),expected);
      assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      await p.locator('#officeClose').click();
      assert.equal(await p.locator(`[data-office-case="${f.row}"]`).count(),0);
      await p.reload({waitUntil:'domcontentloaded'});
      assert.deepEqual(await check(),expected);
      if(hidden){
        const linked=await p.evaluate(f=>{
          const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===f.mid);
          if(h.getVisible(e,m).length||h.getAlerts(e).length)throw Error('private case exposed by consent');
          e.state.day++;const dice=[0,0];h.weekly(e,()=>dice.shift()??.999);
          // c6c1fcf: an exposure that would end the marriage waits for the 县城来信 choice; take 立刻离婚.
          if(m.exposureChoice)MarriageReconciliation.resolve(e,m.id,'divorce');
          const d=e.state.dating.find(x=>[x.male.id,x.female.id].includes(f.third));
          return !!d&&h.secretHistory(d.female).some(x=>x.id===f.row&&x.coerced===true);
        },f);
        assert.equal(linked,true);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',width,hidden?'private conversion, reload and original exposure history':'public conversion without spouse consent or continuing pressure plan');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
