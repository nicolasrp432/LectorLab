import { readerEdition } from './reader-edition.js';
const readerArchive={file:'LectorLab-Despues-de-leer.zip',size:8660177,hash:'1536e621e97a31e90208d81776b5ad31010eaad43bca469af5dc61270a62391f'};
export { StudentState } from './student-state.js';
import { courseRoute, indexCourse } from './course.js';
import { academyReady, serveAcademy } from './academy.js';
import { lessonRoute, serveLesson, filmsReady } from './lessons.js';
import { bookReady, checkReceiver, grantBook, revokeBook } from './book.js';
import { preview } from './preview.js';
import { filmSizes, serveFilm } from './film.js';
import { packs, legacyBook, archive } from './packs.js';
import { deliver, mailReady, redeem, deliveryKey, notification } from './delivery.js';
import { STORE_ORIGIN as SITE, PREVIEW_ORIGIN } from '../src/data/origins.js';

const lifetime = 30 * 86400;
const day = 86400;
// Course purchases do not expire. This date only keeps the signed link stable.
const century = 100 * 365 * day;
const longest = 400 * day; // Browsers cap cookies here. The mail link renews them.
const prices = {libro:'STRIPE_PRICE_ID', cuadernos:'STRIPE_NOTEBOOKS_PRICE_ID',
  curso:'STRIPE_COURSE_PRICE_ID', completo:'STRIPE_COMPLETE_PRICE_ID'};
const now = () => Math.floor(Date.now()/1000);
const enc = new TextEncoder();
const headers = {'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer'};
const json = (body,status=200,extra={}) => Response.json(body,{status,headers:{...headers,...extra}});
const hex = data => Array.from(new Uint8Array(data), b=>b.toString(16).padStart(2,'0')).join('');
const digest = async data => hex(await crypto.subtle.digest('SHA-256',data));
// Public conversion reference only. Never return the private order key or checkout ID.
const conversion = (id,offer) => digest(enc.encode('ll-conversion-v1:'+id)).then(eventID=>({
  eventID, sku:offer.sku, value:offer.amount/100
})).catch(()=>undefined);

function configuration(env, kind) {
  const match = /^(?:rk|sk)_(test|live)_[A-Za-z0-9]{12,}$/.exec(env.STRIPE_SECRET_KEY || '');
  const price = env[prices[kind]];
  if (!match || !env.PACKS || !/^price_[A-Za-z0-9]+$/.test(price || '')) return null;
  const mode = match[1], live = mode === 'live';
  // Closing sales never cancels fulfillment or an existing customer's access.
  const otherPrice = kind==='libro' ? env.STRIPE_NOTEBOOKS_PRICE_ID : env.STRIPE_PRICE_ID;
  const course = !!packs[kind].films;
  const unique = Object.keys(prices).every(k=>k===kind || env[prices[k]]!==price);
  const enabled = course
    ? live && env.COURSE_SALES==='live-v1' && (kind!=='completo'||bookReady(env)) && mailReady(env) && unique
    : live
    ? env.PACK_SALES==='live-v2' && (kind!=='libro'||bookReady(env)) && mailReady(env) && price!==otherPrice && /^price_[A-Za-z0-9]+$/.test(otherPrice || '')
    : env.PACK_SALES==='test';
  return {mode,live,kind,price,offer:packs[kind],cookie:'__Host-ll-'+mode+(kind==='libro'?'':'-'+kind),
    enabled:enabled && /^whsec_[A-Za-z0-9]{12,}$/.test(env.STRIPE_WEBHOOK_SECRET || '')};
}

async function stripe(env,path,body,idempotencyKey) {
  const opts={headers:{'Stripe-Version':'2026-11-18.endive',Authorization:'Bearer '+env.STRIPE_SECRET_KEY},redirect:'manual',signal:AbortSignal.timeout(10000)};
  if (body) {
    opts.method='POST';
    opts.body=new URLSearchParams(body);
    opts.headers['Idempotency-Key']=idempotencyKey;
  }
  const r=await fetch('https://api.stripe.com/v1/'+path,opts);
  if (!r.ok) {
    if (!body && r.status===404) return null;
    throw Error('stripe');
  }
  return r.json();
}

