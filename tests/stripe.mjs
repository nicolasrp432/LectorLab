import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import {packs,legacyBook} from '../worker/packs.js';
import worker from '../worker/index.js';
import {releaseKey} from '../worker/academy.js';
import {academyAssets} from '../worker/academy-assets.js';
import {filmKey,filmRelease} from '../worker/lessons.js';
import { STORE_ORIGIN as site, PREVIEW_ORIGIN } from '../src/data/origins.js';
const price='price_fixture';
const id='cs_test_1234567890abcdefgh';
const target='https://checkout.stripe.com/c/pay/fixture';
const session={id,mode:'payment',metadata:{sku:'despues-de-leer-128',price},livemode:false,amount_total:990,
  currency:'eur',status:'complete',payment_status:'paid',created:Math.floor(Date.now()/1000),customer_details:{email:'lector@example.org'},
  line_items:{has_more:false,data:[{price:{id:price},quantity:1}]},
  payment_intent:{status:'succeeded',amount_received:990,currency:'eur',livemode:false,
    latest_charge:{id:'ch_x123456789012345',paid:true,captured:true,disputed:false,amount_refunded:0,refunded:false}}};
function setup(t,live=false,kind='libro'){
  const mode=live?'live':'test';
  const map=new Map();
  const env={STRIPE_SECRET_KEY:'rk_'+mode+'_example00000000',STRIPE_PRICE_ID:price,PACK_SALES:mode,
    STRIPE_WEBHOOK_SECRET:'whsec_'+'example00000000',PACKS:{
      get:async k=>map.get(k)??null,put:async(k,v)=>map.set(k,v),delete:async k=>map.delete(k),
      list:async({prefix,limit})=>({keys:[...map.keys()].filter(k=>k.startsWith(prefix)).sort().slice(0,limit).map(name=>({name}))})
    }};
  const s=structuredClone(session);
  const item=packs[kind];
  env.STRIPE_NOTEBOOKS_PRICE_ID='price_notebooks';
  env.STRIPE_COURSE_PRICE_ID='price_course';
  env.STRIPE_COMPLETE_PRICE_ID='price_complete';
  const ownPrice={libro:price,cuadernos:'price_notebooks',curso:'price_course',completo:'price_complete'}[kind];
  env.PACK_LINK_SECRET=crypto.randomUUID();
  env.PACK_FROM='tienda@example.org';
  env.RESEND_API_KEY='re_'+crypto.randomUUID();
  if(live){
    env.PACK_SALES='live-v2';
    env.LECTORLAB_BOOK_SECRET=crypto.randomUUID();
    env.LECTORLAB_BOOK_MODE='live';
  }
  const annual=live&&kind==='libro';
  s.metadata.sku=item.sku;
  if(annual){
    s.metadata.product='prod_LectorLab';
    Object.assign(s.line_items.data[0].price,{product:s.metadata.product,unit_amount:1200,type:'one_time',tax_behavior:'inclusive',currency:'eur'});
  }
  s.metadata.price=s.line_items.data[0].price.id=ownPrice;
  s.amount_total=s.payment_intent.amount_received=item.amount;
  s.id=s.id.replace('test',mode);
  s.livemode=s.payment_intent.livemode=live;
  const calls=[],mail=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    calls.push({url,opts});
    if (env.redirectHost && new URL(url).hostname===env.redirectHost)
      return Response.redirect('https://example.org/untrusted',307);
    if(url==='https://bxrofvzuvjxefpjcplof.supabase.co/functions/v1/lectorlab-book'){
      const payload=JSON.parse(opts.body);
      const ts=opts.headers['x-lectorlab-time'];
      assert.equal(createHmac('sha256',env.LECTORLAB_BOOK_SECRET).update(ts+'.'+opts.body).digest('hex'),
        opts.headers['x-lectorlab-signature']);
      return new Response(null,{status:env.failBook?503:payload.probe?400:204});
    }
    if(url.endsWith('/charges/'+s.payment_intent.latest_charge.id))
      return Response.json({...s.payment_intent.latest_charge,metadata:s.metadata,livemode:live});
    if(url==='https://api.resend.com/emails'){
      mail.push({body:JSON.parse(opts.body),key:opts.headers['Idempotency-Key']});
      return env.failMail?new Response(null,{status:503}):Response.json({id:'msg_fixture'});
    }
    assert.ok(url.startsWith('https://api.stripe.com/v1/'));
    if(url.endsWith('/prices/'+s.metadata.price))return Response.json({id:s.metadata.price,active:true,unit_amount:annual?990:item.amount,product:s.metadata.product,
      currency:'eur',livemode:live,type:'one_time',tax_behavior:'inclusive'});
    if(opts.method==='POST')return Response.json({...s,status:'open',payment_status:'unpaid',url:target});
    assert.ok(url.includes('latest_charge')&&url.includes('line_items'));
    return Response.json(s);
  });
  const call=(path,options={})=>worker.fetch(new Request(site+'/api/pack/'+path,options),env);
  const prefix=kind==='libro'?'':kind+'/';
  if(item.films || (kind==='libro' && live)){
    env.ACADEMY_EDITION='criterio-v1';
    map.set(releaseKey,academyAssets.aula.hash);
  }
  if(annual)env.LESSONS={head:async k=>k===filmRelease?{size:2}:null,get:async()=>null};
  if(item.films){
    env.COURSE_SALES='live-v1';
    env.LESSONS={head:async k=>k===filmRelease?{size:2}:null,get:async()=>null};
  }
  const name='__Host-ll-'+mode+(kind==='libro'?'':'-'+kind);
  const cookie=name+'='+s.id;
  const start=(cookie,origin=site)=>call(prefix+'iniciar',{method:'POST',headers:{origin,cookie,'Content-Type':'application/json'},
    body:JSON.stringify({mode,edition:item.sku,amount:1,price:'price_attack',success_url:'https://example.org/'})});
  const event=(type='checkout.session.completed',object=s)=>{
    const stamp=Math.floor(Date.now()/1000);
    const raw=JSON.stringify({type,livemode:live,data:{object}});
    const signature=createHmac('sha256',env.STRIPE_WEBHOOK_SECRET).update(stamp+'.'+raw).digest('hex');
    return call('webhook',{method:'POST',body:raw,headers:{'Stripe-Signature':'t='+stamp+',v1='+signature}});
  };
  const recover=(token,path=prefix,origin=site)=>call(path+'recuperar',{method:'POST',
    headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({token})});
  const manage=(action,owner=cookie,origin=site)=>call(prefix+'correo',{method:'POST',
    headers:{origin,cookie:owner,'Content-Type':'application/json'},
    body:JSON.stringify({action,email:'other@example.org'})});
  return {env,s,call,cookie,start,calls,map,event,mail,recover,prefix,name,manage};
}

