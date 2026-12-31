import { packs } from '../../worker/packs.js';
const products = Object.fromEntries(Object.entries(packs).map(([kind, {sku,amount}]) => [kind, {sku,value:amount/100}]));
import { lightHint } from './daylight.mjs';
import { navigation } from './navigation.mjs';
/**
 * Piezas compartidas del sitio: layout, cabecera, pie, iconos y componentes.
 * Las usan las plantillas de scripts/site/pages.mjs. Devuelven strings HTML.
 */
import {
  SITE,
  kit,
  skills,
  course, courseOpen,
  notebooks,
  isAffiliate,
  productUrl,
  getSkill,
  skillsOf,
} from "../../src/data/catalog.js";

/** Escapa texto para HTML. */
export const esc = (s = "") =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/* ------------------------------------------------------------------ */
/* Iconos (SVG de trazo, 24×24)                                         */
/* ------------------------------------------------------------------ */
const ICONS = {
  eye: '<circle cx="7" cy="14" r="3.6"/><circle cx="17" cy="14" r="3.6"/><path d="M10.6 14h2.8M3.4 14 2 9M20.6 14 22 9"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  chart: '<path d="M3 21h18"/><rect x="5" y="13" width="3" height="5"/><rect x="10.5" y="9" width="3" height="9"/><rect x="16" y="4.5" width="3" height="13.5"/>',
  sprout: '<path d="M12 21v-6c0-6 3-10 10-11 0 7-4 11-10 11Zm0 2C5 17 2 14 2 8c6 0 10 3 10 9Z"/>',
  tag: '<path d="M3 4a1 1 0 0 1 1-1h8l9 9a1.4 1.4 0 0 1 0 2l-7 7a1.4 1.4 0 0 1-2 0l-9-9Z"/><circle cx="8" cy="8" r="1.5"/>',
  stamp: '<path d="M4 17v-2a3 3 0 0 1 3-3h2c2-3-1-4-1-7a4 4 0 0 1 8 0c0 3-3 4-1 7h2a3 3 0 0 1 3 3v2ZM5 21h14"/>',
  chat: '<path d="M4 4.5h16v11H10l-5 4v-4H4z"/><path d="M8.5 10h.01M12 10h.01M15.5 10h.01"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
  bolt: '<path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z"/>',
  rocket:
    '<path d="M12 2.5c2.8 2.3 4.2 5.6 4.2 9.4V16H7.8v-4.1c0-3.8 1.4-7.1 4.2-9.4z"/><circle cx="12" cy="9.5" r="1.6"/><path d="M7.8 12.5 4.5 16v2.5h3.3M16.2 12.5l3.3 3.5v2.5h-3.3M10 19l2 2.8 2-2.8"/>',
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
};
export const icon = (name, cls = "icon") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */
import { contact } from "./contact.mjs";
const star = '<svg class="brand-star" viewBox="0 0 32 32" width="27" height="27" aria-hidden="true"><path d="M16 1v30M1 16h30M5.4 5.4l21.2 21.2M26.6 5.4 5.4 26.6" stroke="currentColor" stroke-width="4.3"/></svg>';
export function header(active, page) {
  return navigation(active, star, productUrl(kit), page === "notebooks" ? notebooks : kit);
}

