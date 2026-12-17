export const initial={name:'',calendar:'persian',year:0,month:0,consent:false};
export type Person=typeof initial;
export function today(calendar:string,now=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{calendar,timeZone:'Australia/Melbourne',year:'numeric',month:'numeric'}).formatToParts(now);
 return {year:Number(parts.find(p=>p.type==='year')?.value),month:Number(parts.find(p=>p.type==='month')?.value)};
}
export function validDate(p:Person,now=new Date()){
 if(!p||!['persian','gregory'].includes(p.calendar)||!Number.isInteger(p.year)||!Number.isInteger(p.month)||p.month<1||p.month>12)return false;
 const current=today(p.calendar,now);
 return p.year>=current.year-120&&(p.year<current.year||(p.year===current.year&&p.month<=current.month));
}
export function visitorIP(headers:Headers){
 const addr=headers.get('cf-connecting-ip')?.trim().toLowerCase();
 if(!addr||!/^([a-f0-9:.]{3,45})$/.test(addr))return null;
 try{
 const ip=new URL('http://'+(addr.includes(':')?'['+addr+']':addr)).hostname.replace(/[\[\]]/g,'');
 if(!ip.includes(':')&&(!/^\d+\.\d+\.\d+\.\d+$/.test(addr)||addr!==ip))return null;
 if(['2a06:98c0:3600::103','::','::1','0.0.0.0'].includes(ip)||/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|fe80:|f[cd][a-f0-9]{2}:)/.test(ip))return null;
 return ip;
 }catch{return null}
}
export function participant(data:Person,headers:Headers){
 if(!validDate(data)||data.consent!==true)return null;
 return JSON.stringify({birth_calendar:data.calendar,birth_year:data.year,birth_month:data.month,ip_address:visitorIP(headers)});
}
