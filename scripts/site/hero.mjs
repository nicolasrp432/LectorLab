import { lightPicker } from './daylight.mjs';
import { jacket } from './library.mjs';
import { club } from '../../src/data/club.js';
import { books, kit, productUrl } from '../../src/data/catalog.js';
import { esc } from './ui.mjs';

const bookIcon = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 6C9 4 6 3.5 2 4v15c4-.5 7 0 10 2 3-2 6-2.5 10-2V4c-4-.5-7 0-10 2Zm0 0v15"/></svg>`;
const star = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C13 10 14 11 24 12C14 13 13 14 12 24C11 14 10 13 0 12C10 11 11 10 12 0Z"/></svg>';
const arrow = '<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
const product = productUrl(kit);
function scene() {
  return `<div class="dusk-scene">
    <div class="dusk-pan" aria-hidden="true">
      <div class="dusk-coast" data-landscape><noscript><img src="/assets/bermeo-ocaso.webp" alt=""></noscript></div>
      <div class="harbor-stars"></div><div class="harbor-mist"></div>
      <div class="dusk-ray"></div><div class="dusk-lamp"></div>
      <div class="dusk-gulls">
        ${[1,.76,.53].map((k,i)=>`<svg width="54" height="24" viewBox="0 0 54 24" style="width:${k*31}%;top:${[50,0,66][i]}%;left:${[0,36,64][i]}%" fill="currentColor">
          <path d="M27 21Q19 8 0 6Q19 3 28 16Z"/><path d="M27 21Q34 7 54 1Q36 2 26 16Z"/>
        </svg>`).join('')}
      </div>
      <div class="dusk-water">${Array.from({length:10},(_,i)=>`<i style="left:${(i*31)%82}%;top:${i*9}%;width:${4+i%4*3}%"></i>`).join('')}</div>
    </div>
    <div class="dusk-cast">
      <div class="dusk-peter">
        <span class="return-hello" aria-hidden="true"></span><button type="button" class="dusk-hello" hidden aria-label="Saludar a Peter" aria-expanded="false"></button><span class="dusk-hi" hidden role="status">¿Leemos juntos?</span>
        <button type="button" class="dusk-turn" hidden aria-label="Pasar página con Peter" title="Pasar página con Peter"></button>
        <img src="/assets/peter-reading-cutout.webp" width="850" height="1062" fetchpriority="high" alt="Peter con un libro abierto en el muelle de Bermeo">
      </div>
      <a class="dusk-book" data-browse href="${product}#adelanto" aria-label="Hojear Después de leer">
        <span class="dusk-volume">
          <span class="dusk-block"></span>
          <span class="dusk-jacket"><img src="${kit.image}" alt="Después de leer" width="840" height="1260" decoding="async" draggable="false"><i></i></span>
        </span>
        <span class="dusk-open" aria-hidden="true">${bookIcon}</span>
      </a>
    </div>
    <div class="dusk-motes" aria-hidden="true">${Array.from({length:16},(_,i)=>`<i style="left:${(i*47)%97}%;top:${(i*13)%86+7}%;width:${i%3+2}px"></i>`).join('')}</div>
  </div>`;
}

export function reader(inStudio = false) {
  const destination = inStudio ? '#tarjetas' : '#viaje';
  const invitation = inStudio ? 'Probar tarjetas →' : 'Viajar al faro →';
  const sources=kit.samplePages.map((title,i)=>({title,src:i?'/assets/despues-de-leer/muestra-'+(i+1)+'.webp':kit.image}));
  return `<dialog id="dusk-reader" aria-labelledby="dusk-name" data-pages="${esc(JSON.stringify(sources))}">
    <div class="dusk-veil" aria-hidden="true"></div>
    <div class="dusk-bar">
      <h2 id="dusk-name">Después de leer <em>· Muestra gratuita</em></h2>
      <button type="button" class="dusk-close" aria-label="Cerrar la muestra" autofocus>×</button>
    </div>
    <div class="dusk-desk" tabindex="0" role="group" aria-label="Muestra del libro. Usa las flechas para pasar de página.">
      <div class="dusk-spread">
        <div class="dusk-page dusk-left"><img src="${kit.image}" alt=""></div>
        <div class="dusk-page dusk-right"><img src="${kit.image}" alt="">
          <div class="dusk-end" hidden>${star}<strong>Ahora te toca <em>recordar.</em></strong><a href="${destination}">${invitation}</a></div>
        </div>
        <div class="dusk-leaf" aria-hidden="true" hidden></div>
      </div>
    </div>
    <div class="dusk-controls">
      <div class="dusk-pager">
        <button type="button" class="dusk-back" aria-label="Página anterior">${arrow}</button>
        <span class="dusk-count" aria-live="polite" aria-atomic="true"></span>
        <button type="button" class="dusk-forward" aria-label="Página siguiente">${arrow}</button>
      </div>
      <button type="button" class="dusk-zoom" aria-pressed="false">Ampliar</button>
      <a href="${inStudio ? '' : product}#capitulo" class="dusk-text">Leer en texto</a>
      <a class="dusk-sail" data-buy="libro" href="${inStudio ? '' : product}#kit" hidden>Comprar · ${kit.price} ↗</a>
      <a class="dusk-detail" data-buy="libro" href="${inStudio ? '' : product}#kit">Comprar · ${kit.price} ↗</a>
    </div>
  </dialog>`;
}

export function coverScene(){
  return `<section class="chapter-hero" id="inicio" aria-labelledby="hero-title">
    ${scene()}
    <div class="chapter-copy">
      <div class="hero-prelude">${star} Lectura activa</div>
      <h1 id="hero-title"><span>Que se note</span> <em>lo que lees.</em></h1>
      <p class="chapter-lead">Pon una idea a prueba en 7 días con <i>Después de leer</i>. Libro digital, 30 días de Academia en vídeo y 12 meses de LectorApp Premium.</p>
      <div class="return-card" hidden>
        <a class="return-main">
          <span class="return-cover" aria-hidden="true"></span>
          <span class="return-copy"><small></small><strong></strong><span class="return-go"><b></b>${arrow}</span></span>
        </a>
        <a class="return-stub" href="/pasaporte/?pagina=sellos" hidden>
          <span class="return-mark" aria-hidden="true"></span><b></b><span class="return-detail"> · Ver mi pasaporte</span>
        </a>
      </div>
      <div class="hero-actions">
        <a class="btn" data-buy="libro" href="${product}#kit" id="hero-cta">Comprar pack · ${kit.price} ${arrow}</a>
        <a class="dusk-sample" data-browse href="${product}#adelanto">${bookIcon} Ver muestra</a>
      </div>
      <button type="button" class="ll-saved" hidden>Ver mi sello del faro</button>
    </div>
    <div class="dusk-footer">
      <a href="#historia">${arrow} Descubre el método</a>
      <span><svg width="16" height="19" viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 22S2 14 2 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="10" cy="9" r="3"/></svg> Bermeo, Bizkaia</span>
      <button class="return-switch" type="button" hidden>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.3"/><path class="return-strike" d="M3 3l18 18"/></svg>
        <b></b>
      </button>
      ${lightPicker()}
      <button type="button" class="dusk-motion" hidden aria-label="Pausar animaciones de la web">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h3v12H3zm7 0h3v12h-3z"/><path d="M3 1l12 7-12 7z"/></svg>
      </button>
    </div>
  </section>
  ${books.map(b=>`<template data-peter-book="${b.id}" data-title="${esc(b.title)}" data-stamp="${esc(club[b.id].seal)}">${jacket(b)}</template>`).join('')}
  ${reader()}`;
}
