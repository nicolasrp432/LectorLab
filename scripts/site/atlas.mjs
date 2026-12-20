import { seal, appHome } from './lighthouse.mjs';

// This is the order of the five themes in LectorApp's worldKit. The valley
// has its own entry point in CoastHome. Indices here are editorial only.
export const worlds = [
  { title:'El despertar', skill:'Memoria', place:'La caja del faro', guide:'Memo', stamp:'El faro de Bermeo',
    img:'costa-lectorapp', alt:'La bahía de Bermeo, con su faro y un velero entre los pinos.',
    quote:'Leire acaba de abrir una caja. Si cierras los ojos, ¿qué detalle de la historia se queda contigo?',
    after:'Ya tienes el sello del faro. Desde aquí se oye el silbato de un tren. ¿Subimos?',
    color:'#123e34', light:'#ffdb92', line:'M23 215Q40 162 122 173T228 146Q272 94 360 73' },
  { title:'El ritmo', skill:'Fluidez y comprensión', place:'El tren de las voces', guide:'Swift', stamp:'Billete de cobre',
    img:'atlas/mundo-2', alt:'Un tren de vapor cruza un viaducto entre montañas de otoño.',
    quote:'El tren ya sale. Lee de dos en dos palabras con Swift y descubre qué lleva Leire en el bolsillo.',
    color:'#54291e',light:'#ffcf98', line:'M17 130C83 108 163 252 212 144S336 55 382 130',
    read:'Es octubre. / Leire sube / al tren / de vapor. / En casa / ha dejado / el mapa. / Una cinta / sin título / viaja escondida / en su / bolsillo izquierdo.',
    prompt:'¿Qué lleva Leire en el bolsillo?', choices:['El mapa','Una cinta sin título','El billete'], answer:1,
    hint:'Vuelve a leer en parejas de palabras. Fíjate en lo que dejó en casa.', why:'El mapa se quedó en casa. Leíste por grupos de palabras y seguiste el hilo.' },
  { title:'La concentración', skill:'Atención selectiva', place:'La señal del bosque', guide:'Calm', stamp:'Hoja de jade',
    img:'atlas/mundo-3', alt:'Una cascada escalonada cae en un claro de helechos y abetos.',
    quote:'Entre los árboles, varias señales apuntan en direcciones distintas. Calm sabe cuál mirar. ¿Y tú?',
    color:'#123637',light:'#a1ebc3',line:'M23 229C39 89 166 248 200 138S288 136 372 80',
    read:'→ → ← → →', prompt:'¿Hacia dónde apunta la flecha central?', choices:['A la izquierda','A la derecha'],answer:0,
    hint:'Mira solo la tercera flecha. Las otras cuatro intentan distraerte.', why:'La flecha central va a la izquierda. Elegiste la señal que importaba entre cuatro distracciones.' },
  { title:'Las conexiones', skill:'Asociación y memoria', place:'La biblioteca del puente', guide:'Loci',stamp:'Llave de tinta',
    img:'atlas/mundo-4',alt:'Una biblioteca de piedra al otro lado de un puente cubierto de glicinias.',
    quote:'Una llave, un libro y una flor. Guarda cada cosa en un rincón de la biblioteca. Loci te ayudará a volver.',
    color:'#392844',light:'#ecc4ff',line:'M20 220Q92 91 143 154T241 135T379 103',
    read:'La llave está bajo el arco. El libro descansa en el banco. La flor asoma por la ventana.',
    prompt:'Imagina que vuelves al arco. ¿Qué encuentras?', choices:['La flor','El libro','La llave'],answer:2,
    hint:'Recorre la escena otra vez. Dale a cada objeto un lugar en tu imaginación.',why:'La llave estaba bajo el arco. Asociar un objeto con un lugar te da una pista para recuperarlo.' },
  { title:'El dominio', skill:'Lectura crítica', place:'La noche del relevo', guide:'Boss',stamp:'Estrella polar',
    img:'atlas/mundo-6',alt:'Una cúpula iluminada frente a picos nevados bajo las constelaciones.',
    quote:'Dos destellos en el cielo y una nota en el observatorio. Con Boss tendrás que separar lo que sabes de lo que supones.',
    color:'#152342',light:'#ffda91',line:'M20 174C100 288 132 72 197 141S315 97 366 60',
    read:'Leire anotó dos destellos al norte. La cúpula ya estaba abierta cuando llegó. El registro no indica quién la abrió.',
    prompt:'«Leire abrió la cúpula». ¿Qué permite concluir la nota?',choices:['Lo confirma','Lo contradice','Faltan datos'],answer:2,
    hint:'Sabemos cómo estaba la cúpula al llegar. ¿Sabemos quién la abrió antes?',why:'La cúpula ya estaba abierta, pero la nota no identifica a la persona que la abrió.' },
];

