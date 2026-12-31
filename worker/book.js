// Fixed receiver. Never accept a buyer, target, entitlement or duration from the browser.
const endpoint='https://bxrofvzuvjxefpjcplof.supabase.co/functions/v1/lectorlab-book';
// The receiver decides the term from the signed product.
// The receiver's two voucher codes grant only 30/365 days of Premium.
// The shop independently authorizes video via the actual paid SKU.
const vouchers=new Map([
  ['despues-de-leer-128','despues-de-leer-128'],
  ['despues-de-leer-anual','leer-con-criterio-completo'],
  ['leer-con-criterio-completo','leer-con-criterio-completo']
]);
const enc=new TextEncoder();
const chargeId=value=>typeof value==='string' && /^ch_[a-zA-Z0-9]{10,100}$/.test(value);

export function bookReady(env) {
  return env.LECTORLAB_BOOK_MODE==='live' && typeof env.LECTORLAB_BOOK_SECRET==='string' &&
    env.LECTORLAB_BOOK_SECRET.length>=32 && env.LECTORLAB_BOOK_SECRET!==env.PACK_LINK_SECRET &&
    env.LECTORLAB_BOOK_SECRET!==env.STRIPE_WEBHOOK_SECRET;
}

async function send(env, payload) {
  if(!bookReady(env)) throw Error('book_unconfigured');
  const body=JSON.stringify(payload);
  const ts=String(Math.floor(Date.now()/1000));
  const key=await crypto.subtle.importKey('raw',enc.encode(env.LECTORLAB_BOOK_SECRET),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const bytes=await crypto.subtle.sign('HMAC',key,enc.encode(ts+'.'+body));
  const signature=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  const response=await fetch(endpoint,{
    method:'POST',body,redirect:'manual',signal:AbortSignal.timeout(8500),
    headers:{'content-type':'application/json','x-lectorlab-time':ts,'x-lectorlab-signature':signature}
  });
  await response.body?.cancel();
  return response.status;
}

// The receiver checks the signature BEFORE validating the product. A deliberately
// incomplete envelope must get 400, never 401/503, and cannot reach its RPC.
export async function checkReceiver(env) {
  if(await send(env,{mode:'live',probe:true})!==400)throw Error('book_receiver');
}

async function receipt(env,digest,id,email,revoked,product) {
  if(!chargeId(id))throw Error('book_charge');
  const charge=await digest(enc.encode(id));
  if(!revoked && (typeof email!=='string'|| !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email.trim())))
    throw Error('book_email');
  const buyer=revoked?null:await digest(enc.encode(email.trim().toLowerCase()));
  // The receiving database serializes redemption, deduplicates by charge and
  // preserves a revocation even when the refund arrives before the purchase.
  const status=await send(env,{mode:'live',product,charge,buyer,revoked});
  if(status!==204)throw Error('book_delivery');
}

export async function grantBook(env,digest,check) {
  if(check.state!=='paid'||check.order.mode!=='live'||!vouchers.has(check.order.sku))throw Error('book_order');
  const key='book:v1:'+check.ref;
  if(await env.PACKS.get(key))return;
  await receipt(env,digest,check.chargeId,check.email,false,vouchers.get(check.order.sku));
  await env.PACKS.put(key,'1',check.forever?undefined:{expiration:check.expires});
}

export async function revokeBook(env,digest,event,stripe) {
  if(event.livemode!==true)return;
  const object=event.data?.object;
  const dispute=event.type==='charge.dispute.created';
  const id=dispute ? object?.charge : object?.id;
  if(!chargeId(id))throw Error('book_reversal');
  // A dispute references its charge. Use the original PaymentIntent metadata
  // copied onto that charge, so other purchases/subscriptions are untouched.
  const charge=dispute ? await stripe(env,'charges/'+id) : object;
  if(!charge||charge.id!==id||charge.livemode!==true)throw Error('book_source');
  const product=charge.metadata?.sku;
  if(!vouchers.has(product))return;
  if(!dispute && !charge.refunded && !(charge.amount_refunded>0))return;
  await receipt(env,digest,id,null,true,vouchers.get(product));
}