function homeFooter() {
  return `<footer class="home-colophon section-pad">
    <div class="colophon-row">
      <a class="brand" href="#inicio">lectorlab${star}</a>
      <nav aria-label="Enlaces de LectorLab">
        <a href="${kit.lab}">Laboratorio gratis</a>
        <a href="/tienda/">Tienda</a>
        <a href="/academia/">Academia</a>
        <a href="/pasaporte/">Mi pasaporte</a>
        ${contact("footer", kit.price)}
      </nav>
      <a id="cohete" href="#inicio" aria-label="Volver arriba">
        <span>Volver arriba</span>${icon('rocket', 'return-rocket')}
      </a>
    </div>
    <div class="colophon-info">
      <span>© 2026 LectorLab · Nicolás Rodríguez</span>
      <a href="/afiliados/">Enlaces y afiliados</a>
      <button id="motion-toggle" type="button" aria-pressed="false">Pausar animaciones</button>
      <details>
        <summary>Preguntas frecuentes</summary>
        <dl>
          <dt>¿Puedo probarlo sin registrarme?</dt>
          <dd>Sí. Prueba <a href="#reto">el reto de Memo</a> o <a href="${kit.lab}">el primer capítulo en el laboratorio</a>. Las notas se guardan en este navegador.</dd>
          <dt>¿Los libros de la biblioteca están incluidos?</dt>
          <dd>Son recomendaciones. Puedes conseguir los libros por tu cuenta o pedirlos en tu biblioteca.</dd>
          <dt>¿Dónde consulto la disponibilidad?</dt>
          <dd>En la <a href="/tienda/">tienda</a> puedes ver la disponibilidad de cada pack y descargar la muestra de <em>Después de leer</em>.</dd>
        </dl>
      </details>
    </div>
  </footer>`;
}

function footer() {
  const skillLinks = skills
    .map((s) => `<li><a href="/habilidades/${s.slug}/">${esc(s.name)}</a></li>`)
    .join("");
  return `<footer class="site-footer-v2 section-pad">
      <div class="footer-brand">
        <a class="brand" href="/">lectorlab${star}</a>
        <p class="footer-claim">${esc(SITE.claim)}</p>
        <p class="fine">La lectura construye habilidades. Te ayudamos a elegir qué leer, a leer mejor y a ponerlo en práctica.</p>
      </div>
      <nav class="footer-col" aria-label="Habilidades"><p class="eyebrow">HABILIDADES</p><ul>${skillLinks}</ul></nav>
      <nav class="footer-col" aria-label="Tienda"><p class="eyebrow">TIENDA</p><ul>
        <li><a href="${productUrl(kit)}">${kit.title} · Pack de lectura</a></li>
        <li><a href="/tienda/curso-lectura-rapida/">Curso Leer con criterio</a></li><li><a href="/tienda/cuadernos-lectorlab/">Cuadernos LectorLab</a></li>
        <li><a href="/tienda/?tipo=book">Libros</a></li>
        <li><a href="/tienda/?tipo=gadget">Accesorios de lectura</a></li>
      </ul></nav>
      <nav class="footer-col" aria-label="LectorLab"><p class="eyebrow">LECTORLAB</p><ul>
        <li><a href="/academia/">Academia de lectura</a></li>
        <li><a href="/pasaporte/">Mi pasaporte</a></li>
        <li><a href="/#lectorapp">LectorApp</a></li>
        <li><a href="/laboratorio/">Laboratorio gratis</a></li>
        <li><a href="${kit.lab}">Practicar con el libro</a></li>
        <li><a href="/#peter">Peter</a></li>
        <li>${contact("footer", kit.price)}</li>
        <li><a href="/afiliados/">Enlaces y afiliados</a></li>
      </ul></nav>
      <div class="footer-bottom">
        <span>© 2026 LectorLab · Por Nicolás Rodríguez</span>
        <span class="fine">${isAffiliate() ? "Algunos enlaces son de afiliado: si compras, LectorLab puede recibir una comisión sin coste para ti." : "Los enlaces a tiendas externas no generan comisión en esta versión."}</span>
        <button id="motion-toggle" type="button" aria-pressed="false">Pausar animaciones</button>
      </div>
    </footer>`;
}

/**
 * Documento completo.
 * @param {object} o
 * @param {string} o.title       <title>
 * @param {string} o.description meta description
 * @param {string} o.path        ruta canónica, p. ej. "/tienda/"
 * @param {string} o.body        contenido de <main>
 * @param {string} o.entry       módulo JS de entrada
 * @param {string} [o.active]    clave de navegación activa
 * @param {string} [o.page]      data-page del <body>
 * @param {string} [o.extraHead] HTML adicional para <head>
 * @param {string} [o.after]     HTML tras el pie (diálogos)
 */
