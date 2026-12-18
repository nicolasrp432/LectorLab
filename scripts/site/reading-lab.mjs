import { layout, esc } from "./ui.mjs";
import { kit, productUrl } from "../../src/data/catalog.js";
import { chapterOne } from "../../src/data/reading.js";

export function readingLab() {
  const body = `
  <div class="rl">
    <nav class="crumbs" aria-label="Migas"><a href="/laboratorio/">Laboratorio</a><span>/</span><span aria-current="page">Después de leer</span></nav>
    <div class="rl-spread">
      <div class="rl-cover">
        <p class="eyebrow">Laboratorio de lectura</p>
        <h1>Después<br><em>de leer.</em></h1>
        <img src="/assets/despues-de-leer/brujula.webp" width="270" height="270" alt="">
        <p>Una pregunta. Una idea.<br>Una pequeña prueba.</p>
        <a href="${productUrl(kit)}#adelanto" class="text-link">Hojear el capítulo gratis ↗</a>
      </div>
      <section class="rl-sheet" aria-label="Sesión de lectura">
        <ol class="rl-track">${['Leer','Recordar','Contrastar','Aplicar'].map((step,i)=>`<li${i===0?' aria-current="step"':''}>${step}</li>`).join('')}</ol>
        <form id="rl-form">
          <div data-panel>
            <p class="rl-kicker" id="rl-chapter">Capítulo 01 · Ficción · 3 min</p>
            <h2 tabindex="-1" id="rl-title">${esc(chapterOne.title)}</h2>
            <p class="rl-scene" id="rl-scene">${esc(chapterOne.scene)}</p>
            <p class="rl-prompt" id="rl-question">${esc(chapterOne.question)}</p>
            <noscript>Activa JavaScript para practicar o tapa el texto y escribe tu respuesta en papel.</noscript>
          </div>
          <div data-panel hidden>
            <p class="rl-kicker">02 / Sin mirar</p><h2 tabindex="-1">¿Qué recuerdas?</h2>
            <p id="rl-prompt"></p>
            <label for="rl-recall">Reconstruye la escena y responde con tus palabras.</label>
            <textarea required id="rl-recall" rows="4" maxlength="1200"></textarea>
            <details><summary>Necesito una pista</summary><p>Recuerda la última frase. ¿Qué detalle podría cambiar tu primera respuesta? Si te falta una pieza, vuelve a leer la escena.</p></details>
          </div>
          <div data-panel hidden>
            <p class="rl-kicker">03 / Revisa tu interpretación</p><h2 tabindex="-1">¿Qué cambiarías?</h2>
            <div id="rl-choice">
              <p>Antes de responder a Raúl, ¿qué sabes con certeza?</p>
              <div class="rl-options">${['Nadie leyó los correos.','Raúl ya había avisado dos veces.','La furgoneta estaba reservada.'].map(x=>`<button type="button" aria-pressed="false">${x}</button>`).join('')}</div>
              <p id="rl-feedback" role="status"></p>
            </div>
            <div id="rl-comparison">
              <details><summary>Volver a la escena</summary><p id="rl-original"></p></details>
              <h3>Tu respuesta</h3><p class="rl-writing" id="rl-written"></p>
              <h3>Una respuesta posible</h3><p id="rl-answer"></p>
              <label for="rl-contrast">¿Qué mantienes o qué matizarías?</label>
              <textarea required id="rl-contrast" rows="3" maxlength="1200"></textarea>
            </div>
          </div>
          <div data-panel hidden>
            <p class="rl-kicker">04 / Tu semana</p><h2 tabindex="-1">Haz una prueba.</h2>
            <p id="rl-task"></p>
            <label for="rl-action">¿Qué vas a hacer?</label><textarea id="rl-action" rows="2" required maxlength="600"></textarea>
            <label for="rl-cue">¿Cuándo y dónde?</label><input id="rl-cue" type="text" required maxlength="300" placeholder="El lunes, al abrir la reunión…">
            <label for="rl-date">Fecha de revisión (opcional)</label><input id="rl-date" type="date" max="9999-12-31">
          </div>
          <div data-panel hidden>
            <p class="rl-kicker">Sesión completa</p><h2 tabindex="-1">Tu idea, en práctica.</h2>
            <p class="rl-prompt" id="rl-lesson"></p>
            <dl id="rl-result"></dl>
            <div class="rl-tools">
              <button type="button" class="btn" id="rl-board">Llevar a Mi laboratorio ↗</button>
              <button type="button" id="rl-notes">Descargar notas</button>
              <button type="button" id="rl-json">Copia JSON</button>
              <button type="button" id="rl-calendar">Añadir al calendario</button>
            </div>
            <p class="rl-note">El tablero añade tu prueba a las que tengas guardadas en este navegador. Descarga una copia para conservarla.</p>
            <a class="text-link" href="${productUrl(kit)}#kit">Descubrir el pack de ${kit.price} ↗</a>
          </div>
          <p role="status" id="rl-status"></p>
          <div class="rl-nav">
            <button type="button" id="rl-prev" hidden>← Volver</button>
            <button class="btn btn-lime" id="rl-next">Ocultar y recordar →</button>
            <button type="button" id="rl-reset" hidden>Otra lectura ↻</button>
          </div>
        </form>
        <div class="rl-file">
          <button type="button" id="rl-open">Abrir una lectura <span aria-hidden="true">＋</span></button>
          <input type="file" id="rl-file" aria-label="Archivo de lectura" accept=".txt,text/plain" hidden>
          <p class="rl-note">Si tienes el pack, elige un TXT de Para-la-app. El archivo y tus respuestas se quedan en tu dispositivo.</p>
        </div>
      </section>
    </div>
  </div>`;
  return { path: "laboratorio/despues-de-leer/index.html", html: layout({
    title: "Después de leer · Laboratorio de lectura — LectorLab",
    description: "Practica con el caso de Inés. Recuerda una escena, contrasta tu respuesta y llévate una acción para esta semana.",
    path: kit.lab, active: "lab", page: "reading-lab", entry: "/src/reading-lab.js", body
  }) };
}
