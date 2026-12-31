const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  try {
    for(const variant of ['public-first','secret-first','natural-and-manual','no-consent','unrelated-divorce']){
      const page=await browser.newPage({viewport:{width:variant==='secret-first'?1280:390,height:844}});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const result=await page.evaluate(variant=>{
        const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
        const check=(ok,msg)=>{if(!ok)throw Error(msg);};
        check(e.enterSandbox('fresh').ok,'sandbox');
        c.setAdults(e,true);c.sandboxStory(e,'family');
        const m=e.state.marriages[0];
        m.male.orientation='hetero';m.female.orientation='hetero';
        const add=(type,role='male')=>{
          const gender=role==='male'?'F':'M';
          let r;
          if(type==='public')r=h.inviteOpen(e,m.id,role,gender,{fixture:'all'});
          else if(type==='natural')r=h.sandboxAdd(e,m.id,role,gender,'all');
          else {
            const p=e.generateRandomCharacter('park',{forceRandom:true,gender});
            Object.assign(p,{age:28,orientation:'hetero',status:'single',willingness:80,needsParentConfirm:false,secretInvitationPreference:true});
            e.state.members.push(p);
            r=h.inviteSecret(e,m.id,role,p.id,type==='forced'?'force':'match',()=>0);
          }
          check(r.ok,r.msg);
          return r.row;
        };
        const expose=(row,divorce)=>{
          e.state.day+=7;
          const rolls=[];
          for(const r of m.outsideRelations){
            if(r.state!=='hidden')continue;
            rolls.push(r===row?0:.999);
            if(r===row&&r.privateInvite)rolls.push(divorce?0:.999);
          }
          h.weekly(e,()=>rolls.shift()??.999);
          // v111 (c6c1fcf): an exposure that would end the marriage first waits for the 县城来信 decision.
          if(divorce){
            check(m.exposureChoice?.kind==='outside'&&m.exposureChoice.exposedRowId===row.id,'exposure did not wait for a decision');
            check(e.state.marriages.some(x=>x.id===m.id),'marriage ended before the decision');
            check(MarriageReconciliation.resolve(e,m.id,'divorce').ok,'divorce choice failed');
          }
        };
        let first, trigger, other;
        if(variant==='public-first'){
          first=add('public');
          other=add('secret','female');expose(other,false);
          trigger=add('secret');expose(trigger,true);
        }else if(variant==='secret-first'){
          first=add('secret');add('public');trigger=add('secret');expose(trigger,true);
        }else if(variant==='natural-and-manual'){
          other=add('secret','female');expose(other,false);
          first=add('public');trigger=add('natural');expose(trigger,false);
          check(h.resolve(e,m.id,trigger.id,'divorce').dating,'manual divorce did not use selected exposure');
        }else if(variant==='no-consent'){
          first=add('forced');trigger=add('forced');expose(trigger,true);
        }else{
          first=add('public');check(e.adviseDivorce(m.id).ok,'normal divorce');
        }
        check(!e.state.marriages.some(x=>x.id===m.id),'marriage not ended');
        const d=e.state.dating.find(x=>x.male.id===m.male.id||x.female.id===m.male.id);
        const allowed=variant!=='no-consent'&&variant!=='unrelated-divorce';
        if(allowed){
          check(d&&d.male.id===m.male.id&&d.female.id===first.person.id,'wrong partner or owner');
          check(h.continuations(d.male).some(x=>x.id===trigger.id),'triggering relationship lost');
          check(!e.state.members.some(x=>x.id===d.male.id||x.id===d.female.id),'dating members duplicated in pool');
          const history=h.secretHistory(d.female);
          check(variant==='secret-first'?history.some(x=>x.id===first.id):!history.some(x=>x.id===first.id),'wrong exposure history for first partner');
          if(other){
            const former=e.state.members.find(x=>x.id===m.female.id);
            check(former&&h.continuations(former).some(x=>x.id===other.id),'other spouse relationship lost');
          }
        }else{
          check(!d,'unexpected dating without consent or without exposure');
          if(variant==='unrelated-divorce')check(e.state.members.some(x=>x.id===first.person.id),'normal divorce did not release guest');
        }
        e.saveGame();
        return {dating:d?.id,first:first.person.id};
      },variant);
      await page.reload({waitUntil:'domcontentloaded'});
      if(result.dating)assert.equal(await page.evaluate(({dating,first})=>GameEngine.state.dating.some(d=>d.id===dating&&d.female.id===first),result),true);
      assert.deepEqual(errors,[]);
      console.log('PASS',variant);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
