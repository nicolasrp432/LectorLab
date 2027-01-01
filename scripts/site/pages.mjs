import { invitePage } from './invite.mjs';
import { academy } from "./academy.mjs";
import { skillPage, skillMap } from "./skill-worlds.mjs";
import { passport } from "./passport.mjs";
import { trios } from "./trios.mjs";
import { cabinet } from "./cabinet.mjs";
import { library, jacket } from './library.mjs';
import { readingLab } from "./reading-lab.mjs";
import { labPlatform } from "./lab-platform.mjs";
import { samples } from "../../src/data/lab-scenes.js";
import { kitPage } from "./kit.mjs";
import { home } from "./home.mjs";
/**
 * Plantillas de página. Cada función devuelve { path, html }.
 * `path` es el archivo de salida relativo a la raíz del proyecto.
 */
import { skills, course, complete, courseOpen, notebooks, kit, books, gadgets, productUrl, getProduct, getSkill, isAffiliate } from "../../src/data/catalog.js";
import { checkoutBox, esc, layout, courseBox, productCard, notebookBox } from "./ui.mjs";

const affiliateNote = () =>
  isAffiliate()
    ? "Algunos enlaces son de afiliado: si compras, LectorLab puede recibir una comisión sin coste extra para ti. Las cubiertas ilustradas por LectorLab pueden diferir de la edición en venta."
    : "Los enlaces llevan a tiendas externas. Las cubiertas ilustradas por LectorLab pueden diferir de la edición en venta.";
const priceLabel = () => course.price || "Precio por anunciar";
const courseCta = (id = "course-cta") =>
  !courseOpen ? `<a class="btn btn-lime" id="${id}" href="/tienda/curso-lectura-rapida/#temario">Ver el temario <span aria-hidden="true">↗</span></a>` :
  `<a class="btn btn-lime" id="${id}" data-buy="curso" href="/tienda/curso-lectura-rapida/#kit">Comprar el curso · ${esc(course.price)} <span aria-hidden="true">↗</span></a>`;

/** Las dos formas de comprar el curso y el pack, con lo que incluye cada una. */
function offers(current) {
  const row = (label, values) => `<tr><th scope="row">${label}</th>${values.map((v) => `<td>${v === true ? '<span aria-hidden="true">✓</span><span class="visually-hidden">Incluido</span>' : v || '<span aria-hidden="true">—</span><span class="visually-hidden">No incluido</span>'}</td>`).join("")}</tr>`;
  const head = [[kit, "libro"], [course, "curso"], [complete, "completo"]]
    .map(([item, kind]) => `<th scope="col"${kind === current ? ' class="is-current"' : ""}>${item === complete ? "Completo" : esc(item.title)}<strong>${esc(item.price)}</strong></th>`).join("");
  return `<section class="course-offers section-pad" id="ofertas">
        <div class="section-heading"><h2>Elige qué<br /><em>te llevas.</em></h2><p>Son tres opciones de pago único.${courseOpen ? "" : " El pack ya está a la venta. El curso y la oferta completa abrirán próximamente."} LectorApp Premium también se podrá contratar aparte, dentro de <a href="https://lectorapp.space/premium">LectorApp</a>.</p></div>
        <p class="offer-hint">Desliza la tabla para comparar las tres opciones →</p><div class="offers-scroll" role="region" aria-label="Comparación de ofertas" tabindex="0"><table class="offers-table">
          <thead><tr><td></td>${head}</tr></thead>
          <tbody>
            ${row("23 clases en vídeo", ["30 días desde la compra", "Sin caducidad", "Sin caducidad"])}
            ${row("Ruta escrita y ejercicios", ["30 días desde la compra", "Sin caducidad", "Sin caducidad"])}
            ${row("Biblioteca, reloj, repasos, pasaporte y Club", ["30 días", true, true])}
            ${row("Reto «Una idea en 7 días»", [true, true, true])}
            ${row("Libro, cuaderno y 36 tarjetas", [true, "", true])}
            ${row("LectorApp Premium", ["12 meses", "", "12 meses"])}
          </tbody>
          <tfoot><tr><td></td>
            <td><a class="text-link" href="${productUrl(kit)}">Pack disponible →</a></td>
            <td>${current === "curso" ? (courseOpen ? '<a class="text-link" href="#kit">Comprar</a>' : "Próximamente") : `<a class="text-link" href="${productUrl(course)}">Ver el curso</a>`}</td>
            <td>${current === "completo" ? (courseOpen ? '<a class="text-link" href="#kit">Comprar</a>' : "Próximamente") : `<a class="text-link" href="${productUrl(complete)}">Ver la oferta</a>`}</td>
          </tr></tfoot></table></div>
      </section>`;
}

