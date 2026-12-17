'use client';
import {useState} from 'react';
import {groups,tests} from '@/lib/collection';
import {Search,ArrowUpLeft,ArrowLeft,Clock3,Shuffle,Pause,Play,ShieldCheck,X,BookOpen,Orbit,HeartPulse,Shield,Mountain,ScanEye,HeartHandshake,Flower2,MessagesSquare,Compass,Lightbulb,Ear,Waypoints,Flame,MoonStar,Mic, Telescope,CalendarCheck,Sun} from 'lucide-react';
const icons=[Orbit,BookOpen,Orbit,HeartPulse,Shield,Mountain,ScanEye,HeartHandshake,Flower2,MessagesSquare,Compass,Lightbulb,Ear,Waypoints,Flame,MoonStar,Mic,Telescope,CalendarCheck,Sun];
const list=[
 {id:'archetypes',title:'۱۲ کهن‌الگوی شخصیت',group:1,desc:'کدام الگوها در انتخاب‌ها و رابطه‌های شما پررنگ‌ترند؟',time:15,n:72},
 {id:'story',title:'آینهٔ داستان‌ها',group:2,desc:'۶ تصویر و ۱۲ انتخاب داستانی',time:10,n:12},
 {id:'spectrum',title:'چهار طیف شخصیت',group:1,desc:'ترجیحات با الهام از MBTI',time:4,n:12},
 ...tests.map(t=>({...t,desc:t.axes.join(' و '),time:2,n:6}))].map((t,i)=>({...t,i,href:(i<3?'/':'/test/')+t.id}));
