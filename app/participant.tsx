'use client';
import {initial,today,validDate,type Person} from '@/lib/participant';
import {cleanName} from '@/lib/test';
import {useState,useEffect} from 'react';
export function Intake({start,story=false,original=false,previous=initial}:{start:(p:Person)=>void;story?:boolean;original?:boolean;previous?:Person}){
 const [p,set]=useState(previous),[error,warn]=useState('');
 const [ip,available]=useState<boolean|null>(null);
 useEffect(()=>{fetch('/api/collection',{cache:'no-store'}).then(async r=>{const data=await r.json() as {available?:boolean};if(typeof data.available==='boolean')available(data.available)}).catch(()=>{})},[]);
 const year=today(p.calendar).year;
 const months=(p.calendar==='persian'?'فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند':'ژانویه فوریه مارس آوریل مه ژوئن ژوئیه اوت سپتامبر اکتبر نوامبر دسامبر').split(' ');
 return <form className="intake" onSubmit={e=>{e.preventDefault();const name=cleanName(p.name);if(!name||!validDate(p)){warn('نام را با حروف بنویسید و ماه و سال تولد را بررسی کنید.');return}start({...p,name})}}>
 <label>نام یا نام مستعار<input required placeholder="نام شما" maxLength={60} value={p.name} onChange={e=>set({...p,name:e.target.value})}/></label>
 <div className="birth"><label>تقویم<select value={p.calendar} onChange={e=>set({...p,calendar:e.target.value,year:0,month:0})}><option value="persian">شمسی</option><option value="gregory">میلادی</option></select></label>
 <label>سال تولد<select required value={p.year||''} onChange={e=>set({...p,year:+e.target.value})}><option value="">سال</option>{Array.from({length:121},(_,i)=><option value={year-i} key={i}>{(year-i).toLocaleString('fa-IR',{useGrouping:false})}</option>)}</select></label>
 <label>ماه تولد<select required value={p.month||''} onChange={e=>set({...p,month:+e.target.value})}><option value="">ماه</option>{months.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</select></label></div>
 <label className="opt"><input type="checkbox" checked={p.consent} onChange={e=>set({...p,consent:e.target.checked})}/><span>موافقم در پایان، نام، ماه و سال تولد، پاسخ‌ها، امتیازها، زمان و نشانی IP من (در صورت دسترسی خودکار) در سایت و برگهٔ خصوصی گوگل برگزارکننده ذخیره شود. {story?'۱۸ سال یا بیشتر دارم. نوشته‌های آزاد ذخیره نمی‌شوند.':''}</span></label>
 {ip!==null&&<small>{ip?'در این اتصال، نشانی IP هنگام ذخیره قابل ثبت است.':'در این اتصال نشانی IP قابل ثبت نیست و جای آن خالی می‌ماند.'}</small>}
 <p>{p.consent?'با ثبت نتیجه، پیوند اشتراک بدون نام دریافت می‌کنید.':'بدون رضایت، نتیجه فقط در همین صفحه نمایش داده می‌شود و پیوندی ساخته نمی‌شود.'} <a href="/privacy" target="_blank" rel="noreferrer">حریم خصوصی و حذف</a></p>
 {error&&<p role="alert">{error}</p>}<button className="primary" type="submit">{original?'شروع یا ادامهٔ آزمون':story?'شروع ماجرا':'شروع آزمون'}</button></form>
}

export function OptIn({submit}:{submit:()=>void}){
 return <section className="result-link"><h2>پیوند اشتراک می‌خواهید؟</h2><p>نتیجه فعلاً فقط در همین صفحه است. با انتخاب دکمهٔ زیر، با ثبت نام، ماه و سال تولد، نشانی IP در صورت دسترسی، زمان، پاسخ‌ها و امتیازها در سایت و برگهٔ خصوصی گوگل موافقت می‌کنید. فقط امتیازها و تفسیر در پیوند اشتراک دیده می‌شوند.</p><button type="button" className="primary" onClick={submit}>موافقم؛ ذخیره و ساخت پیوند</button></section>
}
