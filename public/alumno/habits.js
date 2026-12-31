// Static prompts only. Never copy a book title, answer or note into an alert.
const readingTips={
 start:[
  ['Convierte el título en una pregunta.','Antes de leer el capítulo, pregúntate qué necesitas entender. Al acabar, responde sin consultar el texto.'],
  ['Busca una idea que puedas explicar hoy.','Elige a quién se lo contarías. Lee hasta encontrar una idea útil para esa persona y explícasela con un ejemplo.'],
  ['Elige dónde vas a parar antes de leer.','Localiza el próximo subtítulo. Cuando llegues, haz una pausa y resume lo que has leído en una frase.']
 ],
 brief:[
  ['Una página, una pregunta.','Elige el párrafo más útil de la página. Cúbrelo y explica con tus palabras qué cambia gracias a esa idea.'],
  ['Lee un párrafo y ponle título.','Elige un título de cinco palabras. Vuelve al texto y comprueba si el título conserva la idea más importante.']
 ],
 focus:[
  ['Cambia de ritmo cuando aparezca una idea nueva.','Avanza por lo que ya conoces y frena en los conceptos nuevos. Después de cada sección di un ejemplo propio.'],
  ['Divide el capítulo en preguntas.','Convierte dos subtítulos en preguntas. Al terminar cada apartado, trata de responder la suya sin mirar.']
 ],
 resume:[
  ['Recuerda dónde lo dejaste antes de abrir el libro.','Di lo último que recuerdas. Lee las últimas líneas de la sesión anterior y corrige un detalle antes de continuar.'],
  ['Vuelve a tu última pregunta.','Intenta responderla primero. Después busca en el libro la frase que confirma o corrige tu respuesta.']
 ],
 review:[
  ['Responde antes de mirar tus notas.','Elige un solo repaso. Contesta en voz alta, comprueba la respuesta y corrige el detalle que faltaba.'],
  ['Prueba con un ejemplo distinto al del libro.','Intenta recordar la idea con una situación de tu vida. Comprueba después si tu ejemplo respeta lo que decía el texto.'],
  ['Empieza por una tarjeta que te costó.','Dale unos segundos a tu memoria. Si necesitas consultar la solución, tápala y vuelve a explicarla una vez más.']
 ],
 clarify:[
  ['Busca el punto exacto donde te perdiste.','Vuelve a la frase difícil. Separa la afirmación del ejemplo y reescribe la afirmación con palabras más sencillas.'],
  ['Aclara una duda con un contraejemplo.','Piensa en un caso en el que la idea no funcionaría. Vuelve al texto para comprobar si el autor puso alguna condición.']
 ],
 apply:[
  ['Decide cuándo probarás la idea.','Completa esta frase con algo concreto. «Cuando ocurra ___, probaré ___». Luego anota qué pasó.'],
  ['Haz una prueba pequeña hoy.','Elige algo que puedas probar en menos de cinco minutos. Anota qué esperas que ocurra y compáralo con el resultado.']
 ],
 end:[
  ['Cierra el libro y cuenta una idea sin mirar.','Explícalo en una frase. Vuelve a la página para comprobar un detalle y guarda dónde quieres retomar la lectura.'],
  ['¿Qué recordarás de este bloque mañana?','Escribe una pregunta que quieras recuperar mañana. Prueba a responderla sin mirar y marca la página donde puedes comprobarla.'],
  ['Guarda un ejemplo antes de descansar.','Cuenta un caso de tu día en el que esa idea habría ayudado. Anota una sola frase para volver a él en el próximo repaso.']
 ]
};
function tipsEnabled(state,day,now){
 return state.habitTips!=='off'&&state.habitTipQuiet!==day&&state.habitQuiet!==day&&!(Number(state.habitSnooze)>now)
}
function readingTipGroup({book,minutes,phase,review,returning}){
 if(phase==='rest')return 'resume';
 if(phase==='read')return book?.explained?.ok&&!book.applied?'apply':'end';
 if(review||book?.tested?.weak)return 'review';
 if(book?.unclear&&!book.explained)return 'clarify';
 if(book?.attempt?.length&&!book.applied)return 'apply';
 if(returning)return 'resume';
 if(minutes>0&&minutes<=10)return 'brief';
 if(minutes>=40)return 'focus';
 return 'start'
}
function readingTip(group,day,shift=0){
 const items=readingTips[group];
 const index=(Math.floor(Date.parse(day+'T00:00:00Z')/86400000)+shift)%items.length;
 return items[index<0?index+items.length:index]
}
// Preserve the normal local calendar export and add a short prompt to existing
// reminders only. Shared room notices keep their original schedules and labels.
function habitCalendarWithTips(model,now,enabled){
 const cal=habitCalendar(model,now);
 if(!cal||!enabled)return cal;
 function fold(line){
  let bytes=0,text='';
  for(const char of line){
   const size=char.codePointAt(0)<128?1:char.codePointAt(0)<2048?2:char.codePointAt(0)<65536?3:4;
   if(bytes+size>75){text+='\r\n ';bytes=1}
   text+=char;bytes+=size
  }
  return text
 }
 let day='',alarm=false;
 return cal.split('\r\n').map(line=>{
  if(line==='BEGIN:VEVENT'){day='';alarm=false}
  const dt=line.match(/^DTSTART:(\d{4})(\d\d)(\d\d)T\d{6}$/);
  if(dt)day=dt.slice(1).join('-');
  if(line==='BEGIN:VALARM')alarm=true;
  if(day&&alarm&&line.startsWith('DESCRIPTION:')){
   const group=readingTipGroup({review:/repasar/i.test(line),minutes:model.goal(day)});
   const [tip]=readingTip(group,day);
   return fold(line+' · '+tip.replace(/[\\,;]/g,'\\$&'))
  }
  return line
 }).join('\r\n')
}
function habitCalendarView({today,date,clock,icon,reviews,reviewItem,visit}){
 let day=today(),selected=day,back='coach',lastNotice='',lastCheck=0;
 const model=()=>habitModel(data,today());
 const local=d=>[d.getFullYear(),fmt(d.getMonth()+1),fmt(d.getDate())].join('-');
 const label=(d,options)=>date(d).toLocaleDateString('es-ES',options);
 const full=d=>label(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const cap=s=>s[0].toUpperCase()+s.slice(1);
 const clockText=d=>fmt(d.getHours())+':'+fmt(d.getMinutes());
 const amount=ms=>ms>0&&ms<60000?'<1 min':Math.floor(ms/60000)+' min';
 const days=n=>n+(n===1?' día':' días');
 const reviewCount=n=>n+(n===1?' repaso':' repasos');
 const symbols={
  light:'M9 17h6m-5 4h4M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9m-3 0v-6m-2-2 2 2 2-2',
  prev:'m14 5-7 7 7 7',next:'m10 5 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
  flame:'M12 2c1 6-7 8-7 13a7 7 0 0 0 14 0c0-4-1-6-3-8l-1 4c0-4-1-7-3-9Zm0 20c-5-3-1-6 0-8 1 2 5 5 0 8Z',
  settings:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  bell:'M5 10a7 7 0 0 1 14 0v5l2 3H3l2-3Zm5 11h4',plus:'M4 12h16M12 4v16',close:'m6 6 12 12M6 18 18 6'
 };
 const svg=(name,n=18)=>symbols[name]?`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[name]}"/></svg>`:icon(name,n);
 const button=(act,body,cls='',aria='')=>`<button type="button" class="${cls}" data-habit="${act}" ${aria?'aria-label="'+E(aria)+'"':''}>${body}</button>`;
 const modal=document.createElement('dialog');modal.id='habitDialog';document.body.append(modal);
 function compact(){
  const m=model(),s=m.summary;
  return button('open',`${svg('date')}<span>Hábitos</span><strong>${s.minutes} / ${s.goal} min</strong>${s.streak?`<span class="hcHeat">${svg('flame',16)}${s.streak}</span>`:''}${svg('next',14)}`,'hcShortcut','Hábitos · '+s.minutes+' de '+s.goal+' minutos · '+days(s.streak)+' de racha')
 }
 function week(m=model()){
  const w=readingWeek(m);
  const title=w.count===0?'Esta semana':w.count===7?'Siete días de lectura':days(w.count)+' de lectura';
  const subtitle=w.count?'Esta semana · '+m.summary.minutes+' / '+m.summary.goal+' min hoy':'Cada lectura cuenta';
  return `<section class="rrWeek" aria-label="Lectura de lunes a domingo">
   <div><b>${title}</b><span>${subtitle}</span></div>
   ${window.weeklyDesk?.trigger()||''}
   <div class="rrDays">${w.days.map((x,i)=>{
    const what=x.met?'Objetivo cumplido':x.read?'Lectura':x.planned?'Lectura prevista':'';
    const desc=[full(x.day),what,x.read?amount(m.ms(x.day)):''].filter(Boolean).join(' · ');
    return `<button type="button" class="${x.met?'rrHit':x.read?'rrPart':x.planned?'rrPlanned':''}" data-habit="week" data-date="${x.day}" aria-label="${E(desc)}" title="${E(desc)}" ${x.today?'aria-current="date"':''}><span>${'LMXJVSD'[i]}</span><i>${x.met?svg('check',15):x.planned&&!x.read?svg('pin',14):Number(x.day.slice(-2))}</i></button>`
   }).join('')}</div>
  </section>`
 }
 function marker(id,withTitle=false){
  const item=nextRead(data,id);if(!item)return '';
  const when=item.day<=today()?'Para retomar':item.day===habitDate(today(),1)?'Mañana':cap(clock(date(item.day)));
  return `<div class="rrMark"><div>${svg('pin',18)}<div><b>${E(when)}${withTitle?' · '+E(item.title):''}</b>${item.cue?'<span>'+E(item.cue)+'</span>':''}</div></div>
   <button type="button" data-habit="mark" data-book="${id}" aria-label="Editar próxima lectura de ${E(item.title)}">${svg('pen',17)}</button></div>`
 }
 function editMarker(id,proposed,suggestion=''){
  const m=model();
  if(!m.bookIds.includes(id))return;
  const current=nextRead(data,id),min=today(),value=proposed||current?.day||habitDate(min,1);
  form('Próxima lectura',`<p>${E(data['bk_'+id+'_title'])}</p>
   <label>Volver el<input type="date" name="day" required min="${min}" value="${value<min?min:value}"></label>
   <label>Una pregunta para retomar<input type="text" name="cue" maxlength="160" value="${E(current?.cue??suggestion)}" placeholder="¿Cómo lo pondría en práctica?"></label>
   ${current?'<button type="button" class="hcLight" data-habit="unmark">Quitar del calendario</button>':''}`,'Guardar fecha',a=>{
    if(!habitDate(a.day)||a.day<today()||!model().bookIds.includes(id))throw Error('Comprueba la fecha y el libro.');
    data['bk_'+id+'_nextRead']=JSON.stringify({day:a.day,cue:a.cue.trim().slice(0,160)});selected=a.day
   });
  const done=()=>{
   if(['coach','home'].includes(document.body.dataset.view))window.panel(document.body.dataset.view)
  };
  modal.addEventListener('close',done,{once:true});
  if(current)modal.querySelector('[data-habit="unmark"]').onclick=()=>{
   data['bk_'+id+'_nextRead']='';save();modal.close();redraw()
  }
 }
 function goalStrip(m){
  const s=m.summary,ratio=Math.min(100,m.ms(day)/(600*s.goal)),left=Math.max(0,s.goal-s.minutes);
  return `<section class="hcBand"><div class="hcGoal"><div><span>${left?'Objetivo de hoy':'Objetivo cumplido'}</span><b>${s.minutes} <em>/ ${s.goal} min</em></b></div>
  <div class="hcTrack" role="progressbar" aria-label="Minutos de lectura" aria-valuenow="${Math.min(s.minutes,s.goal)}" aria-valuemin="0" aria-valuemax="${s.goal}"><i style="width:${ratio}%"></i></div></div>
  <div class="hcStreak"><span>${svg('flame',19)} Racha actual</span><b>${days(s.streak)}</b><div>Récord · ${days(m.best)}</div></div></section>`
 }
 function month(m){
  const start=selected.slice(0,7)+'-01',base=date(start),last=new Date(base.getFullYear(),base.getMonth()+1,0).getDate();
  const offset=(base.getDay()+6)%7,markers=new Set(m.due.map(d=>d<day?day:d));
  const cells=Array.from({length:last},(_,i)=>{
   const d=habitDate(start,i),met=m.reached(d),read=m.ms(d)>0,dot=markers.has(d);
   const room=window.sharedDesk?.has(d),booked=m.returns.some(r=>r.day===d);
   const desc=[full(d),booked?'Lectura prevista':'',room?'Sala de lectura':'',read?amount(m.ms(d)):'',met?'Objetivo cumplido':'',dot?'Con repasos':''].filter(Boolean).join(' · ');
   return `<button type="button" data-daykey="${d}" aria-label="${E(desc)}" aria-pressed="${selected===d}" ${d===day?'aria-current="date"':''} class="hcDay ${booked?'rrBooked':''} ${room?'roomDate':''} ${met?'hit':read?'part':''} ${d>day?'future':''}" ${i===0?'style="grid-column:'+(offset+1)+'"':''}><span>${i+1}</span>${dot?'<i></i>':''}</button>`
  }).join('');
  return `<section class="hcMonth"><div class="hcNav"><h2 aria-live="polite">${cap(label(start,{month:'long',year:'numeric'}))}</h2><div>${button('today','Hoy')+button('prev',svg('prev'),'hcIcon','Mes anterior')+button('next',svg('next'),'hcIcon','Mes siguiente')}</div></div>
   <div class="hcGrid">${['L','M','X','J','V','S','D'].map(d=>'<b>'+d+'</b>').join('')}${cells}</div>
   <div class="hcLegend"><span><i></i>Objetivo</span><span><i></i>Lectura</span><span><i></i>Repaso</span>${m.returns.length?'<span><i class="rrLegend"></i>Próxima lectura</span>':''}${window.sharedDesk?.any()?'<span><i class="roomLegend"></i>Sala</span>':''}</div></section>`
 }
 function agenda(m){
  const now=day===selected,future=selected>day,entries=m.rows.get(selected)||[];
  const pending=reviews().filter(r=>r.date&&!r.done&&(now?local(r.date)<=selected:future&&local(r.date)===selected));
  const title=(now?'Hoy · ':cap(label(selected,{weekday:'long'}))+' · ')+clock(date(selected));
  const ms=m.ms(selected),left=m.goal(selected)-m.minutes(selected);
  const items=entries.map(r=>`<div class="hcSession"><span>${E(r.title)}${r.manual?'<small>Manual</small>':r.room===25?'<small>Sala Faro</small>':r.room===50?'<small>Sala Bahía</small>':''}</span><b>${E(amount(r.ms))}</b></div>`).join('');
  const review=r=>future?`<div class="hcSession"><span>${E(r.title)}</span></div>`:reviewItem(r);
  const more=pending.length>2?`<details><summary>Ver ${pending.length-2} más</summary>${pending.slice(2).map(review).join('')}</details>`:'';
  const plans=m.returns.filter(r=>now?r.day<=selected:future&&r.day===selected);
  const empty=now?(m.running?'Vuelve a tu sesión para guardar los minutos.':left>0?'Te faltan '+left+' min para cumplir tu objetivo.':'Has cumplido el objetivo de hoy.'):future?'Objetivo de lectura · '+m.goal(selected)+' min':!ms?'Sin sesiones guardadas.':m.reached(selected)?'Objetivo cumplido.':'Objetivo de ese día · '+m.goal(selected)+' min';
  return `<section class="hcAgenda"><h2>${title}</h2><p>${empty}</p>
  ${plans.map(r=>marker(r.id,true)+(now&&!m.running?`<button class="primary" data-read="${r.id}" data-mins="5">Retomar 5 min · ${E(r.title)}</button>`:'')).join('')}
  ${future&&m.bookIds.length&&!plans.length?button('plan',svg('pin')+'Preparar lectura','hcLight'):''}
  ${now&&(!plans.length||m.running)?m.bookIds.length?button('read',svg('course')+(m.running?'Volver a mi sesión':'Leer ahora'),'primary'):'<button type="button" class="primary" data-lib="new">Añadir libro</button>':''}
  ${window.sharedDesk?.agenda(selected,now||future)||''}
  ${pending.length?`<div class="hcBlock"><h3>${reviewCount(pending.length)} ${now?pending.length===1?'pendiente':'pendientes':pending.length===1?'programado':'programados'}</h3>${pending.slice(0,2).map(review).join('')}${more}</div>`:''}
  ${entries.length?`<div class="hcBlock"><h3>Lectura · ${E(amount(ms))}</h3>${items}</div>`:''}
  ${!future&&m.bookIds.length?button('log',svg('plus',16)+'Registrar lectura','hcLight'):''}
  ${now?`<div class="hcSchedule">${button('settings',svg('bell',17)+([m.readAt?'Leer '+m.readAt:'',m.reviewAt?'Repasar '+m.reviewAt:''].filter(Boolean).join(' · ')||'Avisos desactivados'))}</div>`:''}</section>`
 }
 function render(){
  if(day!==today()){day=today();selected=day}
  const m=model();
  return `<div class="hcWrap"><div class="hcTop">${button('back',svg('back')+' Volver','hcLight')+button('settings',svg('settings')+'Objetivo y avisos','hcPrefs')}</div>
  <h1>Hábitos de lectura</h1>${goalStrip(m)}${window.sharedDesk?.summary()||''}<div class="hcColumns">${month(m)+agenda(m)}</div>
  <details class="hcHelp"><summary>Cómo se calcula la racha</summary><p>Cada día que alcanzas tu objetivo suma un día de racha. Si hoy aún no has llegado, conservas la de ayer hasta medianoche. Se suman los minutos guardados de todos los libros y las lecturas manuales. Las pausas quedan fuera.</p></details></div>`
 }
 function redraw(focus=false){
  if(document.body.dataset.view==='habits'){
   window.panel('habits');
   if(focus)document.querySelector('.hcDay[aria-pressed=true]')?.focus({preventScroll:true})
  }
  notify(true)
 }
 function form(title,inside,submit,onSave){
  modal.ariaLabel=title;
  modal.innerHTML=`<div class="hcDialogTop"><h2>${title}</h2>${button('close',svg('close'),'hcIcon','Cerrar')}</div>
  <form>${inside}<div role="alert"></div><button type="submit" class="primary">${submit}</button></form>`;
  modal.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   const values=Object.fromEntries(new FormData(e.currentTarget));
   try{
    if(onSave(values)===false)return;
    save();modal.close();redraw()
   }catch(error){modal.querySelector('[role=alert]').textContent=error.message}
  };
  modal.showModal()
 }
 function manual(){
  const m=model(),d=selected;
  const token='manual'+d.replaceAll('-','')+'0'.repeat(18);
  const key=id=>'bk_'+id+'_session_'+token;
  const get=id=>retentionJSON(data[key(id)]);
  const ids=m.bookIds.slice().sort((a,b)=>String(data['bk_'+a+'_title']).localeCompare(String(data['bk_'+b+'_title']),'es'));
  form('Registrar lectura',`<p>${E(full(d))} · Para leer sin temporizador.</p>
   <label>Libro<select name="book">${ids.map(id=>`<option value="${id}" ${id===data.focusBook?'selected':''}>${E(data['bk_'+id+'_title'])}</option>`).join('')}</select></label>
   <label>Minutos leídos sin reloj<input name="minutes" inputmode="numeric" type="number" min="0" max="720" required step="1" placeholder="15"></label>
   <p id="hcHint"></p>`,'Guardar lectura',a=>{
    if(!ids.includes(a.book)||!data['bk_'+a.book+'_title']||d>today())throw Error('Revisa el libro y la fecha.');
    const n=Number(a.minutes),old=get(a.book);
    if(!Number.isInteger(n)||n<0||n>720||!n&&!old)throw Error('Escribe los minutos que has leído.');
    if(old&&!old.manual)throw Error('Revisa el registro anterior.');
    if(!n){if(!confirm('¿Quitar este registro manual?'))return false;delete data[key(a.book)]}
    else data[key(a.book)]=JSON.stringify({day:d,ms:n*60000,manual:true,end:Date.now()})
   });
  const select=modal.querySelector('select');
  const update=()=>{
   const r=get(select.value);
   modal.querySelector('input').value=r?.manual?r.ms/60000:'';
   $('hcHint').textContent=r?.manual?'Edita el total manual de este libro o escribe 0 para quitarlo.':'Los minutos del temporizador ya se cuentan aparte.'
  };
  select.onchange=update;update()
 }
 function cue(group,cls,shift=0){
  const [text]=readingTip(group,today(),shift);
  return `<button type="button" class="${cls}" data-habit="tip" data-group="${group}" data-shift="${shift}" aria-label="Consejo de Peter. ${E(text)} Ver cómo hacerlo" aria-haspopup="dialog">${svg('light',17)}<span>${E(text)}</span>${svg('next',14)}</button>`
 }
 function tip(book,run,done,fallback,minutes){
  if(run&&!done)return fallback;
  if(!tipsEnabled(data,today(),Date.now()))return done?(run?.phase==='rest'?'Pausa completada':'Guarda tu sesión'):'Listo para empezar';
  const group=readingTipGroup({book,minutes,phase:run?.phase,returning:!!book.last});
  return cue(group,'hcDialTip',run?.round||0)
 }
 function showTip(group,shift){
  if(!Object.hasOwn(readingTips,group)||!Number.isSafeInteger(shift))return;
  const [title,detail]=readingTip(group,today(),shift);
  modal.ariaLabel='Consejo de Peter';
  modal.innerHTML=`<div class="hcDialogTop"><span class="hcTipLabel">${svg('light')} Consejo de Peter</span>${button('close',svg('close'),'hcIcon','Cerrar')}</div>
   <div class="hcTipBody" aria-live="polite"><h2>${E(title)}</h2><p>${E(detail)}</p></div>
   <div class="hcTipActions">${button('anotherTip','Otro consejo','hcLight')}${button('close','Entendido','primary')}</div>
   <details><summary>Configurar consejos</summary><div class="hcTipActions">${button('laterTip','Silenciar hoy','hcLight')}${button('offTip','Desactivar','hcLight')}</div><p>Puedes volver a activarlos en Hábitos → Objetivo y avisos.</p></details>`;
  modal.querySelector('[data-habit="anotherTip"]').onclick=()=>{
   showTip(group,shift+1);modal.querySelector('[data-habit="anotherTip"]').focus({preventScroll:true})
  };
  if(!modal.open)modal.showModal()
 }
 function settings(){
  const m=model(),s=m.summary;
  const field=(k,title,v)=>`<div class="hcTime"><label><input name="${k}On" type="checkbox" ${v?'checked':''}>${title}</label><input type="time" aria-label="${title}" name="${k}" required value="${v||(k==='read'?'19:00':'10:00')}" ${v?'':'disabled'}></div>`;
  form('Objetivo y avisos',`<label>Minutos al día<input type="number" inputmode="numeric" name="goal" value="${s.goal}" min="1" max="240" required></label>
   <p>Desde hoy. Los días anteriores conservan su objetivo.</p>
   <h3>Avisos en el aula</h3>${field('read','Lectura',m.readAt)+field('review','Repasos',m.reviewAt)}
   <p>En tu hora local, solo si tienes algo pendiente. Puedes posponerlos 30 minutos.</p>
   <div class="hcTipsSetting"><label><input name="tipsOn" type="checkbox" ${data.habitTips!=='off'?'checked':''}>Consejos de Peter</label>
    <p>En los avisos y al empezar o terminar un bloque. Sin interrupciones mientras lees.</p>
    ${data.habitTips!=='off'&&data.habitTipQuiet===today()?'<p>Silenciados hasta mañana. Guarda para reactivarlos.</p>':''}</div>
   <button type="button" class="hcLight" id="hcPeter">Avisos con la app cerrada →</button>
   <details><summary>Llevar al calendario del móvil</summary>
   <p>Usa los horarios de este formulario. Incluye los próximos 30 días y las salas y los repasos programados, sin títulos ni apuntes. Si activas los consejos, también irán en las alertas del archivo. Es una copia fija. Comprueba los avisos en tu calendario.</p>
   ${button('export',svg('date')+'Descargar .ics')}</details>`,'Guardar cambios',a=>{
    const goal=Number(a.goal),read=a.readOn?a.read:'',review=a.reviewOn?a.review:'';
    if(!Number.isInteger(goal)||goal<1||goal>240)throw Error('Elige entre 1 y 240 minutos.');
    if([read,review].some(v=>v!==''&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)))throw Error('Comprueba los horarios.');
    data['habitGoal'+today().replaceAll('-','')]=goal;
    data.habitReadAt=read;data.habitReviewAt=review;
    data.habitTips=a.tipsOn?'on':'off';data.habitTipQuiet='';
    if(read!==m.readAt||review!==m.reviewAt){data.habitQuiet='';data.habitSnooze=0}
   });
  const pushButton=modal.querySelector('#hcPeter');
  if(pushButton)pushButton.onclick=()=>{
   const peer=new URLSearchParams(location.search).get('action')==='web'?window.opener:window.parent;
   if(peer&&peer!==window&&!peer.closed){
    for(const origin of ['https://lectorapp.space','https://app-lector-journal.vercel.app'])peer.postMessage('ll:peter',origin);
    if(peer===window.opener)peer.focus()
   }else window.open('https://lectorapp.space/aula?vista=habitos&avisos=1&entrada=1','_blank','noopener')
  };
  for(const toggle of modal.querySelectorAll('.hcTime input[type=checkbox]'))toggle.onchange=()=>{
   modal.querySelector('[name="'+toggle.name.slice(0,-2)+'"]').disabled=!toggle.checked
  }
 }

 function notify(force=false){
  const host=$('habitAlert'),now=new Date(),view=document.body.dataset.view;
  if(!host||$('student').hidden||document.hidden)return;
  if(day!==today()&&view==='habits'&&!modal.open){selected=day=today();return redraw()}
  if(!force&&+now-lastCheck<15000)return;
  lastCheck=+now;
  const m=model(),s=m.summary;
  const due=!m.running&&(m.bookIds.length||m.pending)&&['home','library','progress','coach'].includes(view)&&!modal.open&&habitReminder(m,data,clockText(now),+now);
  // The timer is already in view. Only pending reviews need a banner here.
  const kind=view==='coach'?(due==='read'?'':due==='both'?'review':due):due;
  if(!kind){host.hidden=true;return}
  const text=[kind!=='review'?(m.returns.some(r=>r.day<=today())?'Tu próxima lectura está lista':'Te quedan '+(s.goal-s.minutes)+' min de lectura'):'',kind!=='read'?reviewCount(s.pending):''].filter(Boolean).join(' · ');
  const group=readingTipGroup({review:kind!=='read',minutes:s.goal-s.minutes,returning:m.returns.some(r=>r.day<=today())});
  const prompt=view!=='coach'&&tipsEnabled(data,today(),+now)?cue(group,'hcAlertTip'):'';
  host.hidden=false;
  const key=text+prompt;
  if(lastNotice===key)return;
  lastNotice=key;
  host.innerHTML=button(kind==='read'?'read':'open',svg('bell')+E(text)+svg('next',15),'hcAlertLink')+
   button('snooze','+30 min','hcSnooze','Posponer 30 minutos')+button('hide',svg('close',17),'hcIcon','Silenciar por hoy')+prompt
 }
 function move(offset){
  const target=date(selected);target.setDate(1);target.setMonth(target.getMonth()+offset);
  if(target.getFullYear()<1900||target.getFullYear()>2199)return;
  selected=local(target).slice(0,7)===day.slice(0,7)?day:local(target);
  redraw()
 }
 document.addEventListener('keydown',e=>{
  if(!e.target.dataset?.daykey)return;
  const shift={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
  if(shift){e.preventDefault();selected=habitDate(selected,shift);redraw(true)}
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-habit],button[data-daykey]');
  if(!b||!guard())return;
  const act=b.dataset.habit;
  if(b.dataset.daykey){
   selected=b.dataset.daykey;redraw(true);
   if(matchMedia('(max-width:820px)').matches)document.querySelector('.hcAgenda')?.scrollIntoView({block:'nearest'});
   return
  }
  if(act==='mark')return editMarker(b.dataset.book,undefined,b.dataset.cue);
  if(act==='plan'){
   const available=model().bookIds;
   if(!available.length)return;
   if(available.length===1)return editMarker(available[0],selected);
   return form('Elige un libro',`<label>Libro<select name="book">${available.map(id=>`<option value="${id}" ${data.focusBook===id?'selected':''}>${E(data['bk_'+id+'_title'])}</option>`).join('')}</select></label>`,'Continuar',a=>{
    modal.close();editMarker(a.book,selected);return false
   })
  }
  if(act==='week'){
   back='home';day=today();selected=b.dataset.date;visit('habits');return
  }
  if(act==='open'){
   const v=document.body.dataset.view;
   back=['library','home','progress','repeat','coach'].includes(v)?v:'coach';
   selected=day=today();visit('habits')
  }
  if(act==='back')visit(back);
  if(act==='read'){
   const m=model();
   if(!m.bookIds.length)return visit('library');
   const next=m.returns.find(r=>r.day<=today());
   if(next&&!m.running)return window.readingDesk.open(next.id);
   visit('coach')
  }
  if(act==='prev'||act==='next')move(act==='prev'?-1:1);
  if(act==='today'){selected=day=today();redraw(true)}
  if(act==='tip')return showTip(b.dataset.group,Number(b.dataset.shift));
  if(act==='laterTip'||act==='offTip'){
   if(act==='offTip')data.habitTips='off';else data.habitTipQuiet=today();
   save();modal.close();
   if(document.body.dataset.view==='coach')window.panel('coach');
   return notify(true)
  }
  if(act==='settings')settings();
  if(act==='log')manual();
  if(act==='close')modal.close();
  if(act==='export'){
   const editor=modal.querySelector('form');
   if(!editor.reportValidity())return;
   const a=Object.fromEntries(new FormData(editor));
   const snapshot={...data,habitReadAt:a.readOn?a.read:'',habitReviewAt:a.reviewOn?a.review:'',['habitGoal'+today().replaceAll('-','')]:Number(a.goal)};
   const cal=habitCalendarWithTips(habitModel(snapshot,today()),new Date(),!!a.tipsOn);
   if(cal)download('LectorLab-lecturas.ics',cal,'text/calendar;charset=utf-8');
   else modal.querySelector('[role=alert]').textContent='No hay avisos programados. Activa un horario y guarda los cambios.'
  }
  if(act==='hide'||act==='snooze'){
   if(act==='hide')data.habitQuiet=today();else data.habitSnooze=Date.now()+1800000;
   save();
   if(document.body.dataset.view==='coach')window.panel('coach');
   else notify(true)
  }
 });
 modal.addEventListener('close',()=>notify(true));
 document.addEventListener('visibilitychange',()=>notify(true));
 setInterval(()=>notify(),20000);
 return {render,compact,week,marker,notify,redraw,tip,select:d=>{selected=d}}
}
