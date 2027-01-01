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

export function message(order,token,type='purchase'){
  const {offer,site,expires,mode}=order;
  const test=mode==='preview';
  const course=!!offer.films;
  const link=site+'/tienda/'+offer.slug+'/'+(test?'?prueba=stripe':'')+'#entrega='+token;
  const title=offer.title;
  const label=type==='expiry'?'Tu enlace de descarga caduca pronto':type==='resend'?course?'Tu enlace de acceso':'Tu enlace de descarga':course?'Tu curso de LectorLab':'Tu pack de LectorLab';
  const subject=(test?'[Prueba] ':'')+label+' · '+title;
  const date=new Intl.DateTimeFormat('es-ES',{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Madrid'}).format(expires*1000);
  const total=(offer.amount/100).toFixed(2).replace('.',',')+' €';
  const intro=test?'Prueba privada de entrega. No se ha realizado ningún cargo.':
    type==='expiry'?'Todavía puedes guardar una copia de tu pack. Si ya lo tienes, no necesitas hacer nada.':
    type==='resend'?'Aquí tienes de nuevo el acceso a tu compra. No se ha realizado otro cargo.':
    'Gracias por tu compra. Hemos recibido tu pago de '+total+'. '+(course?'Tu curso está listo.':'Tu pack está listo.');
  const notice=offer.forever?'Enlace privado sin caducidad. Guarda este correo para entrar desde otro dispositivo. No lo compartas.':'Enlace privado hasta el '+date+' (hora de Madrid). Puedes usarlo también en otro dispositivo. No lo compartas.';
  const steps=course?'Tu enlace es tu acceso. Ábrelo sin contraseña y pulsa «Entrar en mi curso».'+(offer.file?' En la misma página puedes descargar el ZIP con el libro.':''):'Tu enlace es tu acceso. Ábrelo sin contraseña, descarga el ZIP y descomprímelo. Los archivos que guardes son tuyos aunque el enlace caduque.';
  const help='¿Te falta algún archivo o necesitas ayuda? Responde a este correo y cuéntanos qué ocurrió. No envíes datos de tu tarjeta.';
  const book=mode==='live' && !!offer.premium && type!=='expiry';
  // One private entry point: restoring this purchase also retries a missing voucher.
  if(book && offer.sku==='despues-de-leer-anual'){
    const action='Abrir mi pack';
    const sections=[
      ['01 · Libro y materiales','Abre tu pack sin contraseña. Descarga el ZIP y descomprímelo para leer el libro y usar el cuaderno y las tarjetas. Conserva una copia.'],
      ['02 · Academia escrita','En la página de tu compra, pulsa «Empezar mi semana». Los 30 días cuentan desde el pago.'],
      ['03 · LectorApp Premium','Cuando tu compra indique que Premium está disponible, ve a «Mi cuenta» con el mismo correo de compra y verifícalo. Pulsa «Actualizar mi cuenta» y después «Activar mi Premium». Verás «Premium con tu libro» y la fecha de fin. Son 12 meses desde la activación, sin renovación automática.'],
    ];
    const support='¿Solo ves la prueba de 7 días? No la inicies ni pagues de nuevo. Vuelve a abrir tu pack. Si sigue igual, responde a este correo y te ayudamos.';
    const text=[subject,intro,action+' → '+link,notice,...sections.map(s=>s.join('\\n')),support,'LectorLab'].join('\\n\\n');
    const html=`<!doctype html><html lang="es"><body style="margin:0;background:#f6f4ea;color:#12352c;font:16px/1.5 Arial,sans-serif">
      <div style="max-width:520px;margin:auto;padding:28px 20px;background:#fffdf6">
        <b style="font-size:21px">LectorLab</b>
        <h1 style="font:34px Georgia,serif;margin:20px 0 12px">${title}</h1>
        <p>${intro}</p>
        <a style="display:inline-block;background:#12352c;color:#fffdf6;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:10px" href="${link}">${action} →</a>
        <p style="font-size:14px">${notice}</p>
        ${sections.map(([heading,body])=>`<h2 style="font:bold 17px Arial,sans-serif;margin:22px 0 4px">${heading}</h2><p style="margin:0">${body}</p>`).join('')}
        <p style="padding:16px;background:#e6ecd9;border-radius:10px">${support}</p>
      </div></body></html>`;
    return {subject,html,text};
  }
  const activate='Activar mi Premium';
  const instructions='Entra o crea tu cuenta en LectorApp con el mismo correo de compra. Verifícalo y pulsa «'+activate+'». El plazo empieza al activar el beneficio y termina sin renovación automática. Si ya tienes Premium, podrás activarlo cuando termine tu acceso actual.'+
    (course?'':' Los 30 días de Academia escrita se cuentan desde la compra, independientemente de cuándo actives Premium. Las videoclases se venden aparte.');
  const startWeek=book&&!course;
  const weekURL='https://lectorlab.space/academia/aula/#espacio';
  const access=book?[instructions,activate+' → https://lectorapp.space/cuenta',...(startWeek?['Empezar mi semana → '+weekURL]:[]),'Entrar en la Academia de Lectura → https://lectorlab.space/academia/']:[];
  const text=[subject,intro,offer.description,(course?'Entrar en mi curso → ':'Abrir mi pack → ')+link,steps,notice,...access,'Para empezar',offer.first,help,'LectorLab'].join('\n\n');
  const html=`<!doctype html><html lang="es"><body style="margin:0;background:#f4efe4;color:#12352c;font:16px/1.55 Arial,sans-serif">
  <div style="max-width:530px;margin:auto;padding:24px 12px">
    <div style="background:#0a211f;padding:30px 26px;color:#fff4db;border-radius:16px 16px 0 0">
      <b style="font-size:23px;letter-spacing:-1px">lectorlab <span style="color:#ff9067">✳</span></b>
      <h1 style="font:italic 36px/1.12 Georgia,serif;color:#ffd393;margin:28px 0 14px">${title}</h1>
      <p style="margin:0">${intro}</p>
    </div>
    <div style="background:#fffaf0;border-radius:0 0 16px 16px;padding:24px 26px">
      <p style="margin:0 0 20px">${offer.description}</p>
      <a href="${link}" style="display:inline-block;background:#163e33;border-radius:9px;padding:14px 20px;color:#fffaf0;font-weight:bold;text-decoration:none">${course?'Entrar en mi curso':'Abrir mi pack'} →</a>
      <p>${steps}</p>
      <p style="font-size:14px;color:#445953">${notice}</p>
      ${book?`<div style="margin:22px 0;padding:18px;background:#e6ecd9;border-radius:12px">
        <strong>LectorApp Premium · ${offer.premium} incluidos</strong>
        <p>${instructions}</p>
        <p><a style="color:#12352c;font-weight:bold" href="https://lectorapp.space/cuenta">${activate} →</a></p>
        ${startWeek?'<p><a style="color:#12352c;font-weight:bold" href="'+weekURL.replace('&','&amp;')+'">Empezar mi semana →</a></p>':''}
        <a style="color:#12352c" href="https://lectorlab.space/academia/">Entrar en la Academia de Lectura →</a>
      </div>`:''}
      <div style="border-top:1px solid #d5c6a9;padding-top:16px"><strong>Para empezar</strong><br>${offer.first}</div>
      <p style="font-size:14px;color:#445953">${help}</p>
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
  const options=offer.forever?{}:{expiration:expires};
  if(!await env.PACKS.get(grant)){
    await env.PACKS.put(grant,JSON.stringify({mode,sku:offer.sku,id,expires}),options);
  }
  progress('email_template');
  await sendEmail(env,to,message(order,token),'lectorlab/'+mode+'/'+ref,key,offer,options,progress);
}

async function sendEmail(env,to,content,idempotency,key,offer,options,progress=()=>{}){
  if(!mailReady(env)||!address(to))throw Error('delivery_unavailable');
  const body=JSON.stringify({from:'LectorLab <'+env.PACK_FROM+'>',reply_to:env.PACK_FROM,to:[to],...content});
  progress('resend_request');
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(6000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json',
      'User-Agent':'LectorLab/1.0','Idempotency-Key':idempotency},
    body
  });
  progress('resend_http_'+response.status);
  if(!response.ok)throw Error('mail_provider');
  const result=await response.json();
  if(!result.id)throw Error('mail_response');
  progress('receipt_write');
  await env.PACKS.put(key,JSON.stringify({providerId:result.id,sku:offer.sku}),options);
}

// Only an authenticated, rechecked purchase can trigger another message.
export async function notification(env,order,type,slot='once'){
  const {offer,ref,expires,email}=order;
  const key=['notice',type,ref,slot].join(':');
  if(order.mode!=='live'||expires<=now()+60||await env.PACKS.get(key))return false;
  let content;
  if(type==='resend'||type==='expiry'){
    const token=await linkToken(env,order);
    content=message(order,token,type);
  }else if(type==='review'){
    const question=offer.slug==='despues-de-leer'?'¿Qué idea del libro llevaste a la práctica?':offer.films?'¿Qué clase te ha servido más?':'¿Qué cambió en tu lectura al usar los cuadernos?';
    const subject='¿Cómo te fue con «'+offer.title+'»?';
    const parts=['Hace una semana elegiste «'+offer.title+'». Nos gustaría saber cómo te fue.',question,
      'Responde a este correo con dos o tres líneas. Cuéntanos también qué mejorarías. Tu reseña será privada y solo la publicaremos si nos das permiso.',
      'Gracias por ayudarnos a mejorar. Este es el único correo de reseña que pediste para este pack.'];
    content={subject,text:[...parts,'LectorLab'].join('\n\n'),html:'<div lang="es" style="max-width:530px;margin:auto;background:#fffaf0;color:#12352c;padding:28px;font:16px/1.6 Arial,sans-serif"><b>LectorLab ✳</b><h1 style="font:italic 32px Georgia,serif">'+subject+'</h1>'+parts.map(p=>'<p>'+p+'</p>').join('')+'</div>'};
  }else throw Error('notice_type');
  await sendEmail(env,email,content,'lectorlab/'+key,key,offer,offer.forever?{}:{expiration:expires});
  return true;
}

export async function redeem(req,env,offer,mode,site,digest,legacy=null){
  if(req.headers.get('Origin')!==site || req.headers.get('Content-Type')!=='application/json' ||
    Number(req.headers.get('Content-Length'))>512)return null;
  const input=await req.json().catch(()=>null);
  if(typeof input?.token!=='string' || !/^[0-9a-f]{64}$/.test(input.token))return null;
  const key='access:'+await digest(encoder.encode(input.token));
  const raw=await env.PACKS.get(key);
  if(!raw)return null;
  const data=JSON.parse(raw);
  if(!data || data.mode!==mode || (data.sku!==offer.sku && (!legacy || data.sku!==legacy.sku)) || !Number.isSafeInteger(data.expires) ||
    data.expires<=now())return null;
  return data;
}
