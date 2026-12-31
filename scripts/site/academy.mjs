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
    <p class="ac-notes">Fichas · ${academyGuide.books
      .filter(([,days]) => lessons.some(([d])=>days.includes(d)))
      .map(([name])=>esc(name)).join(' · ')}</p>
  </details>`).join('');

export function academy(){
  const body = `<div class="ac">
    <section class="ac-hero"><div class="ac-wrap">
      <div><p class="ac-over">Academia de lectura &nbsp; / &nbsp; Ruta 01</p>
        <h1>Leer con<br><em>criterio.</em></h1>
        <p>Lee con una pregunta y prueba una idea en 7 días. Empieza gratis con un caso de un minuto.</p>
        <div class="ac-actions"><a class="ac-btn" href="#practica">Probar gratis ↓</a><a href="/academia/aula/#espacio">Entrar al aula →</a><a href="/tienda/despues-de-leer/">Ver pack · ${kit.price}</a>
        </div><div class="acMember"><a href="/academia/aula/#formacion">Mis clases</a><a href="/academia/aula/#pasaporte">Pasaporte</a><a href="/academia/aula/#club">Club de Peter</a><a href="#acceso">Mi pedido</a></div>
      </div>
      <img src="/assets/peter-reading-cutout.webp" alt="Peter leyendo un libro" width="370" height="463" fetchpriority="high">
    </div></section>
    <nav class="ac-wrap ac-stats" aria-label="Recorrido"><a href="#modulos">7 módulos</a><a href="#modulos">21 prácticas</a><a href="#cuadernos">Fichas prácticas</a><a href="#control">Día 28 · Control</a></nav>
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
      <h2>Practica <em>en cada clase.</em></h2>
      <p>Responde con tu libro a mano. Guarda tus ideas en la biblioteca y vuelve a ellas en los repasos. Las fichas y los PDF son opcionales.</p>
      <details class="ac-unit"><summary>Ver las 10 colecciones de fichas</summary><ol>${academyGuide.books.map(([name,days],i)=>`<li><span>${two(i+1)}</span> ${esc(name)}<small>Desde el día ${days[0]}</small></li>`).join('')}</ol></details>
    </div></section>
    <section class="ac-wrap ac-split" id="acceso">
      <div><p class="ac-over">Mi acceso</p><h2>Después<br><em>de leer.</em></h2>
        <p><a href="/academia/aula/#espacio">Continuar con LectorApp →</a></p><details><summary>Acceso anterior</summary><a href="https://lectorlab-aula-piloto.vercel.app/api/aula#biblioteca">Entrar por invitación</a></details>
        <p data-release>Entra con el correo verificado de tu compra para sincronizar tu biblioteca y el reto.</p>
        <div hidden data-lesson-access class="ac-links"><a class="ac-btn" href="/api/pack/academia/aula">Abrir aula del pedido →</a>
          <a href="/api/pack/academia/archivo">Guardar el aula y los diez PDF ↓</a></div>
        <p>Si ya compraste el libro, abre el enlace privado de tu correo en este navegador y vuelve aquí. <a href="https://lectorapp.space/academia">Abrir LectorApp ↗</a></p>
      </div>
      <div id="kit" class="ac-case"><h3>Pack · ${esc(kit.price)}</h3>
        <p>Libro digital, cuaderno y 36 tarjetas. Tienes 30 días de Academia escrita desde la compra, con biblioteca, reloj, pasaporte y Club. Los 30 días de LectorApp Premium empiezan al activarlos. Pago único.</p>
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