function validId(id,cfg) {
  return typeof id==='string' && id.startsWith('cs_'+cfg.mode+'_') && /^cs_(test|live)_[a-zA-Z0-9]{12,180}$/.test(id);
}
function getId(req,cfg) {
  const cookie=(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cfg.cookie+'='));
  const id=cookie?.slice(cfg.cookie.length+1);
  return validId(id,cfg) ? id : null;
}
function orderOffer(s,cfg) {
  return cfg.kind==='libro' && s?.metadata?.sku===legacyBook.sku ? legacyBook : cfg.offer;
}
function matches(s,cfg,offer=cfg.offer) {
  return s?.mode==='payment' && s.livemode===cfg.live && s.currency==='eur' && s.amount_total===offer.amount &&
    s.metadata?.sku===offer.sku && s.metadata.price===cfg.price && validId(s.id,cfg);
}
function allowedURL(url) {
  return typeof url==='string' && url.startsWith('https://checkout.stripe.com/');
}
// Both the authenticated webhook and the returning browser run this check.
// Never use the cached entitlement alone: refunds and disputes must block downloads.
async function verify(env,cfg,id) {
  const params=new URLSearchParams();
  params.append('expand[]','payment_intent.latest_charge');
  params.append('expand[]','line_items');
  const s=await stripe(env,'checkout/sessions/'+id+'?'+params);
  if (!s || s.status==='expired')return {state:'expired'};
  const offer=orderOffer(s,cfg);
  if (s.id!==id || !matches(s,cfg,offer))return {state:'blocked'};
  if (s.status==='open' && allowedURL(s.url))return offer===legacyBook?{state:'expired'}:{state:'open',url:s.url};
  if (s.status!=='complete' || s.payment_status!=='paid')return {state:'pending'};
  const pi=s.payment_intent, charge=pi?.latest_charge, items=s.line_items;
  const line=items?.data?.[0]?.price;
  // A new one-time price on the existing book product. Old orders keep their exact price ID.
  const validPrice=offer===packs.libro && cfg.live
    ? /^prod_[a-zA-Z0-9]+$/.test(s.metadata.product||'') && line?.product===s.metadata.product &&
      line.type==='one_time' && line.unit_amount===offer.amount && line.currency==='eur' && line.tax_behavior==='inclusive'
    : line?.id===cfg.price;
  if (!validPrice || items?.has_more!==false || items.data?.length!==1 ||
      items.data[0].quantity!==1 || pi?.status!=='succeeded' || pi.amount_received!==offer.amount ||
      pi.currency!=='eur' || pi.livemode!==cfg.live || charge?.paid!==true || charge.captured!==true ||
      charge.refunded!==false || charge.amount_refunded!==0 || charge.disputed!==false) return {state:'blocked'};
  const start=charge.created ?? s.created, forever=!!cfg.offer.forever;
  const expires=start+(forever?century:lifetime);
  if(cfg.live && (!Number.isSafeInteger(expires) || expires<=now() || s.created>now()+300))return {state:'expired'};
  const ref=await digest(enc.encode(id));
  const order={sku:offer.sku,amount:offer.amount,currency:'eur',created:s.created,mode:cfg.mode};
  // Deterministic writes make simultaneous redirects and Stripe retries harmless.
  // Download access still works during a transient KV write failure. Webhooks retry.
  return {state:'paid', offer,orderKey:'order:'+ref,order,ref,expires,start,forever,chargeId:charge.id,email:s.customer_details?.email};
}

async function record(env,check) {
  if (!await env.PACKS.get(check.orderKey))await env.PACKS.put(check.orderKey,JSON.stringify(check.order));
}

const privateOrder=(check,cfg,id)=>({...check,offer:check.offer,id,site:SITE,mode:'live'});
const noticeTime=(check,type)=>type==='review'?check.start+7*day:check.expires-3*day;
const until=check=>check.forever?undefined:{expiration:check.expires};
const jobKey=(check,type)=>'follow:'+noticeTime(check,type)+':'+type+':'+check.ref;
async function enqueue(env,check,cfg,id,type){
  const key=jobKey(check,type);
  if(!await env.PACKS.get(key)){
    await env.PACKS.put(key,JSON.stringify({id,kind:cfg.kind,requested:now()}),until(check));
  }
}

