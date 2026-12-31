import { books, skills } from '../../src/data/catalog.js';
import { worldIds } from '../../src/passport-keys.js';
import { jacket, editions } from './library.mjs';
import { worlds, badge } from './atlas.mjs';
import { esc, layout } from './ui.mjs';

const sections = [
  ['viaje','Mi viaje','M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM16 8l-2.5 5.5L8 16l2.5-5.5Z'],
  ['libros','Libros','M4 3h7v17H4zM14 5l5-1 3 15-5 1zM4 7h7M4 16h7'],
  ['retos','Retos','M5 22V4m0 1q4-4 9-1t7-1v10q-3 3-7 1t-9 1'],
  ['mundos','Mundos','M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z'],
  ['sellos','Sellos','M2 5q3 0 3-3h14q0 3 3 3v14q-3 0-3 3H5q0-3-3-3ZM12 7l1.5 3.2 3.5.6-2.5 2.4.6 3.5L12 15l-3.1 1.7.6-3.5L7 10.8l3.5-.6Z'],
  ['cartas','Cartas','M2 5h20v14H2zM2 5l10 8L22 5M2 19l7-8M22 19l-7-8']
];

export function passport() {
  const body = `<section class="pp" aria-labelledby="pp-title">
    <div class="pp-scene">
      <div class="pp-sky" aria-hidden="true">
        <div data-landscape><noscript><img src="/assets/pasaporte/travesia.webp" alt=""></noscript></div>
        <i class="pp-lamp"></i><i class="pp-beam"></i><i class="pp-glint"></i>
      </div>
      <div class="pp-lead">
        <p>Cuaderno de bitácora</p>
        <h1 id="pp-title">Mi <em>pasaporte</em></h1>
      </div>
      <button class="pp-pause" type="button" aria-label="Pausar animaciones" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg></button>
    </div>
    <div class="pp-book">
      <div class="pp-paper">
        <nav class="pp-tabs" aria-label="Páginas del pasaporte" hidden>
          ${sections.map(([key,name,path])=>`<button type="button" data-page-key="${key}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${name}</button>`).join('')}
        </nav>
        <a class="pp-academy" href="/academia/aula/#pasaporte"><span><small>Academia · Mi evolución</small>Pasaporte de transformación</span><span aria-hidden="true">→</span></a>
        <div class="pp-leaf">
          <div class="pp-goal" hidden>
            <label for="pp-goal">Mi objetivo</label>
            <select id="pp-goal"><option value="">Que elija Peter</option>
            ${skills.map(s=>`<option value="${s.slug}" data-books="${s.books.join(' ')}">${esc(s.name)}</option>`).join('')}</select>
          </div>
          <div class="pp-content">
            <h2>Tu viaje de lectura</h2>
            <p>Abre la biblioteca para elegir tu próxima historia. Activa JavaScript para consultar tus libros, retos y sellos.</p>
            <a href="/habilidades/">Ir a la biblioteca →</a>
          </div>
        </div>
        <div class="pp-foot" hidden><span>LECTORLAB</span><i></i><span class="pp-number"></span></div>
      </div>
      <p class="pp-note" role="status"></p>
      <span class="visually-hidden pp-live" role="status"></span>
    </div>
    ${books.map(b=>`<template data-volume="${b.id}" data-title="${esc(b.title)}" data-author="${esc(b.author)}"
      data-alt="${esc(editions[b.id][3])}">${jacket(b)}</template>`).join('')}
    ${worlds.map((w,i)=>`<template data-realm="${worldIds[i]}" data-title="${esc(w.title)}" data-skill="${esc(w.skill)}" data-label="${esc(w.stamp)}" data-img="/assets/${w.img}.webp">${badge(w,i)}</template>`).join('')}
  </section>`;
  return {path:'pasaporte/index.html',html:layout({
    title:'Mi pasaporte de lectura · LectorLab', description:'Retoma tus retos con Peter, encuentra tus libros guardados y reúne los sellos del club y los cinco mundos.',
    path:'/pasaporte/', page:'passport', active:'passport', entry:'/src/passport.js', body,
    extraHead:'<meta name="robots" content="noindex,follow">'
  })};
}
