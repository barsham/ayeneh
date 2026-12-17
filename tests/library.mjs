import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {tabs,tests,gradeShort} from '../lib/collection.ts';
import {participant,validDate,visitorIP} from '../lib/participant.ts';
import {saveShort,readReport,exportShort} from '../lib/library-store.ts';
import {save} from '../lib/save.ts';
import {saveStoryResult} from '../lib/story-links.ts';
import {handleResultsMcp} from '../lib/results-mcp.ts';
const key='cd'.repeat(32);
const headers=new Headers({'cf-connecting-ip':'203.0.113.9'});
const p={name:'نمونه',year:1370,month:7,calendar:'persian',consent:true};
const info=participant(p,headers);
test('participant consent, valid calendar bounds, no spoofed body or forwarding data',()=>{
 assert.equal(participant({...p,consent:false},headers),null);
 assert.equal(validDate({...p,year:1990,calendar:'gregory'}),true);
 for(const change of [{year:3000},{month:0},{month:13},{calendar:'invalid'}])assert.equal(validDate({...p,...change}),false);
 assert.equal(JSON.parse(info).ip_address,'203.0.113.9');
 assert.equal(visitorIP(new Headers({'x-forwarded-for':'203.0.113.10'})),null);
 for(const addr of ['2a06:98c0:3600::103','bad','127.0.0.1','1.2.3.400'])assert.equal(visitorIP(new Headers({'cf-connecting-ip':addr})),null);
});
test('17 different question sets, 18 unique new tabs and valid scales',()=>{
 assert.equal(new Set(tests.flatMap(t=>t.questions)).size,102);
 assert.equal(new Set(tabs).size,18);
 for(const t of tests){
  assert.equal(t.questions.length,6);assert.equal(t.tips.length,2);
  assert.deepEqual(gradeShort(t.id,[1,5,1,5,1,5]).scores,[3,15]);
  assert.equal(gradeShort(t.id,Array(6).fill(6)),null);
 }
});
test('migrations, private sync and anonymous reports for all tests',async()=>{
 const sql=new DatabaseSync(':memory:');
 for(const file of readdirSync('drizzle').filter(s=>s.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+file,'utf8'));
 const db={prepare:q=>({bind:(...v)=>({all:()=>({success:true,results:sql.prepare(q).all(...v)}),run:()=>({success:true,meta:sql.prepare(q).run(...v)}),first:()=>sql.prepare(q).get(...v)})})};
 const time='2026-12-17 10:11:12';
 assert.ok(await save(db,'01'.repeat(16),time,p.name,Array(12).fill(18),Array(72).fill(3),info));
 assert.ok(await saveStoryResult(db,'02'.repeat(16),time,p.name,Array(12).fill(0),info));
 const ids=['spectrum',...tests.map(t=>t.id)];
 for(const [i,test] of ids.entries()){
 const data=[db,i.toString(16).padStart(32,'0'),time,p.name,info,test,i?Array(6).fill(4):Array(12).fill(-1)];
 assert.ok(await saveShort(...data));assert.ok(await saveShort(...data));
 }
 const page=await exportShort(db,0,3,key);assert.equal(page.next_cursor,3);
 assert.equal((await exportShort(db,3,25,key)).rows.length,15);
 for(const name of ['read_ayeneh_submissions','read_ayeneh_story_submissions','read_ayeneh_collection_submissions']){
 const call=async auth=>handleResultsMcp(new Request('https://example.test/mcp',{method:'POST',headers:{'content-type':'application/json',...(auth?{'oai-authenticated-user-id':'owner','oai-authenticated-user-email':'test@example.test'}:{})},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:{cursor:0}}})}),{DB:db,RESULTS_OWNER_EMAIL:'test@example.test',RESULT_LINK_SIGNING_KEY:key});
 assert.equal((await call(false)).status,403);
 const {rows}= (await (await call(true)).json()).result.structuredContent;
 assert.equal(rows.length,name.includes('collection')?18:1);
 for(const [i,r] of rows.entries()){
 assert.equal(r.birth_year,1370);assert.equal(r.ip_address,'203.0.113.9');
 if(!r.tab)continue;
 assert.equal(r.tab,tabs[i]);const token=r.result_url.split('/').pop();
 assert.deepEqual(await readReport(db,token,key),{id:ids[i],scores:r.scores});
 assert.equal(await readReport(db,token,'aa'.repeat(32)),null);
 }
 }
 sql.close();
});
