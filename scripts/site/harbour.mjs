// The same two masts are visible from the museum and the quay.
// Keep the clock on its own plane so the visitor can test the clue.
function shore() {
  const fronts = ['#d3663c','#f5ce8c','#9dc6b4','#fcdfad','#c95838'];
  return Array.from({length:14}, (_,i)=>{
    const h = 16+(i*11)%16;
    return `<g transform="translate(${288+i*17} ${115-h})">
      <path fill="${fronts[i%5]}" d="M0 0h17v${h}H0Z"/>
      <path fill="#123d3c" d="M-1 0l9-7 10 7v2h-19Z"/>
      <path fill="#295352" d="M3 5h4v6H3ZM10 5h4v6h-4ZM6 ${h-7}h5v7H6Z"/>
    </g>`;
  }).join('');
}
function ripples() {
  return Array.from({length:85},(_,i)=>
    `<path d="M${(i*179)%510} ${120+(i*13)%57}h${3+(i*7)%29}" opacity="${.19+(i%6)*.085}"/>`
  ).join('');
}

export function harbour() {
  const cord = 'M67 102 C94 102 105 145 146 144 S208 105 176 110 S157 161 231 157 S289 122 345 143 Q370 154 400 139';
  return `<div class="ll-harbour" hidden>
    <svg class="ll-chart" viewBox="0 0 510 178" aria-hidden="true">
      <defs>
        <linearGradient id="port-sky" x2="0" y2="1">
          <stop stop-color="#87bdba"/><stop offset=".58" stop-color="#ffe7ad"/><stop offset="1" stop-color="#f8b172"/>
        </linearGradient>
        <linearGradient id="port-sea" x2=".28" y2="1">
          <stop stop-color="#61b2ac"/><stop offset="1" stop-color="#0e5356"/>
        </linearGradient>
        <linearGradient id="port-ink"><stop stop-color="#b8d5be"/><stop offset="1" stop-color="#3d7870"/></linearGradient>
        <pattern id="port-cut" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(32)">
          <path stroke="#fff1bc" stroke-width="1.5" opacity=".24" d="M0 0v6"/>
        </pattern>
        <g id="port-boat">
          <path fill="#193a38" d="M-39 0h77l-13 12h-52Z"/>
          <path stroke="#ef9b57" stroke-width="3" d="M-31 6h61"/>
          <path fill="#fdf1c8" d="M-22 0v-10h30v10Z"/>
          <path stroke="#123732" stroke-width="3" d="M0 -88V0M-16 -5h6m3 0h4"/>
          <path fill="none" stroke="#1b433e" d="M-34 0L0 -79 21 0"/>
          <path fill="#bb3f22" d="M1 -87l18 5-18 5Z"/>
        </g>
      </defs>
      <rect width="510" height="178" fill="url(#port-sky)"/>
      <g class="port-land">
        <circle cx="224" cy="69" r="44" fill="#ffb059"/>
        <path stroke="#fff2c4" stroke-width="3" d="M90 45h56m-25 6h72m48-9h80m-12-5h34M181 65h63m11 7h58"/>
        <path fill="#7fa097" d="M0 52L103 74 164 93 214 79 246 97 311 60 345 75 380 47 457 63 510 40V119H0Z"/>
        <path fill="url(#port-ink)" d="M0 67L96 95 152 85 213 109 327 84 393 58 429 80 511 48V122H0Z"/>
        <path fill="#32645b" d="M251 114Q307 83 376 80T516 55V117Z"/>
        ${shore()}
        <path fill="none" stroke="#24493e" stroke-width="2.5" d="M131 32q10-2 14 6 3-9 13-10m4-8q6 0 10 5 1-6 10-7m81 20q10 0 12 7 3-8 12-9"/>
      </g>
      <path fill="url(#port-sea)" d="M0 114H510V178H0Z"/>
      <path fill="#ffe1a0" opacity=".69" d="M191 114h70l-27 4 14 4h-42l22-4Zm14 14h41l-16 4h-31Zm-4 9h30l-11 4Zm6 12 18-3-7 4Z"/>
      <g stroke="#ffedbc" stroke-width="1.6" stroke-linecap="round">${ripples()}</g>
      <path fill="#123e34" d="M0 69l50 18 42-1 24 31 16 7-41 5-26 16-65 11Z"/>
      <path fill="url(#port-cut)" d="M0 87l92-1 24 31 16 7-41 5-26 16-65 11Z"/>
      <g class="port-beacon">
        <path fill="#fff1cc" d="M55 89l6-52h16l6 52Z"/>
        <path fill="#c14e2b" d="M59 49h19l1 11H58Zm-2 20h24l1 11H56Z"/>
        <path fill="#183f36" d="M52 39h34v5H52Zm6-15 11-12 11 12v15H58Z"/>
        <path fill="#ffd780" d="M62 26h14v10H62Z"/>
        <path fill="#fff6c4" d="M26 88V71h29v17Z"/>
        <path fill="#b94a28" d="M21 71l18-11 21 11Z"/>
        <path class="port-beam" fill="#fff9cd" d="M70 31L199 13 186 45Z"/>
      </g>
      <g class="port-hulls"><use href="#port-boat" transform="translate(331 124) scale(.97)"/>
        <use href="#port-boat" transform="translate(457 127) scale(1.13)"/></g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="${cord}" stroke="#fff5ce" stroke-width="8" opacity=".82"/>
        <path d="${cord}" stroke="#326d77" stroke-dasharray="2 7" stroke-width="3"/>
        <path class="port-cord" d="${cord}" stroke="#145bba" stroke-width="5" pathLength="1" stroke-dasharray="1 1"/>
      </g>
      <circle cx="67" cy="102" r="8" fill="#123e34" stroke="#fff7d9" stroke-width="4"/>
      <circle class="port-tip" r="6" fill="#fffdf0" stroke="#145bba" stroke-width="3" opacity="0"/>
      <g class="port-lock" opacity="0" transform="translate(400 139)">
        <circle r="14" fill="#ffefc5"/>
        <rect x="-7" y="-2" width="14" height="10" rx="2" fill="#123e34"/>
        <path d="M-5-1v-5a5 5 0 0 1 10 0v5" stroke="#123e34" stroke-width="3" fill="none"/>
      </g>
      <g class="port-pin">
        <circle cx="400" cy="139" r="12" fill="#fcf5cd" stroke="#b84223" stroke-width="3"/>
        <path d="M394 139l4 4 8-9" fill="none" stroke="#123e34" stroke-width="3" stroke-linecap="round"/>
      </g>
      <g class="port-window" fill="#194b46">
        <path d="M0 0h510v6H0ZM0 0h11v178H0ZM501 0h9v178h-9ZM107 0h6v178h-6ZM0 170h510v8H0Z"/>
        <path fill="#ffffec" opacity=".17" d="M236 6h23l-56 164h-23Zm35 0h7l-56 164h-7Z"/>
      </g>
      <g class="port-glimpse">
        <g class="port-clock">
          <circle cx="395" cy="57" r="35" fill="#ffefb5" opacity=".55"/>
          <circle cx="395" cy="57" r="28" fill="#123e34" stroke="#ffdf92" stroke-width="3"/>
          <circle cx="395" cy="57" r="22.5" fill="#fff5cb"/>
          <g stroke="#123e34" stroke-width="2.8" stroke-linecap="round">
            ${Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30} 395 57)" d="M395 38v2"/>`).join('')}
            <path d="M385 51l10 6 10-12" fill="none" stroke-width="3.7"/>
          </g>
          <circle cx="395" cy="57" r="3" fill="#b84223"/>
        </g>
      </g>
    </svg>
    <div class="ll-glass">
      <p role="status" aria-atomic="true"></p>
      <button type="button" class="ll-view"></button>
    </div>
  </div>`;
}

// Same opening mark and paper colour as AppLectorJournal, components/quests/Opening.tsx.
export function appOpening() {
  return `<div class="ll-opening" hidden aria-hidden="true">
    <svg width="82" height="78" viewBox="0 0 34 32">
      <path fill="#122f29" d="M1 5Q10 5 15 11V30Q9 25 1 25ZM18 11Q23 5 33 5V25Q24 25 18 30Z"/>
      <path fill="#BE542C" d="M15 8Q11 3 6 2Q14 -1 18 3L22 1Q21 5 15 8"/>
    </svg>
    <div><b>Lector</b>App</div>
  </div>`;
}
