// Private QA only. The test Payment Link and its reference are public identifiers.
// Neither authorizes delivery without the original browser and the signed event.
const offers = {
  "libro": {
    "file": "LectorLab-Despues-de-leer-v2.zip",
    "size": 8599835,
    "hash": "f5425a70591700c22ce1cda340504793bac07cce69df497a20391249fa2e7afc",
    "chunks": 4,
    "sku": "despues-de-leer-128",
    "price": "price_1Uo44aHEDV8FYrLZQ5w6YEGu",
    "amount": 990,
    "link": "plink_1Uo46yHEDV8FYrLZyeAhDZbu",
    "url": "https://buy.stripe.com/test_3cI6oHfOZedefbQbqB8bS00"
  },
  "cuadernos": {
    "file": "LectorLab-Cuadernos-v2.zip",
    "size": 1075866,
    "hash": "090c1608189df72e0a8579c7f581d85c9aea3ee530fc8c4da62a794b93cd1941",
    "chunks": 1,
    "sku": "cuadernos-lectorlab",
    "price": "price_1Uow2zHEDV8FYrLZtb4CTEve",
    "amount": 1900,
    "link": "plink_1UowAFHEDV8FYrLZ0k4bHYeZ",
    "url": "https://buy.stripe.com/test_5kQ00jfOZglmbZE8ep8bS01"
  }
};
const codeHash = 'b2187b328f8969c88bfa08f6eb05ab65af4a52d97106f55fda3f27439bc7f2ec';
const ttl = 86400;
const encoder = new TextEncoder();
const refFor = (kind, token, digest) => digest(encoder.encode(kind+':'+token));

async function archive(env, offer, digest) {
  const bytes = new Uint8Array(offer.size);
  let offset = 0;
  for (let i=0; i<offer.chunks; i++) {
    const key = offer.file+'.b64'+(offer.chunks>1 ? '.'+i : '');
    const part = await env.PACKS.get(key,'text');
    if (!part) throw Error('missing');
    if (bytes.setFromBase64) {
      const result = bytes.subarray(offset).setFromBase64(part);
      if (result.read !== part.length) throw Error('length');
      offset += result.written;
    } else {
      const decoded = atob(part);
      for (let j=0; j<decoded.length; j++) bytes[offset++] = decoded.charCodeAt(j);
    }
  }
  if (offset!==offer.size || await digest(bytes)!==offer.hash) throw Error('integrity');
  return bytes;
}

async function event(req, env, {json,signed,validId}) {
  const sig = req.headers.get('Stripe-Signature');
  if (!sig || Number(req.headers.get('Content-Length'))>1048576) return json({error:'signature'},400);
  const raw = await req.text();
  if (!await signed(raw,sig,env.STRIPE_PACK_TEST_SIGNING_SECRET)) return json({error:'signature'},400);
  const e = JSON.parse(raw);
  const s = e.data?.object;
  const offer = Object.values(offers).find(p=>p.link===s?.payment_link);
  if (!offer || e.livemode!==false || s.livemode!==false || s.mode!=='payment' ||
      !validId(s.id,{mode:'test'}) || s.status!=='complete' || s.payment_status!=='paid' ||
      !['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(e.type) ||
      s.currency!=='eur' || s.amount_total!==offer.amount || s.metadata?.sku!==offer.sku ||
      s.metadata.price!==offer.price || s.metadata.channel!=='sandbox-preview' ||
      !/^[a-f0-9]{64}$/.test(s.client_reference_id)) return json({ignored:true});
  // Write only a SKU. Return and event can arrive in either order. The issued
  // record expires independently, so a replay cannot extend download access.
  await env.PACKS.put('qa:paid:'+s.client_reference_id,offer.sku,{expirationTtl:ttl});
  return json({received:true});
}

export async function preview(req, env, path, helpers) {
  const {SITE,json,digest,headers} = helpers;
  if (!env.STRIPE_PACK_TEST_SIGNING_SECRET || !env.PACKS)
    return path.endsWith('/estado') ? json({mode:'closed',state:'none'}) : json({error:'closed'},503);
  if (path==='pruebas/eventos' && req.method==='POST') return event(req,env,helpers);
  const route = /^pruebas\/(libro|cuadernos)\/(estado|iniciar|descargar)$/.exec(path);
  if (!route) return json({error:'not_found'},404);
  const [,kind,action] = route;
  const offer = offers[kind];
  const name = '__Host-ll-prueba-'+kind+'=';
  if (action==='iniciar' && req.method==='POST') {
    if (req.headers.get('Origin')!==SITE || req.headers.get('Content-Type')!=='application/json' ||
        Number(req.headers.get('Content-Length'))>512) return json({error:'origin'},403);
    const input = await req.json().catch(()=>null);
    if (typeof input?.code!=='string' || input.code.length!==32 ||
        await digest(encoder.encode(input.code))!==codeHash) return json({error:'private'},403);
    await archive(env,offer,digest);
    const token = crypto.randomUUID();
    const ref = await refFor(kind,token,digest);
    await env.PACKS.put('qa:issued:'+ref,offer.sku,{expirationTtl:ttl});
    return json({url:offer.url+'?client_reference_id='+ref},200,{
      'Set-Cookie':name+token+'; Path=/; Max-Age='+ttl+'; HttpOnly; Secure; SameSite=Lax'
    });
  }
  if (req.method!=='GET') return json({error:'method'},405);
  const token = (req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name))?.slice(name.length);
  let state = 'none';
  if (/^[0-9a-f-]{36}$/.test(token||'')) {
    const ref = await refFor(kind,token,digest);
    const [issued,paid] = await Promise.all(['issued','paid'].map(k=>env.PACKS.get('qa:'+k+':'+ref)));
    if (issued===offer.sku) state = paid===offer.sku ? 'paid' : 'pending';
  }
  if (action==='estado') return json({mode:'test',state,archive:state==='paid' ? {file:offer.file,hash:offer.hash,size:offer.size} : undefined});
  if (action!=='descargar') return json({error:'method'},405);
  if (state!=='paid') return json({error:'payment_required'},403);
  const file = await archive(env,offer,digest);
  return new Response(file,{headers:{...headers,'Content-Type':'application/zip',
    'Content-Disposition':'attachment; filename="'+offer.file+'"'}});
}
