// Fixed campaign labels only. No account data, attempts or browser identifiers.
export const appHome = 'https://app-lector-journal.vercel.app/';
export const appRoute = appHome + 'ruta?utm_source=lectorlab&amp;utm_medium=referral&amp;utm_campaign=del_libro_al_faro&amp;utm_content=memo';

// A self-contained, printable seal. All shapes use the same coordinates on the
// printed version and the web. Both text paths are part of the drawing.
export function seal(prefix = 'seal', index = 1, label = 'El faro de Bermeo', ink = '#123e34', art) {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="ll-seal" viewBox="0 0 400 400" width="1200" height="1200" role="img" aria-label="Sello de LectorLab, ${label}">
    <defs>
      <path id="seal-north" d="M43 200a157 157 0 1 1 314 0"/>
      <path id="seal-south" d="M26 200a174 174 0 0 0 348 0"/>
      <clipPath id="seal-disc"><circle cx="200" cy="200" r="141"/></clipPath>
      <pattern id="seal-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path stroke="#fff0bd" stroke-width="2" d="M0 0v7" opacity=".34"/>
      </pattern>
      <g id="seal-star" fill="#f3b657"><path d="M0-15Q2-2 12 0Q2 2 0 15Q-2 2-12 0Q-2-2 0-15"/></g>
    </defs>
    <circle cx="200" cy="200" r="196" fill="#f8eaca" stroke="${ink}" stroke-width="5"/>
    <circle cx="200" cy="200" r="189" fill="${ink}"/>
    <g stroke="#ffe8b7" fill="none">
      <circle cx="200" cy="200" r="183.5" pathLength="960" stroke-width="5" stroke-dasharray="1.7 8.3"/>
      <circle cx="200" cy="200" r="181" pathLength="960" stroke-width="10" stroke-dasharray="1.7 38.3"/>
    </g>
    <circle cx="200" cy="200" r="146" stroke="#ffe1a0" stroke-width="2" fill="none"/>
    <g fill="#fff3d3" text-anchor="middle" font-family="Arial, sans-serif" font-size="21" font-weight="700" letter-spacing="4">
      <text><textPath href="#seal-north" startOffset="50%">${label.toUpperCase()}</textPath></text>
      <text><textPath href="#seal-south" startOffset="50%">LECTORLAB · 0${index}</textPath></text>
    </g>
    <use href="#seal-star" x="37" y="200"/><use href="#seal-star" x="363" y="200"/>
    <g clip-path="url(#seal-disc)">
      <rect x="55" y="55" width="290" height="290" fill="#ffeac1"/>
      ${art ?? `<circle cx="227" cy="187" r="94" fill="#ee7b43"/>
      <g fill="none" stroke="#ffedc5" stroke-width="3">
        <path d="M62 145h123m-96 6h78m75-11h86m-61-8h88M60 179h82m-55 7h95m76 17h92m-95 6h74"/>
      </g>
      <path fill="#fff6d8" d="M208 129L59 102v53Z"/>
      <path fill="#769e87" d="M50 232L96 208l32 11 67-16 83 21 32-19 60 17v41H41Z"/>
      <path fill="#297f7a" d="M41 233h312v122H41Z"/>
      <path fill="#fce8a9" d="M144 234h127l-35 6h-73l36 6h-49l-25-3 40-3Z"/>
      <g stroke="#fef0c8" stroke-linecap="round" stroke-width="3">
        <path d="M63 249h41m5 7h23m-49 10h38m-28 10h19m13-3h14m-40 12h69m-47 8h29m-8 9h52m-21 7h43m-30 9h31"/>
      </g>
      <path fill="#fff5ce" d="M123 264h-33l33-47Zm4-37v37h23Z"/>
      <path fill="#103d35" d="M85 268h72l-12 9H96Z"/>
      <path fill="#163f34" d="M160 225l34-14 27 3 35-9 24 11 29-8 45-17v172H102l109-45 38-42-63-12 6-16Z"/>
      <path fill="url(#seal-hatch)" d="M161 225l33-14 13 6 50-7 25 12 22-4 44-16-2 19-64 18-21-3-53 11Z M307 262l-38 15-46 47 79-19Z"/>
      <path fill="#fff3ce" stroke="#123e34" stroke-width="4" d="M189 222l10-83h29l11 83Z"/>
      <path fill="#c6472a" d="M198 152h30l3 18h-35Zm-5 38h41l2 15h-45Z"/>
      <path fill="#143d35" d="M184 136h59v8h-59Zm11-15 19-18 17 18v15h-36Zm15 85h8v17h-8Z"/>
      <path stroke="#103c33" stroke-width="3" d="M214 105V94M187 139v-11m53 11v-11"/>
      <path fill="#ffda75" d="M199 123h10v10h-10Zm13 0h6v10h-6Z"/>
      <path fill="#fff0c8" d="M238 197h40v22h-40Z"/>
      <path fill="#af4229" d="M230 197l28-17 26 17Z"/>
      <path stroke="#123e34" stroke-width="5" d="M247 205v6m9-6v6m10-6v6"/>
      <path fill="none" stroke="#133d35" stroke-width="4" stroke-linecap="round" d="M93 161q13-2 22 10 5-15 18-17m8-47q9 0 13 8 4-9 13-9m94 44q11-1 16 8 4-10 13-11"/>
      <path stroke="#f6c971" stroke-width="4" fill="none" d="M135 320q94-20 89-58t81-42"/>
    `}
    </g>
  </svg>`.replaceAll("seal-", prefix + "-");
}

export function welcome(memo) {
  return `<dialog id="ll-welcome" aria-labelledby="ll-greeting" aria-describedby="ll-message">
    <div class="ll-ticket">
      <div class="ll-art">
        <span>LectorLab · 01</span>
        <div class="p-medal"><div class="p-prize" aria-hidden="true"><img src="/assets/biblioteca/peter-0.webp" width="625" height="625" alt="" loading="lazy"></div>${seal()}</div>
        <span>Bermeo, Bizkaia</span>
      </div>
      <div class="ll-letter">
        <button type="button" class="ll-close" aria-label="Cerrar y volver a LectorLab">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4l12 12M4 16L16 4"/></svg>
        </button>
        <div class="ll-sender">${memo}<span>Memo · De LectorLab a LectorApp</span></div>
        <h2 tabindex="-1" id="ll-greeting"></h2>
        <p id="ll-message"></p>
        <a class="btn ll-enter" href="${appRoute}" referrerpolicy="no-referrer">Abrir mi ruta en LectorApp <span aria-hidden="true">↗</span></a>
        <button type="button" class="ll-download"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 1v11m-5-5 5 5 5-5M2 12v5h16v-5"/></svg>Descargar mi sello</button>
        <a class="ll-atlas-link" href="#lectorapp">Explorar los cinco mundos ↓</a>
        <div class="ll-save-status" role="status"></div>
        <small>El sello es de LectorLab. Tus pasos y XP en la app se mantienen.</small>
      </div>
    </div>
  </dialog>`;
}