// Sorted, time-prefixed keys keep future orders out of the Stripe request budget.
// The job contains no customer address. Recheck payment and consent at send time.
async function dueNotices(env){
  if(!env.PACKS||!mailReady(env)||!configuration(env,'libro')?.live)return;
  const {keys}=await env.PACKS.list({prefix:'follow:',limit:8});
  let failures=0;
  for(const {name} of keys){
    const [,time,type,ref]=name.split(':');
    if(Number(time)>now())break;
    try {
      const job=JSON.parse(await env.PACKS.get(name));
      if(!job)continue;
      const cfg=configuration(env,job.kind);
      if(!cfg?.live||!validId(job.id,cfg))throw Error('configuration');
      const check=await verify(env,cfg,job.id);
      if(check.state==='paid'&&check.ref===ref&&jobKey(check,type)===name&&
        now()-Number(time)<2*day&&await env.PACKS.get(deliveryKey('live',ref))&&
        !(type==='expiry'&&await env.PACKS.get('saved:'+ref))&&
        !(type==='review'&&await env.PACKS.get('optout:'+ref))){
        await notification(env,privateOrder(check,cfg,job.id),type);
      }
      await env.PACKS.delete(name);
    }catch{
      failures++;
      if(now()-Number(time)>=2*day)await env.PACKS.delete(name);
    }
  }
  if(failures)throw Error('notice_retry');
}

async function manageMail(req,env,cfg,id){
  if(!cfg?.live||!id||req.headers.get('Origin')!==SITE||
    req.headers.get('Content-Type')!=='application/json'||Number(req.headers.get('Content-Length'))>128)
    return json({error:'private'},403);
  const action=(await req.json().catch(()=>null))?.action;
  if(!['resend','review','cancel'].includes(action))return json({error:'action'},400);
  const check=await verify(env,cfg,id);
  if(check.state!=='paid'||!await env.PACKS.get(deliveryKey('live',check.ref)))return json({error:'private'},403);
  if(action==='resend'){
    const sent=await notification(env,privateOrder(check,cfg,id),'resend',Math.floor(now()/day));
    return json({sent});
  }
  if(action==='cancel'){
    await env.PACKS.put('optout:'+check.ref,'1',until(check));
    await env.PACKS.delete(jobKey(check,'review'));
    return json({review:'cancelled'});
  }
  if(now()>=noticeTime(check,'review')||await env.PACKS.get('optout:'+check.ref))
    return json({error:'closed'},409);
  await enqueue(env,check,cfg,id,'review');
  return json({review:'requested'});
}

function attemptCookie(req,cfg) {
  const name=cfg.cookie+'-attempt=';
  const token=(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name))?.slice(name.length);
  return /^[a-f0-9-]{36}$/.test(token||'') ? token : null;
}

// Never sell the course before both the private classroom and the films are in place.
async function saleReady(env,cfg,academy) {
  if(!cfg?.enabled)return false;
  if(cfg.offer.films || (cfg.live && cfg.kind==='libro')){
    if(!(academy ?? await academyReady(env)))return false;
  }
  return !(cfg.offer.films || (cfg.live && cfg.offer.videoPass)) || filmsReady(env);
}
// Use the verified edition: only the annual pack includes temporary video access.
async function academyAccess(req,env,kinds) {
  for (const kind of kinds) {
    const cfg = configuration(env,kind);
    const id = cfg?.live && getId(req,cfg);
    const check = id && await verify(env,cfg,id);
    if (check?.state==='paid') return {check,films:!!(check.offer.films || check.offer.videoPass)};
  }
  return null;
}

