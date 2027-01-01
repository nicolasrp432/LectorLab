(()=>{
 const compact=location.hash==='#foco'&&window.lectorAccount?.linked;
 if(compact)document.body.classList.add('rlCompact');
 const pilot=document.body.dataset.host==='piloto';
 const requested=Number(location.hash.replace('#dia-',''));
 const paths={
 club:'M6 17 2 21V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H7ZM9 8h4M7 11h6M10 19h8l4 3V9',
 library:'M3 4h4v16H3zM10 4h3v16h-3zM15 5l4-1 3 15-4 1z',
 home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3z',
 course:'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10-1-5-1-10 1zM12 6v13',
 books:'M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 3v18M2 7h4M2 12h4M2 17h4M13 8h4',
 repeat:'M3 12a9 9 0 1 0 2-5M3 3v6h6M12 7v6l4 2',
 progress:'M3 20h18M6 16v-5m6 5V4m6 12V8',
 cloud:'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9M9 16l2 2 5-5',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 timer:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 pen:'m4 16 13-13 4 4-13 13-5 1zM14 6l4 4',
 check:'m4 12 5 5 11-11',down:'m6 9 6 6 6-6',
 date:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2M8 17h2',
 pin:'M5 3h14v18l-7-5-7 5z'
 };
 const icon=(name,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
 const links=[['home','Hoy'],['course','Ruta'],['library','Libros'],['repeat','Repasos'],['progress','Progreso']];
 const hasClub=!!window.lectorAccount?.club&&typeof peterClub==='function';
 if(hasClub)links.push(['club','Club']);
 const buttons=links.map(([k,t])=>'<button data-view="'+k+'">'+icon(k)+'<span>'+t+'</span></button>').join('');
 const today=()=>{const t=new Date();return [t.getFullYear(),fmt(t.getMonth()+1),fmt(t.getDate())].join('-')};
 const date=(s,offset=0)=>{
  const t=new Date(s+'T12:00:00');t.setDate(t.getDate()+offset);
  return Number.isNaN(+t)?null:t;
 };
 const short=t=>t.toLocaleDateString('es-ES',{day:'numeric',month:'short'});
 const clock=t=>short(t)+(t.getFullYear()!==new Date().getFullYear()?' '+t.getFullYear():'');
 const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
 const wrapDay=n=>Math.min(7,Math.ceil(n/3));
 const rows=()=>days.filter(n=>!!data['done'+n]).length;
 const nextDay=()=>days.find(n=>!data['done'+n]);
 const later=()=>data.reviewDate&&date(data.reviewDate,7)>date(today());
 window.checkFinal=()=>!later()||data.done28||confirm('El control está previsto para el '+clock(date(data.reviewDate,7))+'. Entrar antes cambia la prueba de recuerdo. ¿Quieres abrirla como práctica?');
 const choose=()=>days.includes(data.last)&&!data['done'+data.last]?data.last:nextDay();
 const count=b=>b.pages.filter(q=>data[keyOf(b.id,q.id)+'ready']).length;
 let page='home',lastStatus='Conectando…',mode='busy';
 const symbol='<svg width="22" height="22" viewBox="0 0 32 32" stroke="currentColor" stroke-width="4.3" aria-hidden="true"><path d="M16 1v30M1 16h30M5.4 5.4l21.2 21.2M26.6 5.4 4.9 27.1"/></svg>';
 function status(message,tone){
  lastStatus=message;mode=tone;
  if(compact){
   let badge=$('rlSync');
   if(!badge){badge=document.createElement('span');badge.id='rlSync';document.body.append(badge)}
   badge.textContent=message;
  }
  if($('net')){$('net').dataset.mode=tone;$('net').innerHTML=icon('cloud')+'<span>'+E(message)+'</span>';$('net').title=message}
  $('notice').hidden=tone!=='warn';$('notice').textContent=message;
 }
 function header(){
  $('top').innerHTML='<div class="topin"><button class="logoBtn" data-view="home" aria-label="LectorLab, inicio">lectorlab'+symbol+'</button><div class="tabs">'+buttons+'</div><div class="account">'+(hasClub?'<button class="cpQuick" data-view="club" aria-label="Club de Peter">'+icon('club',19)+' Club</button>':'')+'<button id="net" title="Sincronizar" aria-label="Sincronizar ahora"></button><button class="avatar" data-profile aria-label="Mi perfil">'+(data.reader?E([...String(data.reader)][0].toUpperCase()):icon('pen',17))+'</button></div></div>';
  $('dock').innerHTML=hasClub?buttons.split('<button data-view="club"')[0]:buttons;status(lastStatus,mode);highlight()
 }
 function highlight(){
  const here=page==='rooms'?'club':page==='habits'?'progress':['practice','coach'].includes(page)?'library':page==='lesson'?'course':['work','books'].includes(page)?'course':page;
  document.querySelectorAll('.tabs button,#dock button,.cpQuick').forEach(el=>{
   if(el.dataset.view===here)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')
  })
 }
 function profile(){
  const inp=(k,s,placeholder,max)=>'<label>'+s+'<input autocomplete="off" type="text" data-key="'+k+'" maxlength="'+max+'" value="'+E(data[k])+'" placeholder="'+placeholder+'"></label>';
  $('person').innerHTML=(account?.uid?'':inp('reader','¿Cómo te llamamos?','Tu nombre',38))+library.accountCard()+'<button class="primary" data-close>Listo '+icon('check',16)+'</button><hr>';
  $('settings').showModal()
 }
 function reviews(){
  const anchor=data.wb_6_1_date;
  const daysList=[1,3,7,30].map((delta,j)=>{
   const q=j+2;
   return {title:['Primer recuerdo','Cambia de contexto','Una semana después','El repaso del mes'][j],delta,
    date:date(anchor,delta),done:!!data[keyOf(6,q)+'ready']||([14,16,20][j]&&data['done'+[14,16,20][j]]&&score('mem'+[14,16,20][j])!=='—'),go:'data-volume="6" data-leaf="'+q+'"'}
  });
  if(data.reviewDate)daysList.push({title:'Control del relato B',delta:7,date:date(data.reviewDate,7),done:!!data.done28,go:'data-day="28"'});
  return daysList.concat(library.schedule()).sort((a,b)=>Number(a.done)-Number(b.done)||(+a.date||Infinity)-(+b.date||Infinity))
 }
 function reviewItem(r){
  const due=r.date&&r.date<=date(today());
  return '<button class="reviewRow" '+r.go+'><span class="dateBox '+(r.done?'complete':due?'due':'')+'">'+(r.done?icon('check'):(r.book?icon('library'):('+'+r.delta+'d')))+'</span><span><b>'+E(r.title)+'</b><small>'+(r.done?'Completado':r.date?((due?'Pendiente · ':'')+clock(r.date)):'Sin programar')+'</small></span>'+icon('arrow',17)+'</button>'
 }
 const heading=(title,link,name)=>'<div class="bar"><h3>'+title+'</h3>'+(link?'<button data-view="'+link+'">'+name+icon('arrow',16)+'</button>':'')+'</div>';
 function shelf(b){
  const done=count(b);
  return '<button class="journal tint'+((b.id-1)%5)+'" data-volume="'+b.id+'"><span class="jTop">N.º '+fmt(b.id)+icon(['progress','date','pin','timer','course'][((b.id-1)%5)],21)+'</span><strong>'+E(b.name)+'</strong><span class="jEnd">'+done+' / '+b.pages.length+' fichas '+icon('arrow',17)+'</span></button>'
 }
 let picked='',length=0,renderedDay='';
 // Store only references here. The answers are ordinary editable library notes.
 const tasks=[
  ['Elige una ocasión','¿En qué situación concreta de esta semana te gustaría usar algo de este libro?','El jueves voy a explicar mi proyecto a un cliente.'],
  ['Encuentra una idea','Lee unas páginas. Cierra el libro. ¿Qué idea te sirve para esa situación?','Empezar por el problema de la persona que me escucha.'],
  ['Recuerda sin mirar','Antes de volver al texto, ¿cómo explicarías la idea con un ejemplo tuyo?','Si mi cliente pierde horas cuadrando turnos, empiezo por ahí.'],
  ['Diseña una prueba','¿Qué vas a hacer, cuándo y qué señal te dirá si funcionó?','Abriré la reunión con una historia. Después preguntaré qué problema recuerda.'],
  ['Pruébala fuera del libro','¿Qué hiciste y qué ocurrió? Si no pudiste probarlo, apunta el obstáculo.','Conté la historia. Me preguntaron por los turnos antes de ver la demo.'],
  ['Ajusta una cosa','¿Qué repetirías y qué cambiarías en el siguiente intento?','Mantendría la historia y quitaría dos cifras que distraen.'],
  ['Cuéntalo en un minuto','Sin consultar tus notas, ¿qué aprendiste y dónde lo volverás a usar?','Al presentar una idea, empezaré por quien la necesita. Lo probaré en mi próxima entrevista.']
 ];
 function weekState(id){
  const entry=retentionJSON(library.val(id,'ideaWeek'));
  if(!Array.isArray(entry?.refs)||entry.refs.length>7||!entry.refs.every(n=>/^[a-f0-9]{32}$/.test(n))||!date(entry.day))return {refs:[],day:''};
  return entry
 }
 function weekLink(id){
  if(!id)return '';
  const w=weekState(id),n=w.refs.length;
  const title=n===7?'Mi semana en 7 apuntes':n?'Día '+(n+1)+' · '+tasks[n][0]:'Una idea en 7 días';
  return '<button class="ideaLink" data-idea="'+id+'">'+icon('pen')+'<b>'+E(title)+'</b><span>'+(n===7?'Ver':n&&w.day>=today()?'Mañana':'Abrir')+' →</span></button>'
 }
 const invitation='¿Probamos una idea de un libro esta semana? Elige una página y el domingo nos contamos qué pasó. https://lectorlab.space/tienda/despues-de-leer/#semana';
 function openWeek(id){
  if(!library.ids().includes(id)||!guard())return;
  const w=weekState(id),n=w.refs.length,done=n===7,locked=n>0&&w.day>=today();
  const field='bk_'+id+'_',before=data[field+'ideaWeek'];
  const list=w.refs.map((ref,i)=>'<li><b>'+tasks[i][0]+'</b><br>'+E(library.val(id,'note_'+ref)||'Apunte eliminado')+'</li>').join('');
  const head='<p class="iwBook">'+E(library.val(id,'title'))+'</p><div class="iwSteps" aria-label="'+n+' de 7 pasos">'+tasks.map((_,i)=>'<i class="'+(i<n?'filled':'')+'"></i>').join('')+'</div>';
  if(done||locked){
   library.dialog(done?'Tu semana en acción':'Por hoy, listo',head+(done?'<p>Compara tu intención con lo que ocurrió. ¿Qué vale la pena repetir?</p>':'<p>Siguiente paso · '+clock(date(w.day,1))+'<br><b>'+tasks[n][0]+'</b></p>')+
    ''+(done?'<button type="button" class="tpLaunch" data-passport="'+id+'">Ver mi sello en el pasaporte →</button>':'')+'<ol class="iwNotes">'+list+'</ol><details class="iwShare"><summary>Invitar a alguien a leer</summary><p>Copia esta invitación. Tus respuestas y tu acceso se quedan aquí.</p><textarea readonly rows="4" aria-label="Invitación pública">'+E(invitation)+'</textarea></details>','Volver a Hoy',()=>true);
   return
  }
  const [title,prompt,sample]=tasks[n];
  library.dialog('Día '+(n+1)+' · '+title,head+
    '<label>'+prompt+'<textarea data-voice="week:'+id+':'+n+'" name="body" required maxlength="700" rows="4" placeholder="En tus palabras…"></textarea></label>'+
    '<details class="iwShare"><summary>Ver un ejemplo</summary><p>'+sample+'</p></details><p>Un paso al día. Tu respuesta quedará en los apuntes de este libro.</p>',
    n===6?'Cerrar mi semana':'Guardar mi paso',a=>{
     if(!a.body.trim())throw Error('Escribe una frase para volver a ella.');
     if(!library.ids().includes(id)||data[field+'ideaWeek']!==before)throw Error('El libro cambió. Vuelve a abrir el reto.');
     const ref=crypto.randomUUID().replaceAll('-',''),day=today();
     data[field+'note_'+ref]=a.body.trim();data[field+'when_'+ref]=day;
     data[field+'ref_'+ref]='Mi semana · '+(n+1)+' / 7 · '+title;
     data[field+'ideaWeek']=JSON.stringify({refs:[...w.refs,ref],day});
     save();sync.refresh();panel('home');
     setTimeout(()=>{if(page==='home'&&!document.querySelector('dialog[open]'))openWeek(id)},0)
    })
 }
 document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-idea]');if(btn)openWeek(btn.dataset.idea)
 });
 function overview(){
  const session=library.routine.activeSession(),deck=window.courseDeck;
  const ids=library.ids().filter(i=>library.val(i,'state')!=='Archivado');
  const model=habitModel(data,today());
  if(renderedDay!==today()){picked='';length=0;renderedDay=today()}
  const due=model.returns.find(x=>x.day<=today());
  const id=session?.id||(ids.includes(picked)?picked:due?.id||library.active()||library.routine.preferred()?.id||ids[0]);
  const mark=id?nextRead(data,id):null;
  const resume=mark&&mark.day<=today();
  const setup=id&&library.routine.settings(id);
  const duration=length||(setup?.minutes??(resume?5:model.summary.goal));
  const page=id?Number(library.val(id,library.val(id,'state')==='Terminado'?'revisitPage':'page')):0;
  const d=deck?.enabled()?deck.next():choose()||1;
  const title=d?lessons.find(x=>x.day===d)?.title:'El hábito de abrirlo';
  const ask=id?library.val(id,'question'):'';
  return `<div class="rpHome">
   <div class="rpLine"><h1>Hoy</h1><button data-habit="open">${icon('date',18)} Calendario</button></div>
   ${window.habitDesk?.week(model)||''}
   <div class="rpGrid"><section class="rpFocus">
    <small>${session?'SESIÓN EN CURSO':resume?'RETOMA TU LECTURA':'MI LECTURA'}${page>0?' · PÁG. '+page:''}</small>
    ${id?`<div class="rpBook">${library.picture(id)}<div><h2>${E(library.val(id,'title'))}</h2>
    ${ids.length>1?`<select id="rpBook" aria-label="Cambiar libro"><option value="" selected disabled>Cambiar libro</option>${ids.map(i=>`<option value="${i}">${E(library.val(i,'title'))}</option>`).join('')}</select>`:`<span>${E(library.val(id,'author'))}</span>`}</div></div>
    ${session?`<p id="rpLive" class="rlPending">${session.finished?'Por guardar':session.paused?'En pausa':'En curso'} · ${readingDuration(session.reading)} de lectura</p>`:''}
    ${!session?`${mark?window.habitDesk.marker(id):''}
    ${resume&&mark.cue?'':`<label class="rpIntent">¿Qué buscas en estas páginas?<input data-key="bk_${id}_question" maxlength="500" value="${E(ask)}" placeholder="Una pregunta para guiar tu lectura"></label>`}
    <div class="rpTimes" role="group" aria-label="Minutos de lectura">${[5,15,25,50].map(x=>`<button data-length="${x}" aria-pressed="${duration===x}" aria-label="${x} minutos">${x}<span> min</span></button>`).join('')}<button data-adjust="${id}" aria-pressed="${![5,15,25,50].includes(duration)}" aria-label="Ajustar lectura y pausa">${icon('pen',14)} ${![5,15,25,50].includes(duration)?duration?duration+' min':'Libre':'Ajustar'}</button></div>`:''}
    <button class="rpGo" data-read="${id}" data-mins="${duration}">${icon('timer')} ${session?'Volver al reloj':resume?'Retomar la lectura':'Empezar a leer'}</button>
    <div class="rpFoot"><button data-lib="plan" data-id="${id}">Plan de lectura</button><button data-lib="summary" data-id="${id}">Mi resumen ↗</button></div>`:
    '<h2>¿Qué vas a leer?</h2><p>Elige tu libro para poner el reloj.</p><button class="rpGo" data-lib="new">+ Añadir mi libro</button>'}
   </section>
   <div class="rpStack"><section class="rpRoute">
    <small>LEER CON CRITERIO · ${d?d===28?'CONTROL':'CLASE '+d:'APERTURA'}</small>
    <h2>${E(title)}</h2>
    <div class="rpLine"><button class="primary" ${deck?.enabled()?'data-movie':'data-day'}="${d}">Continuar →</button><button data-view="course">Ver ruta</button></div>
    </section>
    <section class="rpMenu">${weekLink(id)}${window.duoDesk?.shortcut()||''}${window.passportDesk?.trigger(true)||''}<button data-view="coach">${icon('timer')} Entrenador <span>→</span></button><button data-view="repeat">${icon('repeat')} Repasos <span>→</span></button>${hasClub?`<button data-view="rooms">${icon('club')} Salas de lectura <span>→</span></button>`:''}</section>
   </div></div></div>`
 }
 document.addEventListener('change',e=>{if(e.target.id==='rpBook'){
   if(library.routine.activeSession()){picked='';length=0;const id=e.target.value;e.target.value='';library.routine.open(id,true);return}
   picked=e.target.value;length=0;library.selectBook(picked);panel('home')}});
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.adjust&&guard()){length=0;library.routine.adjust(b.dataset.adjust,true);return}
  if(b.dataset.length){
   length=Number(b.dataset.length);document.querySelector('.rpGo').dataset.mins=String(length);
   for(const el of b.parentElement.children)if(el.dataset.length||el.dataset.adjust)el.setAttribute('aria-pressed',String(el===b))
  }
  if(b.dataset.read&&guard()){library.selectBook(b.dataset.read);library.routine.quick(b.dataset.read,Number(b.dataset.mins))}
 });
 function unit(m,open=false){
  const group=lessons.slice(3*m,3*m+3);
  return '<details class="unit" '+(open?'open':'')+'><summary><span>'+fmt(m+1)+'</span><strong>'+E(modules[m][0])+'</strong><small>'+group.filter(l=>data['done'+l.day]).length+' / 3</small>'+icon('down',16)+'</summary><p>'+E(modules[m][1])+'</p>'+group.map(lessonRow).join('')+'</details>'
 }
 function lessonRow(l){
  return '<button class="lessonRow" data-day="'+l.day+'"><span class="dayTag '+(data['done'+l.day]?'complete':'')+'">'+(data['done'+l.day]?icon('check',17):fmt(l.day))+'</span><b>'+E(l.title)+'</b><span>'+l.mins+' min</span>'+icon('arrow',17)+'</button>'
 }
 function fullCourse(){
  if(window.courseDeck?.enabled())return window.courseDeck.catalog();
  const notice=window.lectorAccount?.course?.waiting?'<p role="status">Prueba privada · Las 23 clases aún no están disponibles en la web. <button data-trial-refresh>Comprobar de nuevo</button></p>':'';
  return notice+'<p class="eyeline">Mi formación · 7 módulos</p><h1>Leer con criterio</h1><div class="modGrid">'+modules.map((m,i)=>unit(i,i===wrapDay(choose()||1)-1)).join('')+'<div class="sheet"><h3>Una semana después</h3>'+lessonRow(lessons.at(-1))+'</div></div>'
 }
 function reviewPage(){
  const dateField=(k,title)=>'<label>'+title+'<input type="date" data-key="'+k+'" value="'+E(data[k])+'"></label>';
  return '<p class="eyeline">Memoria · 1, 3, 7 y 30 días</p><div class="hcReviewTop"><h1>Mis repasos</h1>'+(window.habitDesk?.compact()||'')+'</div><div class="layout review"><section class="sheet"><h3>Tu calendario</h3><p>Responde sin mirar y comprueba tu respuesta.</p><div id="agendaList">'+reviews().map(reviewItem).join('')+'</div></section>'+
  '<section class="sheet"><h3>Fechas de partida</h3><p>Elige cuándo hiciste el mapa. Los plazos se cuentan desde el intento real.</p>'+dateField('wb_6_1_date','Mapa de memoria · Día 13')+'<button class="plan" data-volume="6" data-leaf="1">Abrir el mapa '+icon('arrow',16)+'</button>'+dateField('reviewDate','Lectura B · Día 21')+'<p>Haz el control siete días después de la lectura B.</p></section></div>'
 }
 function catalog(){
  return '<p class="eyeline">Biblioteca personal · 52 fichas</p><h1>Fichas de práctica</h1><div class="journals many">'+books.map(shelf).join('')+'</div>'
 }
 function panel(which){
  if(which!=='lesson')$('body').querySelector('video')?.pause();
  window.courseDeck?.leave();
  page=which;window.focusTools?.page(which);
  const old=['lesson','work','progress'].includes(which);
  $('classroom').hidden=!old;$('home').hidden=old;
  document.body.dataset.view=which;highlight();
  if($('rlMini'))$('rlMini').hidden=true;
  window.habitDesk?.notify(true);
  if(old){$('classroom').dataset.mode=which;return}
  if(which==='course')window.courseDeck?.refreshCatalog?.();
  $('home').innerHTML=({rooms:window.sharedDesk?.render,club:club?.render,habits:window.habitDesk?.render,coach:library.routine?.render||library.coach.render,practice:library.coach.render,library:library.render,home:overview,repeat:reviewPage,course:fullCourse,books:catalog})[which]();
 }
 window.panel=panel;
 function visit(which){
  if(!guard())return;
  if(which==='library'||which==='coach')library.reset();
  if(which==='progress')go(0);
  else if(which==='lesson')go(choose()||1);
  else panel(which);
  scrollTo(0,0)
 }
 function repaint(){
  const y=scrollY;header();
  if(page==='work'&&opened)volume(...opened);
  else if(['progress','lesson'].includes(page))render();
  else panel(page);
  scrollTo(0,y)
 }
 const library=readingLibrary({today,date,clock,icon,show:()=>{panel('library');scrollTo(0,0)},repaint,reviewItem,verified:()=>sync.verified(),finish:()=>sync.finish()});
 if(typeof habitCalendarView==='function')window.habitDesk=habitCalendarView({today,date,clock,icon,reviews,reviewItem,visit});
 if(typeof weeklyRecap==='function')window.weeklyDesk=weeklyRecap({today,date,icon,repaint});
 if(typeof createPassport==='function')window.passportDesk=createPassport({today,icon,repaint,visit});
 const account=window.lectorAccount;
 const club=hasClub?peterClub(account.club,()=>typeof data==='object'?data:{},()=>visit('club')):null;
 if(club)window.clubDesk=club;
 if(club&&typeof createDuo==='function')window.duoDesk=createDuo({api:account.club,today,icon,visit,read:()=>data});
 if(club&&typeof sharedReading==='function')window.sharedDesk=sharedReading(account.club,visit,icon,()=>data);
 if(typeof readingFocus==='function')window.focusTools=readingFocus();
 const sync=studentSync(pilot?'/api/aula?action=sync':'/api/pack/academia/estado',repaint,status);
 window.flushClock=()=>sync.refresh();
 window.flushPractice=()=>sync.verified();
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-trial-refresh')){if(await sync.finish())location.reload();return}
  if(b.dataset.view)visit(b.dataset.view);
  if(b.dataset.act==='library')visit('books');
  if(b.hasAttribute('data-profile'))profile();
  if(b.hasAttribute('data-close'))$('settings').close();
  if(b.id==='net'){status('Sincronizando…','busy');await sync.refresh();await library.pull(true)}
  if(b.id==='logout'){
   await window.courseDeck?.finish();
   if(!await sync.finish()){alert('Espera a que se guarden tus cambios o descarga tu copia.');return}
   if(account?.linked)return account.leave();
   if(account?.uid)await account.leave();
   if(pilot){
    try{const r=await fetch('/api/aula?action=logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error();location.replace('/')}
    catch{alert('No se pudo cerrar la sesión. Revisa tu conexión.');location.reload()}
   }else location.assign('/academia/')
  }
  if(b.hasAttribute('data-day')||b.hasAttribute('data-volume')||['resume','next','prev'].includes(b.dataset.act))if(!slot)scrollTo(0,0)
 });
 $('settings').addEventListener('close',repaint);
 document.addEventListener('input',e=>{
  const k=e.target.dataset.key;if(!k)return;
  if(k==='done13'&&data.done13){
   if(!data.wb_6_1_date)data.wb_6_1_date=today();
   if(data.n13_7&&!data.n13_1&&!data.wb_6_1_r2){
    data.n13_1=data.n13_7;data.wb_6_1_r2=data.n13_7;
    const original=document.querySelector('[data-key="n13_1"]');if(original)original.value=data.n13_1
   }
  }
  if(k==='done21'&&data.done21&&!data.reviewDate)data.reviewDate=today();
  if(k==='wb_6_1_ready'&&data[k]&&!data.wb_6_1_date){
   data.wb_6_1_date=today();const input=document.querySelector('#body input[type=date]');
   if(input)input.value=data.wb_6_1_date;
   if($('agenda'))$('agenda').innerHTML=agenda();
  }
  if(k==='wb_6_1_r2')data.n13_1=data[k];
  if(k==='n13_1')data.wb_6_1_r2=data[k];
  const memory=/^wb_6_([234])_(?:ready|c[012])$/.exec(k);
  if(memory){
   const key=keyOf(6,Number(memory[1])),day=[14,16,20][Number(memory[1])-2];
   if(data[key+'ready'])data['mem'+day]=String([0,1,2].filter(i=>data[key+'c'+i]).length);
  }
  if(['done13','done21','n13_1'].includes(k)||k.startsWith('wb_6_'))save();
  if($('agendaList')&&['wb_6_1_date','reviewDate'].includes(k))$('agendaList').innerHTML=reviews().map(reviewItem).join('')
 });
 Promise.resolve().then(async()=>{
  if(pilot&&!account)throw Error('config');
  if(!pilot && !hasClub && /^#(?:club|salas|duo(?:-[a-f0-9]{32})?)$/.test(location.hash)){
    location.replace('/academia/aula/?cuenta=1'+location.hash);return;
  }
  if(account?.linked)$('logout').textContent='Volver a LectorApp';
  await account?.init();
  await sync.start();
  await library.start();
  if(!compact&&typeof coursePlayer==='function'){
   window.courseDeck=coursePlayer();
   await window.courseDeck.setup()
  }

  $('busy').hidden=true;$('student').hidden=false;header();
  current=days.includes(data.last)?data.last:1;
  const quickBook=location.hash.match(/^#leer-(ll_[a-f0-9]{32})$/)?.[1];
  const linked=()=>library.ids().find(i=>library.val(i,'remote')===quickBook&&library.val(i,'state')!=='Archivado');
  if(quickBook&&!linked())await library.pull(true);
  panel(compact?'coach':window.sharedDesk&&location.hash==='#salas'?'rooms':location.hash==='#espacio'?'home':hasClub&&location.hash==='#club'?'club':location.hash==='#habitos'?'habits':(location.hash==='#entrenador'||quickBook)?'coach':location.hash==='#formacion'?'course':location.hash==='#biblioteca'||location.hash.startsWith('#ficha-')?'library':'home');if(days.includes(requested))go(requested);else if(location.hash==='#progreso')go(0);
  if(quickBook&&library.routine){
   const id=linked();
   if(id)library.routine.open(id,true);
   else {panel('library');status('No encontramos ese libro activo. Elige otro en tu biblioteca.')}
  }
  if(!compact||!library.ids().length)library.pull();
  const duo=location.hash.match(/^#duo(?:-([a-f0-9]{32}))?$/);
  if(duo)window.duoDesk?.open(duo[1]);
  const referral=location.hash.match(/^#invita-([a-f0-9]{32})$/);
  if(referral&&club)club.welcome(referral[1]);
  if(location.hash==='#pasaporte')window.passportDesk?.open();
  const movie=location.hash.match(/^#clase-(0|[1-9]|1\d|2[01]|28)$/);
  if(movie){if(window.courseDeck?.enabled())window.courseDeck.open(+movie[1]);else if(+movie[1])go(+movie[1]);else panel('course')}
  const rollover=()=>{
   if(!document.hidden&&page==='home'&&today()!==renderedDay&&!document.activeElement?.matches('input,textarea,select')&&!document.querySelector('dialog[open]'))panel('home')
  };
  document.addEventListener('visibilitychange',rollover);
  setInterval(rollover,60000);
  if(!compact)addEventListener('focus',()=>library.pull());
  scrollTo(0,0)
 }).catch(()=>{
  $('busy').innerHTML='<h2>No pudimos abrir tus notas.</h2><p>Revisa la conexión y vuelve a entrar con tu enlace de acceso.</p><button class="primary">Reintentar</button>';
  $('busy').querySelector('button').onclick=()=>location.reload();
  if(account?.linked){$('busy').querySelector('p').textContent='Vuelve a LectorApp y revisa tu conexión.';return}
  if(account){
   const out=document.createElement('button');out.textContent='Salir de LectorApp y abrir la invitación';
   out.onclick=async()=>{await account.leave();location.reload()};$('busy').append(out);
  }
 });
})();
