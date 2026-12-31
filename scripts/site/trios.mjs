import { getProduct, productUrl } from "../../src/data/catalog.js";
import { jacket } from "./library.mjs";
import { esc } from "./ui.mjs";

const routes = [
  ["Decidir mejor", [
    ["habitos-atomicos", "Después del café, lee una página antes de mirar el móvil."],
    ["psicologia-del-dinero", "Antes de comprar algo, pregúntate: «¿Lo querría si nadie lo viera?»"],
    ["como-ganar-amigos", "En tu próxima conversación, haz una pregunta más antes de contar tu historia."],
  ]],
  ["Comunicar", [
    ["charlas-ted", "Resume en una frase la idea que quieres que recuerden mañana."],
    ["rompe-la-barrera-del-no", "Repite las últimas palabras de la otra persona y deja espacio para que siga."],
    ["conversaciones-cruciales", "Abre una conversación difícil diciendo qué quieres cuidar de la relación."],
  ]],
  ["Aprender", [
    ["enfocate", "Deja el móvil en otra habitación y reserva veinte minutos para un solo tema."],
    ["aprender-a-aprender", "Cierra el libro y dibuja lo que recuerdas. Vuelve solo para completar los huecos."],
    ["el-poder-de-tu-alter-ego", "Elige a alguien que admires. ¿Cómo empezaría esa tarea que estás evitando?"],
  ]],
];

function route([name, list], index) {
  const books=list.map(([id])=>getProduct(id));
  const subject='Tres libros a domicilio · '+name;
  const message='Hola, me interesa recibir en un solo envío la selección «'+name+'»:\n\n'+
    books.map(b=>b.title+' — '+b.author).join('\n')+
    '\n\n¿Podéis avisarme por este correo si está disponible con el precio total y el plazo de entrega? Gracias.';
  return `<div class="trio-route" id="trio-${index}" ${index?'hidden':''}>
    <div class="trio-shelf" aria-hidden="true">${books.map(jacket).join('')}</div>
    <div class="trio-copy">
      <ol>${books.map((b,i)=>`<li><a href="${esc(productUrl(b))}" rel="sponsored noopener noreferrer" target="_blank">${esc(b.title)} ↗</a>
        <small>${esc(b.author)} · ${esc(b.retailer)}</small><p>${esc(list[i][1])}</p></li>`).join('')}</ol>
      <details>
        <summary>Me interesa recibir los tres</summary>
        <p>Estamos preparando el envío conjunto en España. Pide un aviso por correo, sin reserva ni pago. No hace falta enviar tu dirección postal.</p>
        <a class="text-link" href="mailto:pedidos@lectorlab.space?subject=${encodeURIComponent(subject)}&amp;body=${encodeURIComponent(message)}">Pedir aviso por correo ↗</a>
        <p>También puedes escribir a <b>pedidos@lectorlab.space</b> con el asunto «${esc(subject)}».</p>
      </details>
      <p class="trio-note">Hoy puedes comprar cada libro por separado en la tienda indicada. El pack digital se vende aparte.</p>
    </div>
  </div>`;
}

export function trios(){
  return `<section class="trios section-pad" id="selecciones" aria-labelledby="trio-label">
    <div class="trio-head"><div><p class="eyebrow">LAS RUTAS DE PETER</p>
      <h2 id="trio-label">Tres libros, <em>tres retos.</em></h2></div>
      <div role="group" aria-label="Elige qué practicar">${routes.map(([name],i)=>`<button type="button" aria-controls="trio-${i}" aria-pressed="${!i}">${name}</button>`).join('')}</div>
    </div>
    ${routes.map(route).join('')}
  </section>`;
}
