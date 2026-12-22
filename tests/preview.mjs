// Run after npm run build with PACK_DIR pointing outside the repository.
// Real private archives + real Worker, simulated Stripe transport and signatures.
import { readFile } from 'node:fs/promises';
import { join,resolve,extname } from 'node:path';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { chromium } from 'playwright';
import { PREVIEW_ORIGIN as origin } from '../src/data/origins.js';
import worker from '../worker/index.js';

const dir = process.env.PACK_DIR;
const code = (await readFile(join(dir,'.review'),'utf8')).trim();
const data = new Map(), files = {};
const env = {PACKS:{get:async k=>data.get(k),put:async(k,v)=>data.set(k,v)},
  STRIPE_PACK_TEST_SIGNING_SECRET:'whsec_fake_local_test'};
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
const api = (path,options) => worker.fetch(new Request(origin+'/api/pack/pruebas/'+path,options),env);
for (const [kind,p] of Object.entries(offers)) {
  const b = files[kind] = await readFile(join(dir,p.file));
  const encoded = b.toString('base64');
  const n = Math.ceil(encoded.length/(4*p.chunks))*4;
  for (let i=0; i<p.chunks; i++) data.set(p.file+'.b64'+(p.chunks===1?'':'.'+i),encoded.slice(n*i,n*(i+1)));
  assert.equal((await api(kind+'/iniciar',{method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({code:'x'.repeat(32)})})).status,403);
}
async function notify(session,signature=true,type='checkout.session.completed') {
  const body = JSON.stringify({type,livemode:false,data:{object:session}});
  const t = Math.floor(Date.now()/1000);
  const mac = createHmac('sha256',signature?env.STRIPE_PACK_TEST_SIGNING_SECRET:'wrong').update(t+'.'+body).digest('hex');
  return api('eventos',{method:'POST',body,headers:{'Stripe-Signature':'t='+t+',v1='+mac}});
}
// Capture outbound mail locally, including the exact link a reader would open.
const emails=[];
env.PACK_TEST_RECIPIENT='pruebas@example.org';
env.RESEND_API_KEY='re_'+crypto.randomUUID();
env.PACK_LINK_SECRET=crypto.randomUUID();
env.PACK_FROM='tienda@example.org';
const originalFetch=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
  assert.equal(url,'https://api.resend.com/emails');
  const body=JSON.parse(options.body);
  assert.deepEqual(body.to,[env.PACK_TEST_RECIPIENT]);
  emails.push(body);
  return Response.json({id:'simulated-provider'});
};
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
const mime = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
try {
  for (const width of [1440,390,320]) {
    const context=await browser.newContext({viewport:{width,height:width>400?900:844},isMobile:width<400,hasTouch:width<400,acceptDownloads:true});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',async route=>{
      const r=route.request(),u=new URL(r.url());
      if(u.origin==='https://buy.stripe.com')return route.fulfill({body:'Checkout local'});
      if(u.origin!==origin)return route.abort();
      if(u.pathname.startsWith('/api/pack/')){
        const response=await worker.fetch(new Request(u,{method:r.method(),headers:await r.allHeaders(),body:r.postDataBuffer()}),env);
        return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      }
      const path=resolve('dist','.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
      if(!path.startsWith(resolve('dist')+'/'))return route.abort();
      return route.fulfill({path,contentType:mime[extname(path)]}).catch(()=>route.abort());
    });
    for (const [kind,p] of Object.entries(offers)) {
      const offer=origin+'/tienda/'+(kind==='libro'?'despues-de-leer':'cuadernos-lectorlab')+'/?prueba=stripe';
      await page.goto(offer+'#kit');
      await page.locator('#ddl-code').fill(code);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.locator('#ddl-buy').click();
      await page.waitForURL(p.url+'**',{timeout:8000});
      const ref=new URL(page.url()).searchParams.get('client_reference_id');
      assert.match(ref,/^[a-f0-9]{64}$/);
      const cookie=(await context.cookies(origin)).find(c=>c.name.endsWith('-'+kind));
      assert.ok(cookie?.httpOnly && cookie.secure && cookie.sameSite==='Lax');
      const headers={cookie:cookie.name+'='+cookie.value};
      const session={payment_link:p.link,mode:'payment',livemode:false,id:'cs_test_'+ref,metadata:{price:p.price,sku:p.sku,channel:'sandbox-preview'},
        status:'complete',payment_status:'paid',amount_total:p.amount,currency:'eur',client_reference_id:ref};
      assert.equal((await notify(session,false)).status,400);
      for(const change of [{payment_status:'unpaid'},{livemode:true},{amount_total:9},{metadata:{}},{payment_link:'bad'}]){
        assert.equal((await (await notify({...session,...change})).json()).ignored,true);
      }
      assert.equal((await api(kind+'/descargar',{headers})).status,403);
      await page.goto(offer+'&pago=volver#kit');
      await page.locator('#ddl-retry').waitFor();
      assert.ok(await page.locator('#ddl-download').isHidden());
      const before=emails.length;
      await notify({...session,customer_details:{email:'other@example.org'}});
      assert.equal(emails.length,before);
      session.customer_details={email:env.PACK_TEST_RECIPIENT};
      for(let i=0;i<2;i++)assert.equal((await notify(session)).status,200);
      assert.equal(emails.length,before+1);
      const email=emails.at(-1);
      assert.ok(email.subject.startsWith('[Prueba]'));
      const link=email.html.match(/href="([^"]+#entrega=[0-9a-f]{64})"/)[1];
      assert.ok(link.startsWith(offer+'#entrega='));
      assert.equal((await api(kind+'/descargar')).status,403);
      assert.equal((await api((kind==='libro'?'cuadernos':'libro')+'/descargar',{headers})).status,403);
      await page.locator('#ddl-retry').click();
      await page.locator('#ddl-download').waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const [d] = await Promise.all([page.waitForEvent('download'),page.locator('#ddl-download').click()]);
      assert.match(await page.locator('#ddl-status').textContent(),/ZIP verificado/);
      assert.equal(d.suggestedFilename(),p.file);
      assert.ok((await readFile(await d.path())).equals(files[kind]));
      await context.clearCookies();
      await page.goto(link);
      await page.locator('#ddl-download').waitFor({timeout:5000});
      assert.ok(!page.url().includes('entrega='));
      assert.ok(await page.locator('#ddl-buy').isHidden());
      const [copy]=await Promise.all([page.waitForEvent('download'),page.locator('#ddl-download').click()]);
      assert.ok((await readFile(await copy.path())).equals(files[kind]));
      const key=p.file+'.b64'+(p.chunks===1?'':'.0');
      const saved=data.get(key);
      data.set(key,'AAAA'+saved.slice(4));
      assert.equal((await api(kind+'/descargar',{headers})).status,503);
      data.set(key,saved);
      // Isolated UI contract for the paid state. No external traffic or mail.
      assert.ok(await page.locator('#ddl-mail').isHidden());
      const actions=[];
      await page.route('**/api/pack/**',async route=>{
        const request=route.request();
        if(request.url().endsWith('/estado'))return route.fulfill({json:{
          state:'paid',paidMode:'live',mode:'live',mail:'accepted',review:'available'
        }});
        assert.ok(request.url().endsWith('/correo'));
        const {action}=request.postDataJSON();
        actions.push(action);
        return route.fulfill({json:action==='resend'?{sent:true}:{review:action==='review'?'requested':'cancelled'}});
      });
      await page.goto(offer.split('?')[0]+'#kit');
      await page.locator('#ddl-resend').waitFor({timeout:5000});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.locator('#ddl-resend').click();
      await page.getByText('Enlace enviado.',{exact:false}).waitFor({timeout:3500});
      await page.locator('#ddl-review').click();
      await page.getByText('Cancelar el correo de reseña').click({timeout:3500});
      await page.locator('#ddl-feedback').waitFor({state:'hidden',timeout:3500});
      assert.deepEqual(actions,['resend','review','cancel']);
      await page.unroute('**/api/pack/**');
      console.log('PASS',width,kind,p.size);
    }
    assert.deepEqual(errors,[]);
    await context.close();
  }
} finally { globalThis.fetch=originalFetch; await browser.close(); }
