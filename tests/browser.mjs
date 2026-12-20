import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import worker from '../worker/index.js';
import { skills, kit } from '../src/data/catalog.js';
import { club } from '../src/data/club.js';
import { allPages } from '../scripts/site/pages.mjs';

const root = resolve('dist');
const mime = {'.html':'text/html', '.css':'text/css', '.js':'application/javascript', '.webp':'image/webp', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.ttf':'font/ttf', '.pdf':'application/pdf'};
const server=createServer(async(req,res)=>{
  try {
    if(req.url.startsWith('/api/pack/')){
      const result=await worker.fetch(new Request('https://lectorlab.nicolasrp432.workers.dev'+req.url),{});
      res.writeHead(result.status,Object.fromEntries(result.headers));
      res.end(await result.text());
      return;
    }
    let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!path.startsWith(root+'/') && path!==root) throw Error('invalid path');
    if((await stat(path)).isDirectory()) path=join(path,'index.html');
    res.setHeader('Content-Type',mime[extname(path)]||'application/octet-stream');res.end(await readFile(path));
  }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--no-sandbox']});
const errors=[], failures=[], accessibility=[], layoutIssues=[];
const context=await browser.newContext();
const page=await context.newPage();
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400) failures.push(`${r.status()} ${r.url()}`);});
await mkdir('tmp/qa',{recursive:true});
try {
  for(const width of (process.env.QA_SKIP_LAYOUT ? [] : [1440,768,390,320])) {
    await page.setViewportSize({width,height:900});
    // Reduced motion makes geometry assertions deterministic; animated path is tested below.
    await page.emulateMedia({reducedMotion:'reduce'});
    for(const {path} of allPages()) {
      const url=path==='index.html'?'/':'/'+path.replace('index.html','');
      await page.goto(base+url,{waitUntil:'networkidle'});
      await page.evaluate(()=>document.fonts.ready);
      await page.locator('img').evaluateAll(images => Promise.all(images.map(async img => {
        img.loading = 'eager';
        await img.decode().catch(() => {});
      })));
      assert.equal(await page.locator('h1').count(),1,`${width} ${url}: one main heading`);
      if (!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)) {
        const overflowing=await page.locator('main *').evaluateAll(els=>els.filter(el=>el.getBoundingClientRect().right>innerWidth+1).map(el=>({tag:el.tagName,cls:el.className,right:el.getBoundingClientRect().right})).slice(0,12));
        layoutIssues.push({width,url,overflowing});
      }
      const broken=await page.locator('img').evaluateAll(images=>images.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src));
      assert.deepEqual(broken,[],`${width} ${url}: images`);
      if(width===1440) {
        const links=await page.locator('a[href]').evaluateAll(as=>as.map(a=>a.getAttribute('href')).filter(h=>h.startsWith('/')||h.startsWith('#')));
        for(const href of links) {
          const target=new URL(href,base+url);let file=resolve(root,'.'+target.pathname);if(target.pathname.endsWith('/')) file=join(file,'index.html');
          const html=await readFile(file,'utf8');
          if(target.hash) assert.ok(html.includes(`id="${decodeURIComponent(target.hash.slice(1))}"`),`${url}: missing anchor ${href}`);
        }
      }
    }
    console.log(`CHECKED: ${allPages().length} pages at ${width}px; ${layoutIssues.filter(x=>x.width===width).length} layout issues.`);
  }
  await writeFile('tmp/qa/layout.json',JSON.stringify(layoutIssues,null,2));
  console.log(JSON.stringify({layoutIssues}));
  await page.setViewportSize({width:1440,height:1000});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const path of ['/','/tienda/','/tienda/despues-de-leer/','/tienda/curso-lectura-rapida/','/tienda/cuadernos-lectorlab/','/laboratorio/',kit.lab,'/laboratorio/mesa/','/habilidades/','/habilidades/comunicar/']) {
    await page.goto(base+path,{waitUntil:'networkidle'});
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    for(const v of result.violations) accessibility.push({path,id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))});
  }
  await writeFile('tmp/qa/accessibility.json',JSON.stringify(accessibility,null,2));
  // Library recommendations, the shared title in two goals, and saved books.
  await page.goto(base+'/habilidades/',{waitUntil:'networkidle'});
  assert.equal(await page.locator('.lib-volume').count(),18);
  const lit = page.locator('.lib-row.lit .lib-volume.lit');
  for(const entry of skills){
    await page.locator('.lib-goal').click();
    await page.locator(`[data-goal="${entry.slug}"]`).click();
    assert.equal(await lit.getAttribute('data-id'),entry.books[0]);
    for(const id of entry.books.slice(1)){
      await page.locator('.lib-more').click();
      assert.equal(await lit.getAttribute('data-id'),id);
    }
  }
  await page.goto(base+'/habilidades/?objetivo=foco-y-habitos',{waitUntil:'networkidle'});
  await page.locator('.lib-suggestion').click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#lib-name').innerText(),'Enfócate');
  assert.equal(await page.locator('.lib-practice').getAttribute('href'),'/habilidades/foco-y-habitos/#ejercicio');
  await page.locator('.lib-save').click();
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'networkidle'});
  await page.locator('.lib-list').click();
  await page.locator('.lib-saved div button').click();
  assert.equal(await page.locator('.lib-save').getAttribute('aria-pressed'),'true');
  await page.locator('.lib-save').click();
  await page.keyboard.press('Escape');
  await page.locator('.lib-zoom').click();
  assert.ok(await page.locator('.lib-row').first().evaluate(row=>row.scrollWidth>row.clientWidth));
  await page.locator('.lib-zoom').click();
  await page.setViewportSize({width:1440,height:1000});
  console.log('PASS: library selection, lighting, navigation, deep links, saved books and mobile zoom.');
  // Revisiting an unfinished challenge resumes it. A completed one earns a single stamp.
  const lesson = club['charlas-ted'];
  const openLesson = async () => {
    await page.locator('.lib-volume[data-id="charlas-ted"]').click();
    await page.locator('.club-start').click();
  };
  const stampCount = () => page.locator('.club-entry .club-count').innerText();
  const answers = page.locator('#club .club-answer');
  await openLesson();
  await page.locator('#club .club-question').click();
  await answers.filter({hasText:lesson.answers[1]}).click();
  assert.ok((await page.locator('#club .club-feedback').innerText()).trim());
  assert.equal(await stampCount(),'0/18');
  await answers.filter({hasText:lesson.answers[0]}).click();
  assert.ok(await page.locator('#club .club-challenge').isVisible());
  await page.reload({waitUntil:'networkidle'});
  await openLesson();
  assert.equal(await page.locator('#club .club-challenge p').textContent(),lesson.challenge);
  assert.equal(await stampCount(),'0/18');
  await page.locator('#club .club-complete').click();
  assert.equal(await page.locator('#club-title').textContent(),lesson.seal);
  await page.locator('#club .club-album').click();
  assert.equal(await page.locator('#club .club-slot').count(),6);
  assert.equal(await page.locator('#club .club-slot[data-step="won"]').getAttribute('data-id'),'charlas-ted');
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await stampCount(),'1/18');
  await openLesson();
  assert.ok(await page.locator('#club .club-won').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await stampCount(),'1/18');
  console.log('PASS: reading club retry, challenge resume, album and persistent one-time stamp.');
  await page.goto(base+'/',{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  const fonts=await page.evaluate(()=>[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replaceAll('"','')+' '+f.style));
  for (const face of ['Bricolage Grotesque normal','Fraunces italic','Space normal']) assert.ok(fonts.includes(face),face);
  assert.equal(await page.locator('#lectorapp .ll-app-copy a').getAttribute('href'),'https://app-lector-journal.vercel.app/?utm_source=lectorlab&utm_medium=referral&utm_content=presentacion');
  // The hero opens the real sample without leaving the home page.
  const reader = page.locator('#dusk-reader');
  await page.locator('.dusk-book').click();
  assert.ok(await reader.isVisible());
  assert.equal(await reader.locator('.dusk-count').innerText(),'2–3 de 12');
  assert.equal(await reader.locator('.dusk-leaf').isHidden(),true);
  await page.keyboard.press('ArrowRight');
  assert.equal(await reader.locator('.dusk-left img').getAttribute('alt'),kit.samplePages[3]);
  await page.keyboard.press('ArrowLeft');
  await reader.locator('.dusk-zoom').click();
  assert.equal(await reader.locator('.dusk-count').innerText(),'2 de 12');
  await reader.locator('.dusk-zoom').click();
  const bookReview=await new AxeBuilder({page}).include('#dusk-reader').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  for(const v of bookReview.violations) accessibility.push({path:'/#dusk-reader',id:v.id,nodes:v.nodes.map(n=>n.target)});
  await page.keyboard.press('Escape');
  await reader.waitFor({state:'hidden'});
  assert.ok(await page.locator('.dusk-book').evaluate(el=>el===document.activeElement));
  await page.setViewportSize({width:390,height:844});
  await page.locator('.dusk-sample').click();
  for(let n=2;n<=12;n++){
    const image=reader.locator('.dusk-right img');
    await image.evaluate(el=>el.decode());
    assert.equal(await image.getAttribute('alt'),kit.samplePages[n-1]);
    if(n<12)await reader.locator('.dusk-forward').click();
  }
  assert.ok(await reader.locator('.dusk-forward').isDisabled());
  assert.ok(await reader.locator('.dusk-sail').isVisible());
  await reader.locator('.dusk-close').click();
  await page.setViewportSize({width:1440,height:1000});
  console.log('PASS: dusk cover, reduced motion, double spread, zoom, focus and all mobile sample pages.');
  // Verify the bending sheet itself, not just the final page number.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:390,height:844});
  await page.locator('.dusk-book').click();
  await reader.locator('.dusk-leaf').waitFor({state:'hidden',timeout:4500});
  const sheet = await reader.locator('.dusk-right').boundingBox();
  await page.mouse.move(sheet.x+.88*sheet.width,sheet.y+sheet.height/2);
  await page.mouse.down();
  await page.mouse.move(sheet.x+.22*sheet.width,sheet.y+sheet.height/2,{steps:5});
  await page.mouse.up();
  assert.equal(await reader.locator('.dusk-leaf b').count(),20,'both sides of all ten sections');
  await reader.locator('.dusk-leaf').waitFor({state:'hidden',timeout:3000});
  assert.equal(await reader.locator('.dusk-count').innerText(),'3 de 12');
  await page.setViewportSize({width:844,height:390});
  await reader.locator('.dusk-left').waitFor({state:'visible'});
  assert.equal(await reader.locator('.dusk-count').innerText(),'2–3 de 12');
  await page.keyboard.press('Escape');
  await reader.waitFor({state:'hidden',timeout:3000});
  assert.equal(await page.locator('.dusk-book').evaluate(el=>getComputedStyle(el).opacity),'1');
  await page.setViewportSize({width:1440,height:1000});
  await page.emulateMedia({reducedMotion:'reduce'});
  console.log('PASS: swipe, ten hinged strips, orientation change and return to the pier.');
  await page.locator('#hero-cta').click();
  for (const [label,feedback] of [['La caja','Era el cordón.'],['El cordón','¡Sí, el cordón!']]) {
    await page.locator('#ll-start button:first-child').click();
    assert.ok(await page.locator('#ll-scene').isHidden());
    await page.getByRole('button',{name:label,exact:true}).click();
    assert.equal(await page.locator('#ll-case').textContent(),feedback);
    const correct = label === 'El cordón';
    assert.equal(await page.locator('.ll-harbour').isVisible(),correct);
    assert.equal(await page.locator('.ll-continue').isVisible(),correct);
    assert.equal(await page.evaluate(()=>localStorage.getItem('lectorlab.sello.faro.v1')), correct ? '1' : null);
    if (correct) {
      assert.equal(await page.locator('.ll-harbour').evaluate(el=>el.getAnimations({subtree:true}).length),0);
      assert.equal(await page.locator('.ll-continue').getAttribute('href'),'https://app-lector-journal.vercel.app/ruta?utm_source=lectorlab&utm_medium=referral&utm_campaign=del_libro_al_faro&utm_content=memo');
      await page.locator('.ll-view').press('Enter');
      assert.equal(await page.locator('.port-glimpse').evaluate(el=>getComputedStyle(el).opacity),'0');
      await page.locator('.ll-continue').press('Enter');
      const welcome = page.locator('#ll-welcome');
      assert.ok(await welcome.isVisible());
      assert.match(await welcome.locator('#ll-message').innerText(),/muelle/);
      assert.equal(await welcome.locator('.ll-enter').getAttribute('href'),await page.locator('.ll-continue').getAttribute('href'));
      assert.equal(await welcome.evaluate(el=>el.getAnimations({subtree:true}).length),0);
      const review = await new AxeBuilder({page}).include('#ll-welcome').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      for (const v of review.violations) accessibility.push({path:'/#ll-welcome',id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)});
      await page.keyboard.press('Escape');
      await welcome.waitFor({state:'hidden'});
      assert.ok(await page.locator('.ll-continue').evaluate(el=>el===document.activeElement));
      await page.locator('.ll-view').press('Space');
      assert.equal(await page.locator('.port-glimpse').evaluate(el=>getComputedStyle(el).opacity),'1');
      const report = await new AxeBuilder({page}).include('#reto').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      for (const v of report.violations) accessibility.push({path:'/#reto',id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)});
    }
    await page.locator('.ll-again').click();
    assert.ok(await page.locator('#ll-scene').isVisible());
  }
  await page.reload({waitUntil:'networkidle'});
  await page.locator('#ll-start .ll-saved').click();
  assert.match(await page.locator('#ll-greeting').textContent(),/De vuelta al faro/);
  const receiptDownload = page.waitForEvent('download');
  await page.locator('.ll-download').click();
  assert.equal((await receiptDownload).suggestedFilename(),'LectorLab-Faro-de-Bermeo.png');
  await page.locator('.ll-close').click();
  console.log('PASS: local typefaces, LectorApp link, recall, feedback, retry, welcome and saved seal.');

  // Web passport. The existing reward is the first of five local stamps.
  await page.locator('#ll-start .ll-saved').click();
  await page.locator('.ll-atlas-link').click();
  await page.waitForURL(base+'/#lectorapp');
  const atlas=page.locator('#lectorapp');
  const drawer=atlas.locator('#at-window');
  const progress=atlas.locator('.at-book span');
  assert.equal(await progress.textContent(),'1/5');
  assert.equal(await atlas.getAttribute('data-index'),'1');
  await atlas.locator('[data-to="1"]').press('ArrowRight');
  assert.equal(await atlas.getAttribute('data-index'),'2');
  await atlas.locator('[data-to="2"]').press('ArrowLeft');
  for(const [i,name] of ['Billete de cobre','Hoja de jade','Llave de tinta','Estrella polar'].entries()){
    assert.equal(await atlas.getAttribute('data-index'),String(i+1));
    await atlas.locator('.at-play').click();
    const read=drawer.getByRole('button',{name:/Ocultar y recordar/});
    for(const correct of [false,true]){
      if(await read.isVisible())await read.click();
      if([0,2].includes(i))assert.ok(await drawer.locator('.at-text').isHidden());
      await drawer.locator(correct?'[data-right]':'.at-options button:not([data-right])').first().click();
      if(!correct){
        assert.ok((await drawer.locator('.at-help').textContent()).length>0);
        assert.equal(await progress.textContent(),(i+1)+'/5');
      }
    }
    assert.equal(await drawer.locator('h3').innerText(),name);
    assert.equal(await progress.textContent(),(i+2)+'/5');
    const retrieving=page.waitForEvent('download');
    await drawer.locator('.at-save').click();
    assert.equal((await retrieving).suggestedFilename(),'LectorLab-'+name.replaceAll(' ','-')+'.png');
    if(i<3)await drawer.locator('.at-onward').click();
  }
  assert.ok(await drawer.getByText('¡Pasaporte completo!').isVisible());
  assert.equal(await drawer.locator('a').getAttribute('href'),'https://app-lector-journal.vercel.app/ruta?utm_source=lectorlab&utm_medium=referral&utm_campaign=del_libro_al_faro&utm_content=atlas');
  await page.reload({waitUntil:'networkidle'});
  await atlas.locator('.at-book').click();
  assert.equal(await drawer.locator('.is-earned').count(),5);
  const reviewBook=await new AxeBuilder({page}).include('#at-window').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  for(const v of reviewBook.violations) accessibility.push({path:'/#lectorapp',id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)});
  await page.keyboard.press('Escape');
  console.log('PASS: atlas handoff, keyboard navigation, retries, downloads and five stored stamps.');

  // Observe the actual outgoing navigation without contacting the app.
  const guest = await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true});
  await guest.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled');}}));
  await guest.route('https://app-lector-journal.vercel.app/**',route=>route.fulfill({contentType:'text/html',body:'OK'}));
  await guest.goto(base+'/#reto',{waitUntil:'networkidle'});
  await guest.locator('#ll-start button:first-child').tap();
  await guest.locator('#ll-answers [data-correct]').tap();
  await guest.locator('.ll-continue').tap();
  assert.match(await guest.locator('.ll-save-status').innerText(),/Descárgalo/);
  const outgoing = guest.waitForRequest('https://app-lector-journal.vercel.app/**');
  await guest.locator('.ll-enter').tap();
  const request = await outgoing;
  assert.equal(request.url(),'https://app-lector-journal.vercel.app/ruta?utm_source=lectorlab&utm_medium=referral&utm_campaign=del_libro_al_faro&utm_content=memo');
  assert.equal(request.headers().referer,undefined);
  await guest.waitForURL(request.url(),{waitUntil:'load'});
  await guest.goBack({waitUntil:'networkidle'});
  assert.ok(await guest.locator('.ll-opening').isHidden());
  await guest.close();
  console.log('PASS: mobile welcome without local storage, outbound navigation and return.');
  // The four objects open previews. Purchases stay on the appropriate product or merchant page.
  await page.goto(base+'/tienda/',{waitUntil:'networkidle'});
  await page.locator('.cab-point[data-spot="0"]').click();
  assert.equal(await page.locator('.cab-sheet:visible .cab-buy').getAttribute('href'),'/tienda/despues-de-leer/');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.cab-sheet:visible .cab-buy').getAttribute('href'),'/tienda/cuadernos-lectorlab/');
  await page.locator('.cab-next').click();
  assert.equal(new URL(await page.locator('.cab-sheet:visible .cab-buy').getAttribute('href')).hostname,'www.leroymerlin.es');
  await page.locator('.cab-sheet:visible [data-accessories]').click();
  assert.equal(await page.locator('#filter-count').innerText(),'7 productos');
  assert.equal(await page.locator('#product-grid a[target="_blank"][rel~="noopener"]').count(),25);
  await page.locator('#cab-query').fill('lampara');
  assert.equal(await page.locator('#filter-count').innerText(),'1 producto');
  await page.locator('#cab-query').fill('PcComponentes');
  assert.ok(await page.locator('[data-product="e-reader"]').isVisible());
  await page.locator('#cab-query').fill('sin coincidencias');
  await page.locator('#filter-reset').click();
  assert.equal(await page.locator('#cab-query').inputValue(),'');
  console.log('PASS: cabinet objects, accessible keyboard, 25 merchant links, filters and search.');
  await page.goto(base+'/tienda/?tipo=notebook',{waitUntil:'networkidle'});
  assert.equal(await page.locator('#product-grid .product-card:visible').count(),1);
  assert.equal(await page.locator('#filter-count').innerText(),'1 producto');
  await page.locator('#filter-skill').selectOption('hablar-en-publico');
  assert.ok(await page.locator('#filter-empty').isVisible());
  await page.locator('#filter-reset').click();
  assert.equal(await page.locator('#filter-count').innerText(),'28 productos');
  await page.locator('[data-filter-type="course"]').click();
  assert.equal(await page.locator('#product-grid .product-card:visible').count(),0);
  assert.ok(await page.locator('.shop-featured').isVisible());
  assert.equal(await page.locator('#filter-count').innerText(),'1 producto');
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('[data-filter-type="course"]').getAttribute('aria-pressed'),'true');
  console.log('PASS: product filters, empty state, reset, course visibility and URL reload.');
  await page.goto(base+'/tienda/?tipo=book',{waitUntil:'networkidle'});
  await page.locator('.product-card--kit .btn').click();
  await page.waitForURL(base+'/tienda/despues-de-leer/');
  assert.ok(await page.locator('#ddl-demo').isHidden());
  // The new studio uses only material from the public sample.
  await page.locator('.studio-book').click();
  await page.locator('#dusk-reader[open]').waitFor();
  await page.locator('.dusk-forward').click();
  await page.locator('.dusk-close').click();
  await page.locator('#dusk-reader').waitFor({state:'hidden'});
  const switches = page.locator('.studio-switch button');
  await switches.nth(0).press('ArrowRight');
  for(let n=1;n<=3;n++) {
    await page.locator('.studio-card').click();
    assert.equal(await page.locator('.studio-card').getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('#studio-count').innerText(),new RegExp(n+' de 3'));
    await page.locator('#studio-skip').click();
  }
  assert.ok(await page.locator('#studio-note').isVisible());
  const myQuestion = '¿Qué puede retrasar la entrega del viernes?';
  await page.locator('#studio-question').fill(myQuestion);
  const noteDownload = page.waitForEvent('download');
  await page.locator('#studio-note button').click();
  assert.ok((await readFile(await (await noteDownload).path(),'utf8')).includes(myQuestion));
  await switches.nth(0).click();
  console.log('PASS: studio, sample, three example cards, keyboard, notebook and local download.');
  await page.locator('#ddl-play').click();
  assert.ok(await page.locator('#ddl-dialog [data-view="intro"]').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.ddl-contents details').count(),kit.contents.length);
  assert.ok((await page.locator('#kit').innerText()).includes(kit.price));
  await page.locator('.ddl-actions a[href="#adelanto"]').click();
  await page.locator("#dusk-reader[open]").waitFor();
  await page.locator(".dusk-close").click();
  await page.locator("#dusk-reader").waitFor({state:"hidden"});
  await page.locator("#adelanto").scrollIntoViewIfNeeded();
  assert.ok(await page.locator('#ddl-prev').isDisabled());
  for (let i=0;i<kit.samplePages.length;i++){
    if(i) await page.locator('#ddl-next').click();
    assert.equal(await page.locator('#ddl-page').getAttribute('alt'),kit.samplePages[i]);
    await page.locator('#ddl-page').evaluate(img=>img.decode());
    assert.equal(await page.locator('#ddl-count').textContent(),(i+1)+' / '+kit.samplePages.length);
  }
  assert.ok(await page.locator('#ddl-next').isDisabled());
  await page.locator('#ddl-prev').click();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#ddl-count').textContent(),'10 / 12');
  const sampleDownload=page.waitForEvent('download');
  await page.locator('#adelanto a[download]').click();
  const pdf=await readFile(await (await sampleDownload).path());
  assert.deepEqual(pdf,await readFile('public'+kit.sample));
  assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,kit.samplePages.length);
  console.log('PASS: all sample pages, boundaries, keyboard and PDF download.');
  await page.locator('#ddl-read').click();
  assert.ok(await page.locator('#capitulo').evaluate(el=>el.open));
  await page.locator('[data-step="0"] [data-next="1"]').click();
  const phrase='Cada tarde <b>literal</b>…';
  await page.locator('#ddl-answer').fill(phrase);
  await page.locator('[data-step="1"] .btn').click();
  assert.equal(await page.locator('#ddl-response').textContent(),phrase);
  const cardDownload=page.waitForEvent('download');
  await page.locator('#ddl-export').click();
  const card=JSON.parse(await readFile(await (await cardDownload).path(),'utf8'));
  assert.equal(card.ideas[0].recall,phrase);
  // Simulate only the remote API here. Worker tests cover server validation separately.
  const offer=base+'/tienda/despues-de-leer/';
  await page.route('https://buy.stripe.com/test_**',r=>r.fulfill({body:'Pruebas de Stripe'}));
  await page.goto(offer+'?prueba=stripe#kit');
  await page.locator('#ddl-buy').click();
  await page.waitForURL('https://buy.stripe.com/test_**');
  let checkoutState={mode:'test',state:'none'};
  let attempts=0;
  await page.route('**/api/pack/**',route=>{
    if(route.request().url().endsWith('/iniciar')){
      attempts++;
      assert.equal(route.request().postDataJSON().mode,'test');
      return route.fulfill({json:{url:'https://checkout.stripe.com/c/pay/mock'}});
    }
    return route.fulfill({json:checkoutState});
  });
  await page.route('https://checkout.stripe.com/**',r=>r.fulfill({body:'Checkout de prueba'}));
  await page.goto(offer,{waitUntil:'networkidle'});
  assert.ok(await page.locator('#ddl-buy').isHidden());
  await page.goto(offer+'?prueba=stripe#kit');
  await page.locator('#ddl-buy').click();
  await page.waitForURL('https://checkout.stripe.com/**');
  assert.equal(attempts,1);
  checkoutState={mode:'live',state:'open'};
  await page.setViewportSize({width:320,height:800});
  await page.goto(offer+'?pago=cancelado#kit',{waitUntil:'networkidle'});
  assert.match(await page.locator('#ddl-buy').innerText(),/Retomar/i);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  checkoutState={mode:'live',state:'none'};
  await page.goto(offer+'?pago=volver#kit',{waitUntil:'networkidle'});
  assert.ok(await page.locator('#ddl-download').isHidden());
  assert.ok(await page.locator('#ddl-buy').isHidden());
  checkoutState={mode:'live',state:'paid',paidMode:'live'};
  await page.locator('#ddl-retry').click();
  await page.locator('#ddl-download').waitFor();
  assert.equal(await page.locator('#ddl-download').getAttribute('href'),'/api/pack/descargar');
  assert.ok(await page.locator('#ddl-buy').isHidden());
  await page.unroute('**/api/pack/**');
  await page.setViewportSize({width:1440,height:1000});
  console.log('PASS: Stripe test, cancel, unverified return, confirmed download.');

  await page.goto(base+'/tienda/despues-de-leer/?demo=1#kit',{waitUntil:'networkidle'});
  for(const plan of ['extra','base']){
    if (plan==='base') await page.keyboard.press('Escape');
    await page.locator('#ddl-demo').click();
    assert.deepEqual(await page.locator('.ddl-order li').allTextContents(),kit.contents.map(item=>item.title));
    await page.locator('[data-panel="offer"]').click();
    await page.locator('[data-panel="'+plan+'"]').click();
    const view=page.locator('[data-view="'+plan+'"]');
    assert.ok((await view.innerText()).includes(plan==='base'?'9,90':'58,90'));
  }
  await page.locator('[data-view="base"] .btn').click();
  await page.waitForURL(base+'/laboratorio/?ruta=despues-de-leer#laboratorio',{waitUntil:'networkidle'});
  assert.ok(await page.locator('.legacy-lab[open] #topic').isVisible());
  assert.equal(await page.locator('#topic').inputValue(),'after');
  await page.locator('#note').fill('Solo para el kit');
  await page.locator('#topic').selectOption('money');
  assert.equal(await page.locator('#note').inputValue(),'');
  await page.locator('#topic').selectOption('after');
  assert.equal(await page.locator('#note').inputValue(),'Solo para el kit');
  console.log('PASS: book filter, presentation, sample, interactive recall, export, both demo choices and notebook.');
  await page.goto(base+'/laboratorio/',{waitUntil:'networkidle'});
  await page.locator('.legacy-lab > summary').click();
  await page.locator('#note').fill('Una pregunta para probar el flujo real.');
  await page.locator('#remember').check();
  await page.reload({waitUntil:'networkidle'});
  await page.locator('.legacy-lab > summary').click();
  assert.equal(await page.locator('#note').inputValue(),'Una pregunta para probar el flujo real.');
  await page.locator('#complete').check();
  await page.locator('#next-day').click();
  assert.equal(await page.locator('#day-number').innerText(),'DÍA 02 / 07');
  await page.locator('#topic').selectOption('attention');
  assert.equal(await page.locator('#note').inputValue(),'');
  const download=page.waitForEvent('download');await page.locator('#export').click();assert.ok((await download).suggestedFilename().endsWith('.txt'));
  await page.locator('#reset').click();await page.locator('button[value="cancel"]').click();
  console.log('PASS: notebook input, real storage/reload, route isolation, navigation, export and cancel.');
  await page.goto(base+'/laboratorio/mesa/',{waitUntil:'networkidle'});
  await page.locator('#new').click();
  await page.locator('#title').fill('Mi primera prueba en la plataforma');
  await page.locator('#question').fill('¿Qué pregunta falta en la reunión?');
  await page.locator('#contrast').fill('Preguntar puede revelar restricciones; no garantiza acuerdos.');
  await page.locator('#experiment summary').click();
  await page.locator('#action').fill('Preguntar antes de proponer.');
  await page.locator('#cue').fill('Al revisar el calendario mañana.');
  await page.locator('#stage').selectOption('2');
  await page.locator('#stage').selectOption('3');
  assert.equal(await page.locator('#stage').inputValue(),'2');
  await page.locator('#review').fill('Apareció una entrega que no conocía.');
  await page.locator('#stage').selectOption('3');
  await page.locator('summary').filter({hasText:'Guardar, llevarme'}).click();
  await page.locator('#remember').check();
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('#review').inputValue(),'Apareció una entrega que no conocía.');
  assert.equal(await page.locator('#stage').inputValue(),'3');
  await page.locator('summary').filter({hasText:'Guardar, llevarme'}).click();
  const platformDownload=page.waitForEvent('download');await page.locator('#json').click();assert.ok((await platformDownload).suggestedFilename().endsWith('.json'));
  await page.locator('#import').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('No se ha importado'));
  assert.equal(await page.locator('#board .idea-card').count(),1);
  await page.screenshot({path:'tmp/qa/platform-desktop.png',fullPage:true});
  console.log('PASS: public platform creation, stage validation, review, persistence, backup and rejected import.');
  await page.goto(base+kit.lab,{waitUntil:"networkidle"});
  await page.locator("#rl-file").setInputFiles({name:"no.txt",mimeType:"text/plain",buffer:Buffer.from("Sin formato")});
  await page.locator("#rl-status").filter({hasText:"Elige un TXT de Para-la-app"}).waitFor();
  await page.locator("#rl-next").click();
  assert.ok(await page.locator("#rl-scene").isHidden());
  await page.fill("#rl-recall","Raúl ya había avisado <b>dos veces</b>.");
  await page.locator("#rl-next").click();
  const options=page.locator("#rl-choice button");
  await options.first().click();
  assert.ok(await page.locator("#rl-next").isDisabled());
  await options.nth(1).click();
  assert.equal(await page.locator("#rl-written").textContent(),"Raúl ya había avisado <b>dos veces</b>.");
  await page.fill("#rl-contrast","Hay que averiguar qué pasó con los avisos.");
  await page.locator("#rl-next").click();
  await page.fill("#rl-action","Confirmar quién recibirá el aviso.");
  await page.fill("#rl-cue","Antes de la reunión.");
  await page.locator("#rl-next").click();
  await page.locator("#rl-board").click();
  await page.waitForURL(base+"/laboratorio/mesa/");
  assert.equal(await page.locator("#board .idea-card").count(),2);
  assert.equal(await page.inputValue("#action"),"Confirmar quién recibirá el aviso.");
  await page.reload({waitUntil:"networkidle"});
  assert.equal(await page.locator("#board .idea-card").count(),2);
  console.log("PASS: free reading, recall, contrast, safe transfer and preservation of the existing board.");
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(base+'/tienda/curso-lectura-rapida/',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('#course-scene canvas'));
  await page.locator('#motion-toggle').click();
  assert.equal(await page.locator('#course-scene canvas').count(),0);
  await page.locator('#motion-toggle').click();
  await page.locator('#course-scene').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('#course-scene canvas'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>!document.querySelector('#course-scene canvas'));
  assert.equal(await page.locator('#course-scene canvas').count(),0);
  console.log('PASS: WebGL loads, pauses, resumes and respects reduced motion.');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(base+'/',{waitUntil:'networkidle'});
  await page.waitForTimeout(1500);
  await page.screenshot({path:'tmp/qa/desktop-hero.png'});
  const peter=page.locator('.dusk-peter img');
  const startX=(await peter.boundingBox()).x;
  await page.locator('.dusk-book').hover();
  await page.waitForTimeout(900);
  assert.ok(Math.abs((await peter.boundingBox()).x-startX)<10,'Peter stays on the pier while the pointer moves');
  await page.locator('.dusk-hello').click();
  assert.ok(await page.locator('.dusk-hi').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('.dusk-hi').isHidden());
  const flightState = () => page.evaluate(() => ({
    transform: document.querySelector('#rocket').getAttribute('transform'),
    trail: parseFloat(getComputedStyle(document.querySelector('#rocket-path')).strokeDashoffset),
  }));
  await page.evaluate(() => {
    const r = document.querySelector('.rocket-stage').getBoundingClientRect();
    scrollTo({top: scrollY + r.top - innerHeight * .75 + 2, behavior:'instant'});
  });
  await page.waitForTimeout(900);
  const launch = await flightState();
  await page.evaluate(() => {
    const r = document.querySelector('.rocket-stage').getBoundingClientRect();
    scrollTo({top: scrollY + r.bottom - innerHeight * .4 + 2, behavior:'instant'});
  });
  await page.waitForTimeout(900);
  const landing = await flightState();
  assert.notEqual(landing.transform,launch.transform,'Rocket moves with scroll');
  assert.ok(landing.trail < launch.trail && landing.trail < 1,'Flight path follows rocket');
  await page.locator('#cohete').screenshot({path:'tmp/qa/rocket-story.png'});
  await page.locator('#motion-toggle').click();
  assert.equal(await page.locator('#rocket').evaluate(el=>getComputedStyle(el).opacity),'1','Static rocket remains visible');
  assert.equal(await page.locator('.night-frame').evaluate(el=>getComputedStyle(el).position),'relative');
  await page.locator('#motion-toggle').click();
  await page.evaluate(()=>{
    const section = document.querySelector('#historia');
    const frame = section.firstElementChild;
    scrollTo({top:scrollY+section.getBoundingClientRect().top-parseFloat(getComputedStyle(frame).top)+(section.offsetHeight-frame.offsetHeight)/2,behavior:'instant'});
  });
  await page.waitForSelector('.night-frame[data-scene="1"]');
  await page.waitForTimeout(900);
  await page.locator('.night-frame').screenshot({path:'tmp/qa/peter-story.png'});
  for(const n of [2,3,2,4,0]){
    await page.locator('.night-lines [data-scene="'+n+'"]:visible').click();
    await page.waitForSelector('.night-frame[data-scene="'+n+'"]');
  }
  console.log('PASS: rocket, Peter greeting, scroll, choices, replay and static fallback.');
  await page.locator('.path-card').first().hover();
  await page.waitForTimeout(350);
  assert.notEqual(await page.locator('.path-card').first().evaluate(el=>getComputedStyle(el).transform),'none');
  await page.locator('#motion-toggle').click();
  assert.equal(await page.locator('.path-card').first().evaluate(el=>getComputedStyle(el).transform),'none');
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.locator('img').evaluateAll(images => Promise.all(images.map(async img => { img.loading='eager'; await img.decode(); })));
  await page.screenshot({path:'tmp/qa/desktop-full.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await page.goto(base+'/',{waitUntil:'networkidle'});
  await page.screenshot({path:'tmp/qa/mobile-hero.png'});
  await page.locator('.mobile-nav summary').click();
  assert.ok(await page.locator('.mobile-nav nav').isVisible());
  await page.locator('.mobile-nav a[href="/tienda/"]').click();
  await page.waitForURL(base+'/tienda/');
  assert.equal(await page.locator('.mobile-nav').getAttribute('open'),null);
  // Restore the explicit motion preference paused before the full-page capture.
  await page.locator("#motion-toggle").click();
  // Book to coast. Exercise the same scene in both orientations, with
  // native scrolling, interrupted playback and the static alternative.
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(base+'/#viaje',{waitUntil:'networkidle'});
  const voyage = page.locator('#viaje');
  const player = page.locator('.voy-play');
  await player.waitFor({state:'hidden',timeout:3000});
  assert.ok(await page.locator('.voy-front img').isVisible());
  assert.ok(await page.locator('.voy-hud a').isVisible());
  const seek = p => voyage.evaluate((el,p)=>{
    const frame=el.querySelector('.voy-frame');
    const start=scrollY+el.getBoundingClientRect().top-parseFloat(getComputedStyle(frame).top);
    const gap = el.querySelector('.voy-gap').offsetHeight;
    scrollTo({top:start+gap*Math.min(1,p)+frame.offsetHeight*Math.max(0,p-1),behavior:'instant'});
  },p);
  const actor = await voyage.locator('.voy-memo').elementHandle();
  const aboard = () => actor.evaluate(e => Boolean(e.closest('.ll-seat')));
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390],[768,1024]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(360);
    await seek(0);
    await page.waitForTimeout(450);
    assert.ok(await player.isVisible());
    const rects = await voyage.evaluate(el=>['.voy-intro','.voy-front','.voy-hud'].map(sel=>{
      const {top,bottom,left,right}=el.querySelector(sel).getBoundingClientRect();
      return {top,bottom,left,right};
    }));
    const [text,cover,controls]=rects;
    assert.ok(text.bottom<cover.top || text.right<cover.left, 'headline and cover '+width+' '+JSON.stringify(rects));
    assert.ok(cover.bottom<controls.top+5 && controls.bottom<=height+1,'book and controls '+width+' '+JSON.stringify(rects));
    await seek(.28);
    await page.waitForTimeout(450);
    assert.notEqual(await page.locator('.voy-cover').evaluate(el=>getComputedStyle(el).transform),'none');
    assert.ok(await page.locator('.voy-title').isHidden());
    await seek(1);
    await page.getByRole('button',{name:'Seguir a Memo',exact:true}).waitFor({timeout:3000});
    assert.ok(await page.locator('.voy-title').isVisible());
    assert.ok(await page.locator('.voy-volume').isHidden());
    assert.ok(await voyage.evaluate(el=>el.offsetWidth<=innerWidth+1));
    assert.equal(await aboard(),false);
    await seek(1.46);
    await page.waitForTimeout(140);
    assert.ok(await voyage.locator('.voy-wake i').first().isVisible());
    const flying = await actor.boundingBox();
    assert.ok(flying.x>0 && flying.x+flying.width<width && flying.y>65 && flying.y+flying.height<height);
    await seek(2);
    await page.waitForTimeout(180);
    assert.ok(await aboard());
    assert.equal(await voyage.locator('.ll-memo').count(),1);
    const button = await page.locator('#ll-start button:first-child').boundingBox();
    assert.ok(button.y>70 && button.y+button.height<=height,'first action visible '+width);
    await page.locator('#ll-start button:first-child').click();
    await page.waitForTimeout(570);
    assert.equal(await page.locator('.ll-count').textContent(),'2 de 3');
    assert.ok(await page.locator('#ll-scene').isHidden());
    await page.locator('#ll-answers [data-correct]').click();
    await voyage.locator('.ll-smile').waitFor({state:'visible', timeout:1800});
    assert.equal(await page.locator('.ll-count').textContent(),'3 de 3');
    const chart = voyage.locator('.ll-harbour');
    assert.ok(await chart.isVisible());
    assert.match(await voyage.locator('#ll-caption').innerText(),/El reloj/);
    const moving = await chart.locator('.port-cord').evaluate(e=>e.getAnimations().length>0);
    assert.equal(moving,width===1440,'only the first discovery draws the blue cord');
    if (moving) await chart.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
    await page.waitForTimeout(470);
    const go = await voyage.locator('.ll-continue').boundingBox();
    assert.ok(go.x>=0 && go.x+go.width<=width+1 && go.y+go.height<=height+1,'CTA visible '+width);
    await chart.locator('.ll-view').click();
    assert.match(await chart.locator('[role=status]').innerText(),/desaparece/);
    await chart.locator('.ll-view').click();
    assert.match(await chart.locator('[role=status]').innerText(),/museo/);
    await page.locator('.ll-again').click();
    assert.ok(await page.locator('#ll-scene').isVisible());
    await seek(1);
    await page.waitForTimeout(180);
    assert.equal(await aboard(),false);
    assert.ok(await voyage.locator('.voy-title').isVisible());
  }
  await player.click();
  await voyage.locator('.ll-seat .voy-memo').waitFor({timeout:4000});
  await page.waitForFunction(()=>document.activeElement.id==='ll-case');
  await voyage.locator('.ll-replay').click();
  await page.getByRole('button',{name:'Pausar',exact:true}).waitFor();
  await page.waitForTimeout(1350);
  await player.click();
  await page.getByRole('button',{name:'Continuar',exact:true}).waitFor({timeout:2000});
  await player.click();
  await page.waitForTimeout(350);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Continuar',exact:true}).waitFor({timeout:2000});
  await player.click();
  await page.waitForFunction(()=>document.activeElement.id==='ll-case',null,{timeout:12000});
  assert.ok(await aboard());
  await page.locator('#ll-start button:first-child').click();
  await page.getByRole('button',{name:'La caja',exact:true}).click();
  assert.ok(await voyage.locator('.ll-smile').isHidden());
  assert.equal(await voyage.locator('.ll-case').getAttribute('data-phase'),'hint');
  assert.ok(await voyage.locator('.ll-harbour').isHidden());
  assert.ok(await voyage.locator('.ll-continue').isHidden());
  await voyage.locator('.ll-again').click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await player.waitFor({state:'hidden',timeout:3000});
  assert.ok(await page.locator('.voy-front img').isVisible());
  await page.locator('.voy-hud a').click();
  await page.waitForURL(base+'/#reto');
  assert.ok(await page.locator('#ll-start button:first-child').isVisible());
  console.log('PASS: book, coast, Memo landing, recall, feedback, reverse scroll, replay, pause, skip and reduced motion.');
  const noJs=await browser.newContext({javaScriptEnabled:false});
  const staticPage=await noJs.newPage();await staticPage.goto(base+'/');
  assert.ok(await staticPage.locator('.voy-front img').isVisible());
  assert.ok(await staticPage.locator('.ll-seat .voy-memo').isVisible());
  await staticPage.locator('#reto summary').click();
  assert.ok(await staticPage.locator('#reto details p').isVisible());
  assert.ok(await staticPage.locator('.voy-play').isHidden());
  assert.ok(await staticPage.locator('#hero-cta').isVisible());
  assert.equal(await staticPage.locator('[data-story-step]').count(),3);
  assert.equal(await staticPage.locator('#rocket').evaluate(el=>getComputedStyle(el).opacity),'1');
  assert.equal(await staticPage.locator('.curated-grid a[href^="https:"]').count(),3);
  await staticPage.goto(base+'/tienda/despues-de-leer/');
  assert.ok(await staticPage.locator('#adelanto a[download]').isVisible());
  assert.ok(await staticPage.locator('.ddl-controls').isHidden());
  await noJs.close();
  console.log('PASS: Motion hover/pause, mobile menu and no-JavaScript content.');
  await writeFile('tmp/qa/accessibility.json',JSON.stringify({accessibility,layoutIssues},null,2));
  console.log(JSON.stringify({layoutIssues},null,2));
  assert.deepEqual(errors,[],'Browser JavaScript errors');
  assert.deepEqual(failures,[],'Failed resource requests');
  console.log(JSON.stringify({accessibility},null,2));
  assert.deepEqual(accessibility,[],'WCAG A/AA violations');
  assert.deepEqual(layoutIssues,[],'Responsive overflow');
} finally { await browser.close();await new Promise(r=>server.close(r)); }
