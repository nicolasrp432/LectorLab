import { voyage } from './voyage.mjs';
import { guide, lectorApp } from './lectorapp.mjs';
import { course, notebooks, getProduct, kit, productUrl } from '../../src/data/catalog.js';
import { storyBanner, peterJourney, rocketJourney } from './story.mjs';
import { layout, esc, productCard, sectionIntro, ownProduct } from './ui.mjs';

export function home() {
  const routes = [
    ['01', 'Comunicar', 'comunicar', 'Que tus ideas encuentren las palabras.', 'Conversaciones, escucha y negociación.'],
    ['02', 'Crear hábitos', 'foco-y-habitos', 'Haz espacio para lo que te importa.', 'Atención, constancia y pequeños comienzos.'],
    ['03', 'Vender', 'vender', 'Explica el valor de lo que haces.', 'Persuasión, preguntas e influencia ética.'],
  ];
  const body = `
  <section class="chapter-hero section-pad" id="inicio" aria-labelledby="hero-title">
    <div class="chapter-grid">
      <div class="chapter-copy">
        <p class="hero-prelude"><span></span> El método LectorLab</p>
        <h1 id="hero-title"><span>Que se note</span> <em>lo que lees.</em></h1>
        <p class="chapter-lead">Una página puede cambiar tu próxima conversación. Aprende a recordar y aplicar lo que lees con el libro <i>Después de leer</i> y LectorApp.</p>
        <div class="hero-actions"><a class="btn btn-lime" href="#reto" id="hero-cta">Probar un reto gratis <span aria-hidden="true">↘</span></a><a class="text-link" href="${productUrl(kit)}">Ver el libro <span aria-hidden="true">↗</span></a><button type="button" class="ll-saved" hidden>Ver mi sello del faro</button></div>
      </div>
      <figure class="chapter-stage">
        <div class="ll-shore" aria-hidden="true"></div>
        <div class="peter-cutout" data-hero-depth><img src="/assets/peter-reading-cutout.webp" width="850" height="1062" fetchpriority="high" alt="Peter levanta la mirada de su libro junto al faro y a Memo"/></div>
        <div class="ll-friend" data-hero-note>${guide('memo')}</div>
        <figcaption>Peter y Memo <i>en la costa de Bermeo</i></figcaption>
      </figure>
    </div>
  </section>
  ${storyBanner()}
  ${peterJourney()}
  ${voyage()}
  ${lectorApp()}
  <section class="own-section section-pad" id="productos">
    ${sectionIntro('03 / LA EDICIÓN DE LABORATORIO', 'Una página para<br><em>esta semana.</em>', 'Empieza por lo que tienes mañana. Una presentación, una conversación difícil o una decisión que llevas días aplazando.')}
    <article class="book-invite">
      <a class="book-invite-art" href="${productUrl(kit)}" aria-label="Descubre Después de leer">
        <img src="${kit.image}" alt="" loading="lazy" width="660" height="990">
      </a>
      <div>
        <p class="eyebrow">EL LIBRO DE LECTORLAB · EDICIÓN DE LABORATORIO</p>
        <h3>Después <em>de leer</em></h3>
        <p>Peter empezó con una conversación. ¿Qué te gustaría hacer mejor esta semana? Elige un reto entre 128 páginas ilustradas y pruébalo con el cuaderno de siete días y las 36 tarjetas.</p>
        <div class="book-invite-links">
          <a class="btn" href="${productUrl(kit)}">Ver el pack · ${kit.price} <span aria-hidden="true">↗</span></a>
          <a class="text-link" href="${kit.sample}" download>Descargar muestra gratuita · ${kit.samplePages.length} páginas</a>
        </div>
      </div>
    </article>
    <div class="own-grid">${ownProduct(notebooks)}${ownProduct(course)}</div>
  </section>
  <section class="path-section section-pad" id="habilidades">
    ${sectionIntro('04 / AHORA, TU HISTORIA', '¿Qué te gustaría<br><em>hacer mejor?</em>', 'Una selección de libros y una pequeña práctica para empezar por algo que te importe.', '<a class="text-link" href="/habilidades/">Explora las 7 habilidades ↗</a>')}
    <div class="path-grid">${routes.map(([n,name,slug,title,desc])=>`<a class="path-card" href="/habilidades/${slug}/"><div class="path-top"><span>${n}</span><span>${name}</span><span aria-hidden="true">↗</span></div><h3>${title}</h3><p>${desc}</p></a>`).join('')}</div>
  </section>
  <section class="curated-section section-pad" id="estanteria">
    ${sectionIntro('05 / UNA ESTANTERÍA CON INTENCIÓN', 'Menos acumular.<br><em>Más encontrar.</em>', 'Tres puntos de partida. Cada libro tiene una razón para estar aquí y una habilidad que puedes practicar.', '<a class="text-link" href="/tienda/?tipo=book">Ver todos los libros ↗</a>')}
    <div class="product-grid curated-grid">${['habitos-atomicos','el-poder-de-tu-alter-ego','como-ganar-amigos'].map(id=>productCard(getProduct(id))).join('')}</div>
    <p class="fine shop-disclaimer">Portadas de las ediciones enlazadas. Consulta el precio y la disponibilidad en cada tienda. Estos enlaces no generan comisión.</p>
    <a class="gadget-link" href="/tienda/?tipo=gadget"><span>HAZ SITIO A LA LECTURA</span><strong>Una luz. Un libro. Tu momento.</strong><span>Explora accesorios ↗</span></a>
  </section>
  <section class="lab-invitation section-pad">
    <div><p class="eyebrow">TU PRIMER PASO · GRATIS Y SIN REGISTRO</p><h2>Una idea que lees.<br><em>Algo que haces.</em></h2><p>Prueba el primer caso de Después de leer. Descubre qué recuerdas y decide qué harás en la próxima reunión.</p><a class="btn btn-lime" href="${kit.lab}">Entrar al laboratorio gratis <span aria-hidden="true">↗</span></a><p class="invitation-note">Un proyecto de Nicolás Rodríguez. Tus notas se quedan en tu navegador.</p></div><div class="invitation-index" aria-hidden="true">Lee.<br>Piensa.<br><em>Prueba.</em></div>
  </section>
  ${rocketJourney()}
  <section class="home-faq section-pad"><p class="eyebrow">ANTES DE PASAR PÁGINA</p><h2>Las cosas claras.</h2><div class="faq-list">
    <details><summary>¿Por dónde empiezo?<span aria-hidden="true">+</span></summary><p>Para entrenar la memoria, <a href="#reto">prueba el reto de Memo</a>. Para llevar una idea a una conversación, <a href="${kit.lab}">practica con el primer capítulo</a>. Puedes probar ambos sin registrarte.</p></details>
    <details><summary>¿Ya puedo comprar el curso o los cuadernos?<span aria-hidden="true">+</span></summary><p>Todavía no. El pack de cuadernos independientes tendrá un precio de ${esc(notebooks.price)}. El curso audiovisual está en producción, con ${esc(course.price)} previstos. El laboratorio ya está disponible gratis.</p></details>
    <details><summary>¿Los libros están incluidos?<span aria-hidden="true">+</span></summary><p>No. Los libros recomendados se consiguen por separado, en una librería o biblioteca. Los enlaces de esta versión llevan a tiendas externas y no generan comisión.</p></details>
    <details><summary>¿Necesito leer rápido para empezar?<span aria-hidden="true">+</span></summary><p>No. Queremos ayudarte a elegir qué leer, entenderlo y probar una idea. Ajusta el ritmo al texto y a tu objetivo; no prometemos una velocidad ni que un libro por sí solo cree una habilidad.</p></details>
  </div></section>`;
  return {path:'index.html',html:layout({title:'LectorLab — Que se note lo que lees.',description:'Practica con Peter y Memo. Descubre el libro Después de leer y entrena tu atención, tu memoria y tu ritmo de lectura con LectorApp.',path:'/',body,entry:'/src/main.js',page:'home'})};
}
