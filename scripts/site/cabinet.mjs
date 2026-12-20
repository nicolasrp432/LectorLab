import { kit, notebooks, getProduct, productUrl } from '../../src/data/catalog.js';
import { esc } from './ui.mjs';

const objects = [
  [kit, 'El libro', 'Pack digital · LectorLab', 'Una historia, una decisión y una idea que probar. Incluye el libro ilustrado, el cuaderno y 36 tarjetas interactivas.', 'Ver el pack y la muestra'],
  [notebooks, 'Cuadernos', 'Cuadernos digitales · LectorLab', 'Dos cuadernos para leer con una pregunta y volver a tus notas. Puedes probar el laboratorio gratis mientras preparamos la venta.', 'Explorar los cuadernos'],
  [getProduct('luz-escritorio'), 'Lámpara', 'Luz de escritorio · Relaxdays', 'La pantalla verde y el interruptor de cadena recuerdan a las bibliotecas de antes. Comprueba las medidas y el tipo de bombilla en la tienda.'],
  [getProduct('e-reader'), 'Lector digital', 'Lectura digital · Amazon', 'Un lector de tinta electrónica de 16 GB para llevar tus libros de viaje. Revisa las características de esta edición antes de elegir.'],
];

function sheet([item, label, category, description, action], index) {
  const store = item.retailer;
  const note = store ? 'Imagen ilustrativa. Consulta precio y disponibilidad en la tienda. Su vendedor gestiona el pago, el envío y las devoluciones.' :
    item === notebooks ? 'Precio previsto. Venta aún no abierta.' : 'Edición digital. Consulta la disponibilidad en la ficha.';
  return `<article class="cab-sheet" data-sheet="${index}" hidden>
    <div class="cab-closeup" aria-hidden="true"></div>
    <div class="cab-info">
      <span class="eyebrow">${esc(category)}</span>
      <h2 tabindex="-1" id="cab-title-${index}">${esc(item.title)}</h2>
      <p>${esc(description)}</p>
      <div class="cab-sale"><strong>${store ? 'Tienda externa' : esc(item.price)}</strong>
        <span>${note}</span>
      </div>
      <a class="btn cab-buy" href="${esc(productUrl(item))}" ${store ? 'target="_blank" rel="noopener noreferrer"' : ''}>
        ${esc(action || 'Ver en '+store)} <span aria-hidden="true">↗</span>${store ? '<span class="visually-hidden"> (pestaña nueva)</span>' : ''}
      </a>
      ${item===kit ? `<a class="cab-second" href="${kit.sample}" download>Muestra gratis · PDF ↓</a>` :
        item===notebooks ? '<a class="cab-second" href="/laboratorio/">Probar el laboratorio ↗</a>' :
        '<a class="cab-second" href="#catalogo" data-accessories>Ver más accesorios ↓</a>'}
    </div>
  </article>`;
}

export function cabinet(){
  return `<section class="cab" aria-labelledby="cab-title">
    <div class="cab-room">
      <div class="cab-stage">
        <div class="cab-scene" data-landscape role="img" aria-label="Peter te recibe en el mostrador del faro.">
          <noscript><picture><source media="(max-width: 700px)" srcset="/assets/gabinete/vertical.webp">
          <img src="/assets/gabinete/amanecer.webp" alt=""></picture></noscript>
        </div>
        <img class="cab-jacket" src="${kit.image}" alt="">
        <div class="cab-sun"></div><div class="cab-light"></div>
        <div class="cab-motes" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="left:${16+i*29%72}%;top:${8+i*23%64}%"></i>`).join('')}</div>
        ${objects.map(([item,label],i)=>`<a class="cab-point" data-spot="${i}" href="${esc(productUrl(item))}" aria-label="Explorar ${esc(item.title)}">
          <span class="cab-dot" aria-hidden="true"></span><span class="cab-hint" aria-hidden="true">${label}</span>
        </a>`).join('')}
      </div>
      <div class="cab-heading">
        <p class="eyebrow">LECTORLAB &nbsp; / &nbsp; TIENDA</p>
        <h1 id="cab-title">El gabinete<br><em>de Peter</em></h1>
        <p class="cab-lead">Toca un objeto para<br>descubrir su historia.</p>
        <a class="cab-go" href="#catalogo">Ver catálogo <span aria-hidden="true">↓</span></a>
      </div>
      <button class="cab-pause" aria-label="Pausar animaciones" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg></button>
    </div>
    <nav class="cab-drawers" aria-label="Objetos del gabinete">
       ${objects.map(([item,label],i)=>`<a data-spot="${i}" href="${esc(productUrl(item))}"><small>0${i+1}</small> ${label} <span aria-hidden="true">↗</span></a>`).join('')}
    </nav>
    <dialog id="cabinet">
      <button class="cab-close" aria-label="Cerrar" autofocus>×</button>
      ${objects.map(sheet).join('')}
      <div class="cab-pager">
        <button class="cab-prev" aria-label="Objeto anterior">←</button>
        <span role="status"></span>
        <button class="cab-next" aria-label="Objeto siguiente">→</button>
      </div>
    </dialog>
  </section>`;
}
