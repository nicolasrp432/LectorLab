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
 function settings(){
  const m=model(),s=m.summary;
  const field=(k,title,v)=>`<div class="hcTime"><label><input name="${k}On" type="checkbox" ${v?'checked':''}>${title}</label><input type="time" aria-label="${title}" name="${k}" required value="${v||(k==='read'?'19:00':'10:00')}" ${v?'':'disabled'}></div>`;
  form('Objetivo y avisos',`<label>Minutos al día<input type="number" inputmode="numeric" name="goal" value="${s.goal}" min="1" max="240" required></label>
   <p>Desde hoy. Los días anteriores conservan su objetivo.</p>
   <h3>Avisos en el aula</h3>${field('read','Lectura',m.readAt)+field('review','Repasos',m.reviewAt)}
   <p>En tu hora local, solo si tienes algo pendiente. Puedes posponerlos 30 minutos.</p>
   <details><summary>Llevar al calendario del móvil</summary>
   <p>Usa los horarios de este formulario. Incluye los próximos 30 días y las salas y los repasos programados, sin títulos ni apuntes. Importa el archivo en tu calendario y comprueba sus alertas. Es una copia fija.</p>
   ${button('export',svg('date')+'Descargar .ics')}</details>`,'Guardar cambios',a=>{
    const goal=Number(a.goal),read=a.readOn?a.read:'',review=a.reviewOn?a.review:'';
    if(!Number.isInteger(goal)||goal<1||goal>240)throw Error('Elige entre 1 y 240 minutos.');
    if([read,review].some(v=>v!==''&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)))throw Error('Comprueba los horarios.');
    data['habitGoal'+today().replaceAll('-','')]=goal;
    data.habitReadAt=read;data.habitReviewAt=review;
    if(read!==m.readAt||review!==m.reviewAt){data.habitQuiet='';data.habitSnooze=0}
   });
  for(const toggle of modal.querySelectorAll('input[type=checkbox]'))toggle.onchange=()=>{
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
  const kind=(m.bookIds.length||m.pending)&&['home','library','progress','coach'].includes(view)&&!modal.open&&habitReminder(m,data,clockText(now),+now);
  if(!kind){host.hidden=true;return}
  const text=[kind!=='review'?(m.running?'Retoma tu sesión':m.returns.some(r=>r.day<=today())?'Tu próxima lectura está lista':'Te quedan '+(s.goal-s.minutes)+' min de lectura'):'',kind!=='read'?reviewCount(s.pending):''].filter(Boolean).join(' · ');
  host.hidden=false;
  if(lastNotice===text)return;
  lastNotice=text;
  host.innerHTML=button(kind==='read'?'read':'open',svg('bell')+E(text)+svg('next',15),'hcAlertLink')+
   button('snooze','+30 min','hcSnooze','Posponer 30 minutos')+button('hide',svg('close',17),'hcIcon','Silenciar por hoy')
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
  if(act==='settings')settings();
  if(act==='log')manual();
  if(act==='close')modal.close();
  if(act==='export'){
   const editor=modal.querySelector('form');
   if(!editor.reportValidity())return;
   const a=Object.fromEntries(new FormData(editor));
   const snapshot={...data,habitReadAt:a.readOn?a.read:'',habitReviewAt:a.reviewOn?a.review:'',['habitGoal'+today().replaceAll('-','')]:Number(a.goal)};
   const cal=habitCalendar(habitModel(snapshot,today()),new Date());
   if(cal)download('LectorLab-lecturas.ics',cal,'text/calendar;charset=utf-8');
   else modal.querySelector('[role=alert]').textContent='No hay avisos programados. Activa un horario y guarda los cambios.'
  }
  if(act==='hide'||act==='snooze'){
   if(act==='hide')data.habitQuiet=today();else data.habitSnooze=Date.now()+1800000;
   save();notify(true)
  }
 });
 modal.addEventListener('close',()=>notify(true));
 document.addEventListener('visibilitychange',()=>notify(true));
 setInterval(()=>notify(),20000);
 return {render,compact,week,marker,notify,redraw,select:d=>{selected=d}}
}
