import { kit } from '../../src/data/catalog.js';
import { reader } from './hero.mjs';

const icons = [
  'M12 6C9 4 6 3.5 2 4v15c4-.5 7 0 10 2 3-2 6-2.5 10-2V4c-4-.5-7 0-10 2Zm0 0v15',
  'M8 5l12 2-2 15-12-2zM4 17 2 4l12-2',
  'M5 3h15v18H5zM3 7h4M3 12h4M3 17h4M10 8h6M10 12h4',
];
const icon = i => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[i]}"/></svg>`;
const pack = `<a class="studio-price" href="#kit">Ver el pack · ${kit.price}</a>`;

export function studio(){
  const titles = ['Libro','Tarjetas','Cuaderno'];
  const actions = ['Peter te invita a abrir el libro','Peter piensa con una tarjeta en la pata','Peter escribe con un lápiz en su cuaderno'];
  return `<section class="studio" id="escritorio" aria-label="Después de leer, con Peter">
    <div class="studio-art">
      <div class="studio-window" aria-hidden="true">
        <img src="/assets/despues-de-leer/estudio.webp" alt="" width="1672" height="941" fetchpriority="high">
        <span class="studio-haze"></span>
        ${Array.from({length:16},(_,i)=>`<i style="left:${26+(i*29)%70}%;top:${14+(i*11)%56}%"></i>`).join('')}
      </div>
      <div class="studio-stage">
        <div class="studio-peter">${actions.map((alt,i)=>`<img src="/assets/despues-de-leer/guia-${i}.webp" width="610" height="654" alt="${alt}" ${i?'hidden fetchpriority="low"':'fetchpriority="high"'}>`).join('')}</div>
        <div class="studio-props">
          <a class="studio-book" href="#adelanto" data-browse aria-label="Hojear Después de leer">
            <span class="studio-binding"><img src="${kit.image}" width="840" height="1260" alt="Después de leer"><i></i></span>
            <span class="studio-badge">${icon(0)}</span>
          </a>
          <button type="button" class="studio-card" aria-pressed="false" hidden>
            <span class="studio-card-paper">
              <span class="studio-face"><small>LECTORLAB · 01 / 03</small><strong></strong><span>Girar tarjeta ↻</span></span>
              <span class="studio-face studio-back" aria-hidden="true"><small>RESPUESTA</small><strong></strong><span>Ver pregunta ↻</span></span>
            </span>
          </button>
          <button type="button" class="studio-pad" hidden aria-label="Escribir en el cuaderno">
            <span>LECTORLAB</span><strong>Mi primera<br><em>semana</em></strong>
            <span class="studio-stitch"></span><small>CUADERNO · 7 DÍAS</small>
          </button>
        </div>
      </div>
    </div>
    <div class="studio-switch" id="tarjetas" role="group" aria-label="Explorar la edición digital" hidden>
      ${titles.map((title,i)=>`<button type="button" aria-pressed="${i===0}" aria-controls="studio-${i}">${icon(i)}${title}</button>`).join('')}
    </div>
    <div class="studio-copy">
      <div id="studio-0">
        <p class="studio-kicker">Pack digital · ${kit.price}</p>
        <h1>Después<br> <em>de leer</em></h1>
        <p>Cierra el libro. ¿Podrías explicar una idea sin mirar? <strong>Haz la prueba con Peter.</strong></p>
        <a id="ddl-play" class="studio-film" href="${kit.video.src}">
          <span class="studio-frame"><img src="${kit.video.thumbnail}" width="320" height="180" alt="" decoding="async" fetchpriority="low"></span>
          <span class="film-label">Ver el vídeo con Peter<small>1:27</small></span>
        </a>
        <p class="studio-includes">Libro ilustrado, acceso a <strong>LectorApp Premium</strong> y módulos de la <strong>Academia de Lectura</strong>.</p>
        <div class="ddl-actions"><a class="btn btn-lime" href="#kit">Ver el pack · ${kit.price} →</a><a class="studio-price" data-browse href="#adelanto">${icon(0)} Hojear gratis</a></div>
        <small>${kit.samplePages.length} páginas sin registro · <a href="${kit.sample}" download>Descargar PDF ↓</a></small>
      </div>
      <div id="studio-1" hidden>
        <p class="studio-kicker">36 tarjetas · Prueba tres ejemplos</p>
        <h2>Cierra el libro.<br> <em>¿Qué queda?</em></h2>
        <p>Vuelve al teatro de Inés. Intenta responder de memoria y gira la tarjeta para comprobarlo.</p>
        <div class="ddl-actions"><button type="button" class="btn btn-lime" id="studio-next">Ver respuesta</button>
        <button type="button" class="studio-price" id="studio-skip">Siguiente tarjeta →</button></div>
        <small id="studio-count" role="status"></small>
      </div>
      <div id="studio-2" hidden>
        <p class="studio-kicker">Cuaderno · Día 1 de 7</p>
        <h2>Tu próxima<br> <em>pregunta.</em></h2>
        <form id="studio-note">
          <label for="studio-question">¿Qué necesitas averiguar antes de decidir esta semana?</label>
          <textarea id="studio-question" required maxlength="250" rows="2" placeholder="¿Qué podría retrasar nuestra entrega del viernes?"></textarea>
          <div class="ddl-actions"><button type="submit" class="btn btn-lime">Guardar nota ↓</button>${pack}</div>
          <small role="status">Descarga un TXT en tu dispositivo.</small>
        </form>
      </div>
    </div>
    <button class="studio-motion" type="button" hidden aria-label="Pausar animaciones"><svg width="17" height="17" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 3h3v14H5zM12 3h3v14h-3z"/><path d="M4 2l13 8-13 8z"/></svg></button>
  </section>
  ${reader(true)}`;
}
