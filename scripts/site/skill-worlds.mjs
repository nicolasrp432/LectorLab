import { skills, getProduct } from '../../src/data/catalog.js';
import { esc, layout, icon } from './ui.mjs';
import { jacket, editions } from './library.mjs';
import { stories } from './skill-stories.mjs';

const art = s => '/assets/habilidades/' + s.slug + '.webp';
const href = s => '/habilidades/' + s.slug + '/';
const picture = (s,hero=false) => `<img src="${art(s)}" alt="" width="762" height="506" ${hero?'fetchpriority="high"':'loading="lazy" decoding="async"'}>`;
const arrow = '<span aria-hidden="true">↗</span>';

export function skillMap() {
  return `<section class="sw-map sw-width" id="habilidades" aria-labelledby="sw-map-title">
    <p class="sw-kicker">Las siete habilidades</p>
    <h2 id="sw-map-title">¿En qué momento<br><em>te reconoces?</em></h2>
    <div class="sw-grid">${skills.map(s=>`<a href="${href(s)}" data-skill="${s.slug}">
      ${picture(s)}<div><small>${stories[s.slug].place}</small><h3>${esc(s.name)}</h3>
      <p>${esc(stories[s.slug].teaser)}</p></div>${arrow}</a>`).join('')}</div>
  </section>`;
}

