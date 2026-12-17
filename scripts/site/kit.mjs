import { course, kit, notebooks, productUrl } from "../../src/data/catalog.js";
import { esc, layout } from "./ui.mjs";

const sample = "/downloads/despues-de-leer-muestra.pdf";
const reading = `
  <p>Piensa en el último libro que te gustó. ¿Te acuerdas del título? ¿Y qué hiciste distinto el martes siguiente?</p>
  <p>Imagina que mañana presentas tu proyecto. Llevas semanas preparándolo, pero cuando te preguntan para qué sirve, te pierdes en los detalles.</p>
  <p>Antes de abrir tu libro sobre comunicación, escribe una pregunta. «¿Qué podría decir en diez segundos para que se entienda a quién ayudo?».</p>
  <p>Encuentras un consejo. Empieza por una persona y algo que le cuesta hacer. Cierras el libro y lo intentas sin mirar.</p>
  <blockquote>«Cada viernes, Ana pierde dos horas cuadrando turnos. Hice un calendario para que vea los huecos de un vistazo».</blockquote>
  <p>Cuéntaselo esta tarde a alguien y pregúntale qué problema cree que resuelves. Si te habla de los turnos de Ana, la frase ha llegado. Si solo recuerda el calendario, ya sabes qué ajustar.</p>
  <p>En <em>Después de leer</em> practicarás con doce escenas. El cuaderno y el laboratorio te ayudarán a probar una idea tuya durante siete días.</p>`;

function player() {
  const { poster, src, captions } = kit.video;
  return `<div class="ddl-media">
    <button id="ddl-play" aria-label="${src ? "Reproducir el vídeo" : "Leer la presentación de Peter"}">
      <img src="${poster}" alt="Peter cruza un lago a bordo de un libro abierto" width="1440" height="810" fetchpriority="high">
      <span class="ddl-play-icon" aria-hidden="true"><svg width="26" height="28" viewBox="0 0 26 28"><path d="M5 4Q5 1 8 3L24 13Q26 14 24 16L8 26Q5 28 5 24Z" fill="currentColor"/></svg></span>
      <span class="ddl-caption">El método, con Peter <small>${src ? "Ver vídeo" : "Versión escrita"}</small></span>
    </button>
    <video id="ddl-video" aria-label="El método, con Peter" controls playsinline preload="none" poster="${poster}" hidden>
      ${src ? `<source src="${esc(src)}" type="video/mp4">` : ""}
      ${captions ? `<track kind="captions" src="${esc(captions)}" srclang="es" label="Español">` : ""}
    </video>
    <button class="text-link" data-panel="intro" id="ddl-transcript" hidden>Leer la presentación</button>
    <noscript><details><summary>Leer la presentación</summary>${reading}</details></noscript>
  </div>`;
}

function exercise() {
  return `<section class="ddl-grid section-pad" id="muestra" aria-labelledby="ddl-test-title">
    <div><p class="eyebrow">UNA PRUEBA DE UN MINUTO</p>
      <h2 id="ddl-test-title">¿Qué te llevas <br><em>de una página?</em></h2>
      <p>Imagina que mañana tienes que presentar tu trabajo. Tienes diez segundos para que se entienda a quién ayudas.</p>
      <p class="ddl-rule">Una pregunta. Una idea.<br>Una pequeña prueba.</p>
    </div>
    <div class="ddl-sheet">
      <div data-step="0">
        <p class="eyebrow">01 / LECTURA</p><h3 tabindex="-1">Empieza por la persona</h3>
        <p>Antes de enumerar las funciones de tu proyecto, cuenta quién lo necesita y qué le cuesta hacer.</p>
        <blockquote>«Cada viernes, Ana pierde dos horas cuadrando turnos. Hice un calendario para que vea los huecos de un vistazo».</blockquote>
        <button class="btn" data-next="1">Ocultar el texto y recordar</button>
        <noscript>Tapa el ejemplo y escribe tu primera frase en papel. ¿Se ve la persona y su dificultad?</noscript>
      </div>
      <form data-step="1" hidden>
        <p class="eyebrow">02 / RECUERDO</p><h3>Ahora, sin mirar</h3>
        <label for="ddl-answer">¿Con qué empezarías tu presentación? Escribe tu primera frase.</label>
        <textarea id="ddl-answer" maxlength="800" required rows="4" placeholder="Cada semana…"></textarea>
        <button class="btn">Comparar mi frase</button>
        <button type="button" class="text-link" data-next="0">Volver a leer</button>
      </form>
      <div data-step="2" hidden>
        <p class="eyebrow">03 / APLICACIÓN</p><h3 tabindex="-1">¿Se ve el problema?</h3>
        <blockquote id="ddl-response"></blockquote>
        <p>En el ejemplo, Ana perdía dos horas cuadrando turnos. ¿Tu frase permite imaginar a una persona y su dificultad?</p>
        <p>Dila en voz alta y pregunta «¿Qué problema crees que resuelvo?». Anota la respuesta literal.</p>
        <button class="btn" id="ddl-export">Guardar mi prueba</button>
        <button class="text-link" data-next="1">Editar mi frase</button>
        <p class="ddl-small">Puedes importar tu archivo JSON en <a href="/laboratorio/mesa/">Mi laboratorio</a>. La página no guarda ni envía tu respuesta.</p>
        <a class="text-link" href="#kit">Ver el kit de lectura</a>
      </div>
    </div>
  </section>`;
}

