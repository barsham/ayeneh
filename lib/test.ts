export function cleanName(value: unknown): string {
 if(typeof value!=="string" || value.length>160)return "";
 const name=value.normalize("NFC").trim().replace(/ +/g,' ');
 return name.length<=80 && /^\p{L}[\p{L}\p{M}\u200c\u200d '.’\u2010\u2011-]*$/u.test(name) ? name : "";
}
export function grade(values:unknown):number[] | null {
 if(!Array.isArray(values)||values.length!==72)return null;
 const scores=Array(12).fill(0);
 for(let i=0;i<72;i++){
   if(!Number.isInteger(values[i])||values[i]<1||values[i]>5)return null;
   scores[Math.floor(i/18)*3 + (i%3)]+=values[i];
 }
 return scores;
}
export function melbourneTime(date:Date){
 const f=new Intl.DateTimeFormat("en-CA",{timeZone:"Australia/Melbourne",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
 const p=Object.fromEntries(f.formatToParts(date).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day+' '+p.hour+':'+p.minute+':'+p.second;
}
