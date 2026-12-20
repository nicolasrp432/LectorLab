/** The three beats are a readable short story even without scripts. */
export function peterJourney() {
  const chapters = ['Una pregunta', 'Una idea', 'Una pequeña prueba'];
  const actors = ['Peter escucha a su amigo con el libro abierto','El zorro abraza su cuaderno con tristeza','Peter cierra el libro y escucha','El zorro se anima a contar lo que pasó'];
  const sprite = n => `<img src="/assets/muelle-${n}.webp" width="604" height="677" alt="${actors[n]}" loading="lazy" decoding="async">`;
  return `<section class="reading-story" id="historia" aria-labelledby="story-title">
    <div class="night-frame" id="peter">
      <div class="night-pan" aria-hidden="true">
        <img src="/assets/bermeo-noche.webp" width="1672" height="941" alt="" loading="lazy">
        <span class="night-light"></span>
        ${Array.from({length:12},(_,i)=>`<i style="left:${(i*41)%88+6}%;top:${(i*17)%40+3}%"></i>`).join('')}
      </div>
      <h2 id="story-title"><span aria-hidden="true">✦</span> El método LectorLab</h2>
      <div class="night-cast">
        <div class="night-actor otter">${sprite(0)}${sprite(2)}</div>
        <div class="night-actor fox">${sprite(1)}${sprite(3)}</div>
        <img class="night-duo" alt="Peter señala una idea en el libro mientras su amigo toma nota" src="/assets/peter-friend-cutout.webp" width="1100" height="733" loading="lazy">
        <span class="night-spark" aria-hidden="true"><svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 0Q11 9 20 10Q11 11 10 20Q9 11 0 10Q9 9 10 0"/></svg></span>
        <div class="night-words" role="status">Hoy me quedé en blanco al hablar en clase.</div>
      </div>
      <div class="night-lines">
        <article data-story-step>
          <h3>¿Cómo ayudo<br>a <em>mi amigo?</em></h3>
          <button type="button" data-scene="1">Ver qué leyó Peter <span aria-hidden="true">→</span></button>
        </article>
        <article data-story-step>
          <h3>Antes de dar<br>consejos, <em>pregunta.</em></h3>
          <button type="button" data-scene="2">Probar la idea <span aria-hidden="true">→</span></button>
        </article>
        <article data-story-step>
          <h3>¿Qué le <em>dirías tú?</em></h3>
          <div class="night-options">
            <button type="button" data-scene="3">Te diré lo que hago yo.</button>
            <button type="button" data-scene="4">¿Quieres que te escuche?</button>
          </div>
          <noscript><p>«¿Quieres que te escuche?» Peter cierra el libro y deja que su amigo termine de hablar.</p><a href="#viaje">Explorar el libro →</a></noscript>
        </article>
        <article hidden>
          <h3>Peter tenía<br><em>un consejo.</em></h3>
          <button type="button" data-scene="2">Probar otra respuesta <span aria-hidden="true">↻</span></button>
        </article>
        <article hidden>
          <h3>Peter cierra el libro.<br><em>Y escucha.</em></h3>
          <a href="#viaje">Explorar el libro <span aria-hidden="true">↓</span></a>
          <button type="button" class="night-again" data-scene="0">Volver a jugar ↻</button>
        </article>
      </div>
      <div class="night-steps" role="group" aria-label="Pasos del método">
        ${chapters.map((title,i)=>`<button type="button" data-scene="${i}"><span>0${i+1}</span> ${title}</button>`).join('')}
      </div>
    </div>
  </section>`;
}

export function rocketJourney() {
  return `<section class="rocket-section section-pad" id="cohete" aria-labelledby="rocket-title">
    <div class="rocket-copy"><p class="eyebrow">06 / LA HISTORIA DE LECTORLAB</p><h2 id="rocket-title">Una conversación.<br>Un proyecto.<br><em>Hasta la Luna.</em></h2><p>Detrás de un despegue hay conocimiento, pruebas y errores. Detrás de lo que quieres aprender, también.</p><p>No necesitas saberlo todo para empezar.<br>Necesitas una dirección y un primer paso.</p><a class="text-link text-link--light" href="#inicio">Volver al principio <span aria-hidden="true">↑</span></a></div>
    <div class="rocket-stage" aria-hidden="true">
      <span class="flight-label">DE LA CURIOSIDAD A LA PRÁCTICA</span>
      <svg class="rocket-svg" viewBox="0 0 600 600">
        <defs><radialGradient id="moon-light" cx="30%" cy="25%"><stop stop-color="#eaff9c"/><stop offset="1" stop-color="#b6d831"/></radialGradient><linearGradient id="rocket-metal" x1="0" x2="1"><stop stop-color="#bcbdb4"/><stop offset=".4" stop-color="#f5f3ea"/><stop offset="1" stop-color="#c9c9c0"/></linearGradient></defs>
        <circle class="orbit-track" cx="300" cy="300" r="245"/>
        <circle class="moon" cx="500" cy="100" r="62"/>
        <circle class="moon-crater" cx="480" cy="85" r="10"/><circle class="moon-crater" cx="520" cy="118" r="7"/>
        <path id="rocket-path" class="rocket-path" d="M60 540 C 120 380, 300 420, 330 280 S 430 120, 470 140"/>
        <g class="stars"><circle cx="90" cy="90" r="2"/><circle cx="220" cy="60" r="1.5"/><circle cx="330" cy="140" r="2"/><circle cx="560" cy="260" r="1.5"/><circle cx="160" cy="250" r="1.5"/><circle cx="420" cy="330" r="2"/><circle cx="540" cy="470" r="1.5"/></g>
        <g id="rocket" class="rocket"><path class="rocket-flame" d="M-9 22 Q-8 40 0 56 Q8 40 9 22 Z"/><path class="rocket-body" d="M0 -38 C14 -26 16 -6 14 22 L-14 22 C-16 -6 -14 -26 0 -38 Z"/><circle class="rocket-window" cx="0" cy="-8" r="6"/><path class="rocket-fin" d="M-14 8 L-26 26 L-14 22 Z M14 8 L26 26 L14 22 Z"/></g>
        <text x="25" y="585" class="launch-caption">EMPIEZA AQUÍ</text>
      </svg>
      <span class="flight-note">Un pequeño paso también cuenta.</span>
    </div>
  </section>`;
}
