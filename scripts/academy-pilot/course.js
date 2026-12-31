import {createPrivateKey,sign,createHash,randomBytes} from 'node:crypto';
const base='https://lectorlab.space/api/pack/academia/';
const lesson=n=>Number.isInteger(n)&&(n>=0&&n<=21||n===28);
export async function courseRequest(email,input={},secret=process.env.COURSE_SIGNING_KEY_V1,send=fetch,trial){
 if(!secret||!email)return {available:false};
 const op=input?.op||'state';
 if(trial&&!/^[a-f0-9]{64}$/.test(trial))return {error:'invalid'};
 if(!['state','play','save',...(trial?['screen']:[])].includes(op)||op==='play'&&!lesson(input.day))return {error:'invalid'};
 const buyer=createHash('sha256').update('course:v1:'+email.trim().toLowerCase()).digest('hex');
 const body=JSON.stringify({op,buyer,trial,includeWritten:!trial&&op==='state'?true:undefined,day:op==='play'?input.day:undefined,nonce:op==='screen'?randomBytes(32).toString('hex'):undefined,change:op==='save'?input.change:undefined,exp:Date.now()+45000});
 if(body.length>2000)return {error:'invalid'};
 const key=createPrivateKey({key:Buffer.from(secret,'base64'),type:'pkcs8',format:'der'});
 const signature=s=>sign(null,Buffer.from(s),key).toString('base64url');
 if(op==='screen')return {body,signature:signature(body)};
 const response=await send(base+'enlace',{method:'POST',headers:{'content-type':'application/json','x-academy-signature':signature(body)},body,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8500)});
 if(response.status===403||response.status===404)return {available:false};
 if(!response.ok&&response.status!==409)throw Error('course');
 const result=await response.json();
 if(result.written===true){
  if(op!=='state'||trial||!response.ok||!Number.isSafeInteger(result.expires)||result.expires<=Date.now()/1000)return {available:false};
  return {available:false,written:true,expires:result.expires}
 }
 // Older trial Workers return the plain watch record on save. Verify it
 // through the signed state endpoint before acknowledging that revision.
 if(trial&&op==='save'&&result.trial!==true){
  const confirmed=await courseRequest(email,{op:'state'},secret,send,trial);
  if(!confirmed.trial)return {available:false};
  const day=input.change?.day;
  return {...confirmed,conflict:response.status===409||!confirmed.items?.[day]||confirmed.items[day].revision!==result.items?.[day]?.revision}
 }
 if(trial&&result.trial!==true)return {available:false};
 if(op!=='play')return {available:true,...(trial?{trial:true}:{}),conflict:response.status===409,items:result.items||{},last:result.last};
 if(!/^[a-f0-9]{64}$/.test(result.ref))throw Error('course');
 const msg=JSON.stringify({op:'media',trial,day:input.day,ref:result.ref,exp:Date.now()+7100000});
 return {available:true,...(trial?{trial:true}:{}),items:result.items,last:result.last,pass:Buffer.from(msg).toString('base64url')+'.'+signature(msg)}
}
export function quickView(data,day,m,shift,course){
 const month=day.slice(0,7);
 const calendar=Array.from({length:31},(_,i)=>shift(month+'-01',i)).filter(d=>d.startsWith(month)).map(d=>({d:d.slice(-2),minutes:m.minutes(d),goal:m.goal(d),review:m.due.includes(d),planned:!!m.returns?.some(r=>r.day===d)}));
 const done=Array.from({length:22},(_,i)=>i===21?28:i+1).filter(d=>course.items?.[d]?.practice??data['done'+d]);
 return {calendar,returnToday:!!m.returns?.some(r=>r.day<=day),done,video:course.available?{items:course.items,last:course.last}:null}
}