async function create(req,env,cfg,id) {
  if(req.headers.get('Origin')!==SITE || req.headers.get('Content-Type')!=='application/json')return json({error:'origin'},403);
  if(!await saleReady(env,cfg))return json({error:'closed'},503);
  const input=await req.json().catch(()=>null);
  const attempt=attemptCookie(req,cfg);
  if(!attempt || input?.mode!==cfg.mode)return json({error:'invalid'},400);
  if(cfg.live && cfg.kind==='libro' && input.edition!==cfg.offer.sku)return json({error:'refresh'},409);
  if(id){
    const previous=await verify(env,cfg,id);
    if(previous.state==='open')return json({url:previous.url});
    if(previous.state!=='expired')return json({state:previous.state},409);
  }
  const annual=cfg.live && cfg.kind==='libro';
  const price=await stripe(env,'prices/'+cfg.price);
  if(price?.id!==cfg.price || !price.active || price.type!=='one_time' || price.currency!=='eur' ||
      price.unit_amount!==(annual?legacyBook.amount:cfg.offer.amount) || price.tax_behavior!=='inclusive' || price.livemode!==cfg.live)throw Error('price');
  if(annual && !/^prod_[A-Za-z0-9]+$/.test(price.product||''))throw Error('product');
  if(cfg.live && cfg.offer.file)await archive(env,cfg.offer,digest);
  if(cfg.live && cfg.offer.premium)await checkReceiver(env);
  const page=SITE+'/tienda/'+cfg.offer.slug+'/';
  const s=await stripe(env,'checkout/sessions',{
    mode:'payment',locale:'es','automatic_tax[enabled]':'true','adaptive_pricing[enabled]':'false',
    integration_identifier:'lectorlab_packs_mzqkvhpa',
    ...(annual?{
      'line_items[0][price_data][product]':price.product,
      'line_items[0][price_data][currency]':'eur',
      'line_items[0][price_data][tax_behavior]':'inclusive',
      'line_items[0][price_data][unit_amount]':String(cfg.offer.amount),
      'metadata[product]':price.product,
      'custom_text[submit][message]':'Pago único. Libro digital, 30 días de Academia con 23 vídeos y 12 meses de LectorApp Premium desde la activación. Sin renovación automática.'
    }:{'line_items[0][price]':cfg.price}),
    'line_items[0][quantity]':'1',
    'metadata[sku]':cfg.offer.sku,'metadata[price]':cfg.price,
    'payment_intent_data[metadata][sku]':cfg.offer.sku,
    success_url:page+'?pago=volver#kit',cancel_url:page+'?pago=cancelado#kit'
  },cfg.offer.sku+'-'+cfg.price+'-'+attempt);
  if(!matches(s,cfg) || s.status!=='open' || !allowedURL(s.url))throw Error('checkout');
  // Only an HttpOnly cookie carries the checkout ID back to this site.
  return json({url:s.url,conversion:cfg.live ? await conversion(s.id,cfg.offer) : undefined},200,{'Set-Cookie':cfg.cookie+'='+s.id+'; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax'});
}

async function signed(raw,signature,secret) {
  if (!signature || !secret || signature.length>2048) return false;
  const fields=signature.split(',').map(p=>p.trim().split('='));
  const ts=fields.find(([k])=>k==='t')?.[1];
  if (!/^\d{10}$/.test(ts||'') || Math.abs(Date.now()/1000-Number(ts))>300) return false;
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  for(const [k,v] of fields) {
    if(k!=='v1' || !/^[0-9a-f]{64}$/i.test(v||''))continue;
    const bytes=Uint8Array.from(v.match(/../g),b=>parseInt(b,16));
    if(await crypto.subtle.verify('HMAC',key,bytes,enc.encode(ts+'.'+raw)))return true;
  }
  return false;
}

async function webhook(req,env) {
  if(!env.STRIPE_WEBHOOK_SECRET)return json({error:'closed'},503);
  if(!req.headers.has('Stripe-Signature') || Number(req.headers.get('Content-Length'))>1048576)return json({error:'signature'},400);
  const raw=await req.text();
  if(!await signed(raw,req.headers.get('Stripe-Signature'),env.STRIPE_WEBHOOK_SECRET))return json({error:'signature'},400);
  const event=JSON.parse(raw);
  if(['charge.refunded','charge.dispute.created'].includes(event.type)){
    if(configuration(env,'libro')?.live)await revokeBook(env,digest,event,stripe);
    else if(event.livemode===true)return json({error:'configuration'},503);
    return json({received:true});
  }
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type))return json({received:true});
  const s=event.data?.object;
  const kind=s?.metadata?.sku===legacyBook.sku?'libro':Object.keys(packs).find(k=>packs[k].sku===s?.metadata?.sku);
  if(!kind || s.metadata?.channel==='sandbox-preview')return json({ignored:true});
  const cfg=configuration(env,kind);
  if(!cfg)return json({error:'configuration'},503);
  if(event.livemode!==cfg.live || !matches(s,cfg,orderOffer(s,cfg)))return json({ignored:true});
  const check=await verify(env,cfg,s.id);
  if(check.state==='pending')return json({error:'pending'},503);
  if(check.state==='paid'){
    await record(env,check);
    if(cfg.live){
      // Neither channel should suppress the other. A failure lets Stripe retry.
      const jobs=[deliver(env,privateOrder(check,cfg,s.id),digest),indexCourse(env,cfg,check,s.id)];
      if(cfg.offer.premium)jobs.push(grantBook(env,digest,check));
      const results=await Promise.allSettled(jobs);
      const failed=['mail','academy','premium'].filter((_,j)=>results[j]?.status==='rejected');
      if(failed.length){
        // Safe operational diagnostics in Stripe. No credentials, account IDs or addresses.
        return json({error:'fulfillment',failed},503);
      }
      if(!check.forever&&now()<noticeTime(check,'expiry'))await enqueue(env,check,cfg,s.id,'expiry');
    }
  }
  return json({received:true});
}