export function layout({ title, description, path, body, entry, active = "", page = "", extraHead = "", after = "" }) {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    ${path === "/" ? '<meta name="facebook-domain-verification" content="bssxnrem2uj447zagsm9x5lwrkwk8y" />' : ""}
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="theme-color" content="#121212" />
    <!-- Edición piloto privada: quitar noindex al lanzar. -->
    <meta name="robots" content="noindex,nofollow" />
    <meta name="description" content="${esc(description)}" />
    <title>${esc(title)}</title>
    <link rel="canonical" href="${SITE.url}${path}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="LectorLab" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${SITE.url}${page === "kit" ? kit.video.poster : "/assets/peter-reading-cutout.webp"}" />
    <link rel="icon" href="/assets/mark.svg" type="image/svg+xml" />
    <link rel="preload" href="/fonts/SpaceGrotesk.ttf" as="font" type="font/ttf" crossorigin />
    <link rel="preload" href="/fonts/bricolage-grotesque-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin />
    ${lightHint(page)}
    ${extraHead}
    ${["home","shop","kit","course","notebooks"].includes(page) ? `<script type="application/json" id="ll-products">${JSON.stringify(products)}</script>
    <script type="module" src="/src/measurement.js"></script>` : ""}
    <script type="module" src="${entry}"></script>
  </head>
  <body data-page="${page}">
    <a class="skip" href="#contenido">Saltar al contenido</a>
    <div class="reading-progress" aria-hidden="true"></div>
    ${header(active, page)}
    <main id="contenido">
${body}
    </main>
    ${page === 'home' ? homeFooter() : footer()}
    ${after}
  </body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Componentes                                                         */
/* ------------------------------------------------------------------ */

const COVER_TONES = ["lime", "paper", "red", "ink"];
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Portada tipográfica: interpretación gráfica, no la portada editorial. */
export function bookCover(book, size = "") {
  if (book.image) return `<div class="real-cover ${size}"><img src="${esc(book.image)}" alt="Portada de ${esc(book.title)}" width="295" height="454" loading="lazy" decoding="async" /></div>`;
  const tone = COVER_TONES[hash(book.id) % COVER_TONES.length];
  return `<div class="cover cover--${tone} ${size}" aria-hidden="true">
        <span class="cover-pub">LECTORLAB RECOMIENDA</span>
        <span class="cover-title">${esc(book.title)}</span>
        <span class="cover-line"></span>
        <span class="cover-author">${esc(book.author.toUpperCase())}</span>
        <i>LL.</i>
      </div>`;
}

/** Caja CSS 3D del curso (alternativa sin WebGL). */
export function courseBox() {
  return `<div class="course-box" aria-hidden="true">
        <div class="course-face course-front">
          <img src="/assets/luz/noche.webp" alt="" loading="lazy">
          <span>LECTORLAB ✦ CURSO 01</span>
          <strong>Leer con<br><em>criterio</em></strong>
          <small>${course.modules.length} MÓDULOS · A TU RITMO</small>
        </div>
        <div class="course-face course-spine"><span>LECTORLAB ✦ LEER CON CRITERIO</span></div>
      </div>`;
}

function affiliateFlag(item) {
  return isAffiliate() && !item.buyUrl
    ? '<span class="aff-flag">Enlace de afiliado</span>'
    : '<span class="aff-flag aff-flag--plain">Tienda externa</span>';
}

/** Tarjeta de producto para libros, gadgets y curso. */
export function productCard(item, { heading = "h3", artwork } = {}) {
  const itemSkills = skillsOf(item.id);
  const skillNames = itemSkills.map((s) => getSkill(s)?.name).filter(Boolean);
  const typeLabel = { kit: "PACK DE LECTURA ACTIVA", book: "LIBRO", gadget: "ACCESORIO", course: "CURSO", notebook: "CUADERNOS" }[item.type];
  const href = productUrl(item);
  const external = !href.startsWith("/");
  const packKind = item === kit ? "libro" : item === notebooks ? "cuadernos" : null;
  const media = artwork || (
    ["book", "kit"].includes(item.type)
      ? bookCover(item)
      : item.type === "gadget"
        ? `<img src="${item.image}" alt="" width="800" height="800" loading="lazy" decoding="async" />`
        : item.type === "notebook" ? notebookBox() : courseBox());
  const cta = packKind
    ? `<a class="btn btn-small" data-buy="${packKind}" href="${href}#kit">Comprar · ${esc(item.price)} ↗</a>
       <a class="pack-more" href="${href}">${item === kit ? 'Ver pack y muestra' : 'Ver los cuadernos'}</a>`
    : !external
      ? `<a class="btn btn-small" href="${href}">Ver el curso <span aria-hidden="true">↗</span></a>`
      : `<a class="btn btn-small" href="${esc(href)}" target="_blank" rel="${isAffiliate() && !item.buyUrl ? "sponsored " : ""}noopener noreferrer">${item.buyUrl ? "Ver en " + esc(item.retailer) : "Buscar en Amazon"} <span aria-hidden="true">↗</span><span class="visually-hidden"> (se abre en una pestaña nueva)</span></a>`;
  return `<article class="product-card product-card--${item.type}" data-product="${esc(item.id)}" data-type="${item.type === "kit" ? "book" : item.type}" data-skills="${itemSkills.join(" ")}" data-tilt>
      <div class="product-media">${media}</div>
      ${item.type === "gadget" ? '<p class="media-caption">Imagen ilustrativa · comprueba el modelo en tienda</p>' : ""}
      <div class="product-body">
        <p class="eyebrow">${typeLabel}${skillNames[0] ? " · " + esc(skillNames[0].toUpperCase()) : ""}</p>
        <${heading} class="product-title">${esc(item.title)}</${heading}>
        ${item.author ? `<p class="product-author">${esc(item.author)}</p>` : ""}
        <p class="product-note">${esc(item.note || item.short || "")}</p>
        ${item.price ? `<p class="card-price">${esc(item.price)} <small>${packKind ? "Pago único · digital" : esc(item.status)}</small></p>` : ""}
        <div class="product-foot">${cta}${external ? affiliateFlag(item) : ""}</div>
      </div>
    </article>`;
}

/** Tarjeta grande de habilidad (home y hub). */
export function skillCard(s, { heading = "h3" } = {}) {
  return `<a class="skill-card skill-card--${s.color}${s.slug === "leer-mejor" ? " skill-card--master" : ""}" href="/habilidades/${s.slug}/" data-skill="${s.slug}" data-tilt>
      <span class="skill-card-top"><span class="skill-num">${s.num}</span><span class="skill-tag">${esc(s.tag)}</span></span>
      <span class="skill-icon">${icon(s.icon)}</span>
      <${heading} class="skill-name">${esc(s.name)}</${heading}>
      <span class="skill-short">${esc(s.short)}</span>
      <span class="skill-meta">${s.books.length} libros · 1 ejercicio <span aria-hidden="true">↗</span></span>
    </a>`;
}

/** Chip compacto de habilidad. */
export const skillChip = (s, attrs = "") =>
  `<a class="chip chip--${s.color}" href="/habilidades/${s.slug}/" data-skill="${s.slug}" ${attrs}>${icon(s.icon)}<span>${esc(s.name)}</span></a>`;

/** Identidad visual del pack: un único componente para inicio, tienda y ficha. */
export function notebookBox() {
  return `<div class="notebook-stack" aria-hidden="true">
    <img class="notebook-front" src="/assets/cuadernos/portada-ocaso.svg" width="368" height="544" alt="" loading="lazy">
    <img class="notebook-back" src="/assets/cuadernos/portada-noche.svg" width="368" height="544" alt="" loading="lazy">
  </div>`;
}

export function sectionIntro(kicker, title, copy, link = "") {
  return `<div class="editorial-heading"><div><p class="eyebrow">${esc(kicker)}</p><h2>${title}</h2></div><div><p>${esc(copy)}</p>${link}</div></div>`;
}

export function ownProduct(item) {
  const isCourse = item.type === "course";
  return `<article class="own-product ${isCourse ? "own-course" : "own-notebook"}">
    <a class="own-visual" href="${productUrl(item)}" aria-label="Ver ${esc(item.title)}">
      ${isCourse ? courseBox() : notebookBox()}
    </a>
    <div class="own-copy">
      <p class="eyebrow">${isCourse ? "CURSO EN VÍDEO · " + course.modules.length + " MÓDULOS" : "DOS CUADERNOS · A5 Y A4"}</p>
      <h3>${isCourse ? 'Leer con <em>criterio</em>' : 'Lee y hazlo <em>tuyo</em>'}</h3>
      <p>${isCourse ? '23 vídeos con Peter. Una apertura, 21 clases prácticas y un control el día 28.' : 'Una pregunta para antes de leer y una prueba para después. El segundo cuaderno te ayuda a retomar el hábito.'}</p>
      <div class="own-price"><strong>${esc(item.price)}</strong><span>${isCourse ? courseOpen ? 'Curso y Academia<br>Pago único' : 'Curso y Academia<br>Venta aún no abierta' : 'Pack digital<br>Pago único'}</span></div>
      ${isCourse ? `<a class="text-link" href="${productUrl(item)}">Descubre el temario ↗</a>` :
        `<a class="btn btn-small" data-buy="cuadernos" href="${productUrl(item)}#kit">Comprar · ${esc(item.price)} ↗</a>`}
    </div>
  </article>`;
}

export function checkoutBox(kind,price) {
  return `<div id="ddl-pay" data-kind="${kind}" data-price="${esc(price)}">
    <p id="ddl-status" role="status">Comprobando disponibilidad…</p>
    <noscript>Activa JavaScript para pagar con Stripe.</noscript>
    <label id="ddl-private" hidden>Código privado de pruebas
      <input id="ddl-code" type="password" maxlength="32" autocomplete="off" spellcheck="false">
    </label>
    <button type="button" class="btn btn-lime" id="ddl-buy" hidden>Comprar por ${esc(price)} ↗</button>
    <a class="btn btn-lime" id="ddl-download" hidden>Descargar mi pack ↓</a>
    <button type="button" class="btn btn-lime" id="ddl-retry" hidden>Comprobar de nuevo</button>
    <button type="button" id="ddl-repeat" hidden>Iniciar otra prueba</button>
    <div id="ddl-mail" hidden style="max-width:44ch;margin-top:18px;font-size:14px;line-height:1.55">
      <button type="button" id="ddl-resend" hidden style="font:inherit;color:inherit;text-decoration:underline;cursor:pointer;background:none;border:0;padding:6px 0">Reenviar enlace al correo de compra</button>
      <div id="ddl-feedback" hidden style="border-top:1px solid currentColor;margin-top:12px;padding-top:12px">
        <p id="ddl-explain"></p>
        <button type="button" id="ddl-review" style="font:inherit;color:inherit;text-decoration:underline;cursor:pointer;background:none;border:0;padding:6px 0"></button>
      </div>
      <span role="status" id="ddl-notice"></span>
    </div>
    <p id="ddl-help" hidden style="font-size:14px;margin-top:16px">¿Necesitas ayuda con tu pedido? <a style="color:inherit;text-decoration:underline" href="mailto:pedidos@lectorlab.space">Escríbenos</a></p>
  </div>`;
}
