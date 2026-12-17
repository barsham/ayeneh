"use client";
import {Intake,OptIn} from '@/app/participant';
import {initial,type Person} from '@/lib/participant';
import { useRef, useState } from "react";
import { CircleHelp, X, UserRound, LockKeyhole, ChartNoAxesColumn, ListChecks, PanelsTopLeft, Check, LoaderCircle, PencilLine, BookOpen } from "lucide-react";
import { ResultsView } from "../results-view";
import statements from "@/lib/statements.json";
import { cleanName, grade } from "@/lib/test";

const fa=(i:number)=>String(i).replace(/[0-9]/g, x=>"۰۱۲۳۴۵۶۷۸۹"[+x]);
const labels=['کاملاً مخالفم','مخالفم','بی‌طرف','موافقم','کاملاً موافقم'];
const four=['اول','دوم','سوم','چهارم'];
function empty(){return Array<number>(72).fill(0)}
const post=async(body:object)=>{
 const res=await fetch('/api/results',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw new Error(String(res.status));
 return await res.json() as {ok?:boolean,scores?:number[],resultUrl?:string};
};
export default function Home(){
 const [person,setPerson]=useState(initial);
 const [name,setName]=useState('');
 const [step,setStep]=useState(-1);
 const [scores,setScores]=useState<number[]>([]);
 const [resultUrl,setResultUrl]=useState('');
 const [values,setValues]=useState(empty);
 const [note,setNote]=useState('');
 const [busy,setBusy]=useState(false);
 const [marked,setMarked]=useState(false);
 const attempt=useRef('');
 const lock=useRef(false);
 const help=useRef<HTMLDialogElement>(null);
 const count=values.filter(Boolean).length;
 const section=Math.floor(step/3);
 const n=step*6;
 function go(to:number){
   setStep(to);setNote('');setMarked(false);
   requestAnimationFrame(()=>{window.scrollTo(0,0);document.getElementById('title')?.focus({preventScroll:true})});
 }
 function answer(i:number,value:number){
   setNote('');setValues(prev=>prev.map((v,j)=>i===j?value:v));
 }
 async function submit(){
   if(lock.current)return;
   const missed=values.slice(n,n+6).findIndex(v=>!v);
   if(missed>=0){
     setMarked(true);setNote('لطفاً ابتدا به پرسش '+fa(n+missed+1)+' پاسخ دهید.');
     const first=document.getElementById('q'+(n+missed));
     first?.querySelector('input')?.focus({preventScroll:true});
     first?.scrollIntoView({block:'center',behavior:'smooth'});return
   }
   if(step<11){go(step+1);return}
   if(values.some(v=>!v)){go(Math.floor(values.findIndex(v=>!v)/6));return}
   const totals=grade(values);
   if(!totals)return;
   setScores(totals);go(12);
   if(person.consent)await persist();
 }
 async function persist(){
   if(lock.current)return;
   lock.current=true;setBusy(true);setNote('');
   try{
     attempt.current ||= crypto.randomUUID().replace(/-/g,'');
     const result=await post({person:{...person,consent:true},name:cleanName(name),answers:values,attempt:attempt.current,saveAnswers:true});
     if(!result.ok||!Array.isArray(result.scores)||result.scores.length!==12||typeof result.resultUrl!=='string')throw Error();
     setScores(result.scores);
     setResultUrl(result.resultUrl);
     window.location.replace(result.resultUrl);
   }catch{
     setNote('نتیجهٔ شما آماده است، اما ثبت آن تأیید نشد. برای ثبت دوباره، همین صفحه را باز نگه دارید.');
   }finally{lock.current=false;setBusy(false)}
 }
 function reset(){
   setPerson(initial);setName('');setValues(empty());setScores([]);setResultUrl('');attempt.current='';go(-1);
 }
 return <main className={step===-1?'welcome':'inner'}>
    <header><a href="/" className="brand"><img src="/favicon.svg" alt=""/>آینه</a>
    <button type="button" className="help" onClick={()=>help.current?.showModal()}><CircleHelp size={19}/>راهنمای آزمون</button></header>
    <dialog ref={help} aria-labelledby="guide"><div className="dialogue">
      <button type="button" aria-label="بستن راهنما" className="close" onClick={()=>help.current?.close()}><X size={22}/></button>
      <h2 id="guide">راهنمای آزمون</h2>
      <p>برای هر جمله گزینه‌ای را انتخاب کنید که به حال و تجربهٔ امروزتان نزدیک‌تر است. پاسخ درست یا غلط وجود ندارد.</p>
      <ol>{labels.map((label,i)=><li key={i}><b>{fa(i+1)}</b>{label}</li>)}</ol>
      <p>هر بخش ۱۸ پرسش دارد. تا پیش از ارسال می‌توانید پاسخ‌های خود را تغییر دهید. هر شش پاسخ مرتبط، امتیاز یک کهن‌الگو را می‌سازند.</p>
      <p>اگر ذخیره را انتخاب کنید، بعد از ثبت، صفحه‌ای با پیوند ویژهٔ نتیجه باز می‌شود. پیوند را نگه دارید تا هر زمان بتوانید نتیجه را دوباره ببینید، چاپ کنید یا به‌صورت PDF ذخیره کنید. هر کسی این پیوند را داشته باشد می‌تواند نام، پاسخ‌ها و نتیجهٔ شما را ببیند.</p>
      <button className="primary" type="button" onClick={()=>help.current?.close()}>متوجه شدم</button>
    </div></dialog>
    {step===-1?<section className="landing">
      <div className="story">
        <h1 id="title" tabIndex={-1}>پرسش‌نامهٔ خودشناسی</h1>
        <p className="lead">هر جمله را بخوانید و بگویید چقدر با آن موافقید. در پایان، نمودار ۱۲ کهن‌الگو و تفسیر الگوهای پررنگ‌تر خود را می‌بینید.</p>
        <div className="facts"><span><ListChecks/>۷۲ پرسش</span><span><PanelsTopLeft/>۴ بخش</span><span><ChartNoAxesColumn/>۱۲ کهن‌الگو</span></div>
        <Intake original previous={person} start={p=>{setPerson(p);setName(p.name);go(0)}}/>
        <p className="context">برای خودشناسی، بدون کاربرد تشخیصی. پیوند کامل نام و پاسخ‌ها را نشان می‌دهد؛ برای اشتراک، خلاصهٔ بدون نام را بفرستید.</p>
      </div>
      <div className="illustration" aria-hidden="true"><img src="/mirror.svg" alt=""/></div>
    </section>:step<12?<section className="quiz">
       <div className="progress"><div className="line">
         <h1 id="title" tabIndex={-1}>بخش {four[section]} از چهار بخش</h1>
         <span aria-live="polite">{fa(count)} از ۷۲ پاسخ</span>
       </div>
       <div role="progressbar" aria-label="پیشرفت آزمون" aria-valuenow={count} aria-valuemax={72} aria-valuemin={0} className="meter">{four.map((_,i)=><div key={i}><span style={{width:(100*values.slice(18*i,18*i+18).filter(Boolean).length/18)+'%'}}/></div>)}</div>
       {marked&&<p role="alert" className="error">{note}</p>}
       </div>
       <div className="line small"><p>پرسش‌های {fa(n+1)} تا {fa(n+6)}</p><button type="button" className="person" disabled={busy} onClick={()=>go(-1)} title="ویرایش نام"><PencilLine size={16}/><bdi>{name}</bdi></button></div>
       <form noValidate onSubmit={e=>{e.preventDefault();submit()}}>
        {statements.slice(n,n+6).map((q,j)=>{
          const i=n+j;
          return <div key={i} id={'q'+i} role="radiogroup" aria-labelledby={'question'+i} aria-required="true" className={'item'+(marked&&!values[i]?' missing':'')}>
            <h2 id={'question'+i}><span>{fa(i+1)}</span>{q}</h2>
            <div className="choices">{labels.map((label,k)=>
              <label key={k}><input type="radio" disabled={busy} name={'choice'+i} value={k+1} checked={values[i]===k+1} onChange={()=>answer(i,k+1)}/><span><b>{fa(k+1)}</b>{label}</span></label>
            )}</div>
          </div>
        })}
        {step===11&&person.consent&&<p className="privacy"><LockKeyhole size={17}/>با زدن دکمهٔ ثبت، نام، زمان ثبت، هر ۷۲ پاسخ و ۱۲ امتیاز شما ذخیره می‌شود. هر کسی پیوند کامل را داشته باشد می‌تواند این اطلاعات را ببیند.</p>}
        {!marked&&<p role="alert" className="error">{note}</p>}
        <nav><button className="back" type="button" disabled={busy} onClick={()=>go(step-1)}>{step===0?'ویرایش نام':'صفحهٔ قبل'}</button>
          <button className="primary" disabled={busy} type="submit">{busy?<><LoaderCircle className="spin" size={20}/>در حال ثبت</>:step===11?'مشاهدهٔ نتیجه':step%3===2?'بخش بعدی':'ادامه'}</button>
        </nav>
       </form>
    </section>:<section className="results">
       <div role="status">{busy?<p className="receipt"><LoaderCircle className="spin" size={18}/>در حال ثبت پاسخ‌ها و امتیازها…</p>:note?<><p className="error">{note}</p><button className="primary" onClick={persist}>تلاش دوباره برای ثبت</button></>:<p className="receipt"><Check size={18}/>{person.consent?'پاسخ‌ها و امتیازهای شما ثبت شد':'نتیجه فقط در این صفحه است'}</p>}</div>
       {!person.consent&&<OptIn submit={()=>{setPerson({...person,consent:true});void persist()}}/>}
       <ResultsView name={name} scores={scores} answers={values} resultUrl={resultUrl||undefined} onNewTest={reset} disabled={busy}/>
    </section>}
 </main>
}