async function handle(req,env,path) {
  if(path==='academia/enlace'||path==='academia/avance'||path.startsWith('academia/video/')||path.startsWith('academia/ensayo/'))
    return courseRoute(req,env,path,{verify,configuration,academyReady,filmsReady,academyAccess,serveLesson,json,headers});
  if(path.startsWith('pruebas/')) return preview(req,env,path,{SITE:PREVIEW_ORIGIN,json,digest,headers,signed,validId});
  if(path==='webhook' && req.method==='POST')return webhook(req,env);
  const lesson = /^academia\/(aula|archivo|estado)$/.exec(path);
  if (lesson) {
    const sync = lesson[1]==='estado';
    if (req.method!=='GET' && !(sync && req.method==='POST')) return json({error:'method'},405);
    if (req.method==='POST' && (req.headers.get('Origin')!==SITE ||
        req.headers.get('Content-Type')!=='application/json'))return json({error:'origin'},403);
    const access = await academyAccess(req,env,['completo','curso','libro']);
    if (!access)return json({error:'payment_required'},403);
    const {check} = access;
    if (sync) {
      if (!env.STUDENT_STATE || !await academyReady(env))return json({error:'closed'},404);
      const owner = await digest(enc.encode('alumno:v1:'+check.ref));
      const stub = env.STUDENT_STATE.get(env.STUDENT_STATE.idFromName(owner));
      return stub.fetch('https://student.internal/state',{
        method:req.method,headers:{'x-reader':owner,'Content-Type':'application/json'},
        body:req.method==='POST'?await req.text():undefined
      });
    }
    return serveAcademy(lesson[1],env,{headers,digest,json,films:access.films});
  }
  const film = lessonRoute.exec(path);
  if (film) {
    if (req.method!=='GET') return json({error:'method'},405);
    if (!(await academyAccess(req,env,['completo','curso','libro']))?.films)return json({error:'payment_required'},403);
    if (!await academyReady(env))return json({error:'not_available'},404);
    return serveLesson(req,env,Number(film[1]),film[2],{headers,json});
  }
  const route=/^(?:(cuadernos|curso|completo)\/)?(estado|iniciar|descargar|recuperar|correo)$/.exec(path);
  if(!route)return json({error:'not_found'},404);
  const cfg=configuration(env,route[1]||'libro');
  path=route[2];
  if(path==='recuperar' && req.method==='POST'){
    if(!cfg?.live)return json({error:'closed'},503);
    const grant=await redeem(req,env,cfg.offer,'live',SITE,digest,cfg.kind==='libro'?legacyBook:null);
    if(!grant || !validId(grant.id,cfg))return json({error:'link'},403);
    const check=await verify(env,cfg,grant.id);
    if(check.state!=='paid'||check.order.sku!==grant.sku)return json({error:'revoked'},403);
    const age=Math.min(grant.expires-now(),check.expires-now(),longest);
    if(age<=0)return json({error:'expired'},403);
    return json({ok:true},200,{'Set-Cookie':cfg.cookie+'='+grant.id+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax'});
  }
  const id=cfg && getId(req,cfg);
  if(path==='correo' && req.method==='POST')return manageMail(req,env,cfg,id);
  if(path==='iniciar' && req.method==='POST')return create(req,env,cfg,id);
  if(req.method!=='GET')return json({error:'method'},405);
  if(path==='estado'){
    const check=id ? await verify(env,cfg,id) : {state:'none'};
    if(check.state==='paid')await Promise.all([record(env,check),indexCourse(env,cfg,check,id)]).catch(()=>{});
    const academy=cfg?.live && (cfg.kind==='libro' || cfg.offer.films)
      ? await academyReady(env).catch(()=>false) : undefined;
    const ready=await saleReady(env,cfg,academy).catch(()=>false);
    const extra={};
    if(ready && (!attemptCookie(req,cfg) || check.state==='expired')){
      extra['Set-Cookie']=cfg.cookie+'-attempt='+crypto.randomUUID()+'; Path=/; Max-Age=86400; Secure; HttpOnly; SameSite=Lax';
    }
    const result={mode:ready?cfg.mode:'closed',state:check.state};
    if ((cfg?.kind==='libro' || cfg?.offer.films) && cfg.live && env.ACADEMY_EDITION==='criterio-v1') {
      result.academy=academy;
    }
    if(check.state==='paid'){
      result.paidMode=cfg.mode;
      if(cfg.live){
        result.conversion=await conversion(id,check.offer);
        const {file,size,hash}=check.offer.videoPass?readerArchive:cfg.offer;
        if(file)result.archive={file,size,hash};
        if(!check.forever)result.expires=check.expires;
        if(cfg.offer.premium){
          result.premium=check.offer.premium;
          result.videoPass=!!check.offer.videoPass && !!academy && await filmsReady(env);
          // Only show a masked hint to a browser with a verified paid order.
          const parts=check.email?.trim().split('@');
          if(parts?.length===2 && parts[0] && parts[1])result.buyerHint=parts[0][0]+'•••@'+parts[1][0]+'•••';
          result.book=await grantBook(env,digest,check).then(()=> 'ready',()=> 'pending');
        }
        result.mail=await env.PACKS.get(deliveryKey('live',check.ref)).catch(()=>null) ? 'accepted' : 'pending';
        if(result.mail==='accepted'&&now()<noticeTime(check,'review')){
          result.review=await env.PACKS.get('optout:'+check.ref)?'cancelled':
            await env.PACKS.get(jobKey(check,'review'))?'requested':'available';
        }
      }
    }
    return json(result,200,extra);
  }
  if(path==='descargar'){
    if(cfg && !cfg.offer.file)return json({error:'not_found'},404);
    const check=id&&await verify(env,cfg,id);
    if(check?.state!=='paid')return json({error:'payment_required'},403);
    let file=cfg.live?await archive(env,cfg.offer,digest):'LectorLab · Pago de prueba confirmado. No se ha cobrado dinero. El contenido de pago permanece protegido.';
    if(cfg.live && check.offer.videoPass){
      file=await readerEdition(file);
      if(file.length!==readerArchive.size || await digest(file)!==readerArchive.hash)throw Error('delivery_integrity');
    }
    if(cfg.live)await env.PACKS.put('saved:'+check.ref,'1',until(check)).catch(()=>{});
    return new Response(file,{headers:{...headers,
      'Content-Type':cfg.live?'application/zip':'text/plain; charset=utf-8',
      'Content-Disposition':'attachment; filename="'+(cfg.live?(check.offer.videoPass?readerArchive.file:cfg.offer.file):'LectorLab-prueba.txt')+'"'}});
  }
  return json({error:'not_found'},404);
}
import {watchClock,clockProof} from './peter-clock.js';
export default {
  async scheduled(event,env){
    if(event.cron==='*/5 * * * *'){
      // Watchdog for missed alarms. The registry also deduplicates sends by ETag.
      await watchClock(env);
      return
    }
    await dueNotices(env)
  },
  async fetch(req,env) {
    const url=new URL(req.url);
    if(url.origin===SITE && url.pathname==='/academia/aula/' && req.method==='GET'){
      // Serve the paid classroom at its canonical URL. Never cache purchase-specific HTML.
      if(url.searchParams.get('cuenta')!=='1'){
        try{
          const access=await academyAccess(req,env,['completo','curso','libro']);
          if(access){
            const room=await serveAcademy('aula',env,{headers,digest,json,films:access.films});
            if(room.ok)return room;
          }
        }catch{ /* Provide recovery links if a dependency is temporarily unavailable. */ }
      }
      const fallback=await env.ASSETS.fetch(req);
      const page=new Response(fallback.body,fallback);
      page.headers.set('Cache-Control','private, no-store');
      return page;
    }
    if (filmSizes.has(url.pathname))
      return serveFilm(req,env.ASSETS);
    if(!url.pathname.startsWith('/api/pack/'))return env.ASSETS.fetch(req);
    const expected=url.pathname.startsWith('/api/pack/pruebas/') ? PREVIEW_ORIGIN : SITE;
    if(url.origin!==expected)return json({mode:'closed',state:'none'},url.pathname.endsWith('/estado')?200:403);
    if(url.pathname==='/api/pack/peter/salud'&&req.method==='GET'){
      const pulse=await watchClock(env).catch(()=>null);
      if(pulse)return json({service:'peter',ready:pulse.ready,stage:pulse.stage});
      return json({service:'peter',ready:false,stage:'waiting'})
    }
    if(url.pathname==='/api/pack/peter/verify'){
      const valid=req.method==='POST'&&await clockProof(req,env);
      return json({valid},valid?200:403)
    }
    try{return await handle(req,env,url.pathname.slice('/api/pack/'.length));}
    catch{return json({error:'temporarily_unavailable'},503);}
  }
};
