const query = new URLSearchParams(location.search);
const area = document.querySelector('#ddl-pay');
const shortcuts = [...document.querySelectorAll('a[data-buy]')];
const demo = query.get('demo') === '1' || query.get('prueba') === 'stripe';
const purchase=(mode,kind)=>kind==='libro' && mode==='live' ? {mode,edition:'despues-de-leer-anual'} : {mode};
const packBase = kind => ['cuadernos','curso','completo'].includes(kind) ? '/api/pack/'+kind+'/' : '/api/pack/';

async function request(base, endpoint, options = {}) {
  const response = await fetch(base + endpoint, {
    cache:'no-store', credentials:'same-origin', redirect:'error', ...options
  });
  if (!response.ok) throw Error(response.status===403 ? 'private' : 'checkout');
  return response.json();
}
async function openStripe(base, payload, testing = false) {
  const result = await request(base, 'iniciar', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)
  });
  const url = new URL(result.url);
  if (testing ? url.origin!=='https://buy.stripe.com' || !url.pathname.startsWith('/test_') :
      url.origin!=='https://checkout.stripe.com') throw Error('redirect');
  if(!testing && payload.mode==='live' && result.conversion){
    document.dispatchEvent(new CustomEvent('ll:checkout',{detail:result.conversion}));
  }
  location.assign(url.href);
  leaving = true;
}

// Use ordinary links as a fallback. Only a deliberate primary click starts checkout.
let pending, leaving = false;
function restoreLink() {
  if (!pending) return;
  const {link, nodes} = pending;
  pending = null;
  link.replaceChildren(...nodes);
  link.removeAttribute('aria-busy');
}
window.addEventListener('pageshow', () => { leaving = false; restoreLink(); });
function connect(link, start) {
  link.addEventListener('click', async event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    if (pending || leaving) return;
    pending = {link, nodes:[...link.childNodes]};
    link.setAttribute('aria-busy','true');
    link.textContent = 'Abriendo Stripe…';
    try {
      await start();
    } finally {
      if (!leaving) restoreLink();
    }
  });
}

if (!area && !demo) {
  for (const link of shortcuts) {
    const base = packBase(link.dataset.buy);
    connect(link, async () => {
      // Reuse a previous session. Paid or unresolved orders go to their status page.
      try {
        const {mode, state} = await request(base, 'estado');
        if (mode === 'live' && ['none','open','expired'].includes(state)) {
          await openStripe(base, purchase(mode,link.dataset.buy));
          return;
        }
      } catch { /* The product page offers recovery and support. */ }
      location.assign(link.pathname + '#kit');
      leaving = true;
    });
  }
}
if (area && query.get('demo') !== '1') setupCheckout();
else if (area) area.hidden = true;

