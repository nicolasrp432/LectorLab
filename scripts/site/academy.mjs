import { kit, courseOpen } from '../../src/data/catalog.js';
import { academyGuide } from '../../src/data/academy.js';
import { layout, checkoutBox, esc } from './ui.mjs';

const two = n => String(n).padStart(2, '0');
const lesson = ([day, title, minutes]) => `<li>
  <span>Día ${two(day)}</span><strong>${esc(title)}</strong>
  <span>${minutes} min</span>
  <a hidden data-lesson-access href="/api/pack/academia/aula#dia-${day}" aria-label="Abrir el día ${day}">Abrir ↗</a>
</li>`;
const outline = academyGuide.modules.map(({title,goal,lessons}, i) => `
  <details class="ac-unit" ${i===0?'open':''}>
    <summary><span>${two(i+1)}</span><strong>${esc(title)}</strong><i aria-hidden="true"></i></summary>
    <p>${esc(goal)}</p>
    <ol>${lessons.map(lesson).join('')}</ol>
    <p class="ac-notes">Cuadernos · ${academyGuide.books
      .filter(([,days]) => lessons.some(([d])=>days.includes(d)))
      .map(([name])=>esc(name)).join(' · ')}</p>
  </details>`).join('');

export function academy(){
  const body = `<div class="ac">
    <section class="ac-hero"><div class="ac-wrap">
      <div><p class="ac-over">Academia de lectura &nbsp; / &nbsp; Ruta 01</p>
        <h1>Leer con<br><em>criterio.</em></h1>
        <p>Elige un libro. Aprende a entenderlo, recordarlo y aplicar una idea esta semana.</p>
        <div class="ac-actions"><a class="ac-btn" href="https://lectorapp.space/aula?vista=formacion&amp;entrada=1">Mis clases →</a><a href="https://lectorapp.space/aula?vista=espacio&amp;entrada=1">Mi espacio</a><a href="#acceso">Mi pedido</a></div>
      </div>
      <img src="/assets/peter-reading-cutout.webp" alt="Peter leyendo un libro" width="370" height="463" fetchpriority="high">
    </div></section>
    <nav class="ac-wrap ac-stats" aria-label="Recorrido"><a href="#modulos">7 módulos</a><a href="#modulos">21 sesiones</a><a href="#cuadernos">10 cuadernos</a><a href="#control">Día 28 · Control</a></nav>
    <section class="ac-wrap ac-split" id="practica">
      <div><p class="ac-over">Un minuto con Peter</p><h2>¿Llegas <em>a tiempo?</em></h2></div>
      <div class="ac-case"><p>La puerta del taller cierra a las 19.00. Para recoger un pase nuevo tienes que llegar antes de las 18.30. Son las 18.40 y es tu primera visita. ¿Puedes conseguir un pase hoy?</p>
        <div class="ac-actions"><button type="button" data-choice="late">Sí, está abierto</button><button type="button" data-choice="rule">Ya pasó el plazo</button></div>
        <p role="status" id="ac-feedback"></p>
      </div>
    </section>
    <section id="modulos" class="ac-wrap ac-split"><div><p class="ac-over">El recorrido</p><h2>Una pregunta<br><em>por vez.</em></h2>
      <p>Practica entre 12 y 22 minutos por sesión. La primera lectura marca tu punto de partida. En la última trabajas con un texto nuevo.</p>
      <p>Incluye clases escritas, ejercicios e introducciones visuales de 12 segundos. Las clases completas en vídeo están en el <a href="/tienda/curso-lectura-rapida/">curso Leer con criterio</a>${courseOpen ? "" : ", que abrirá próximamente"}.</p></div>
      <div>${outline}<div id="control"><h3>Una semana después</h3><ol>${lesson([28,'La prueba sin pistas',10])}</ol></div></div>
    </section>
    <section class="ac-books" id="cuadernos"><div class="ac-wrap"><p class="ac-over">Material de trabajo</p>
      <h2>Tu mesa <em>de lectura.</em></h2>
      <p>Escribe en el aula o utiliza los PDF rellenables. El espacio personal sincroniza tus fichas, progreso y repasos con el enlace del pedido. Los PDF y la edición descargada guardan sus respuestas por separado.</p>
      <ol>${academyGuide.books.map(([name,days],i)=>`<li><span>${two(i+1)}</span> ${esc(name)}<small>Desde el día ${days[0]}</small></li>`).join('')}</ol>
    </div></section>
    <section class="ac-wrap ac-split" id="acceso">
      <div><p class="ac-over">Mi acceso</p><h2>Después<br><em>de leer.</em></h2>
        <p><a href="https://lectorapp.space/aula?vista=espacio&amp;entrada=1">Inicia sesión con el correo de tu compra →</a></p><details><summary>Acceso anterior</summary><a href="https://lectorlab-aula-piloto.vercel.app/api/aula#biblioteca">Entrar por invitación</a></details>
        <p data-release>Esta ruta está en preparación. Comprueba los contenidos disponibles antes de comprar.</p>
        <div hidden data-lesson-access class="ac-links"><a class="ac-btn" href="/api/pack/academia/aula">Abrir mi espacio →</a>
          <a href="/api/pack/academia/archivo">Guardar el aula y los diez PDF ↓</a></div>
        <p>Si ya compraste el libro, abre el enlace privado de tu correo en este navegador y vuelve aquí. <a href="https://lectorapp.space/academia">Abrir LectorApp ↗</a></p>
      </div>
      <div id="kit" class="ac-case"><h3>Pack · ${esc(kit.price)}</h3>
        <p>Libro digital, cuaderno de siete días, 36 tarjetas, ruta escrita de la Academia y 30 días de LectorApp Premium desde la activación. Pago único, sin renovación automática.</p>
        ${checkoutBox('libro',kit.price)}
        <p>¿Quieres también las clases en vídeo? <a href="/tienda/curso-lectura-rapida/#ofertas">Compara las tres ofertas</a></p>
        <p><a href="/tienda/despues-de-leer/#kit">Consultar el pack y sus condiciones ↗</a></p>
      </div>
    </section>
  </div>`;
  return {path:'academia/index.html',html:layout({
    title:'Leer con criterio · Academia de LectorLab',
    description:'Siete módulos para buscar información, ajustar el ritmo, entender, recordar y probar una idea con tu propio libro.',
    path:'/academia/',entry:'/src/academy.js',page:'academy',active:'academy',body
  })};
}
