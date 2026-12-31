const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
try{
for(const width of [320,360,390,430,844]){
const page=await browser.newPage({viewport:{width,height:width===844?390:850},hasTouch:true,isMobile:true});
page.on('dialog',d=>d.accept());const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
const issues=[];
const check=async(label,params)=>{const out=await page.evaluate(({label,params})=>{
 const screen=document.documentElement.clientWidth;
 const out=[];
 if (window.innerWidth!==screen||document.documentElement.scrollWidth>screen+2)
    out.push({label,screen,inner:window.innerWidth,scroll:document.documentElement.scrollWidth});
 for(const selector of params){
   const el=document.querySelector(selector);if(!el||!el.getClientRects().length)continue;
   const r=el.getBoundingClientRect();
   const cw=el.clientWidth,sw=el.scrollWidth;
   if(r.left< -1||r.right>screen+1||sw>cw+3)out.push({label,selector,x:Math.round(r.left),right:Math.round(r.right),cw,sw,scroll:getComputedStyle(el).overflowX});
 }
 return out;
 },{label,params});issues.push(...out);};
await check('map + matchboard',['.top-bar','.calendar-bar','.metrics-bar','.utility-nav','.world-toolbar','.world-footer','#pane-matchboard','.weekly-goal-strip','.cork-pair-grid','.date-planner-row']);
await page.locator('[data-tab=dossiers]').click();
await check('dossiers',['#pane-dossiers','.filter-bar-sticky','.scene-entities-grid','.dossier-row','.segmented-control']);
await page.locator('#pane-dossiers [data-profile-id]').first().click();
await page.locator('#portraitCloset summary').click();
await check('profile+closet',['#modalSheet','.profile-modal-head','.portrait-clothes','.portrait-clothes-grid','.profile-attr-grid']);
await page.keyboard.press('Escape');
await page.locator('#openCountyBtn').click();
await check('calendar',['#pane-manage','.manage-subtabs','#county-agenda','.county-week-grid','.county-draft','.county-grid','#county-collab']);
await page.locator('[data-county-program="park"]').click();
assert.match(await page.locator('.county-week-grid').innerText(),/江边散步/);
await page.locator('#countyCancel').click();
assert.equal(await page.locator('#countyCancel').count(),0);
await page.locator('#openInboxBtn').click();await check('inbox',['#pane-manage','#county-inbox','.county-quicknav']);
await page.locator('#openDebugBtn').click();
await check('direct sandbox',['#modalSheet','.sb-grid','.sb-section']);
const k='red_thread_agency_save_v1';
const before=await page.evaluate(k=>localStorage.getItem(k),k);
// Switching slots now keeps the sandbox sheet open; close it so the nav button is clickable again.
await page.evaluate(()=>{GameUI.handleSlotSwitch(GameEngine.enterSandbox('copy'));GameUI.closeModal();});
await page.locator('#openDebugBtn').click();
await check('sandbox',['#modalSheet','#practiceStorySection','#practiceOutsideSection','.outside-options']);
await page.evaluate(()=>{
 const e=GameEngine,c=CountyChronicle,h=HouseholdRelations;c.setAdults(e,true);
 if(!c.sandboxStory(e,'family').ok)throw Error('sandbox family');
 const m=e.state.marriages[0];
 for(const [lead,g] of [['male','M'],['female','F'],['female','M']])if(!h.inviteOpen(e,m.id,lead,g,{fixture:'all'}).ok)throw Error('sandbox invite');
 GameUI.closeModal();GameUI.setTab('marriages');
});
await check('five-adult family',['#pane-marriages','.rep-five-head','.marriage-sort-bar','.marriage-card-row','.marriage-card-head','.household-strip','.marriage-card-actions']);
const five=page.locator('[data-marriage-row] .household-strip .avatar-thumb');
assert.equal(await five.count(),5);
await page.locator('[data-toggle-rep5]').click();
await check('expanded reputation',['.rep-five-head','#repFiveDetails','.score-bars-grid']);
await page.locator('.outside-avatar').first().click();
await check('family consultation',['#modalSheet','.outside-modal-strip','.choice-stack']);
await page.keyboard.press('Escape');await page.locator('#openDebugBtn').click();await page.locator('#rtaPracticeExit').click();
assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),before);
assert.deepEqual(errors,[]);
assert.deepEqual(issues,[], `Unexpected responsive overflow at ${width}px`);
console.log('PASS',width,'map and matchboard, wardrobe, schedule and cancellation, inbox, five-person household, reputation, sandbox save isolation');
await page.close();
}
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
