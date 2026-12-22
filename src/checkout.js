const query = new URLSearchParams(location.search);
const area = document.querySelector('#ddl-pay');
if (area && query.get('demo') !== '1') setupCheckout();
else if (area) area.hidden = true;

function setupCheckout() {
  const {kind,price} = area.dataset;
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
  const base = testing ? '/api/pack/pruebas/'+kind+'/' : kind==='cuadernos' ? '/api/pack/cuadernos/' : '/api/pack/';
  let mode, timer, archive, fetching = false, verifying = false, checks = 0;
  function show(message, action, again=false) {
    mailBox.hidden=true;
    if(access)access.hidden=true;
    help.hidden=testing||message==='Venta aún no abierta';
    status.textContent = message;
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
  async function api(endpoint, options = {}) {
    const response = await fetch(base + endpoint, {
      cache:'no-store', credentials:'same-origin', redirect:'error', ...options
    });
    if (!response.ok) throw Error(response.status===403 ? 'private' : 'checkout');
    return response.json();
  }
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
      mode = result.mode;
      if (result.state === 'paid') {
        archive = result.archive;
        download.href = base+'descargar';
        const receipt = !testing && result.paidMode === 'test';
        download.textContent = receipt ? 'Descargar comprobante de prueba' : 'Descargar mi pack ↓';
        const until=result.expires ? ' Descarga disponible hasta el '+new Date(result.expires*1000).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})+'.' : '';
        const deliveryInfo=result.mail==='accepted' ? 'Hemos enviado el enlace al correo de compra.' :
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
          access.querySelector('p').textContent=result.book==='ready'
            ? 'Verifica el correo de compra en LectorApp y pulsa «Activar mis 30 días». Sin renovación automática. Si ya tienes Premium, podrás canjearlo al terminar tu acceso actual.'
            : 'Estamos preparando tu acceso a LectorApp. Puedes descargar el libro ya. Actualiza tu cuenta en unos minutos o escribe a pedidos@lectorlab.space. No vuelvas a pagar.';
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
          'Pago único con Stripe. Recibirás un enlace privado en el correo que indiques al pagar. También podrás descargar el ZIP aquí durante 30 días.', buy);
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
    if (!archive || !window.crypto?.subtle || event.ctrlKey || event.metaKey) return;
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
  buy.addEventListener('click', async () => {
    if (buy.disabled || buy.hidden) return;
    if (testing && !code.value.trim()) {
      status.textContent='Introduce el código privado de pruebas.';
      code.focus();
      return;
    }
    buy.disabled = true;
    status.textContent = 'Abriendo Stripe…';
    try {
      const body = JSON.stringify(testing ? {code:code.value.trim()} : {mode});
      code.value = '';
      const result = await api('iniciar', {method:'POST', headers:{'Content-Type':'application/json'},body});
      const url = new URL(result.url);
      if (testing ? url.origin!=='https://buy.stripe.com' || !url.pathname.startsWith('/test_') :
          url.origin!=='https://checkout.stripe.com') throw Error('redirect');
      location.assign(url.href);
    } catch (error) {
      buy.disabled = false;
      if (testing && error.message==='private') {
        show('Revisa el código privado y vuelve a intentarlo.',buy);
        code.focus();
      } else show('No se pudo abrir Stripe. Comprueba tu conexión y que las cookies estén activas.', retry);
    }
  });
  code.addEventListener('keydown', e=>{ if (e.key==='Enter') buy.click(); });
  repeat.addEventListener('click', ()=>{ startTest(); code.focus(); });
  retry.addEventListener('click', check);
  window.addEventListener('pageshow', event => { if (event.persisted) check(); });
  check().then(()=>{ if ((testing || delivery || returned) && location.hash==='#kit') area.scrollIntoView({block:'center',behavior:'instant'}); });
}
