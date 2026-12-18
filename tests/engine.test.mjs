import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateScenario,initialState,commit,evaluate,badges,outcome,artifactBody} from '../dist/engine.js';
const s=validateScenario(JSON.parse(await readFile(new URL('../dist/scenario.json',import.meta.url),'utf8')));
const best=['investigate','practical','needs','specific',['start','parts','monitor','economics'],'chase','proportionate',['r2','r3'],Object.fromEntries(s.stages[8].issues.map(i=>[i.id,i.ifFlag?'Challenge':i.answer])),s.modelNote];
const run=answers=>answers.reduce((state,a)=>commit(s,state,a),initialState(s));
test('Reference route completes 10 decisions at day 27 and 450 XP',()=>{const st=run(best);assert.equal(st.complete,true);assert.equal(st.history.length,10);assert.equal(st.day,27);assert.equal(st.day*s.dailyRate+390,8355);assert.equal(st.xp,450);assert.equal(badges(st).filter(b=>b.earned).length,5);assert.equal(outcome(st).title,'A defensible negotiation');assert.throws(()=>commit(s,st,'investigate'));});
test('Seven-day diary delay adds exactly £2,065 and persists through replay',()=>{const answers=structuredClone(best);answers[5]='week';const st=run(answers);assert.equal(st.day,34);assert.equal(st.history[5].extraDays*s.dailyRate,2065);const replay=run(JSON.parse(JSON.stringify(st.history)).map(h=>h.answer));assert.deepEqual(replay,st);});
test('Unsupported and hostile actions lead to customer recovery outcome',()=>{const st=run(['refuse','none','reject','demand',['cutoff'],'cancel','irrelevant',['r1'],best[8],best[9]]);assert.equal(outcome(st).title,'Rebuild trust, then resolve');assert.ok(st.scores.every(n=>n>=0&&n<=100));assert.ok(st.day>27);});
test('An incomplete strategy creates a referral outcome without requiring customer harm',()=>{const a=structuredClone(best);a[8]=Object.fromEntries(s.stages[8].issues.map(i=>[i.id,'Challenge']));assert.equal(outcome(run(a)).title,'Evidence gap: refer and recover');});
test('Financial enquiry and intervention change the actual evidence',()=>{const f=s.artifacts.find(a=>a.id==='finance-result');assert.match(artifactBody(f,{flags:[],day:10,rate:295}),/incomplete/);assert.match(artifactBody(f,{flags:['finance'],day:10,rate:295}),/instant-access savings/);const offer=s.artifacts.find(a=>a.id==='offer-response');assert.match(artifactBody(offer,{flags:['intervention']}),/remains in credit hire/);});
test('Multiple selection does not reward select-everything or duplicates',()=>{let st=run(best.slice(0,4));const all=s.stages[4].options.map(o=>o.id);assert.equal(evaluate(s,st,all).quality,.5);assert.equal(evaluate(s,st,['start','start']).quality,.25);assert.throws(()=>evaluate(s,st,['unknown']));});
test('Invalid submission never mutates a claim',()=>{const st=initialState(s),before=structuredClone(st);assert.throws(()=>commit(s,st,null));assert.deepEqual(st,before);let note=run(best.slice(0,9));assert.throws(()=>commit(s,note,'short'));assert.throws(()=>commit(s,note,'word '.repeat(151)));});
test('Final note explicitly measures coverage, not legal correctness',()=>{const st=run(best);assert.equal(st.history.at(-1).coverage.length,7);assert.match(st.history.at(-1).feedback,/not an assessment/);});
test('Malformed scenario values and broken document references are rejected',()=>{for(const change of [x=>x.dailyRate=-5,x=>x.stages[0].docs=['missing'],x=>x.stages[0].options[0].score=[1],x=>x.stages[0].options[0].extraDays=-1,x=>x.artifacts[0].unlock=999]){const bad=structuredClone(s);change(bad);assert.throws(()=>validateScenario(bad));}});
test('All offered choice options and representative multi branches remain finite',()=>{for(let i=0;i<s.stages.length;i++){if(s.stages[i].type!=='choice')continue;for(const o of s.stages[i].options){const a=structuredClone(best);a[i]=o.id;const st=run(a);assert.ok(st.scores.every(Number.isFinite));assert.ok(Number.isFinite(st.xp));assert.equal(st.complete,true);}}});


test('Allocation depends on evidence and the note matters',()=>{
 const early=run(best.slice(0,9));assert.ok(early.scores.every(n=>n<100));assert.deepEqual(run(best).scores,[100,100,100,100,100]);
 const missing=best.slice(0,8);missing[6]='pay';
 assert.equal(evaluate(s,run(missing),{...best[8],finance:'Investigate'}).quality,1);
 assert.ok(evaluate(s,run(missing),best[8]).quality<1);
});
