import { RESULT_ORIGIN } from './result-links.ts';
import { countThemes } from './story.ts';
import { columns } from './save.ts';

type Kind='story'|'quiz';
const label=new TextEncoder().encode('ayeneh:anonymous-summary:v1');
async function summaryKey(secret?:string){
 if(!secret||!/^[a-f0-9]{64}$/.test(secret))throw Error('Unavailable');
 const root=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'HKDF',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:label,info:label},root,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const encode=(data:Uint8Array)=>btoa(String.fromCharCode(...data)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
// Only called by the server after successful full-result lookup or save.
export async function summaryUrl(kind:Kind,fullUrl:string,secret?:string){
 const token=fullUrl.split('/').at(-1)!;
 if(!/^[A-Za-z0-9_-]{64}$/.test(token))throw Error('Invalid result');
 const raw=atob(token.replaceAll('-','+').replaceAll('_','/'));
 const data=Uint8Array.from(raw.slice(0,16),s=>s.charCodeAt(0));
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:label},await summaryKey(secret),Uint8Array.of(kind==='story'?1:0,...data));
 return RESULT_ORIGIN+'/scores/'+encode(Uint8Array.of(...iv,...new Uint8Array(body)));
}
export async function readSummary(db:D1Database,token:string,secret?:string){
 if(!/^[a-zA-Z0-9_-]{60}$/.test(token))return null;
 const sealed=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),s=>s.charCodeAt(0));
 const key=await summaryKey(secret);
 let raw:Uint8Array;
 try{raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.slice(0,12),additionalData:label},key,sealed.slice(12)))}catch{return null}
 const id=Array.from(raw.slice(1),x=>x.toString(16).padStart(2,'0')).join('');
 if(raw[0]===1){
  const row=await db.prepare('SELECT choices_json FROM story_results WHERE version=1 AND submission_id=?').bind(id).first<{choices_json:string}>();
  const scores=row&&countThemes(JSON.parse(row.choices_json));
  return scores?{kind:'story',scores}:null;
 }
 const row=await db.prepare('SELECT '+columns.join(',')+' FROM results WHERE submission_id=?').bind(id).first<Record<string,number>>();
 if(!row)return null;
 const scores=columns.map(c=>row[c]);
 return scores.every(n=>Number.isInteger(n)&&n>=6&&n<=30)?{kind:'quiz',scores}:null;
}
