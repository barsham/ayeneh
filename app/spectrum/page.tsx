'use client';
import {Intake} from '@/app/participant';
import {initial,type Person} from '@/lib/participant';
import {Saved,Heading} from '@/app/short';
import {Insights} from '@/app/insights';
import {useState,useRef} from 'react';
import {spectrum} from '@/lib/spectrum';
const axes=[
 ['انرژی و تعامل','برون‌گرایی E','درون‌گرایی I'],
 ['دریافت اطلاعات','حسی S','شهودی N'],
 ['تصمیم‌گیری','منطقی T','احساسی F'],
 ['سبک زندگی','ساختارگرا J','منعطف P']
];
const items=[
 ['پس از یک هفتهٔ شلوغ، چطور انرژی می‌گیرید؟','با معاشرت','با خلوت کردن'],
 ['وقتی ایده‌ای تازه دارید، آن را چطور پرورش می‌دهید؟','در گفت‌وگو با دیگران','با فکر کردن در تنهایی'],
 ['برای شروع یک سرگرمی تازه، کدام را ترجیح می‌دهید؟','تجربهٔ گروهی','تجربهٔ فردی'],
 ['وقتی موضوعی را یاد می‌گیرید، از کجا شروع می‌کنید؟','مثال‌های ملموس','تصویر کلی'],
 ['در یک گزارش، اول چه چیزی توجهتان را جلب می‌کند؟','جزئیات مشاهده‌شده','الگوهای پنهان'],
 ['برای حل مسئله به چه چیزی بیشتر تکیه می‌کنید؟','تجربه‌های قبلی','امکان‌های تازه'],
 ['در یک تصمیم گروهی، ابتدا کدام را می‌سنجید؟','سازگاری با معیارها','اثر بر افراد'],
 ['وقتی دو نفر اختلاف دارند، بیشتر به چه دقت می‌کنید؟','استدلال هر طرف','احساس هر طرف'],
 ['اگر ناچار باشید بین دو راه خوب انتخاب کنید، کدام وزن بیشتری دارد؟','تحلیل هزینه و فایده','هماهنگی با ارزش‌های شخصی'],
 ['برای سفر چه روشی را دوست دارید؟','برنامهٔ مشخص از قبل','تصمیم‌گیری در مسیر'],
 ['در یک پروژه، چه زمانی راحت‌ترید؟','وقتی مراحل تعیین شده‌اند','وقتی امکان تغییر مسیر دارید'],
 ['در یک روز آزاد، کدام را ترجیح می‌دهید؟','داشتن فهرست کارها','انتخاب در لحظه']
];
const options=['کاملاً راست','بیشتر راست','هر دو','بیشتر چپ','کاملاً چپ'];
const fa=(n:number)=>n.toLocaleString('fa-IR');
export default function Spectrum(){
 const [person,personSet]=useState<Person|null>(null);
 const [values,set]=useState<(number|null)[]>(Array(12).fill(null)),[step,go]=useState(0);
 const title=useRef<HTMLHeadingElement>(null);
 const results=spectrum(values);
 function move(n:number){go(n);requestAnimationFrame(()=>{window.scrollTo(0,0);title.current?.focus({preventScroll:true})})}
 if(!person)return <main><Heading/><section className="results"><h1>چهار طیف ترجیحات</h1><p className="lead">۱۲ پرسش برای شناخت شیوهٔ تعامل، یادگیری، تصمیم‌گیری و برنامه‌ریزی. الهام‌گرفته از MBTI، مستقل و بدون کاربرد تشخیصی.</p><Intake start={p=>{personSet(p);move(0)}}/></section></main>;
 return <main><header><a className="brand" href="/">آینه</a><a className="help" href="/privacy" target="_blank" rel="noreferrer">حریم خصوصی</a></header>
 <section className="results spectrum"><h1 ref={title} tabIndex={-1}>چهار طیف ترجیحات</h1>
 <p className="context">تمرینی مستقل برای خودشناسی با الهام از MBTI. این نسخه آزمون رسمی یا ابزار تشخیص نیست و اعتبار علمی آن به‌طور مستقل بررسی نشده است. </p>
 {step===4&&results?<><Saved person={person} id="spectrum" answers={values as number[]}/><p className="eyebrow">الگوی پاسخ‌های امروز شما</p>
 <h2 dir="ltr" className="letters">{results.map(r=>r.letter).join('')}</h2>
 <p>هر حرف نشان می‌دهد پاسخ‌هایتان به کدام سمت نزدیک‌تر بوده است. X یعنی دو سمت برابرند.</p>
 {results.map(({total,position},i)=><section key={i} className="axis"><strong>{axes[i][0]}</strong>
 <div className="line"><bdi>{axes[i][1]}</bdi><bdi>{axes[i][2]}</bdi></div>
 <div className="rail"><i style={{right:position+'%'}}/></div>
 <p>{total===0?'در میانهٔ طیف':fa(Math.abs(total))+' از ۶ گام به سمت '+axes[i][total>0?2:1]}</p></section>)}
 <p className="context">در هر طیف سه پاسخ دارید. «هر دو» صفر است و هر پاسخ دیگر یک یا دو گام به سمت انتخاب شماست. نمودار جمع این گام‌ها را نشان می‌دهد. این عدد درصد جمعیت یا احتمال یک تیپ شخصیتی نیست.</p>
 <Insights id="spectrum" scores={results.map(r=>r.total)}/><nav><a className="back" href="/">آزمون بعدی</a><button className="primary" onClick={()=>window.print()}>چاپ یا ذخیرهٔ PDF</button></nav></>:<>
 <p className="eyebrow">بخش {fa(step+1)} از ۴ · {axes[step][0]}</p>
 <p>برای هر پرسش، گزینه‌ای نزدیک‌تر به ترجیح معمول خود انتخاب کنید.</p>
 {items.slice(step*3,step*3+3).map(([q,a,b],j)=>{
 const index=step*3+j;
 return <fieldset className="axis" key={index}><legend>{fa(index+1)}. {q}</legend>
 <div className="line"><span>{a}</span><span>{b}</span></div>
 <div className="scale">{options.map((o,k)=><label key={k}><input type="radio" name={'q'+index} checked={values[index]===k-2} onChange={()=>set(values.map((v,i)=>i===index?k-2:v))}/><span>{o}</span></label>)}</div></fieldset>})}
 <nav><button className="back" disabled={!step} onClick={()=>move(step-1)}>قبلی</button><button className="primary" disabled={values.slice(3*step,3*step+3).includes(null)} onClick={()=>move(step+1)}>{step===3?'دیدن نمودار':'بخش بعدی'}</button></nav></>}
 </section></main>
}
