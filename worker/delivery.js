// Only the signed payment event can start a delivery. Never trust a client email.
const encoder = new TextEncoder();
const now = () => Math.floor(Date.now()/1000);
const address = value => typeof value==='string' && value.length<=254 &&
  /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(value);
export const deliveryKey = (mode,ref) => 'delivered:'+mode+':'+ref;
export function mailReady(env){
  return address(env.PACK_FROM) && /^re_\S{12,}$/.test(env.RESEND_API_KEY || '') &&
    typeof env.PACK_LINK_SECRET==='string' && env.PACK_LINK_SECRET.length>=32;
}

// A deterministic private link keeps duplicate webhook payloads identical.
// Only its digest is used as the KV key. The checkout ID never appears in mail.
async function linkToken(env,order){
  const key=await crypto.subtle.importKey('raw',encoder.encode(env.PACK_LINK_SECRET),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const data=encoder.encode([order.mode,order.offer.sku,order.id,order.expires].join(':'));
  const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,data));
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}

export function message(order,token){
  const {offer,site,expires,mode}=order;
  const test=mode==='preview';
  const link=site+'/tienda/'+offer.slug+'/'+(test?'?prueba=stripe':'')+'#entrega='+token;
  const title=offer.title;
  const subject=(test?'[Prueba] ':'')+'Tu pack de LectorLab · '+title;
  const date=new Intl.DateTimeFormat('es-ES',{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Madrid'}).format(expires*1000);
  const intro=test?'Prueba privada de entrega. No se ha realizado ningún cargo.':'Gracias por tu compra. Tu pack está listo.';
  const notice='Enlace privado hasta el '+date+' (hora de Madrid). Puedes usarlo también en otro dispositivo. No lo compartas.';
  const steps='Descarga el ZIP, abre la carpeta de descargas y descomprímelo antes de abrir los archivos.';
  const text=[subject,intro,offer.description,'Abrir mi pack → '+link,steps,notice,'Para empezar',offer.first,'LectorLab'].join('\n\n');
  const html=`<!doctype html><html lang="es"><body style="margin:0;background:#f4efe4;color:#12352c;font:16px/1.55 Arial,sans-serif">
  <div style="max-width:530px;margin:auto;padding:24px 12px">
    <div style="background:#0a211f;padding:30px 26px;color:#fff4db;border-radius:16px 16px 0 0">
      <b style="font-size:23px;letter-spacing:-1px">lectorlab <span style="color:#ff9067">✳</span></b>
      <h1 style="font:italic 36px/1.12 Georgia,serif;color:#ffd393;margin:28px 0 14px">${title}</h1>
      <p style="margin:0">${intro}</p>
    </div>
    <div style="background:#fffaf0;border-radius:0 0 16px 16px;padding:24px 26px">
      <p style="margin:0 0 20px">${offer.description}</p>
      <a href="${link}" style="display:inline-block;background:#163e33;border-radius:9px;padding:14px 20px;color:#fffaf0;font-weight:bold;text-decoration:none">Abrir mi pack →</a>
      <p>${steps}</p>
      <p style="font-size:14px;color:#445953">${notice}</p>
      <div style="border-top:1px solid #d5c6a9;padding-top:16px"><strong>Para empezar</strong><br>${offer.first}</div>
    </div>
  </div></body></html>`;
  return {subject,html,text};
}

// Emit only fixed stage names and provider status codes. Never log the order,
// credentials, URLs, exception text or response bodies.
export async function deliver(env,order,digest){
  let stage='receipt_lookup';
  try {
    await sendPack(env,order,digest,value=>{stage=value});
  } catch (error) {
    console.warn('pack_delivery_failed',stage);
    throw error;
  }
}

async function sendPack(env,order,digest,progress){
  const {mode,ref,offer,id,expires}=order;
  const key=deliveryKey(mode,ref);
  if(await env.PACKS.get(key))return;
  const to=mode==='live'?order.email:env.PACK_TEST_RECIPIENT;
  progress('configuration');
  if(!mailReady(env) || !address(to) || !Number.isSafeInteger(expires) || expires<=now()+60)
    throw Error('delivery_unavailable');
  progress('link_signature');
  const token=await linkToken(env,order);
  const grant='access:'+await digest(encoder.encode(token));
  progress('access_grant');
  const options={expiration:expires};
  if(!await env.PACKS.get(grant)){
    await env.PACKS.put(grant,JSON.stringify({mode,sku:offer.sku,id,expires}),options);
  }
  progress('email_template');
  const body=JSON.stringify({from:'LectorLab <'+env.PACK_FROM+'>',to:[to],...message(order,token)});
  progress('resend_request');
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(6000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json',
      'User-Agent':'LectorLab/1.0','Idempotency-Key':'lectorlab/'+mode+'/'+ref},
    body
  });
  progress('resend_http_'+response.status);
  if(!response.ok)throw Error('mail_provider');
  const result=await response.json();
  if(!result.id)throw Error('mail_response');
  progress('receipt_write');
  await env.PACKS.put(key,JSON.stringify({providerId:result.id,sku:offer.sku}),options);
}

export async function redeem(req,env,offer,mode,site,digest){
  if(req.headers.get('Origin')!==site || req.headers.get('Content-Type')!=='application/json' ||
    Number(req.headers.get('Content-Length'))>512)return null;
  const input=await req.json().catch(()=>null);
  if(typeof input?.token!=='string' || !/^[0-9a-f]{64}$/.test(input.token))return null;
  const key='access:'+await digest(encoder.encode(input.token));
  const raw=await env.PACKS.get(key);
  if(!raw)return null;
  const data=JSON.parse(raw);
  if(!data || data.mode!==mode || data.sku!==offer.sku || !Number.isSafeInteger(data.expires) ||
    data.expires<=now())return null;
  return data;
}
