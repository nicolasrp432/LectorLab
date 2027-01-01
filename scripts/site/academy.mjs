import { kit } from '../../src/data/catalog.js';
import { academyGuide } from '../../src/data/academy.js';
import { layout, checkoutBox, esc } from './ui.mjs';

const two = n => String(n).padStart(2, '0');
const lesson = ([day, title, minutes]) => `<li>
  <span>Día ${two(day)}</span><strong>${esc(title)}</strong>
  <span>${minutes} min</span>
  <a hidden data-lesson-access href="/academia/aula/#dia-${day}" aria-label="Abrir el día ${day}">Abrir ↗</a>
</li>`;
const outline = academyGuide.modules.map(({title,goal,lessons}, i) => `
  <details class="ac-unit" >
    <summary><span>${two(i+1)}</span><strong>${esc(title)}</strong><i aria-hidden="true"></i></summary>
    <p>${esc(goal)}</p>
    <ol>${lessons.map(lesson).join('')}</ol>
    <p class="ac-notes">Fichas · ${academyGuide.books
      .filter(([,days]) => lessons.some(([d])=>days.includes(d)))
      .map(([name])=>esc(name)).join(' · ')}</p>
  </details>`).join('');

export function academy(){
  const body = `<div class="ac">
    <section class="ac-hero"><div class="ac-wrap">
      <div><p class="ac-over">Academia de lectura · LectorLab</p>
        <h1>Tu próxima<br><em>clase.</em></h1>
        <p>Entra con tu cuenta de LectorApp para retomar la clase donde la dejaste.</p>
        <div class="ac-actions"><a class="ac-btn" data-ac-login href="https://lectorapp.space/aula?entrada=1&amp;vista=formacion">Entrar con LectorApp →</a><a href="#acceso">Tengo un pedido</a></div>
        <div class="acMember"><a href="/academia/aula/#formacion">Mis clases</a><a href="/academia/aula/?cuenta=1#biblioteca">Biblioteca</a><a href="#practica">Prueba gratis</a></div>
      </div>
      <img src="/assets/peter-reading-cutout.webp" alt="Peter leyendo un libro" width="370" height="463" fetchpriority="high">
    </div></section>
    <nav class="ac-wrap ac-stats" aria-label="Recorrido"><a href="#modulos">23 videoclases</a><a href="#modulos">21 prácticas</a><a href="#cuadernos">Fichas prácticas</a><a href="#control">Día 28 · Control</a></nav>
    <section class="ac-wrap ac-split" id="practica">
      <div><p class="ac-over">Un minuto con Peter</p><h2>¿Llegas <em>a tiempo?</em></h2></div>
      <div class="ac-case"><p>La puerta del taller cierra a las 19.00. Para recoger un pase nuevo tienes que llegar antes de las 18.30. Son las 18.40 y es tu primera visita. ¿Puedes conseguir un pase hoy?</p>
        <div class="ac-actions"><button type="button" data-choice="late">Sí, está abierto</button><button type="button" data-choice="rule">Ya pasó el plazo</button></div>
        <p role="status" id="ac-feedback"></p>
      </div>
    </section>
    <section id="modulos" class="ac-wrap ac-split"><div><p class="ac-over">El recorrido</p><h2>Una pregunta<br><em>por vez.</em></h2>
      <p>Abre un módulo, mira la clase y prueba una idea con tu libro.</p></div>
      <div>${outline}<div id="control"><h3>Una semana después</h3><ol>${lesson([28,'La prueba sin pistas',10])}</ol></div></div>
    </section>
    <section class="ac-books" id="cuadernos"><div class="ac-wrap"><p class="ac-over">Material de trabajo</p>
      <h2>Practica <em>en cada clase.</em></h2>
      <p>Responde con tu libro a mano. Guarda tus ideas en la biblioteca y vuelve a ellas en los repasos. Las fichas y los PDF son opcionales.</p>
      <details class="ac-unit"><summary>Ver las 10 colecciones de fichas</summary><ol>${academyGuide.books.map(([name,days],i)=>`<li><span>${two(i+1)}</span> ${esc(name)}<small>Desde el día ${days[0]}</small></li>`).join('')}</ol></details>
    </div></section>
    <section class="ac-wrap ac-split" id="acceso">
      <div><p class="ac-over">Mi pedido</p><h2>¿Ya tienes<br><em>el pack?</em></h2>
        <p data-release>Abre «Abrir mi pack» desde el correo de compra.</p>
        <div hidden data-lesson-access class="ac-links"><a class="ac-btn" href="/academia/aula/#formacion">Abrir mis clases →</a>
          <a href="/api/pack/academia/archivo">Guardar mis materiales ↓</a></div>
        <details class="ac-unit"><summary>¿Usaste otro correo al pagar?</summary><p>Responde desde el correo de compra indicando qué cuenta usas en LectorApp. No necesitas volver a pagar.</p></details>
      </div>
      <div id="kit" class="ac-case"><h3>Pack · ${esc(kit.price)}</h3>
        <p>Libro, cuaderno, 36 tarjetas, 30 días de videoclases y 12 meses de Premium. Pago único.</p>
        ${checkoutBox('libro',kit.price)}
        <p><a href="/tienda/despues-de-leer/#kit">Consultar el pack y sus condiciones ↗</a></p>
      </div>
    </section>
  </div>`;
  return {path:'academia/index.html',html:layout({
    title:'Mis clases · Academia de LectorLab',
    description:'Siete módulos para buscar información, ajustar el ritmo, entender, recordar y probar una idea con tu propio libro.',
    path:'/academia/',entry:'/src/academy.js',page:'academy',active:'academy',body
  })};
}
