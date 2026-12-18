'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const oldCounty = {inbox:[{id:'county_1',eventId:'first_private_choice',pairId:'dating_1'}],history:[{title:'两个人的私密决定'}]};
const oldAnon = [{id:'anon_1',participantIds:['A','B']}];
let saved;
const eng = {
  state:{day:17,countyV28:structuredClone(oldCounty),anonymousLedger:structuredClone(oldAnon)},
  saves:0,
  saveGame() { this.saves++; saved = structuredClone(this.state); }
};
const eligible = new Set(['A','B','C']);
const refused = new Set();
let calls = 0;
let closeEnough = true;
const window = {PrivateCompanion:{
  snapshot(e,sender) {
    return {people:[...eligible].filter(person => eligible.has(sender) && person !== sender).map(id => ({id})),
      threads:e.state.privateCompanionThreads||[]};
  },
  eligibility() { return closeEnough ? {ok:true} : {ok:false,reason:'两人的关系尚未达到私密沟通条件。'}; },
  start(e,sender,recipient,opts) {
    calls++;
    const svc = window.PrivateCompanionLetters;
    if (opts.source !== 'letter' || !svc.authorizes(e,opts.letterId,sender,recipient)) return {ok:false,msg:'Forbidden'};
    assert.equal(svc.authorizes(e,opts.letterId,sender,recipient),false,'grant is single-use');
    if (!closeEnough) return {ok:false,msg:'两人的关系尚未达到私密沟通条件。'};
    if (!eligible.has(sender) || !eligible.has(recipient) || refused.has(sender) || refused.has(recipient))
      return {ok:false,msg:'One person does not agree'};
    const threads = e.state.privateCompanionThreads ||= [];
    const id = 'thread_'+(threads.length+1);
    threads.push({id,participantIds:[sender,recipient]});
    e.saveGame();
    return {ok:true,msg:'Started',id};
  }
}};
const load = () => vm.runInNewContext(
  fs.readFileSync(path.join(__dirname,'../js/privateCompanionLetters.js'),'utf8'), {window});
load();
let letters = window.PrivateCompanionLetters;
assert.equal(letters.list(eng).length,0);
assert.equal(Object.hasOwn(eng.state,'privateCompanionLetters'),false);
assert.equal(eng.saves,0);
assert.equal(letters.offer(eng,'A','A').ok,false);
assert.equal(letters.offer(eng,'A','minor').ok,false);
closeEnough=false;
assert.match(letters.offer(eng,'A','B').msg,/尚未达到/);
closeEnough=true;
const invite = letters.offer(eng,'A','B');
assert.equal(invite.ok,true);
assert.equal(calls,0);
assert.equal(eng.saves,1);
assert.equal(eng.state.privateCompanionThreads,undefined);
assert.equal(letters.offer(eng,'A','B').ok,false);
assert.equal(letters.offer(eng,'B','A').ok,false);
assert.equal(window.PrivateCompanion.start(eng,'A','B',{source:'letter',letterId:invite.letter.id}).ok,false);
assert.equal(letters.accept(eng,invite.letter.id,'A').ok,false);
assert.equal(letters.decline(eng,invite.letter.id,'C').ok,false);
const listed = letters.list(eng,{personId:'B'})[0];
listed.status='accepted';
assert.equal(letters.list(eng,{personId:'C'}).length,0);
assert.equal(letters.list(eng)[0].status,'pending');

// Reload the pending mail before accepting; taking no action never creates a thread.
eng.state = structuredClone(saved);
load(); letters = window.PrivateCompanionLetters;
assert.equal(letters.list(eng)[0].recipientId,'B');
closeEnough=false;
assert.match(letters.accept(eng,invite.letter.id,'B').msg,/尚未达到/);
assert.equal(letters.list(eng)[0].status,'pending');
closeEnough=true;
refused.add('B');
assert.equal(letters.accept(eng,invite.letter.id,'B').ok,false);
assert.equal(letters.list(eng)[0].status,'pending');
assert.equal(eng.saves,1);
assert.equal(eng.state.privateCompanionThreads,undefined);
refused.delete('B');
eng.state.day=18;
const accepted=letters.accept(eng,invite.letter.id,'B');
assert.equal(accepted.ok,true);
assert.equal(accepted.id,'thread_1');
assert.equal(accepted.letter.status,'accepted');
assert.equal(accepted.letter.resolvedDay,18);
assert.equal(saved.privateCompanionLetters[0].status,'accepted');
assert.equal(saved.privateCompanionThreads.length,1);
assert.equal(eng.saves,2,'thread+acceptance are saved together by the core');
assert.equal(letters.accept(eng,invite.letter.id,'B').ok,false);
assert.equal(letters.decline(eng,invite.letter.id,'B').ok,false);
assert.equal(letters.offer(eng,'B','A').ok,false);

const second=letters.offer(eng,'C','B').letter;
assert.notEqual(second.id,invite.letter.id);
assert.equal(letters.decline(eng,second.id,'B').ok,true);
assert.equal(letters.list(eng).length,0);
assert.equal(letters.list(eng,{status:'all'}).length,2);
assert.equal(letters.list(eng,{status:'declined'})[0].id,second.id);
assert.equal(letters.list(eng,{status:'accepted'})[0].id,invite.letter.id);
assert.equal(letters.accept(eng,second.id,'B').ok,false);
eng.state=structuredClone(saved);
load(); letters=window.PrivateCompanionLetters;
assert.equal(letters.list(eng,{status:'accepted'}).length,1);
assert.equal(letters.list(eng,{status:'declined'}).length,1);
assert.deepEqual(eng.state.countyV28,oldCounty,'legacy storyline inbox and history are untouched');
assert.deepEqual(eng.state.anonymousLedger,oldAnon,'anonymous history is untouched');
assert.equal(eng.state.privateCompanionThreads.length,1);
console.log('Private companion letters: pending only, exact recipient, replay prevention, permission gate, acceptance/decline, legacy County/anonymous isolation, reload PASS');
