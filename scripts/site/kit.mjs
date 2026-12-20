import { course, kit, notebooks, productUrl } from "../../src/data/catalog.js";
import { esc, layout } from "./ui.mjs";

const { sample, contents, samplePages } = kit;
const sampleLabel = `Descargar muestra · PDF de ${samplePages.length} páginas`;

function packContents() {
  return contents.map(({ title, format, detail }, index) => `
    <details${index === 0 ? " open" : ""}>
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
      <p>Lee su historia, descubre qué hizo visible Florence Nightingale con un gráfico y prueba el método con un caso de trabajo.</p>
      <div class="ddl-sample-links">
        <a href="${sample}" class="btn" download>Descargar muestra gratis <span aria-hidden="true">↓</span></a>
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
  <p>En las 128 páginas de <em>Después de leer</em> encontrarás doce retos como este. Por ${kit.price}, el pack incluye el cuaderno de siete días, 36 tarjetas interactivas, lecturas para LectorApp y archivos para Mi laboratorio y Anki.</p>`;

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
        <a class="text-link" href="#kit">Ver el pack · ${kit.price}</a>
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
    <div data-view="cart" data-title="Tu pack digital" hidden>
      <p>Simulación de compra. No se piden datos ni se realiza ningún cargo.</p>
      <p><strong>Después de leer · Edición ampliada</strong></p>
      <ul class="ddl-order">${contents.map(item => `<li>${esc(item.title)}</li>`).join("")}</ul>
      <button class="btn btn-lime" data-panel="offer">Simular compra · ${kit.price}</button>
    </div>
    <div data-view="offer" data-title="Tu pack en la simulación" hidden>
      <p>Compra simulada. Puedes acceder a la muestra y al laboratorio sin añadir nada más.</p>
      <a href="${sample}" class="text-link" download>${sampleLabel}</a>
      <h3>¿Te gustaría practicar con guía?</h3>
      <p>Amplía tu pack con la formación audiovisual <a href="${productUrl(course)}">${esc(course.title)}</a> y el libro en papel. Ambos están en preparación.</p>
      <button class="btn btn-lime" data-panel="extra">Simular ampliación · +${course.price}</button>
      <button class="text-link" data-panel="base">Seguir solo con mi pack</button>
    </div>
    ${["base", "extra"].map((id) => `<div data-view="${id}" data-title="Tu biblioteca" hidden>
      <p>${id === "base" ? "Pack digital" : "Pack, formación y edición física"} · Total simulado de ${id === "base" ? kit.price : kit.bundlePrice}.</p>
      <p>No hay cobros, envíos ni inscripciones. En la demostración puedes usar el laboratorio y la muestra gratuita.</p>
      <a href="${kit.lab}" class="text-link">Probar el caso de Inés ↗</a>
      <a href="${kit.week}" class="btn">Empezar mi semana</a>
      <a href="${sample}" class="text-link" download>${sampleLabel}</a>
    </div>`).join("")}
  </dialog>`;
}

export function kitPage() {
  const url = productUrl(kit);
  const body = `<section class="ddl-hero section-pad">
    <div class="ddl-intro">
      <nav class="crumbs" aria-label="Migas"><a href="/">Inicio</a><span>/</span><a href="/tienda/">Tienda</a><span>/</span><span aria-current="page">Después de leer</span></nav>
      <p class="eyebrow">DESPUÉS DE LEER · EDICIÓN DE LABORATORIO</p>
      <h1>Que se note<br><em>lo que lees.</em></h1>
      <p>Elige una idea, recuérdala sin mirar y pruébala en tu próxima reunión o conversación. Empieza con un libro ilustrado de 128 páginas y 36 tarjetas de práctica.</p>
    </div>
    ${player()}
    <div class="ddl-actions">
      <a class="btn btn-lime" href="#adelanto">Leer la muestra gratis <span aria-hidden="true">↓</span></a>
      <a class="text-link" href="#kit">Ver el pack · ${kit.price}</a>
      <p class="ddl-small">${samplePages.length} páginas sin registro · <a href="${sample}" download>Descargar PDF</a></p>
    </div>
  </section>
  <section class="ddl-grid ddl-dark section-pad" id="kit">
    <div class="ddl-books" aria-hidden="true">
      <div class="ddl-workbook">lectorlab ✳<strong>Cuaderno<br>de práctica</strong><em>Siete días</em></div>
      <img src="${kit.image}" alt="" width="660" height="990" loading="lazy">
    </div>
    <div>
      <p class="eyebrow">PACK DIGITAL · PAGO ÚNICO DE ${kit.price}</p>
      <h2>Después <em>de leer</em></h2>
      <p>Un libro para entender el método, un cuaderno para probarlo esta semana y recursos para seguir practicando a tu ritmo.</p>
      <div class="ddl-contents">${packContents()}</div>
      <p class="ddl-price">${kit.price} <small>Pack completo · Sin suscripción</small></p>
      <div id="ddl-pay">
        <p id="ddl-status" role="status">Venta aún no abierta</p>
        <button type="button" class="btn btn-lime" id="ddl-buy" hidden>Comprar por ${kit.price} ↗</button>
        <a class="btn btn-lime" id="ddl-download" download hidden>Descargar mi pack ↓</a>
        <button type="button" class="btn btn-lime" id="ddl-retry" hidden>Comprobar de nuevo</button>
      </div>
      <button class="btn btn-lime" id="ddl-demo" data-panel="cart" hidden>Probar compra simulada</button>
    </div>
  </section>
  ${sampleViewer()}
  <details class="ddl-reader section-pad" id="capitulo">
    <summary>Capítulo 1 <em>El margen de las ocho</em></summary>
    <article>${firstChapter}
      <a href="${sample}" class="btn" download>${sampleLabel}</a>
      <a class="text-link" href="${kit.week}">Empezar mi semana</a>
    </article>
  </details>
  ${exercise()}
  <section class="ddl-grid ddl-faq section-pad" id="preguntas">
    <div><p class="eyebrow">PREGUNTAS FRECUENTES</p><h2>Antes de <em>empezar</em></h2></div>
    <div>
      <details><summary>¿Necesito estar leyendo un libro?</summary><p>Puedes trabajar con los ejemplos del propio libro o elegir ese libro que tienes a medias.</p></details>
      <details><summary>¿Cuánto tiempo me llevará?</summary><p>Reserva unos diez minutos al día para el cuaderno. La lectura va a tu ritmo. Algunas pruebas se hacen fuera de ese tiempo, por ejemplo, en una reunión.</p></details>
      <details><summary>¿Necesito LectorApp para practicar?</summary><p>El libro, el cuaderno y las tarjetas funcionan sin cuenta. Las tarjetas se abren en el navegador incluso sin conexión. En <a href="/#lectorapp">LectorApp</a> entrenas memoria, atención y ritmo. En el <a href="${kit.lab}">laboratorio de lectura</a> puedes practicar gratis el primer caso y abrir cualquiera de los 12 TXT del pack. En la web, el archivo JSON se importa en <a href="/laboratorio/mesa/">Mi laboratorio</a>.</p></details>
      <details><summary>¿Qué incluye el precio de ${kit.price}?</summary><p>Todo el pack digital en un solo pago. La formación audiovisual y el libro físico serán una ampliación opcional. Puedes <a href="#muestra">probar un ejercicio gratis</a> antes de decidir.</p></details>
      <details><summary>¿Es el mismo pack de cuadernos de la tienda?</summary><p>Este pack empieza por un libro original de LectorLab y propone una semana de práctica. <a href="${productUrl(notebooks)}">${notebooks.title}</a> incluye dos cuadernos independientes para trabajar con tus propios libros.</p></details>
      <details><summary>¿Qué puedo usar hoy?</summary><p>El primer capítulo, el ejercicio y el laboratorio son gratuitos. Consulta la disponibilidad del <a href="#kit">pack digital</a> en esta página. La formación y el libro impreso aún no están a la venta.</p></details>
    </div>
  </section>
  <section class="ddl-end section-pad"><h2>Una idea. <em>Esta semana.</em></h2>
    <div class="ddl-sample-links">
      <a class="btn" href="#kit">Ver el pack · ${kit.price} <span aria-hidden="true">↑</span></a>
      <a class="text-link" href="${kit.week}">Empezar siete días gratis en el laboratorio</a>
    </div>
  </section>`;
  return { path: url.slice(1) + "index.html", html: layout({
    title: `Después de leer · 128 páginas y pack digital por ${kit.price} — LectorLab`, description: kit.short,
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