function dialogs() {
  return `<dialog id="ddl-dialog" aria-labelledby="ddl-title">
    <form method="dialog" class="ddl-close"><button aria-label="Cerrar" autofocus>×</button></form>
    <h2 id="ddl-title"></h2>
    <div data-view="intro" data-title="El método, con Peter" hidden>
      ${reading}
      <a class="btn btn-lime" href="#muestra">Probar el ejercicio</a>
    </div>
    <div data-view="cart" data-title="Tu kit digital" hidden>
      <p>Simulación de compra. No se piden datos ni se realiza ningún cargo.</p>
      <p>Después de leer · Libro digital, cuaderno imprimible y siete días de práctica.</p>
      <button class="btn btn-lime" data-panel="offer">Simular compra · ${kit.price}</button>
    </div>
    <div data-view="offer" data-title="Tu kit ya está disponible" hidden>
      <p>Compra simulada. Puedes acceder a la muestra y al laboratorio sin añadir nada más.</p>
      <a href="${sample}" class="text-link" download>Descargar la muestra</a>
      <h3>¿Te gustaría practicar con guía?</h3>
      <p>Amplía tu kit con la formación audiovisual <a href="${productUrl(course)}">${esc(course.title)}</a> y el libro en papel. Ambos están en preparación.</p>
      <button class="btn btn-lime" data-panel="extra">Simular ampliación · +${course.price}</button>
      <button class="text-link" data-panel="base">Seguir solo con mi kit</button>
    </div>
    ${["base", "extra"].map((id) => `<div data-view="${id}" data-title="Tu biblioteca" hidden>
      <p>${id === "base" ? "Kit digital" : "Kit, formación y edición física"} · Total simulado de ${id === "base" ? kit.price : kit.bundlePrice}.</p>
      <p>No hay cobros, envíos ni inscripciones. En la demostración puedes usar el laboratorio y la muestra gratuita.</p>
      <a href="${kit.week}" class="btn">Empezar mi semana</a>
      <a href="${sample}" class="text-link" download>Descargar la muestra</a>
    </div>`).join("")}
  </dialog>`;
}

export function kitPage() {
  const url = productUrl(kit);
  const body = `<section class="ddl-hero section-pad">
    <div class="ddl-intro">
      <nav class="crumbs" aria-label="Migas"><a href="/">Inicio</a><span>/</span><a href="/tienda/">Tienda</a><span>/</span><span aria-current="page">Después de leer</span></nav>
      <p class="eyebrow">KIT DE LECTURA ACTIVA</p>
      <h1>Que se note<br><em>lo que lees.</em></h1>
      <p>Elige una idea de un libro, recuérdala sin mirar y ponla a prueba en tu próxima conversación, decisión o proyecto.</p>
    </div>
    ${player()}
    <div class="ddl-actions">
      <a class="btn btn-lime" href="#muestra">Probar el método gratis <span aria-hidden="true">↓</span></a>
      <a class="text-link" href="#kit">Ver el kit · ${kit.price}</a>
      <p class="ddl-small">Libro digital + cuaderno de siete días · Precio previsto</p>
    </div>
  </section>
  <section class="ddl-grid ddl-dark section-pad" id="kit">
    <div class="ddl-books" aria-hidden="true">
      <div class="ddl-workbook">lectorlab ✳<strong>Cuaderno<br>de práctica</strong><em>Siete días</em></div>
      <img src="${kit.image}" alt="" width="660" height="990" loading="lazy">
    </div>
    <div>
      <p class="eyebrow">DENTRO DEL KIT</p><h2>Después <em>de leer</em></h2>
      <p>Un libro para tener a mano cuando cierras otro y piensas «¿y ahora qué hago con esto?».</p>
      <details open><summary>El libro ilustrado</summary>
        <p>56 páginas, doce capítulos y cuatro mapas visuales. Aprende a cambiar de ritmo, a detectar lo que creías entender y a explicar una idea bajo presión.</p>
        <a class="text-link" href="#capitulo" id="ddl-read">Leer el primer capítulo</a>
      </details>
      <details><summary>El cuaderno de siete días</summary>
        <p>Una pregunta al día y espacio para responder en papel. Termina la semana con una prueba hecha y una decisión sobre qué repetir.</p>
      </details>
      <details><summary>El laboratorio gratuito</summary>
        <p>Haz el recorrido en pantalla. Elige si quieres guardar tus notas en el navegador o exportarlas.</p>
        <a class="text-link" href="${kit.week}">Abrir la semana de Después de leer</a>
      </details>
      <p class="ddl-price">${kit.price} <small>Pago único previsto · Venta aún no abierta</small></p>
      <button class="btn btn-lime" id="ddl-demo" data-panel="cart" hidden>Probar compra simulada</button>
    </div>
  </section>
  <details class="ddl-reader section-pad" id="capitulo">
    <summary>Capítulo 1 <em>El margen de las ocho</em></summary>
    <article>${firstChapter}
      <a href="${sample}" class="btn" download>Descargar muestra · PDF</a>
      <a class="text-link" href="${kit.week}">Empezar mi semana</a>
    </article>
  </details>
  ${exercise()}
  <section class="ddl-grid ddl-faq section-pad" id="preguntas">
    <div><p class="eyebrow">PREGUNTAS FRECUENTES</p><h2>Antes de <em>empezar</em></h2></div>
    <div>
      <details><summary>¿Necesito estar leyendo un libro?</summary><p>Usa las historias del kit o elige ese libro que tienes a medias.</p></details>
      <details><summary>¿Cuánto tiempo me llevará?</summary><p>Reserva unos diez minutos al día para el cuaderno. La lectura va a tu ritmo. Algunas pruebas se hacen fuera de ese tiempo, por ejemplo, en una reunión.</p></details>
      <details><summary>¿Es el mismo pack de cuadernos de la tienda?</summary><p>Este kit empieza por un libro original de LectorLab y propone una semana de práctica. <a href="${productUrl(notebooks)}">${notebooks.title}</a> incluye dos cuadernos independientes para trabajar con tus propios libros.</p></details>
      <details><summary>¿Qué puedo usar hoy?</summary><p>El primer capítulo, el ejercicio y el laboratorio son gratuitos. La venta del kit digital, la formación y el libro impreso todavía no está abierta.</p></details>
    </div>
  </section>
  <section class="ddl-end section-pad"><h2>Una idea. <em>Esta semana.</em></h2>
    <a class="btn" href="${kit.week}">Empezar mis siete días gratis <span aria-hidden="true">↗</span></a>
  </section>`;
  return { path: url.slice(1) + "index.html", html: layout({
    title: "Después de leer · Kit de lectura activa — LectorLab", description: kit.short,
    path: url, active: "kit", page: "kit", entry: "/src/kit.js", body, after: dialogs(),
  }) };
}