function choice(prompt, pairs) {
  return `<fieldset class="sw-choice"><legend>${esc(prompt)}</legend>
    ${pairs.map(([label,reply,advance])=>`<button type="button" ${advance?"data-advance":""} aria-pressed="false" data-reply="${esc(reply)}">${esc(label)}</button>`).join('')}
    <div class="sw-result" role="status"></div></fieldset>`;
}
const field = (label,hint) => `<label>${label}<input type="text" maxlength="160" placeholder="${hint}"></label>`;
const activities = {
  'leer-mejor': `<blockquote id="sw-passage" tabindex="-1">El barco se acercaba a las rocas. Inés encendió otra lámpara, pero el patrón siguió recto. Desde el agua, la luz se confundía con las casas del puerto. Entonces Inés tapó el haz dos veces con su abrigo. El patrón reconoció la señal y giró.</blockquote>
    <button class="sw-action" aria-controls="sw-passage" aria-expanded="true" data-hide>Ocultar y recordar</button>
    <div data-recall hidden>
      <label>¿Por qué giró el barco? ¿Qué cambió?<textarea rows="3" maxlength="600" placeholder="Lo que recuerdo es…"></textarea></label>
      <p role="status" data-note></p>
      <button class="sw-action" data-check>Contrastar con el relato</button>
      <fieldset hidden><legend>Marca lo que explicaste con tus palabras.</legend>
        ${['La luz se confundía con las casas.', 'Inés interrumpió el haz dos veces.', 'El patrón reconoció el parpadeo y giró.'].map(x=>`<label><input type="checkbox">${x}</label>`).join('')}
        <div class="sw-result" role="status"></div></fieldset>
    </div>`,
  'hablar-en-publico': `${field('Mi idea en una frase','Necesitamos un turno de preguntas.')}
    ${field('Un ejemplo','Hoy tres dudas se quedaron en el aire.')}
    ${field('Una petición','¿Reservamos los últimos cinco minutos?')}
    <div class="sw-controls"><button class="sw-action" data-clock>Iniciar ensayo</button>
    <time role="timer">01:00</time><button class="sw-link" data-reset>Reiniciar</button></div>
    <div class="sw-result" role="status"></div><small>Ensaya en voz alta. El cronómetro no graba audio.</small>`,
  vender: choice('¿Cómo empiezas?',[
    ['«Estas son las que más vendemos».','«Ah, vale. Creo que voy a seguir mirando». Aún te falta saber para qué las necesita. Prueba otra pregunta para descubrirlo.'],
    ['«¿Qué vas a hacer con ellas?»','«Voy en bici al cumpleaños de mi madre. Me queda una hora de camino y solo llevo esta cesta». Ahora puedes hablar del tamaño y del trayecto.',true],
    ['«Puedo dejarte el ramo grande más barato».','«Me preocupa más cómo llevarlo». Has bajado el precio antes de conocer su duda. Intenta preguntarle por sus planes.']
  ]) + choice('Va en bici y solo tiene una cesta. ¿Qué le ofreces?',[
    ['Un ramo pequeño. Probar si cabe antes de envolverlo.','«Este sí cabe. ¿Podemos protegerlo del viento?». La prueba le ha permitido decidir. Si no cabe, podéis acordar recogerlo otro día.'],
    ['Un ramo más grande con envío urgente incluido.','«Mi madre no estará en casa, vamos a comer fuera». Comprueba primero dónde y cuándo quiere entregarlo.']
  ]),
  comunicar: choice('¿Qué le dices a tu compañero?',[
    ['«Bueno, venga. Me quedo».','«¡Genial! Te paso también los anexos». Tu compañero sigue sin saber que tienes que irte. Vuelve a intentarlo y dile a qué hora sales.'],
    ['«Siempre lo dejas todo para el final».','«Pero si me lo acaban de pedir». Ahora estáis discutiendo de quién es la culpa. Prueba a preguntar qué necesitáis resolver hoy.'],
    ['«A las seis me voy. ¿Qué parte necesitan hoy?»','«Solo el resumen. Mañana podemos enviar el resto». Al aclarar el plazo aparecen otras formas de repartir la tarea.',true]
  ]) + choice('Solo necesitan el resumen. Te quedan dos minutos.',[
    ['«Te paso mis tres cifras ahora. ¿Puedes redactarlo tú?»','«Sí, con eso puedo cerrarlo». Has concretado qué aportas y quién se queda con el siguiente paso.'],
    ['«Haré lo que pueda».','«Entonces ¿espero a que me lo mandes?». Aclara qué puedes entregar antes de irte.']
  ]),
  dinero: `<div class="sw-cost">${[['Cuota al mes en €',12],['Entrada suelta en €',5],['Visitas al mes',2]].map(([label,n],i)=>`<label>${label}<input type="number" min="0" max="${i===2?1000:100000}" step="${i===2?1:0.01}" required value="${n}"></label>`).join('')}</div>
    <div class="sw-totals">${['Cuota anual','Entradas al año'].map(label=>`<div>${label}<b></b><span></span></div>`).join('')}</div>
    <div class="sw-result" role="status"></div><small>Ejemplo con el mismo uso cada mes, sin otros costes ni descuentos.</small>`,
  'foco-y-habitos': `${field('Después de…','dejar la taza del desayuno')}
    ${field('Voy a…','leer un párrafo')}
    ${field('Para facilitarlo, esta noche…','dejaré el libro junto al café')}
    <button class="sw-action" data-plan>Preparar mi plan</button>
    <div class="sw-result" role="status"></div><button hidden class="sw-link" data-download>Descargar mi plan en texto ↓</button>`,
  'pensar-como-cientifico': `<table><caption>Palabras recordadas de una lista de diez</caption>
    <thead><tr><th>Día</th><th>Sonido</th><th>Sueño</th><th>Aciertos</th></tr></thead>
    <tbody><tr><th>Lunes</th><td>Silencio</td><td>6 h</td><td>4 / 10</td></tr>
    <tr><th>Martes</th><td>Música</td><td>8 h</td><td>8 / 10</td></tr></tbody></table>` +
    choice('¿Qué probarías para aislar el efecto de la música?',[
      ['Repetir el martes con la misma lista y la misma canción.','Ya conoce la lista y sigues sin comparar con el silencio en las mismas condiciones. ¿Qué más cambió el martes?'],
      ['Alternar música y silencio con descanso similar y listas nuevas de dificultad parecida.','En cuatro pruebas imaginarias, con música recuerda 7 y 8 palabras. En silencio, 8 y 7. El promedio es idéntico. Estos datos no bastan para atribuir la mejora a la música.'],
      ['Preguntar a sus amigos si estudian mejor con música.','Obtendrás opiniones útiles para hacer más preguntas. Te sigue faltando observar a Leo en condiciones comparables.']
    ])
};

