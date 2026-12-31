// Only the internal scheduled jobs sign dispatch requests. No key leaves the Worker.
export const clockName='peter:notifications:clock:v1';
// A reserved, non-order object. A health check can provision a missing alarm,
// but cannot set a time, change an existing alarm, or dispatch a message.
export async function watchClock(env){
 const ns=env.STUDENT_STATE;
 const res=await ns.get(ns.idFromName(clockName)).fetch('https://internal/peter-clock');
 if(!res.ok)throw Error('clock_status');
 return res.json()
}
export async function armClock(storage){
 const at=await storage.getAlarm();
 if(at===null||!(await storage.get('clockV2'))){
  await storage.put('clockV2',true);
  await storage.setAlarm(Date.now()+3000)
 }
 const last=await storage.get('clockOK');
 return {ready:!!last&&Date.now()-last<720000,stage:await storage.get('clockStage')||'pending'}
}
export async function clockAlarm(storage,env){
 const now=Date.now();
 // Schedule the successor before the network call. Keep a single loop even
 // when the five-minute trigger and the alarm arrive in the same window.
 await storage.setAlarm((Math.floor(now/300000)+1)*300000+10000);
 try{
  await peterTick(env,storage);
  await storage.put('clockOK',now);
  await storage.put('clockStage','ok')
 }catch(e){
  await storage.put('clockStage',/^(peter_clock_[0-9]{3}|signing|transport|response|config)$/.test(e.message)?e.message:'failed');
  if(now-Number(await storage.get('retryAt')||0)>300000){
   await storage.put('retryAt',now);
   await storage.setAlarm(now+75000)
  }
 }
}
const keyPath='peter:clock:v1';
const bytes=s=>new TextEncoder().encode(s);
const input=t=>bytes('peter/dispatch/v1/'+t);
const key=s=>crypto.subtle.importKey('raw',bytes(s),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
export async function verifyPeter(request,env,storage){
 const t=request.headers.get('x-peter-at'),mac=request.headers.get('x-peter-proof');
 if(!/^\d{13}$/.test(t)||Math.abs(Date.now()-Number(t))>90000||!/^[a-f0-9]{64}$/.test(mac))return false;
 const s=await (storage||env.PACKS).get(keyPath);
 if(!s)return false;
 return crypto.subtle.verify('HMAC',await key(s),Uint8Array.from(mac.match(/../g),h=>parseInt(h,16)),input(t))
}
export async function peterTick(env,storage){
 let step='config';
 try{
  const store=storage||env.PACKS;
  let s=await store.get(keyPath);
  if(!s){
   s=crypto.randomUUID()+crypto.randomUUID();
   await store.put(keyPath,s)
  }
  step='signing';
  const t=String(Date.now()),mac=await crypto.subtle.sign('HMAC',await key(s),input(t));
  const proof=Array.from(new Uint8Array(mac),b=>b.toString(16).padStart(2,'0')).join('');
  step='transport';
  const r=await fetch('https://lectorlab-aula-piloto.vercel.app/api/avisos',{
   method:'POST',redirect:'manual',headers:{'x-peter-at':t,'x-peter-proof':proof,'Content-Type':'application/json'},body:'{}'
  });
  step='peter_clock_'+r.status;
  if(!r.ok)throw Error();
  step='response';
  if(!(await r.json()).ok)throw Error()
 }catch{throw Error(step)}
}
export async function clockProof(req,env){
 const ns=env.STUDENT_STATE;
 const res=await ns.get(ns.idFromName(clockName)).fetch('https://internal/peter-proof',{
  method:'POST',headers:{'x-peter-at':req.headers.get('x-peter-at')||'','x-peter-proof':req.headers.get('x-peter-proof')||''}
 });
 return res.status===204
}
