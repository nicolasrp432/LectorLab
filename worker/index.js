import { preview } from './preview.js';

// Stripe credentials and private downloads never enter the Vite bundle.
const SITE = 'https://lectorlab.nicolasrp432.workers.dev';
const PRODUCT = 'despues-de-leer-128';
const PAGE = SITE + '/tienda/despues-de-leer/';
const ZIP = 'despues-de-leer-128-v1.zip';
const SHA256 = 'a408d73af31d2bc33576ef42dda80a03657c470504e0906df0f8a49e7f09ff82';
const AMOUNT = 990;
const enc = new TextEncoder();
const headers = {'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer'};
const json = (body,status=200,extra={}) => Response.json(body,{status,headers:{...headers,...extra}});
const hex = data => Array.from(new Uint8Array(data), b=>b.toString(16).padStart(2,'0')).join('');
const digest = async data => hex(await crypto.subtle.digest('SHA-256',data));

function configuration(env) {
  const match = /^(?:rk|sk)_(test|live)_[A-Za-z0-9]{12,}$/.exec(env.STRIPE_SECRET_KEY || '');
  if (!match || !env.PACKS || !/^price_[A-Za-z0-9]+$/.test(env.STRIPE_PRICE_ID || '')) return null;
  const mode = match[1];
  return {mode, live:mode==='live', cookie:'__Host-ll-'+mode, price:env.STRIPE_PRICE_ID,
    enabled:env.PACK_SALES===mode && /^whsec_[A-Za-z0-9]{12,}$/.test(env.STRIPE_WEBHOOK_SECRET || '')};
}

async function stripe(env,path,body,idempotencyKey) {
  const opts={headers:{'Stripe-Version':'2026-11-18.endive',Authorization:'Bearer '+env.STRIPE_SECRET_KEY},redirect:'error',signal:AbortSignal.timeout(10000)};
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
function matches(s,cfg) {
  return s?.mode==='payment' && s.livemode===cfg.live && s.currency==='eur' && s.amount_total===AMOUNT &&
    s.metadata?.sku===PRODUCT && s.metadata.price===cfg.price && validId(s.id,cfg);
}
function allowedURL(url) {
  return typeof url==='string' && url.startsWith('https://checkout.stripe.com/');
}
async function pack(env) {
  const file=await env.PACKS.get(ZIP,'arrayBuffer');
  if(!file || file.byteLength!==8474758 || await digest(file)!==SHA256)throw Error('missing_asset');
  return file;
}

// Both the authenticated webhook and the returning browser run this check.
// Never use the cached entitlement alone: refunds and disputes must block downloads.
async function verify(env,cfg,id) {
  const params=new URLSearchParams();
  params.append('expand[]','payment_intent.latest_charge');
  params.append('expand[]','line_items');
  const s=await stripe(env,'checkout/sessions/'+id+'?'+params);
  if (!s || s.status==='expired')return {state:'expired'};
  if (s.id!==id || !matches(s,cfg))return {state:'blocked'};
  if (s.status==='open' && allowedURL(s.url))return {state:'open',url:s.url};
  if (s.status!=='complete' || s.payment_status!=='paid')return {state:'pending'};
  const pi=s.payment_intent, charge=pi?.latest_charge, items=s.line_items;
  if (items?.has_more!==false || items.data?.length!==1 || items.data[0]?.price?.id!==cfg.price ||
      items.data[0].quantity!==1 || pi?.status!=='succeeded' || pi.amount_received!==AMOUNT ||
      pi.currency!=='eur' || pi.livemode!==cfg.live || charge?.paid!==true || charge.captured!==true ||
      charge.refunded!==false || charge.amount_refunded!==0 || charge.disputed!==false) return {state:'blocked'};
  const ref=await digest(enc.encode(id));
  const order={sku:PRODUCT,amount:AMOUNT,currency:'eur',created:s.created,mode:cfg.mode};
  // Deterministic writes make simultaneous redirects and Stripe retries harmless.
  // Download access still works during a transient KV write failure. Webhooks retry.
  return {state:'paid', orderKey:'order:'+ref,order};
}

async function record(env,check) {
  if (!await env.PACKS.get(check.orderKey))await env.PACKS.put(check.orderKey,JSON.stringify(check.order));
}

function attemptCookie(req,cfg) {
  const name=cfg.cookie+'-attempt=';
  const token=(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name))?.slice(name.length);
  return /^[a-f0-9-]{36}$/.test(token||'') ? token : null;
}

