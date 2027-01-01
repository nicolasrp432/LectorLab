import {rehearsal} from './rehearsal.js';
// Only the Academy backend signs assertions. No Stripe identifiers, purchase emails
// or Supabase sessions travel in the player's URLs.
const key='MCowBQYDK2VwAyEA2drlT9DP1uH/h00yasm4Qnz0piYwrnpQpEx/7Xdvb04=';
const player='https://lectorlab-aula-piloto.vercel.app';
const enc=new TextEncoder();
const lesson=n=>Number.isInteger(n)&&((n>=0&&n<=21)||n===28);
const sha=s=>crypto.subtle.digest('SHA-256',enc.encode(s)).then(bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join(''));
const address=email=>sha('course:v1:'+email.trim().toLowerCase());
const orderKey=ref=>'course:order:'+ref;
const indexKey=(buyer,kind)=>'course:buyer:'+buyer+':'+kind;
const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
export async function authentic(body,signature,pub=key){
 try{
  if(!signature||signature.length>100||body.length>2000)return null;
  const k=await crypto.subtle.importKey('spki',decode(pub),'Ed25519',false,['verify']);
  if(!await crypto.subtle.verify('Ed25519',k,decode(signature),enc.encode(body)))return null;
  const payload=JSON.parse(body);
  const left=payload.exp-Date.now();
  if(!Number.isSafeInteger(payload.exp)||left<=0||left>(payload.op==='media'?7200000:60000))return null;
  return payload
 }catch{return null}
}
export async function indexCourse(env,cfg,check,id){
 const book=cfg?.kind==='libro';
 if(!cfg?.live||(!book&&!cfg.offer.films)||check.state!=='paid'||!check.email)return;
 const key=indexKey(await address(check.email),cfg.kind);
 // Keep the book lookup only for the existing 30-day order lifetime.
 if(book&&(!Number.isSafeInteger(check.expires)||check.expires<=Date.now()/1000+60))return;
 const policy=book?{expiration:check.expires}:undefined;
 if(await env.PACKS.get(key)===check.ref)return;
 await env.PACKS.put(orderKey(check.ref),JSON.stringify({id,kind:cfg.kind}),policy);
 await env.PACKS.put(key,check.ref,policy)
}
export function updateWatch(before,change){
 const {day,seconds,duration,ended,practice,revision}=change||{};
 if(!lesson(day))return null;
 const row=before.items[day]||{revision:0};
 if(revision!==row.revision)return {conflict:true};
 const next={...row,revision:row.revision+1};
 if(typeof practice==='boolean'&&day!==0)next.practice=practice;
 else if(Number.isFinite(seconds)&&seconds>=0&&seconds<=duration&&Number.isFinite(duration)&&duration>=1&&duration<=28800&&typeof ended==='boolean'){
  next.seconds=Math.floor(seconds);
  next.duration=Math.ceil(duration);
  next.ended=!!row.ended||(ended&&duration-seconds<=2)
 }else return null;
 return {last:typeof practice==='boolean'?before.last:day,items:{...before.items,[day]:next}}
}
export async function watchState(env,ref,change){
 const owner=await sha('alumno:v1:'+ref);
 const stub=env.STUDENT_STATE.get(env.STUDENT_STATE.idFromName(owner));
 return stub.fetch('https://student.internal/watch',{method:change?'POST':'GET',headers:{'x-reader':owner,'Content-Type':'application/json'},body:change?JSON.stringify(change):undefined})
}
export async function courseRoute(req,env,path,{verify,configuration,academyReady,filmsReady,academyAccess,serveLesson,json,headers,authenticate=authentic}){
 const url=new URL(req.url);
 const media=path.match(/^academia\/video\/(0|[1-9]|1\d|2[01]|28)\.(jpg|mp4|vtt)$/);
 const deny=()=>json({error:'access'},403);
 if(!env.STUDENT_STATE)return json({error:'offline'},503);
 const test=claim=>rehearsal(req,env,path,claim,{json,headers,authenticate,filmsReady,serveLesson,watchState});
 if(path.startsWith('academia/ensayo/'))return test(null);
 if(path==='academia/avance'){
  if(req.method!=='GET'&&(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json'))return deny();
  const order=await academyAccess(req,env,['completo','curso','libro']);
  if(!order?.films||!await academyReady(env))return deny();
  return watchState(env,order.check.ref,req.method==='POST'?(await req.json())||{}:null)
 }
 let assertion;
 if(media){
  if(req.method!=='GET'||req.headers.get('origin')!==player)return deny();
  const [message,sig]=String(url.searchParams.get('pass')).split('.');
  if(!message||message.length>1024)return deny();
  try{assertion=await authenticate(new TextDecoder().decode(decode(message)),sig)}catch{return deny()}
  if(assertion?.op!=='media'||assertion.day!==Number(media[1])||!/^[a-f0-9]{64}$/.test(assertion.ref))return deny()
 }else{
  if(path!=='academia/enlace'||req.method!=='POST'||Number(req.headers.get('content-length'))>2000)return deny();
  assertion=await authenticate(await req.text(),req.headers.get('x-academy-signature'));
  if(!['state','save','play'].includes(assertion?.op)||!/^[a-f0-9]{64}$/.test(assertion.buyer))return deny()
 }
 if(assertion.trial!==undefined){
  if(media&&assertion.ref!==assertion.trial)return deny();
  return test(assertion)
 }
 // A legacy book has written access only; the paid annual edition includes 30 days of video.
 const written=!media&&assertion.op==='state'&&assertion.includeWritten===true;
 for(const kind of ['completo','curso','libro']){
  const ref=media?assertion.ref:await env.PACKS.get(indexKey(assertion.buyer,kind));
  if(!ref)continue;
  const stored=JSON.parse(await env.PACKS.get(orderKey(ref))||'null');
  const cfg=configuration(env,kind);
  if(stored?.kind!==kind||!cfg?.live||await sha(stored.id)!==ref)continue;
  const check=await verify(env,cfg,stored.id);
  if(check.state!=='paid'||(!media&&(!check.email||await address(check.email)!==assertion.buyer)))continue;
  if(kind==='libro'){
   if(!Number.isSafeInteger(check.expires)||check.expires<=Date.now()/1000)continue;
   if(!check.offer?.videoPass){
    if(written)return json({written:true,expires:check.expires});
    continue;
   }
  }
  if(!cfg.offer.films&&!check.offer?.videoPass)continue;
  if(!await academyReady(env)||!await filmsReady(env))return json({error:'offline'},503);
  if(media)return serveLesson(req,env,assertion.day,media[2],{json,headers:{...headers,'Access-Control-Allow-Origin':player,'Vary':'Origin','Access-Control-Expose-Headers':'Content-Range, Accept-Ranges'}});
  if(assertion.op==='play'){
   const watch=await watchState(env,ref);
   if(!watch.ok)return json({error:'offline'},503);
   const {items,last}=await watch.json();
   return json({ref,items,last})
  }
  return watchState(env,ref,assertion.op==='save'?assertion.change||{}:null)
 }
 return deny()
}
