import {gradeShort} from '@/lib/collection';
import {saveShort,reportUrl} from '@/lib/library-store';
import {participant,visitorIP} from '@/lib/participant';
import {cleanName,melbourneTime} from '@/lib/test';
import {env} from 'cloudflare:workers';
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
 if(!data||typeof data.attempt!=='string'||!/^[a-f0-9]{32}$/.test(data.attempt)||!gradeShort(data.id,data.answers))return error(422);
 const name=cleanName(data.name),profile=participant(data.person,request.headers);
 if(!name||!profile)return error(422);
 try{
 const url=await reportUrl(data.attempt,env.RESULT_LINK_SIGNING_KEY);
 if(!await saveShort(env.DB,data.attempt,melbourneTime(new Date()),name,profile,data.id,data.answers))return error(409);
 return json({ok:true,url});
 }catch{return error(503)}
}

export function GET(request:Request){return json({available:!!visitorIP(request.headers)})}
