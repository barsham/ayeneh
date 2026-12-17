import {env} from 'cloudflare:workers';
import {notFound} from 'next/navigation';
import {readReport} from '@/lib/library-store';
import {byId} from '@/lib/collection';
import {Heading} from '@/app/short';
import {Insights} from '@/app/insights';
export const dynamic='force-dynamic';
export const metadata={title:'آینه | گزارش بدون نام',referrer:'no-referrer',robots:{index:false,follow:false}} as const;
export default async function Report({params}:{params:Promise<{token:string}>}){
 const data=await readReport(env.DB,(await params).token,env.RESULT_LINK_SIGNING_KEY);
 if(!data)notFound();
 const {id,scores}=data;
 return <main><Heading/><section className="results"><p className="eyebrow">گزارش بدون نام · برای خودشناسی، بدون کاربرد تشخیصی</p><h1>{byId(id)?.title||'چهار طیف ترجیحات'}</h1>
 {id==='spectrum'&&<><h2 dir="ltr">{scores.map((n,i)=>n===0?'X':['EI','SN','TF','JP'][i][Number(n>0)]).join('')}</h2><p>این تمرین مستقل از آزمون رسمی MBTI است. X نشان‌دهندهٔ تعادل است.</p>{scores.map((v,i)=><div key={i} className="axis"><div className="line"><b>{'ESTJ'[i]}</b><span>{Math.abs(v).toLocaleString('fa-IR')} از ۶ گام</span><b>{'INFP'[i]}</b></div><div className="rail"><i style={{right:50+v*50/6+'%'}}/></div></div>)}</>}
 <Insights id={id} scores={scores}/><a className="extra" href={id==='spectrum'?'/spectrum':'/test/'+id}>این آزمون را انجام دهید ←</a></section></main>
}
