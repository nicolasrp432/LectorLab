import { kit } from '../../src/data/catalog.js';
import { firstPractice } from './lectorapp.mjs';

function rose() {
  const spokes = Array.from({length: 8}, (_,i) =>
    `<g transform="rotate(${i * 45}) scale(${i % 2 ? .59 : 1})">
      <path d="M0 -43 7 0H0Z" fill="currentColor"/><path d="M0 -43 -7 0H0Z" fill="#faf6ea" stroke="currentColor"/>
    </g>`).join('');
  return `<svg viewBox="-50 -50 100 100" class="voy-rose" aria-hidden="true">
    <circle r="33" stroke="currentColor" fill="none"/><circle r="29" stroke="currentColor" stroke-dasharray="1 3" fill="none"/>
    ${spokes}<circle r="4" fill="#b92c20"/></svg>`;
}

// Concentric relief lines, drawn outside the paper.
function contours() {
  const lines = Array.from({length: 14}, (_,i) =>
    `<use href="#voy-bay" transform="translate(${-i*22} ${i*8})"/>`).join('');
  return `<svg class="voy-contours" aria-hidden="true" viewBox="0 0 1400 800" preserveAspectRatio="none">
    <defs><path id="voy-bay" d="M210 -250C60 10 540 -22 330 155S175 272 213 396 95 450 140 557 418 599 320 766 428 827 307 1050"/></defs>
    <g>${lines}</g><g transform="translate(1400 800) rotate(180)">${lines}</g>
  </svg>`;
}

function track() {
  return `<div class="voy-chart" aria-hidden="true">
    <svg class="voy-trail" width="100%" height="100%">
      <defs><mask id="voy-draw" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
        <path class="voy-reveal" pathLength="1" stroke-dasharray="1 1" stroke="white" stroke-width="9"/>
      </mask></defs>
      <g mask="url(#voy-draw)"><path class="voy-halo"/><path class="voy-line" stroke-dasharray="3 8"/></g>
    </svg>
    <div class="voy-origin"></div>
  </div>`;
}

function shore(side) {
  return `<div class="voy-shore voy-${side}">${side==='east'?'<i class="voy-light"></i>':''}</div>`;
}

// Keep the cover rigid. Each section of the thin sheet pivots against
// the previous one, so the outside edge can follow the binding with a lag.
function paper() {
  let strip = '';
  for (let i=7; i>=0; i--) {
    strip = `<div class="voy-strip" style="--u:${100*i/7}%;--v:${100*(7-i)/7}%">
      <div class="voy-face voy-three"></div>
      <div class="voy-face voy-verso voy-four"></div>${strip}
    </div>`;
  }
  return strip;
}

export function voyage() {
  return `<section class="voyage" id="viaje" aria-label="De Después de leer a LectorApp">
    <div class="voy-flight" aria-hidden="true">
      <div class="voy-wake">${'<i></i>'.repeat(9)}</div>
    </div>
    <div class="voy-frame">
      ${contours()}
      <div class="voy-intro">
        <p>Después de leer <span>✦</span> LectorApp</p>
        <h2>Abre el libro.<br><em>Sigue la luz.</em></h2>
      </div>
      <div class="voy-world" aria-hidden="true">
        <div class="voy-sun"></div>
        <div class="voy-volume">
          <div class="voy-stack"></div><div class="voy-ribbon"></div>
          <div class="voy-page voy-bottom">${shore('east')}</div>
          <div class="voy-page voy-atlas">
            <div class="voy-face voy-six"></div>
            <div class="voy-face voy-verso">${shore('west')}</div>
          </div>
          <div class="voy-page voy-leaf">${paper()}</div>
          <div class="voy-page voy-cover">
            <div class="voy-face voy-front"><img src="${kit.image}" alt="" width="840" height="1260" loading="lazy" decoding="async"></div>
            <div class="voy-face voy-verso voy-endpaper">${rose()}</div>
            <div class="voy-edge"></div>
          </div>
        </div>
        <div class="voy-panorama">
          ${shore('west')}${shore('east')}<div class="voy-haze"></div><div class="voy-fold"></div>
        </div>
        ${track()}
        <div class="voy-title">
          ${rose()}
          <p>LectorApp <span>·</span> Mundo 01</p>
          <strong>El <i>despertar</i></strong>
          <small>Bermeo, Bizkaia</small>
        </div>
      </div>
      <div class="voy-meet" aria-hidden="true">
        <div class="voy-pier"></div>
        <div class="voy-friend">
          <span class="p-rig">
            <img src="/assets/biblioteca/peter-1.webp" width="625" height="625" alt="" loading="lazy" decoding="async">
            <canvas class="p-expression" width="192" height="145"></canvas>
          </span>
          <i class="voy-flame"></i>
        </div>
      </div>
      <div class="voy-glints" aria-hidden="true">${'<i></i>'.repeat(16)}</div>
      <div class="voy-hud">
        <button type="button" class="voy-play" hidden>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M4 2L18 10 4 18Z"/></svg>
          <span>Abrir el libro</span>
        </button>
        <div class="voy-meter" aria-hidden="true"><i></i></div>
        <a href="#reto">Ir al reto <span aria-hidden="true">↓</span></a>
      </div>
    </div>
    <div class="voy-gap" aria-hidden="true"></div>
    ${firstPractice()}
  </section>`;
}
