import { voyage } from './voyage.mjs';
import { coverScene } from './hero.mjs';
import { lectorApp } from './lectorapp.mjs';
import { course, notebooks, kit, productUrl } from '../../src/data/catalog.js';
import { peterJourney } from './story.mjs';
import { layout, icon, ownProduct } from './ui.mjs';

export function home() {
  const routes = [
    ['comunicar', 'Conversar con confianza', 'chat'],
    ['foco-y-habitos', 'Crear un hábito', 'sprout'],
    ['vender', 'Vender sin presionar', 'tag'],
  ];
  const body = `
  ${coverScene()}
  ${peterJourney()}
  ${voyage()}
  ${lectorApp()}
  <section class="own-section section-pad" id="productos">
    <article class="book-invite">
      <img class="invite-window" src="/assets/despues-de-leer/estudio.webp" alt="" width="1672" height="941" loading="lazy">
      <a class="book-invite-art" href="${productUrl(kit)}" aria-label="Descubre Después de leer">
        <img src="/assets/despues-de-leer/guia-2.webp" alt="" loading="lazy" width="610" height="654">
        <img src="${kit.image}" alt="" loading="lazy" width="660" height="990">
      </a>
      <div>
        <p class="eyebrow">03 / EL ESCRITORIO DE PETER</p>
        <h3>Después <em>de leer</em></h3>
        <p>Un libro, 36 tarjetas y un cuaderno para empezar. Durante 30 días, sigue la ruta escrita, mide tu lectura y registra lo que aplicaste en tu pasaporte. Incluye 12 meses de LectorApp Premium.</p>
        <div class="book-invite-links">
          <a class="btn" data-buy="libro" href="${productUrl(kit)}#kit">Comprar · ${kit.price} <span aria-hidden="true">↗</span></a>
          <a class="text-link" href="${productUrl(kit)}#semana">Ver el reto de 7 días →</a>
        </div>
      </div>
    </article>
    <div class="own-grid">${ownProduct(notebooks)}${ownProduct(course)}</div>
  </section>
  <section class="last-chapter section-pad" id="habilidades" aria-labelledby="chapter-question">
    <div class="chapter-art" aria-hidden="true">
      <span class="p-scene p-club">
        <img class="p-back" src="/assets/planos/club.webp" loading="lazy" alt="">
        <img class="p-actor" src="/assets/planos/club-peter.webp" loading="lazy" alt="">
      </span>
    </div>
    <div class="chapter-index" id="estanteria">
      <p class="eyebrow">04 &nbsp;/&nbsp; La biblioteca de Peter</p>
      <h2 id="chapter-question">¿Qué quieres<br><em>practicar hoy?</em></h2>
      <p>Un libro y un ejercicio para cada objetivo.</p>
      <nav aria-label="Lecturas por objetivo">
        ${routes.map(([slug, label, glyph]) => `<a href="/habilidades/?objetivo=${slug}">
          ${icon(glyph)}<span>${label}</span>${icon('arrow')}
        </a>`).join('')}
      </nav>
      <a class="chapter-all" href="/habilidades/">Ver toda la biblioteca <span aria-hidden="true">→</span></a>
    </div>
    <a class="chapter-club" href="/habilidades/#club">
      ${icon('stamp')} Retos gratis ${icon('arrow')}
    </a>
  </section>`;
  return {path:'index.html',html:layout({title:'LectorLab — Que se note lo que lees.',description:'Practica con Peter y Memo. Descubre el libro Después de leer y entrena tu atención, tu memoria y tu ritmo de lectura con LectorApp.',path:'/',body,entry:'/src/main.js',page:'home'})};
}
