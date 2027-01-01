// Coach entries are part of the same private, versioned notebook as the original book.
function dailyCoach({today,date,at,clock,icon,ids,val,put,source,entries,pairs,picture,schedule,gradeCard,uid,repaint}){
 const day=()=>today().replaceAll('-','');
 const field=(d,k)=>'coach'+d+'_'+k;
 const title=id=>val(id,'title');
 const show=(id,d,k)=>val(id,field(d,k));
 const stamp=d=>d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6);
 const caption=d=>clock(date(stamp(d)));
 const history=()=>Object.keys(data).flatMap(k=>{
  const m=k.match(/^bk_([a-z0-9]{6,40})_coach(\d{8})_mark$/);
  return m&&data[k]&&title(m[1])&&date(stamp(m[2]))?[{id:m[1],d:m[2]}]:[]
 }).sort((a,b)=>b.d.localeCompare(a.d));
 const record=()=>history().filter(x=>show(x.id,x.d,'done'));
 const excerpt=(text,word='')=>{
  const pieces=text.split(/\n+|(?<=[.!?])\s+/).map(s=>s.trim()).filter(Boolean);
  const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const line=(word&&pieces.find(s=>norm(s).includes(word)))||pieces.find(s=>s.length>30&&!/https?:|^Terminado el/.test(s))||pieces[0]||'';
  const start=Math.max(0,norm(line).indexOf(word)-110);
  return (start?'…':'')+line.slice(start,start+360)+(line.length>start+360?'…':'')
 };
 function select(){
  const pool=ids().filter(id=>source(id).trim()||entries(id,'ask').length).sort();
  const d=day(),prior=history(),saved=prior.find(x=>x.d===d&&pool.includes(x.id));
  const reviewing=pool.find(id=>show(id,d,'ai0'));
  const due=schedule().find(x=>x.date<=date(today())&&pool.includes(x.id));
  const rotation=pool.filter(id=>!prior.slice(0,3).some(x=>x.id===id));
  const candidates=rotation.length?rotation:pool;
  const seed=Math.floor(Date.parse(today())/86400000);
  const pick=window.readingDesk?.preferred(),preferred=pick&&pool.includes(pick.id)?pick:null;
  const id=saved?.id||reviewing||preferred?.id||due?.id||candidates[seed%candidates.length];
  if(!id)return null;
  const n=(saved||reviewing)?show(id,d,'card'):preferred?.ready[0]?.n||(due?.id===id?due.n:'')||(!source(id).trim()?entries(id,'ask')[0]:'');
  return {id,d,n,book:title(id),due:!!n&&!!val(id,'due_'+n)&&val(id,'due_'+n)<=today()}
 }
 function prompt(){
  if(window.readingDesk)return window.readingDesk.prompt();
  const state=select();if(!state)return '';
  const count=show(state.id,state.d,'done')?3:show(state.id,state.d,'link')?2:show(state.id,state.d,'mark')?1:0;
  return `<button class="coachEntry" data-view="coach"><span class="coachIcon">${icon('progress',22)}</span><span><b>Entrenador personal</b><span>${count===3?'Ver mi reto de hoy':count?'Continuar · '+count+' de 3':state.due?'Repaso pendiente · 5 min':'Recordar, conectar y aplicar · 5 min'}</span></span>${icon('arrow',21)}</button>`
 }
 const btn=(action,text,main=true)=>`<button data-coach="${action}" class="${main?'primary':''}">${text}</button>`;
 let open=null;
 const fields=['recall','bridge','trial'];
 const stages=['recall','connect','apply'];
 const labels={reforzar:'Reforzar',parcial:'Falta un matiz',claro:'Idea clara',incierto:'Falta contexto'};
 const intervals={reforzar:1,parcial:2,claro:3};
 const spacing=(state,level)=>{
  const prior=Number(val(state.id,'step_'+state.n))||0;
  return level==='claro'?(prior>=3?60:prior>=2?30:prior===1?7:3):intervals[level]
 };
 const readReview=(id,d,i)=>{
  try{
   const r=JSON.parse(show(id,d,'ai'+i));
   if(Object.hasOwn(labels,r.level)&&typeof r.feedback==='string'&&typeof r.practice==='string')return r
  }catch{}
  return null
 };
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
 const note=(id,d,i)=>{
  const r=readReview(id,d,i);
  return r&&r.answer===clean(show(id,d,fields[i]))?r:null
 };
 const rightNow=()=>window.lectorAccount?.tutor;
 const responseBox=r=>`<div class="advice"><small>Tutor IA · ${labels[r.level]}</small><p>${E(r.feedback)}</p><b>${E(r.practice)}</b></div>`;
 let processing=false,example=null;
 const sample={stage:'recall',question:'¿Por qué conviene espaciar la práctica?',reference:'Recuperar una idea de memoria en días distintos obliga a reconstruirla y ayuda a recordarla a largo plazo.',answer:'Ayuda volver a leer el apunte varias veces seguidas el mismo día.'};
 const retryText={
  quota:'Has alcanzado el cupo de hoy. Continúa por tu cuenta. Se renueva a las 00:00 UTC.',
  hour:'Has alcanzado el límite de esta hora. Puedes seguir practicando.',
  premium:'El tutor requiere Premium. La práctica manual sigue disponible.',
  session:'Vuelve a entrar en LectorApp para usar el tutor.'
 };
 function tutorBox(state,i,question,reference){
  state.i=i;
  state.question=clean(question).slice(0,280);
  state.reference=clean(reference).slice(0,800);
  const r=readReview(state.id,state.d,i);
  if(!rightNow()&&!r)return '';
  const fallback=`<div class="mentorActions"><button type="button" class="askTutor" data-coach="review">${icon('pen',17)} Revisar con IA</button><details class="tutorInfo"><summary>Cómo funciona</summary>
   <p>Hasta 3 consultas al día, sujetas al cupo del tutor. Solo al pulsar se envían tu respuesta, la consigna y un fragmento a Cloudflare. Evita datos sensibles.</p>
   <details><summary>Ver referencia${i===0?' · cuenta como pista':''}</summary><p>${E(state.reference)}</p></details>
   ${i===0?`<details><summary>Probar con un ejemplo</summary><p>${E(sample.question)}</p><p>${E(sample.answer)}</p>
    <div id="sampleResult">${example?responseBox(example):btn('sample','Revisar ejemplo · 1 consulta',false)}</div></details>`:''}</details></div>`;
  const good=r&&note(state.id,state.d,i)&&r.reference===state.reference&&r.question===state.question;
  const use=good&&!r.aided&&i===0&&spacing(state,r.level);
  return `<div class="mentor" data-stage="${i}">${r?responseBox(r)+
    `<p class="mentorDesc" id="reviewInfo">${!good?'Revisión del primer intento. Tu respuesta actual se valora manualmente.':r.aided?'Con pista · confirma tu recuerdo sin mirar en otro momento.':r.level==='incierto'?'Tú decides cómo continuar.':i===0?'':i===1?'Usa la pregunta para mejorar tu conexión.':'Comprueba mañana el resultado de tu acción.'}</p>`+
    (use?btn('adapt','Repasar en '+use+(use===1?' día':' días')+' y continuar →'):''):fallback}
    <p class="mentorDesc" id="tutorStatus" role="status"></p></div>`;
 }
 async function ask(state,demo=false){
  if(processing||!rightNow()||!state||state.i==null)return;
  const {id,d,i,question,reference}=state,answer=clean(show(id,d,fields[i]));
  const status=s=>{if($('tutorStatus'))$('tutorStatus').textContent=s};
  if(demo&&example||!demo&&readReview(id,d,i))return;
  if(!demo){
   if(answer.length<15)return status('Escribe una idea con tus palabras · mínimo 15 caracteres.');
   if(answer.length>700)return status('Resume tu respuesta en 700 caracteres para revisarla sin recortes.');
   if(reference.length<12)return status('Falta una referencia suficiente. Puedes seguir sin IA.');
   if(i===0&&answer.length>=35&&reference.toLowerCase().includes(answer.toLowerCase()))return status('Prueba a explicarlo con tus palabras antes de pedir la revisión.');
  }
  const input=demo?sample:{stage:stages[i],answer,question,reference};
  processing=true;
  const activeSection=document.querySelector('.coachPanel');
  const controls=[...(activeSection?.querySelectorAll('button,textarea')||[])];
  controls.forEach(b=>b.disabled=true);
  status('El tutor está leyendo tu respuesta…');
  try{
   const result=await rightNow()(input);
   if(!result||!Object.hasOwn(labels,result.level)||typeof result.feedback!=='string'||typeof result.practice!=='string')throw Error('invalid');
   const r={level:result.level,feedback:result.feedback.slice(0,360),practice:result.practice.slice(0,210)};
   if(demo){
    example=r;
    if($('sampleResult'))$('sampleResult').innerHTML=responseBox(r);
    status('Ejemplo revisado. Tu calendario no ha cambiado.');return
   }
   if(d!==day()||!title(id)||readReview(id,d,i)||show(id,d,['mark','link','done'][i]))return;
   put(id,field(d,'ai'+i),JSON.stringify({...r,answer,question,reference,aided:i===0&&!!show(id,d,'aided')}));
   if(i===0)put(id,field(d,'card'),state.n||'');
   save();
   if(open?.id===id&&open.i===i&&['practice','coach'].includes(document.body.dataset.view)){
    repaint();$('reviewInfo')?.scrollIntoView({block:'nearest'})
   }
  }catch(e){status(retryText[e.message]||'El tutor no está disponible. Continúa con la práctica manual.')}
  finally{processing=false;controls.forEach(b=>b.disabled=false)}
 }
 function plan(state,assessment,days){
  const {id,d,n}=state;
  const token=n||uid();
  if(!n){
   put(id,'ask_'+token,assessment.question);
   put(id,'answer_'+token,assessment.reference)
  }
  const old=Number(val(id,'step_'+token))||0;
  put(id,'step_'+token,assessment.level==='claro'?Math.min(3,old+1):assessment.level==='parcial'?Math.min(1,old):0);
  put(id,'due_'+token,at(days));
  put(id,'follow_'+token,assessment.practice);
  window.retentionPanel?.record(id,token,assessment.level);
  put(id,'log_'+token,val(id,'log_'+token)+today()+' · Tutor · '+labels[assessment.level]+' · '+assessment.answer+'\n');
  put(id,field(d,'planned'),at(days));
  put(id,field(d,'tracked'),token)
 }
 function learningLog(id,d){
  return fields.map((_,i)=>readReview(id,d,i)).filter(Boolean).map(r=>responseBox(r)).join('')
 }
 document.addEventListener('input',e=>{
  if(!open||!e.target.dataset?.key||e.target.dataset.key!=='bk_'+open.id+'_'+field(open.d,fields[open.i]))return;
  if($('reviewInfo')){
   $('reviewInfo').textContent='Has editado tu respuesta. Se conserva la revisión inicial.';
   const button=document.querySelector('[data-coach="adapt"]');if(button)button.hidden=true
  }
 });
 document.addEventListener('toggle',e=>{
  if(open?.i===0&&e.target.open&&e.target.matches?.('.tutorInfo>details:first-of-type')&&!readReview(open.id,open.d,0)){
   put(open.id,field(open.d,'aided'),'1');save()
  }
 },true);


 function render(){
  const state=select();open=state;
  const head=`<div class="statHead"><h1>Práctica guiada</h1><button data-view="coach">← Mi rutina</button></div>`;
  if(!state)return head+'<div class="sheet"><h2>Empieza por una idea</h2><p>Añade un apunte o una pregunta a un libro para preparar tu primera práctica.</p><button class="primary" data-view="library">Elegir un libro →</button></div>';
  const {id,d,n,book}=state;
  const get=k=>show(id,d,k);
  const step=get('done')?3:get('link')?2:get('mark')?1:0;
  const question=n&&val(id,'ask_'+n)||val(id,'question')||'¿Qué idea de este libro podrías explicar sin mirarlo?';
  const answer=n&&val(id,'answer_'+n)||val(id,'take')||excerpt(source(id));
  const old=record(),pending=old.find(x=>x.d<d&&!show(x.id,x.d,'outcome'));
  state.pending=pending;
  const text=(k,hint,label)=>`<label>${label}<textarea maxlength="1200" data-key="bk_${id}_${field(d,k)}" placeholder="${hint}" rows="3">${E(get(k))}</textarea></label>`;
  const bar=`<div class="coachSteps">${['Recordar','Conectar','Aplicar'].map((s,i)=>`<span class="${i<step?'did':i===step?'is':''}">${i<step?'✓':fmt(i+1)} · ${s}</span>`).join('')}</div>`;
  const recall=note(id,d,0),linkReview=note(id,d,1);
  const contextual=recall&&get('tracked')&&recall.level!=='incierto';
  const revisit=n&&val(id,'follow_'+n);
  let body='';
  if(step===0){
   body=`<small>${state.due?'Repaso programado':'Práctica libre'} · 1 min</small><h2>${E(question)}</h2>
   ${text('recall','Escribe una frase o responde en voz alta.','Sin consultar el libro')}
   ${tutorBox(state,0,question,answer)}
   <div id="coachShow">${btn('reveal','Comparar con mi apunte '+icon('down',16))}</div>
   <div id="coachAnswer" hidden><blockquote>${E(answer)}</blockquote>${revisit?`<p>Profundiza · ${E(revisit)}</p>`:''}<div class="coachBtns">${btn('again','Me costó',false)}${btn('pass','Lo recordé ✓')}</div></div>`
  }else if(step===1){
   const pair=pairs(id)[0],other=pair&&(pair.a.id===id?pair.b.id:pair.a.id),word=pair?.k||'';
   state.other=other||'';
   const cut=i=>`<div><b>${E(title(i))}</b><p>${E(excerpt(source(i),word)||answer)}</p></div>`;
   const task=contextual?(recall.level==='claro'?'¿Qué cambia al llevar esta idea a otro contexto?':'Relaciona una pista del texto con la idea que te faltó.'):other?'¿En qué situación elegirías una idea frente a la otra?':'Piensa en una excepción real.';
   const reference=[excerpt(source(id),word)||answer.slice(0,360),other?excerpt(source(other),word):''].filter(Boolean).join(' | ');
   body=`<small>Contraste · 2 min</small><h2>${word?'Dos miradas sobre «'+E(pair.a.words.get(word).w.toLowerCase())+'»':other?'¿Se refuerzan o se contradicen?':'¿Dónde dejaría de funcionar?'}</h2>
   ${contextual?`<p class="focusAI">${E(recall.practice)}</p>`:''}
   <div class="coachPair">${cut(id)}${other?cut(other):''}</div>${text('bridge','En mi caso…',task)}
   ${tutorBox(state,1,task,reference)}
   ${btn('link','Guardar conexión →')}`
  }else if(step===2){
   const task=linkReview?.level==='claro'?'¿Cómo comprobarás si funciona en un caso nuevo?':linkReview&&intervals[linkReview.level]?'¿Qué paso pequeño podría aclarar tu duda?':'¿Qué vas a probar hoy?';
   body=`<small>Experimento · 2 min</small><h2>${task}</h2>
   <blockquote>${E(get('bridge'))}</blockquote>
   ${text('trial','Cuando termine de comer, explicaré una idea a alguien.','Cuando ocurra… haré…')}
   ${tutorBox(state,2,task,get('bridge'))}
   ${btn('finish','Guardar mi reto '+icon('check',16))}`
  }else{
   body=`<small>Sesión completa · 3 de 3</small><h2>Tu reto de hoy</h2><blockquote>${E(get('trial'))}</blockquote><p>Mañana podrás contar qué pasó.</p>
   ${get('planned')?`<p class="focusAI">Próximo repaso · ${E(clock(date(get('planned'))))}</p>`:''}
   ${note(id,d,2)?`<p>${E(note(id,d,2).practice)}</p>`:''}
   ${window.clubDesk?.share(id,'coach'+d,'Compartir aprendizaje')||''}
   <div class="coachBtns"><button data-lib="open" data-id="${id}">Abrir libro</button><button data-view="repeat">Mis repasos →</button></div>`
  }
  const follow=pending?`<section class="sheet coachFollow"><small>Reto del ${E(caption(pending.d))} · ${E(title(pending.id))}</small><h3>${E(show(pending.id,pending.d,'trial'))}</h3>
   <label>¿Lo llevaste a la práctica?<select id="coachUsed" class="rField"><option value="">Pendiente de confirmar</option><option value="yes">Sí, lo hice</option><option value="part">En parte</option><option value="no">No lo hice</option></select></label>
   <label>¿Qué pasó?<textarea data-voice="outcome:${pending.id}:${pending.d}" id="outcome" rows="2" maxlength="1200" placeholder="Lo probé y…"></textarea></label>${btn('outcome','Guardar resultado')}</section>`:'';
  const logs=old.map(({id:i,d:t})=>`<details><summary>${E(caption(t))} · ${E(title(i))}</summary><small>${show(i,t,'mark')==='pass'?'Recordado':'Necesita práctica'}</small>${[['recall','Respuesta'],['bridge','Conexión'],['trial','Reto'],['outcome','Resultado']].map(([k,label])=>show(i,t,k)?`<p><b>${label}</b> · ${E(show(i,t,k))}</p>`:'').join('')}${learningLog(i,t)}${window.clubDesk?.share(i,'coach'+t,'Compartir aprendizaje')||''}</details>`).join('');
  return head+`<div class="coachGrid"><div class="coachBook"><small>${E(caption(d))} · 5 min</small>${picture(id)}<h3>${E(book)}</h3><span>${E(val(id,'author'))}</span></div>
  <div class="sheet coachPanel">${bar}${body}</div></div>
  ${follow}<p id="coachError" role="alert"></p>${logs?`<details class="coachLog"><summary>Mi historial · ${old.length}</summary>${logs}</details>`:''}`
 }
 function act(action){
  if(!open||!guard()||processing)return;
  const {id,d,n,pending,other}=open;
  if(d!==day())return repaint();
  const get=k=>show(id,d,k),set=(k,v)=>put(id,field(d,k),v);
  const error=s=>{const el=$('coachError');el.textContent=s;el.scrollIntoView({block:'nearest'})};
  if(action==='review'||action==='sample')return ask(open,action==='sample');
  if(action==='reveal'){if(!get('ai0')&&rightNow()){set('aided','1');save()}$('coachAnswer').hidden=false;$('coachShow').hidden=true;$('coachAnswer').scrollIntoView({block:'nearest'});return}
  if(action==='adapt'){
   const r=note(id,d,0);
   if(get('mark')||open.i!==0||!r||r.aided||!intervals[r.level]||r.reference!==open.reference||r.question!==open.question)return;
   set('mark',r.level==='claro'?'pass':'again');set('card',n||'');
   plan(open,r,spacing(open,r.level))
  }else if(action==='pass'||action==='again'){
   if(get('mark')||$('coachAnswer').hidden)return;
   set('mark',action);set('card',n||'');
   if(n&&val(id,'due_'+n)&&val(id,'due_'+n)<=today())gradeCard(id,n,action==='pass',get('recall'));
   else if(action==='again'&&!n){
    const token=uid();put(id,'ask_'+token,val(id,'question')||'¿Qué idea recuerdas de «'+title(id)+'»?');
    put(id,'answer_'+token,val(id,'take')||excerpt(source(id)));put(id,'due_'+token,at(1));put(id,'base_'+token,today())
   }
  }else if(action==='link'){
   if(!get('bridge').trim())return error('Escribe la relación en una frase.');
   set('link',other||'example')
  }else if(action==='finish'){
   if(!get('trial').trim())return error('Elige una acción concreta para hoy.');
   if(get('done')||!get('link'))return;
   const token=uid(),second=get('link');
   put(id,'note_'+token,get('bridge')+'\n\nReto · '+get('trial'));
   put(id,'ref_'+token,'Entrenador'+(title(second)?' · '+title(second):''));
   put(id,'when_'+token,today());set('done',token);
   const weakest=[note(id,d,1),note(id,d,2)].filter(r=>r&&['reforzar','parcial'].includes(r.level)).sort((a,b)=>intervals[a.level]-intervals[b.level])[0];
   if(weakest){
    const delay=intervals[weakest.level],tracked=get('tracked');
    if(tracked&&val(id,'due_'+tracked)&&val(id,'due_'+tracked)>at(delay)){
     put(id,'due_'+tracked,at(delay));set('planned',at(delay))
    }
    const follow=uid();
    put(id,'ask_'+follow,weakest.practice);
    put(id,'answer_'+follow,weakest.reference+'\n\nPista del tutor · '+weakest.feedback);
    put(id,'due_'+follow,at(delay));put(id,'base_'+follow,today());
    if(!get('planned')||get('planned')>at(delay))set('planned',at(delay))
   }
  }else if(action==='outcome'&&pending){
   const {id:i,d:t}=pending,result=$('outcome').value.trim();
   if(!result)return error('Escribe qué ocurrió o qué cambiarías.');
   const token=show(i,t,'done');
   if(show(i,t,'outcome'))return;
   put(i,field(t,'outcome'),result);
   const used=$('coachUsed')?.value;
   if(['yes','part','no'].includes(used)){put(i,field(t,'used'),used);put(i,field(t,'usedOn'),today())}
   if(/^[a-z0-9]{32}$/.test(token)&&val(i,'note_'+token))put(i,'note_'+token,val(i,'note_'+token)+'\n\nResultado · '+result);
  }else return;
  save();repaint();scrollTo(0,0)
 }
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-coach]');if(b?.dataset.coach)act(b.dataset.coach)});
 return {render,prompt,select,act,history:record}
}
