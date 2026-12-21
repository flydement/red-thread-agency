'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const local=file=>path.join(__dirname,'..',file);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height}});
      await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}#modalSheet{width:min(96vw,50rem);margin:auto;height:76vh;overflow:auto}.m344-purchase-dialog{max-width:min(32rem,95vw)}button{min-height:44px}</style><div id="modalOverlay"><div id="modalSheet"></div></div>');
      for(const css of ['styles-n2.css','styles-m3109-life-plan.css'])await page.addStyleTag({path:local(css)});
      for(const script of ['sceneArt','familyLife','profileActivityStats','spouseIntimacy','m3Body','privateHistory','m3117ArchiveReset','m386ExperienceDetails','m3Experience','m3115IntimacyQuality','m3StreetPlay','n2Relations','n2Street'])
        await page.addScriptTag({path:local('js/'+script+'.js')});
      await page.evaluate(()=>{
        const a={id:'a',age:28,name:'林晴',gender:'F',district:'东门老街',intimacyConfirmed:true,sexualHistoryLocked:true,
          intimacyStatus:'experienced',isPregnant:true,bodyFeastCount:7,fiftyShadesCount:2,sellBodyCount:92,hotelCount:12,
          preferNoIntimacyExperience:true,job:'店员',charm:78,appeal:65,flirt:34,occupationHistory:['保留职业'],childrenCount:1};
        const b={id:'b',age:29,name:'陆风',gender:'M',district:'东门老街',intimacyConfirmed:true,sexualHistoryLocked:true,intimacyStatus:'experienced'};
        const copy={...a};
        const t={id:'t',participantIds:['a','b'],intimateCount:8,count:12,chatCount:9,giftCount:1,discovered:true};
        const neighbor={id:'n',participantIds:['a','b'],safeCount:4,deepCount:7,ordinaryCount:8};
        const marriage={id:'m',male:b,female:copy,satisfaction:83,spouseIntimacyCount:11,children:[{id:'child',nickname:'小满',householdParentIds:['a','b']}]};
        const stale={...a};
        const p={personalBalance:150000000,hotelCount:12,bodyFeastCount:7,sellBodyCount:92,fiftyShadesCount:2,
          preferred3111:['oral'],bodyCare:{baseScore:630,wearAtRestore115:'10',equipped:{}},
          streetPlay348:{counts:{park:{social:3,duo:3,group:1}},recent:[
            {kind:'duo',scene:'park',label:'旧私密活动',people:2,day:7},{kind:'social',scene:'park',label:'保留的普通活动',people:2,day:7}]},
          jobRewardHistory:[{claimed:true,amount:180}], sexKeyPurchasedForTraining:true};
        const q={personalBalance:5000};const profiles={'p:a':p,'p:b':q};
        const state={day:7,period:0,money:999000000,currentScene:'park',countyV28:{adults:true},members:[a],marriages:[marriage, {id:'arch',archived:true,female:stale}],
          friends:[{id:'f',male:b,female:copy}],n2:{actorId:'a',profiles},privateCompanionThreads:[t],neighborAffairs:[neighbor],
          relationshipDisclosures:[{kind:'neighbor',actorId:'a',partnerId:'b',incident:'old'}],
          n2ThirdPartyCounts:{a:7,b:7},anonymousCounts:{a:9,b:9},spouseIntimacyCounts:{a:11,b:11},
          m36Experience:{'p:a':{count:'120',actual335:'80',rankEvents335:'80',shared335:{'p:b':'10'},unprotected343:'11',
            details386:{acts:{oral:'100'},shared:{'p:b':'10'},covered:'80',fifties:'2',feasts:'7',sources:{outside:'7'}},
            quality115:{sum:'650',bins:['0','0','10','0']},bodyWear115:'40',trainingPoints:'50',trainingCourses:'1',
            trainingCourse:{points:10,due:9},accepted386:['oral'],contestCount:2,playCount:'40',countedContest346:'2',
            disclosed335:{'p:b':'1'},hotelMail:{day:7,periods:{}}},
            'p:b':{count:'95',actual335:'21',shared335:{'p:a':'10'},rankEvents335:'21',details386:{acts:{oral:'20'},covered:'21'}}},
          n2Conversation:{requests:[{id:'pending',kind:'experience',senderId:'a',recipientId:'b',status:'pending',
            experienceDraft:{covered:'50',unprotectedCovered:'5',snapshot:[]}},
            {id:'past',kind:'experience',senderId:'a',recipientId:'b',status:'accepted',snapshot:[{value:34}]},
            {id:'other',kind:'preference',senderId:'b',recipientId:'a',status:'pending'}]},
          achievements:[{id:'prize'}]};
        let active=a;
        window.setActive=id=>{active=id==='a'?a:b;};
        window.GameEngine={state,isMarriageArchived:m=>Boolean(m?.archived)};
        window.GAME_CONFIG={MAIN_TRAITS:{},SCENES:{park:{district:'东门老街'},market:{district:'沿江绿道'}}};
        window.CountyChronicle={data:()=>state.countyV28};
        window.N2={actor:()=>active,selectedId:()=>active.id,profile:id=>profiles['p:'+id],lookup:id=>id==='a'?a:b,
          playable:x=>Boolean(x?.id),walletMode:()=>'shared',walletLabel:()=>'共用钱包',energyText:()=>100,effectiveStat:(id,k)=>(id==='a'?a:b)[k]||50,
          balance:(id,source)=>source==='personal'?profiles['p:'+id].personalBalance:state.money,
          pay(amount,id,{source}){if(source!=='personal'||profiles['p:'+id].personalBalance<amount)return false;profiles['p:'+id].personalBalance-=amount;return true;},
          save:()=>{window.writes++;return !window.failSave;}};
        window.ui={openModal(s){document.getElementById('modalSheet').innerHTML=s;},escapeAttr:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),renderAll(){}};
        window.countsFor=id=>Object.fromEntries(ProfileActivityStats.forPerson(GameEngine,id).flatMap(x=>x.items.map(v=>[v.id,v.count])));
        Object.assign(window,{writes:0,t,neighbor,a,b,marriage,p,stale,originalBody:M3Body.score('a')});
        window.original=JSON.stringify(state);
        N2Street.open(ui);
      });
      await page.locator('.n2-storefront[data-n2-street=archive]').click();
      const entry=page.getByRole('button',{name:/查看办理详情/});
      await entry.click();
      const dialog=page.getByRole('dialog');
      const submit=dialog.getByRole('button',{name:'确认支付并清零'});
      assert.match(await dialog.innerText(),/伴侣、家庭和人际关系均保留/);
      assert.equal(await submit.isDisabled(),true);
      await dialog.getByRole('button',{name:'取消'}).click();
      assert.equal(await page.evaluate(()=>JSON.stringify(GameEngine.state)===original),true);
      await entry.click();
      await dialog.locator('input').fill('销声匿迹');
      await page.evaluate(()=>window.failSave=true);
      await submit.click();
      assert.match(await dialog.getByRole('status').innerText(),/未写入/);
      assert.equal(await page.evaluate(()=>JSON.stringify(GameEngine.state)===original),true);
      await page.evaluate(()=>window.failSave=false);
      await submit.click();
      assert.equal(await dialog.count(),0);
      assert.match(await page.locator('#n2StreetFeedback').innerText(),/统计清零.*关系均保留/);
      const out=await page.evaluate(()=>{
        const e=GameEngine,id='a',s=e.state,b='p:b',hist=countsFor(id),other=countsFor('b');
        const totals=M3Experience.summary(e,id),skills=M3Experience.trainingStats(e,id),quality=M3115IntimacyQuality.totals(e,id);
        return {status:PrivateHistory.status(a,e),staleStatus:PrivateHistory.status(stale,e),locked:PrivateHistory.isLocked(a,e),
          assets:[p.personalBalance,s.money],history:[String(totals.total),quality.mean],skills:[String(skills.points),String(skills.courses)],
          ownership:[a.job,a.childrenCount,a.isPregnant,a.preferNoIntimacyExperience,marriage.children[0].nickname,marriage.satisfaction,marriage.spouseIntimacyCount,t.intimateCount,neighbor.deepCount,s.relationshipDisclosures.length],
          preserves:[s.achievements[0].id,p.jobRewardHistory[0].claimed,p.preferred3111[0],s.m36Experience['p:a'].accepted386[0],s.m36Experience['p:a'].bodyWear115,s.m36Experience[b].shared335['p:a']],
          body:[M3Body.score(id),originalBody],counts:[hist,other],sport:[M3StreetPlay.counts(id).park,M3StreetPlay.counts('b').park,
            M3StreetPlay.profileMarkup(ui,id)],
          letters:s.n2Conversation.requests.map(r=>[r.id,r.status,Boolean(r.experienceDraft)])};
      });
      assert.deepEqual(out.assets,[50000000,999000000]);assert.equal(out.status,'none');assert.equal(out.staleStatus,'none');assert.equal(out.locked,false);
      assert.deepEqual(out.history,['0',null]);assert.deepEqual(out.skills,['50','1']);assert.equal(out.body[0],out.body[1]);
      assert.deepEqual(out.ownership,['店员',1,true,true,'小满',83,11,8,7,1]);
      assert.deepEqual(out.preserves,['prize',true,'oral','oral','40','10']);
      for(const stat of ['spouse-intimacy','anonymous','companion-intimate','neighbor-safe','neighbor-deep','outside-interactions','hotel-count','body-feast','sell-body','fifty-shades'])
        assert.equal(out.counts[0][stat]||0,0,stat);
      assert.equal(out.counts[1]['spouse-intimacy'],11);assert.equal(out.counts[1]['companion-intimate'],8);
      assert.deepEqual(out.sport[0],{social:3,duo:0,group:0});
      assert.match(out.sport[2],/保留的普通活动/);assert.doesNotMatch(out.sport[2],/旧私密活动/);
      assert.deepEqual(out.letters,[['pending','expired',false],['past','accepted',false],['other','pending',false]]);
      const fresh=await page.evaluate(()=>{
        const e=GameEngine,people=[a,b];
        M386ExperienceDetails.withTypes(e,people,['oral'],()=>PrivateHistory.recordMany(e,people,{activity:'outside'}));
        t.intimateCount++;neighbor.deepCount++;e.state.spouseIntimacyCounts.a++;
        const quality=M3115IntimacyQuality.totals(e,'a'),stats=countsFor('a');
        return {count:String(M3Experience.summary(e,'a').total),acts:e.state.m36Experience['p:a'].details386.acts.oral,
          status:PrivateHistory.status(a,e),qual:[String(quality.size),quality.mean],counts:[stats['companion-intimate'],stats['neighbor-deep'],stats['spouse-intimacy'],stats['outside-interactions']],
          body:M3Body.score('a'),writes,companion:t.intimateCount};
      });
      assert.equal(fresh.count,'1');assert.equal(fresh.acts,'1');assert.equal(fresh.status,'experienced');
      assert.equal(fresh.qual[0],'1');assert(fresh.qual[1]>0);assert.equal(fresh.body,out.body[0]-1);
      assert.deepEqual(fresh.counts,[1,1,1,1]);assert.equal(fresh.companion,9);assert.equal(fresh.writes,2);
      assert.equal(await entry.isDisabled(),true);
      await page.close();console.log('PASS',width,height);
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
