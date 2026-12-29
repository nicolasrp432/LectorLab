function sharedSlot(minutes,now){
 const cycle=(minutes===25?30:60)*60000,start=Math.floor(now/cycle)*cycle;
 const until=start+minutes*60000;
 return {minutes,start,until,next:start+cycle,open:now<until-10000}
}
function sharedPlans(state){
 return Object.entries(state).filter(([k,v])=>/^roomAt\d{13}$/.test(k)&&[25,50].includes(v))
 .map(([k,minutes])=>({minutes,start:Number(k.slice(6))}))
 .filter(x=>sharedSlot(x.minutes,x.start).start===x.start).sort((a,b)=>a.start-b.start)
}
function sharedReading(api,visit,icon,read){
 const labels={25:'Faro',50:'Bahía'},date=t=>new Date(t);
 const pad=n=>String(n).padStart(2,'0');
 const day=t=>date(t).getFullYear()+'-'+pad(date(t).getMonth()+1)+'-'+pad(date(t).getDate());
 const time=t=>date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
 const short=t=>date(t).toLocaleDateString('es-ES',{day:'numeric',month:'short',timeZone:'Europe/Madrid'});
 const msg={closed:'Ha cambiado el bloque. Elige el siguiente horario.',conflict:'La sala está actualizándose. Inténtalo otra vez.',suspended:'Tu participación en el club está en pausa.'};
 const dialog=document.createElement('dialog');dialog.id='srDialog';dialog.setAttribute('aria-labelledby','srTitle');document.body.append(dialog);
 const btn=(act,label,value='',cl='')=>`<button type="button" class="${cl}" data-sr="${act}" data-slot="${value}">${label}</button>`;
 const slots=()=>sharedPlans(read());
 let state=null,skew=0,lastSync=0,live=null,busy=false,pending=false,lastRun=0,serial=0;
 const now=()=>Date.now()+skew;
 const name=n=>'Sala '+labels[n];
 const count=n=>n===1?'1 lector':n+' lectores';
 const issue=t=>{const el=dialog.open?dialog.querySelector('[role=status]'):$('srError');if(el)el.textContent=t};
 function modal(title,html){
  dialog.innerHTML=`<div class="srRow"><h2 id="srTitle">${title}</h2>${btn('close','×','','srClose')}</div>${html}<p role="status"></p>`;
  dialog.querySelector('.srClose').setAttribute('aria-label','Cerrar');
  if(!dialog.open)dialog.showModal()
 }
 async function call(cmd='status',extra={}){
  const n=++serial;
  let r;
  for(let i=0;i<3;i++){
   const sent=Date.now();
   r=await api({op:'circle',cmd,...extra});
   if(!r?.now&&r?.error==='conflict'){await new Promise(resolve=>setTimeout(resolve,150+i*350+Math.random()*180));continue}
   if(r?.now&&n===serial){
    skew=Math.round(r.now-(sent+Date.now())/2);
    state=r;lastSync=Date.now();paint()
   }
   break
  }
  if(!r?.week)throw Error(msg[r?.error]||'No se pudo actualizar la sala. Revisa la conexión.');
  return r
 }
 function challenge(){
  const w=state?.week;
  if(!w)return '<span>Consultando el reto…</span>';
  const total=w.total,joined=w.mine!==null;
  return `<div class="srRow"><div><small>Reto semanal · ${short(w.start+'T12:00:00Z')} – ${short(Date.parse(w.start+'T12:00:00Z')+6*86400000)}</small>
   <h2>${total>=w.goal?'¡Reto conseguido!':w.title}</h2></div>
   <strong>${total} <span>/ ${w.goal} min</span></strong></div>
   <progress max="${w.goal}" value="${Math.min(w.goal,total)}" aria-label="Minutos del grupo"></progress>
   <div class="srRow"><span>${count(w.people)}${joined?' · Tú aportas '+w.mine+' min':''}</span>
   ${btn('goal',joined?'Mi aportación':'Unirme al reto','','srPrimary')}</div>`
 }
 function paint(){
  const w=state.week;
  if($('srGoal'))$('srGoal').innerHTML=challenge();
  document.querySelectorAll('[data-sr-count]').forEach(el=>{
   const n=state.counts[el.dataset.srCount];
   el.textContent=n?count(n)+' en sala':'Sala libre'
  });
  document.querySelectorAll('[data-sr-mini]').forEach(el=>el.textContent=w.total+' / '+w.goal+' min'+(w.mine!==null?' · Tú '+w.mine+' min':''));
  if($('srLive'))$('srLive').textContent=count(state.counts[$('srLive').dataset.kind]||0)+' en sala';
  if($('srError'))$('srError').textContent=''
 }
 function card(n){
  return `<section class="srCard sr${n}">
    <div class="srScene"><span data-sr-count="${n}">…</span><div><h2>${name(n)}</h2><span>${n} min de lectura · ${n===25?5:10} de pausa</span></div></div>
    <div class="srBody"><div class="srRow"><span data-sr-timing="${n}"></span><b data-sr-left="${n}"></b></div>
    <div class="srButtons">${btn('enter','Entrar',n,'srPrimary')}${btn('plan',icon('date',17)+' Agendar',n,'srSoft')}</div></div>
   </section>`
 }
 const link=()=>btn('open',icon('timer',20)+'<span>Salas de lectura<small>Reto semanal del Club</small></span>'+icon('arrow',18),'','srLink');
 function summary(){
  queueMicrotask(refresh);
  return btn('open',icon('timer',18)+'<span>Reto del Club</span><strong data-sr-mini>Ver salas</strong>'+icon('arrow',16),'','srSummary')
 }
 function agenda(d,future){
  const list=slots().filter(s=>day(s.start)===d);
  if(!list.length&&!future)return '';
  return `<div class="srAgenda" data-room-day="${d}" data-bucket="${Math.floor(now()/15000)}">${list.map(s=>{
   const open=now()>=s.start&&now()<s.start+s.minutes*60000-10000;
   return `<div class="srRow"><span>${time(s.start)} · ${name(s.minutes)}</span>${open?btn('enter','Entrar',s.minutes,'srPrimary'):s.start>now()?btn('cancel','Quitar',s.start):''}</div>`
  }).join('')}${future?btn('plan','＋ Agendar sala',d,'srSoft'):''}</div>`
 }
 function render(){
  queueMicrotask(refresh);
  return `<div class="srPage"><div class="srRow srNav">${btn('club','← Club de Peter')+btn('calendar',icon('date',17)+' Calendario')}</div>
  <h1>Leemos juntos</h1><p>Elige tu libro. Compartimos el reloj y leemos en silencio.</p>
  <section id="srGoal">${challenge()}</section><div id="srError" role="status"></div>
  <div class="srCards">${card(25)+card(50)}</div>
  <p class="srNote">Hora local · Puedes entrar con la lectura empezada. Solo acumulas el tiempo que lees.</p></div>`
 }
 function times(){
  const n=Number($('srKind').value),d=$('srDate').value,first=Date.parse(d+'T00:00:00');
  let opts='';
  for(let t=Math.ceil(first/1800000)*1800000;t<first+26*3600000;t+=1800000){
   if(t>now()&&day(t)===d&&sharedSlot(n,t).start===t)
    opts+=`<option value="${t}">${time(t)} – ${time(t+n*60000)}</option>`
  }
  $('srSlot').innerHTML=opts||'<option value="">Elige otro día</option>';
  dialog.querySelector('[data-sr=reserve]').disabled=!opts
 }
 function plan(n,d){
  const next=sharedSlot(n,now()).next;
  modal('Agendar lectura',`<label>Sala<select id="srKind"><option value="25">Faro · 25 min</option><option value="50" ${n===50?'selected':''}>Bahía · 50 min</option></select></label>
  <label>Día<input id="srDate" type="date" min="${day(now())}" value="${d||day(next)}"></label>
  <label>Horario local<select id="srSlot"></select></label>${btn('reserve','Añadir al calendario','','srPrimary')}`);
  $('srKind').onchange=$('srDate').onchange=times;times()
 }
 function reserve(){
  const n=Number($('srKind').value),start=Number($('srSlot').value);
  if(start<=now()||sharedSlot(n,start).start!==start){times();return issue('Elige otro horario.')}
  if(slots().some(s=>s.start<start+n*60000&&start<s.start+s.minutes*60000))return issue('Ya tienes una sala a esa hora.');
  read()['roomAt'+start]=n;save();window.habitDesk?.redraw();
  modal('Lectura agendada',`<p>${name(n)} · ${date(start).toLocaleDateString('es-ES')} · ${time(start)}</p>${btn('calendar','Ver en el calendario',day(start),'srPrimary')}`)
 }
 function enter(n){
  if(window.readingDesk?.activeSession())return modal('Tienes una sesión abierta','<p>Guárdala o descártala antes de cambiar de sala.</p>'+btn('clock','Volver al temporizador','','srPrimary'));
  const slot=sharedSlot(n,now());
  if(!slot.open)return plan(n);
  const books=clubBooks(read()).filter(b=>read()['bk_'+b.bookId+'_state']!=='Archivado');
  if(!books.length)return modal('Elige tu lectura','<p>Añade un libro para empezar.</p>'+btn('library','Ir a la biblioteca','','srPrimary'));
  const target=window.readingDesk?.preferred()?.id;
  modal(name(n),`<p>El bloque termina a las ${time(slot.until)}. Tu libro es privado. Solo se muestra el número de lectores.</p>
  <label>Mi libro<select id="srBook">${books.map(b=>`<option value="${b.bookId}" ${b.bookId===target?'selected':''}>${E(b.book)}</option>`).join('')}</select></label>
  ${btn('start','Empezar a leer',n,'srPrimary')}`);
  dialog.dataset.start=String(slot.start)
 }
 async function start(minutes){
  const start=Number(dialog.dataset.start),until=start+minutes*60000,id=$('srBook').value;
  await call('enter',{minutes,start});
  const room={minutes,start,until,skew};
  if(!dialog.open||now()>=until||!window.readingDesk.startRoom(id,room)){
   await call('exit',{until});return issue('La sesión ha cambiado. Vuelve a elegir la sala.')
  }
  live=until;lastRun=Date.now();dialog.close();paint()
 }
 function goal(){
  const w=state.week;
  modal(w.title,`<p>Sumamos los minutos guardados con el temporizador esta semana, en sala o por tu cuenta. De lunes a domingo, hora de Madrid.</p>
  <p>${w.mine===null?'El grupo verá el total y cuántos participamos. Puedes retirar tu aportación cuando quieras.':'Llevas '+w.mine+' min. Si sales, se restarán del reto y conservarás tu historial.'}</p>
  ${w.mine===null?btn('join','Sumar mis minutos',w.start,'srPrimary'):btn('withdraw','Salir del reto',w.start,'srSoft')}`)
 }
 async function act(a,v){
  if(a==='close')return dialog.close();
  if(['open','club','calendar','clock','library'].includes(a)){
   dialog.close();
   if(a==='calendar'&&v)window.habitDesk?.select(v);
   return visit(({open:'rooms',club:'club',calendar:'habits',clock:'coach',library:'library'})[a])
  }
  if(a==='goal')goal();
  if(a==='plan')plan(Number(v)||25,v.includes('-')?v:'');
  if(a==='reserve')reserve();
  if(a==='cancel'){read()['roomAt'+v]='';save();window.habitDesk.redraw()}
  if(a==='enter')enter(Number(v));
  if(a==='start')await start(Number(v));
  if(a==='join'||a==='withdraw'){await call(a,{week:v});dialog.close()}
  if(a==='retry')await call()
 }
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-sr]');
  if(!b||busy||!guard())return;
  busy=true;b.disabled=true;
  try{await act(b.dataset.sr,b.dataset.slot)}catch(err){issue(err.message)}
  finally{busy=false;b.disabled=false}
 });
 function refresh(){
  tick();if(state)paint();
  if(Date.now()-lastSync>15000)sync()
 }
 async function sync(){
  if(pending||busy){lastSync=0;return}
  pending=true;lastSync=Date.now();
  try{await call()}catch{
   if($('srGoal')&&!state)$('srGoal').innerHTML=btn('retry','Cargar reto');
   issue('Sin conexión con el Club.')
  }finally{pending=false}
 }
 function tick(){
  const t=now();
  if(document.body.dataset.view==='habits'){
   const item=document.querySelector('[data-room-day]');
   if(item&&Math.floor(t/15000)!==Number(item.dataset.bucket)&&!document.querySelector('dialog[open]')){
    const d=item.dataset.roomDay;
    item.outerHTML=agenda(d,true)
   }
  }
  if(document.body.dataset.view==='rooms'&&$('srGoal'))for(const n of [25,50]){
   const s=sharedSlot(n,t);
   document.querySelector(`[data-sr-timing="${n}"]`).textContent=s.open?'Hasta las '+time(s.until):'Próximo bloque · '+time(s.next);
   document.querySelector(`[data-sr-left="${n}"]`).textContent=readingDuration(Math.ceil(((s.open?s.until:s.next)-t)/1000)*1000);
   document.querySelectorAll(`[data-sr=enter][data-slot="${n}"]`).forEach(b=>{b.textContent=s.open?'Entrar':'En pausa';b.disabled=!s.open})
  }
  if(busy||pending)return;
  const active=window.readingDesk?.activeSession(),r=active?.room;
  if(r&&!active.paused&&r.until>t){
   if(live!==r.until||Date.now()-lastRun>45000){
    live=r.until;lastRun=Date.now();
    call('pulse',{minutes:r.minutes,start:r.start}).catch(()=>{})
   }
  }else if(live){
   const until=live;live=null;call('exit',{until}).catch(()=>{})
  }
  if($('srLive')&&state)$('srLive').textContent=active?.paused?'En pausa':r?.until<=t?'Sala finalizada':count(state.counts[r?.minutes]||0)+' en sala';
  if((['rooms','habits'].includes(document.body.dataset.view))&&Date.now()-lastSync>60000)sync()
 }
 setInterval(()=>{if(!document.hidden)tick()},1000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(['rooms','habits'].includes(document.body.dataset.view))refresh();else tick()}});
 return {render,link,summary,agenda,any:()=>slots().length>0,has:d=>slots().some(s=>day(s.start)===d),saved:()=>{const retry=()=>pending||busy?setTimeout(retry,800):sync();setTimeout(retry,500)}}
}
