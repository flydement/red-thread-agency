const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   if(!await page.evaluate(()=>Boolean(GameUI.renderMonasticLedger)))await page.addScriptTag({url:new URL('js/monasticUI.js',url).href});
   await page.locator('[data-tab=manage]').click();
   const suite=await page.evaluate(()=>{
    const eng=GameEngine,ui=GameUI;
    const people=eng.state.members.filter(c=>c.age>=18).slice(0,2);
    const names=['顾静缘资料姓名很长用来验排版','方悟空'];
    people.forEach((p,i)=>p.name=names[i]);
    const state=window.testMonastic={candidates:people,rows:[],calls:[]};
    const response=(msg)=>({ok:true,msg});
    window.MonasticLife={birthPeople:()=>[], // familyLife.js reads birthPeople since A5.106

     snapshot:()=>state,
     enter:(e,id,opts)=>{
      if(!opts?.confirmed)throw Error('Expected affirmative confirmation');
      const p=state.candidates.find(c=>c.id===id);
      state.rows.push({id:'retreat_'+id,person:p,stage:'ordained',points:0,cleansed:false,lastChantDay:null,lastTeachDay:null,
        history:[{day:e.state.day,text:'已登记出家，旧经历留存。'}]});
      state.candidates=state.candidates.filter(c=>c.id!==id);
      state.calls.push(['enter',id]);return response('已安排出家');
     },
     practice:(e,id,kind)=>{
      const row=state.rows.find(r=>r.id===id);
      row[kind==='chant'?'lastChantDay':'lastTeachDay']=e.state.day;
      row.points+=kind==='chant'?10:20;
      state.calls.push([kind,id]);return response(kind==='chant'?'念经完成':'讲道完成');
     },
     milestone:(e,id,kind,opts)=>{
      if(!opts?.confirmed)throw Error('Expected affirmative confirmation');
      const row=state.rows.find(r=>r.id===id);
      if(kind==='cleanse')row.cleansed=true;
      if(kind==='return')row.stage='returned';
      if(kind==='rebirth')row.stage='reborn';
      state.calls.push([kind,id]);return response('里程碑已办理');
     }
    };
    const render=ui.renderManage.bind(ui);
    ui.renderManage=()=>ui.manageSubTab==='monastic'?
      ui.renderMonasticLedger(document.getElementById('pane-manage'),''):render();
    ui.manageSubTab='monastic';ui.renderManage();
    return {first:people[0].id,second:people[1].id,names};
   });
   const desk=page.locator('#monasticDesk'),search=desk.locator('#monasticSearch'),select=desk.locator('#monasticCandidate');
   assert.equal(await desk.locator('#monasticEnter').isDisabled(),true);
   await search.fill(suite.names[0]);
   assert.equal(await select.locator('option').count(),2);
   await select.selectOption(suite.first);
   assert.equal(await desk.locator('#monasticCandidatePreview img').count(),1);
   await desk.locator('#monasticEnter').click();
   const modal=page.locator('#modalOverlay');
   assert.match(await modal.innerText(),/结束婚姻/);
   assert.equal(await modal.getAttribute('aria-labelledby'),'monasticDialogTitle');
   assert.equal(await page.evaluate(()=>testMonastic.calls.length),0);
   await modal.locator('#monasticDialogBack').click();
   await modal.waitFor({state:'hidden'});
   assert.equal(await desk.locator('#monasticEnter').evaluate(e=>document.activeElement===e),true);
   assert.equal(await page.evaluate(()=>testMonastic.calls.length),0);
   await desk.locator('#monasticEnter').click();
   await modal.locator('#monasticConfirm').click();
   const row=desk.locator('[data-monastic-row]').first();
   const action=key=>row.locator('[data-monastic-action="'+key+'"]');
   assert.equal(await row.locator('img').count(),1);
   assert.equal(await action('cleanse').isDisabled(),true);
   assert.equal(await action('return').isDisabled(),true);
   assert.equal(await action('rebirth').isDisabled(),true);
   await action('chant').click();
   assert.equal(await action('chant').isEnabled(),true);
   assert.equal(await action('chant').evaluate(e=>document.activeElement===e),true);
   await action('chant').click();
   assert.equal(await action('teach').isDisabled(),false);
   await action('teach').click();
   assert.equal(await action('teach').isEnabled(),true);
   await action('teach').click();
   assert.match(await row.innerText(),/60 禅点/);
   await action('details').locator('strong').click();
   assert.match(await modal.innerText(),/只读/);
   assert.match(await modal.innerText(),/旧经历留存/);
   assert.equal(await modal.locator('#btnSavePortraitStyle').count(),0);
   await page.keyboard.press('Escape');
   await modal.waitFor({state:'hidden'});
   assert.equal(await action('details').evaluate(e=>document.activeElement===e),true);

   await page.evaluate(()=>{testMonastic.rows[0].points=500;GameUI.renderManage();});
   assert.equal(await action('cleanse').isEnabled(),true);
   assert.equal(await action('return').isEnabled(),true);
   assert.equal(await action('rebirth').isEnabled(),false);
   await action('cleanse').click();
   assert.match(await modal.innerText(),/只可执行一次/);
   await modal.locator('#monasticConfirm').click();
   assert.equal(await action('cleanse').isDisabled(),true);
   await action('return').click();
   assert.match(await modal.innerText(),/单身会员池/);
   await modal.locator('#monasticDialogBack').click();
   assert.equal(await page.evaluate(()=>testMonastic.calls.filter(r=>r[0]==='return').length),0);
   await page.evaluate(()=>{testMonastic.rows[0].points=1000;GameUI.renderManage();});
   await action('rebirth').click();
   assert.match(await modal.innerText(),/新身份.*子女/);
   await modal.locator('#monasticConfirm').click();
   assert.match(await row.innerText(),/已重生/);
   assert.equal(await action('chant').count(),0);
   assert.equal(await desk.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'avatars, filter, confirmations/cancellation, same-day repeated practice and focus, read-only archive and milestone thresholds');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
