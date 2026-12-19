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
    <g fill="#152d22"><rect height="14" width="7" x="38" rx="3.5" y="${y-7}"/><rect height="14" width="7" x="55" rx="3.5" y="${y-7}"/></g>
  </svg>`;
}

export function lectorApp() {
  return `<section class="ll-app section-pad" id="lectorapp" aria-labelledby="ll-app-title">
    <div class="ll-spread">
      <div class="ll-app-copy">
        <p class="eyebrow">02 / LectorApp · de LectorLab</p>
        <h2 id="ll-app-title">LectorApp<br><em>en la práctica.</em></h2>
        <p>En la costa de Bermeo te espera una caja con una fotografía dentro. ¿Qué recordarás de ella cuando cierres el libro?</p>
        <ul>
          <li>${guide('focus')} <span><b>Focus</b> te ayuda a distinguir los detalles.</span></li>
          <li>${guide('memo')} <span><b>Memo</b> te pide que recuerdes sin mirar.</span></li>
          <li>${guide('swift')} <span><b>Swift</b> te ayuda a encontrar tu ritmo de lectura.</span></li>
        </ul>
        <a class="btn btn-lime" href="https://app-lector-journal.vercel.app/">Abrir LectorApp <span aria-hidden="true">↗</span></a>
      </div>
      <article id="reto" aria-labelledby="ll-case" class="ll-case">
        <div class="ll-case-top"><span class="eyebrow">La caja del faro · Reto breve</span>${guide('memo')}</div>
        <h3 id="ll-case" tabindex="-1">Lee una vez.</h3>
        <p id="ll-scene">Leire abrió una caja atada con un cordón azul. Dentro encontró una fotografía de la bahía al anochecer. Al pie, alguien había escrito a lápiz «Mis hijas, de camino a casa».</p>
        <div id="ll-start" hidden><button class="btn" type="button">Ocultar y recordar <span aria-hidden="true">→</span></button></div>
        <noscript><details><summary>¿Qué era azul?</summary><p>El cordón que ataba la caja. Intenta contar la historia sin mirar.</p></details></noscript>
        <div id="ll-answers" hidden>
          <button type="button">La caja</button>
          <button type="button" data-correct>El cordón</button>
          <button type="button">La letra de la nota</button>
        </div>
        <div id="ll-result" hidden>
          <p>La pista estaba en «una caja atada con un cordón azul». Al recordar una escena podemos cambiar un detalle de sitio. ¿Cómo la contarías ahora?</p>
          <a class="btn" href="https://app-lector-journal.vercel.app/">Explorar los mundos <span aria-hidden="true">↗</span></a>
          <button class="ll-again" type="button">Volver a leer</button>
        </div>
        <small>Práctica de muestra adaptada de LectorApp. Sin registro.</small>
      </article>
    </div>
  </section>`;
}
