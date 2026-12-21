const query = new URLSearchParams(location.search);
const area = document.querySelector('#ddl-pay');
if (area && query.get('demo') !== '1') setupCheckout();
else if (area) area.hidden = true;

function setupCheckout() {
  const {kind,price} = area.dataset;
  const status = area.querySelector('#ddl-status');
  const buy = area.querySelector('#ddl-buy');
  const download = area.querySelector('#ddl-download');
  const retry = area.querySelector('#ddl-retry');
  const repeat = area.querySelector('#ddl-repeat');
  const gate = area.querySelector('#ddl-private');
  const code = area.querySelector('#ddl-code');
  const returned = query.get('pago');
  const testing = query.get('prueba') === 'stripe';
  if (!testing && kind !== 'libro') return;
  const base = testing ? '/api/pack/pruebas/'+kind+'/' : '/api/pack/';
  let mode, timer, archive, fetching = false, verifying = false, checks = 0;
  function show(message, action, again=false) {
    status.textContent = message;
    for (const el of [buy, download, retry]) el.hidden = el !== action;
    gate.hidden = !testing || action !== buy;
    repeat.hidden = !testing || !again;
  }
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
    if (verifying) return;
    clearTimeout(timer);
    verifying = true;
    buy.disabled = retry.disabled = repeat.disabled = true;
    try {
      const result = await api('estado');
      mode = result.mode;
      if (result.state === 'paid') {
        archive = result.archive;
        download.href = base+'descargar';
        const receipt = !testing && result.paidMode === 'test';
        download.textContent = receipt ? 'Descargar comprobante de prueba' : 'Descargar mi pack ↓';
        show(testing ? 'Stripe ha confirmado la prueba. Sin cargo real. Guarda el ZIP y descomprímelo para empezar. Tu acceso dura 24 horas desde el inicio de la prueba.' :
          receipt ? 'Prueba confirmada. El comprobante no contiene el libro.' :
          'Pago confirmado. Guarda el ZIP en tu dispositivo. Puedes volver a descargarlo en este navegador durante 30 días si conservas las cookies.', download, true);
      } else if (testing && mode==='test') {
        if (returned==='volver' && checks++ < 24) {
          show('Esperando la confirmación de Stripe. Esta página se actualizará sola. Mantén abierta la pestaña.',retry);
          timer = setTimeout(check,4000);
        } else if (returned==='volver' || result.state==='pending') {
          show('Sin confirmación de pago. Comprueba el estado en el navegador donde empezaste la prueba, con las cookies activas.',retry,true);
        } else startTest();
      } else if (['pending','blocked'].includes(result.state) || (returned==='volver' && result.state!=='open')) {
        show('No hemos podido confirmar tu compra. Vuelve a este navegador con las cookies activas y comprueba el estado antes de pagar otra vez.', retry);
      } else if (!testing && mode==='live') {
        buy.textContent = result.state==='open' ? 'Retomar el pago ↗' : 'Comprar por '+price+' ↗';
        show((returned==='cancelado' ? 'Has vuelto sin terminar la compra. ' : '') +
          'IVA incluido. Paga en Stripe y descarga el ZIP al volver a este navegador. Mantén activas las cookies.', buy);
      } else show('Venta aún no abierta');
    } catch {
      show('Ahora mismo no podemos comprobar el pago. Si ya pagaste, evita repetir la compra.', retry);
    } finally {
      verifying = buy.disabled = retry.disabled = repeat.disabled = false;
    }
  }
  // The private review verifies the whole response before offering it to the OS.
  // Keep the original URL as a fallback for browsers without Web Crypto.
  download.addEventListener('click', async event => {
    if (!testing || !archive || !window.crypto?.subtle || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (fetching) return;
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
      repeat.hidden = false;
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
  check().then(()=>{ if (testing && location.hash==='#kit') area.scrollIntoView({block:'center',behavior:'instant'}); });
}