function book(id,s) {
  const b=getProduct(id);
  return `<a class="sw-book" href="/habilidades/?objetivo=${s.slug}&amp;libro=${id}">
    ${jacket(b)}<div><h3>${esc(b.title)}</h3><small>${esc(b.author)}</small>
    <p>${esc(editions[id][4])}</p><span class="sw-link">Abrir en la biblioteca ${arrow}</span></div></a>`;
}

export function skillPage(s,i) {
  const w=stories[s.slug], prev=skills.at(i-1), next=skills[(i+1)%skills.length];
  if (!activities[s.slug]) throw Error('Falta el reto de '+s.slug);
  const body=`<article class="sw sw-${s.slug}" style="--deep:${w.ink};--sun:${w.light}">
    <header class="sw-hero">
      <div class="sw-scene">${picture(s,true)}</div>
      <div class="sw-width">
        <p class="sw-kicker">${icon(s.icon)} ${esc(s.name)}</p>
        <h1>${esc(w.title[0])} <em>${esc(w.title[1])}</em></h1>
        <p class="sw-lead">${esc(w.lead)}</p>
        <div class="sw-controls"><a class="sw-action" href="#ejercicio">${esc(w.invitation)} <span aria-hidden="true">↓</span></a>
        <a class="sw-link" href="#libros">Ver los libros</a></div>
      </div>
      <nav class="sw-rail sw-width" aria-label="Explorar habilidades">
        <a class="sw-index" href="/habilidades/#habilidades"><span aria-hidden="true">☷</span> Todas las habilidades</a>
        <span class="sw-place">${esc(w.place)}</span>
        <span>0${i+1} / 07</span>
        <a class="sw-round" href="${href(prev)}" aria-label="Anterior, ${esc(prev.name)}">←</a>
        <a class="sw-round" href="${href(next)}" aria-label="Siguiente, ${esc(next.name)}">→</a>
      </nav>
    </header>
    <section class="sw-cases sw-width">
      <div><p class="sw-kicker">En la vida real</p><h2>¿Dónde lo <br><em>notarías?</em></h2></div>
      <div>${w.cases.map(([area,moment,before,after,signal],j)=>`<details name="moments" ${j?'':'open'}>
        <summary><span>${esc(area)}</span>${esc(moment)}</summary>
        <div class="sw-change"><h3>El primer impulso</h3><p>${esc(before)}</p>
        <h3>Prueba esto</h3><p>${esc(after)}</p><p class="sw-signal">${esc(signal)}</p></div>
      </details>`).join('')}</div>
    </section>
    <section id="ejercicio" class="sw-work" data-skill="${s.slug}">
      <div class="sw-width">
        <div><p class="sw-kicker">El reto de Peter</p><h2>${esc(w.challenge)}</h2>
          <p>${esc(w.guide)}</p>
          <aside><img src="/assets/peter-reading-cutout.webp" width="850" height="1062" loading="lazy" alt="Peter"><p>${esc(w.tip)}</p></aside>
        </div>
        <div class="sw-sheet">
          <noscript><p>Para hacer el reto en pantalla activa JavaScript. También puedes probar el ejercicio de abajo en papel.</p></noscript>
          <div class="sw-interactive" hidden>${activities[s.slug]}</div>
          <h3>Para probar hoy</h3><p>${esc(w.today)}</p>
          <a class="sw-link" href="/laboratorio/mesa/">Abrir mi laboratorio ${arrow}</a>
        </div>
      </div>
    </section>
    <section id="libros" class="sw-books sw-width">
      <p class="sw-kicker">La selección de Peter</p>
      <h2>Para seguir <em>leyendo.</em></h2>
      <div class="sw-count-${s.books.length}">${s.books.map(id=>book(id,s)).join('')}</div>
    </section>
    <a class="sw-next" href="${href(next)}">${picture(next)}
      <div class="sw-width"><span class="sw-kicker">Siguiente habilidad · ${esc(stories[next.slug].place)}</span>
      <strong>${esc(next.name)} ${arrow}</strong></div></a>
  </article>`;
  return {path: 'habilidades/'+s.slug+'/index.html', html:layout({
    title:s.name+' · '+w.title.join(' ')+' — LectorLab', description:w.lead+' '+w.invitation+' en LectorLab.',
    path:href(s), entry:'/src/skill.js', active:'skills',page:'skill',body
  })};
}
