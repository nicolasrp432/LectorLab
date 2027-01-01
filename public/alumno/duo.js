// Public pair state is deliberately separate from private reading notes.
function createDuo({api,today,icon,visit,read}){
 const days=[
  ['Leer con intención','¿Qué quieres poder hacer mejor gracias a este libro?','Explicar mi propuesta sin perder a quien me escucha.'],
  ['Elegir una idea','Lee una página. ¿Qué idea concreta responde a tu pregunta de ayer?','Empezar por el problema que reconoce el cliente.'],
  ['Recordar sin mirar','Cierra el libro. ¿Cómo explicarías esa idea con un ejemplo propio?','En lugar de enseñar pantallas, contaría qué le ocurrió a un cliente al reservar.'],
  ['Preparar la prueba','¿Dónde, cuándo y con quién vas a probar la idea?','Mañana abriré la reunión con la historia de una reserva perdida.'],
  ['Llevarla a la práctica','Haz la prueba. ¿Qué hiciste y qué ocurrió?','Conté la historia. La primera pregunta fue cómo evitar otra reserva perdida.'],
  ['Afinar el intento','¿Qué conservarías y qué cambiarías la próxima vez?','Mantendría la historia, pero la contaría en dos frases.'],
  ['Contar el cambio','Sin mirar los apuntes, ¿qué haces ahora de otra manera?','Antes explicaba las funciones. Ahora empiezo por el problema que resuelven.']
 ];
 const errors={unavailable:'Este enlace ya se usó, caducó o se desactivó.',self:'Es tu propio enlace. Puedes enviárselo a otra persona.',occupied:'Ya tienes un reto en marcha. Termínalo o sal de él antes de unirte a otro.',changed:'El reto se actualizó. Revisa tu avance antes de continuar.',ended:'El reto ya terminó o uno de los dos salió.',suspended:'La participación en el Club está en pausa.',slow:'Espera un minuto antes de volver a intentarlo.',evidence:'El Club aún no ve el apunte guardado. Actualiza el reto y vuelve a intentarlo.',zone:'No se pudo determinar tu zona horaria.',save:'No se pudo confirmar el guardado. Comprueba tu conexión y reintenta.'};
 const dialog=document.createElement('dialog');dialog.id='duoBox';dialog.setAttribute('aria-labelledby','duoTitle');document.body.append(dialog);
 const q=s=>dialog.querySelector(s),esc=s=>E(String(s??''));
 const button=(act,label,primary=false)=>`<button type="button" data-duo="${act}" class="${primary?'duoPrimary':''}">${label}</button>`;
 const seal=`<svg viewBox="0 0 100 100" class="duoSeal" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="42" stroke-dasharray="1 3" stroke-width="3"/><g stroke-width="2.5" stroke-linejoin="round"><path d="M25 35q13-4 25 4 12-8 25-4v30q-13-4-25 4-12-8-25-4ZM50 39v30"/><path d="M31 43q7-2 13 2m12 0q6-4 13-2M31 51q7-2 13 2m12 0q6-4 13-2"/></g><path fill="currentColor" d="m50 17 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></svg>`;
 let current=null,busy=false,invitation='',lastFetch=0,mode='',seq=0;
 const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
 function line(p){
  if(p?.stage==='waiting')return 'Tu invitación está lista';
  if(p?.stage==='active')return `Tú ${p.steps}/7 · ${esc(p.name)} ${p.other}/7`;
  return p?.win?'Sello conseguido · A dos voces':'Una idea cada uno. Un sello para los dos.'
 }
 function banner(p,blocked=false){
  if(blocked&&(!p||p.stage==='idle'))return '';
  return `<button type="button" data-duo="open" class="duoBanner">${seal}<span><b>7 días entre amigos</b><span>${line(p)}</span></span>${icon('arrow',18)}</button>`
 }
 function shortcut(){
  return `<button type="button" data-duo="open">${icon('club')} Reto entre amigos <span>→</span></button>`
 }
 function header(title,html,refresh=false){
  dialog.innerHTML=`<div class="duoTop"><div><small>Club de Peter</small><h2 id="duoTitle">${title}</h2></div>
    ${refresh?'<button data-duo="reload" aria-label="Actualizar reto">↻</button>':''}<button data-duo="close" aria-label="Cerrar reto">×</button></div>
    <div class="duoContent"><div role="status"></div>${html}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0
 }
 const progress=(name,n)=>`<div class="duoTrack"><div><b>${esc(name)}</b><span>${n} / 7</span></div><div aria-hidden="true">${days.map((_,i)=>`<i class="${i<n?'duoFilled':''}"></i>`).join('')}</div></div>`;
 const hero=(label,headline)=>`<div class="duoArt"><div><span>${label}</span><strong>${headline}</strong></div>${seal}</div>`;
 const terms='<p>Necesitáis acceso a la Academia. Al uniros veréis vuestros nombres de perfil y avances. Los libros y las respuestas son privados.</p>';
 function intro(host){
  mode=host?'join':'create';
  header('7 días entre amigos',hero('Sello compartido','A dos voces')+
   (host?`<h3>${esc(host)} te invita a leer</h3>`:'<h3>Una idea de cada libro</h3>')+
   '<p>Elegid una idea y probadla en la vida real. Haced un paso al día, cada uno a su ritmo. El sello llega cuando ambos completéis los siete.</p>'+
   '<details><summary>Ver los siete pasos</summary><ol>'+days.map(item=>'<li>'+item[0]+'</li>').join('')+'</ol></details>'+
   terms+button(host?'join':'create',host?'Aceptar el reto':'Crear invitación',true)+
   (host?'':'<p class="duoFine">Tu nombre se mostrará al revisar el enlace. Una plaza durante 7 días.</p>'))
 }
 function notes(id,n){
  const state=read(),suffix='_duo_'+id+'_'+n;
  for(const key of Object.keys(state)){
   if(!key.endsWith(suffix))continue;
   const prefix=key.slice(0,-suffix.length)+'_',ref=state[key];
   if(/^bk_[a-z0-9]{6,40}_$/.test(prefix)&&/^[a-f0-9]{32}$/.test(ref))
    return {prefix,ref,book:state[prefix+'title'],text:state[prefix+'note_'+ref]}
  }
  return {}
 }
 let draft;
 function remember(){
  const area=q('#duoStep textarea');
  if(!area||!current)return;
  draft={id:current.id,step:current.steps,text:area.value,book:q('#duoBook')?.value,used:q('#duoStep [name=used]')?.checked}
 }
 function active(p){
  if(draft?.id!==p.id||draft?.step!==p.steps)draft=null;
  mode='active';
  const i=p.steps,step=days[i],saved=notes(p.id,i+1),first=notes(p.id,1);
  const books=clubBooks(read()).filter(b=>read()['bk_'+b.bookId+'_state']!=='Archivado');
  const firstId=first.prefix?.slice(3,-1);
  const selected=books.find(b=>b.bookId===(saved.prefix?.slice(3,-1)||draft?.book||firstId||read().focusBook))||books[0];
  const book=selected?`<label>Tu libro<select id="duoBook" ${saved.ref&&selected.bookId===saved.prefix?.slice(3,-1)?'disabled':''}>${books.map(b=>`<option value="${b.bookId}" ${b===selected?'selected':''}>${esc(b.book)}</option>`).join('')}</select></label>`:'';
  const trail=`<div class="duoPath">${progress('Tú',i)}${progress(p.name,p.other)}</div>`;
  let task='';
  if(p.paused)task='<p>La participación está en pausa. Tus apuntes siguen en tu biblioteca.</p>';
  else if(i===7)task='<h3>¡Tus siete pasos están completos!</h3><p>El sello aparecerá en los dos pasaportes cuando tu compañero termine.</p>';
  else if(p.locked)task=`<small>${icon('check',15)} Paso guardado</small><h3>Mañana · ${step[0]}</h3><p>Puedes hacer una pausa. Tu progreso se conserva.</p>`;
  else if(!books.length)task='<h3>Elige tu primera lectura</h3><p>Añade un libro en la biblioteca y vuelve a este reto.</p>'+button('library','Ir a mis libros',true);
  else task=`<small>Día ${i+1} de 7</small><h3>${step[0]}</h3>${book}
    ${i===4&&notes(p.id,4).text?'<p class="duoPlan"><b>Tu plan</b><br>'+esc(notes(p.id,4).text)+'</p>':''}
    <form id="duoStep"><label>${step[1]}<textarea data-voice="duo:${esc(p.id)}:${i}" name="note" rows="3" maxlength="700" required placeholder="En tus palabras…">${esc(saved.text??draft?.text)}</textarea></label>
    <details><summary>Ver un ejemplo</summary><p>${step[2]}</p></details>
    ${i===4?'<label class="duoCheck"><input name="used" type="checkbox" required '+(draft?.used?'checked':'')+'> He probado la idea y quiero registrarla como aplicada.</label>':''}
    <p class="duoFine">Tu respuesta se guarda en tus apuntes. Solo se comparte el avance.</p>
    <button class="duoPrimary">${saved.text?'Reintentar este paso':i===6?'Completar mis siete pasos':'Guardar mi paso'}</button></form>`;
  const history=days.slice(0,i).map(([name],index)=>{
   const n=notes(p.id,index+1);return `<li><b>${name}</b><p>${esc(n.text||'Apunte no disponible')}</p></li>`
  }).join('');
  header('7 días entre amigos',trail+(p.encouraged?`<p class="duoCheer">${esc(p.name)} te ha enviado ánimos.</p>`:'')+task+
   (history?'<details><summary>Mis pasos anteriores</summary><ol>'+history+'</ol></details>':'')+
   `<div class="duoBottom">${p.paused?'':p.cheered?'<span>Ánimos enviados ✓</span>':button('cheer','Enviar ánimos')}${button('confirm','Salir del reto')}</div>`,true)
 }
 function show(p){
  if(p.stage!=='active')draft=null;
  current=p;lastFetch=Date.now();
  const bannerNode=document.querySelector('#cpRoom .duoBanner');
  if(bannerNode)bannerNode.outerHTML=banner(p);
  if(p.stage==='active')return active(p);
  if(p.stage==='waiting'){
   mode='waiting';
   const invitationText='¿Leemos juntos? Siete días para probar una idea de cada libro. Necesitamos acceso a la Academia. https://lectorlab.space/invita/#duo-'+p.invite;
   header('Invita a un amigo',hero('Una plaza','7 días juntos')+`<p>El reto empieza cuando alguien acepte. Envíalo solo a la persona con la que quieres leer.</p>
    <textarea id="duoText" aria-label="Invitación personal" rows="5" readonly>${invitationText}</textarea>
    <div class="duoRow">${button('copy','Copiar enlace',!navigator.share)}${navigator.share?button('send','Compartir',true):''}</div>
    <p class="duoFine">Válido hasta el ${new Date(p.until).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'})}.</p>
    <div class="duoBottom">${button('reload','Ver si ha aceptado')}${button('confirm','Cancelar enlace')}</div>`)
  }else if(p.win){
   mode='won';
   header('¡Lo habéis logrado!',hero('7 + 7 pasos','A dos voces')+`<p>Vuestro sello ya está en los dos pasaportes. Cada uno decide si quiere compartirlo.</p>
    ${button('prize','Ver mi sello',true)}${button('again','Empezar otro reto')}`)
  }else intro()
 }

 function status(text){
  const node=q('[role=status]');if(!node)return;
  node.textContent=text;
  if(text)dialog.scrollTop=0
 }
 const dirty=()=>!!q('#duoStep textarea')?.value.trim();
 async function run(cmd,extra={},quiet=false){
  if(busy)return;
  const token=++seq,p=current;
  busy=true;
  const controls=[...dialog.querySelectorAll('button:not([data-duo=close]),textarea,select,input')].filter(el=>!el.disabled);
  if(!quiet)controls.forEach(b=>b.disabled=true);
  try{
   if(cmd==='step'){
    status('Guardando tu apunte…');
    try{await window.flushPractice()}catch{throw Error('save')}
   }
   const payload={op:'duo',cmd,id:p?.id,zone:zone(),...extra};
   let result=await api(payload);
   if(result?.error==='conflict')result=await api(payload);
   if(token!==seq||!dialog.open)return;
   if(!result?.duo)throw Error(result?.error||'network');
   if(result.blocked&&result.duo.stage==='idle')throw Error('suspended');
   if(cmd==='inspect')return intro(result.host);
   if(cmd==='leave'){current=null;invitation=''}
   if(cmd==='cheer'){
    current=result.duo;
    const c=q('[data-duo=cheer]');if(c)c.outerHTML='<span>Ánimos enviados ✓</span>';
    return
   }
   if(quiet&&(dirty()||mode==='confirm'||JSON.stringify(result.duo)===JSON.stringify(p)))return;
   show(result.duo);
   if(cmd==='leave')status('Reto cerrado. Conservas tus apuntes privados.')
  }catch(e){
   if(token!==seq||!dialog.open||quiet)return;
   const msg=errors[e.message]||'No se pudo actualizar el reto. Inténtalo otra vez.';
   if(cmd==='status'||cmd==='inspect'||['changed','ended','unavailable'].includes(e.message)){
    mode='error';
    header('Reto entre amigos',`<p>${msg}</p>${button('reload','Ver mi reto',true)}${button('club','Ir al Club')}`)
   }else status(msg)
  }finally{
   if(token===seq)busy=false;
   controls.forEach(b=>b.disabled=false)
  }
 }
 function open(code=''){
  if(dialog.open)return;
  invitation=code;current=null;mode='loading';
  header('Reto entre amigos','<p>Buscando tu reto…</p>');
  run(code?'inspect':'status',code?{code}:{})
 }
 async function load(){
  const result=await api({op:'duo',cmd:'status'});
  return result?.duo||null
 }
 dialog.addEventListener('submit',async e=>{
  if(e.target.id!=='duoStep')return;e.preventDefault();
  if(busy||!guard()||!current||current.stage!=='active')return;
  const p=current,n=p.steps+1,state=read(),text=e.target.elements.note.value.trim();
  if(!text)return status('Escribe una frase para completar el paso.');
  const book=q('#duoBook').value,pre='bk_'+book+'_';
  if(!state[pre+'title']||state[pre+'state']==='Archivado')return status('Actualiza el reto y elige otro libro.');
  const stepKey=pre+'duo_'+p.id+'_'+n;
  const ref=/^[a-f0-9]{32}$/.test(state[stepKey])?state[stepKey]:crypto.randomUUID().replaceAll('-','');
  const date=p.day;
  if(n===5){
   if(!e.target.elements.used.checked)return;
   const plan=notes(p.id,4).text||'Aplicar la idea del reto en pareja';
   state[pre+'use_'+ref]=JSON.stringify({action:plan,level:'yes',outcome:text,date})
  }
  state[pre+'note_'+ref]=text;
  state[pre+'ref_'+ref]='Reto en pareja · '+n+' / 7';
  state[pre+'when_'+ref]=date;
  state[stepKey]=ref;
  save();
  await run('step',{step:n,day:p.day})
 });
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-duo]');if(!b)return;
  const cmd=b.dataset.duo;
  if(cmd==='open'){b.closest('dialog')?.close();open();return}
  if(cmd==='close'){remember();dialog.close();return}
  if(busy)return;
  if(cmd==='library'||cmd==='club'){dialog.close();visit(cmd);return}
  if(cmd==='prize'){dialog.close();window.passportDesk.open('',current.win);return}
  if(cmd==='again')return intro();
  if(cmd==='reload'){
   if(dirty()&&!confirm('¿Descartar el texto sin guardar y actualizar el reto?'))return;
   draft=null;invitation='';return run('status')
  }
  if(cmd==='create'||cmd==='cheer')return run(cmd);
  if(cmd==='join')return run(cmd,{code:invitation});
  if(cmd==='confirm'){
   remember();mode='confirm';
   const pending=current.stage==='waiting';
   return header(pending?'¿Cancelar enlace?':'¿Salir del reto?',`<p>${pending?'Nadie podrá iniciar el reto con este enlace.':'El reto se cerrará para los dos. Conservaréis los apuntes guardados y perderéis el avance de este reto.'}</p><div class="duoRow">${button('back','Volver')}${button('leave',pending?'Cancelar enlace':'Salir del reto',true)}</div>`)
  }
  if(cmd==='back')return show(current);
  if(cmd==='leave')return run('leave',{stage:current.stage});
  if(cmd==='copy'||cmd==='send'){
   const t=q('#duoText');
   try{
    if(cmd==='send')await navigator.share({text:t.value});
    else{await navigator.clipboard.writeText(t.value.split(' ').at(-1));status('Enlace copiado.')}
   }catch(err){
    if(err.name!=='AbortError'){t.focus();t.select();status('Copia la invitación seleccionada.')}
   }
  }
 });
 dialog.addEventListener('cancel',remember);
 dialog.addEventListener('close',()=>{if(!dialog.open){seq++;busy=false;dialog.replaceChildren()}});
 const update=()=>{
  if(dialog.open&&['waiting','active'].includes(mode)&&!document.hidden&&!busy&&!dirty()&&Date.now()-lastFetch>20000){
   lastFetch=Date.now();run('status',{},true)
  }
 };
 document.addEventListener('visibilitychange',update);
 setInterval(()=>{if(dialog.open&&Date.now()-lastFetch>=59000)update()},60000);
 return {open,load,banner,shortcut,seal}
}
