import { contact } from "./contact.mjs";
import { packPreview } from './pack.mjs';
import { studio } from './studio.mjs';
import { course, kit, notebooks, productUrl } from "../../src/data/catalog.js";
import { checkoutBox, esc, layout } from "./ui.mjs";

const { sample, contents, samplePages } = kit;
const sampleLabel = `Descargar muestra · PDF de ${samplePages.length} páginas`;

const pillars = [
  { title: "Libro ilustrado · 128 páginas", detail: "Sigue a Inés en el teatro y resuelve 12 retos. Empieza por una pregunta que puedas usar en tu próxima reunión." },
  ...kit.training
];

function packContents() {
  return contents.map(({ title, format, detail }, index) => `
    <details>
      <summary><span>${esc(title)}</span><small>${esc(format)}</small></summary>
      <p>${esc(detail)}</p>
      ${index === 0 ? '<a href="#adelanto" class="text-link">Hojear la muestra gratuita</a>' : ""}
    </details>`).join("");
}

function sampleViewer() {
  return `<section id="adelanto" class="ddl-grid ddl-sample section-pad" aria-labelledby="sample-heading">
    <div>
      <p class="eyebrow">MUESTRA GRATUITA · ${samplePages.length} PÁGINAS</p>
      <h2 id="sample-heading">Abre el <em>primer capítulo.</em></h2>
      <p>Inés tiene cinco minutos antes de una reunión y una nota que ya no entiende. ¿Qué pregunta le ayudaría a descubrir el problema antes de que suba el telón?</p>
      <button class="text-link" type="button" id="ddl-transcript" data-panel="intro" hidden>Leer la presentación de Peter →</button>
      <noscript><details><summary>Leer la presentación de Peter</summary>${reading}</details></noscript>
      <div class="ddl-sample-links">
        <a href="#kit" class="btn btn-lime" data-buy="libro">Comprar pack · ${kit.price} ↗</a>
        <a href="${sample}" class="text-link" download>Descargar muestra <span aria-hidden="true">↓</span></a>
        <a class="text-link" href="${kit.lab}">Practicar con Inés ↗</a>
        <a class="text-link" href="#capitulo" id="ddl-read">Leer en texto</a>
      </div>
    </div>
    <div class="ddl-preview" data-pages="${esc(JSON.stringify(samplePages))}" role="group" aria-label="Páginas de la muestra">
      <a href="${sample}" target="_blank" rel="noopener" aria-label="Abrir la muestra en PDF en otra pestaña">
        <img id="ddl-page" src="/assets/despues-de-leer/muestra-1.webp" width="840" height="1260" alt="${esc(samplePages[0])}" loading="lazy">
      </a>
      <div class="ddl-controls" hidden>
        <button type="button" aria-label="Página anterior" id="ddl-prev">←</button>
        <span aria-live="polite" aria-atomic="true" id="ddl-count">1 / ${samplePages.length}</span>
        <button type="button" aria-label="Página siguiente" id="ddl-next">→</button>
      </div>
    </div>
  </section>`;
}

const reading = `
  <p>Piensa en el último libro que te gustó. ¿Te acuerdas del título? ¿Y qué hiciste distinto el martes siguiente?</p>
  <p>Imagina que mañana presentas tu proyecto. Llevas semanas preparándolo, pero cuando te preguntan para qué sirve, te pierdes en los detalles.</p>
  <p>Antes de abrir tu libro sobre comunicación, escribe una pregunta. «¿Qué podría decir en diez segundos para que se entienda a quién ayudo?».</p>
  <p>Encuentras un consejo. Empieza por una persona y algo que le cuesta hacer. Cierras el libro y lo intentas sin mirar.</p>
  <blockquote>«Cada viernes, Ana pierde dos horas cuadrando turnos. Hice un calendario para que vea los huecos de un vistazo».</blockquote>
  <p>Cuéntaselo esta tarde a alguien y pregúntale qué problema cree que resuelves. Si te habla de los turnos de Ana, la frase ha llegado. Si solo recuerda el calendario, ya sabes qué ajustar.</p>
  <p>En las 128 páginas de <em>Después de leer</em> encontrarás doce retos como este. El pack incluye el libro, 12 meses de LectorApp Premium y 30 días de la ruta escrita de la Academia. También tendrás un cuaderno para probar una idea durante siete días y 36 tarjetas para practicar.</p>`;

