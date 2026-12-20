import { gesture } from './peter-motion.js';
import { worldKeys } from './passport-keys.js';
import './welcome.css';

// The public route does not redeem a reward. Only a souvenir is kept on the
// LectorLab origin. Never copy a name, answer, account ID or URL into storage.
export const lighthouseKey = worldKeys[0];
function retained() {
  try { return localStorage.getItem(lighthouseKey) === '1'; }
  catch { return false; }
}

export function downloadSeal(seal, file = 'LectorLab-Faro-de-Bermeo') {
  // Keep the downloadable artwork independent of web fonts and page styles.
  const svg = new XMLSerializer().serializeToString(seal);
  const vector = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const image = new Image();
  const link = document.createElement('a');
  link.href = vector;
  link.download = file + '.svg';
  const save = () => {
    document.body.append(link);
    link.click();
    link.remove();
  };
  image.onerror = save;
  image.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1200;
      canvas.getContext('2d').drawImage(image, 0, 0, 1200, 1200);
      link.href = canvas.toDataURL('image/png');
      link.download = file + '.png';
    } catch { /* The SVG remains available if canvas export is disabled. */ }
    save();
  };
  image.src = vector;
}

export function setupWelcome(reward, motion) {
  const panel = document.getElementById('ll-welcome');
  const appLink = panel.querySelector('.ll-enter');
  const seal = panel.querySelector('.ll-seal');
  const greeting = panel.querySelector('#ll-greeting');
  const senders = document.querySelectorAll('.ll-saved');
  const status = panel.querySelector('.ll-save-status');
  const message = panel.querySelector('#ll-message');
  const supported = typeof panel.showModal === 'function';
  document.body.append(panel);
  let earned = retained();
  let returning = earned;
  let showStamp = false;

  function update() {
    senders.forEach(button => { button.hidden = !supported || !earned; });
    status.textContent = retained()
      ? 'Sello guardado en este navegador.'
      : 'Solo disponible en esta página. Descárgalo para conservarlo.';
  }
  function collect() {
    showStamp = !earned;
    earned = true;
    try { localStorage.setItem(lighthouseKey, '1'); } catch { /* Allow offline download. */ }
    update();
    window.dispatchEvent(new Event('lectorlab:faro'));
  }
  function open() {
    if (!earned || panel.open || !supported) return;
    update();
    const quay = document.querySelector('.ll-harbour.at-quay:not([hidden])');
    greeting.innerHTML = returning ? 'De vuelta <em>al faro.</em>' : 'Tu primer <em>sello.</em>';
    message.textContent = returning
      ? '¡Qué bien verte de nuevo! ¿Recuerdas desde dónde se veía el reloj? Tu ruta te espera en LectorApp.'
      : quay
        ? 'Llegaste al muelle y el reloj desapareció. Guarda esa pista para cuando volvamos al puerto en LectorApp.'
        : 'Recordaste el cordón azul y encontraste el puerto. Soy Memo y te espero en El despertar, la primera ruta de LectorApp.';
    panel.showModal();
    panel.scrollTop = 0;
    greeting.focus({preventScroll:true});
    if (showStamp && !motion.stopped && seal.animate) {
      gesture(panel.querySelector('.p-prize'),'win');
      seal.animate([
        {opacity:0,transform:'rotate(-24deg) scale(1.42)'},
        {opacity:1,transform:'rotate(-6deg) scale(.93)',offset:.58},
        {transform:'rotate(-8deg) scale(1.035)',offset:.8},
        {transform:'rotate(-7deg) scale(1)'},
      ],{duration:570,delay:125,fill:'backwards',easing:'cubic-bezier(.26,.64,.34,1)'});
    }
    showStamp = false;
    returning = true;
  }
  if (supported) {
    reward.setAttribute('aria-haspopup','dialog');
    reward.setAttribute('aria-controls',panel.id);
    reward.addEventListener('click', event => {
      if (!earned || event.defaultPrevented || event.button || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open();
    });
    senders.forEach(button=>{
      button.setAttribute('aria-haspopup','dialog');
      button.addEventListener('click',open);
    });
    panel.querySelector('.ll-atlas-link').addEventListener('click',()=>panel.close());
    panel.querySelector('.ll-close').addEventListener('click',()=>panel.close());
    panel.querySelector('.ll-download').addEventListener('click',()=>downloadSeal(seal));
    panel.addEventListener('close',()=>seal.getAnimations?.().forEach(a=>a.cancel()));
    motion.onChange(stopped=>{
      if (stopped) panel.getAnimations?.({subtree:true}).forEach(a=>a.cancel());
    });
    function sync() {
      if (!earned && retained()) { earned = true; returning = true; }
      update();
    }
    window.addEventListener('pageshow',sync);
    window.addEventListener('storage',e=>{ if (e.key===lighthouseKey || !e.key) sync(); });
  }
  update();
  return { collect, appLink, closeWelcome: () => panel.close() };
}
