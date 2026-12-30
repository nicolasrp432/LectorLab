// A separate classroom for one verified tester. It never writes an order, a
// customer record, a Premium entitlement or a paid reader's notebook.
const site='https://lectorlab.space';
const academy='https://lectorlab-aula-piloto.vercel.app';
const cookie='__Host-ll-class-test';
const path='/api/pack/academia/ensayo/';
const cutoff=Date.parse('2027-01-30T00:00:00+01:00');
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const allowed=n=>Number.isInteger(n)&&(n>=0&&n<=21||n===28);
const app='https://lectorapp.space/aula?vista=formacion&entrada=1';
const details={ 'Access-Control-Allow-Origin':academy,'Vary':'Origin','Access-Control-Expose-Headers':'Content-Range, Accept-Ranges' };
export async function rehearsal(req,env,route,claim,{json,headers,authenticate,filmsReady,serveLesson,watchState}){
 const deny=()=>json({error:'inactive'},403);
 const offline=()=>json({error:'offline'},503);
 const at=Date.now();
 if(env.COURSE_TRIAL_OFF==='1'||at>=cutoff||!env.STUDENT_STATE)return deny();
 const state=env.STUDENT_STATE;
 const gate=state.get(state.idFromName('class-rehearsal:2026-12'));
 const check=async input=>{
  const r=await gate.fetch('https://student.internal/rehearsal',{method:'POST',headers:{'x-reader':'rehearsal','content-type':'application/json'},body:JSON.stringify(input)});
  return r.ok?await r.json():null
 };
 if(claim){
  const {trial:ref,op,day}=claim;
  if(!valid(ref)||!['state','save','play','media'].includes(op))return deny();
  if((op==='play'||op==='media')&&!allowed(day))return deny();
  if(!await filmsReady(env))return offline();
  if(!await check({ref,op:'identify'}))return deny();
  if(op==='media')return serveLesson(req,env,day,route.split('.').pop(),{headers:{...headers,...details},json});
  if(op==='save'){
   const saved=await watchState(env,'trial:'+ref,claim.change||{});
   if(!saved.ok&&saved.status!==409)return saved;
   return json({...await saved.json(),trial:true},saved.status)
  }
  const result=await watchState(env,'trial:'+ref);
  return result.ok?json({...await result.json(),trial:true,...(op==='play'?{ref}:{})}):offline()
 }
 const page=route.slice('academia/ensayo/'.length);
 const origin=req.headers.get('origin');
 const redirect=(destination,token='')=>new Response(null,{status:303,headers:{...headers,Location:destination,
  'Set-Cookie':cookie+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(token?3600:0)}});
 if(page==='entrar'){
  if(req.method!=='POST'||origin!==academy||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('content-length'))>1800)return deny();
  const form=new URLSearchParams(await req.text());
  const ticket=await authenticate(form.get('body')||'',form.get('signature'));
  if(ticket?.op!=='screen'||!valid(ticket.trial)||!valid(ticket.nonce)||!await filmsReady(env))return deny();
  const token=await sha(crypto.randomUUID()+crypto.randomUUID());
  const ok=await check({op:'issue',ref:ticket.trial,nonce:ticket.nonce,exp:ticket.exp,hash:await sha(token)});
  return ok?redirect(path,token):deny()
 }
 const token=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);
 if(!valid(token))return !page?redirect(app):deny();
 if(req.method==='POST'&&origin!==site)return deny();
 const exit=page==='salir'&&req.method==='POST';
 const session=await check({op:exit?'exit':'read',hash:await sha(token)});
 if(exit)return redirect(app);
 if(!valid(session?.ref))return !page?redirect(app):deny();
 if(page==='avance'){
  if(req.method==='GET')return watchState(env,'trial:'+session.ref);
  if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||Number(req.headers.get('content-length'))>1500)return deny();
  return watchState(env,'trial:'+session.ref,(await req.json())||{})
 }
 if(req.method!=='GET')return deny();
 if(!page){
  return new Response(shell,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex,nofollow',
   'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self' https://lectorapp.space; base-uri 'none'; object-src 'none'"}})
 }
 const film=page.match(/^clase\/(0|[1-9]|1\d|2[01]|28)\.(jpg|mp4|vtt)$/);
 if(!film)return deny();
 return serveLesson(req,env,+film[1],film[2],{json,headers})
}

// Called only inside the private Durable Object. Record the first authenticated
// tester once. Limit browser sessions and retain consumed nonces only until expiry.
export async function screenAccess(txn,input,now=Date.now()){
 const {op,ref,nonce,exp,hash}=input||{};
 const record=await txn.get('screen')||{sessions:[],used:[]};
 if(op==='identify'){
  if(!valid(ref)||record.ref&&record.ref!==ref)return null;
  if(!record.ref)await txn.put('screen',{...record,ref});
  return {ok:true}
 }
 if(!valid(hash)||!record.ref)return null;
 const sessions=record.sessions.filter(s=>s.until>now);
 if(op==='issue'){
  const used=record.used.filter(x=>x.until>now);
  if(ref!==record.ref||!valid(nonce)||!(exp>now&&exp<=now+60000)||used.some(x=>x.nonce===nonce)||used.length>=30)return null;
  await txn.put('screen',{ref,sessions:[...sessions.slice(-4),{hash,until:now+3600000}],used:[...used,{nonce,until:exp}]});
  return {ok:true}
 }
 if(!sessions.some(x=>x.hash===hash))return null;
 if(op==='exit')await txn.put('screen',{...record,sessions:sessions.filter(x=>x.hash!==hash)});
 return {ref:record.ref}
}

const shell=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Leer con criterio · Prueba privada</title>
<link rel="stylesheet" href="/alumno/aula.css"><link rel="stylesheet" href="/alumno/studio.css"><link rel="stylesheet" href="/alumno/player.css">
<style>@font-face{font-family:Space;src:url(/fonts/SpaceGrotesk.ttf)}*{box-sizing:border-box}body{margin:0}.screenBar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px auto;width:92%;max-width:1030px}.screenBar strong{font-size:18px;letter-spacing:-.06em}.screenBar small{display:block;color:#54685d}.screenBar button{min-height:44px;background:#163e32;color:white;border:0;border-radius:22px;padding:8px 14px}#student{padding-bottom:22px}</style>
<body data-films="1" data-screen="trial" data-view="course"><div class="screenBar"><div><strong>lectorlab ✳</strong><small><a href="/academia/aula/#espacio">Abrir el aula completa ↗</a></small></div>
<form action="salir" method="post"><button>Volver a LectorApp →</button></form></div>
<div id="student"><div id="home">Abriendo las clases…</div><div id="classroom" data-mode="lesson" hidden><main><article id="body"></article></main></div></div>
<script src="/alumno/player.js"></script><script src="/alumno/ensayo.js"></script></body></html>`;

