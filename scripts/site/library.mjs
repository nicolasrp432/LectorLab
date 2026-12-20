import { skills, getProduct, productUrl, isAffiliate } from '../../src/data/catalog.js';
import { esc, icon } from './ui.mjs';

// Each entry pairs a print in grabados.webp with its jacket and a reading prompt.
// The last three books use the catalog's own covers.
export const editions = {
  'como-leer-un-libro': [0, '#f3e7c2', 'Cómo leer<br>un libro', 'Lee el principio y el final de un capítulo. Apunta una pregunta que quieras resolver al leer las páginas intermedias.',
    'Si empiezas con ganas y a mitad de camino pierdes el hilo, Adler y Van Doren te enseñan a encontrar la estructura del libro desde el índice.'],
  'aprender-a-aprender': [1, '#124677', 'Aprender<br>a aprender', 'Explica en voz alta una idea de ayer sin mirar tus notas. Comprueba después si te faltó algún paso.',
    'Te lo recomiendo si al releer todo te suena, pero en el examen te quedas en blanco. Aprenderás a practicar el recuerdo.'],
  'enfocate': [2, '#0f4238', 'Enfócate', 'Apaga las notificaciones mientras terminas una sola tarea. Antes de empezar, escribe cómo sabrás que la has terminado.',
    'Para esas tardes en las que lees tres veces la misma línea. Newport te ayuda a reservar un rato sin interrupciones.'],
  'charlas-ted': [3, '#d72f21', 'Charlas<br>TED', 'Graba una explicación de treinta segundos. Escúchala una vez y ponle un título de seis palabras.',
    'Si tienes veinte diapositivas y todavía dudas de qué va tu charla, empieza aquí. Anderson te enseña a construirla alrededor de una idea.'],
  'hable-como-en-ted': [4, '#ffd364', 'Hable como<br>en TED', 'Cuenta un dato a un amigo a través de algo que hayas vivido. Pregúntale qué imagen se le quedó grabada.',
    'Si tu argumento se entiende pero se olvida enseguida, fíjate en cómo los ponentes usan historias para hacerlo memorable.'],
  'influencia': [5, '#141a21', 'Influencia', 'Elige una película sin mirar su puntuación. Mira después las estrellas y observa si cambian tus ganas de verla.',
    '¿Por qué te convence más una tienda cuando ves gente haciendo cola? Cialdini te ayuda a reconocer qué influye en un sí.'],
  'vender-es-humano': [6, '#f2e3bc', 'Vender es<br>humano', 'Antes de recomendar un libro, pregunta qué quiere resolver el lector. Elige un capítulo que responda a esa necesidad.',
    'Si te incomoda vender, empieza por Pink. Su propuesta parte de averiguar qué necesita la persona que tienes delante.'],
  'rompe-la-barrera-del-no': [7, '#ac281d', 'Rompe la<br>barrera del no', 'Haz una pregunta abierta sobre el día de alguien y cuenta mentalmente hasta tres antes de volver a hablar.',
    'Cuando alguien se cierra en banda, ¿qué dices después? Voss enseña a escuchar lo que hay detrás de una negativa.'],
  'conversaciones-cruciales': [8, '#f6e8cd', 'Conversaciones<br>cruciales', 'Busca en un mensaje tuyo una suposición sobre otra persona. Transfórmala en una pregunta que puedas hacerle.',
    'Si llevas días ensayando una conversación difícil, este libro te ayudará a separar lo que ocurrió de lo que interpretaste.'],
  'psicologia-del-dinero': [9, '#104535', 'La psicología<br>del dinero', 'Anota una fecha que le importe a alguien y programa un recordatorio para preguntarle cómo le ha ido.',
    'Para entender por qué dos personas con el mismo sueldo toman decisiones tan distintas. Housel explora el papel de la experiencia y las emociones.'],
  'hombre-mas-rico-de-babilonia': [10, '#ffc65a', 'El hombre más<br>rico de Babilonia', 'Busca algo que dejaste en una lista de deseos hace un mes. ¿Te sigue interesando? ¿Qué ha cambiado?',
    'Si buscas una primera lectura sobre el ahorro, las historias de Babilonia convierten una idea abstracta en decisiones cotidianas.'],
  'el-poder-de-los-habitos': [11, '#173f83', 'El poder de<br>los hábitos', 'Escribe una meta lejana en un sobre. Dentro, guarda una nota con la acción más pequeña que puedes hacer esta semana.',
    'Si repites una rutina sin saber por qué, Duhigg te ayuda a identificar qué la pone en marcha y qué recompensa buscas.'],
  'el-mundo-y-sus-demonios': [12, '#152545', 'El mundo y<br>sus demonios', 'Si quieres escribir mañana, deja el cuaderno abierto y un boli sobre la mesa antes de acostarte.',
    'Si una noticia parece demasiado buena para ser verdad, Sagan te da preguntas para distinguir las pruebas de las buenas historias.'],
  'feynman': [13, '#f6e1ba', '¿Está usted de<br>broma, Sr. Feynman?', 'Elige una frase que diría tu referente al entrar en una reunión. Ensáyala una vez en voz alta.',
    'Cuando te dé vergüenza hacer una pregunta sencilla, lee una aventura de Feynman. Su curiosidad empieza justo ahí.'],
  'cosmos': [14, '#261c4c', 'Cosmos', 'Cambia de lugar algo que suelas coger sin pensar. Observa cuándo lo buscas por primera vez.',
    'Si alguna vez has mirado el cielo y te has preguntado cómo sabemos lo que hay ahí arriba, Sagan te acompaña desde las primeras observaciones.'],
  'como-ganar-amigos': [null, null, null, 'Elige una noticia que te convenza y localiza el dato original. ¿Dice lo mismo que el titular?',
    'Si mientras alguien habla ya estás pensando en qué responder, Carnegie tiene una propuesta sencilla. Aprende a mostrar interés con una buena pregunta.'],
  'habitos-atomicos': [null, null, null, 'Graba una explicación de veinte segundos sobre cómo funciona una cremallera. Revísala despacio con una chaqueta delante.',
    'Si empiezas con fuerza los lunes y abandonas el jueves, prueba a cambiar lo que tienes a la vista. Clear te enseña por dónde empezar.'],
  'el-poder-de-tu-alter-ego': [null, null, null, 'Pon una taza junto a una linterna y dibuja su sombra. Antes de acercar la luz, predice qué cambiará.',
    'Para ese momento en que sabes qué hacer y te frena la inseguridad. Herman propone ensayar otra forma de actuar antes de un reto.'],
};
const rows = [
  ['como-leer-un-libro','aprender-a-aprender','charlas-ted','hable-como-en-ted','influencia','vender-es-humano'],
  ['rompe-la-barrera-del-no','conversaciones-cruciales','como-ganar-amigos','psicologia-del-dinero','hombre-mas-rico-de-babilonia','enfocate'],
  ['habitos-atomicos','el-poder-de-tu-alter-ego','el-poder-de-los-habitos','el-mundo-y-sus-demonios','feynman','cosmos'],
];
const bookmark = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 4q0-2 2-2h10q2 0 2 2v17l-7-5-7 5z"/></svg>';
const close = '<button class="lib-x" aria-label="Cerrar" autofocus>×</button>';
export function jacket(b) {
  const [tile, paper, title] = editions[b.id];
  const color = [0,4,6,8,10,13].includes(tile) ? '#151e24' : '#fff4d8';
  const face = b.image ? `<img src="${b.image}" alt="">` :
    `<span class="lib-print" style="background:${paper};color:${color}">
      <b style="font-size:${Math.min(18,158 / Math.max(...title.split('<br>').map(s=>s.length)))}cqw">${title}</b>
      <small>${esc(b.author)}</small>
      <span><img src="/assets/biblioteca/grabados.webp" style="left:-${tile%5*104+2}%;top:-${Math.floor(tile/5)*105+3}%" alt=""></span>
    </span>`;
  return `<span class="lib-cover" aria-hidden="true">${face}</span>`;
}