async function create(req,env,cfg,id) {
  if(req.headers.get('Origin')!==SITE || req.headers.get('Content-Type')!=='application/json')return json({error:'origin'},403);
  if(!cfg?.enabled)return json({error:'closed'},503);
  const input=await req.json().catch(()=>null);
  const attempt=attemptCookie(req,cfg);
  if(!attempt || input?.mode!==cfg.mode)return json({error:'invalid'},400);
  if(id){
    const previous=await verify(env,cfg,id);
    if(previous.state==='open')return json({url:previous.url});
    if(previous.state!=='expired')return json({state:previous.state},409);
  }
  const price=await stripe(env,'prices/'+cfg.price);
  if(price?.id!==cfg.price || !price.active || price.type!=='one_time' || price.currency!=='eur' ||
      price.unit_amount!==AMOUNT || price.tax_behavior!=='inclusive' || price.livemode!==cfg.live)throw Error('price');
  if(cfg.live)await pack(env);
  const s=await stripe(env,'checkout/sessions',{
    mode:'payment',locale:'es','automatic_tax[enabled]':'true','adaptive_pricing[enabled]':'false',
    'allowed_payment_method_types[0]':'card',
    'line_items[0][price]':cfg.price,'line_items[0][quantity]':'1',
    'metadata[sku]':PRODUCT,'metadata[price]':cfg.price,
    'payment_intent_data[metadata][sku]':PRODUCT,
    success_url:PAGE+'?pago=volver#kit',cancel_url:PAGE+'?pago=cancelado#kit'
  },PRODUCT+'-'+cfg.price+'-'+attempt);
  if(!matches(s,cfg) || !allowedURL(s.url))throw Error('checkout');
  // No session IDs, secrets, emails or download credentials in URLs or localStorage.
  return json({url:s.url},200,{'Set-Cookie':cfg.cookie+'='+s.id+'; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax'});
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

async function webhook(req,env,cfg) {
  if(!cfg || !env.STRIPE_WEBHOOK_SECRET)return json({error:'closed'},503);
  if(!req.headers.has('Stripe-Signature') || Number(req.headers.get('Content-Length'))>1048576)return json({error:'signature'},400);
  const raw=await req.text();
  if(!await signed(raw,req.headers.get('Stripe-Signature'),env.STRIPE_WEBHOOK_SECRET))return json({error:'signature'},400);
  const event=JSON.parse(raw);
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type))return json({received:true});
  const s=event.data?.object;
  if(event.livemode!==cfg.live || !matches(s,cfg))return json({ignored:true});
  const check=await verify(env,cfg,s.id);
  if(check.state==='pending')return json({error:'pending'},503);
  if(check.state==='paid')await record(env,check);
  return json({received:true});
}

async function handle(req,env,path) {
  if(path.startsWith('pruebas/')) return preview(req,env,path,{SITE,json,digest,headers,signed,validId});
  const cfg=configuration(env);
  if(path==='webhook' && req.method==='POST')return webhook(req,env,cfg);
  const id=cfg && getId(req,cfg);
  if(path==='iniciar' && req.method==='POST')return create(req,env,cfg,id);
  if(req.method!=='GET')return json({error:'method'},405);
  if(path==='estado'){
    const check=id ? await verify(env,cfg,id) : {state:'none'};
    if(check.state==='paid')await record(env,check).catch(()=>{});
    const ready=cfg?.enabled && (!cfg.live || (await env.PACKS.get('ready:'+ZIP))===SHA256);
    const extra={};
    if(ready && (!attemptCookie(req,cfg) || check.state==='expired')){
      extra['Set-Cookie']=cfg.cookie+'-attempt='+crypto.randomUUID()+'; Path=/; Max-Age=86400; Secure; HttpOnly; SameSite=Lax';
    }
    return json({mode:ready?cfg.mode:'closed',state:check.state,paidMode:check.state==='paid'?cfg.mode:undefined},200,extra);
  }
  if(path==='descargar'){
    if(!id || (await verify(env,cfg,id)).state!=='paid')return json({error:'payment_required'},403);
    const file=cfg.live?await pack(env):'LectorLab · Pago de prueba confirmado. No se ha cobrado dinero. El contenido de pago permanece protegido.';
    return new Response(file,{headers:{...headers,
      'Content-Type':cfg.live?'application/zip':'text/plain; charset=utf-8',
      'Content-Disposition':'attachment; filename="'+(cfg.live?'LectorLab-Despues-de-leer.zip':'LectorLab-prueba.txt')+'"'}});
  }
  return json({error:'not_found'},404);
}
export default {
  async fetch(req,env) {
    const url=new URL(req.url);
    if(!url.pathname.startsWith('/api/pack/'))return env.ASSETS.fetch(req);
    if(url.origin!==SITE)return json({mode:'closed',state:'none'},url.pathname.endsWith('/estado')?200:403);
    try{return await handle(req,env,url.pathname.slice('/api/pack/'.length));}
    catch{return json({error:'temporarily_unavailable'},503);}
  }
};