const fa=(n:number)=>n.toLocaleString('fa-IR');
const norm=(s:string)=>s.replaceAll('ي','ی').replaceAll('ك','ک').replace(/[\s‌ٔ]/g,'').toLowerCase();
function Mirror(){
 return <svg className="astro" viewBox="0 0 480 360" aria-hidden="true">
 <defs>
 <linearGradient id="dawn" x2="0" y2="1"><stop stopColor="#716de0"/><stop offset=".52" stopColor="#f5a897"/><stop offset="1" stopColor="#ffe0a3"/></linearGradient>
 <clipPath id="portal"><path d="M134 307V158a106 106 0 0 1 212 0v149Z"/></clipPath>
 <path id="star" d="M0 -11 Q1 -1 9 0 Q1 1 0 11 Q-1 1 -9 0 Q-1 -1 0 -11"/>
 </defs>
 <g fill="none" stroke="#abc9ff" opacity=".4"><circle cx="240" cy="181" r="153"/><circle cx="240" cy="181" r="144" strokeDasharray="1 6"/><ellipse cx="240" cy="181" rx="222" ry="64" transform="rotate(-17 240 181)"/></g>
 <g className="wheel">{Array.from({length:12},(_,i)=><g key={i} transform={'rotate('+i*30+' 240 181)'}><circle cx="240" cy="28" r={i%3?3:6} fill={i%3?'#94aeff':'#ffcb88'}/><path d="M240 38v8" stroke="#e4e6ff"/></g>)}</g>
 <path d="M125 309V158a115 115 0 0 1 230 0v151Z" stroke="#ffdfaf" fill="#18296d" strokeWidth="2"/>
 <g clipPath="url(#portal)"><rect width="480" height="315" fill="url(#dawn)"/>
 <circle cx="240" cy="171" r="78" stroke="#fff4d9" opacity=".6" fill="none"/>
 <circle cx="240" cy="171" r="60" fill="#ffebba" className="rising"/>
 <path d="M110 209L168 163 202 192 241 158 301 200 337 157 370 190V320H110Z" fill="#8965a9"/>
 <path d="M104 211Q155 157 226 211T383 174V330H104Z" fill="#564a9c"/>
 <path d="M89 226Q158 179 216 221T369 195V310H89Z" fill="#293579"/>
 <path d="M127 237H352V319H127Z" fill="#151f57"/>
 <path d="M249 237Q161 249 243 254T228 275Q160 288 198 313H290Q207 291 263 278T255 250Q211 247 249 237Z" fill="#ffbc91"/>
 {[0,1,2,3,4].map(i=><path key={i} d={'M'+(145+i*4)+' '+(246+i*12)+'h'+(28-i*3)+'m112 0h29'} stroke="#90abfa" opacity=".7"/>)}
 <g fill="#fff4cf"><use href="#star" x="195" y="106"/><use href="#star" x="295" y="135"/><path d="M239 66a16 16 0 1 0 18 21 17 17 0 0 1-18-21"/></g></g>
 <path d="M107 310H373M134 318H346M164 326H316" stroke="#ffdda2" strokeWidth="2"/>
 {[[62,130],[394,72],[85,237],[398,222],[55,273],[368,144],[110,64],[421,173]].map(([x,y],i)=><use key={i} href="#star" x={x} y={y} fill={i%2?'#ffdc9e':'#ccdeff'} className="twinkle" style={{animationDelay:-i*.6+'s'}}/>)}
 </svg>
}
export default function Gallery(){
 const [q,search]=useState(''),[group,choose]=useState(0),[paused,pause]=useState(false);
 const filtered=list.filter(t=>(!group||t.group===group)&&norm(t.title+t.desc+groups[t.group]+(t.i===1?'فرافکنی':t.i===0?'خودشناسی':'' )).includes(norm(q)));
 return <main className={'gallery'+(paused?' still':'')}>
 <header><a className="brand" href="/"><img src="/favicon.svg" alt=""/>آینه</a>
 <div className="navgroup"><a href="/privacy" aria-label="حریم خصوصی"><ShieldCheck size={18}/>حریم خصوصی</a><button aria-label={paused?'پخش حرکت':'توقف حرکت'} onClick={()=>pause(!paused)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button>
 <button className="surprise" onClick={()=>{const pool=filtered.length?filtered:list;location.assign(pool[Math.floor(Math.random()*pool.length)].href)}}><Shuffle size={17}/>آزمون تصادفی</button></div></header>
 <section className="shelf">
 <div className="headingline"><div><h1>آزمون‌های خودشناسی</h1><p>۲۰ آزمون برای شناخت بهتر خودتان، همراه با تفسیر و تمرین‌های روزمره</p></div>
 <label className="searchbox"><Search size={20}/><input aria-label="جست‌وجوی آزمون" placeholder="جست‌وجوی آزمون…" value={q} onChange={e=>search(e.target.value)}/>{q&&<button aria-label="پاک کردن" onClick={()=>search('')}><X size={18}/></button>}</label></div>
 <div className="filterbar"><div>{groups.map((g,i)=><button key={i} aria-pressed={group===i} onClick={()=>choose(i)}>{g}</button>)}</div><small aria-live="polite">{fa(filtered.length)} آزمون</small></div>
 <div className="tiles">{filtered.map(t=>{
 const Icon=icons[t.i];
 return t.i===0?<a key={t.id} href={t.href} className="hero-tile"><Mirror/><div className="herocopy"><span className="badge">✦ &nbsp; آزمون اصلی آینه</span><h2>{t.title}</h2><p>{t.desc}</p><div className="timing"><Clock3 size={16}/>حدود ۱۵ دقیقه <span>·</span> ۷۲ پرسش</div><strong>شروع آزمون <ArrowLeft size={19}/></strong></div></a>:
 <a key={t.id} href={t.href} className={'tile hue'+((t.i-1)%6)} style={{animationDelay:Math.min(t.i,8)*45+'ms'}}>
 <div className="tiletop"><div className={'sigil shape'+t.i%4}><i/><Icon size={33} strokeWidth={1.65}/></div><ArrowUpLeft className="jump" size={20}/></div>
 <h2>{t.title}</h2><p>{t.desc}</p>
 <div className="timing"><Clock3 size={15}/>{fa(t.time)} دقیقه <span>·</span> {fa(t.n)} پرسش</div></a>
 })}</div>
 {!filtered.length&&<div className="empty">آزمونی با این مشخصات پیدا نشد. <button onClick={()=>{choose(0);search('')}}>نمایش همهٔ آزمون‌ها</button></div>}
 <p className="librarynote">این تمرین‌ها برای خودشناسی طراحی شده‌اند، اعتبارسنجی علمی مستقل ندارند و به تشخیص روان‌شناختی نمی‌پردازند.</p>
 </section></main>
}