function volume(id) {
  const b = getProduct(id);
  const [, , , action, reason] = editions[id];
  const route = skills.find(s=>s.books.includes(id));
  return `<a class="lib-volume" href="/habilidades/${route.slug}/#libros" aria-label="${esc(b.title)} · ${esc(b.author)}"
    data-id="${id}" data-title="${esc(b.title)}" data-author="${esc(b.author)}" data-note="${esc(reason)}"
    data-action="${esc(action)}" data-shop="${esc(productUrl(b))}" data-retailer="${esc(b.retailer || '')}" data-affiliate="${isAffiliate() && !b.buyUrl}">
    ${jacket(b)}</a>`;
}

export function library(){
  return `<section class="library" aria-labelledby="lib-title">
    <div class="lib-bg" data-landscape aria-hidden="true"><noscript><img src="/assets/biblioteca/sala.webp" alt=""></noscript></div>
    <div class="lib-room">
      <div class="lib-guide">
        <div class="lib-heading">
          <span class="lib-overline">LectorLab &nbsp; / &nbsp; ${rows.flat().length} libros</span>
          <h1 id="lib-title">La biblioteca<br><em>de Peter</em></h1>
          <button class="lib-goal" aria-haspopup="dialog"><span>¿Qué quieres mejorar?</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
          <button class="club-entry" aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v14a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2zM12 6v12M6 12h12M8 8l8 8M16 8l-8 8"/></svg>
            Club de lectura <span class="club-count">0/${rows.flat().length}</span>
          </button>
        </div>
        <div class="lib-peter" aria-hidden="true"><img src="/assets/biblioteca/peter-0.webp" alt=""><img src="/assets/biblioteca/peter-1.webp" alt=""></div>
        <div class="lib-tip" hidden><span>Peter te recomienda</span><button class="lib-suggestion" aria-live="polite"></button><button class="lib-more">Otro libro ↻</button></div>
      </div>
      <div class="lib-collection">
        <div class="lib-tools"><span>Elige un libro</span>
          <button class="lib-zoom" aria-pressed="false" aria-label="Ampliar estantes"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6"/><path d="M10 7v6"/></svg></button>
          <button class="lib-list" aria-haspopup="dialog">${bookmark} Guardados <b>0</b></button>
          <button class="lib-motion" aria-label="Pausar animaciones"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg></button>
        </div>
        <div class="lib-case">
          <img src="/assets/biblioteca/baldas.webp" alt="" class="lib-wood">
          ${rows.map((row,i)=>`<div class="lib-row" role="group" aria-label="Estante ${i+1}" style="bottom:${[67,38,8.5][i]}%"><span class="lib-light"></span>${row.map(volume).join('')}</div>`).join('')}
        </div>
      </div>
    </div>
    <dialog class="lib-dialog lib-choices" aria-labelledby="lib-question">
      ${close}<h2 id="lib-question">¿Qué quieres mejorar?</h2>
      ${skills.map(s=>`<button data-route="/habilidades/${s.slug}/#ejercicio" data-goal="${s.slug}" data-books="${s.books.join(' ')}">${icon(s.icon)}<span>${esc(s.name)}</span><i aria-hidden="true">→</i></button>`).join('')}
      <button data-goal="">Explorar sin objetivo</button>
    </dialog>
    <dialog class="lib-dialog lib-saved" aria-labelledby="lib-saved-title">
      ${close}<h2 id="lib-saved-title">Mis libros</h2><p></p><div></div>
    </dialog>
    <dialog class="lib-dialog lib-detail" aria-labelledby="lib-name">
      ${close}<div class="lib-info">
        <div class="lib-art"></div>
        <div aria-live="polite">
          <span class="eyebrow lib-tag"></span>
          <h2 id="lib-name"></h2><p class="lib-author"></p>
          <p class="lib-note"></p>
          <div class="lib-audio"><span class="lib-reader" aria-hidden="true"><img src="/assets/biblioteca/peter-0.webp" alt=""></span></div>
          <button class="club-start" aria-haspopup="dialog"></button>
          <a class="lib-practice">Practicar esta habilidad →</a>
        </div>
      </div>
      <div class="lib-actions"><button class="lib-save">${bookmark}<span>Guardar</span></button>
        <a class="lib-shop" target="_blank" rel="noopener noreferrer"></a>
        <button class="lib-prev" aria-label="Libro anterior">←</button><button class="lib-next" aria-label="Libro siguiente">→</button>
      </div><small class="lib-status" role="status"></small>
    </dialog>
    <dialog class="lib-dialog club" id="club" aria-labelledby="club-title">
      ${close}
      <div class="club-layout">
        <div class="club-picture">
          <span class="p-scene p-club"><img class="p-back" src="/assets/planos/club.webp" loading="lazy" alt=""><img class="p-actor" src="/assets/planos/club-peter.webp" loading="lazy" alt=""></span>
          <div class="club-caption"></div>
        </div>
        <div class="club-page"></div>
      </div>
    </dialog>
  </section>`;
}
