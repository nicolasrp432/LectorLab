import './measurement.css';

const pixel = '542183534557106';
const key = 'll:meta:v1';
const attempt = key + ':checkout';
const lifetime = 180 * 86400000;
const products = JSON.parse(document.getElementById('ll-products').textContent);
const product = products[document.getElementById('ddl-pay')?.dataset.kind];
const query = new URLSearchParams(location.search);
const campaign = /^(utm_(source|campaign|medium|content|term|id)|fbclid)$/;

// The pixel can read the address itself. Never load it on a private link.
function publicVisit() {
  if (location.origin !== 'https://lectorlab.space' || window !== top) return false;
  if (!/^#[a-zA-Z0-9_-]+$/.test(location.hash) && location.hash) return false;
  for (const [k,v] of query) {
    if (k === 'pago' && ['volver','cancelado'].includes(v)) continue;
    if (!campaign.test(k) || !/^[\w .~-]{1,512}$/.test(v)) return false;
  }
  if (document.referrer) {
    const from = new URL(document.referrer);
    if ([...from.searchParams].some(([k,v])=>!campaign.test(k) || !/^[\w .~-]{1,512}$/.test(v)) || /\/(academia|api|invita)\//.test(from.pathname)) return false;
  }
  return true;
}
function choice() {
  try {
    const record = JSON.parse(localStorage.getItem(key));
    if (record?.until > Date.now() && typeof record.ads === 'boolean') return record.ads;
  } catch { /* Optional storage may be blocked. */ }
  return null;
}
let active = false;
function enable() {
  if (active || !publicVisit() || choice() !== true) return;
  if (!window.fbq) {
    const fbq = function() {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    window.fbq = window._fbq = fbq;
    fbq.queue = [];
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq('set','autoConfig',false,pixel);
    fbq('init',pixel);
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.append(script);
  }
  active = true;
  window.fbq('consent','grant');
  window.fbq('track','PageView');
  if (product && !query.has('pago')) window.fbq('track','ViewContent',fields(product));
}
function disable() {
  if (active) window.fbq('consent','revoke');
  active = false;
  try { sessionStorage.removeItem(attempt); } catch {}
  for (const name of ['_fbc','_fbp']) {
    for (const scope of ['','; Domain=lectorlab.space']) {
      document.cookie = name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'+scope;
    }
  }
}
function fields({sku,value}) {
  return {content_type:'product', content_ids:[sku], value, currency:'EUR'};
}
function commerce({type,detail}) {
  if (!active || choice() !== true || !publicVisit()) return;
  if (!detail || !/^[a-f0-9]{64}$/.test(detail.eventID)) return;
  if (!Object.values(products).some(p => p.sku === detail.sku && p.value === detail.value)) return;
  try {
    if (type === 'll:checkout') {
      sessionStorage.setItem(attempt,detail.eventID);
      window.fbq('track','InitiateCheckout',fields(detail));
    } else if (query.get('pago') === 'volver' && product?.sku === detail.sku &&
        sessionStorage.getItem(attempt) === detail.eventID) {
      sessionStorage.removeItem(attempt);
      window.fbq('track','Purchase',fields(detail),{eventID:detail.eventID});
    }
  } catch { /* Checkout and delivery do not depend on analytics. */ }
}

function setup() {
  const panel = document.createElement('aside');
  panel.className = 'll-choice';
  panel.setAttribute('aria-label','Preferencias de cookies');
  panel.innerHTML = `<div><strong>Cookies en LectorLab</strong>
    <p>Usamos las necesarias para la compra. Si aceptas, Meta podrá medir visitas y compras para personalizar anuncios.</p>
    <details><summary>Más información</summary>
      <p>El píxel de Meta recibe datos del navegador, la página, el producto, el inicio de pago y el importe de la compra. Sus cookies _fbp y _fbc duran hasta 90 días. Guardamos tu elección 180 días. Puedes cambiarla en «Cookies» al pie de página. <a href="https://www.facebook.com/privacy/policies/cookies/" rel="noopener noreferrer" target="_blank">Política de Meta ↗</a></p>
    </details></div>
    <div class="ll-actions"><button type="button" value="no">Rechazar</button><button type="button" value="yes">Aceptar</button></div>`;
  const edit = document.createElement('button');
  edit.className = 'll-edit';
  edit.type = 'button';
  edit.textContent = 'Cookies';
  const foot = document.querySelector('footer.home-colophon,footer.site-footer-v2');
  (foot.querySelector('.footer-bottom,.colophon-info') || foot).append(edit);
  document.body.append(panel);
  edit.onclick = () => {
    panel.hidden = false;
    panel.querySelector('button').focus({preventScroll:true});
  };
  function sync() {
    const ads = choice();
    panel.hidden = ads !== null || !publicVisit() || query.has('pago');
    if (ads === true) enable();
    else disable();
  }
  for (const button of panel.querySelectorAll('button')) {
    button.onclick = () => {
      const ads = button.value === 'yes';
      try { localStorage.setItem(key,JSON.stringify({ads,until:Date.now()+lifetime})); } catch {}
      panel.hidden = true;
      if (ads) enable();
      else disable();
    };
  }
  window.addEventListener('storage',e=>{ if (!e.key || e.key === key) sync(); });
  window.addEventListener('pageshow',e=>{ if (e.persisted) sync(); });
  document.addEventListener('ll:checkout',commerce);
  document.addEventListener('ll:purchase',commerce);
  sync();
}
if (location.origin === 'https://lectorlab.space' && window === top) setup();
