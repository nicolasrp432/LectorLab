// Local planner. A scheduled review is an opportunity, never proof of forgetting.
function readingPlans(state,day){
 const dayNumber=retentionDay(day);
 const books=retentionReport(state,day);
 const sessions=readingSessions(state,day,books.map(b=>b.id)).rows;
 const touched=new Map();
 for(const r of sessions)touched.set(r.id,Math.max(touched.get(r.id)||0,r.end||0));
 const plans=books.map(book=>{
  const id=book.id,get=k=>String(state['bk_'+id+'_'+k]??'');
  const recent=items=>items.slice().sort((a,b)=>b.date.localeCompare(a.date));
  const history=book.cards.map(c=>{
   const log=retentionHistory(get,c.n,day);
   const [when,mark]=log.at(-1)||[];
   const weak=['again','parcial','reforzar'].includes(mark);
   const late=dayNumber-retentionDay(c.due);
   const missed=log.slice(-3).filter(([,v])=>['again','parcial','reforzar'].includes(v)).length;
   return {...c,when,weak,late,rank:(weak?80:0)+missed*7+Math.min(45,late)+(c.start&&dayNumber-retentionDay(c.start)>=30?9:0)}
  });
  const ready=history.filter(c=>get('answer_'+c.n).trim()&&c.late>=0&&c.when!==day).sort((a,b)=>b.rank-a.rank||a.n.localeCompare(b.n));
  const tested=history.find(c=>c.when===day);
  const latest=new Map();
  for(const entry of recent(book.explain)){
   const key=entry.origin||entry.n||entry.label;
   if(!latest.has(key)&&(!entry.n||!latest.has(entry.n)))latest.set(key,entry);
   if(entry.n&&!latest.has(entry.n))latest.set(entry.n,entry)
  }
  const unclear=[...new Set(latest.values())].filter(r=>!r.ok&&r.date<day&&(!r.ai||r.reference))
    .sort((a,b)=>Number(b.level==='reforzar')-Number(a.level==='reforzar')||a.date.localeCompare(b.date))[0];
  const explained=recent(book.explain).find(r=>r.date===day);
  const applied=recent(book.apply).find(r=>r.date===day);
  const retries=recent(book.apply).filter((r,i,rows)=>!r.ok&&r.date<day&&rows.findIndex(x=>x.label===r.label)===i);
  const attempt=book.plans.map((p,index)=>({...p,index})).concat(retries.map(r=>({action:r.label,index:'new'})));
  const pinned=state.focusBook===id;
  const score=(ready.length&&!tested?120+ready[0].rank:0)+(!explained&&unclear?65:0)+(!applied&&attempt.length?30:0)+(pinned?12:0)+(get('state')==='Leyendo'?9:0);
  const aim=get('aimDay')===day?get('readingAim'):'';
  const progress=[!!(tested||!ready.length&&aim),sessions.some(r=>r.id===id&&r.day===day),!!explained,!!applied].filter(Boolean).length;
  return {...book,ready,tested,unclear,explained,applied,attempt,score,aim,progress,last:touched.get(id)||0}
 });
 return plans.sort((a,b)=>b.score-a.score||a.last-b.last||a.title.localeCompare(b.title,'es'))
}
function readingDuration(ms){
 const s=Math.floor(ms/1000),pad=n=>String(n).padStart(2,'0');
 return (s>=3600?pad(Math.floor(s/3600))+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60)
}
function readingTime(run,now){
 const limit=run.phase==='rest'?run.rest*60000:run.minutes*60000||12*3600000;
 if(run.room){
  const stop=run.room.until-run.room.skew;
  const elapsed=Math.floor(Math.min(limit,run.spent+(run.start?Math.max(0,Math.min(now,stop)-run.start):0)));
  const remaining=Math.max(0,Math.min(limit,stop-now));
  return {finished:remaining===0,elapsed,reading:elapsed,left:Math.ceil(remaining/1000)*1000,part:1-remaining/limit}
 }
 const elapsed=Math.min(limit,run.spent+(run.start?Math.max(0,now-run.start):0));
 const finished=elapsed>=limit;
 const reading=run.total+(run.phase==='read'?elapsed:0);
 const left=run.minutes?Math.ceil((limit-elapsed)/1000)*1000:elapsed;
 return {finished,elapsed,reading,left,part:elapsed/limit}
}
function readingSessions(state,day,ids){
 const books=new Set(ids),rows=[];
 for(const k of Object.keys(state)){
  const m=k.match(/^bk_([a-z0-9]{6,40})_session_([a-z0-9]{32})$/);
  if(!m||!books.has(m[1]))continue;
  const r=retentionJSON(state[k]);
  if(retentionDay(r?.day)<=retentionDay(day)&&Number.isSafeInteger(r.ms)&&r.ms>=1000&&r.ms<=86400000)
   rows.push({...r,id:m[1],token:m[2]})
 }
 const week=rows.filter(r=>retentionDay(day)-retentionDay(r.day)<7);
 const sum=list=>list.reduce((t,r)=>t+r.ms,0);
 return {rows,week,total:sum(rows),last7:sum(week),today:sum(week.filter(r=>r.day===day)),days:new Set(week.map(r=>r.day)).size}
}
function readingRoutine({today,at,date,clock,icon,ids,val,put,picture,uid,dialog,modal,gradeCard,advance,source}){
 let chosen='',minutes=25,index=0,currentPlan=null,lastBook='',pauseMins=5,custom=false,quiet=false,beep=false,audio,lastPhase='',lastDay='';
 const compact=location.hash==='#foco';
 const settings=id=>{
  const pref=retentionJSON(val(id,'focusSetup'));
  if(pref&&Number.isInteger(pref.minutes)&&pref.minutes>=0&&pref.minutes<=240&&Number.isInteger(pref.rest)&&pref.rest>=1&&pref.rest<=60)return pref;
  return null
 };
 function remember(id,m,r,isCustom){
  minutes=m;pauseMins=r;custom=isCustom;lastBook=id;
  put(id,'focusSetup',JSON.stringify({minutes:m,rest:r,custom:isCustom}))
 }
 function adjust(id,fromHome=false){
  const pref=settings(id),run=readRun(id);
  if(run?.room||run?.phase==='rest')return;
  const snapshot=JSON.stringify(run);
  const spent=run&&readingTime(run,Date.now());
  const min=spent?Math.max(1,Math.ceil(spent.elapsed/60000)):1;
  if(min>240)return alert('Guarda esta lectura antes de ajustar el siguiente bloque.');
  const m=Math.max(min,run?.minutes||pref?.minutes||(fromHome?habitModel(data,today()).summary.goal:minutes)||25);
  const r=run?.breakMinutes||pref?.rest||(m===50?10:5);
  dialog('Tu reloj de lectura',`<p>${E(val(id,'title'))}</p>
   <div class="rlFields"><label>Lectura · min<input type="number" min="${min}" max="240" inputmode="numeric" name="minutes" value="${m}" required></label>
   <label>Pausa · min<input type="number" min="1" max="60" inputmode="numeric" name="rest" value="${r}" required></label></div>
   <label class="rrToggle"><input type="checkbox" name="goal"> Usar este tiempo como objetivo diario</label>
   <p class="rrHint">${run?'Se conserva el tiempo leído.':'Recordaremos estos tiempos para este libro.'} Las pausas no suman minutos.</p>`,'Aplicar',a=>{
    const n=Number(a.minutes),rest=Number(a.rest);
    if(!Number.isInteger(n)||n<1||n>240||!Number.isInteger(rest)||rest<1||rest>60)throw Error('Elige de 1 a 240 min de lectura y de 1 a 60 de pausa.');
    if(snapshot!==JSON.stringify(readRun(id))||!ids().includes(id)||val(id,'state')==='Archivado')throw Error('La sesión cambió. Vuelve a abrir el reloj.');
    const current=run&&readingTime(run,Date.now());
    if(current&&current.elapsed>n*60000)throw Error('Ya llevas más tiempo. Elige un bloque mayor o guarda la sesión.');
    remember(id,n,rest,true);
    if(a.goal)data['habitGoal'+today().replaceAll('-','')]=n;
    if(run)write(id,{...run,minutes:n,breakMinutes:rest,spent:current.elapsed,start:run.start&&!current.finished?Date.now():0});
    else{save();if(!fromHome)refresh()}
    if(fromHome)window.panel('home')
   })
 }
 const report=()=>readingPlans(data,today());
 const plans=()=>report().find(b=>b.id===chosen);
 const str=(s,max=145)=>s.length>max?s.slice(0,max-1)+'…':s;
 const duration=ms=>ms<60000?Math.floor(ms/1000)+' s':ms<3600000?Math.floor(ms/60000)+' min':Math.floor(ms/3600000)+' h '+Math.floor(ms/60000)%60+' min';
 const finishedBook=id=>val(id,'state')==='Terminado'||Number(val(id,'progress'))===1;
 const readRun=id=>{
  const raw=val(id,'readingRun');if(!raw)return null;
  const run=retentionJSON(raw);
  if(!run||!/^[a-z0-9]{32}$/.test(run.token)||!['rest','read'].includes(run.phase)||!['minutes','rest','spent','start','total','round'].every(k=>Number.isSafeInteger(run[k])&&run[k]>=0)||run.minutes>240||run.rest>60||run.total>86400000||val(id,'session_'+run.token))return null;
  if(run.room){
   const r=run.room;
   if(![25,50].includes(r.minutes)||r.minutes!==run.minutes||run.phase!=='read'||!Number.isSafeInteger(r.start)||!Number.isFinite(r.skew)||r.until!==r.start+r.minutes*60000)return null
  }
  return run
 };
 const live=()=>ids().filter(id=>val(id,'state')!=='Archivado').map(id=>({id,run:readRun(id)})).find(x=>x.run);
 const choose=(books=report())=>{const target=live()?.id||chosen||(compact||settings(data.focusBook)?data.focusBook:null);return books.find(b=>b.id===target)||books.find(b=>b.progress>0&&b.progress<4)||books[0]};
 const action=(kind,label,cls='',ref='')=>`<button type="button" class="${cls}" data-routine="${kind}" data-value="${E(ref)}">${label}</button>`;
 const nm=(label,k)=>icon(k,17)+' '+label;
 function refresh(){if(document.body.dataset.view==='coach')window.panel('coach');tick()}
 function write(id,run){
  put(id,'readingRun',run?JSON.stringify(run):'');save();window.flushClock?.();lastPhase='';refresh()
 }
 function prompt(){
  const book=choose();if(!book)return '';
  const session=live(),why=book.ready.length?'Repasa una idea':book.unclear?'Aclara un concepto':book.attempt.length?'Tienes un reto pendiente':'Prepara tu lectura';
  return `<button type="button" class="coachEntry dailyEntry" data-view="coach"><span class="coachIcon">${icon('timer',23)}</span><span><b>${session?'Volver al temporizador':'Mi rutina de hoy'}</b><span>${E(str(book.title,55))} · ${session?duration(readingTime(session.run,Date.now()).reading):why}</span></span>${icon('arrow',21)}</button>`
 }
 function stats(scope){
  const s=readingSessions(data,today(),scope.map(b=>b.id));
  const time=day=>s.week.filter(r=>r.day===day).reduce((a,r)=>a+r.ms,0);
  const days=Array.from({length:7},(_,i)=>at(i-6)),max=Math.max(...days.map(time),1);
  const current=live(),running=current&&scope.some(b=>b.id===current.id)?readingTime(current.run,Date.now()):null;
  return (running?.reading?action('open',nm(duration(running.reading)+' sin guardar · Ir al reloj','timer'),'rlPending',current.id):'')+`<section class="rlStats"><div><small>Lectura · Últimos 7 días</small><strong>${duration(s.last7)}</strong><span>${s.week.length} sesiones · ${s.days} días activos</span></div>
  <div class="rlWeek">${days.map(d=>`<span title="${E(clock(date(d)))} · ${duration(time(d))}" aria-label="${E(clock(date(d)))} · ${duration(time(d))}"><i style="height:${4+Math.round(30*time(d)/max)}px" class="${time(d)?'lit':''}"></i>${date(d).toLocaleDateString('es',{weekday:'narrow'})}</span>`).join('')}</div>
  ${action('open',nm('Leer ahora','timer'),'',scope.length===1?scope[0].id:'')}</section>
  ${s.rows.length?`<details class="rlHistory"><summary>Historial de lectura · ${duration(s.total)}</summary>${s.rows.sort((a,b)=>b.day.localeCompare(a.day)||b.end-a.end).map(r=>`<p><b>${E(clock(date(r.day)))} · ${duration(r.ms)}</b> · ${E(val(r.id,'title'))}${r.room===25?' · Sala Faro':r.room===50?' · Sala Bahía':''}${r.reread?' · Relectura':''}${r.page?' · pág. '+E(r.page):''}${!r.manual&&window.clubDesk?window.clubDesk.share(r.id,'session_'+r.token,'Compartir'):''}</p>`).join('')}</details>`:''}`
 }
 function timer(run,book){
  const m=run?.minutes??minutes,now=Date.now(),state=run&&readingTime(run,now),rest=run?.phase==='rest',done=state?.finished;
  const mode=(n,label)=>`<button type="button" aria-pressed="${m===n&&!custom}" data-routine="mode" data-value="${n}">${label}</button>`;
  const label=!run?'Sesión de lectura':done?rest?'Descanso terminado':'Bloque completado':!run.start?'En pausa':rest?'Descanso':'Leyendo';
  const face=state?state.left:m*60000;
  const round=run?.round||1;
  lastPhase=run?run.token+run.phase+round+done:'';
  const pause=run?.breakMinutes||(run?(round%4===0?15:m===50?10:5):pauseMins);
  const mark=typeof nextRead==='function'?nextRead(data,book.id):null;
  const prompt=run&&(mark?.cue||book.aim||val(book.id,'question')||(!book.explained&&book.unclear?.label));
  const reread=finishedBook(book.id),page=Number(val(book.id,reread?'revisitPage':'page'))||0;
  let tip=page?(reread?'Relectura · Página ':'Continúa en la página ')+page:reread?'Vuelve a un pasaje que quieras usar hoy.':'Busca una idea que puedas explicar.';
  if(!run&&mark)tip=E([page?'Pág. '+page:'',mark.cue||'Tu próxima lectura · '+clock(date(mark.day))].filter(Boolean).join(' · '));
  else if(!compact&&!run&&book.ready.length&&!book.tested)tip=action('recall','Antes de leer · Repasar sin mirar →','rlText');
  else if(done)tip=rest?'Vuelve al libro cuando estés listo.':'Marca dónde te quedaste y descansa la vista.';
  else if(rest)tip='Deja el libro y estira los hombros.';
  else if(prompt)tip=E(str(String(prompt),115));
  return `<section class="rlTimer${run?.start&&!done?' rlPlaying':''}" aria-label="Temporizador">
   <div class="rlTools"><span>${icon('timer',17)} ${run?.room?m===25?'Faro':'Bahía':m?'Pomodoro':'Cronómetro'}</span><div>
    ${window.focusTools?.musicButton()||''}
    <button type="button" class="rlText" data-routine="sound" aria-label="Aviso al terminar" title="Aviso al terminar" aria-pressed="${beep}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 10a7 7 0 0 1 14 0v5l2 3H3l2-3Zm5 11h4${beep?'':' M3 3l18 18'}"/></svg></button>
    ${compact?'':action('quiet',quiet?'Salir':'Concentración','rlText')}</div></div>
   ${!run?`<div class="rlModes">${mode(25,'25 / 5')+mode(50,'50 / 10')+mode(0,'Libre')+`<button type="button" aria-pressed="${custom}" data-routine="custom">${icon('pen',15)}${custom?m+' / '+pause:'Ajustar'}</button>`}</div>`:''}
   <div class="rlDial" style="--sweep:${state?state.part*360:0}deg"><div><small role="status">${label}</small><strong id="rlTime" class="${face>=3600000?'long':''}" role="timer">${readingDuration(face)}</strong>
   <span>${run?.room?`<span id="srLive" data-kind="${m}">Sala compartida</span>`:run?m?'Bloque '+round:'Tiempo de lectura':m?m+' min de lectura · '+pause+' de pausa':'Hasta 12 horas'}</span></div></div>
   <div class="rlTip">${tip}</div>
   <div class="rlButtons">${!run?action('start',nm(reread?'Empezar relectura':'Empezar a leer','course'),'rlMain'):
    done?action('saveTime',run.room?'Guardar sesión':'Guardar '+duration(state.reading),'rlMain'):
    action(run.start?'pause':'resume',run.start?'Pausar':'Continuar','rlMain')}
    ${!run?'':done&&!run.room?action(rest?'next':'rest',rest?'Siguiente bloque':'Descansar '+pause+' min','rlGhost'):!done?action('finish','Terminar','rlGhost'):''}</div>
   ${run?`<div class="rlFoot"><span id="rlTotal">Leído · ${readingDuration(state.reading)}</span>
    ${done?action('finish','Añadir nota','rlText'):rest?action('next','Saltar pausa','rlText'):!run.room?action('custom','Ajustar','rlText'):''}
    ${action('cancel','Descartar','rlText')}</div>`:''}
    </section>`
 }
 function task(number,title,meta,summary,controls,done){
  return `<div class="rlTask ${done?'rlDone':''}"><span>${done?icon('check',18):number}</span><div><h3>${title}</h3><span>${E(meta)}</span><p>${E(summary)}</p>${controls}</div></div>`
 }
 function path(book,session){
  const {id,ready,tested,explained,unclear,applied,attempt}=book;
  const card=ready[0],target=attempt[index%attempt.length];
  const aim=book.aim;
  const question=val(id,'question')||(!explained&&unclear?.label)||(finishedBook(id)?'¿Qué idea de este libro te gustaría recuperar hoy?':'¿Qué quieres entender al terminar este bloque?');
  const memoryDone=!!tested||!card&&!!aim;
  const complete=book.progress;
  const direction=unclear&&!explained?'Vuelve al párrafo que te costó. Marca la frase que aclara la duda.':tested?.weak?'Relee la explicación y localiza qué parte te faltó.':target&&!applied?'Busca un pasaje que te ayude con el reto de hoy y marca la página.':'Marca un pasaje que responda a tu pregunta y busca un ejemplo.';
  const before=card?task(1,'Recuerda sin mirar',card.weak?'Te costó en el último intento':card.late?'Pendiente desde el '+clock(date(card.due)):'Repaso de hoy',card.label,action('recall',tested?'Otro repaso':'Responder','rlLink'),!!tested):
   task(1,tested?'Repaso registrado':'Antes de abrir el libro',tested?tested.weak?'Para reforzar':'Respuesta guardada':'Pregunta de lectura',tested?tested.label:str(aim||question,220),tested?'':action('aim',aim?'Editar pregunta':'Definir mi pregunta','rlLink'),memoryDone);
  const reading=task(2,'Lee con intención',session.today?duration(session.today)+' hoy':'Durante la lectura',session.today?'Vuelve a tu última anotación o inicia otro bloque.':direction,'',!!session.today);
  const explain=task(3,'Explícalo a tu manera',explained?explained.ok?'Explicación clara':'Revisaremos el matiz mañana':unclear?unclear.level==='parcial'?'Faltó un matiz':'Idea por reforzar':'Después de leer',explained?.label||unclear?.label||'Cierra el libro. ¿Cómo explicarías la idea con un ejemplo propio?',explained?'':action('explain','Explicar una idea','rlLink'),!!explained);
  const use=task(4,'Llévalo a la práctica',applied?applied.ok?'Acción realizada':applied.level==='part'?'Avance parcial':'Resultado registrado':target?.index==='new'?'Vuelve a intentarlo':target?'Reto pendiente':'En una situación real',applied?.label||target?.action||'Elige una acción pequeña y decide cuándo la vas a probar.',applied?'':(target?action('apply','Registrar resultado','rlLink')+(attempt.length>1?action('another','Otro reto','rlAlt'):''):action('plan','Crear reto','rlLink')+action('apply','Ya lo hice','rlAlt')),!!applied);
  const last=session.rows.filter(r=>r.day===today()&&!r.manual).sort((a,b)=>b.end-a.end)[0];
  const club=last&&!live()&&window.clubDesk?window.clubDesk.share(id,'session_'+last.token,'Compartir aprendizaje'):'';
  return `<section class="rlPath sheet"><div class="rlHeading"><h2>${complete===4?'Rutina completada':'Tu plan de hoy'}</h2><b>${complete} / 4</b></div>
   ${!live()&&window.habitDesk?.marker?window.habitDesk.marker(id):''}
   ${club?`<div class="cpAfter"><span>${icon('check',16)} Sesión guardada · ${duration(last.ms)}</span>${club}</div>`:''}
   <div class="rlLine"><i style="width:${complete*25}%"></i></div>${before+reading+explain+use}</section>`
 }
 function render(){
  const books=report(),book=choose(books),run=live();
  if(!book){lastDay=today();chosen='';return '<section class="sheet"><h1>Tu rutina de lectura</h1><p>Añade el libro que tienes en la mano para empezar.</p><button class="primary" data-lib="new">Añadir libro</button></section>'}
  if(lastBook!==book.id||!run){
   const pref=settings(book.id);
   if(pref||lastBook!==book.id){
    minutes=pref?.minutes??25;pauseMins=pref?.rest||5;custom=!!pref?.custom;lastBook=book.id
   }
  }
  chosen=book.id;currentPlan=book;lastDay=today();
  const next=books.find(b=>b.id!==chosen&&(b.ready.length||b.unclear&&!b.explained||b.attempt.length&&!b.applied));
  const session=readingSessions(data,lastDay,[chosen]);
  return `<div class="rlRoom ${quiet?'rlQuiet':''}">
   <div class="rlTop"><div><small>${E(date(lastDay).toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'}))}</small><h1>Entrenador personal</h1></div>
   <button data-ret="open" data-ref="${chosen}">${nm('Progreso','progress')}</button></div>
   <div class="rlBook">${picture(chosen)}<div><small>${run?'Sesión en curso':'Tu libro de hoy'}</small><strong>${E(book.title)}</strong><span>${E(book.author)}</span></div>
    ${books.length>1?`<label class="rlSelect">${icon('library',18)} Cambiar libro<select id="rlBook" aria-label="Cambiar libro">${books.map(b=>`<option value="${b.id}" ${chosen===b.id?'selected':''}>${E(b.title)}</option>`).join('')}</select></label>`:''}</div>
   ${action('path',`<span>${nm('Tu plan de hoy','check')}</span><span>${book.progress} / 4 ${icon('down',16)}</span>`,'rlJump')}
   <div class="rlGrid"><div class="rlLeft">${timer(run?.run,book)}
   <div class="rlBar">${window.habitDesk?.compact()||`<span>${icon('date',18)} ${duration(session.last7)} en 7 días</span>`}<button data-lib="open" data-id="${chosen}">Ver ficha ${icon('arrow',16)}</button></div></div>
   ${path(book,session)}</div>
   <div class="rlBottom">${next&&!run?action('open',`<span><small>${next.ready.length?'Repaso pendiente':next.unclear&&!next.explained?'Idea por aclarar':'Reto pendiente'}</small>${E(next.title)}</span>${icon('arrow',19)}`,'rlNext',next.id):''}
   <button class="rlNext" data-view="practice"><span><small>Entrenamiento adicional</small>Práctica guiada · Tutor opcional</span>${icon('arrow',19)}</button></div></div>`
 }

 function sound(){
  if(!beep||!audio)return;
  try{
   const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
   osc.frequency.value=740;gain.gain.setValueAtTime(.08,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.75);
   osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.8)
  }catch{}
 }
 function tick(){
  const here=document.body.dataset.view==='coach',mini=$('rlMini');
  if(!mini||$('student').hidden)return;
  const active=here?{id:chosen,run:readRun(chosen)}:live();
  const run=active?.run;
  mini.hidden=here||!run||['habits','club','rooms'].includes(document.body.dataset.view)||(!run.start&&document.body.dataset.view==='library');
  if(here&&lastDay&&lastDay!==today()&&!modal.open){lastDay=today();index=0;if(!run)chosen='';return refresh()}
  if(!run)return;
  const state=readingTime(run,Date.now()),time=readingDuration(state.left);
  const key=run.token+run.phase+run.round+state.finished;
  if(lastPhase!==key){
   if(state.finished)window.focusTools?.pause();
   if(lastPhase&&state.finished&&!modal.open)sound();
   if(here&&modal.open)return;
   lastPhase=key;
   if(here&&!modal.open)return refresh()
  }
  if(!here){
   const info=$('rpLive');
   if(info)info.textContent=(state.finished?'Por guardar':run.phase==='rest'?'Descanso':!run.start?'En pausa':'Leyendo')+' · '+readingDuration(state.reading)+' de lectura';
   mini.textContent=(state.finished?'Bloque terminado':!run.start?'En pausa':run.phase==='rest'?'Descanso':'Lectura')+' · '+time+' ↗';return}
  if(!$('rlTime'))return;
  $('rlTime').textContent=time;$('rlTime').classList.toggle('long',time.length>5);
  $('rlTime').closest('.rlDial').style.setProperty('--sweep',360*state.part+'deg');
  if($('rlTotal'))$('rlTotal').textContent='Leído · '+readingDuration(state.reading)
 }
 function open(id,pin=false){
  const active=live();
  if(active&&id&&active.id!==id){
   if(!ids().includes(id)||val(id,'state')==='Archivado')return;
   const before=active.id,state=readingTime(active.run,Date.now());
   if(state.reading<1000){refresh();return alert('Pausa y descarta el bloque vacío para cambiar de libro.')}
   window.focusTools?.pause();
   const stopped=state.finished?active.run:{...active.run,start:0,spent:state.elapsed};
   write(before,stopped);
   dialog('Cambiar de libro',`<p>Guardar <b>${readingDuration(state.reading)}</b> en ${E(val(before,'title'))} y preparar <b>${E(val(id,'title'))}</b>.</p><p>El nuevo reloj quedará listo para empezar.</p>`,'Guardar y cambiar',()=>{
    if(JSON.stringify(readRun(before))!==JSON.stringify(stopped)||!ids().includes(id)||val(id,'state')==='Archivado')throw Error('La sesión cambió. Vuelve al reloj.');
    finish(before,stopped,true);
    data.focusBook=id;data.reading=val(id,'title');data.question=val(id,'question');save();window.flushClock?.();open(id)
   });
   return
  }
  if(pin&&id&&ids().includes(id)&&data.focusBook!==id&&!active){
   data.focusBook=id;data.reading=val(id,'title');data.question=val(id,'question');save()
  }
  chosen=id||active?.id||'';quiet=false;index=0;
  window.panel('coach');scrollTo(0,0)
 }
 function finish(id,run,fast=false){
  const measured=readingTime(run,Date.now());
  if(measured.reading<1000){alert('Todavía no llevas un segundo de lectura.');return}
  const stopped={...run,start:0,spent:measured.elapsed};
  if(!fast)write(id,stopped);
  const total=Number(val(id,'total'))||0,reread=finishedBook(id),marker=reread?'revisitPage':'page';
  const previous=typeof nextRead==='function'?nextRead(data,id):null;
  const keep=previous&&previous.day>today();
  const commit=a=>{
   const liveRun=readRun(id);
   if(!liveRun||JSON.stringify(liveRun)!==JSON.stringify(fast?run:stopped)||measured.reading>86400000)throw Error('La sesión cambió. Vuelve a abrirla.');
   const page=a.page?Number(a.page):0;
   if(reread!==finishedBook(id))throw Error('Cambió el estado del libro. Reabre el cierre de sesión.');
   if(page&&(!Number.isInteger(page)||page<1||page>(total||99999)))throw Error('Comprueba la página.');
   if(page&&!reread&&page<Number(val(id,marker))&&!confirm('Esa página es anterior a la guardada. ¿Actualizar el marcador?'))return false;
   const completed=run.phase==='read'&&measured.finished&&run.start&&!run.room?run.start+measured.elapsed-run.spent:Date.now();
   const stamp=new Date(completed);
   const ended=[stamp.getFullYear(),String(stamp.getMonth()+1).padStart(2,'0'),String(stamp.getDate()).padStart(2,'0')].join('-');
   const note=a.note.trim(),day=ended<=today()?ended:today(),delay=Number(a.backDay||0);
   if(![0,1,2,7].includes(delay))throw Error('Elige una fecha para volver.');
   const cue=String(a.cue||'').trim();
   if(cue.length>160)throw Error('Usa un máximo de 160 caracteres.');
   if(delay&&a.remember&&!note)throw Error('Añade una idea para poder compararla al volver.');
   if(delay){
    const target=at(delay);
    put(id,'nextRead',JSON.stringify({day:target,cue}));
    if(a.remember){
     const card=uid();
     put(id,'ask_'+card,'¿Qué idea te llevaste de la lectura del '+clock(date(day))+(page?', en la página '+page:'')+'?');
     put(id,'answer_'+card,note);
     put(id,'base_'+card,day);put(id,'due_'+card,target)
    }
   }else if(previous&&previous.day<=day)put(id,'nextRead','');
   if(note){
    put(id,'note_'+run.token,note);put(id,'ref_'+run.token,'Lectura'+(page?' · pág. '+page:''));put(id,'when_'+run.token,day)
   }
   if(page){
    put(id,marker,page);if(!reread&&total)put(id,'progress',page/total)
   }
   if(val(id,'state')==='Pendiente'){put(id,'state','Leyendo');if(!val(id,'start'))put(id,'start',day)}
   put(id,'session_'+run.token,JSON.stringify({day,end:completed,ms:measured.reading,room:run.room?.minutes,minutes:run.minutes,page,reread,round:run.round}));
   put(id,'touched',day);quiet=false;write(id,null);
   if(!reread&&page&&total)advance(id);
   if(!compact&&!fast)document.querySelector('.rlPath')?.scrollIntoView({block:'nearest'})
  };
  if(fast)return commit({note:''});
  dialog('Cierra tu lectura',`<p>${E(val(id,'title'))} · <b>${readingDuration(measured.reading)}</b> de lectura</p>
  <label>${reread?'Página de relectura · Conservas el 100 %':'Última página leída (opcional)'}<input name="page" type="number" inputmode="numeric" min="1" max="${total||99999}" placeholder="${E(val(id,marker)||'Ej. 42')}"></label>
  <label>Una idea para recordar (opcional)<textarea name="note" rows="3" maxlength="1200" placeholder="Se guardará en tus apuntes"></textarea></label>
  <label>¿Cuándo vuelves?<select name="backDay" class="rrSelect">
   <option value="">${keep?'Mantener · '+E(clock(date(previous.day))):'Sin fecha'}</option>
   <option value="1">Mañana</option><option value="2">En dos días</option><option value="7">En una semana</option>
  </select></label>
  <div id="rrFields" hidden><label>¿Qué quieres descubrir al volver?<input name="cue" maxlength="160" placeholder="¿Por qué cambió de opinión?" value="${keep?E(previous.cue):''}"></label>
  <label class="rrToggle"><input name="remember" type="checkbox"> Repasar mi idea ese día sin mirar</label></div>
  <p class="rrHint">Al salir sin guardar, el reloj queda en pausa.</p>`,'Guardar sesión',commit);
  const choice=modal.querySelector('[name="backDay"]');
  choice.onchange=()=>{modal.querySelector('#rrFields').hidden=!choice.value}
 }
 function recall(id,card){
  const q=val(id,'ask_'+card.n),ref=val(id,'answer_'+card.n);
  if(!q||!ref)return;
  let answer;
  dialog('Recuerda sin mirar',`<p>${E(q)}</p><label>Tu respuesta<textarea id="rlAnswer" name="answer" rows="3" maxlength="1200" placeholder="Escríbela o responde en voz alta"></textarea></label>
   <div id="rlCompare" hidden><blockquote>${E(ref)}</blockquote><label>¿Cómo te fue?<select class="rField" name="grade"><option value="">Elige una opción</option><option value="again">Me costó</option><option value="pass">Lo recordé sin mirar</option></select></label></div>`,'Comparar',a=>{
   if(answer===undefined){
    answer=a.answer.trim();$('rlAnswer').readOnly=true;$('rlCompare').hidden=false;
    modal.querySelector('.primary').textContent='Guardar repaso';$('rlCompare').scrollIntoView({block:'nearest'});return false
   }
   if(!['pass','again'].includes(a.grade))throw Error('Indica si pudiste recordarlo.');
   const due=val(id,'due_'+card.n);
   if(!due||due>today()||val(id,'ask_'+card.n)!==q||val(id,'answer_'+card.n)!==ref)throw Error('Este repaso cambió. Vuelve a tu rutina.');
   gradeCard(id,card.n,a.grade==='pass',answer);save();refresh()
  })
 }
 function act(kind,value){
  if(kind==='open')return open(value);
  if(!currentPlan||document.body.dataset.view!=='coach')return;
  const id=chosen,run=readRun(id),now=Date.now();
  if(lastDay!==today()){index=0;refresh();return}
  if(kind==='path'){document.querySelector('.rlPath')?.scrollIntoView({block:'start'});return}
  if(kind==='quiet'){quiet=!quiet;refresh();scrollTo(0,0);return}
  if(kind==='sound'){
   try{
    if(!audio)audio=new AudioContext();
    audio.resume();beep=!beep;sound();refresh()
   }catch{alert('El sonido no está disponible en este navegador.')}
   return
  }
  if(kind==='mode'&&!run){
   const m=Number(value);if(![0,25,50].includes(m))return;
   remember(id,m,m===50?10:5,false);save();return refresh()
  }
  if(kind==='custom')return adjust(id);
  if(kind==='start'&&!live()){
   data.focusBook=id;data.reading=val(id,'title');data.question=val(id,'question');
   return write(id,{token:uid(),minutes,breakMinutes:custom?pauseMins:undefined,phase:'read',spent:0,start:now,total:0,rest:5,round:1})
  }
  if(run){
   const state=readingTime(run,now);
   if(['pause','finish','cancel'].includes(kind))window.focusTools?.pause();
   if(kind==='pause'&&run.start&&!state.finished)return write(id,{...run,start:0,spent:state.elapsed});
   if(kind==='resume'&&!run.start&&!state.finished)return write(id,{...run,start:now});
   if(kind==='rest'&&!run.room&&run.phase==='read'&&state.finished)return write(id,{...run,phase:'rest',total:state.reading,rest:run.breakMinutes||(run.round%4===0?15:run.minutes===50?10:5),spent:0,start:now});
   if(kind==='next'&&run.phase==='rest')return write(id,{...run,phase:'read',round:run.round+1,spent:0,start:now});
   if(kind==='saveTime'&&state.finished){window.focusTools?.pause();return finish(id,run,true)}
   if(kind==='finish')return finish(id,run);
   if(kind==='cancel'){
    dialog('¿Descartar la sesión?','<p>Se perderá el tiempo de este bloque. Cierra esta ventana para conservarlo.</p>','Descartar sesión',()=>{
     if(JSON.stringify(readRun(id))!==JSON.stringify(run))throw Error('La sesión cambió. Vuelve a abrirla.');
     quiet=false;write(id,null)
    });return
   }
  }
  const book=plans();if(!book)return;
  const target=book.attempt[index%book.attempt.length];
  if(kind==='another'){index++;return refresh()}
  if(kind==='recall'&&book.ready.length)return recall(id,book.ready[0]);
  if(kind==='explain')return window.retentionPanel.explain(id,book.unclear?.n,book.unclear,refresh);
  if(kind==='apply')return window.retentionPanel.apply(id,target?.index,target?.action,refresh);
  if(kind==='aim'||kind==='plan'){
   const aim=kind==='aim';
   dialog(aim?'Pregunta de lectura':'Un reto concreto',`${aim&&val(id,'intent')?`<p>Tu intención · ${E(str(val(id,'intent'),260))}</p>`:''}<label>${aim?'¿Qué quieres entender hoy?':'¿En qué situación vas a usar esta idea?'}<textarea rows="3" name="body" required maxlength="600" placeholder="${aim?'¿Qué me ayudaría a…?':'Cuando… haré…'}">${aim?E(book.aim||val(id,'question')||book.unclear?.label):''}</textarea></label>`,'Guardar',a=>{
    if(!a.body.trim())throw Error('Escribe una frase.');
    if(aim){put(id,'readingAim',a.body.trim());put(id,'aimDay',today())}
    else put(id,'challenge_'+uid(),a.body.trim());
    index=0;save();refresh()
   })
  }
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-routine]');
  if(b?.dataset.routine&&guard())act(b.dataset.routine,b.dataset.value)
 });
 document.addEventListener('change',e=>{if(e.target.id==='rlBook')open(e.target.value,true)});
 if(typeof setInterval==='function'&&document.body?.dataset){
  setInterval(()=>{if(!document.hidden)tick();else if(document.body.dataset.view==='coach'){const run=readRun(chosen);if(run&&readingTime(run,Date.now()).finished)window.focusTools?.pause()}},1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();else if(document.body.dataset.view==='coach'){const run=readRun(chosen);if(run&&readingTime(run,Date.now()).finished)window.focusTools?.pause()}});
  modal.addEventListener('close',()=>{if(document.body.dataset.view==='coach')refresh()})
 }
 return {render,prompt,stats,tick,settings,adjust,preferred:()=>choose(),open,quick(id,length){
  if(live())return open(live().id);
  if(!ids().includes(id)||val(id,'state')==='Archivado')return;
  const pref=settings(id);
  const m=Number.isInteger(length)&&length>=0&&length<=240?length:25;
  if(pref?.minutes!==m)remember(id,m,m===50?10:5,![0,25,50].includes(m));
  open(id);
  if(chosen===id)act('start')
 },startRoom:(id,room)=>{
  if(live()||!ids().includes(id)||val(id,'state')==='Archivado')return false;
  chosen=id;quiet=false;index=0;
  write(id,{token:uid(),minutes:room.minutes,phase:'read',spent:0,start:Date.now(),total:0,rest:5,round:1,room});
  window.panel('coach');scrollTo(0,0);return true
 },activeSession:()=>{
  const active=live();
  return active?{id:active.id,...(active.run.room?{room:active.run.room}:{}),title:val(active.id,'title'),...readingTime(active.run,Date.now()),phase:active.run.phase,paused:!active.run.start}:null
 }}
}
