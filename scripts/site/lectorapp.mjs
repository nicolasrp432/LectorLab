import { appRoute, appHome, welcome } from './lighthouse.mjs';
import { harbour, appOpening } from './harbour.mjs';

/** Siluetas de AppLectorJournal, components/quests/Guide.tsx. */
const guides = {
  focus: ['#a3c632',55,'M18 94V42a32 32 0 0 1 64 0v52Q82 104 50 104T18 94'],
  memo: ['#e99b92',65,'M24 55C22 14 76 9 77 54C105 56 106 100 80 101H22C-5 100-5 59 24 55'],
  swift: ['#f08d48',61,'M37 20Q50-1 63 20L93 82Q99 102 81 102H19Q1 102 7 82Z'],
};
export function guide(name) {
  const [color,y,path] = guides[name];
  return `<svg class="ll-guide ll-${name}" viewBox="0 0 100 112" aria-hidden="true">
    <ellipse cx="50" cy="102" rx="39" ry="5" fill="#192612" opacity=".14"/>
    <path d="${path}" fill="${color}"/>
    <g class="ll-eyes" fill="#152d22"><rect height="14" width="7" x="38" rx="3.5" y="${y-7}"/><rect height="14" width="7" x="55" rx="3.5" y="${y-7}"/></g>
    ${name === 'memo' ? '<path class="ll-smile" d="M37 67Q41 58 45 67M55 67Q59 58 63 67M46 74Q50 78 54 74" stroke="#152d22" fill="none" stroke-width="3.6" stroke-linecap="round"/>' : ''}
  </svg>`;
}

export function lectorApp() {
  return `<section class="ll-app section-pad" id="lectorapp" aria-labelledby="ll-app-title">
    <div class="ll-spread">
      <div class="ll-app-copy">
        <p class="eyebrow">02 / LectorApp · de LectorLab</p>
        <h2 id="ll-app-title">LectorApp<br><em>en la práctica.</em></h2>
        <p>En la costa de Bermeo, Memo te propone recordar un detalle. En LectorApp te esperan más historias para practicar con los tres guías.</p>
        <a class="btn btn-lime" href="${appHome}?utm_source=lectorlab&amp;utm_medium=referral&amp;utm_content=presentacion" referrerpolicy="no-referrer">Abrir LectorApp <span aria-hidden="true">↗</span></a>
      </div>
      <div class="ll-crew">
        <ul>
          <li>${guide('focus')} <span><b>Focus</b> te ayuda a distinguir los detalles.</span></li>
          <li>${guide('memo')} <span><b>Memo</b> te pide que recuerdes sin mirar.</span></li>
          <li>${guide('swift')} <span><b>Swift</b> te ayuda a encontrar tu ritmo de lectura.</span></li>
        </ul>
      </div>
    </div>
  </section>`;
}

export function firstPractice() {
  return `<div class="ll-dock" id="reto">
    <article aria-labelledby="ll-caption" class="ll-case" data-phase="read">
      <header class="ll-case-top">
        <div>
          <div class="ll-step"><span class="ll-skill">Memoria</span> <span class="ll-count">1 de 3</span><i aria-hidden="true"></i></div>
          <h3 id="ll-caption"><span>La caja <em>del faro</em></span><span hidden>El reloj <em>del puerto</em></span></h3>
        </div>
        <div class="ll-seat" aria-hidden="true">
          <div class="voy-memo">${guide('memo')}
            <svg class="ll-sparks" viewBox="0 0 100 112" fill="currentColor">
              <path d="M18 17Q18 7 11 7Q18 7 18-3Q18 7 25 7Q18 7 18 17"/>
              <path d="M83 29Q83 14 73 14Q83 14 83-1Q83 14 93 14Q83 14 83 29"/>
              <circle cx="100" cy="33" r="3"/><circle cx="2" cy="28" r="3"/>
            </svg>
          </div>
        </div>
      </header>
      <div class="ll-page">
        <h4 id="ll-case" tabindex="-1">Lee con calma. Luego te haré una pregunta.</h4>
        <p id="ll-scene">Leire abrió una caja atada con un cordón azul. Dentro encontró una fotografía de la bahía al anochecer. Al pie, alguien había escrito a lápiz «Mis hijas, de camino a casa».</p>
        <div id="ll-start" hidden><button class="btn" type="button">Ocultar y recordar <span aria-hidden="true">→</span></button><button type="button" class="ll-saved" hidden>Ver mi sello del faro</button></div>
        <noscript><details><summary>¿Qué era azul?</summary><p>El cordón que ataba la caja. Intenta contar la historia sin mirar.</p></details></noscript>
        <div id="ll-answers" hidden>
          <button type="button">La caja</button>
          <button type="button" data-correct>El cordón</button>
          <button type="button">La letra de la nota</button>
        </div>
        <div id="ll-result" hidden>
          <p class="ll-reason"></p>
          <blockquote>«Una caja atada con un <strong>cordón azul</strong>»</blockquote>
          ${harbour()}
          <div class="ll-actions">
            <a class="btn ll-continue" href="${appRoute}" referrerpolicy="no-referrer" hidden>Mi sello y mi ruta <span aria-hidden="true">→</span></a>
            <button class="ll-again" type="button">Volver a leer</button>
          </div>
        </div>
      </div>
      <footer class="ll-note"><span>Con Memo · LectorApp</span> <span>Sin registro</span></footer>
      <p class="ll-destination" hidden>Adelanto del paso 10. Si eres nuevo, empiezas en el paso 1.</p>
    </article>
    <button class="ll-replay" hidden type="button"><span aria-hidden="true">↶</span> Repetir el viaje</button>
  </div>
  ${welcome(guide('memo'))}
  ${appOpening()}`;
}
