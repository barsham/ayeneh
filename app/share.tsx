'use client';
import {useState} from 'react';
import {Share2} from 'lucide-react';
export function Share({url}:{url:string}){
 const [status,setStatus]=useState('');
 return <section className="result-link anon"><h2><Share2 size={18}/>اشتراک فقط امتیازها</h2>
 <p>این پیوند فقط امتیازها و توضیح آن‌ها را نشان می‌دهد. نام، زمان و پاسخ‌ها پنهان می‌مانند. هر کس پیوند را داشته باشد می‌تواند خلاصه را ببیند.</p>
 <div className="result-link-controls"><a href={url} target="_blank" rel="noreferrer">پیش‌نمایش خلاصه ↗</a>
 <button className="primary" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(url);setStatus('پیوند خلاصه کپی شد.')}catch{setStatus('پیوند زیر را انتخاب و کپی کنید.')}}}>کپی پیوند بدون نام</button></div>
 <p role="status">{status}</p>{status.includes('زیر')&&<input readOnly dir="ltr" aria-label="پیوند بدون نام" value={url} onFocus={e=>e.currentTarget.select()}/>}</section>
}
