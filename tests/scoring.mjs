import { test } from "node:test";
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { grade, cleanName, melbourneTime } from '../lib/test.ts';
import { save } from '../lib/save.ts';
const questions=JSON.parse(readFileSync('lib/statements.json'));
test("all groups in the printed key and every individual change",()=>{
 assert.equal(new Set(questions).size,72);
 for(let n=1;n<=5;n++)assert.deepEqual(grade(Array(72).fill(n)),Array(12).fill(6*n));
 for(let j=0;j<72;j++){
   const v=Array(72).fill(1);v[j]=5;
   const s=grade(v);
   for(let c=0;c<12;c++){
     const first=18*Math.floor(c/3)+c%3;
     assert.equal(s[c],[0,3,6,9,12,15].includes(j-first)?10:6);
   }
 }
 for(const bad of [null,{},'1',[],[2],Array(72),Array(71).fill(3),Array(73).fill(3),...[0,6,3.4,null,true,'2'].map(x=>Array(72).fill(x))])assert.equal(grade(bad),null);
});
test('name and local time',()=>{
 for(const text of ['  ','=bob','+jo','@alert','<img>', 'a\nb','-',String.fromCharCode(0x200c),'آ'.repeat(81)])assert.equal(cleanName(text),'');
 for(const text of ["O’Connor",'مریم','علی‌رضا','山田','Ana María','Lee-Anne'])assert.equal(cleanName('  '+text+'  '),text);
 assert.equal(melbourneTime(new Date('2026-12-13T14:15Z')),'2026-12-14 01:15:00');
 assert.equal(melbourneTime(new Date('2026-06-13T14:15Z')),'2026-06-14 00:15:00');
});
test("database stores answers and totals, and retries cannot duplicate or overwrite a result",async()=>{
 const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('drizzle/0000_results.sql','utf8'));
 sql.exec(readFileSync('drizzle/0001_answers.sql','utf8'));
 const answers=Array.from({length:72},(_,i)=>1+i%5);
 const db={prepare:q=>({bind:(...v)=>({run:()=>({success:true,meta:sql.prepare(q).run(...v)}),first:()=>sql.prepare(q).get(...v)})})};
 const scores=Array.from({length:12},(_,i)=>18+i);
 const send=(id,name)=>save(db,id,'2026-03-22 10:05:00',name,scores,answers);
 assert.equal(await send('x','علی'),true);
 assert.equal(await send('x','علی'),true);
 assert.equal(await send('x','نازنین'),false);
 assert.equal(await send('y','علی'),true);
 const rows=sql.prepare('SELECT * FROM results').all();
 assert.equal(rows.length,2); assert.deepEqual(Object.values(rows[0]),['x','2026-03-22 10:05:00','علی',...scores,JSON.stringify(answers)]);
});
