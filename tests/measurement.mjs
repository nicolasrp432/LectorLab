import {chromium} from 'playwright';
// Run after npm run build. All requests, including Meta and Stripe, are intercepted locally.
import assert from 'node:assert/strict';
const origin='https://lectorlab.space';
const path='/tienda/despues-de-leer/';
const kit=origin+path;
const conversion={eventID:'c'.repeat(64),sku:'despues-de-leer-anual',value:12};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const p=await browser.newPage({viewport:{width:360,height:740},reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  let events=[], requests=0, paid=false;
  p.on('pageerror',err=>console.log('error',err.message));
  p.on('console',m=>{ if(m.text().startsWith('test:'))events.push(JSON.parse(m.text().slice(5))); });
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url()), k=u.pathname;
    if(u.hostname==='connect.facebook.net'){
      requests++;
      return r.fulfill({contentType:'text/javascript',body:`const report=(...args)=>console.log('test:'+JSON.stringify(args)); for (const a of fbq.queue) report(...a);fbq.callMethod=report;`});
    }
    if(u.hostname==='checkout.stripe.com') {
      paid=true; return r.fulfill({contentType:'text/html',body:'<a href="'+kit+'?pago=volver#kit">Volver</a>'});
    }
    if(u.origin!==origin) return r.abort();
    if(k.startsWith('/api/pack/'))return r.fulfill({json:k.endsWith('iniciar')?{url:'https://checkout.stripe.com/c/pay/mock',conversion}:paid?{state:'paid',paidMode:'live',mode:'live',mail:'accepted',book:'ready',conversion}:{state:'none',mode:'live',academy:true}});
    if(k.startsWith('/api/')||k.endsWith('.mp4'))return r.abort();
    return r.fulfill({path:'dist'+k+(k.endsWith('/')?'index.html':'')}).catch(()=>r.abort());
  });
  const click=s=>p.locator(s).click();
  await p.goto(kit+'?utm_source=ig');
  await p.locator('.ll-actions').waitFor();
  
  assert.equal(requests,0);
  await click('.ll-actions [value=no]');
  await p.reload();
  assert.equal(requests,0);
  await click('.ll-edit');
  await click('.ll-actions [value=yes]');
  await p.waitForFunction(()=>window.fbq?.callMethod!==undefined);
  assert.equal(requests,1);
  assert.deepEqual(events.filter(e=>e[0]==='track').map(e=>e[1]),['PageView','ViewContent']);
  await click('#ddl-buy');
  await p.getByText('Volver',{exact:true}).click();
  await p.waitForFunction(()=>window.fbq?.callMethod!==undefined);
  await p.locator('#ddl-download').waitFor({state:'visible'});
  await p.reload();
  await p.waitForLoadState('load');
  
  assert.equal(events.filter(e=>e[1]==='InitiateCheckout').length,1);
  const sales=events.filter(e=>e[1]==='Purchase');
  assert.equal(sales.length,1);
  assert.equal(sales[0][2].value,12);
  assert.equal(sales[0][3].eventID,conversion.eventID);
  const prev=requests;
  for(const suffix of ['?demo=1','?prueba=stripe','#entrega=confidential','?token=sample']) await p.goto(kit+suffix);
  await p.goto(origin+'/academia/');
  assert.equal(requests,prev);
  await p.goto(kit);
  await click('.ll-edit');
  await click('.ll-actions [value=no]');
  await p.reload();
  assert.equal(requests,prev+1);
  assert.equal(events.at(-1)[1],'revoke');
  console.log('PASS: consent, product, checkout, unique confirmed purchase, private pages and revocation.');
}finally{await browser.close()}