function setupCheckout() {
  const {kind,price} = area.dataset;
  const course = kind==='curso' || kind==='completo';
  const zip = document.createElement('a'); // The complete offer keeps its ZIP next to the classroom.
  zip.className='text-link'; zip.hidden=true; zip.textContent='Descargar el libro (ZIP) ↓';
  area.querySelector('#ddl-download').after(zip);
  for (const link of shortcuts) link.dataset.original = link.textContent;
  const access = document.getElementById('book-access');
  const status = area.querySelector('#ddl-status');
  const buy = area.querySelector('#ddl-buy');
  const download = area.querySelector('#ddl-download');
  const retry = area.querySelector('#ddl-retry');
  const repeat = area.querySelector('#ddl-repeat');
  const gate = area.querySelector('#ddl-private');
  const code = area.querySelector('#ddl-code');
  const mailBox=area.querySelector('#ddl-mail'),resend=area.querySelector('#ddl-resend');
  const feedback=area.querySelector('#ddl-feedback'),review=area.querySelector('#ddl-review');
  const note=area.querySelector('#ddl-notice'),help=area.querySelector('#ddl-help');
  const returned = query.get('pago');
  const testing = query.get('prueba') === 'stripe';
  const delivery = location.hash.startsWith('#entrega=');
  let token = delivery ? location.hash.slice('#entrega='.length) : null;
  if (delivery) history.replaceState(history.state,'',location.pathname+location.search+'#kit');
  const base = testing ? '/api/pack/pruebas/'+kind+'/' : packBase(kind);
  let mode, timer, archive, fetching = false, verifying = false, checks = 0;
  let courseAccess = false;
  function show(message, action, again=false) {
    zip.hidden=true;
    if(action===retry)retry.textContent='Volver a comprobar';
    mailBox.hidden=true;
    if(access)access.hidden=true;
    if(action !== download && !courseAccess) document.querySelectorAll('[data-lesson-access]').forEach(el=>{el.hidden=true;});
    help.hidden=testing||message==='Venta aún no abierta';
    status.textContent = message;
    for (const link of shortcuts) {
      if (course && link.dataset.buy !== kind) continue;
      const label = action === download ? 'Ver mi compra ↓' : action === retry ? 'Ver estado ↓' :
        action !== buy || testing ? (course ? 'Ver la oferta ↓' : 'Ver el pack ↓') : link.dataset.original;
      if (pending?.link === link) pending.nodes = [document.createTextNode(label)];
      else if (label !== link.textContent) link.textContent = label;
    }
    for (const el of [buy, download, retry]) el.hidden = el !== action;
    gate.hidden = !testing || action !== buy;
    repeat.hidden = !testing || !again;
  }
  function reviewState(value){
    feedback.hidden=!['requested','available'].includes(value);
    const active=value==='requested';
    review.dataset.action=active?'cancel':'review';
    review.textContent=active?'Cancelar el correo de reseña':'Sí, recuérdamelo por correo';
    area.querySelector('#ddl-explain').textContent=active?
      'Te pediremos una reseña siete días después de tu compra. Puedes cancelarla aquí.':
      '¿Te gustaría contarnos cómo te fue? Si quieres, te enviaremos un único correo siete días después de tu compra. Tu opinión será privada.';
  }
  async function mailAction(action){
    resend.disabled=review.disabled=true;
    note.textContent='Guardando…';
    try {
      const state=await api('correo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});
      if(action==='resend'){
        note.textContent=state.sent?'Enlace enviado. Revisa también la carpeta de spam.':'Ya pediste el reenvío de hoy. Si no lo encuentras, escríbenos.';
        resend.hidden=true;
      }else{
        reviewState(state.review);
        note.textContent=state.review==='cancelled'?'Hemos cancelado el recordatorio.':'Recordatorio guardado.';
      }
    }catch{note.textContent='No hemos podido confirmarlo. Inténtalo más tarde o escríbenos.';}
    finally{resend.disabled=review.disabled=false;}
  }
  resend.addEventListener('click',()=>mailAction('resend'));
  review.addEventListener('click',()=>mailAction(review.dataset.action));
  const api = (endpoint, options) => request(base, endpoint, options);
  function startTest() {
    clearTimeout(timer);
    buy.textContent = 'Probar Stripe · '+price;
    show('Prueba privada sin cargo real. Usa una tarjeta de prueba de Stripe. Al volver podrás descargar el ZIP en este navegador.', buy);
  }
  async function check() {
    if (verifying || fetching) return;
    clearTimeout(timer);
    verifying = true;
    buy.disabled = retry.disabled = repeat.disabled = true;
    try {
      if(token!==null){
        show('Comprobando el enlace privado de tu pack…');
        if(!/^[a-f0-9]{64}$/.test(token)){
          show('El enlace está incompleto. Ábrelo de nuevo desde el correo original.');
          return;
        }
        try{
          await api('recuperar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
          token=null;
        }catch{
          if(checks++ < 5){
            show('Comprobando tu enlace. Si acaba de llegar, puede tardar un minuto en estar disponible.',retry);
            timer=setTimeout(check,12000);
          }else show('El enlace no está disponible o ha caducado. Comprueba el correo original antes de volver a pagar.',retry);
          return;
        }
      }
      const result = await api('estado');
      if(!testing && !delivery && returned==='volver' && result.state==='paid' && result.paidMode==='live' && result.conversion){
        document.dispatchEvent(new CustomEvent('ll:purchase',{detail:result.conversion}));
      }
      mode = result.mode;
      if (document.body.dataset.page === 'academy' && !testing && result.academy !== undefined && result.paidMode !== 'live') {
        // A course order also opens this classroom.
        for (const other of ['completo','curso']) {
          const owned = await request(packBase(other),'estado').catch(()=>null);
          if (owned?.paidMode==='live' && owned.academy) { courseAccess = true; break; }
        }
      }
      // This only updates the UI. Every resource checks the purchase on the server.
      if (document.body.dataset.page === 'academy') {
        document.querySelectorAll('[data-lesson-access]').forEach(el => {
          el.hidden = testing || !(courseAccess || (result.paidMode === 'live' && result.academy === true));
        });
        document.querySelector('[data-release]').textContent = !testing && (courseAccess || result.academy)
          ? courseAccess ? 'Tu curso incluye este espacio, sin caducidad. Entra cuando quieras.' : 'Abre tu pedido en este navegador para continuar en LectorLab. El Club y la biblioteca de tu cuenta tienen su propio progreso.'
          : 'Abre el enlace privado de tu correo y vuelve a entrar en LectorLab. Tu espacio de lectura dura 30 días desde el pago. Si ya pagaste, no repitas la compra.';
      }
      if (result.state === 'paid' && course) {
        const ready = result.academy === true;
        download.href = ready ? '/academia/aula/#formacion' : '#kit';
        download.textContent = 'Entrar en mi curso →';
        const sent = result.mail==='accepted' ? 'Hemos enviado tu enlace privado al correo de compra. Guárdalo para entrar desde otro dispositivo.' :
          'Estamos preparando el correo con tu enlace privado.';
        show(ready ? 'Pago confirmado. '+sent+' Tu acceso no caduca.' :
          'Pago confirmado. El aula no está disponible en este momento. Inténtalo en unos minutos, sin volver a pagar.', ready ? download : retry);
        zip.hidden = !result.archive;
        zip.href = base+'descargar';
        if(result.mail==='accepted'){mailBox.hidden=resend.hidden=false;reviewState(result.review);}
        if(access && result.book){
          access.hidden=false;
          access.querySelector('p').textContent=result.book==='ready'
            ? 'Verifica el correo de compra en LectorApp y pulsa «Activar mi Premium». Son 12 meses desde que lo actives, sin renovación automática.'
            : 'Estamos preparando tu acceso a LectorApp. Las clases ya están disponibles. No vuelvas a pagar.';
        }
        if((result.mail==='pending'||result.book==='pending') && checks++<4)timer=setTimeout(check,6000);
      } else if (result.state === 'paid') {
        archive = result.archive;
        download.href = base+'descargar';
        const receipt = !testing && result.paidMode === 'test';
        download.textContent = receipt ? 'Descargar comprobante de prueba' : 'Descargar mi pack ↓';
        const until=result.expires ? ' Descarga disponible hasta el '+new Date(result.expires*1000).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})+'.' : '';
        const deliveryInfo=result.mail==='accepted' ? 'Te enviamos el enlace desde pedidos@lectorlab.space. Si no lo ves, revisa el correo no deseado y márcalo como «No es spam».' :
          checks>=4 ? 'El correo se está retrasando. Guarda tu copia aquí sin volver a pagar.' : 'Estamos preparando el correo con tu enlace.';
        show(testing ? 'Stripe ha confirmado la prueba. Sin cargo real. Guarda el ZIP y descomprímelo para empezar. Tu acceso dura 24 horas desde el inicio de la prueba.' :
          receipt ? 'Prueba confirmada. El comprobante no incluye el pack.' :
          'Pago confirmado. '+deliveryInfo+' Descarga el ZIP y descomprímelo.'+until, download, true);
        if(!testing&&result.paidMode==='live'&&result.mail==='accepted'){
          mailBox.hidden=resend.hidden=false;
          reviewState(result.review);
        }
        if(access && !testing && result.paidMode==='live' && result.book){
          access.hidden=false;
          const ready=result.book==='ready';
          const app=access.querySelector('a[href="https://lectorapp.space/cuenta"]');
          if(app)app.hidden=!ready;
          const hint=result.buyerHint ? ' ('+result.buyerHint+')' : '';
          access.querySelector('p').textContent=ready
            ? 'Premium disponible para activar · '+result.premium+'. Entra en LectorApp con el correo de compra'+hint+' y verifícalo. Pulsa «Actualizar mi cuenta» y «Activar mi Premium». Si ves «Premium con tu libro» y la fecha de fin, ya está activo. Si solo ves la prueba de 7 días, no la inicies. Escríbenos a pedidos@lectorlab.space.'
            : 'Premium pendiente de confirmación. Puedes descargar el libro. No empieces la prueba ni vuelvas a pagar. Pulsa «Comprobar Premium» o escribe a pedidos@lectorlab.space.';
          retry.hidden=ready;
          retry.textContent=ready?'Volver a comprobar':'Comprobar Premium';
        }
        if(!testing && !receipt && (result.mail==='pending'||result.book==='pending') && checks++<4)timer=setTimeout(check,6000);
      } else if (delivery || (!testing && (returned==='volver' || result.state==='pending'))) {
        if(checks++ < 12){
          show('Estamos comprobando tu compra. No vuelvas a pagar. Si ya tienes el correo, abre el enlace desde allí.',retry);
          timer=setTimeout(check,5000);
        }else show('No se pudo confirmar el acceso. Activa las cookies y abre el enlace original del correo. No repitas el pago.',retry);
      } else if (testing && mode==='test') {
        if (returned==='volver' && checks++ < 24) {
          show('Esperando la confirmación de Stripe. Esta página se actualizará sola. Mantén abierta la pestaña.',retry);
          timer = setTimeout(check,4000);
        } else if (returned==='volver' || result.state==='pending') {
          show('Sin confirmación de pago. Comprueba el estado en el navegador donde empezaste la prueba, con las cookies activas.',retry,true);
        } else startTest();
      } else if (result.state==='blocked' || returned==='volver') {
        show('No hemos podido confirmar tu compra. Vuelve a este navegador con las cookies activas y comprueba el estado antes de pagar otra vez.', retry);
      } else if (!testing && mode==='live') {
        buy.textContent = result.state==='open' ? 'Retomar el pago ↗' : 'Comprar por '+price+' ↗';
        show((returned==='cancelado' ? 'Has vuelto sin terminar la compra. ' : '') +
          (course ? 'Pago único con Stripe. Recibirás un enlace privado en el correo que indiques al pagar. Tu acceso a las clases no caduca.' :
          'Pago único con Stripe. Recibirás un enlace privado en el correo que indiques al pagar. También podrás descargar el ZIP aquí durante 30 días.'), buy);
      } else show('Venta aún no abierta');
    } catch {
      show('Ahora mismo no podemos comprobar el pago. Si ya pagaste, evita repetir la compra.', retry);
    } finally {
      verifying = buy.disabled = retry.disabled = repeat.disabled = false;
    }
  }
  // Both checkout flows verify the whole response before offering it to the OS.
  // Keep the original URL as a fallback for browsers without Web Crypto.
  download.addEventListener('click', async event => {
    if (course || !archive || !window.crypto?.subtle || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (fetching) return;
    clearTimeout(timer);
    fetching = true;
    repeat.hidden = true;
    download.setAttribute('aria-disabled','true');
    status.textContent = 'Recibiendo el ZIP y comprobando que esté completo…';
    try {
      const response = await fetch(base+'descargar', {
        cache:'no-store', credentials:'same-origin', redirect:'error', signal:AbortSignal.timeout(90000)
      });
      if (!response.ok || response.headers.get('Content-Type')!=='application/zip') throw Error('download');
      const bytes = await response.arrayBuffer();
      const sum = await crypto.subtle.digest('SHA-256',bytes);
      const hash = Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('');
      if (bytes.byteLength!==archive.size || hash!==archive.hash) throw Error('integrity');
      const save = document.createElement('a');
      save.href = URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
      save.download = archive.file;
      save.textContent = 'Guardar otra vez';
      status.textContent = 'ZIP verificado · '+(bytes.byteLength/1e6).toFixed(2).replace('.',',')+
        ' MB. Busca el archivo en Descargas. ';
      status.append(save);
      save.click();
      setTimeout(()=>{
        URL.revokeObjectURL(save.href);
        save.remove();
      },120000);
    } catch {
      status.textContent = 'No se pudo verificar el ZIP. Comprueba tu conexión y pulsa de nuevo en descargar. No necesitas repetir el pago.';
    } finally {
      fetching = false;
      download.removeAttribute('aria-disabled');
      repeat.hidden = !testing;
    }
  });
  async function startPurchase() {
    if (buy.disabled || buy.hidden || leaving) return;
    if (testing && !code.value.trim()) {
      status.textContent='Introduce el código privado de pruebas.';
      code.focus();
      return;
    }
    buy.disabled = true;
    status.textContent = 'Abriendo Stripe…';
    try {
      const payload = testing ? {code:code.value.trim()} : purchase(mode,kind);
      code.value = '';
      await openStripe(base, payload, testing);
    } catch (error) {
      buy.disabled = false;
      if (testing && error.message==='private') {
        show('Revisa el código privado y vuelve a intentarlo.',buy);
        code.focus();
      } else show('No se pudo abrir Stripe. Comprueba tu conexión y que las cookies estén activas.', retry);
    }
  }
  buy.addEventListener('click', startPurchase);
  code.addEventListener('keydown', e=>{ if (e.key==='Enter') buy.click(); });
  repeat.addEventListener('click', ()=>{ startTest(); code.focus(); });
  retry.addEventListener('click', check);
  window.addEventListener('pageshow', event => { if (event.persisted) check(); });
  const ready = check();
  if (!demo) for (const link of shortcuts) {
    if (link.dataset.buy !== kind) continue;
    connect(link, async () => {
      await ready;
      if (!buy.hidden && !buy.disabled && mode === 'live') {
        await startPurchase();
        if (!buy.hidden) return;
      }
      area.tabIndex = -1;
      area.focus({preventScroll:true});
      area.scrollIntoView({block:'center'});
    });
  }
  ready.then(()=>{ if ((testing || delivery || returned) && location.hash==='#kit') area.scrollIntoView({block:'center',behavior:'instant'}); });
}