const symbols = [
  '',
  // Copper ticket and viaduct
  `<path fill="#f3a448" d="M37 241L171 89l41 60 43-47 102 139Z"/><path fill="#99401d" d="M53 210h294v109H53z"/>
  <path fill="#ffd28b" d="M94 310v-39a28 28 0 0 1 56 0v60zm76 28v-67a30 30 0 0 1 60 0v67zm80-17v-50a28 28 0 0 1 56 0v40z"/>
  <g transform="rotate(-16 200 178)"><path fill="#903618" stroke="#fff1d2" stroke-width="6" d="M92 124h216v34a18 18 0 0 0 0 36v34H92v-34a18 18 0 0 0 0-36z"/>
  <path stroke="#ffe0a6" d="M247 128v95" stroke-width="4" stroke-dasharray="6 6"/><path fill="#fff1bf" d="M135 159h46v-11h-7v-8h32v8h-5v42h-70v-12h5zm11-14h14v22h-14zm44 14v14h9v-14z" fill-rule="evenodd"/>
  <g fill="#ffc15b"><circle cx="148" cy="199" r="8"/><circle cx="171" cy="199" r="8"/><circle cx="193" cy="199" r="8"/><path d="M263 146h18v60h-18z"/></g></g>`,
  // Jade leaf
  `<path fill="#7fbda1" d="M50 163l44 35 19-40 76 90 107-87 53 36v147H50z"/>
  <path fill="#1e735b" d="M65 190l65 49 81 74 107-99 28 18v115H47z"/>
  <path fill="#135044" stroke="#ffedc8" stroke-width="6" d="M121 271Q74 139 279 102Q315 282 121 271Z"/>
  <path fill="#76bf83" d="M126 265L275 108Q308 276 126 265Z"/>
  <path d="M93 302l161-170m-107 113-3-54m38 16 1-54m-22 81 63 1m-28-40 58-2" stroke="#fff2c9" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  // Ink key over an open book
  `<path fill="#bc91bf" d="M56 265V154Q170 64 200 187Q236 59 344 160v190H56Z"/>
  <path fill="#49345b" d="M72 201q67-28 128 8 62-37 128-7v98q-73-20-128 8-54-29-128-8Z"/>
  <path stroke="#f1cfdb" fill="none" stroke-width="5" d="M200 213v93M83 253q51-14 103 11m29 0q68-25 103-11M83 273q51-14 103 11m29 0q68-25 103-11"/>
  <g transform="rotate(42 200 180)" fill="none" stroke="#ffda87" stroke-width="17">
  <circle cx="200" cy="132" r="38"/><path d="M200 171v113m-3-13h34m-30-28h21"/></g>`,
  // Polar star
  `<path fill="#1d315a" d="M50 50h300v300H50z"/><path fill="#728bb4" d="M49 246l83-66 59 83 63-89 95 85v95H50Z"/>
  <path fill="#f4e4cc" d="M254 174l-32 46 32-19 25 14zM132 180l-44 35 40-12 26 9z"/>
  <path fill="#132443" d="M52 255l65-27 90 64 78-49 63 39v80H50z"/>
  <path fill="#f2ad50" d="M132 103l67 41 73-43-42 71 38 68-67-36-72 38 41-69z"/>
  <path fill="#fff3cd" d="M200 65l21 86 82 22-82 21-21 85-22-85-80-21 80-22z"/><circle cx="200" cy="173" r="12" fill="#ffc768"/>
  <g fill="#ffe5ae"><circle cx="97" cy="142" r="4"/><circle cx="267" cy="278" r="4"/><circle cx="152" cy="109" r="3"/><circle cx="294" cy="140" r="4"/></g>`
];

export function badge(w,i) {
  return seal('atlas'+i, i+1, w.stamp, w.color, symbols[i] || undefined);
}
const arrow = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
const book = '<svg aria-hidden="true" width="20" height="22" viewBox="0 0 22 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="2" width="16" height="20" rx="2"/><circle cx="11" cy="10" r="4"/><path d="M7 17h8m-8-7h8m-4-4q-3 4 0 8 3-4 0-8z"/></svg>';

function card(w,i,guide) {
  return `<figure class="at-card" data-world="${i}" style="--ink-at:${w.color};--foil:${w.light}">
    <div class="at-print">
      <img src="/assets/${w.img}.webp" loading="lazy" decoding="async" alt="${w.alt}" draggable="false">
      <svg class="at-trail" aria-hidden="true" viewBox="0 0 400 280" fill="none" preserveAspectRatio="none">
        <path d="${w.line}" stroke="var(--ink-at)" opacity=".75" stroke-width="2.4" stroke-dasharray="3 7" stroke-linecap="round"/>
        <circle cx="0" cy="0" opacity="0" r="5" fill="#ffe58c" stroke="var(--ink-at)" stroke-width="2"/>
      </svg>
      <span class="at-guide">${guide(w.guide.toLowerCase())}</span>
      <span class="at-number">N.º 0${i+1}</span>
    </div>
    <figcaption><span>Con ${w.guide}</span><strong>${w.place}</strong></figcaption>
    <div class="at-medal">${badge(w,i)}</div>
  </figure>`;
}

function copy(w,i) {
  const [article,name] = w.title.split(' ');
  return `<article data-bg="${w.color}" data-foil="${w.light}" data-stamp="${w.stamp}" data-name="${w.title}">
    <p class="at-label">Mundo 0${i+1} <span></span> ${w.skill}</p>
    <h3>${article} <em>${name}</em></h3>
    <div class="at-quote">
      <span class="at-peter"><img loading="lazy" src="/assets/peter-reading-cutout.webp" alt=""></span>
      <div><b>Peter</b><p>${w.quote}</p>${w.after?`<p hidden>${w.after}</p>`:''}</div>
    </div>
    ${i ? `<template>
      <div class="at-text">${i===2?'<span class="at-arrows" aria-label="Derecha, derecha, izquierda, derecha, derecha">'+w.read+'</span>':w.read.split(' / ').map(t=>'<span>'+t+'</span>').join(' ')}</div>
      <p class="at-question">${w.prompt}</p>
      <div class="at-options">${w.choices.map((v,k)=>`<button type="button" ${k===w.answer?'data-right':''}>${v}</button>`).join('')}</div>
      <p class="at-help" role="status" data-hint="${w.hint}" data-why="${w.why}"></p>
    </template>`:''}
  </article>`;
}

export function atlas(guide) {
  return `<section class="atlas ll-app" id="lectorapp" tabindex="-1" aria-labelledby="ll-app-title">
    <div class="at-grid">
      <header class="at-heading">
        <h2 id="ll-app-title"><svg viewBox="-25 -25 50 50" width="42" height="42" aria-hidden="true">
          <circle r="17" stroke="currentColor" fill="none"/><circle r="21" stroke="currentColor" fill="none" stroke-dasharray="1 3"/>
          ${[0,90,180,270].map(a=>`<path transform="rotate(${a})" d="M0 -25L5 0H-5Z" fill="currentColor"/><path transform="rotate(${a})" d="M0 -23L4 0H0Z" fill="var(--at-bg)"/>`).join('')}
        </svg><span>LectorApp</span> <em>Atlas de los cinco mundos</em></h2>
        <button type="button" class="at-book" hidden>${book} Pasaporte <span>0/5</span></button>
      </header>
      <div class="at-story">
        <div class="at-copy">${worlds.map(copy).join('')}</div>
        <div class="at-actions ll-app-copy">
          <button type="button" class="btn at-play" hidden>Probar el reto ${arrow}</button>
          <a href="${appHome}?utm_source=lectorlab&amp;utm_medium=referral&amp;utm_content=presentacion" referrerpolicy="no-referrer">Abrir LectorApp <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <div class="at-stage">
        <div class="at-deck">${worlds.map((w,i)=>card(w,i,guide)).join('')}</div>
      </div>
      <nav class="at-nav" aria-label="Explorar los cinco mundos" hidden>
        <button type="button" class="at-prev" aria-label="Mundo anterior">${arrow}</button>
        <div class="at-stops">${worlds.map((w,i)=>`<button type="button" data-to="${i}" aria-label="${w.title}"><span></span><b>${w.title}</b></button>`).join('')}</div>
        <button type="button" class="at-next" aria-label="Mundo siguiente">${arrow}</button>
      </nav>
      <div class="visually-hidden at-live" role="status"></div>
    </div>
    <dialog id="at-window" aria-labelledby="at-title">
      <button type="button" class="at-close" aria-label="Cerrar">×</button>
      <div class="at-body"></div>
    </dialog>
  </section>`;
}