// Solo el capítulo gratuito se publica en HTML.
const firstChapter = `
  <img src="/assets/despues-de-leer/brujula.webp" width="418" height="351" alt="" loading="lazy">
  <h2>El margen de las ocho</h2>
  <p>El miércoles, a las ocho menos cinco, Inés abrió el libro que llevaba dos meses en su mesilla. Entre las páginas encontró un recibo de una librería y una frase suya, escrita con tanta fuerza que había dejado surco en tres hojas.</p>
  <p>«Mirar esto antes de la reunión».</p>
  <p>¿Qué reunión? Ya había habido unas veinte. Recordaba el despacho, la taza de una compañera y hasta el ruido del aire acondicionado. Ni idea de qué quería mirar.</p>
  <p>Dio la vuelta al recibo. Tenía cinco minutos y, por una vez, sabía exactamente qué pedirle al libro.</p>
  <h2>Una pregunta con fecha</h2>
  <p>Inés coordina el pequeño taller de un teatro. En cuanto abre el turno de preguntas, todos miran la mesa. Después, en el pasillo, se entera de que faltan dos manos para el montaje. Le gustaría saberlo mientras todavía están todos juntos.</p>
  <p>En el recibo escribe «¿Qué puedo preguntar hoy para que salga a tiempo un problema del montaje?». Recorre el índice de un libro sobre reuniones. En el apartado sobre participación encuentra la idea de pedir un ejemplo concreto. La traduce al idioma del taller. «Si el telón tuviera que subir esta tarde, ¿qué nos lo impediría?».</p>
  <p>Raúl menciona que el decorado del segundo acto sigue detrás de la puerta pequeña. Hay que desmontarlo para sacarlo. La conversación dura cuatro minutos.</p>
  <p>Una pregunta precisa ayuda a elegir qué merece atención. También puede estrechar demasiado la mirada. Deja un hueco al lado de tu pregunta para aquello que te sorprenda o la contradiga. Tal vez al equipo le falte confianza, y cambiar una frase apenas alcance para empezar.</p>
  <h2>Del tema a la escena</h2>
  <p><strong>Tema.</strong> Quiero aprender a dirigir reuniones.</p>
  <p><strong>Escena.</strong> Hoy a las ocho, antes de repartir el trabajo.</p>
  <p><strong>Pregunta.</strong> ¿Cómo averiguo qué puede retrasar el montaje?</p>
  <p>Escribe una pregunta que caduque esta semana. Si la misma frase valdría para cualquier persona en cualquier año, añade un lugar, una decisión o un interlocutor.</p>
  <p>¿Qué dato podría obligarte a cambiar de pregunta?</p>`;
