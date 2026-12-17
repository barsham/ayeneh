export const columns=Array.from({length:12},(_,k)=>'score_'+String(k+1).padStart(2,'0'));
export const INSERT='INSERT INTO results (submission_id,melbourne_time,display_name,'+columns.join(',')+
 ',answers_json) VALUES ('+Array(16).fill('?').join(',')+') ON CONFLICT(submission_id) DO NOTHING';
export const MATCH='SELECT 1 AS ok FROM results WHERE submission_id = ? AND display_name = ? AND '+columns.map(c=>c+' = ?').join(' AND ')+' AND answers_json IS ?';
export async function save(db:D1Database,id:string,time:string,name:string,scores:number[],answers:number[]|null,profile:string|null=null){
 const raw=answers===null?null:JSON.stringify(answers);
 const statement=profile?INSERT.replace('answers_json)','answers_json,participant_json)').replace(') ON CONFLICT',',?) ON CONFLICT'):INSERT;
 const result=await db.prepare(statement).bind(id,time,name,...scores,raw,...(profile?[profile]:[])).run();
 if(!result.success)throw Error('Unavailable');
 if(result.meta.changes===1)return true;
 return Boolean(await db.prepare(MATCH).bind(id,name,...scores,raw).first());
}
