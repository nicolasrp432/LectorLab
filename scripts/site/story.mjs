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
