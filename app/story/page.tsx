'use client';
import {Intake} from '@/app/participant';
import {initial,type Person} from '@/lib/participant';
import { useRef,useState,useEffect } from 'react';
import { BookOpen, ChevronLeft, Clock3, Feather, LockKeyhole, LoaderCircle, Check, Sparkles } from 'lucide-react';
import { scenes, safeStoryName, validStoryAnswers } from '@/lib/story';
import { ShareStoryLink, StoryReport, StoryActions } from './story-report';
const fa=(n:number)=>String(n).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[+x]);
const initialAnswers=()=>Array<number>(12).fill(-1);
function SceneArt({i,decorative=false}:{i:number;decorative?:boolean}){
 return <div className={'scene-art scene-art-'+i} role={decorative?undefined:'img'} aria-label={decorative?undefined:scenes[i].alt} aria-hidden={decorative||undefined}/>;
}
export default function Story(){
 const [step,setStep]=useState(-1);
 const [answers,setAnswers]=useState(initialAnswers);
 const [stories,setStories]=useState<string[]>(()=>Array(6).fill(''));
 const [revealed,setRevealed]=useState<boolean[]>(()=>Array(6).fill(false));
 const [person,setPerson]=useState(initial);
 const [name,setName]=useState('');
 const [consent,setConsent]=useState(false);
 const [busy,setBusy]=useState(false);
 const [shareUrl,setShareUrl]=useState('');
 const [url,setUrl]=useState('');
 const [note,setNote]=useState('');
 const attempt=useRef('');
 const locked=useRef(false);
 const started=useRef(false);
 useEffect(()=>{if(step===6&&person.consent&&!started.current){started.current=true;void save()}},[step,person]);
 const done=answers.filter(x=>x>=0).length;
 function go(i:number){
  setStep(i);setNote('');requestAnimationFrame(()=>{window.scrollTo({top:0});document.getElementById('story-title')?.focus({preventScroll:true})});
 }
 function next(){
  if(answers[2*step]<0||answers[2*step+1]<0){setNote('لطفاً برای هر دو بخش یک گزینه انتخاب کن.');return}
  go(step+1);
 }
 async function save(){
  if(!consent||!validStoryAnswers(answers)||locked.current)return;
  if(safeStoryName(name)===null){setNote('لطفاً نام مستعار کوتاه و بدون نشانی یا اطلاعات تماس وارد کن.');return}
  setBusy(true);setNote('');locked.current=true;
  attempt.current ||= crypto.randomUUID().replace(/-/g,'');
  try{
   const response=await fetch('/api/story-results',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({person:{...person,consent:true},name,answers,attempt:attempt.current,consent:true}),signal:AbortSignal.timeout(15000),cache:'no-store'});
   if(!response.ok)throw Error();
   const result=await response.json() as {ok?:boolean;resultUrl?:string;shareUrl?:string};
   if(!result.ok||typeof result.resultUrl!=='string')throw Error();
   setShareUrl(result.shareUrl||'');setUrl(result.resultUrl);
  }catch{setNote('ذخیره تأیید نشد. نتیجه همچنان در همین صفحه قابل مشاهده است؛ دوباره تلاش کن.')}
  finally{setBusy(false);locked.current=false}
 }
 return <main className={'story-app '+(step<0?'welcome':'inner')}>
  <header className="result-header"><a href="/" className="brand"><img src="/favicon.svg" alt=""/>آینه</a><a href="/" className="help">همهٔ آزمون‌ها</a></header>
  {step<0?<section className="story-landing">
   <div>
    <p className="story-kicker"><BookOpen size={19}/>تمرین خودشناسی داستانی</p>
    <h1 id="story-title" tabIndex={-1}>شش تصویر،<br/>شش روایت از تو</h1>
    <p className="lead">به تصویرها نگاه کن و داستانی که به ذهنت می‌رسد بساز. بعد با چند انتخاب، مسیر داستان را شکل بده و ببین کدام مضمون‌ها در داستان‌هایت تکرار می‌شوند.</p>
    <div className="story-facts"><span><BookOpen size={19}/>۶ تصویر</span><span><Clock3 size={19}/>حدود ۸–۱۲ دقیقه</span><span><Feather size={19}/>نوشتن اختیاری</span></div>
    <Intake story start={p=>{setPerson(p);setName(p.name);setConsent(p.consent);go(0)}}/>
    <p className="privacy"><LockKeyhole size={18}/>بدون نیاز به ورود. نتیجه را می‌توانی بدون ذخیرهٔ آنلاین ببینی. نوشته‌های شخصی فقط در همین صفحه باقی می‌مانند.</p><p className="context">این تمرین برای خودشناسی است. اعتبار علمی آن به‌طور مستقل بررسی نشده و کاربرد تشخیصی ندارد.</p><a className="policy" href="/privacy" target="_blank" rel="noreferrer">حریم خصوصی و حذف داده‌ها</a>
    <p className="story-disclaimer">این فعالیت برای خوداندیشی و سرگرمی است و آزمون بالینی یا سنجش معتبر شخصیت نیست. هیچ پاسخ درست یا غلطی وجود ندارد.</p>
   </div>
   <div className="story-landing-art"><SceneArt i={0} decorative/></div>
  </section>:step<6?<section className="story-quiz">
   <div className="progress">
    <div className="line"><h1 id="story-title" tabIndex={-1}>داستان {fa(step+1)} از ۶</h1><span>{fa(done)} از ۱۲ انتخاب</span></div>
    <div role="progressbar" aria-label="پیشرفت داستان‌ها" aria-valuenow={done} aria-valuemax={12} className="meter">{scenes.map((_,i)=><div key={i}><span style={{width:(answers.slice(i*2,i*2+2).filter(v=>v>=0).length*50)+'%'}}/></div>)}</div>
   </div>
   <article className="story-scene">
    <SceneArt i={step}/>
    <div className="story-scene-body">
     <h2>{scenes[step].title}</h2>
     <p className="story-prompt">{scenes[step].storyPrompt}</p>
     <label className="story-write-label" htmlFor="narrative"><Feather size={18}/>داستان تو <span>اختیاری</span></label>
     <textarea id="narrative" value={stories[step]} maxLength={700} placeholder="هر چیزی که به ذهنت می‌رسد؛ چند جمله کافی است..." rows={4} onChange={e=>setStories(prev=>prev.map((v,i)=>i===step?e.target.value:v))}/>
     <p className="story-writing-hint"><span>اطلاعات خصوصی یا قابل شناسایی ننویس. این متن ارسال نمی‌شود.</span><span>{fa(stories[step].length)}/۷۰۰</span></p>
     {!revealed[step]&&<button className="primary story-reveal" type="button" onClick={()=>{setRevealed(prev=>prev.map((v,i)=>i===step?true:v));setTimeout(()=>document.getElementById('choice-start')?.scrollIntoView({behavior:'smooth',block:'start'}),30)}}>ادامهٔ داستان</button>}
    </div>
   </article>
   {revealed[step]&&<div id="choice-start">
    {scenes[step].questions.map((q,j)=>{
     const idx=step*2+j;
     return <fieldset className="story-question" key={idx}><legend>{q.prompt}</legend>
      {q.choices.map((option,k)=><label className={'story-choice '+(answers[idx]===k?'selected':'')} key={k}>
       <input type="radio" name={'scene-choice-'+idx} checked={answers[idx]===k} onChange={()=>{setNote('');setAnswers(prev=>prev.map((v,i)=>i===idx?k:v))}}/>
       <span>{option.text}</span>{answers[idx]===k&&<Check size={18} aria-hidden="true"/>}
      </label>)}
     </fieldset>
    })}
    {note&&<p className="error" role="alert">{note}</p>}
   </div>}
   <nav><button className="back" type="button" onClick={()=>go(step-1)}>{step===0?'راهنما':'داستان قبلی'}</button>{revealed[step]&&<button className="primary" type="button" onClick={next}>{step===5?'مشاهدهٔ نتیجه':'داستان بعدی'}<ChevronLeft size={19}/></button>}</nav>
  </section>:<section className="results story-results">
   <StoryReport answers={answers} stories={stories} hideActions/>
   <section className="story-save story-report-card">
    <h2>نگه داشتن نتیجه</h2>
    {url?<><p className="receipt"><Check size={19}/>نتیجه ذخیره شد.</p><ShareStoryLink url={url} shareUrl={shareUrl}/></>:
     <>
      <p>اگر می‌خواهی نتیجه را بعداً باز کنی یا با کسی به اشتراک بگذاری، یک پیوند ویژه بساز. این کار اختیاری است.</p>
      <label className="story-consent"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/><span>رضایت دارم ۱۲ انتخاب، زمان ثبت و نام، ماه و سال تولد و نشانی IP در صورت دسترسی در پایگاه داده و برگهٔ گوگل برگزارکننده ذخیره شود. هر کسی پیوند کامل را داشته باشد، نتیجه و انتخاب‌ها را می‌بیند. اگر زیر ۱۸ سال دارم، از ذخیرهٔ آنلاین استفاده نمی‌کنم.</span></label>
      <p className="subtle">متن‌های آزاد در هر صورت فقط در همین صفحه می‌مانند.</p>
      {note&&<p className="error" role="alert">{note}</p>}
      <button className="primary story-start" disabled={!consent||busy} onClick={save}>{busy?<><LoaderCircle className="spin" size={18}/>در حال ذخیره</>:<><Sparkles size={18}/>ساخت پیوند نتیجه</>}</button>
     </>}
   </section>
   <StoryActions/>
  </section>}
 </main>
}
