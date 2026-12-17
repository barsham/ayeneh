'use client';
import {useState,useEffect,useRef} from 'react';
import {byId,gradeShort} from '@/lib/collection';
import type {Person} from '@/lib/participant';
import {Intake,OptIn} from './participant';
import {Insights} from './insights';
import {Share} from './share';
export function Heading(){return <header><a href="/" className="brand"><img src="/favicon.svg" alt=""/>آینه</a><a className="help" href="/">همهٔ آزمون‌ها</a></header>}
export function Saved({person,id,answers}:{person:Person;id:string;answers:number[]}){
 const [allowed,allow]=useState(person.consent);
 const [url,show]=useState(''),[error,fail]=useState(false),[retry,again]=useState(0);
 const attempt=useRef('');
 const raw=JSON.stringify(answers);
 useEffect(()=>{
 if(!allowed)return;
 attempt.current ||= crypto.randomUUID().replaceAll('-','');
 let active=true;
 fetch('/api/collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,person:{...person,consent:allowed},name:person.name,answers:JSON.parse(raw),attempt:attempt.current}),signal:AbortSignal.timeout(18000)}).then(async r=>{
 const data=await r.json() as {url?:string};if(!r.ok||!data.url)throw Error();if(active)show(data.url)
 }).catch(()=>{if(active)fail(true)});
 return ()=>{active=false};
 },[person,id,raw,retry,allowed]);
 if(!allowed)return <OptIn submit={()=>allow(true)}/>;
 return url?<Share url={url}/>:error?<button className="back" onClick={()=>{fail(false);again(retry+1)}}>ثبت تأیید نشد؛ تلاش دوباره</button>:<p role="status">در حال ساخت پیوند…</p>
}
const choices=['هرگز','به‌ندرت','گاهی','اغلب','همیشه'];
export function Short({id}:{id:string}){
 const t=byId(id)!;
 const [person,setPerson]=useState<Person|null>(null),[answers,set]=useState<number[]>(Array(6).fill(0)),[step,move]=useState(0);
 const result=gradeShort(id,answers);
 const go=(n:number)=>{move(n);window.scrollTo(0,0)};
 return <main><Heading/><section className="results short"><p className="eyebrow">۶ پرسش · {t.axes.join(' و ')}</p><h1>{t.title}</h1>
 {!person?<><p className="lead">در دو هفتهٔ گذشته چقدر این رفتارها را تجربه کرده‌اید؟ در پایان، برای هر دو بُعد یک گزارش و تمرین هفتگی می‌گیرید.</p><Intake start={p=>{setPerson(p);go(0)}}/></>:step===2&&result?<><Saved person={person} id={id} answers={answers}/><Insights id={id} scores={result.scores}/><nav><a className="back" href="/">آزمون بعدی</a><button className="primary" onClick={()=>window.print()}>چاپ / PDF</button></nav></>:<>
 <p className="context">در دو هفتهٔ گذشته · {answers.filter(Boolean).length.toLocaleString('fa-IR')} از ۶ پاسخ</p>
 <progress value={answers.filter(Boolean).length} max={6}/>
 {t.questions.slice(step*3,step*3+3).map((q,j)=>{const i=j+step*3;return <fieldset className="axis" key={i}><legend>{(i+1).toLocaleString('fa-IR')}. {q}</legend><div className="scale">{choices.map((label,k)=><label key={k}><input type="radio" name={'item'+i} checked={answers[i]===k+1} onChange={()=>set(answers.map((v,n)=>n===i?k+1:v))}/><span>{label}</span></label>)}</div></fieldset>})}
 <nav><button className="back" onClick={()=>step?go(0):setPerson(null)}>قبلی</button><button className="primary" disabled={!answers.slice(step*3,step*3+3).every(Boolean)} onClick={()=>go(step+1)}>{step?'مشاهدهٔ گزارش':'ادامه'}</button></nav></>}
 <p className="context">این تمرین خودشناسی اعتبارسنجی مستقل نشده و کاربرد تشخیصی ندارد.</p></section></main>
}