test('closed by default, no user-controlled redirects or URL grants',async t=>{
  const {env,call,start,calls}=setup(t);
  env.PACK_SALES='live';
  assert.equal((await (await call('estado')).json()).mode,'closed');
  assert.equal((await start('')).status,503);
  assert.equal((await call('descargar?session_id='+id)).status,403);
  assert.equal(calls.length,0);
});
test('checkout uses a server price, automatic tax, browser-bound retry and HTTPS cookies',async t=>{
  const {start,call,calls,s,cookie}=setup(t);
  assert.equal((await start('')).status,400);
  const attempt=(await call('estado')).headers.get('set-cookie').split(';')[0];
  assert.equal((await start(attempt,'https://example.org')).status,403);
  const r=await start(attempt);
  assert.equal((await r.json()).url,target);
  assert.match(r.headers.get('set-cookie'),/Secure; HttpOnly; SameSite=Lax/);
  const {opts}=calls.at(-1);
  assert.equal(opts.body.get('line_items[0][price]'),price);
  assert.ok(opts.body.get('integration_identifier').startsWith('lectorlab_packs_'));
  assert.equal(opts.body.get('automatic_tax[enabled]'),'true');
  assert.ok(opts.body.get('success_url').startsWith(site+'/'));
  await start(attempt);
  assert.equal(calls.at(-1).opts.headers['Idempotency-Key'],opts.headers['Idempotency-Key']);
  assert.equal((await start(attempt+'; '+cookie)).status,409);
  Object.assign(s,{status:'open',url:target});
  assert.equal((await (await start(attempt+'; '+cookie)).json()).url,target);
  assert.equal(calls.filter(c=>c.opts.method==='POST').length,2);
});
test('paid sandbox checkout never releases the book',async t=>{
  const {call,cookie,map}=setup(t);
  const headers={cookie};
  assert.equal((await (await call('estado',{headers})).json()).state,'paid');
  assert.equal(map.size,1);
  const r=await call('descargar',{headers});
  assert.equal(r.status,200);
  assert.match(await r.text(),/Pago de prueba/);
  assert.match(r.headers.get('Cache-Control'),/no-store/);
});
test('wrong price, mode, amount, open, disputed and refunded payments cannot download',async t=>{
  const {call,s,cookie}=setup(t);
  for(const mutate of [s=>s.metadata.price='x',s=>s.line_items.data[0].price.id='x',
    s=>s.amount_total=1,s=>s.livemode=true,s=>s.status='open',s=>s.payment_status='unpaid',
    s=>s.payment_intent.latest_charge.disputed=true,s=>s.payment_intent.latest_charge.amount_refunded=50]){
    Object.assign(s,structuredClone(session));mutate(s);
    assert.equal((await call('descargar',{headers:{cookie}})).status,403);
  }
});
test('signature binds the raw body, rejects stale events, handles duplicates',async t=>{
  const {call,env,map,s}=setup(t);
  const deliver=(delta=0,alter='')=>{
    const stamp=Math.floor(Date.now()/1000)+delta;
    const raw=JSON.stringify({type:'checkout.session.completed',livemode:false,data:{object:s}});
    const signature=createHmac('sha256',env.STRIPE_WEBHOOK_SECRET).update(stamp+'.'+raw).digest('hex');
    return call('webhook',{method:'POST',body:raw+alter,headers:{'Stripe-Signature':'t='+stamp+',v1='+signature}});
  };
  assert.equal((await deliver(-600)).status,400);
  assert.equal((await deliver(0,' ')).status,400);
  assert.equal(map.size,0);
  assert.equal((await deliver()).status,200);
  assert.equal((await deliver()).status,200);
  assert.equal(map.size,1);
  assert.ok(!JSON.stringify([...map]).includes(id));
});
test('missing or corrupt private archive prevents checkout and delivery',async t=>{
  const {call,start,cookie,map,calls,env}=setup(t,true);
  const key=env.RESEND_API_KEY; delete env.RESEND_API_KEY;
  const status=await call('estado');
  assert.equal((await status.json()).mode,'closed');
  env.RESEND_API_KEY=key;
  map.set(packs.libro.file+'.b64.0','AAAA');
  assert.equal((await start('__Host-ll-live-attempt='+crypto.randomUUID())).status,503);
  assert.equal((await call('descargar',{headers:{cookie}})).status,503);
  assert.ok(!calls.some(c=>c.opts.method==='POST'));
});
for(const [kind,item] of Object.entries(packs)){
  test(kind+': gated opening, fulfillment without return, retries, recovery and revocation',async t=>{
    const {call,start,env,s,mail,map,event,recover,cookie,prefix}=setup(t,true,kind);
    const headers={cookie};
    env[item.films?'COURSE_SALES':'PACK_SALES']='live';
    assert.equal((await (await call(prefix+'estado')).json()).mode,'closed');
    env[item.films?'COURSE_SALES':'PACK_SALES']=item.films?'live-v1':'live-v2';
    const attempt=(await call(prefix+'estado')).headers.get('set-cookie').split(';')[0];
    if(item.file)assert.equal((await start(attempt)).status,503,'no private file, no charge');
    assert.equal((await (await call(prefix+'estado',{headers})).json()).mail,'pending');
    assert.equal(mail.length,0);
    s.payment_status='unpaid';
    assert.equal((await event()).status,503);
    assert.equal(mail.length,0);
    s.payment_status='paid';
    const actual=s.customer_details.email;
    delete s.customer_details.email;
    assert.equal((await event()).status,503);
    assert.equal(mail.length,0);
    s.customer_details.email=actual;
    env.failMail=true;
    assert.equal((await event()).status,503);
    env.failMail=false;
    assert.equal((await event('checkout.session.async_payment_succeeded')).status,200);
    assert.equal((await event()).status,200);
    assert.equal(mail.length,2);
    assert.deepEqual(mail[0],mail[1]);
    const {body}=mail[1];
    assert.deepEqual(body.to,[actual]);
    assert.ok(body.subject.includes(item.title));
    assert.ok(body.text.includes(site+'/tienda/'+item.slug+'/#entrega='));
    assert.ok(!body.html.includes(s.id));
    const token=body.text.match(/#entrega=([a-f0-9]{64})/)[1];
    assert.ok(body.html.includes(token));
    assert.ok(!JSON.stringify([...map]).includes(token));
    assert.ok(!JSON.stringify([...map]).includes(actual));
    assert.equal((await recover('0'.repeat(64))).status,403);
    assert.equal((await recover(token,prefix?'':'cuadernos/')).status,403);
    assert.equal((await recover(token,prefix,'https://example.net')).status,403);
    env.PACK_SALES=env.COURSE_SALES='closed';
    const grant=await recover(token);
    assert.equal(grant.status,200);
    assert.ok(grant.headers.get('set-cookie').startsWith(cookie+';'));
    assert.equal((await (await call(prefix+'estado',{headers})).json()).mail,'accepted');
    s.payment_intent.latest_charge.disputed=true;
    assert.equal((await recover(token)).status,403);
    s.payment_intent.latest_charge.disputed=false;
    s.payment_intent.latest_charge.refunded=true;
    assert.equal((await recover(token)).status,403);
    s.payment_intent.latest_charge.refunded=false;
    s.created-=31*86400;
    if(item.forever){
      // The link signs the purchase date, so rewriting it would be another order.
      assert.equal((await (await call(prefix+'estado',{headers})).json()).state,'paid');
      assert.equal((await call(prefix+'descargar',{headers})).status,item.file?503:404);
      return;
    }
    assert.equal((await recover(token)).status,403);
    assert.equal((await call(prefix+'descargar',{headers})).status,403);
  });
  test(kind+': checkout, new device and byte-for-byte private download',{skip:!process.env.PACK_DIR||!item.file},async t=>{
    const {call,start,map,mail,event,recover,calls,prefix,env}=setup(t,true,kind);
    const zip=await readFile(process.env.PACK_DIR+'/'+item.file);
    const encoded=zip.toString('base64');
    const size=Math.ceil(encoded.length/(4*item.chunks))*4;
    for(let i=0;i<item.chunks;i++)
      map.set(item.file+'.b64'+(item.chunks>1?'.'+i:''),encoded.slice(i*size,(i+1)*size));
    const attempt=(await call(prefix+'estado')).headers.get('set-cookie').split(';')[0];
    assert.equal((await start(attempt)).status,200);
    const body=calls.at(-1).opts.body;
    assert.equal(body.get('mode'),'payment');
    assert.equal(body.get('payment_intent_data[metadata][sku]'),item.sku);
    assert.equal(body.get('metadata[sku]'),item.sku);
    if(kind==='libro'){
      assert.equal(body.get('line_items[0][price_data][product]'),'prod_LectorLab');
      assert.equal(body.get('line_items[0][price_data][unit_amount]'),'1200');
      assert.equal(body.get('line_items[0][price_data][tax_behavior]'),'inclusive');
    }else assert.equal(body.get('line_items[0][price]'),{cuadernos:env.STRIPE_NOTEBOOKS_PRICE_ID,completo:env.STRIPE_COMPLETE_PRICE_ID}[kind]);
    assert.equal(body.get('success_url'),site+'/tienda/'+item.slug+'/?pago=volver#kit');
    assert.equal((await event()).status,200);
    const grant=await recover(mail[0].body.text.match(/#entrega=(\w+)/)[1]);
    const headers={cookie:grant.headers.get('set-cookie').split(';')[0]};
    const r=await call(prefix+'descargar',{headers});
    assert.equal(r.status,200);
    assert.equal(r.headers.get('Content-Type'),'application/zip');
    const data=Buffer.from(await r.arrayBuffer());
    if(kind==='libro'){
      const state=await(await call(prefix+'estado',{headers})).json();
      assert.equal(data.length,state.archive.size);
      assert.equal(hash(data),state.archive.hash);
      assert.ok(data.includes(Buffer.from('03-Tarjetas-y-lecturas.html')));
      assert.ok(data.includes(Buffer.from('const readings=')));
      assert.ok(!data.includes(Buffer.from('01-Lectura.txt')));
    }else assert.ok(zip.equals(data));
    assert.equal((await call((prefix?'':'cuadernos/')+'descargar',{headers})).status,403);
  });
}

test('Workers: do not follow redirects with credentials or confirm an undelivered pack',async t=>{
  const {env,event,calls,mail}=setup(t,true,'libro');
  for(const host of ['api.stripe.com','api.resend.com']){
    env.redirectHost=host;
    assert.equal((await event()).status,503);
    assert.ok(calls.some(c=>new URL(c.url).hostname===host));
    assert.ok(!calls.some(c=>new URL(c.url).hostname==='example.org'));
    assert.equal(mail.length,0);
  }
  delete env.redirectHost;
  assert.equal((await event()).status,200);
  assert.equal(mail.length,1);
  // Worker compatibility date 2026-10-19 lacks redirect: 'error'.
  for(const {opts} of calls)assert.equal(opts.redirect,'manual');
});

test('store and private rehearsal only accept their own exact HTTPS origin',async t=>{
  const {env,calls}=setup(t,true);
  env.STRIPE_PACK_TEST_SIGNING_SECRET='whsec_local';
  for(const [path,allowed] of [['estado',site],['pruebas/libro/estado',PREVIEW_ORIGIN]]){
    assert.equal(new URL(allowed).origin,allowed);
    assert.equal(new URL(allowed).protocol,'https:');
    const status=async root=>(await worker.fetch(new Request(root+'/api/pack/'+path),env)).json();
    assert.equal((await status(allowed)).mode,path==='estado'?'live':'test');
    for(const root of new Set([site,PREVIEW_ORIGIN,allowed+'.example.org',allowed.replace('https:','http:')])){
      if(root!==allowed)assert.equal((await status(root)).mode,'closed');
    }
  }
  assert.equal(calls.length,0);
});

for(const kind of Object.keys(packs)){
  test(kind+': resend only to paid owner, no URL or email in response, no duplicate',async t=>{
    const {manage,event,mail,s,env,cookie}=setup(t,true,kind);
    assert.equal((await manage('resend')).status,403);
    await event();
    assert.equal((await manage('resend','')).status,403);
    assert.equal((await manage('resend',cookie,'https://example.net')).status,403);
    assert.equal((await manage('other')).status,400);
    assert.deepEqual(await (await manage('resend')).json(),{sent:true});
    assert.deepEqual(await (await manage('resend')).json(),{sent:false});
    assert.equal(mail.length,2);
    const [initial,repeat]=mail.map(x=>x.body);
    assert.equal(initial.reply_to,env.PACK_FROM);
    assert.match(initial.text,/sin contraseña/);
    assert.ok(initial.text.includes((packs[kind].amount/100).toFixed(2).replace('.',',')+' €'));
    assert.equal(repeat.to[0],s.customer_details.email);
    assert.equal(initial.text.match(/#entrega=\w+/)[0],repeat.text.match(/#entrega=\w+/)[0]);
    assert.doesNotMatch(repeat.html,/Gracias por tu compra/);
    s.payment_intent.latest_charge.refunded=true;
    assert.equal((await manage('review')).status,403);
    assert.equal((await manage('resend')).status,403);
  });
  test(kind+': one requested review after seven days, retry, reminder only without download',async t=>{
    const {manage,event,mail,s,env,map}=setup(t,true,kind);
    let elapsed=0;
    t.mock.method(Date,'now',()=>1000*(s.created+elapsed*86400));
    const jump=n=>{elapsed=n};
    await event();await event();
    const lasting=!!packs[kind].forever;
    assert.equal([...map.keys()].filter(k=>k.startsWith('follow:')).length,lasting?0:1);
    assert.equal((await manage('review')).status,200);
    await manage('review');
    assert.equal([...map.keys()].filter(k=>k.startsWith('follow:')).length,lasting?1:2);
    assert.ok(!JSON.stringify([...map]).includes(s.customer_details.email));
    jump(6);await worker.scheduled({},env);assert.equal(mail.length,1);
    jump(7);env.failMail=true;
    await assert.rejects(worker.scheduled({},env),/notice_retry/);
    env.failMail=false;
    await worker.scheduled({},env);await worker.scheduled({},env);
    assert.equal(mail.length,3);
    assert.deepEqual(mail[1],mail[2]);
    assert.match(mail[2].body.text,/reseña será privada/);
    assert.doesNotMatch(mail[2].body.html,/#entrega=|cs_live_/);
    assert.equal(mail[2].body.reply_to,env.PACK_FROM);
    assert.equal((await manage('review')).status,409);
    jump(27);await worker.scheduled({},env);await worker.scheduled({},env);
    if(lasting){assert.equal(mail.length,3);return}
    assert.equal(mail.length,4);
    assert.match(mail[3].body.subject,/caduca pronto/);
    assert.equal(mail[0].body.text.match(/#entrega=\w+/)[0],mail[3].body.text.match(/#entrega=\w+/)[0]);
  });
  test(kind+': opt-out and saved file suppress follow-ups',async t=>{
    const {manage,event,mail,s,env,map}=setup(t,true,kind);
    await event();await manage('review');
    const review=[...map].find(([k])=>k.includes(':review:'));
    assert.equal((await manage('cancel')).status,200);
    map.set(...review); // delayed KV replica
    const receipt=[...map.keys()].find(k=>k.startsWith('delivered:live:'));
    map.set('saved:'+receipt.split(':')[2],'1');
    let elapsed=0;
    t.mock.method(Date,'now',()=>1000*(s.created+elapsed*86400));
    for(const d of [7,27]){
      elapsed=d;
      await worker.scheduled({},env);
    }
    assert.equal(mail.length,1);
  });
  test(kind+': no scheduled mail after refund or dispute',async t=>{
    const {manage,event,mail,s,env}=setup(t,true,kind);
    await event();await manage('review');
    s.payment_intent.latest_charge[kind==='libro'?'refunded':'disputed']=true;
    let elapsed=0;
    t.mock.method(Date,'now',()=>1000*(s.created+elapsed*86400));
    for(const d of [7,27]){
      elapsed=d;
      await worker.scheduled({},env);
    }
    assert.equal(mail.length,1);
  });
}

const bookMessages=calls=>calls.filter(c=>c.url.endsWith('/lectorlab-book')).map(c=>JSON.parse(c.opts.body));
const hash=value=>createHash('sha256').update(value).digest('hex');
test('book: scoped LIVE-only voucher, hashed address and charge, duplicate callbacks',async t=>{
  const {s,calls,event,mail,call,cookie,env}=setup(t,true);
  s.customer_details.email='Reader@Example.org';
  assert.equal((await event()).status,200);
  assert.equal((await event('checkout.session.async_payment_succeeded')).status,200);
  const state=await (await call('estado',{headers:{cookie}})).json();
  assert.equal(state.book,'ready');
  assert.deepEqual(bookMessages(calls),[{mode:'live',product:packs.completo.sku,revoked:false,
    charge:hash(s.payment_intent.latest_charge.id),buyer:hash('reader@example.org')}]);
  assert.equal(mail.length,1);
  for(const part of [mail[0].body.html,mail[0].body.text]){
    assert.equal(part.match(/https:\/\//g)?.length,1);
    assert.match(part,/Abrir mi pack/);
    assert.match(part,/23 clases/);
    assert.match(part,/30 días/);
    assert.match(part,/correo de compra/);
    assert.match(part,/12 meses/);
    assert.match(part,/12,00 €/);
    assert.match(part,/Responde aquí/);
    assert.match(part,/sin renovación automática/);
  }
  env.LECTORLAB_BOOK_MODE='test';
  assert.equal((await (await call('estado')).json()).mode,'closed');
  assert.equal((await (await call('cuadernos/estado')).json()).mode,'live');
});
test('book: failed handoff retries separately without resending the email',async t=>{
  const {env,event,calls,mail,call,cookie}=setup(t,true);
  env.failBook=true;
  const partial=await event();
  assert.equal(partial.status,503);
  assert.deepEqual(await partial.json(),{error:'fulfillment',failed:['premium']});
  assert.equal(mail.length,1);
  const pending=await (await call('estado',{headers:{cookie}})).json();
  assert.equal(pending.book,'pending');
  assert.equal(pending.buyerHint,'l•••@e•••');
  assert.equal((await (await call('estado')).json()).buyerHint,undefined);
  env.failBook=false;
  assert.equal((await event()).status,200);
  assert.equal(mail.length,1);
  assert.equal(bookMessages(calls).length,3);
  assert.deepEqual(bookMessages(calls)[0],bookMessages(calls)[2]);
});
test('book: refunds and disputes refer to the paid charge and carry no buyer',async t=>{
  const {s,event,calls,env}=setup(t,true);
  const ch=s.payment_intent.latest_charge;
  await event('charge.refunded',{...ch,livemode:true,metadata:{sku:'other'},amount_refunded:1});
  assert.equal(bookMessages(calls).length,0);
  assert.equal((await event('charge.refunded',{...ch,livemode:true,metadata:s.metadata,amount_refunded:1})).status,200);
  assert.equal((await event('charge.dispute.created',{charge:ch.id})).status,200);
  assert.equal(bookMessages(calls).length,2);
  for(const msg of bookMessages(calls))assert.deepEqual(msg,{mode:'live',product:packs.completo.sku,
    charge:hash(ch.id),buyer:null,revoked:true});
  env.failBook=true;
  assert.equal((await event('charge.dispute.created',{charge:ch.id})).status,503);
});
test('notebooks never issue book access or send activation links',async t=>{
  const {s,event,calls,mail}=setup(t,true,'cuadernos');
  await event();
  await event('charge.dispute.created',{charge:s.payment_intent.latest_charge.id});
  assert.equal(bookMessages(calls).length,0);
  assert.doesNotMatch(mail[0].body.text+mail[0].body.html,/lectorapp.space/);
});
test('no voucher for unpaid, refunded, wrong price or wrong quantity',async t=>{
  const {s,event,calls}=setup(t,true);
  for(const mutate of [s=>s.payment_status='unpaid',s=>s.payment_intent.latest_charge.refunded=true,
    s=>s.line_items.data[0].price.product='prod_invalid',s=>s.line_items.data[0].quantity=2]){
    const backup=structuredClone(s);
    mutate(s);
    await event();
    Object.assign(s,backup);
  }
  assert.equal(bookMessages(calls).length,0);
});

test('academy: trial receipts, missing cookies and unrelated products cannot open lessons', async t=>{
  const {call,cookie}=setup(t);
  for(const path of ['academia/aula','academia/archivo']){
    assert.equal((await call(path)).status,403);
    assert.equal((await call(path,{headers:{cookie}})).status,403);
    assert.equal((await call(path,{method:'POST'})).status,405);
    assert.equal((await call('cuadernos/'+path,{headers:{cookie}})).status,404);
  }
});
test('academy: explicit release, integrity and revocation on every access', async t=>{
  const {call,cookie,env,s,map,start}=setup(t,true);
  map.delete(releaseKey);
  const state=await (await call('estado')).json();
  assert.equal(state.mode,'closed');
  assert.equal((await start('__Host-ll-live-attempt='+crypto.randomUUID())).status,503);
  assert.equal((await (await call('estado',{headers:{cookie}})).json()).state,'paid');
  const {academyAssets}=await import('../worker/academy-assets.js');
  const {academyKey}=await import('../worker/academy.js');
  const get=path=>call(path,{headers:{cookie}});
  assert.equal((await get('academia/aula')).status,404);
  env.ACADEMY_EDITION='criterio-v1';
  assert.equal((await (await get('estado')).json()).academy,false);
  map.set(releaseKey,academyAssets.aula.hash);
  assert.equal((await (await get('estado')).json()).academy,true);
  assert.equal((await get('academia/aula')).status,503);
  for(const [name,entry] of Object.entries(academyAssets)){
    const bytes=Buffer.from('fixture '+name);
    const original={...entry};
    try {
      Object.assign(entry,{size:bytes.length,hash:createHash('sha256').update(bytes).digest('hex')});
      map.set(releaseKey,academyAssets.aula.hash);
      map.set(academyKey(entry),bytes);
      const response=await get('academia/'+name);
      assert.equal(response.status,200);
      assert.equal(response.headers.get('Cache-Control'),'private, no-store');
      assert.match(response.headers.get('Content-Disposition'),name==='aula'?/^inline/:/^attachment/);
      assert.equal(await response.text(),bytes.toString());
      map.set(academyKey(entry),Buffer.alloc(bytes.length));
      assert.equal((await get('academia/'+name)).status,503);
    }finally{Object.assign(entry,original)}
  }
  map.set(releaseKey,academyAssets.aula.hash);
  const charge=s.payment_intent.latest_charge;
  for(const field of ['refunded','disputed']){
    charge[field]=true;
    assert.equal((await get('academia/aula')).status,403);
    charge[field]=false;
  }
  charge.created=1;
  assert.equal((await get('academia/archivo')).status,403);
});

test('student: private sync rejects stale edits, cross-owner writes and revoked orders', async t=>{
  const {StudentState}=await import('../worker/student-state.js');
  const {releaseKey}=await import('../worker/academy.js');
  const {academyAssets}=await import('../worker/academy-assets.js');
  const {call,env,map,cookie,s}=setup(t,true);
  env.ACADEMY_EDITION='criterio-v1';
  map.set(releaseKey,academyAssets.aula.hash);
  const local=new Map();
  const instance=new StudentState({storage:{transaction:fn=>fn({get:k=>local.get(k),put:(k,v)=>local.set(k,v)})}});
  env.STUDENT_STATE={idFromName:s=>s,get:()=>({fetch:(url,opts)=>instance.fetch(new Request(url,opts))})};
  const get=()=>call('academia/estado',{headers:{cookie}});
  const post=(payload,origin=site)=>call('academia/estado',{method:'POST',
    headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify(payload)});
  assert.equal((await call('academia/estado')).status,403);
  const {owner,version}=await (await get()).json();
  assert.equal(owner.length,64);
  const row={owner,version,data:{reader:'Nora',wb_6_1_date:'2026-12-27',done1:true,wb_4_2_r3:'Prueba'}};
  assert.equal((await post(row,'https://example.org')).status,403);
  assert.equal((await post({...row,owner:'otro'})).status,403);
  assert.equal((await post({...row,data:{role:'admin'}})).status,422);
  assert.equal((await post(row)).status,200);
  assert.equal((await post(row)).status,409);
  assert.deepEqual((await (await get()).json()).data,row.data);
  s.payment_intent.latest_charge.refunded=true;
  assert.equal((await get()).status,403);
  assert.equal((await post(row)).status,403);
});

test('student: client reconciles devices and replays unsent changes after reconnecting', async ()=>{
  const {runInNewContext}=await import('node:vm');
  const js=await readFile(new URL('../public/alumno/sync.js',import.meta.url),'utf8');
  let row={owner:'test',version:0,data:{}},offline=false;
  const device=(m=new Map())=>{
    const context={
      window:{},localStorage:{getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},
      document:{body:{dataset:{}},addEventListener(){}},addEventListener(){},setTimeout(){},setInterval(){},clearTimeout(){},
      slot:null,$:()=>({open:false}),data:{},confirm:()=>false,
      async fetch(_,options){
        if(offline)throw Error('offline');
        if(!options.body)return Response.json(row);
        const change=JSON.parse(options.body);
        if(change.version!==row.version)return Response.json(row,{status:409});
        row={...change,version:row.version+1};return Response.json(row)
      }
    };
    runInNewContext(js+';this.sync=studentSync("/",()=>{},s=>this.status=s)',context);
    return context;
  };
  const draft=new Map(),one=device(),two=device(draft);
  await one.sync.start();await two.sync.start();
  one.data.done1=true;two.data.wb_6_1_date='2026-12-27';
  await one.sync.refresh();await two.sync.refresh();await two.sync.refresh();
  assert.equal(row.data.done1,true);assert.equal(row.data.wb_6_1_date,'2026-12-27');
  offline=true;two.data.wb_6_2_r0='un intento pendiente';two.window.queueSave();
  await two.sync.refresh();assert.equal(two.status,'Cambios pendientes');
  offline=false;const restored=device(draft);await restored.sync.start();await restored.sync.refresh();
  assert.equal(row.data.wb_6_2_r0,'un intento pendiente');assert.equal(draft.size,0);
  one.data.wb_6_2_r0='otra respuesta';await one.sync.refresh();
  assert.equal(one.data.wb_6_2_r0,row.data.wb_6_2_r0);
});

test('academy: full courses and the paid annual pack open the films; each range is checked', async t=>{
  const store=new Map([[filmRelease,Buffer.from('{}')],[filmKey(9,'mp4'),Buffer.from('0123456789')]]);
  const LESSONS={
    head:async k=>store.has(k)?{size:store.get(k).length}:null,
    get:async(k,o)=>store.has(k)?{body:o?.range?store.get(k).subarray(o.range.offset,o.range.offset+o.range.length):store.get(k)}:null
  };
  for(const kind of ['curso','completo'])await t.test(kind,async t=>{
    const {call,cookie,env,s}=setup(t,true,kind);
    env.LESSONS=LESSONS;
    const get=(path,extra={})=>call('academia/clase/'+path,{headers:{cookie,...extra}});
    assert.equal((await call('academia/clase/9.mp4')).status,403);
    const whole=await get('9.mp4');
    assert.equal(whole.status,200);
    assert.equal(whole.headers.get('Content-Type'),'video/mp4');
    assert.equal(whole.headers.get('Cache-Control'),'private, no-store');
    assert.equal(await whole.text(),'0123456789');
    for(const [range,part,text] of [['bytes=2-4','2-4','234'],['bytes=7-','7-9','789'],['bytes=-2','8-9','89'],['bytes=5-99','5-9','56789']]){
      const r=await get('9.mp4',{Range:range});
      assert.equal(r.status,206);
      assert.equal(r.headers.get('Content-Range'),'bytes '+part+'/10');
      assert.equal(await r.text(),text);
    }
    assert.equal((await get('9.mp4',{Range:'bytes=10-'})).status,416);
    for(const path of ['8.mp4','22.mp4','09.mp4','9.zip','lista.json'])assert.equal((await get(path)).status,404);
    assert.equal((await call('academia/clase/9.mp4',{method:'POST',headers:{cookie}})).status,405);
    s.payment_intent.latest_charge.created=s.created=1700000000;
    assert.equal((await get('9.mp4')).status,200,'no expiry');
    env.ACADEMY_EDITION='';
    assert.equal((await get('9.mp4')).status,404);
    env.ACADEMY_EDITION='criterio-v1';
    s.payment_intent.latest_charge.refunded=true;
    assert.equal((await get('9.mp4',{Range:'bytes=0-1'})).status,403);
  });
  for(const kind of ['libro','cuadernos'])await t.test(kind,async t=>{
    const {call,cookie,env,map,s}=setup(t,true,kind);
    Object.assign(env,{LESSONS,ACADEMY_EDITION:'criterio-v1'});
    map.set(releaseKey,academyAssets.aula.hash);
    const request=()=>call('academia/clase/9.mp4',{headers:{cookie,Range:'bytes=2-5'}});
    if(kind==='cuadernos')return assert.equal((await request()).status,403);
    const video=await request();
    assert.equal(video.status,206);
    assert.equal(await video.text(),'2345');
    s.payment_intent.latest_charge.created=s.created=1700000000;
    assert.equal((await request()).status,403);
  });
});
test('course: closed without the classroom, the films, its own switch or a unique price', async t=>{
  for(const kind of ['curso','completo'])await t.test(kind,async t=>{
    const {call,env,map,start}=setup(t,true,kind);
    const mode=async()=>(await (await call(kind+'/estado')).json()).mode;
    assert.equal(await mode(),'live');
    const closed=async(change,restore)=>{change();assert.equal(await mode(),'closed');
      assert.equal((await start('__Host-ll-live-'+kind+'-attempt='+crypto.randomUUID())).status,503);restore();assert.equal(await mode(),'live')};
    const films=env.LESSONS,name=kind==='curso'?'STRIPE_COURSE_PRICE_ID':'STRIPE_COMPLETE_PRICE_ID',own=env[name];
    await closed(()=>{delete env.LESSONS},()=>{env.LESSONS=films});
    await closed(()=>map.delete(releaseKey),()=>map.set(releaseKey,academyAssets.aula.hash));
    await closed(()=>{env.COURSE_SALES='closed'},()=>{env.COURSE_SALES='live-v1'});
    await closed(()=>{env[name]=env.STRIPE_PRICE_ID},()=>{env[name]=own});
  });
});
test('course: only the complete offer sends Premium, with its own signed product', async t=>{
  for(const [kind,expected] of [['curso',[]],['completo',['leer-con-criterio-completo']]])await t.test(kind,async t=>{
    const {event,calls,mail,s,call,cookie}=setup(t,true,kind);
    assert.equal((await event()).status,200);
    assert.deepEqual(bookMessages(calls).map(m=>m.product),expected);
    const {text,html}=mail[0].body;
    assert.match(text,/Entrar en mi curso/);
    assert.match(text,/sin caducidad/);
    assert.doesNotMatch(text+html,/30 días|2126/);
    assert.equal(/12 meses/.test(text),kind==='completo');
    assert.equal(/lectorapp/i.test(text),kind==='completo');
    const status=await (await call(kind+'/estado',{headers:{cookie}})).json();
    assert.equal(status.expires,undefined);
    assert.equal(!!status.archive,kind==='completo');
    const charge={...s.payment_intent.latest_charge,refunded:true,livemode:true,metadata:s.metadata};
    assert.equal((await event('charge.refunded',charge)).status,200);
    assert.deepEqual(bookMessages(calls).filter(m=>m.revoked).map(m=>m.product),expected);
  });
});

test('legacy purchase: recover the original link and monthly benefit without video; never reuse an old unpaid session',async t=>{
  const {s,cookie,call,start,calls,event,recover,mail}=setup(t,true);
  s.metadata.sku=legacyBook.sku;
  s.amount_total=s.payment_intent.amount_received=990;
  s.line_items.data[0].price={id:price};
  const attempt='__Host-ll-live-attempt='+crypto.randomUUID();
  s.status='open';s.url=target;
  assert.equal((await (await call('estado',{headers:{cookie}})).json()).state,'expired');
  assert.equal((await start(attempt+'; '+cookie)).status,503); // Missing ZIP, not the old checkout.
  s.status='complete';
  assert.equal((await event()).status,200);
  assert.match(mail[0].body.text,/9,90 €/);
  assert.doesNotMatch(mail[0].body.text,/12 meses/);
  assert.equal(bookMessages(calls)[0].product,legacyBook.sku);
  const grant=await recover(mail[0].body.text.match(/#entrega=(\w+)/)[1]);
  assert.equal(grant.status,200);
  const headers={cookie:grant.headers.get('set-cookie').split(';')[0]};
  assert.equal((await (await call('estado',{headers})).json()).premium,'30 días');
  assert.equal((await call('academia/clase/1.mp4',{headers})).status,403);
});
test('new edition: require an informed checkout, reject a mismatched unit amount and verify the temporary video entitlement',async t=>{
  const {call,cookie,s}=setup(t,true);
  const old=await call('iniciar',{method:'POST',headers:{origin:site,cookie:'__Host-ll-live-attempt='+crypto.randomUUID(),'Content-Type':'application/json'},body:JSON.stringify({mode:'live'})});
  assert.equal(old.status,409);
  const headers={cookie};
  const status=async ()=>(await (await call('estado',{headers})).json());
  const paid=await status();
  assert.equal(paid.premium,'12 meses');
  assert.match(paid.conversion.eventID,/^[a-f0-9]{64}$/);
  assert.deepEqual(paid.conversion,{sku:'despues-de-leer-anual',value:12,eventID:(await status()).conversion.eventID});
  assert.ok(!cookie.includes(paid.conversion.eventID));
  assert.equal(paid.videoPass,true);
  s.line_items.data[0].price.unit_amount=990;
  assert.equal((await status()).conversion,undefined);
  assert.equal((await call('descargar',{headers})).status,403);
});
test('canonical classroom serves a verified order on LectorLab; no private data for guests or refunded purchases',{skip:!process.env.PACK_DIR},async t=>{
  const {cookie,env,map,s}=setup(t,true);
  const {academyKey}=await import('../worker/academy.js');
  const bytes=await readFile(process.env.PACK_DIR+'/LectorLab-Academia-interactiva.html');
  map.set(academyKey(academyAssets.aula),bytes);
  env.STUDENT_STATE={};
  env.ASSETS={fetch:()=>new Response('public entrance')};
  const get=(cookie='',suffix='')=>worker.fetch(new Request(site+'/academia/aula/'+suffix,{headers:{cookie}}),env);
  assert.equal(await (await get()).text(),'public entrance');
  const active=await get(cookie);
  assert.match(active.headers.get('cache-control'),/no-store/);
  assert.match(await active.text(),/data-host="tienda"/);
  assert.equal(await (await get(cookie,'?cuenta=1')).text(),'public entrance');
  s.payment_intent.latest_charge.refunded=true;
  assert.equal(await (await get(cookie)).text(),'public entrance');
});
