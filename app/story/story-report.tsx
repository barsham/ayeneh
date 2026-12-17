'use client';
import {Pattern} from '@/app/insights';
import { Share } from '../share';
import { useState } from 'react';
import { Check, Copy, Link2, Printer } from 'lucide-react';
import { countThemes, leadingThemes, scenes, themes } from '@/lib/story';
const fa=(n:number)=>String(n).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[+x]);
export function ShareStoryLink({url,shareUrl}:{url:string;shareUrl?:string}){
 const [message,setMessage]=useState('');
 async function copy(){
  try{await navigator.clipboard.writeText(url);setMessage('پیوند کپی شد.')}catch{setMessage('پیوند را از کادر انتخاب و کپی کنید.')}
 }
 return <>{shareUrl&&<Share url={shareUrl}/>}<details className="full-link"><summary>نگهداری پیوند کامل همراه با انتخاب‌ها و نام مستعار</summary><div className="result-link">
  <h2><Link2 size={20}/>پیوند کامل، فقط برای خودتان</h2>
  <p>انتخاب‌ها، زمان و نام مستعار (در صورت وارد کردن) در این پیوند دیده می‌شوند؛ نوشته‌های آزاد شما ذخیره نشده‌اند. هر کس پیوند را داشته باشد می‌تواند نتیجه را ببیند.</p>
  <div className="result-link-controls"><input aria-label="پیوند نتیجه" value={url} dir="ltr" readOnly onFocus={e=>e.currentTarget.select()}/><button className="back" type="button" onClick={copy}><Copy size={18}/>کپی پیوند کامل</button></div>
  <p className="copy-message" aria-live="polite">{message}</p>
 </div></details></>
}
export function StoryReport({shareUrl,answers,name='',stories,date,resultUrl,hideActions=false}:{shareUrl?:string;answers:number[];name?:string;stories?:string[];date?:string;resultUrl?:string;hideActions?:boolean}){
 const counts=countThemes(answers)!;
 const leaders=leadingThemes(counts);
 const namedLeaders=leaders.map(i=>themes[i].name).join('، ');
 const sorted=themes.map((theme,i)=>({...theme,count:counts[i],index:i})).sort((a,b)=>b.count-a.count||a.index-b.index);
 return <>
  <p className="story-kicker"><Check size={18}/>۱۲ انتخاب داستانی انجام شد</p>
  <h1 id="story-title" tabIndex={-1}>{name?<>داستان‌های <bdi>{name}</bdi></>:'آینهٔ داستان‌های تو'}</h1>
  <p className="lead story-report-lead">در انتخاب‌هایی که برای این شش داستان انجام دادی، بعضی مضمون‌ها تکرار بیشتری داشتند.</p>
  {date&&<p className="result-date">زمان ثبت (ملبورن): <bdi>{date}</bdi></p>}
  <section className="story-feature">
   <p className="story-kicker">مضمون{leaders.length>1?'‌های':''} پرتکرار در انتخاب‌ها</p>
   <h2>{leaders.length===6?'توزیع برابر بین شش مضمون':namedLeaders}</h2>
   {leaders.length<6&&leaders.map(i=><p key={i}>{themes[i].summary}</p>)}
   {leaders.length===6&&<p>در این مجموعه، به هر شش مضمون به یک اندازه توجه کرده‌ای.</p>}
  </section>
<Pattern scores={counts} story/>  <section className="story-report-card">
   <h2>توزیع ۱۲ انتخاب</h2>
   <p className="subtle">تعداد انتخاب‌های مرتبط با هر مضمون؛ نه درصد شخصیت یا نمرهٔ بالینی.</p>
   {sorted.map(t=><div className="story-bar" key={t.name}>
    <div className="line"><strong>{t.name}</strong><span>{fa(t.count)} از ۱۲</span></div>
    <div className="story-track"><i style={{width:(t.count/12*100)+'%',background:t.color}}/></div>
   </div>)}
  </section>
  <section className="story-report-card">
   <h2>چند سؤال برای خودشناسی</h2>
   <p className="subtle">می‌توانی این سؤال‌ها را با توجه به داستان‌هایت برای خودت جواب بدهی.</p>
   {leaders.length===6?<p>{themes[0].prompt} {themes[4].prompt}</p>:leaders.map(i=><div className="story-insight" key={i}><strong>{themes[i].name}</strong><p>{themes[i].prompt}</p></div>)}
   <p className="story-insight">مضمونی که در یک داستان کمتر انتخاب شده، الزاماً در زندگی واقعی کم‌رنگ نیست. از خودت بپرس آیا در موقعیت واقعی هم همین پایان را می‌ساختی؟</p>
  </section>
  <section className="story-report-card">
   <h2>مرور انتخاب‌ها و داستان‌ها</h2>
   {scenes.map((scene,i)=><details className="story-review" key={scene.title}>
    <summary>{scene.title}<span>نمایش</span></summary>
    {scene.questions.map((q,j)=><div className="story-review-question" key={j}><p>{q.prompt}</p><strong>{q.choices[answers[i*2+j]].text}</strong></div>)}
    {stories?.[i]?.trim()&&<div className="story-personal"><b>نوشتهٔ شخصی شما (فقط در همین صفحه)</b><p>{stories[i]}</p><p className="subtle">{scene.reflection}</p></div>}
   </details>)}
  </section>
  <p className="story-disclaimer">این تمرین اختصاصی و الهام‌گرفته از روش‌های داستانی است؛ آزمون روان‌شناختی استاندارد، ابزار تشخیص، پیش‌بینی رفتار یا سنجش ناخودآگاه نیست. نوشته‌های آزاد امتیازدهی یا تحلیل ماشینی نمی‌شوند. نتایج آزمون ۷۲ سؤالی آینه نیز مستقل باقی می‌مانند.</p>
  {resultUrl&&<ShareStoryLink url={resultUrl} shareUrl={shareUrl}/>}
  <a className="policy" href="/privacy" target="_blank" rel="noreferrer">حریم خصوصی و درخواست حذف</a>
  {!hideActions&&<StoryActions/>}
 </>
}

export function StoryActions(){return <nav className="story-actions"><a className="back" href="/">آزمون‌های آینه</a><button type="button" className="back" onClick={()=>window.print()}><Printer size={18}/>چاپ / PDF</button><a className="primary" href="/story">شروع دوباره</a></nav>}