function buyPanel(item, kind, copy) {
  return `<section class="course-buy section-pad" id="kit">
        <div><p class="eyebrow">PAGO ÚNICO</p><h2>${esc(item.price)}</h2><p>${esc(copy)}</p></div>
        <div class="course-pay">${checkoutBox(kind, item.price)}
          ${kind === "completo" ? `<div id="book-access" hidden><p role="status"></p><a class="btn btn-lime" href="https://lectorapp.space/cuenta" rel="noreferrer">Ir a mi cuenta de LectorApp ↗</a></div>` : ""}</div>
      </section>`;
}

/* ================================================================== */
/* HABILIDADES                                                         */
/* ================================================================== */
function skillsHub() {
  const body = `${library()}
      ${skillMap()}
      ${courseBand()}`;
  return {
    path: "habilidades/index.html",
    html: layout({
      title: "La biblioteca de Peter — LectorLab",
      description: "Hablar en público, vender, negociar, dinero, foco o pensamiento científico: libros recomendados y ejercicios para aprender cualquier habilidad leyendo.",
      path: "/habilidades/",
      entry: "/src/library.js",
      active: "skills",
      page: "skills",
      body,
    }),
  };
}

function courseBand() {
  return `<section class="course-band section-pad">
        <div>
          <p class="eyebrow">LA LLAVE MAESTRA</p>
          <h2>¿Quieres leer estos libros<br /><em>con intención y criterio?</em></h2>
        </div>
        <div class="course-band-actions">
          <p>${esc(course.short)}</p>
          <a class="btn btn-lime" href="/tienda/curso-lectura-rapida/">Conoce el curso <span aria-hidden="true">↗</span></a>
        </div>
      </section>`;
}

/* ================================================================== */
/* HABILIDAD · DETALLE                                                 */
/* ================================================================== */
function shelfCard(id) {
  const item = getProduct(id);
  return productCard(item, {artwork: item.image ? null : jacket(item)});
}

/* ================================================================== */
/* TIENDA                                                              */
/* ================================================================== */
function shop() {
  const items = [kit, notebooks, ...books, ...gadgets];
  const typeFilters = [
    ["all", "Todo"],
    ["kit", "Pack digital"],
    ["course", "Cursos"],
    ["notebook", "Cuadernos"],
    ["book", "Libros"],
    ["gadget", "Accesorios"],
  ]
    .map(([v, l], i) => `<button type="button" class="filter-btn" data-filter-type="${v}" aria-pressed="${i === 0}">${l}</button>`)
    .join("");
  const skillOptions = skills.map((s) => `<option value="${s.slug}">${esc(s.name)}</option>`).join("");
  const body = `
      ${cabinet()}
      ${trios()}
      <section class="shop-pack section-pad"><div><p class="eyebrow">PACK DIGITAL · DISPONIBLE HOY</p><h2>Después de leer</h2><p>${esc(kit.short)}</p></div><a class="btn btn-lime" href="${productUrl(kit)}">Ver el pack · ${kit.price} →</a></section>
      <section class="shop-catalog section-pad" id="catalogo" aria-labelledby="catalog-title">
        <div class="cab-intro"><div><p class="eyebrow">LA SELECCIÓN DE PETER</p><h2 id="catalog-title">El catálogo</h2></div>
          <p>En los libros y accesorios externos, el vendedor se encarga del cobro y la entrega. Comprueba el modelo, el precio y los gastos de envío en su web.</p></div>
        <div class="filter-bar" role="search" aria-label="Filtrar productos">
          <div class="filter-group" role="group" aria-label="Tipo de producto">${typeFilters}</div>
          <label class="filter-select" id="accessory-filter" hidden><span>Uso</span>
            <select id="accessory-use"><option value="all">Todos los usos</option><option value="noche">Leer de noche</option><option value="mesa">En el escritorio</option><option value="estudio">Estudiar un texto</option></select>
          </label>
          <label class="filter-select"><span>Habilidad</span>
            <select id="filter-skill"><option value="all">Todas</option>${skillOptions}</select>
          </label>
          <label class="cab-search"><span class="visually-hidden">Buscar por título, autor o tienda</span><input id="cab-query" type="search" placeholder="Título, autor o tienda" maxlength="80"></label>
          <p class="filter-count" id="filter-count" role="status" aria-live="polite">${items.length + 1} productos</p>
        </div>
      <section class="shop-featured" aria-labelledby="featured-title">
        <article class="featured-course" data-type="course" data-skills="leer-mejor">
          <div class="featured-media">${courseBox()}</div>
          <div class="featured-copy">
            <p class="eyebrow">${esc(course.kicker)} · PRODUCTO PROPIO</p>
            <h2 id="featured-title">${esc(course.title)}</h2>
            <p>${esc(course.short)}</p>
            <div class="price"><strong>${esc(priceLabel())}</strong><p>${courseOpen ? "Pago único." : "Pago único. Venta aún no abierta."} Con libro y LectorApp Premium, ${esc(complete.price)}.</p></div>
            <a class="btn" href="/tienda/curso-lectura-rapida/">Ver el curso <span aria-hidden="true">↗</span></a> <a class="text-link" href="${productUrl(complete)}">Ver la oferta completa</a>
          </div>
        </article>
      </section>

        <div class="product-grid" id="product-grid">${items.map(p=>productCard(p, {
          artwork: p.type==='book' && !p.image ? jacket(p) : null,
        })).join("")}</div>
        <p class="filter-empty" id="filter-empty" hidden>No hay productos con esos filtros todavía. <button type="button" class="text-link" id="filter-reset">Ver todo</button></p>
        <p class="fine shop-disclaimer">${esc(affiliateNote())} <a href="/afiliados/">Más información</a>.</p>
      </section>`;
  return {
    path: "tienda/index.html",
    html: layout({
      title: "El gabinete de Peter — Tienda | LectorLab",
      description: "Descubre Después de leer, los cuadernos de LectorLab, el curso y una selección de libros y accesorios de lectura.",
      path: "/tienda/",
      entry: "/src/cabinet.js",
      active: "shop",
      page: "shop",
      body,
    }),
  };
}

