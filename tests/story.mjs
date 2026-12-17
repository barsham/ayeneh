import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { questions, countThemes, validStoryAnswers, leadingThemes, safeStoryName } from '../lib/story.ts';
import { createStoryUrl, verifyStoryToken, readStoryResult, saveStoryResult } from '../lib/story-links.ts';
import { createResultUrl } from '../lib/result-links.ts';
import { handleResultsMcp } from '../lib/results-mcp.ts';
const secret='87'.repeat(32),id='00ab'.repeat(8);
const answers=Array.from({length:12},(_,i)=>i%4);
const token=url=>new URL(url).pathname.split('/').at(-1);
function fixture(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../drizzle/0002_story_results.sql',import.meta.url),'utf8'));
 let reads=0;
 const db={prepare(q){reads++;return {bind(...args){return {async first(){return sql.prepare(q).get(...args)??null},async all(){return {success:true,results:sql.prepare(q).all(...args)}},async run(){return {success:true,meta:{changes:Number(sql.prepare(q).run(...args).changes)}}}}}}}};
 return {db,sql,reads:()=>reads}
}
test('all themes have equal opportunity and every valid result sums to twelve',()=>{
 const options=Array(6).fill(0);
 questions.forEach(q=>{assert.equal(q.choices.length,4);assert.equal(new Set(q.choices.map(c=>c.theme)).size,4);q.choices.forEach(c=>options[c.theme]++)});
 assert.deepEqual(options,[8,8,8,8,8,8]);
 assert.equal(countThemes(answers).reduce((a,b)=>a+b),12);
 assert.deepEqual(leadingThemes([2,2,1,0,4,3]),[4]);
 assert.deepEqual(leadingThemes([3,3,1,2,1,2]),[0,1]);
 for(const v of [null,[],Array(11).fill(0),Array(12).fill(4),Array(12).fill('1'),Array(12).fill(-1),Array(12).fill(1.5)])assert.equal(validStoryAnswers(v),false);
 assert.equal(safeStoryName(''), '');
 assert.equal(safeStoryName('مسافر'), 'مسافر');
 assert.equal(safeStoryName('<script>'),null);
});
test('independent links and verified lookup, idempotence, and no user free text',async()=>{
 const {db,sql,reads}=fixture();
 try{
  assert(await saveStoryResult(db,id,'2026-01-01 00:00:00','مسافر',answers));
  assert(await saveStoryResult(db,id,'2026-01-01 01:00:00','مسافر',answers));
  assert.equal(await saveStoryResult(db,id,'2026-01-01 01:00:00','دیگر',answers),false);
  assert.equal(sql.prepare('SELECT count(*) AS count FROM story_results').get().count,1);
  const url=await createStoryUrl(id,secret);
  assert.notEqual(token(url),token(await createResultUrl(id,secret)));
  assert.equal(await verifyStoryToken(token(url),secret),id);
  assert.equal(await verifyStoryToken(token(await createResultUrl(id,secret)),secret),null);
  assert.equal(await verifyStoryToken(token(url),'42'.repeat(32)),null);
  const before=reads();
  assert.equal(await readStoryResult(db,'invalid',secret),null);assert.equal(reads(),before);
  assert.deepEqual(await readStoryResult(db,token(url),secret),{name:'مسافر',date:'2026-01-01 00:00:00',answers,counts:countThemes(answers)});
  const columns=sql.prepare('PRAGMA table_info(story_results)').all().map(r=>r.name);
  assert.deepEqual(columns,['submission_id','melbourne_time','display_name','choices_json','version']);
 }finally{sql.close()}
});
test('story export requires owner and returns only opt-in structured data',async()=>{
 const {db,sql,reads}=fixture();
 try{
  await saveStoryResult(db,id,'2026-01-01 00:00:00','',answers);
  sql.exec('ALTER TABLE story_results ADD COLUMN participant_json TEXT');
  const runtime={DB:db,RESULT_LINK_SIGNING_KEY:secret,RESULTS_OWNER_EMAIL:'owner@example.test'};
  const body={jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'read_ayeneh_story_submissions',arguments:{cursor:0,limit:1}}};
  const call=headers=>handleResultsMcp(new Request('https://example.test/mcp',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}),runtime);
  const before=reads();
  assert.equal((await call({})).status,403);
  assert.equal(reads(),before);
  const result=await (await call({'oai-authenticated-user-id':'test','oai-authenticated-user-email':'owner@example.test'})).json();
  assert.deepEqual(result.result.structuredContent,{rows:[{submission_id:id,melbourne_time:'2026-01-01 00:00:00',display_name:'',answers,theme_counts:countThemes(answers),result_url:await createStoryUrl(id,secret)}],next_cursor:null});
 }finally{sql.close()}
});
