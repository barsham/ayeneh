import {participant} from '@/lib/participant';
import { env } from "cloudflare:workers";
import { grade, cleanName, melbourneTime } from "@/lib/test";
import { save } from "@/lib/save";
import { createResultUrl } from "@/lib/result-links";
export const dynamic = 'force-dynamic';
const json=(data:unknown,status=200,extras:Record<string,string>={})=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",...extras}});
const err=(status:number)=>json({ok:false},status);
const key=/^[a-f0-9]{32}$/;
export async function POST(request:Request) {
 const origin=request.headers.get("origin");
 const url=new URL(request.url);
 const site=request.headers.get('sec-fetch-site');
 if((site && site!=='same-origin') ||
    (origin!==url.origin && !(site==='same-origin' && !origin)) ||
    request.headers.get('content-type')?.split(';')[0]!=='application/json')return err(403);
 if(Number(request.headers.get('content-length')||0)>2048)return err(413);
 let body;
 try{
   const reader=request.body?.getReader();
   if(!reader)return err(400);
   let raw='',size=0;const decoder=new TextDecoder();
   while(true){const {done,value}=await reader.read();if(done)break;
     size+=value.byteLength;if(size>2048){await reader.cancel();return err(413)}
     raw+=decoder.decode(value,{stream:true});
   }
   body=JSON.parse(raw+decoder.decode());
 }catch{return err(400)}
 if(!body||typeof body!=='object'||Array.isArray(body))return err(400);
 // Previously opened forms promised to store only totals.
 if(body.start===true)return json({attempt:crypto.randomUUID().replace(/-/g,'')});
 const {attempt,answers}=body;
 if(typeof attempt!=='string'||!key.test(attempt))return err(400);
 const profile=body.person===undefined?null:participant(body.person,request.headers);
 if(body.person!==undefined&&!profile)return err(422);
 const name=cleanName(body.name),scores=grade(answers);
 if(!name||!scores)return err(422);
 try{
   const resultUrl=await createResultUrl(attempt,env.RESULT_LINK_SIGNING_KEY);
   const stored=await save(env.DB,attempt,melbourneTime(new Date()),name,scores,body.saveAnswers===true?answers:null,profile);
   if(!stored)return err(409);
   return json({ok:true,scores,resultUrl});
 }catch{return err(503)}
}
