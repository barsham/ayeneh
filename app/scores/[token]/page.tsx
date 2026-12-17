import {Pattern} from '@/app/insights';
import {env} from 'cloudflare:workers';
import {notFound} from 'next/navigation';
import {readSummary} from '@/lib/summary';
import {types,Profile} from '@/app/profile';
import {themes} from '@/lib/story';
export const dynamic='force-dynamic';
export const metadata={title:'آینه | خلاصهٔ امتیازها',robots:{index:false,follow:false},referrer:'no-referrer'} as const;
export default async function Summary({params}:{params:Promise<{token:string}>}){
 const result=await readSummary(env.DB,(await params).token,env.RESULT_LINK_SIGNING_KEY);
 if(!result)notFound();
 const {scores,kind}=result,story=kind==='story',max=story?12:30;
 const order=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]);
 return <main className="inner"><header><a className="brand" href="/">آینه</a><a className="help" href={story?'/story':'/'}>شروع تمرین</a></header>
 <section className="results"><h1>{story?'مضمون‌های داستان‌ها':'امتیازهای کهن‌الگوها'}</h1>
 <p className="context">خلاصهٔ بدون نام برای خودشناسی • این نتیجه کاربرد تشخیصی ندارد.</p>
 {!story&&<Profile scores={scores} order={order}/>}
 <div className="story-report-card">{order.map(i=><div key={i} className="story-bar"><div className="line"><strong>{story?themes[i].name:types[i][0]}</strong><span>{scores[i].toLocaleString('fa-IR')} از {max.toLocaleString('fa-IR')}</span></div><div className="story-track"><i style={{width:scores[i]*100/max+'%',background:story?themes[i].color:'var(--blue)'}}/></div></div>)}</div>
<Pattern scores={scores} story={story}/> </section></main>
}
