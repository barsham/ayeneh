import { countThemes, validStoryAnswers } from './story.ts';
import { RESULT_ORIGIN } from './result-links.ts';
const domain='ayeneh-story-result:v1:';
const regex=/^[A-Za-z0-9_-]{64}$/;
const idRegex=/^[a-f0-9]{32}$/;
const bytes=(hex:string)=>Uint8Array.from(hex.match(/../g)!,x=>parseInt(x,16));
const encode=(value:Uint8Array)=>btoa(String.fromCharCode(...value)).replace(/\+/g,'-').replace(/\//g,'_');
async function signingKey(secret:string|undefined){
 if(!secret||!/^[a-f0-9]{64}$/.test(secret))throw Error('Result links unavailable');
 return crypto.subtle.importKey('raw',bytes(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
export async function createStoryUrl(id:string,secret:string|undefined){
 if(!idRegex.test(id))throw Error('Invalid ID');
 const key=await signingKey(secret);
 const payload=new Uint8Array(48);
 payload.set(bytes(id));
 payload.set(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(domain+id))),16);
 return RESULT_ORIGIN+'/story-result/'+encode(payload);
}
export async function verifyStoryToken(token:string,secret:string|undefined){
 if(!regex.test(token))return null;
 const payload=Uint8Array.from(atob(token.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
 if(payload.length!==48||encode(payload)!==token)return null;
 const id=Array.from(payload.slice(0,16),v=>v.toString(16).padStart(2,'0')).join('');
 const key=await signingKey(secret);
 return await crypto.subtle.verify('HMAC',key,payload.slice(16),new TextEncoder().encode(domain+id))?id:null;
}
type Row={display_name:string;melbourne_time:string;choices_json:string;version:number};
export async function readStoryResult(db:D1Database,token:string,secret:string|undefined){
 const id=await verifyStoryToken(token,secret);
 if(!id)return null;
 const row=await db.prepare('SELECT display_name, melbourne_time, choices_json, version FROM story_results WHERE submission_id=?').bind(id).first<Row>();
 if(!row)return null;
 const answers:unknown=JSON.parse(row.choices_json);
 if(row.version!==1||!validStoryAnswers(answers))throw Error('Invalid saved result');
 return {name:row.display_name,date:row.melbourne_time,answers,counts:countThemes(answers)!};
}

export async function saveStoryResult(db:D1Database,id:string,time:string,name:string,answers:number[],profile:string|null=null){
 if(!idRegex.test(id)||!validStoryAnswers(answers))throw Error('Invalid submission');
 const raw=JSON.stringify(answers);
 const saved=await db.prepare(profile?'INSERT INTO story_results (submission_id,melbourne_time,display_name,choices_json,version,participant_json) VALUES (?,?,?,?,1,?) ON CONFLICT(submission_id) DO NOTHING':'INSERT INTO story_results (submission_id,melbourne_time,display_name,choices_json,version) VALUES (?,?,?,?,1) ON CONFLICT(submission_id) DO NOTHING').bind(id,time,name,raw,...(profile?[profile]:[])).run();
 if(!saved.success)throw Error('Unavailable');
 if(saved.meta.changes===1)return true;
 return Boolean(await db.prepare('SELECT 1 FROM story_results WHERE submission_id=? AND display_name=? AND choices_json=? AND version=1').bind(id,name,raw).first());
}