/* ================================================================== */
/* CURSO                                                               */
/* ================================================================== */
function coursePage() {
  const related = getSkill("leer-mejor").books.map(shelfCard).join("");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.short,
    provider: { "@type": "Organization", name: "LectorLab" },
    inLanguage: "es",
  };
  const body = `
      <section class="page-hero course-hero section-pad">
        <nav class="crumbs" aria-label="Migas"><a href="/">Inicio</a><span>/</span><a href="/tienda/">Tienda</a><span>/</span><span aria-current="page">Curso</span></nav>
        <div class="page-hero-grid">
          <div>
            <p class="eyebrow">${esc(course.kicker)} · LA LLAVE MAESTRA</p>
            <h1 class="page-title">Leer con<br /><em>criterio.</em></h1>
            <p class="page-lead">23 vídeos para elegir qué leer despacio y qué saltarte. Practica con tu libro y comprueba el día 28 qué recuerdas sin mirar.</p>
            <ul class="check-list">${course.promises.map((p, i) => `<li><span>0${i + 1}</span> ${esc(p)}</li>`).join("")}</ul>
            <div class="price"><strong>${esc(priceLabel())}</strong><p>${courseOpen ? "Pago único. Acceso a las clases sin caducidad." : "Pago único, con acceso sin caducidad. Venta aún no abierta."}</p></div>
            <div class="hero-actions">${courseCta()}<a class="text-link" href="${productUrl(kit)}">Empezar hoy con el pack de ${kit.price} →</a></div>
          </div>
          <div class="course-viewer-wrap">
            <div class="course-scene course-scene--large" id="course-scene" aria-hidden="true">${courseBox()}</div>
            <p class="viewer-hint" aria-hidden="true">Arrastra para girar · representación digital del curso</p>
          </div>
        </div>
      </section>

      <section class="syllabus section-pad" id="temario">
        <div class="section-top"><p class="eyebrow">TEMARIO · 23 CLASES EN VÍDEO</p><span class="section-index">[ ${course.modules.length} MÓDULOS · ${course.modules.flatMap((m) => m[2]).length} PRÁCTICAS ]</span></div>
        <div class="section-heading"><h2>Lo que vas<br /><em>a entrenar.</em></h2><p>Una apertura, 21 clases prácticas y un control el día 28. Peter resuelve un caso y tú lo pruebas con tu libro.</p></div>
        <div class="course-opening">
          <p class="eyebrow">CLASE DE APERTURA · ANTES DEL DÍA 1</p>
          <h3>${esc(course.opening.title)}</h3>
          <p>${esc(course.opening.text)}</p>
        </div>
        <ol class="module-list course-modules">${course.modules
          .map(([t, d, lessons], i) => `<li class="module"><span class="module-num">${String(i + 1).padStart(2, "0")}</span><h3>${esc(t)}</h3><p>${esc(d)}</p>
            <ol class="lesson-list" start="${i * 3 + 1}">${lessons.map((l) => `<li>${esc(l)}</li>`).join("")}</ol></li>`)
          .join("")}
          <li class="module course-check"><span class="module-num">28</span><h3>El control del día 28</h3><p>Una semana después cierras el cuaderno y reconstruyes lo que recuerdas. Sin pistas, en diez minutos.</p></li></ol>
      </section>

      ${offers("curso")}
      ${buyPanel(course, "curso", "El curso en vídeo y la Academia de LectorLab. Recibirás un enlace privado en tu correo.")}

      <section class="honesty section-pad">
        <div class="honesty-card">
          <p class="eyebrow">EL RITMO DE CADA LIBRO</p>
          <h2>¿Cuándo conviene<br><em>frenar?</em></h2>
          <p>${esc(course.limits)}</p>
        </div>
        <figure class="peter-quote peter-quote--large">
          <img src="/assets/peter-reading-cutout.webp" alt="" width="850" height="1062" loading="lazy" />
          <blockquote>«${esc(course.peterNote)}»</blockquote>
          <figcaption>— Peter</figcaption>
        </figure>
      </section>

      <section class="course-faq section-pad" aria-labelledby="course-faq-title">
        <div class="section-heading"><h2 id="course-faq-title">Antes de<br /><em>empezar.</em></h2></div>
        <div class="notebook-details">${course.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
      </section>

      <section class="shelf-section section-pad">
        <div class="section-heading"><h2>Para practicar<br /><em>lo aprendido.</em></h2><p>Tres libros sobre cómo leer y aprender. Buenos compañeros del curso.</p></div>
        <div class="product-grid">${related}</div>
        <p class="fine shop-disclaimer">${esc(affiliateNote())}</p>
      </section>`;
  return {
    path: "tienda/curso-lectura-rapida/index.html",
    html: layout({
      title: "Leer con criterio — Curso de lectura en vídeo | LectorLab",
      description: "Curso de 23 vídeos con Peter. Una apertura, 21 clases prácticas en siete módulos y un control el día 28.",
      path: "/tienda/curso-lectura-rapida/",
      entry: "/src/site.js",
      active: "course",
      page: "course",
      extraHead: `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
      body,
    }),
  };
}

function completePage() {
  const body = `
      <section class="page-hero course-hero section-pad">
        <nav class="crumbs" aria-label="Migas"><a href="/">Inicio</a><span>/</span><a href="/tienda/">Tienda</a><span>/</span><span aria-current="page">Oferta completa</span></nav>
        <div class="page-hero-grid">
          <div>
            <p class="eyebrow">TODO EN UN PAGO</p>
            <h1 class="page-title">Leer con criterio,<br /><em>completo.</em></h1>
            <p class="page-lead">${esc(complete.short)}</p>
            <div class="price"><strong>${esc(complete.price)}</strong><p>${courseOpen ? "Pago único, sin renovación automática." : "Pago único, sin renovación automática. Venta aún no abierta."}</p></div>
            <div class="hero-actions">${courseOpen ? `<a class="btn btn-lime" data-buy="completo" href="#kit">Comprar · ${esc(complete.price)} <span aria-hidden="true">↗</span></a>` : '<a class="btn btn-lime" href="#incluye">Ver lo que incluye <span aria-hidden="true">↓</span></a>'}<a class="text-link" href="${productUrl(course)}#temario">Ver el temario →</a></div>
            <p><a class="text-link" href="${productUrl(kit)}">Disponible hoy · Pack con 30 días de vídeos por ${kit.price} →</a></p>
          </div>
          <div class="course-viewer-wrap">${courseBox()}</div>
        </div>
      </section>
      <section class="syllabus section-pad" id="incluye">
        <div class="section-heading"><h2>Lo que<br /><em>incluye.</em></h2></div>
        <ol class="module-list course-modules">${complete.includes.map(([t, d], i) => `<li class="module"><span class="module-num">0${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("")}</ol>
      </section>
      ${offers("completo")}
      ${buyPanel(complete, "completo", "Recibirás un enlace privado en tu correo para ver las clases, descargar el libro y activar tus 12 meses de Premium.")}`;
  return {
    path: "tienda/leer-con-criterio-completo/index.html",
    html: layout({
      title: "Leer con criterio · Completo — Curso, libro y LectorApp | LectorLab",
      description: complete.short,
      path: "/tienda/leer-con-criterio-completo/",
      entry: "/src/site.js",
      active: "course",
      page: "course",
      body,
    }),
  };
}

/* ================================================================== */
/* LABORATORIO (cuaderno gratuito, lógica en src/notebook.js)          */
/* ================================================================== */
function lab() {
  const body = `
      <section class="page-hero section-pad">
        <nav class="crumbs" aria-label="Migas"><a href="/">Inicio</a><span>/</span><span aria-current="page">Laboratorio</span></nav>
        <div class="page-hero-grid">
          <div>
            <p class="eyebrow">GRATIS · SIN REGISTRO</p>
            <h1 class="page-title">El laboratorio.<br /><em>De la idea a la acción.</em></h1>
          </div>
          <div><p class="page-lead">¿Qué le preguntarías a Raúl antes de culparle del retraso? Lee el caso de Inés y llévate una pregunta para tu próxima reunión.</p><a class="btn btn-lime" href="${kit.lab}">Probar Después de leer ↗</a></div>
        </div>
      </section>
      <section class="quick-lab section-pad" id="quick-lab" aria-label="Tu primera prueba">
        <div class="quick-grid">
          <div class="quick-intro"><p class="eyebrow">TU PRIMERA VICTORIA · UNOS 3 MINUTOS</p><h2>Una idea.<br /><em>Un pequeño cambio.</em></h2><img src="/assets/peter-reading-cutout.webp" alt="Peter lee contigo" width="850" height="1062" /><p>Peter te acompaña: lee una escena, cierra el texto y decide qué merece una prueba en tu vida.</p><p class="fine">Escenas originales de LectorLab. No son extractos de libros ni pruebas de capacidad.</p><p><a class="btn" href="/laboratorio/mesa/">Entrar a mi laboratorio ↗</a></p><p class="fine">¿Ya conoces el método? Trabaja directamente con tus propios libros.</p><a class="text-link" href="${productUrl(kit)}">Leer una muestra de Después de leer</a></div>
          <div class="quick-card"><noscript><p>Activa JavaScript para usar la prueba guiada. También puedes leer la escena y responder en papel: ¿qué recuerdas?, ¿qué matizarías?, ¿qué probarás y cuándo?</p></noscript><p id="quick-progress" class="eyebrow" tabindex="-1"></p>
            <div data-step="0"><label for="quick-route">¿Qué te gustaría practicar?</label><select id="quick-route"><option value="comunicar">Comunicarme mejor</option><option value="habitos">Volver a leer</option><option value="foco">Cuidar mi atención</option></select><h3 id="quick-title">${esc(samples.comunicar.title)}</h3><p id="quick-text">${esc(samples.comunicar.text)}</p></div>
            <div data-step="1" hidden><h3>¿Qué te has llevado?</h3><p id="quick-question"></p><label for="quick-recall">Recuerda sin mirar. Una frase basta.</label><textarea id="quick-recall" rows="3" maxlength="6000"></textarea><details id="quick-feedback"><summary>Ahora contrasta con la escena</summary><p id="quick-answer"></p><p class="fine">Es una respuesta orientativa. Puedes volver atrás para releer la escena completa.</p></details><label for="quick-contrast">¿Qué corregirías o matizarías?</label><textarea id="quick-contrast" rows="3" maxlength="6000"></textarea></div>
            <div data-step="2" hidden><h3>Haz la prueba pequeña.</h3><p>Elige una acción reversible y bajo tu control. No hace falta cambiarlo todo.</p><label for="quick-action">¿Qué vas a probar?</label><textarea id="quick-action" rows="3" maxlength="6000"></textarea><label for="quick-cue">¿Cuándo y dónde?</label><textarea id="quick-cue" rows="2" maxlength="6000" placeholder="Al terminar de cenar, en la mesa…"></textarea><label for="quick-date">¿Cuándo quieres revisarlo? (opcional)</label><input type="date" id="quick-date" /></div>
            <div data-step="3" hidden><h3>Ya tienes algo que probar.</h3><p class="quick-result" id="quick-summary"></p><p>Después, pregúntate: ¿qué ocurrió?, ¿qué no sé todavía?, ¿qué ajustaría? Si hoy no puedes, retómalo cuando tenga sentido.</p><div class="quick-actions"><button id="quick-md">Llevarme mis notas (.md)</button><button id="quick-json">Copia para el pack (.json)</button><button id="quick-calendar">Añadir revisión al calendario</button><button id="quick-print">Imprimir / guardar PDF</button></div><a class="btn" href="/laboratorio/mesa/">Trabajar con mis libros · gratis ↗</a><p class="fine">Descarga tu copia JSON e impórtala en tu mesa. Si prefieres papel, <a href="/tienda/cuadernos-lectorlab/">conoce el pack de cuadernos de 19 €</a>.</p></div>
            <div class="quick-actions"><button id="quick-prev">← Volver</button><button id="quick-next">Continuar →</button></div><label class="check-line"><input type="checkbox" id="quick-remember" /> Recordar esta prueba en este navegador</label><p class="fine">Opcional. No enviamos tus respuestas. Borrar los datos del navegador elimina la copia local; exporta para conservarla.</p><p id="quick-status" role="status" aria-live="polite"></p>
          </div>
        </div>
      </section>
      <details class="legacy-lab"><summary>¿Quieres profundizar? Abre el cuaderno gratuito de siete sesiones o recupera tus notas anteriores.</summary>
      <section class="questions section-pad" id="rutas">
        <div class="section-top"><p class="eyebrow">01 / ALGO TE ESTÁ DANDO VUELTAS</p><span class="section-index">[ ELIGE TU PREGUNTA ]</span></div>
        <div class="route-tabs" role="tablist" aria-label="Temas de lectura">
          <button role="tab" id="tab-money" aria-controls="route-panel" aria-selected="true" data-route="money"><span class="tab-num">01</span><span>¿Lo quieres o quieres<br />que lo vean?</span><span class="tab-topic">DINERO</span><span aria-hidden="true">↗</span></button><button role="tab" id="tab-relations" aria-controls="route-panel" aria-selected="false" tabindex="-1" data-route="relations"><span class="tab-num">02</span><span>¿Qué necesitas<br />poder decir?</span><span class="tab-topic">RELACIONES Y DESEO</span><span aria-hidden="true">↗</span></button><button role="tab" id="tab-attention" aria-controls="route-panel" aria-selected="false" tabindex="-1" data-route="attention"><span class="tab-num">03</span><span>¿Qué puedes hacer<br />un poco más fácil?</span><span class="tab-topic">ATENCIÓN Y HÁBITOS</span><span aria-hidden="true">↗</span></button>
        </div>
        <div class="route-panel" id="route-panel" role="tabpanel" aria-labelledby="tab-money" tabindex="0">
          <div class="book-scene">
            <div class="editorial-book" aria-hidden="true"><span class="book-publisher">UNA LECTURA PARA EXPLORAR / 01</span><span id="book-title">La psicología<br />del dinero</span><div class="book-line"></div><span id="book-author">MORGAN HOUSEL</span><i>LL.</i></div>
            <p class="cover-note">Interpretación gráfica. No es la portada editorial.</p>
          </div>
          <div class="route-copy">
            <p id="route-label" class="eyebrow">RUTA 01 · DINERO CON CRITERIO</p>
            <h2 class="route-question" id="route-question">¿Lo quieres o quieres<br />que lo vean?</h2>
            <p id="route-description">Una lectura para explorar tu relación con el dinero y las expectativas que pones en él.</p>
            <div class="try-box"><span class="eyebrow">PON LA IDEA A PRUEBA</span><p id="route-exercise">Piensa en una compra reciente. Si nadie pudiera enterarse de que la tienes, ¿la seguirías queriendo?</p></div>
            <div class="route-links"><button id="use-route" class="btn">Llévala al cuaderno <span aria-hidden="true">↗</span></button><a id="book-link" class="text-link" href="https://www.planetadelibros.com/libro-la-psicologia-del-dinero/334390?soporte=336728" target="_blank" rel="noopener noreferrer">Libro y autor ↗</a></div>
            <p class="fine" id="route-limit">Pregunta original de LectorLab; no es una cita del autor ni asesoramiento financiero. Libro no incluido.</p>
          </div>
        </div>
      </section>
      <section class="lab section-pad" id="laboratorio">
        <div class="section-top"><p class="eyebrow">02 / TU TURNO</p><span class="pill pill-outline">GRATIS · SIN REGISTRO</span></div>
        <div class="section-heading"><h2>Deja de guardarlo.<br /><em>Empieza a usarlo.</em></h2><p>Elige una pregunta. Dedícale diez minutos.<br />Escribe lo que descubras y llévatelo contigo.</p></div>
        <div class="workbook">
          <aside class="workbook-sidebar">
            <div class="peter-guide"><img src="/assets/peter-reading-cutout.webp" alt="Peter presenta el cuaderno" width="850" height="1062" loading="lazy" /><p>Una pregunta cada vez.<br /><strong>Yo te acompaño.</strong></p></div>
            <p class="eyebrow">TU CUADERNO · MUESTRA DE 7 DÍAS</p>
            <h3>De la idea<br />a la acción.</h3>
            <label for="topic">Elige tu punto de partida</label><select id="topic"><option value="money">Dinero con criterio</option><option value="after">Después de leer · LectorLab</option><option value="relations">Relaciones y deseo</option><option value="attention">Atención y hábitos</option></select>
            <div class="day-list" role="group" aria-label="Días de la muestra"></div>
            <div class="progress-track" role="progressbar" aria-label="Días completados" aria-valuemin="0" aria-valuemax="7" aria-valuenow="0"><span id="progress-fill"></span></div>
            <p class="fine" id="progress-label">0 de 7 días marcados</p>
          </aside>
          <div class="workbook-page">
            <div class="page-top"><span class="eyebrow" id="day-number">DÍA 01 / 07</span><span class="notebook-mark">LL /</span></div>
            <h3 id="day-title">Empieza con una pregunta.</h3>
            <p id="day-prompt">Escribe una decisión de consumo que quieras entender. Hazla concreta y bajo tu control.</p>
            <label for="note" class="eyebrow note-label">TU RESPUESTA, CON TUS PALABRAS</label><textarea id="note" rows="6" maxlength="6000" placeholder="Quiero entender por qué…"></textarea><label class="check-line"><input type="checkbox" id="complete" /> He trabajado esta pregunta</label>
            <div class="notebook-actions"><button id="prev-day" class="outline-button" disabled>← Anterior</button><button id="next-day" class="button small">Siguiente día →</button></div>
            <div id="workbook-status" class="status" role="status" aria-live="polite"></div>
          </div>
        </div>
        <div class="notebook-footer">
          <div><label class="check-line"><input type="checkbox" id="remember" /> Guardar mis notas en este navegador</label><p class="fine">Opcional. No se envían a LectorLab. Exporta una copia antes de borrar datos.</p></div>
          <div class="export-actions"><button id="export" class="text-link">Descargar mis notas ↓</button><button id="reset" class="subtle-link">Borrar cuaderno</button></div>
        </div>
      </section></details>`;
  const dialog = `<dialog id="reset-dialog">
      <form method="dialog">
        <p class="eyebrow">TU CUADERNO</p>
        <h3>¿Borrar todas las notas?</h3>
        <p>Se eliminarán las respuestas y el progreso de todas las rutas de este navegador. Descarga una copia si quieres conservarlas.</p>
        <div class="dialog-actions"><button class="outline-button" value="cancel">Conservar</button><button class="btn" value="erase">Borrar cuaderno</button></div>
      </form>
    </dialog>`;
  return {
    path: "laboratorio/index.html",
    html: layout({
      title: "Laboratorio gratis: de la idea a la acción — LectorLab",
      description: "Cuaderno gratuito de siete días para convertir una lectura en una acción. Sin registro; tus notas se quedan en tu navegador.",
      path: "/laboratorio/",
      entry: "/src/lab.js",
      active: "lab",
      page: "lab",
      body,
      after: dialog,
    }),
  };
}

/* ================================================================== */
/* AFILIADOS Y 404                                                     */
/* ================================================================== */
function affiliates() {
  const body = `
      <section class="page-hero section-pad">
        <nav class="crumbs" aria-label="Migas"><a href="/">Inicio</a><span>/</span><span aria-current="page">Enlaces y afiliados</span></nav>
        <p class="eyebrow">TRANSPARENCIA</p>
        <h1 class="page-title">Cómo ganamos dinero<br /><em>(y cómo no).</em></h1>
        <div class="prose">
          <p>LectorLab recomienda libros y accesorios con enlaces a librerías, editoriales y tiendas externas. El vendedor que figura en la tienda de destino gestiona el pedido, el cobro, la entrega y las devoluciones. ${
            isAffiliate()
              ? "Participamos en el Programa de Afiliados de Amazon EU: si compras desde nuestros enlaces, podemos recibir una comisión sin coste adicional para ti."
              : "En esta versión los enlaces no generan comisión. Si en el futuro lo hacen, lo indicaremos en cada ficha y en esta página."
          }</p>
          <p>Elegimos las recomendaciones por lo que enseñan, no por la comisión. No publicamos reseñas inventadas ni precios que no podamos mantener actualizados.</p>
          <p>Nuestros productos propios son el pack Después de leer (edición de laboratorio de 128 páginas), los dos cuadernos digitales de Lee y hazlo tuyo y el curso en vídeo Leer con criterio, con acceso temporal en el pack o sin caducidad por separado y en la oferta completa. Cada ficha indica si el producto está disponible. Las cubiertas ilustradas de nuestra biblioteca son interpretaciones de LectorLab. La edición de la tienda puede tener otra portada.</p>
          <a class="text-link" href="/tienda/">Volver a la tienda ↗</a>
        </div>
      </section>`;
  return {
    path: "afiliados/index.html",
    html: layout({
      title: "Enlaces y afiliados — LectorLab",
      description: "Cómo funcionan los enlaces de LectorLab a tiendas externas y nuestra política de recomendaciones.",
      path: "/afiliados/",
      entry: "/src/site.js",
      page: "legal",
      body,
    }),
  };
}

function notFound() {
  const body = `
      <section class="page-hero not-found section-pad">
        <p class="eyebrow">ERROR 404</p>
        <h1 class="page-title">Esta página<br /><em>no está escrita.</em></h1>
        <p class="page-lead">Todavía. Mientras tanto, elige una habilidad o vuelve al inicio.</p>
        <div class="hero-actions"><a class="btn" href="/habilidades/">Ver habilidades <span aria-hidden="true">↗</span></a><a class="text-link" href="/">Inicio ↗</a></div>
      </section>`;
  return {
    path: "404.html",
    html: layout({
      title: "Página no encontrada — LectorLab",
      description: "Esta página no existe.",
      path: "/404.html",
      entry: "/src/site.js",
      page: "404",
      body,
    }),
  };
}

export function allPages() {
  return [home(), invitePage(), academy(), passport(), kitPage(), notebooksPage(), skillsHub(), ...skills.map(skillPage), shop(), coursePage(), completePage(), lab(), readingLab(), labPlatform(), affiliates(), notFound()];
}

function notebooksPage() {
  const body = `<section class="page-hero notebook-hero section-pad">
    <nav class="crumbs" aria-label="Migas"><a href="/">Inicio</a><span>/</span><a href="/tienda/">Tienda</a><span>/</span><span aria-current="page">Cuadernos</span></nav>
    <div class="page-hero-grid"><div><p class="eyebrow">TALLER DE LECTURA · DOS CUADERNOS</p><h1 class="page-title">Lee y hazlo<br><em>tuyo.</em></h1><p class="page-lead">Dos cuadernos PDF para imprimir o rellenar en pantalla con tus propios libros. 33 páginas en total. La Academia y LectorApp Premium se ofrecen aparte.</p><div id="kit" class="price"><strong>${esc(notebooks.price)}</strong><p>${esc(notebooks.priceNote)}</p></div>${checkoutBox("cuadernos",notebooks.price)}<a class="text-link" href="/laboratorio/">Probar una página gratis ↗</a></div><div class="notebook-display">${notebookBox()}</div></div>
  </section><section class="section-pad notebook-includes"><div class="section-heading"><h2>Dos cuadernos.<br><em>Tu propia forma de leer.</em></h2><p>Son 33 páginas de práctica entre los dos. Imprime en A5 o escribe en el PDF rellenable en A4.</p></div><div class="module-list">${notebooks.includes.map(([t,d],i)=>`<article class="module"><span class="module-num">0${i+1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join('')}</div><div class="notebook-details">
      <h3>Prueba una página</h3>
      <p>Cierra el libro. Anota una idea que recuerdes sin mirar. Después busca la frase que la sostiene. ¿Qué habías añadido tú?</p>
      <a class="text-link" href="/laboratorio/">Escribir en el laboratorio gratuito ↗</a>
      <details><summary>¿Qué necesito para usar los cuadernos?</summary><p>Un libro tuyo y un lápiz o un visor de PDF compatible con formularios. Para guardar una copia digital, descarga el PDF antes de rellenarlo.</p></details>
      <details><summary>¿Me convienen los cuadernos o el pack de ${kit.price}?</summary><p>Elige estos dos cuadernos si prefieres trabajar en papel o en PDF con tus propios libros. Si quieres la biblioteca con reloj, los repasos y 12 meses de Premium, elige el pack. El <a href="${productUrl(kit)}#kit">cuaderno de siete días</a> acompaña al libro Después de leer y forma parte de otra edición.</p></details>
      <details><summary>¿Se guardan mis notas?</summary><p>El laboratorio gratuito guarda tus notas en este navegador si lo eliges. Exporta una copia para llevarlas a otro dispositivo. Los libros, el curso audiovisual y la tutoría quedan fuera del pack.</p></details>
      <a class="btn btn-lime" href="#kit" data-buy="cuadernos">Comprar · ${esc(notebooks.price)} ↗</a>
    </div></section>`;
  return {path:"tienda/cuadernos-lectorlab/index.html",html:layout({title:"Cuadernos LectorLab — Lee y hazlo tuyo",description:notebooks.short,path:"/tienda/cuadernos-lectorlab/",body,entry:"/src/site.js",page:"notebooks",active:"shop"})};
}