function player() {
  const { poster, src, mobile, captions } = kit.video;
  return `<dialog id="ddl-cinema" aria-labelledby="ddl-film-title">
    <header>
      <span id="ddl-film-title">El cordón azul <small>1:27</small></span>
      <button type="button" aria-label="Cerrar vídeo" autofocus>×</button>
    </header>
    <video id="ddl-video" aria-label="Después de leer, con Peter" controls playsinline preload="none"
      width="1280" height="720" data-poster="${poster}" data-src="${src}" data-mobile="${mobile}">
      <track kind="captions" data-src="${captions}" srclang="es" label="Español">
    </video>
    <p role="status" hidden>No se pudo reproducir el vídeo. <a href="${mobile}" target="_blank" rel="noopener">Abrir en otra pestaña</a></p>
    <footer>
      <a href="#adelanto">Hojear gratis</a>
      <a class="btn btn-lime" data-buy="libro" href="#kit">Comprar pack · ${kit.price} ↗</a>
    </footer>
  </dialog>`;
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
        <a class="btn btn-lime" data-buy="libro" href="#kit">Comprar pack · ${kit.price} ↗</a>
      </div>
    </div>
  </section>`;
}

function dialogs() {
  return `<dialog id="ddl-dialog" aria-labelledby="ddl-title">
    <form method="dialog" class="ddl-close"><button aria-label="Cerrar" autofocus>×</button></form>
    <h2 id="ddl-title"></h2>
    <div data-view="intro" data-title="El método, con Peter" hidden>
      <span class="p-scene p-lago"><img class="p-back" loading="lazy" src="/assets/planos/lago.webp" alt=""><img class="p-actor" loading="lazy" src="/assets/planos/lago-peter.webp" alt="Peter cruza el lago en un libro abierto"></span>
      ${reading}
      <a class="btn btn-lime" data-buy="libro" href="#kit">Comprar pack · ${kit.price} ↗</a>
      <a class="text-link" href="#muestra">Probar el ejercicio</a>
    </div>
    <div data-view="cart" data-title="Tu pack digital" hidden>
      <p>Simulación de compra. No se piden datos ni se realiza ningún cargo.</p>
      <p><strong>Después de leer · Edición ampliada</strong></p>
      <ul class="ddl-order">${[contents[0], ...kit.training, ...contents.slice(1)].map(item => `<li>${esc(item.title)}</li>`).join("")}</ul>
      <button class="btn btn-lime" data-panel="offer">Simular compra · ${kit.price}</button>
    </div>
    <div data-view="offer" data-title="Tu pack en la simulación" hidden>
      <p>Compra simulada. Puedes acceder a la muestra y al laboratorio sin añadir nada más.</p>
      <a href="${sample}" class="text-link" download>${sampleLabel}</a>
      <h3>¿También lo quieres en papel?</h3>
      <p>Los módulos de la Academia ya están incluidos. Esta simulación añade el curso independiente <a href="${productUrl(course)}">${esc(course.title)}</a> y el libro en papel. El envío en papel aún no está disponible.</p>
      <button class="btn btn-lime" data-panel="extra">Simular ampliación · +${course.price}</button>
      <button class="text-link" data-panel="base">Seguir solo con mi pack</button>
    </div>
    ${["base", "extra"].map((id) => `<div data-view="${id}" data-title="Tu biblioteca" hidden>
      <p>${id === "base" ? "Pack digital" : "Pack, curso adicional y edición física"} · Total simulado de ${id === "base" ? kit.price : kit.bundlePrice}.</p>
      <p>No hay cobros, envíos ni inscripciones. En la demostración puedes usar el laboratorio y la muestra gratuita.</p>
      <a href="${kit.lab}" class="text-link">Probar el caso de Inés ↗</a>
      <a href="${kit.week}" class="btn">Empezar mi semana</a>
      <a href="${sample}" class="text-link" download>${sampleLabel}</a>
    </div>`).join("")}
  </dialog>`;
}

export function kitPage() {
  const url = productUrl(kit);
  const body = `${studio()}
  ${player()}
  <section id="incluido" aria-labelledby="box-heading" class="pack-unfold section-pad">
    <div class="pack-spread">
      <div class="pack-art" aria-hidden="true">
        <img loading="lazy" src="/assets/despues-de-leer/muestra-4.webp" alt="">
        <img loading="lazy" src="${kit.image}" alt="">
        <span>12 meses<em>Premium</em></span>
      </div>
      <div><p class="eyebrow">EL PACK DIGITAL · UN SOLO PAGO</p>
        <h2 id="box-heading">Un libro para empezar.<br><em>Un año para practicar.</em></h2>
        <p>Imagina que quieres explicarte mejor en una reunión. Así usarías el pack:</p>
        <ol>
          <li><b>Lee la historia de Inés</b><small>Libro ilustrado · 128 páginas</small><p>Descubre por qué nadie habla en su reunión. Elige una de las 12 situaciones del libro y hazla tuya.</p></li>
          <li><b>Ensaya una pregunta distinta</b><small>Academia de LectorLab · 30 días desde la compra</small><p>«¿Alguna duda?» se convierte en «Si tuviéramos que entregar hoy, ¿qué nos faltaría?». Practica con 7 módulos escritos y 21 ejercicios. <a href="/academia/#modulos">Ver el programa →</a></p></li>
          <li><b>Recuerda la idea sin mirar</b><small>LectorApp Premium · 12 meses desde la activación</small><p>Entrena atención, ritmo y memoria en la app. Prueba la pregunta en tu reunión y anota qué cambió.</p></li>
        </ol>
      </div>
    </div>
    <div class="pack-gifts">
      <div><small>REGALOS INCLUIDOS</small><h3>Para volver a la idea.</h3></div>
      <p><b>Cuaderno de 7 días</b>Rellénalo en pantalla o imprímelo.</p>
      <p><b>36 tarjetas</b>Gíralas en el navegador o impórtalas en Anki.</p>
      <p><b>12 lecturas + 12 retos</b>Llévalos a la app y al laboratorio.</p>
    </div>
    <div class="pack-decision"><a class="btn btn-lime" data-buy="libro" href="#kit">Quiero el pack · ${kit.price} ↗</a>
      ${contact("benefits", kit.price)}
      <p>Sin suscripción. Descarga los archivos en 30 días y consérvalos. <br>Las 23 videoclases se venden aparte.</p></div>
  </section>
  ${packPreview()}
  <section class="ddl-grid ddl-dark section-pad" id="kit">
    <div class="ddl-offer">
      <p class="eyebrow">DESPUÉS DE LEER · EL PACK</p>
      <h2>Del primer capítulo <em>a tu vida.</em></h2>
      <div class="ddl-books" aria-hidden="true">
      <img class="ddl-workbook" src="/assets/cuadernos/portada-alba.svg" width="368" height="544" alt="" loading="lazy">
      <img src="${kit.image}" alt="" width="660" height="990" loading="lazy">
      </div>
    </div>
    <div class="ddl-purchase">
      <h3>Qué recibes por ${kit.price}</h3>
      <ol class="ddl-pillars">
        ${pillars.map(({title,detail}, i) => `<li><span aria-hidden="true">0${i+1}</span><div><h4>${esc(title)}</h4><p>${esc(detail)}</p></div></li>`).join('')}
      </ol>
      <p class="ddl-bonus">Tus regalos: cuaderno de 7 días, 36 tarjetas interactivas, 12 lecturas y 12 propuestas de práctica. Descárgalos en 30 días y consérvalos.</p>
      <p class="ddl-price">${kit.price} <small>Pago único · Sin suscripción</small></p>
      <p class="ddl-bonus">Usa el mismo correo para pagar y entrar en LectorApp. Puedes crear tu cuenta después. El curso en vídeo es una oferta aparte.</p>
      ${checkoutBox("libro",kit.price)}
      ${contact("order", kit.price)}
      <div id="book-access" hidden>
        <p role="status"></p>
        <div class="packStart"><strong>Empieza aquí</strong><br>En «Hoy», añade <em>Después de leer</em> o elige otro libro. Abre «Una idea en 7 días» y guarda tu primera respuesta.</div>
        <a class="btn btn-lime" href="/academia/aula/#espacio" rel="noreferrer">Empezar mi semana →</a>
        <a class="btn btn-lime" href="https://lectorapp.space/cuenta" rel="noreferrer">Ir a mi cuenta de LectorApp ↗</a>
        <p><a class="text-link" href="/academia/#acceso">Ver mi ruta y mis accesos →</a></p>
      </div>
      <a class="ddl-try" href="#adelanto" data-browse>Leer 12 páginas gratis →</a>
      <button class="btn btn-lime" id="ddl-demo" data-panel="cart" hidden>Probar compra simulada</button>
    </div>
  </section>
  <details class="ddl-files ddl-dark section-pad">
    <summary>¿Qué archivos puedo descargar con el pack?</summary>
    <div class="ddl-contents">${packContents()}</div>
  </details>
  ${sampleViewer()}
  <details class="ddl-reader section-pad" id="capitulo">
    <summary>Capítulo 1 <em>El margen de las ocho</em></summary>
    <article>${firstChapter}
      <a href="#kit" class="btn btn-lime" data-buy="libro">Comprar pack · ${kit.price} ↗</a>
        <a href="${sample}" class="text-link" download>${sampleLabel}</a>
      <a class="text-link" href="${kit.week}">Empezar mi semana</a>
    </article>
  </details>
  ${exercise()}
  <section class="ddl-grid ddl-faq section-pad" id="preguntas">
    <div><p class="eyebrow">PREGUNTAS FRECUENTES</p><h2>Antes de <em>empezar</em></h2></div>
    <div>
      <details><summary>¿Cómo funciona el pasaporte?</summary><p>Elige un libro y consulta qué recordaste y qué aplicaste. Guarda una tarjeta como imagen o publica el logro con tu perfil en el Club. Los títulos y las notas quedan fuera de la tarjeta. <a href="/invita/">Prueba un reto con alguien →</a></p></details>
      <details><summary>¿Qué conservo al terminar los 30 días?</summary><p>El enlace de descarga y la Academia escrita duran 30 días desde la compra. Guarda el ZIP y exporta tus notas desde tu perfil antes de que termine el acceso. Los archivos descargados siguen siendo tuyos. Los 12 meses de Premium empiezan cuando lo activas.</p></details>
      <details><summary>¿Incluye las 23 clases en vídeo?</summary><p>El pack incluye la ruta escrita con prácticas y el espacio sincronizado. Las clases en vídeo pertenecen a <a href="${productUrl(course)}#ofertas">Leer con criterio y su edición completa</a>. El libro del pack es digital.</p></details>
      <details><summary>¿Y si un día no puedo leer?</summary><p>Retoma el paso que dejaste pendiente. El reto admite un paso por día y guarda tus respuestas por libro. Si faltas un día, conservas lo que llevas hecho.</p></details>
      <details><summary>¿Cómo activo los 12 meses de Premium?</summary><p>Tras el pago, entra en <a href="https://lectorapp.space/cuenta">tu cuenta de LectorApp</a> con el correo que usaste al comprar. Si aún no tienes cuenta, créala y verifica esa dirección. Pulsa «Activar mi Premium». El plazo empieza entonces y termina sin renovación automática. Si ya tienes Premium, el beneficio te espera hasta que termine tu acceso actual. Abre la <a href="/academia/">Academia de Lectura</a> para empezar los módulos escritos. Los 30 días de Academia cuentan desde la compra, aunque actives Premium más tarde.</p></details>
      <details><summary>¿Qué voy a practicar en la Academia?</summary><p>En los módulos escritos aprenderás a adaptar el ritmo al texto. Por ejemplo, pasa rápido por una escena conocida, frena en la idea clave, cierra el libro y explícasela a alguien sin releerla. Luego puedes entrenar con los retos de LectorApp.</p></details>
      <details><summary>¿Necesito estar leyendo un libro?</summary><p>Puedes trabajar con los ejemplos del propio libro o elegir ese libro que tienes a medias.</p></details>
      <details><summary>¿Cuánto tiempo me llevará?</summary><p>Reserva unos diez minutos al día para el cuaderno. La lectura va a tu ritmo. Algunas pruebas se hacen fuera de ese tiempo, por ejemplo, en una reunión.</p></details>
      <details><summary>¿Puedo usar el libro sin conexión?</summary><p>Sí. Una vez descargados, puedes usar el libro, el cuaderno y las tarjetas sin conexión. El acceso a <a href="/#lectorapp">LectorApp Premium</a> y los módulos escritos de la Academia son la parte online del pack. En el <a href="${kit.lab}">laboratorio de lectura</a> puedes practicar gratis el primer caso y abrir cualquiera de los 12 TXT del pack. En la web, el archivo JSON se importa en <a href="/laboratorio/mesa/">Mi laboratorio</a>.</p></details>

      <details><summary>¿Es el mismo pack de cuadernos de la tienda?</summary><p>Este pack empieza por un libro original de LectorLab y propone una semana de práctica. <a href="${productUrl(notebooks)}">${notebooks.title}</a> incluye dos cuadernos independientes para trabajar con tus propios libros.</p></details>
      <details><summary>¿Qué puedo usar hoy?</summary><p>Puedes <a href="#adelanto">hojear 12 páginas</a> sin registrarte, <a href="#muestra">hacer la prueba de un minuto</a> o <a href="/#lectorapp">explorar los cinco mundos</a> de LectorApp.</p></details>
    </div>
  </section>
  <section class="ddl-end section-pad"><h2>¿Qué idea quieres <em>poner a prueba?</em></h2>
    <div class="ddl-sample-links">
      <a class="btn btn-lime" data-buy="libro" href="#kit">Comprar pack · ${kit.price} ↗</a>
      <a class="text-link" href="${kit.week}">Empezar siete días gratis en el laboratorio</a>
    </div>
  </section>`;
  return { path: url.slice(1) + "index.html", html: layout({
    title: `Después de leer · Pack de lectura activa por ${kit.price} — LectorLab`, description: kit.short,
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
  <p>¿Qué dato podría obligarte a cambiar de pregunta?</p>
  <h2>Lo que el rojo dejaba fuera</h2>
  <img src="/assets/despues-de-leer/florence.webp" alt="Ilustración de Florence Nightingale junto a su diagrama" loading="lazy">
  <p><strong>Florence Nightingale · 1858</strong></p>
  <p>En una historia de guerra, las heridas suelen ocupar el primer plano. En una célebre lámina de Florence Nightingale cabían en una zona roja que, en algunos meses, resultaba minúscula junto a la azul.</p>
  <p>La enfermera presentó dos diagramas. Uno recorría los meses de abril de 1854 a marzo de 1855. El otro empezaba en abril de 1855. Cada sector correspondía a un mes. El área azul representaba la mortalidad por enfermedades consideradas prevenibles. El negro agrupaba otras causas.</p>
  <p>Prueba a imaginar la misma página con una sola cifra en el centro. Sabrías cuánto se había perdido y seguirías sin saber dónde buscar una oportunidad de evitar la siguiente pérdida.</p>
  <h2>El valor de una pregunta</h2>
  <p>La pregunta que mejor aprovecha una hora de lectura suele poder arruinarte un plan. Si ninguna respuesta cambiaría tu decisión, quizá estés buscando permiso para hacer lo que ya te apetecía.</p>
  <p>Imagina que diriges el taller de Inés. Si el atasco está en la puerta, desmontarás el decorado. Si falta personal, llamarás a otra persona. Esa pequeña bifurcación da a tu lectura un trabajo concreto. Busca qué observación permite elegir entre las dos explicaciones.</p>
  <p>Hay preguntas que se vuelven importantes justo cuando desaparecen las categorías. ¿Y si nadie ha comprobado el tamaño de la puerta porque todos creían que era responsabilidad de otro? Deja una casilla para una causa que aún no sabes nombrar. En el gráfico de Nightingale, distinguir las causas resultaba informativo. Atribuir el cambio entre años a una única intervención exigiría más pruebas.</p>
  <h2>Dirección de equipos · Las llaves de la sala</h2>
  <p>Una academia quiere comprar otro proyector porque las clases empiezan tarde. De diez retrasos, seis coinciden con la espera de una llave, tres con el ordenador y uno sigue sin explicación. Probar una segunda llave durante una semana cuesta menos que comprar el aparato. Falta ver si los retrasos bajan.</p>
  <p>¿Qué dato cambiaría la decisión que tengo delante?</p>
  <p>Escribe dos causas posibles y una acción distinta para cada una. Busca en tu lectura una pregunta que permita separarlas.</p>
  <p>Momento sugerido · Antes de aprobar la siguiente compra o cambio de proceso.</p>
  <h2>Caso para resolver</h2>
  <p>Un curso tiene muchas bajas. Alguien propone grabar clases más cortas. ¿Qué averiguarías antes de encargar la grabación?</p>
  <h2>Solución orientativa</h2>
  <p>Distinguiría las bajas anteriores a la primera clase de las que llegan a mitad de una sesión. Si casi nadie consigue abrir el curso, probaría primero el acceso. La duración sigue siendo una hipótesis para el segundo grupo.</p>
  <h2>La pregunta que llegó tarde</h2>
  <p>El lunes siguiente, Inés pregunta si hay algún problema con el escenario. Nadie levanta la mano. Mientras recogen, Raúl se acerca. «Tiene que venir alguien con una furgoneta». A Inés le entran ganas de preguntarle por qué no lo ha dicho antes. Se contiene. Recuerda que él ya había avisado dos veces por correo.</p>
  <p>¿Qué preguntarías para descubrir qué ha fallado sin convertir la reunión en un juicio?</p>
  <a class="text-link" href="${kit.lab}">Resolver en el laboratorio ↗</a>
  <details><summary>Comparar con una respuesta</summary><p>«Raúl, ¿en qué momento necesitabas una respuesta y qué hicimos con tu aviso?». Si el mensaje llegó a tiempo, pedirle que avise antes gastará otro lunes. Quizá bastaba con decidir quién debía confirmar la entrega.</p><p>En tu próxima reunión apunta un aviso, una persona que responderá y una hora. Al terminar comprueba si ambos habéis anotado lo mismo.</p></details>
  <h2>La puerta de atrás</h2>
  <p>Raúl llega a las seis con la furgoneta. La puerta de carga sigue cerrada. Desde la calle puede oír al pianista ensayando una y otra vez los mismos cuatro compases. Llama a Inés. Ella contesta al primer tono. «Pero si te dije que sí».</p><p>Habían resuelto el transporte. Ninguno de los dos había pensado en la puerta. En el libro de Inés hay un párrafo sobre escuchar mejor. Tiene tres líneas subrayadas. A las seis y cinco le interesa una sola cosa. ¿Qué tendría que haber preguntado el lunes para descubrir que a esa hora el conserje ya se habría ido?</p><p>Raúl se ríe cuando se lo cuenta. «Si me hubieras pedido que te explicara cómo iba a meter el piano, nos habríamos dado cuenta al llegar al primer escalón».</p>
  <h3>Haz avanzar la escena</h3><p>«Tenemos transporte» da por terminada una tarea. «Llegas, aparcas, ¿y luego?» permite que aparezca la siguiente. Sigue el recorrido hasta encontrar algo que aún nadie pueda hacer.</p><p>Piensa en un plan ya aprobado. Cuéntalo desde la acera, con las manos ocupadas. ¿En qué momento necesitas ayuda?</p>
  <p>Fuentes de la historia de Nightingale · <a href="https://www.ncbi.nlm.nih.gov/nlmcatalog/101598842">National Library of Medicine</a> y <a href="https://commons.wikimedia.org/wiki/File:Nightingale-mortality.jpg">lámina original</a>.</p>`;
