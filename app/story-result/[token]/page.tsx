import {summaryUrl} from '@/lib/summary';
import { env } from 'cloudflare:workers';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { readStoryResult } from '@/lib/story-links';
import { RESULT_ORIGIN } from '@/lib/result-links';
import { StoryReport } from '@/app/story/story-report';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'نتیجهٔ داستان‌ها | آینه',robots:{index:false,follow:false,noarchive:true,nosnippet:true,noimageindex:true},referrer:'no-referrer'};
export default async function StoryResult({params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 const result=await readStoryResult(env.DB,token,env.RESULT_LINK_SIGNING_KEY);
 if(!result)notFound();
 return <main className="story-app inner"><header className="result-header"><a className="brand" href="/" rel="noreferrer"><img src="/favicon.svg" alt=""/>آینه</a><a href="/story" className="help" rel="noreferrer">تمرین تازه</a></header><section className="results story-results"><StoryReport shareUrl={await summaryUrl('story',token,env.RESULT_LINK_SIGNING_KEY)} answers={result.answers} name={result.name} date={result.date} resultUrl={RESULT_ORIGIN+'/story-result/'+token}/></section></main>
}
