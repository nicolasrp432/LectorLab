// The scheduled event is the only signer. The verification route returns no keys.
const keyPath='peter:clock:v1';
const bytes=s=>new TextEncoder().encode(s);
const input=t=>bytes('peter/dispatch/v1/'+t);
const key=s=>crypto.subtle.importKey('raw',bytes(s),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
export async function verifyPeter(request,env){
 const t=request.headers.get('x-peter-at'),mac=request.headers.get('x-peter-proof');
 if(!/^\d{13}$/.test(t)||Math.abs(Date.now()-Number(t))>90000||!/^[a-f0-9]{64}$/.test(mac))return false;
 const s=await env.PACKS.get(keyPath);
 if(!s)return false;
 return crypto.subtle.verify('HMAC',await key(s),Uint8Array.from(mac.match(/../g),h=>parseInt(h,16)),input(t))
}
export async function peterTick(env){
 const probe=state=>env.PACKS.put('peter:stage:v1',state,{expirationTtl:1200});
 let s=await env.PACKS.get(keyPath);
 if(!s){
  s=crypto.randomUUID()+crypto.randomUUID();
  await env.PACKS.put(keyPath,s)
 }
 const t=String(Date.now()),mac=await crypto.subtle.sign('HMAC',await key(s),input(t));
 const proof=Array.from(new Uint8Array(mac),b=>b.toString(16).padStart(2,'0')).join('');
 const r=await fetch('https://lectorlab-aula-piloto.vercel.app/api/avisos',{
  method:'POST',redirect:'error',headers:{'x-peter-at':t,'x-peter-proof':proof},signal:AbortSignal.timeout(45000)
 }).catch(async err=>{await probe('transport');throw err});
 if(!r.ok)await probe('response-'+r.status);
 if(!r.ok||!(await r.json()).ok)throw Error('peter_clock_'+r.status);
 // Short-lived health pulse only. Never report identities or notification counts.
 await env.PACKS.put('peter:tick:v1',t,{expirationTtl:1200})
}
