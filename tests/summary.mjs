import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summaryUrl,readSummary} from '../lib/summary.ts';
import {createResultUrl,readSharedResult} from '../lib/result-links.ts';
import {createStoryUrl,verifyStoryToken} from '../lib/story-links.ts';
import {columns} from '../lib/save.ts';
import {spectrum} from '../lib/spectrum.ts';
const key='63'.repeat(32), id='ab'.repeat(16);
for(const kind of ['quiz','story'])test(kind+' summaries contain only totals and are separate from detailed links',async()=>{
 const full=await (kind==='story'?createStoryUrl:createResultUrl)(id,key);
 const token=(await summaryUrl(kind,full,key)).split('/').pop();
 let active=true;
 const db={prepare(q){
  assert.doesNotMatch(q,/display_name|melbourne_time|answers_json/i);
  return {bind(value){assert.equal(value,id);return {async first(){return active?{choices_json:JSON.stringify(Array(12).fill(0)),...Object.fromEntries(columns.map(c=>[c,18]))}:null}}}}
 }};
 const result=await readSummary(db,token,key);
 assert.deepEqual(Object.keys(result),['kind','scores']);
 assert.equal(result.kind,kind);
 assert.equal(result.scores.reduce((a,b)=>a+b),kind==='story'?12:216);
 assert.equal(await verifyStoryToken(token,key),null);
 assert.equal(await readSharedResult(db,token,key),null);
 assert.equal(await readSummary(db,full.split('/').pop(),key),null);
 assert.equal(await readSummary(db,token,'aa'.repeat(32)),null);
 assert.equal(await readSummary(db,(token[0]==='A'?'B':'A')+token.slice(1),key),null);
 active=false;
 assert.equal(await readSummary(db,token,key),null);
});
test('independent preference axes, midpoints and incomplete responses',()=>{
 for(const [n,code] of [[-2,'ESTJ'],[0,'XXXX'],[2,'INFP']]){
 const r=spectrum(Array(12).fill(n)); assert.equal(r.map(v=>v.letter).join(''),code);assert.ok(r.every(v=>v.position===50+25*n))}
 assert.equal(spectrum([-2,0,2,1,1,0,-1,0,0,2,1,0]).map(v=>v.letter).join(''),'XNTP');
 for(const invalid of [[],Array(12).fill(null),Array(12).fill(3),Array(12)])assert.equal(spectrum(invalid),null)
});
