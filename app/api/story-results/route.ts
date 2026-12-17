import {participant} from '@/lib/participant';
import {summaryUrl} from '@/lib/summary';
import { env } from 'cloudflare:workers';
import { validStoryAnswers, safeStoryName } from '@/lib/story';
import { createStoryUrl, saveStoryResult } from '@/lib/story-links';
import { melbourneTime } from '@/lib/test';
export const dynamic='force-dynamic';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const error=(status:number)=>json({ok:false},status);
export async function POST(request:Request){
 const origin=request.headers.get('origin'),url=new URL(request.url),site=request.headers.get('sec-fetch-site');
 if((site&&site!=='same-origin')||(origin!==url.origin&&!(site==='same-origin'&&!origin))||request.headers.get('content-type')?.split(';')[0]!=='application/json')return error(403);
 if(Number(request.headers.get('content-length')||0)>2048)return error(413);
 let data;
 try{
  const reader=request.body?.getReader();if(!reader)return error(400);
  let size=0,raw='';const decoder=new TextDecoder();
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return error(413)}raw+=decoder.decode(value,{stream:true})}
  data=JSON.parse(raw+decoder.decode());
 }catch{return error(400)}
 if(!data||typeof data!=='object'||data.consent!==true||typeof data.attempt!=='string'||!/^[a-f0-9]{32}$/.test(data.attempt)||!validStoryAnswers(data.answers))return error(422);
 const profile=data.person===undefined?null:participant(data.person,request.headers);
 if(data.person!==undefined&&!profile)return error(422);
 const name=safeStoryName(data.name);if(name===null)return error(422);
 try{
  const url=await createStoryUrl(data.attempt,env.RESULT_LINK_SIGNING_KEY);
  if(!await saveStoryResult(env.DB,data.attempt,melbourneTime(new Date()),name,data.answers,profile))return error(409);
  return json({ok:true,resultUrl:url,shareUrl:await summaryUrl("story",url,env.RESULT_LINK_SIGNING_KEY)});
 }catch{return error(503)}
}
