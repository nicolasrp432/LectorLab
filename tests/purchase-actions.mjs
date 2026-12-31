import assert from 'node:assert/strict';

export async function testPurchaseActions(browser, base) {
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  page.setDefaultTimeout(8500);
  const errors = [], starts = [];
  page.on('pageerror', err => errors.push(err.message));
  const book = '/tienda/despues-de-leer/';
  const notes = '/tienda/cuadernos-lectorlab/';
  const mock = 'https://checkout.stripe.com/c/pay/mock';
  let order = {mode:'live', state:'none'};
  await page.route(mock, route => route.fulfill({body:'Checkout',contentType:'text/html'}));
  await page.route('**/api/pack/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if(path.endsWith('/iniciar')){
      starts.push([path, req.method(), req.postDataJSON()]);
      await route.fulfill({json:{url:mock}});
    } else await route.fulfill({json:order});
  });
  const locate = selector => page.locator(selector);
  try {
    for(const [path,selector,prepare] of [
      ['/','#hero-cta'],['/','.dusk-detail','.dusk-sample'],
      [book,'#studio-0 [data-buy]'],[book,'#ddl-cinema [data-buy]','#ddl-play'],
      [book,'.ddl-end [data-buy]'],[book,'#ddl-buy'],
      [notes,'.notebook-details [data-buy]'],[notes,'#ddl-buy'],
      ['/tienda/','.product-foot [data-buy="cuadernos"]'],
      ['/tienda/','.cab-sheet:visible .cab-buy','.cab-point[data-spot="0"]']
    ]) {
      const previous = starts.length;
      await page.goto(base+path);
      if(prepare) await locate(prepare).click();
      assert.equal(starts.length,previous,'Viewing a page or sample must not start a checkout');
      await locate(selector).click();
      await page.waitForURL(mock);
      const notebooks = path===notes || selector.includes('cuadernos');
      assert.deepEqual(starts.slice(previous), [[notebooks?'/api/pack/cuadernos/iniciar':'/api/pack/iniciar','POST',notebooks?{mode:'live'}:{mode:'live',edition:'despues-de-leer-anual'}]]);
    }
    const before = starts.length;
    order = {mode:'live',state:'paid',paidMode:'live',book:'ready',premium:'12 meses',mail:'accepted'};
    await page.goto(base+book);
    await locate('#ddl-download').waitFor();
    await locate('#studio-0 [data-buy]').click();
    assert.ok(await locate('#ddl-download').isVisible());
    await page.goto(base+'/');
    await locate('#hero-cta').click();
    await locate('#ddl-download').waitFor();
    assert.match(await locate('#book-access').innerText(),/12 meses/);
    await page.goto(base+book+'?demo=1');
    await locate('#studio-0 [data-buy]').click();
    assert.equal(starts.length,before,'Do not start a new purchase for a paid order or simulation');
    assert.deepEqual(errors,[]);
    console.log('PASS: direct checkout, free preview, correct pack, recovery and demo.');
  }finally{await page.close();}
}
