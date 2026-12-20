import { voyage } from './voyage.mjs';
import { coverScene } from './hero.mjs';
import { lectorApp } from './lectorapp.mjs';
import { course, notebooks, getProduct, kit, productUrl } from '../../src/data/catalog.js';
import { peterJourney, rocketJourney } from './story.mjs';
import { layout, esc, productCard, sectionIntro, ownProduct } from './ui.mjs';

export function home() {
  const routes = [
    ['01', 'Comunicar', 'comunicar', 'Que tus ideas encuentren las palabras.', 'Conversaciones, escucha y negociación.'],
    ['02', 'Crear hábitos', 'foco-y-habitos', 'Haz espacio para lo que te importa.', 'Atención, constancia y pequeños comienzos.'],
    ['03', 'Vender', 'vender', 'Explica el valor de lo que haces.', 'Persuasión, preguntas e influencia ética.'],
  ];
  const body = `
  ${coverScene()}
  ${peterJourney()}
  ${voyage()}
  ${lectorApp()}
  <section class="own-section section-pad" id="productos">
    <article class="book-invite">
      <img class="invite-window" src="/assets/despues-de-leer/estudio.webp" alt="" width="1672" height="941" loading="lazy">
      <a class="book-invite-art" href="${productUrl(kit)}" aria-label="Descubre Después de leer">
        <img src="/assets/despues-de-leer/guia-2.webp" alt="" loading="lazy" width="610" height="654">
        <img src="${kit.image}" alt="" loading="lazy" width="660" height="990">
      </a>
      <div>
        <p class="eyebrow">03 / EL ESCRITORIO DE PETER</p>
        <h3>Después <em>de leer</em></h3>
        <p>Abre el primer capítulo, gira una tarjeta y llévate una pregunta para esta semana.</p>
        <div class="book-invite-links">
          <a class="btn" href="${productUrl(kit)}">Explorar el libro <span aria-hidden="true">↗</span></a>
          <a class="text-link" href="${kit.sample}" download>Muestra gratis · PDF ↓</a>
        </div>
      </div>
    </article>
    <div class="own-grid">${ownProduct(notebooks)}${ownProduct(course)}</div>
  </section>
  <section class="path-section section-pad" id="habilidades">
    ${sectionIntro('04 / AHORA, TU HISTORIA', '¿Qué te gustaría<br><em>hacer mejor?</em>', 'Una selección de libros y una pequeña práctica para empezar por algo que te importe.', '<a class="text-link" href="/habilidades/">Entrar en la biblioteca de Peter ↗</a>')}
    <div class="path-grid">${routes.map(([n,name,slug,title,desc])=>`<a class="path-card" href="/habilidades/?objetivo=${slug}"><div class="path-top"><span>${n}</span><span>${name}</span><span aria-hidden="true">↗</span></div><h3>${title}</h3><p>${desc}</p></a>`).join('')}</div>
  </section>
  <section class="curated-section section-pad" id="estanteria">
    <article class="club-invite">
      <span class="p-scene p-club"><img class="p-back" src="/assets/planos/club.webp" loading="lazy" alt=""><img class="p-actor" src="/assets/planos/club-peter.webp" loading="lazy" alt="Peter prepara un sello en su escritorio junto al faro."></span>
      <div>
        <span class="eyebrow">05 / LA BIBLIOTECA</span>
        <h2>Club de lectura<br><em>de Peter</em></h2>
        <p>Elige un libro. Prueba una idea en tu día a día y llévate su sello ilustrado.</p>
        <a class="btn btn-lime" href="/habilidades/#club">Abrir el álbum <span aria-hidden="true">↗</span></a>
      </div>
    </article>
    <div class="club-links"><h3>Tres libros para empezar</h3><a class="text-link" href="/tienda/?tipo=book">Ver todos los libros ↗</a></div>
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
