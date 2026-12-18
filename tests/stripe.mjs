import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import worker from '../worker/index.js';

const site='https://lectorlab.nicolasrp432.workers.dev';
const price='price_fixture';
const id='cs_test_1234567890abcdefgh';
const target='https://checkout.stripe.com/c/pay/fixture';
const session={id,mode:'payment',metadata:{sku:'despues-de-leer-128',price},livemode:false,amount_total:990,
  currency:'eur',status:'complete',payment_status:'paid',created:123,
  line_items:{has_more:false,data:[{price:{id:price},quantity:1}]},
  payment_intent:{status:'succeeded',amount_received:990,currency:'eur',livemode:false,
    latest_charge:{paid:true,captured:true,disputed:false,amount_refunded:0,refunded:false}}};
function setup(t,live=false){
  const mode=live?'live':'test';
  const map=new Map();
  const env={STRIPE_SECRET_KEY:'rk_'+mode+'_example00000000',STRIPE_PRICE_ID:price,PACK_SALES:mode,
    STRIPE_WEBHOOK_SECRET:'whsec_'+'example00000000',PACKS:{get:async k=>map.get(k),put:async(k,v)=>map.set(k,v)}};
  const s=structuredClone(session);
  s.id=s.id.replace('test',mode);
  s.livemode=s.payment_intent.livemode=live;
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    calls.push({url,opts});
    assert.ok(url.startsWith('https://api.stripe.com/v1/'));
    if(url.endsWith('/prices/'+price))return Response.json({id:price,active:true,unit_amount:990,
      currency:'eur',livemode:live,type:'one_time',tax_behavior:'inclusive'});
    if(opts.method==='POST')return Response.json({...s,status:'open',payment_status:'unpaid',url:target});
    assert.ok(url.includes('latest_charge')&&url.includes('line_items'));
    return Response.json(s);
  });
  const call=(path,options={})=>worker.fetch(new Request(site+'/api/pack/'+path,options),env);
  const cookie='__Host-ll-'+mode+'='+s.id;
  const start=(cookie,origin=site)=>call('iniciar',{method:'POST',headers:{origin,cookie,'Content-Type':'application/json'},
    body:JSON.stringify({mode,amount:1,price:'price_attack',success_url:'https://example.org/'})});
  return {env,s,call,cookie,start,calls,map};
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
  assert.equal(opts.body.get('allowed_payment_method_types[0]'),'card');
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
  const {call,start,cookie,map,calls}=setup(t,true);
  const status=await call('estado');
  assert.equal((await status.json()).mode,'closed');
  map.set('despues-de-leer-128-v1.zip',new Uint8Array(100).buffer);
  assert.equal((await start('__Host-ll-live-attempt='+crypto.randomUUID())).status,503);
  assert.equal((await call('descargar',{headers:{cookie}})).status,503);
  assert.ok(!calls.some(c=>c.opts.method==='POST'));
});
test('private pack integrity and download', {skip:!process.env.PACK_FILE},async t=>{
  const {call,map,cookie}=setup(t,true);
  const zip=await readFile(process.env.PACK_FILE);
  map.set('despues-de-leer-128-v1.zip',zip);
  const r=await call('descargar',{headers:{cookie}});
  assert.equal(r.status,200);
  assert.equal(r.headers.get('Content-Type'),'application/zip');
  assert.ok(zip.equals(Buffer.from(await r.arrayBuffer())));
});
