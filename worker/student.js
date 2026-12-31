// Both hosts adapt the same private offline edition. Never publish the edition in /public.
export function classroom(edition, pilot=false, films=false){
 const script = edition.split('<script>')[1].split('</script>')[0]
   .replace(/^try\{data=JSON.parse\(localStorage.*$/m,'')
   .replace(/^function save\(\).*$/m,'function save(){window.queueSave?.()}')
   .replace('(?:wb_', '(?:reader|reading|question|startDate|reviewDate|focusBook|roomAt[0-9]{13}|habit(?:Goal[0-9]{8}|ReadAt|ReviewAt|Quiet|Snooze|Tips|TipQuiet)|bk_[a-z0-9]{6,40}_[A-Za-z0-9_]{1,60}|wb_')
   .replace('view+=p(q.lead);', "view+=details('Cómo hacerlo',p(q.lead));")
   .replace('‹ Los diez cuadernos','‹ Todas las fichas')
   .replace('En tu cuaderno','Ejercicio de la clase')
   .replace("if(q.tip)view+=", "if(q.fields.length)view+='<button data-lib=attach>Guardar en un libro</button>';if(q.tip)view+=")
   .replace("writeNotes(lines);download", "writeNotes(lines);window.bookLines?.(lines);download")
   .replace('data=v.data;go(', "data=v.data;window.migrateBook?.();save();go(")
   .replace('en el navegador. ¿Importarla?', 'sincronizadas. ¿Importarla?')
   .replace("if(!current){dashboard();return}", "if(!current){window.showProgress();return}")
   .replace("$('body').innerHTML=body+related(n);", "$('body').innerHTML=body+related(n);window.mountLesson(n);")
   .replace("if(k.startsWith('done'))nav()", "if(k.startsWith('done')){nav();window.lessonRoute(current)}")
   .replace('current=n;if(n)data.last=n;', "window.panel?.(n?'lesson':'progress');opened=null;current=n;if(n)data.last=n;")
   .replace('opened=[i,j];nav();',"window.panel?.('work');opened=[i,j];nav();")
   .replace('opened=null;nav();',"window.panel?.('books');opened=null;nav();")
   .replace("function go(n){", "function go(n){if(n===28&&window.checkFinal&&!window.checkFinal()){$('day').value=current;return}")
   .replace("¿En qué caso del vídeo encaja", "¿En qué caso de la clase encaja")
   .replace(/if\(days.includes\(data.last\)\)current=data.last;const requested=.*render\(\)/,'');
 if(!script.includes('function volume(')||script.includes('localStorage.getItem('))throw Error('edition');
 const styles=edition.split('<style>')[1].split('</style>')[0];
 return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <title>Mi espacio · Academia de LectorLab</title>
 <meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
 <link rel="icon" href="/assets/mark.svg"><style>${styles}</style><link rel="stylesheet" href="/alumno/aula.css"><link rel="stylesheet" href="/alumno/library.css"><link rel="stylesheet" href="/alumno/studio.css"><link rel="stylesheet" href="/alumno/retention.css"><link rel="stylesheet" href="/alumno/coach.css"><link rel="stylesheet" href="/alumno/routine.css"><link rel="stylesheet" href="/alumno/habits.css"><link rel="stylesheet" href="/alumno/club.css"><link rel="stylesheet" href="/alumno/focus.css"><link rel="stylesheet" href="/alumno/player.css"><link rel="stylesheet" href="/alumno/path.css"><link rel="stylesheet" href="/alumno/weekly.css"><link rel="stylesheet" href="/alumno/passport.css"><link rel="stylesheet" href="/alumno/duo.css">
 <body data-host="${pilot?'piloto':'tienda'}"${films?' data-films="1"':''}>
 <div id="top"></div><div id="busy" role="status">Abriendo tu espacio…</div>
 <div id="student" hidden>
 <div id="habitAlert" hidden role="status"></div><div id="home"></div><div id="classroom" hidden>
 <div class="tools" id="nav"><button data-view="course">← Formación</button>
 <select aria-label="Sesión" id="day"></select><button id="dashboard">Mi progreso</button><button data-act="library">Fichas</button></div>
 <main><aside id="route"></aside><article id="body" aria-live="polite"></article></main></div>
 <div id="prefs"><dialog id="settings"><form method="dialog"><button class="x" aria-label="Cerrar">×</button></form>
 <small>Preferencias</small><h2>Tu espacio</h2><div id="person"></div>
 <button id="down">Guardar copia</button> <button id="txt">Exportar notas</button>
 <label class="button" for="file">Importar copia</label><input id="file" type="file" accept=".json" hidden>
 <p>La copia JSON incluye tus respuestas y el progreso. Importarla sustituye los datos de este espacio. Las anotaciones de los PDF se guardan por separado.</p>
 <button id="logout">${pilot?'Cerrar sesión':'Volver a la Academia'}</button>
 </dialog></div>
 <button type="button" id="rlMini" data-view="coach" hidden></button><div id="dock"></div><div id="notice" role="status" hidden></div></div>
 <div id="msg" role="status" hidden></div><script>${script}</script>
 <script src="/alumno/sync.js"></script>${pilot?'<script src="/alumno/account.js"></script>':''}<script src="/alumno/transfer.js"></script><script src="/alumno/retention.js"></script><script src="/alumno/habit-core.js"></script><script src="/alumno/habits.js"></script><script src="/alumno/routine.js"></script><script src="/alumno/coach.js"></script><script src="/alumno/library.js"></script><script src="/alumno/player.js"></script><script src="/alumno/path.js"></script><script src="/alumno/studio.js"></script><script src="/alumno/weekly.js"></script><script src="/alumno/passport.js"></script><script src="/alumno/duo.js"></script><script src="/alumno/local-voice.js"></script><script src="/alumno/focus.js"></script><script src="/alumno/aula.js"></script></body></html>`;
}

export function validState(data,limit=650000){
 return data && typeof data==='object' && !Array.isArray(data) && Object.keys(data).length<38000 &&
  Object.entries(data).every(([key,v])=>/^(?:reader|reading|question|startDate|reviewDate|focusBook|roomAt[0-9]{13}|habit(?:Goal[0-9]{8}|ReadAt|ReviewAt|Quiet|Snooze|Tips|TipQuiet)|bk_[a-z0-9]{6,40}_[A-Za-z0-9_]{1,60}|wb_\d{1,2}_\d_(?:[rc]\d|date|history|ready)|extra[0-4]|last|n\d{1,2}_\d|(?:done|mem)\d{1,2}|[A-D]\d|(?:ended|free|time|score|guess|first|invalid)[A-D]|plan|acted|reviewed|case28|sawB|pred14)$/.test(key) &&
  ['string','boolean','number'].includes(typeof v) && (key!=='last'||Number.isInteger(v)&&((v>0&&v<=21)||v===28)) &&
  (!key.startsWith('time')||v===''||typeof v==='number')) &&
  new TextEncoder().encode(JSON.stringify(data)).length<=limit;
}
export const studentHeaders={
 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
 'X-Robots-Tag':'noindex, nofollow','Cross-Origin-Resource-Policy':'same-origin'
};
export async function classHeaders(text){
 const raw=text.split('<script>')[1].split('</script>')[0];
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
 const tag=btoa(String.fromCharCode(...new Uint8Array(hash)));
 return {...studentHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'self' 'sha256-"+tag+"'; style-src 'self' 'unsafe-inline'; media-src 'self'; font-src 'self' data:; img-src 'self' data: https://bxrofvzuvjxefpjcplof.supabase.co https://covers.openlibrary.org; connect-src 'self' https://bxrofvzuvjxefpjcplof.supabase.co; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
}
