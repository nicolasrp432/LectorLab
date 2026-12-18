const query = new URLSearchParams(location.search);
const area = document.querySelector('#ddl-pay');
if (area && query.get('demo') !== '1') setupCheckout();
else if (area) area.hidden = true;

function setupCheckout() {
  const status = area.querySelector('#ddl-status');
  const buy = area.querySelector('#ddl-buy');
  const download = area.querySelector('#ddl-download');
  const retry = area.querySelector('#ddl-retry');
  const returned = query.get('pago');
  const testing = query.get('prueba') === 'stripe';
  const sandboxLink = 'https://buy.stripe.com/test_3cI6oHfOZedefbQbqB8bS00';
  let mode;
  let verifying = false;
  function show(message, action) {
    status.textContent = message;
    for (const el of [buy, download, retry]) el.hidden = el !== action;
  }
  async function api(endpoint, options = {}) {
    const response = await fetch('/api/pack/' + endpoint, {
      cache: 'no-store', credentials: 'same-origin', redirect: 'error', ...options
    });
    if (!response.ok) throw Error('checkout');
    return response.json();
  }
  async function check() {
    if (verifying) return;
    verifying = true;
    buy.disabled = true;
    retry.disabled = true;
    try {
      const result = await api('estado');
      mode = result.mode;
      if (result.state === 'paid') {
        const test = result.paidMode === 'test';
        download.href = '/api/pack/descargar';
        download.textContent = test ? 'Descargar comprobante de prueba' : 'Descargar mi pack ↓';
        show(test ? 'Prueba confirmada. Sin cargo real. El archivo de prueba no contiene el libro.' :
          'Pago confirmado. Guarda el ZIP en tu dispositivo. Puedes volver a descargarlo en este navegador durante 30 días si conservas las cookies.', download);
      } else if (['pending','blocked'].includes(result.state) || (returned === 'volver' && result.state !== 'open')) {
        show('No hemos podido confirmar tu compra. Vuelve a este navegador con las cookies activas y comprueba el estado antes de pagar otra vez.', retry);
      } else if ((mode === 'live' && !testing) || (mode === 'test' && (testing || (returned && result.state === 'open')))) {
        const resume = result.state === 'open';
        buy.textContent = mode === 'test' ? 'Probar Stripe · 9,90 €' : resume ? 'Retomar el pago ↗' : 'Comprar por 9,90 € ↗';
        show(mode === 'test' ? 'Entorno de prueba. Usa una tarjeta de prueba de Stripe. Sin cobro ni entrega del libro.' :
          (returned === 'cancelado' ? 'Has vuelto sin terminar la compra. ' : '') +
          'IVA incluido. Paga con tarjeta en Stripe y descarga el ZIP al volver a este navegador. Mantén activas las cookies.', buy);
      } else if (testing && mode === 'closed' && result.state === 'none' && !returned) {
        buy.textContent = 'Probar Stripe · 9,90 €';
        show('Solo pruebas. Usa una tarjeta de prueba. Verás el resultado en Stripe, sin cargo real ni descarga del libro.', buy);
      } else show('Venta aún no abierta');
    } catch {
      show('Ahora mismo no podemos comprobar el pago. Si ya pagaste, evita repetir la compra.', retry);
    } finally {
      verifying = false;
      retry.disabled = false;
      buy.disabled = false;
    }
  }
  buy.addEventListener('click', async () => {
    if (buy.disabled || buy.hidden) return;
    if (testing && mode === 'closed') {
      location.assign(sandboxLink);
      return;
    }
    buy.disabled = true;
    status.textContent = 'Abriendo Stripe…';
    try {
      const result = await api('iniciar', {method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({mode})});
      const url = new URL(result.url);
      if (url.origin !== 'https://checkout.stripe.com') throw Error('redirect');
      location.assign(url.href);
    } catch {
      show('No se pudo abrir Stripe. Comprueba tu conexión y que las cookies estén activas.', retry);
    }
  });
  retry.addEventListener('click', check);
  window.addEventListener('pageshow', event => { if (event.persisted) check(); });
  check();
}
