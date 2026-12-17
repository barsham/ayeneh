import {gradeShort} from './collection.ts';
import {RESULT_ORIGIN} from './result-links.ts';
const parse=(hex:string)=>Uint8Array.from(hex.match(/../g)!,x=>parseInt(x,16));
const message=(id:string)=>new TextEncoder().encode('ayeneh-collection:v1:'+id);
async function key(secret?:string){
 if(!secret||!/^[a-f0-9]{64}$/.test(secret))throw Error('Unavailable');
 return crypto.subtle.importKey('raw',parse(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
export async function reportUrl(id:string,secret?:string){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Bad id');
 const sig=await crypto.subtle.sign('HMAC',await key(secret),message(id));
 return RESULT_ORIGIN+'/report/'+id+Array.from(new Uint8Array(sig),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function readReport(db:D1Database,token:string,secret?:string){
 if(!/^[a-f0-9]{96}$/.test(token))return null;
 const id=token.slice(0,32);
 if(!await crypto.subtle.verify('HMAC',await key(secret),parse(token.slice(32)),message(id)))return null;
 const row=await db.prepare('SELECT test_id,answers_json FROM collection_results WHERE version=1 AND submission_id=?').bind(id).first<{test_id:string;answers_json:string}>();
 if(!row)return null;
 const grade=gradeShort(row.test_id,JSON.parse(row.answers_json));
 return grade?{id:row.test_id,scores:grade.scores}:null;
}
export async function saveShort(db:D1Database,id:string,time:string,name:string,profile:string,test:string,answers:number[]){
 const raw=JSON.stringify(answers);
 const inserted=await db.prepare('INSERT INTO collection_results (submission_id,melbourne_time,display_name,participant_json,test_id,answers_json,version) VALUES (?,?,?,?,?,?,1) ON CONFLICT(submission_id) DO NOTHING').bind(id,time,name,profile,test,raw).run();
 if(!inserted.success)throw Error('Unavailable');
 return inserted.meta.changes===1||!!await db.prepare('SELECT 1 FROM collection_results WHERE submission_id=? AND display_name=? AND test_id=? AND answers_json=?').bind(id,name,test,raw).first();
}
export async function exportShort(db:D1Database,cursor:number,limit:number,secret?:string){
 const query=await db.prepare('SELECT rowid AS pos,submission_id,melbourne_time,display_name,participant_json,test_id,answers_json FROM collection_results WHERE rowid>? AND version=1 ORDER BY rowid LIMIT ?').bind(cursor,limit+1).all<{pos:number;submission_id:string;melbourne_time:string;display_name:string;participant_json:string;test_id:string;answers_json:string}>();
 if(!query.success)throw Error('Unavailable');
 const rows=await Promise.all(query.results.slice(0,limit).map(async r=>{
 const answers=JSON.parse(r.answers_json),result=gradeShort(r.test_id,answers);
 if(!result)throw Error('Invalid data');
 return {submission_id:r.submission_id,melbourne_time:r.melbourne_time,display_name:r.display_name,...JSON.parse(r.participant_json),test_id:r.test_id,answers,...result,result_url:await reportUrl(r.submission_id,secret)};
 }));
 return {rows,next_cursor:query.results.length>limit?query.results[limit-1].pos:null};
}
