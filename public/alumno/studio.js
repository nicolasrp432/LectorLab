(()=>{
 const metric=(value,name)=>`<div><strong>${E(String(value??'—'))}</strong><span>${name}</span></div>`;
 const number=x=>new Intl.NumberFormat('es-ES').format(x);
 const dateLabel=d=>d.toLocaleDateString('es-ES',{day:'numeric',month:'short'});
 function chart(host,times,period){
  const today=new Date();
  const dates=Array.from({length:period},(_,i)=>new Date(today.getFullYear(),today.getMonth(),today.getDate()+1-period+i));
  const counts=new Map(dates.map(d=>[d.toDateString(),0]));
  for(const ms of times){
   const key=new Date(ms).toDateString();
   if(counts.has(key)&&ms<=Date.now())counts.set(key,counts.get(key)+1);
  }
  const values=[...counts.values()],max=Math.max(...values,1);
  const active=$('activeDays');
  if(active)active.textContent=String(values.filter(v=>v>0).length);
  const amount=n=>n+(n===1?' ejercicio':' ejercicios');
  const label=i=>dateLabel(dates[i])+' · '+amount(values[i]);
  host.innerHTML=`<div class="statHead"><b>${amount(values.reduce((a,b)=>a+b,0))}</b><div>${[7,30].map(p=>`<button aria-pressed="${period===p}" data-period="${p}">${p} días</button>`).join('')}</div></div>
  <div class="columns">${values.map((v,i)=>`<button aria-label="${label(i)}" title="${label(i)}" data-index="${i}"><i style="height:${v?Math.max(7,v/max*100):0}%"></i></button>`).join('')}</div><div class="statHead"><span>${dateLabel(dates[0])}</span><b aria-live="polite">${label(period-1)}</b></div>`;
  host.onclick=e=>{
   const b=e.target.closest('button');
   if(b?.dataset.period)chart(host,times,+b.dataset.period);
   if(b?.dataset.index)host.querySelector('[aria-live]').textContent=label(+b.dataset.index)
  }
 }
 async function appStats(host){
  const account=window.lectorAccount;
  if(!account?.uid){host.innerHTML=account?'<button data-lib="login">Conectar LectorApp</button>':'<a href="https://lectorapp.space/">Abrir LectorApp ↗</a>';return}
  try{
   const {profile:p,times}=await account.stats();
   host.innerHTML='<div class="metrics">'+metric(number(p.xp),'XP totales')+metric(p.level,'Nivel')+'<div><strong id="activeDays">—</strong><span>Días activos</span></div>'+'</div><div class="activity"></div>';
   const plot=host.lastElementChild;
   if(times)chart(plot,times,7);
   else plot.textContent='Actividad no disponible.';
  }catch{host.innerHTML='<button>Reintentar conexión</button>';host.firstChild.onclick=()=>appStats(host)}
 }
 window.showProgress=()=>{
  dashboard();
  const extra=$('body').innerHTML;
  const n=days.filter(d=>data['done'+d]).length, pc=Math.round(n*100/days.length);
  const ids=Object.keys(data).filter(k=>/^bk_[a-z0-9]+_title$/.test(k)&&data[k.slice(0,-5)+'state']!=='Archivado').map(k=>k.slice(0,-5));
  const total=type=>ids.reduce((sum,id)=>sum+Object.keys(data).filter(k=>k.startsWith(id+type+'_')&&data[k]).length,0);
  const next=days.find(d=>!data['done'+d])||1;
  const reading=valid('B')?'B':valid('A')?'A':'',search=valid('D')?'D':valid('C')?'C':'';
  const recall=[20,16,14,13].find(d=>score('mem'+d)!=='—');
  const skills=[
   ['Ritmo',reading&&ppm(reading)?ppm(reading)+' ppm':null,reading==='A'?21:1],
   ['Búsqueda',search?data['score'+search]+'/2'+(data['time'+search]?' · '+data['time'+search]+' s':''):null,search==='C'?19:4],
   ['Comprensión',reading?data['score'+reading]+'/5':null,reading==='A'?21:1],
   ['Recuerdo',recall?data['mem'+recall]+'/3':null,13],
   ['Aplicación',[data.plan,data.acted,data.acted&&data.reviewed].filter(Boolean).length+'/3',18]
  ];
  $('body').innerHTML=`<div class="statHead"><h1>Progreso</h1>${window.habitDesk?.compact()||`<button data-day="${next}" class="primary">Día ${next} →</button>`}</div>
  <div class="tpActions">${window.weeklyDesk?.trigger()||''}${window.passportDesk?.trigger()||''}</div>
  ${window.retentionPanel?.switcher()||''}<div id="overall" ${window.retentionPanel&&!window.retentionPanel.overall?'hidden':''}>
  <div class="insights">
   <div class="statBox deep"><small>Leer con criterio</small><div class="courseStat"><div class="wheel" style="--pct:${pc}%"><strong>${pc}%</strong></div><div><h2>${n} de ${days.length}</h2>sesiones completas</div></div>
    ${window.courseDeck?.enabled()?`<button class="under" data-view="course">${window.courseDeck.count()} / 23 vídeos vistos →</button>`:''}
    <div class="steps">${modules.map((m,i)=>{
     const segment=days.slice(3*i,3*i+3);
     return `<button data-day="${segment.find(d=>!data['done'+d])||segment[0]}" aria-label="Módulo ${i+1} · ${E(m[0])}"><span>${segment.map(d=>`<i class="${data['done'+d]?'lit':''}"></i>`).join('')}</span>${fmt(i+1)}</button>`
    }).join('')}</div>
    <button class="under" data-day="28">${data.done28?'✓ ':''}Control · Día 28 ↗</button>
   </div>
   <div class="statBox"><div class="statHead"><small>LectorApp</small><a href="https://lectorapp.space/" target="_blank" rel="noopener noreferrer">Entrenar ↗</a></div><div id="training">Cargando actividad…</div></div>
   <div class="statBox"><small>Últimos resultados · Academia</small>${skills.map(([name,value,day])=>`<button class="skill" data-day="${day}"><span>${name}</span><b>${value?E(value):'Medir'} →</b></button>`).join('')}</div>
   <div class="statBox"><small>Biblioteca</small><div class="metrics">${metric(ids.length,'Libros')+metric(ids.filter(id=>data[id+'state']==='Terminado').length,'Leídos')+metric(total('note'),'Apuntes')}</div>
   <button class="skill" data-view="repeat">${total('ask')} preguntas <b>Repasar →</b></button>
   <button class="skill" data-view="books">${books.reduce((a,b)=>a+b.pages.filter(q=>data[keyOf(b.id,q.id)+'ready']).length,0)} de 52 fichas <b>Fichas →</b></button></div>
  </div><details><summary>Comparar pruebas y practicar</summary>${extra}</details></div>`;
  window.retentionPanel?.draw();
  appStats($('training'))
 };
 window.lessonRoute=n=>{
  const route=$('route'),rows=[...route.querySelectorAll('button')];
  if(rows.length!==22)return;
  route.querySelectorAll('small').forEach((el,i)=>{
   const group=document.createElement('details'),head=document.createElement('summary');
   head.textContent=el.textContent;group.open=i===Math.floor(days.indexOf(n)/3);
   group.append(head,...rows.slice(i*3,i*3+3));el.replaceWith(group)
  })
 };
 window.mountLesson=n=>{
  window.lessonRoute(n);
  const lesson=lessons.find(l=>l.day===n),body=$('body');
  const h=body.querySelector('h2'),note=body.querySelector('p.note');
  if(window.courseDeck?.enabled()){
   window.courseDeck.mount(n,document.createElement('div'));
   return
  }
  // Full lessons are served only after the purchase check. The introductions stay as a fallback.
  const full=document.body.dataset.films==='1',film=(d,ext)=>`/api/pack/academia/clase/${d}.${ext}`;
  const intro=`<video controls playsinline preload="metadata" aria-label="Introducción visual al día ${n}" poster="/assets/planos/lago.webp" src="/alumno/intro/${n}.mp4"></video>
   <button aria-label="Reproducir introducción" class="playCover"><span>INTRODUCCIÓN VISUAL · 0:12</span><strong>${E(lesson.title)}</strong><i>▶</i></button>`;
  const screening=(d,title)=>`<video controlslist="nodownload" playsinline preload="metadata" aria-label="Clase en vídeo · ${E(title)}" poster="${film(d,'jpg')}" src="${film(d,'mp4')}"><track kind="captions" srclang="es" label="Español" src="${film(d,'vtt')}"></video>
   <button aria-label="Reproducir la clase · ${E(title)}" class="playCover film"><i>▶</i></button>`;
  h.insertAdjacentHTML('beforebegin',`${full&&n===1?'<div class="opening" role="group" aria-label="Clases del día 1"><button data-film="0" aria-pressed="false">Antes de empezar · El hábito de abrirlo</button><button data-film="1" aria-pressed="true">Clase 1</button></div>':''}<div class="theater">
   ${full?screening(n,lesson.title):intro}
  </div><div class="statHead sessionLine"><b>Día ${n} · ${lesson.mins} min</b><button class="goTask">Ir a la práctica ↓</button></div>`);
  h.hidden=true;
  const theater=body.querySelector('.theater'),jump=body.querySelector('.goTask');
  let video;
  const connect=silent=>{
   video=theater.querySelector('video');
   const play=theater.querySelector('.playCover'),current=video;
   const restore=()=>{play.hidden=false;h.hidden=true;if(!silent)current.controls=false;current.load()};
   play.onclick=()=>{if(silent)current.muted=true;current.play().catch(()=>{current.controls=true;play.hidden=true;h.hidden=false})};
   current.onplay=()=>{current.controls=true;play.hidden=true;h.hidden=false};
   current.onended=()=>{restore();jump.classList.add('primary')};
   if(!silent)current.onerror=()=>{if(theater.contains(current)){theater.innerHTML=intro;connect(true)}};
  };
  connect(!full);
  const opening=body.querySelector('.opening');
  if(opening)opening.onclick=e=>{
   const choice=e.target.closest('[data-film]');
   if(!choice)return;
   video.pause();
   for(const b of opening.children)b.setAttribute('aria-pressed',String(b===choice));
   theater.innerHTML=choice.dataset.film==='0'?screening(0,'El hábito de abrirlo'):screening(n,lesson.title);
   connect(false)
  };
  if(note)note.hidden=true;
  const guide=body.querySelector('section.guide');
  if(guide){const box=document.createElement('details');box.innerHTML='<summary>Antes de empezar</summary>';guide.querySelector('b')?.remove();guide.replaceWith(box);box.append(guide)}
  const instructions=body.querySelector('section .read')?.parentElement;
  if(instructions){
   const box=document.createElement('details');box.innerHTML='<summary>Cómo practicar</summary>';
   instructions.replaceWith(box);box.append(instructions)
  }
  const practice=document.createElement('div');practice.className='mvPractice';
  while(jump.parentElement.nextSibling)practice.append(jump.parentElement.nextSibling);
  body.append(practice);window.readingPath.mount(n,practice);
  jump.onclick=()=>{
   video.pause();
   const target=practice.querySelector('textarea')||body.querySelector('input,select');
   if(target){target.style.scrollMarginTop='96px';target.scrollIntoView({block:'start'})}
  };
 };
})();
