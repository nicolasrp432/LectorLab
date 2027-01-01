// Private fields are consulted locally. Only an explicit copy changes the public message.
function clubBooks(data){
 const rows=[];
 for(const k of Object.keys(data)){
  const id=k.match(/^bk_([a-z0-9]{6,40})_title$/)?.[1];
  if(!id||!String(data[k]||'').trim())continue;
  rows.push({bookId:id,book:String(data[k]).trim(),writer:String(data['bk_'+id+'_author']||'').trim()})
 }
 return rows.sort((a,b)=>a.book.localeCompare(b.book,'es'))
}
function clubExcerpt(data,d){
 if(!d.bookId||!d.ref)return '';
 const pre='bk_'+d.bookId+'_';
 const read=k=>String(data[pre+k]||'').trim();
 if(d.ref==='summary')return read('take')||read('summary');
 if(/^note_[a-z0-9]{32}$/.test(d.ref))return read(d.ref);
 if(/^session_[a-z0-9]{32}$/.test(d.ref))return read('note_'+d.ref.slice(8));
 if(/^coach\d{8}$/.test(d.ref))return read(d.ref+'_outcome')||read(d.ref+'_bridge');
 return ''
}
function clubPublication(d){
 const out={op:'post',topic:d.topic,body:d.body.trim(),book:d.book.trim()};
 if(d.bookId){
  out.writer=d.writer;
  out.source={bookId:d.bookId};
  if(/^session_[a-z0-9]{32}$/.test(d.ref))out.source.session=d.ref.slice(8);
  if(/^coach\d{8}$/.test(d.ref))out.source.session=d.ref
 }
 return out
}
function peterClub(api,notebook=()=>({}),visitClub=()=>{}){
 const esc=t=>String(t??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
 const paths={
  pen:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  chat:'M4 4h16v13H9l-5 4zM8 9h8M8 13h5',
  heart:'M12 21 3.8 13C-2 6 6 0 12 7c6-7 14-1 8.2 6z',
  check:'M5 12l5 5L20 6',shield:'M12 2 3 6v5q1 7 9 11 8-4 9-11V6zM8 12l3 3 5-6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  next:'m9 6 6 6-6 6',more:'M5 11h.1v1H5zM12 11h.1v1H12zM19 11h.1v1H19z',
  close:'m5 5 14 14M19 5 5 19',refresh:'M4 11a8 8 0 1 1 2 7M4 4v7h7',send:'M3 3l18 9-18 9 3-9zM6 12h14',
  flag:'M5 22V4q4-3 8-1t7 0v11q-3 2-7 0t-8 1'
 };
 const icon=(k,n=18)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
 const topics={idea:'Idea',question:'Pregunta',applied:'Lo probé'};
 const filters={all:'Todo',milestone:'Logros',idea:'Ideas',question:'Preguntas',applied:'Lo probé',mine:'Mías'};
 const reasons={spam:'Publicidad o spam',abuse:'Acoso o insultos',privacy:'Información privada',other:'Otro motivo'};
 const errors={evidence:'El logro ha cambiado o aún no se ha sincronizado. Abre de nuevo el pasaporte y revisa la tarjeta.',already:'Este logro ya está en el Club. Puedes verlo en Mías.',expired:'El enlace ha caducado o se ha desactivado. Pide otra invitación.',self:'Es tu propio enlace. Compártelo con otra persona.',joined:'Esta cuenta ya aceptó una invitación.',source:'La ficha o la sesión aún no coincide con la copia sincronizada. Espera a que se guarde o quita el libro desde Editar.',invalid:'Revisa los campos antes de enviar.',slow:'Has enviado varios mensajes. Espera un minuto.',gone:'La conversación ya no está disponible. Actualiza el club.',suspended:'Tu participación está en pausa.',duplicate:'Ya recibimos este mensaje. Actualiza el club.',conflict:'Hay cambios recientes. Inténtalo otra vez.',capacity:'El club ha alcanzado su capacidad. Avisa al equipo.',inactive:'Abre el club desde la Academia con tu cuenta activa.',forbidden:'Esta acción requiere permisos de moderación.'};
 let state=null,filter='all',thread='',offset=0,busy=false,failed='',draft={topic:'idea',body:'',book:''};
 const drafts=new Map();
 const dialog=document.createElement('dialog');dialog.id='cpDialog';dialog.setAttribute('aria-labelledby','cpHeading');document.body.append(dialog);
 const btn=(act,html,cls='',id='',attrs='')=>`<button type="button" class="${cls}" data-cp="${act}" data-cid="${esc(id)}" ${attrs}>${html}</button>`;
 const circle=(act,ic,label,id='')=>btn(act,icon(ic,20),'cpCircle',id,'aria-label="'+label+'" title="'+label+'"');
 const avatar=p=>`<span class="cpFace">${esc(Array.from(p.name)[0]?.toUpperCase())}${p.photo?`<img alt="" src="${esc(p.photo)}" referrerpolicy="no-referrer">`:''}</span>`;
 document.addEventListener('error',e=>{if(e.target.closest?.('.cpFace'))e.target.remove()},true);
 const when=t=>new Date(t).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 const person=(p,sub)=>btn('person',avatar(p)+`<span><b>${esc(p.name)}</b><span>${esc(sub)}</span></span>`,'cpPerson',p.id);
 const root=()=>document.getElementById('cpRoom');
 dialog.addEventListener('close',()=>{
  const text=root()?.querySelector('.cpComposer>span:nth-child(2)');
  if(text)text.textContent=composerLabel()
 });
 const wait=()=>'<div class="cpCard cpWaiting">Abriendo el club…</div>';
 function header(){
  return `<div class="cpBanner"><div><span>${icon('lock',15)} Solo miembros de la Academia</span><h1>Club de Peter</h1></div></div>`
 }
 function rules(){
  return `<details class="cpRules"><summary>${icon('shield')} Normas del club</summary><p>Habla de la lectura con respeto. Comparte ideas propias, evita la publicidad y avisa si revelas el final. Protege tus datos y los de otras personas.</p><p>Usa el menú de cada mensaje para denunciarlo. El equipo puede ocultar contenidos y pausar la participación.</p></details>`
 }
 function menu(){
  const s=state;
  return `<div class="cpSide cpCard">${person(s.me,'Mi perfil de LectorApp')}
    ${s.mod?btn('queue',icon('shield')+' Moderación <b>'+s.queue.filter(x=>!x.hidden).length+'</b>','cpLine'):''}
    ${rules()}</div>`
 }
 function row(x){
  const reply=!!x.parent,open=thread===x.id;
  const vote=(act,ic,label)=>btn(act,icon(ic)+(reply?'':'<span>'+label+'</span>')+(x[act]?' '+x[act]:''),'cpVote',x.id,'aria-label="'+label+' · '+x[act]+'" aria-pressed="'+(x.vote===act)+'"');
  return `<div class="${reply?'cpReply':'cpPost cpCard'}">
   <div class="cpFlex">${person(x.author,when(x.at))}${reply?'':`<span class="cpTopic ${x.topic}">${x.badge?'Logro':topics[x.topic]}</span>`}${circle('options','more','Opciones del mensaje',x.id)}</div>
   ${x.book?btn('book',bookCard(x)+icon('next',16),'cpBookButton',x.id)+(x.fromSession?'<span class="cpOrigin">Desde el entrenador</span>':'')+localSession(x):''}
   ${x.badge?badgeView(x.badge):`<p class="cpBody">${esc(x.body)}</p>`}
   <div class="cpActions">${vote('inspire','heart','Me inspira')+vote('try','check','Lo probaré')}
   ${reply?'':btn('thread',icon('chat')+(x.total||'<span>Comentar</span>'),'cpChat',x.id,'aria-expanded="'+open+'" aria-label="Comentarios · '+x.total+'"')}</div>
   ${!open||reply?'':`<div class="cpThread">${x.replies.map(row).join('')}${state.blocked?'':`<form id="cpReply"><textarea data-voice="comment:${esc(x.id)}" name="body" aria-label="Comentario" placeholder="Escribe un comentario…" rows="2" required maxlength="600">${esc(drafts.get(x.id)||'')}</textarea><button aria-label="Enviar comentario" class="cpPrimary">${icon('send')}</button></form>`}</div>`}
   </div>`
 }
 function feed(){
  if(!state)return failed?`<div class="cpCard"><p>${failed}</p>${btn('refresh','Reintentar','cpPrimary')}</div>`:wait();
  const s=state;
  const empty=bookFilter&&filter==='all'?`<div class="cpCard cpFirst"><span class="eyeline">Abre la conversación</span><h2>¿Qué te llevas de este libro?</h2><p>Aún no hay mensajes sobre este título.</p></div>`:filter==='all'&&!offset?`<div class="cpCard cpFirst"><span class="eyeline">Para romper el hielo</span><h2>¿Qué idea de un libro has llevado a tu vida?</h2><p>Cuenta qué probaste y qué pasó, aunque haya salido distinto de lo que esperabas.</p>${s.blocked?'':btn('prompt','Contar mi experiencia '+icon('next'),'cpSoft')}</div>`:`<div class="cpCard">Todavía no hay publicaciones aquí. ${btn('filter','Ver todo','cpSoft','all')}</div>`;
  return `<div class="cpGrid"><div class="cpMain">${filteredBook()}
   ${s.blocked?'<p class="cpCard">Tu participación está en pausa. Puedes seguir leyendo.</p>':btn('new',avatar(s.me)+'<span>'+composerLabel()+'</span><b>'+icon('pen')+'<span>Escribir</span></b>','cpComposer cpCard')}
   ${globalThis.duoDesk?.banner(s.duo,s.blocked)||''}
   <div class="cpLinks">${btn('passport',icon('flag')+' Mi pasaporte','cpSoft')}${s.blocked?'':btn('invite',icon('send')+' Invitar a leer','cpSoft')}</div>
   <div class="cpTools"><div>${Object.entries(filters).map(([k,v])=>btn('filter',v,'',k,'aria-pressed="'+(filter===k)+'"')).join('')}</div>${circle('refresh','refresh','Actualizar publicaciones')}</div>
   <div id="cpFeed">${s.posts.length?s.posts.map(row).join(''):empty}</div>
   <div class="cpPages">${offset?btn('prev','Anterior','cpSoft'):''}${s.more?btn('next','Siguiente','cpSoft'):''}</div>
   </div>${menu()}</div>`
 }
 function paint(){
  const container=root();
  if(container)container.querySelector('.cpContent').innerHTML=feed()
 }
 function notice(message){
  const el=dialog.open?dialog.querySelector('[role=status]'):root()?.querySelector('[role=status]');
  if(el){
   el.textContent=message;
   if(message&&dialog.open)dialog.scrollTop=0
  }
 }
 function modal(title,html){
  dialog.innerHTML=`<div class="cpFlex"><h2 id="cpHeading">${title}</h2>${circle('close','close','Cerrar')}</div><div role="status"></div>${html}`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0
 }
 let bookFilter='',authorFilter='',draftKey='',preview=null;
 const bank=new Map();
 const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[\p{P}\s]+/gu,' ').trim();
 const books=()=>clubBooks(notebook());
 function match(title,writer,source){
  const pool=books();
  const actual=source?.bookId&&pool.find(b=>b.bookId===source.bookId);
  if(actual)return actual;
  const hits=pool.filter(x=>norm(x.book)===norm(title)&&(!writer||!x.writer||norm(writer)===norm(x.writer)));
  return hits.length===1?hits[0]:null
 }
 function composerLabel(){
  const item=bookFilter?match(bookFilter,authorFilter):null;
  const key=(item?.bookId||'')+'|'+(bookFilter?'feed:'+bookFilter:'');
  const current=key===draftKey?draft:bank.get(key);
  return current?.body?'Continuar mi borrador…':bookFilter?'Comparte algo de este libro…':'Comparte una idea o pregunta…'
 }
 function startDraft(id='',ref='',topic='idea'){
  if(draftKey)bank.set(draftKey,draft);
  draftKey=id+'|'+ref;
  const chosen=books().find(b=>b.bookId===id);
  draft=bank.get(draftKey)||{topic,body:'',book:'',writer:'',...chosen,ref};
  preview=null
 }
 function bookCard(x){
  return `<span class="cpBookArt">${icon('book',19)}</span><span class="cpTitle"><b>${esc(x.book)}</b>${x.writer?`<span>${esc(x.writer)}</span>`:''}</span>`
 }
 function localSession(x){
  if(!x.source?.session)return '';
  const session=x.source.session;
  const pre='bk_'+x.source.bookId+'_';
  const data=notebook();
  let label;
  if(/^coach\d{8}$/.test(session)&&data[pre+session+'_done'])label=session.slice(11,13)+'/'+session.slice(9,11)+'/'+session.slice(5,9);
  else{
   try{
    const r=JSON.parse(data[pre+'session_'+session]);
    label=r.day.split('-').reverse().join('/')+' · '+(r.ms<60000?Math.floor(r.ms/1000)+' s':Math.floor(r.ms/60000)+' min')
   }catch{return ''}
  }
  return `<div class="cpPrivate">${icon('lock',14)} Solo tú · Sesión del ${esc(label)}</div>`
 }
 function filteredBook(){
  if(!bookFilter)return '';
  const hit=match(bookFilter,authorFilter);
  return `<section class="cpFocus"><div class="cpFlex">${bookCard({book:bookFilter,writer:authorFilter})}${circle('clearBook','close','Quitar filtro de libro')}</div>
  ${hit?`<button type="button" class="cpToBook" data-lib="open" data-id="${hit.bookId}">Abrir mi ficha ${icon('next',16)}</button>`:''}</section>`
 }
 function fromBook(id){
  const item=books().find(b=>b.bookId===id);
  if(!item)return;
  bookFilter=item.book;authorFilter=item.writer;filter='all';thread='';offset=0;
  state=null;failed='';visitClub()
 }
 const share=(id,ref,label)=>btn('share',icon('chat',16)+esc(label),'cpShare',id,'data-ref-source="'+esc(ref)+'"');
 const bookLink=id=>btn('shelf',icon('chat',17)+' Club de Peter '+icon('next',15),'cpShelf',id);
 function begin(id,ref){
  startDraft(id,ref);
  if(!state){
   modal('Club de Peter','<p>Abriendo el editor…</p>');
   request({},'compose')
  }else compose()
 }
 function postIdentity(){
  return `<div class="cpBy">${avatar(state.me)}<div><b>${esc(state.me.name)}</b><span>Visible para los miembros del club</span></div></div>`
 }
 let award=null,code='';
 function badgeView(b){
  const month=new Date(b.month+'-01T12:00:00').toLocaleDateString('es-ES',{month:'long',year:'numeric'});
  return `<div class="cpBadge"><span>Pasaporte · ${esc(month)}</span><strong>${esc(b.name)}</strong><p>${esc(b.line)}</p>${b.count?'<b>'+esc(b.count)+(b.count===1?' aplicación registrada':' aplicaciones registradas')+'</b>':''}</div>`
 }
 function showAward(){
  if(state.blocked)return modal('Club de Peter','<p>Tu participación está en pausa.</p>');
  modal('Tu logro en el Club',`${postIdentity()}${badgeView(award.expected)}
   <p class="cpPrivate">${icon('lock')}Se verán tu perfil y esta tarjeta. Tus libros y apuntes siguen siendo privados.</p>
   <div class="cpFlex cpFooter">${btn('close','Cancelar','cpSoft')}${btn('publishAward','Publicar en el Club','cpPrimary')}</div>`)
 }
 async function reviewAward(input){
  if(busy)return;
  award=input;
  modal('Club de Peter','<p>Comprobando tu progreso…</p>');
  try{await window.flushPractice?.()}catch{return notice('Hay cambios sin sincronizar. Espera a que se guarden y vuelve a intentarlo.')}
  if(dialog.open)request({},'award')
 }
 function invite(){
  const {accepted,key,until}=state.invitation||{};
  if(state.blocked)return;
  const url='https://lectorlab.space/invita/#'+key;
  modal('Invitar a leer',`<p>Invita a un amigo a probar un reto de un minuto. Puede hacerlo sin registro y elegir si te envía su respuesta.</p>
   <div class="cpBadge"><span>Club de Peter</span><strong>${accepted||0} ${accepted===1?'invitación aceptada':'invitaciones aceptadas'}</strong>
    <p>Solo cuenta quien acepta en la Academia. La invitación no incluye acceso de pago.</p></div>
   ${key?`<textarea id="cpInvitation" readonly rows="5" aria-label="Tu invitación">¿Leemos juntos? Prueba este reto de un minuto y cuéntame qué pregunta harías tú. ${url}</textarea>
    <div class="cpLinks">${btn('copyInvite','Copiar invitación','cpPrimary')}${navigator.share?btn('sendInvite','Compartir','cpSoft'):''}</div>
    <p>Válido hasta el ${new Date(until).toLocaleDateString('es-ES')} · ${btn('disableInvite','Desactivar enlace','cpSoft')}</p>`:
    btn('issue','Crear mi enlace de 30 días','cpPrimary')}`)
 }
 function welcome(key){
  code=key;
  modal('Leer en compañía',`<p>¿Aceptas la invitación al Club de Peter? Se sumará una aceptación al contador de quien te invitó. Tu nombre y tus lecturas no se comparten al aceptar.</p>
  <p>Solo puedes aceptar una invitación por cuenta.</p><div class="cpLinks">${btn('close','Ahora no','cpSoft')}${btn('accept','Aceptar invitación','cpPrimary')}</div>`)
 }
 function compose(){
  if(state.blocked)return modal('Club de Peter','<p>Tu participación está en pausa.</p>');
  const shelf=books();
  const linked=draft.bookId;
  const text=clubExcerpt(notebook(),draft);
  const placeholder=draft.topic==='question'?'¿Qué parte te gustaría debatir?':draft.topic==='applied'?'¿Qué probaste y qué pasó?':'¿Qué idea cambió tu forma de pensar?';
  const picker=linked?`<div class="cpAttached"><div class="cpFlex">${bookCard(draft)}${circle('detach','close','Quitar libro')}</div>${draft.ref?.startsWith('session_')||draft.ref?.startsWith('coach')?'<span class="cpOrigin">Desde el entrenador</span>':''}</div>`:
    `<label>Libro <span>· opcional</span><select name="pick" aria-label="Libro de mi biblioteca"><option value="">Sin libro</option>${shelf.map(x=>`<option value="${x.bookId}">${esc(x.book)}${x.writer?' · '+esc(x.writer):''}</option>`).join('')}<option value="other" ${draft.manual?'selected':''}>Escribir otro título…</option></select></label>
    ${draft.manual?`<input aria-label="Otro título" name="book" maxlength="120" placeholder="Título del libro" value="${esc(draft.book)}">`:''}`;
  modal('Nueva publicación',`<form id="cpForm" autocomplete="off">
   ${postIdentity()}${picker}
   <div class="cpPick">${Object.entries(topics).map(([k,v])=>`<label><input type="radio" name="topic" value="${k}" ${k===draft.topic?'checked':''}><span>${v}</span></label>`).join('')}</div>
   <label>Tu mensaje<textarea data-voice="post:${esc(linked)}:${esc(draft.ref)}" name="body" rows="4" required maxlength="1800" placeholder="${placeholder}">${esc(draft.body)}</textarea></label>
   ${text?`<details class="cpExtract"><summary>${icon('lock',15)} Ver mi apunte privado</summary><p>${esc(text.slice(0,1800))}</p>${btn('excerpt',text.length>1800?'Copiar los primeros 1800 caracteres':'Copiar al mensaje','cpSoft')}</details>`:''}
   <div class="cpFlex cpFooter"><output>${draft.body.length} / 1800</output><button class="cpPrimary">Vista previa ${icon('next')}</button></div></form>`)
 }
 function review(){
  preview=clubPublication(draft);
  modal('Vista previa',`<div class="cpReview">${postIdentity()}<span class="cpTopic ${preview.topic}">${topics[preview.topic]}</span>
   ${preview.book?`<div class="cpAttached"><div class="cpFlex">${bookCard(preview)}</div>${preview.source?.session?'<span class="cpOrigin">Desde el entrenador</span>':''}</div>`:''}
   <p class="cpBody">${esc(preview.body)}</p></div>
   <p class="cpPrivate">${icon('lock',15)} Solo se comparte lo que ves arriba.</p>
   <div class="cpFlex cpFooter">${btn('edit','Editar','cpSoft')}${btn('publish','Publicar en el Club '+icon('send'),'cpPrimary')}</div>`)
 }
 function done(){
  modal('Publicado en el Club',`<p>Tu mensaje ya está disponible para los miembros.</p><div class="cpFlex cpFooter">${btn('close','Seguir aquí','cpSoft')}${btn('wall','Ver publicación '+icon('next'),'cpPrimary')}</div>`)
 }
 function queue(){
  const items=state.queue.map(x=>`<div class="cpCase"><b>${esc(x.author.name)} · ${x.parent?'Comentario':'Publicación'}</b><p>${x.hidden?'Oculto':x.reasons.map(k=>reasons[k]).join(' · ')}</p><p class="cpBody">${esc(x.book)} ${esc(x.body)}</p>
   ${x.hidden?btn('restore','Restaurar','cpSoft',x.id):btn('hide','Ocultar','cpSoft',x.id)+btn('dismiss','Descartar avisos','cpSoft',x.id)}
   ${x.mine||state.suspended.some(p=>p.id===x.author.id)?'':btn('confirmSuspend','Suspender','cpDanger',x.author.id)}</div>`).join('');
  const people=state.suspended.map(p=>`<div class="cpCase">${esc(p.name)} ${btn('allow','Reactivar','cpSoft',p.id)}</div>`).join('');
  modal('Moderación',(items||'<p>Sin denuncias ni mensajes ocultos.</p>')+(people?'<h3>Participación suspendida</h3>'+people:''))
 }
 const all=()=>[...state.posts.flatMap(x=>[x,...x.replies]),...(state.queue||[])];
 const find=id=>all().find(x=>x.id===id);
 function profile(id){
  const p=id===state.me.id?state.me:all().find(x=>x.author.id===id)?.author;
  if(!p)return;
  const mine=id===state.me.id;
  const items=state.posts.filter(x=>x.author.id===id);
  modal('Perfil del club',`<div class="cpBy">${avatar(p)}<div><b>${esc(p.name)}</b><span>Miembro de la Academia</span></div></div>
  ${mine?`<p>Al publicar o comentar se muestran tu nombre y foto de LectorApp. Tus apuntes y tu progreso son privados.</p>
   ${btn('filter','Mis publicaciones · '+state.mine,'cpLine','mine')}
   <details class="cpRules"><summary>Identificador del club</summary><p>${p.id}</p></details>`:
   `<p>Publicaciones en esta página</p>${items.map(x=>`<p class="cpBody">${esc(x.body.slice(0,200))}</p>`).join('')||'<p>Sin publicaciones en esta vista.</p>'}`}
  ${state.mod&&!mine?state.suspended.some(q=>q.id===id)?btn('allow','Reactivar','cpSoft',id):btn('confirmSuspend','Suspender participación','cpDanger',id):''}`)
 }
 async function request(change={},after=''){
  if(busy)return;
  busy=true;
  const payload={op:'list',filter,thread,offset,bookFilter,authorFilter,...change};
  const form=dialog.open?dialog.querySelector('form'):root()?.querySelector('#cpReply');
  const controls=[...(form?.elements||[])];
  if(after==='posted'){
   const publish=dialog.querySelector('[data-cp=publish],[data-cp=publishAward]');
   if(publish){publish.textContent='Publicando…';controls.push(publish)}
  }
  controls.forEach(c=>c.disabled=true);
  root()?.setAttribute('aria-busy','true');
  notice('');
  try{
   let result=await api(payload);
   if(result?.error==='conflict')result=await api(payload);
   if(!result?.posts)throw Error(result?.error||'unavailable');
   state=result;failed='';
   bookFilter=payload.bookFilter;authorFilter=payload.authorFilter;
   filter=payload.filter;offset=payload.offset;thread=payload.thread;
   if(payload.op==='post'&&payload.topic!=='milestone'){bank.delete(draftKey);draftKey=null;draft={topic:'idea',body:'',book:''};preview=null}
   if(payload.op==='comment')drafts.delete(payload.id);
   if(after==='award'&&dialog.open)showAward();
   else if(after==='invitation'&&dialog.open)invite();
   else if(after==='accepted'&&dialog.open)modal('Invitación aceptada',`<p>Ya puedes compartir tu primer logro o sumarte a una sesión de lectura.</p><div class="cpLinks">${btn('passport','Mi pasaporte','cpSoft')}${btn('wall','Ver el Club','cpPrimary')}</div>`);
   else if(after==='compose'&&dialog.open)compose();
   else if(after==='posted'&&!root()&&dialog.open)done();
   else if((after==='openQueue'&&root()&&state.mod)||(after==='queue'&&dialog.open&&state.mod))queue();
   else if(dialog.open)dialog.close();
   paint();
   if(after==='comment'){
    const field=document.querySelector('#cpReply textarea');
    if(field&&field.getBoundingClientRect().top<innerHeight-100)field.focus({preventScroll:true});
    else if(payload.op==='comment')field?.scrollIntoView({block:'center'})
   }
   if(after==='posted'&&root()){
    notice('Publicación compartida.');
    root()?.querySelector('.cpTools')?.scrollIntoView({block:'nearest'})
   }
   if(after==='reported')notice('Aviso enviado a moderación.');
   if(after==='page')root()?.querySelector('.cpFocus,.cpTools')?.scrollIntoView({block:'start'});
  }catch(e){
   failed=errors[e.message]||'No se pudo actualizar el club. Revisa la conexión e inténtalo de nuevo.';
   if(after==='compose'&&dialog.open)modal('Club de Peter','<p>'+failed+'</p>'+btn('retry','Reintentar','cpPrimary'));
   else if(dialog.open)notice(failed);
   else if(!state&&root())paint();else notice(failed)
  }finally{
   controls.forEach(c=>{c.disabled=false;if(c.dataset?.cp==='publish')c.innerHTML='Publicar en el Club '+icon('send')});busy=false;root()?.removeAttribute('aria-busy')
  }
 }
 document.addEventListener('input',e=>{
  const f=e.target.form;
  if((f?.id==='cpForm'||f?.id==='cpReply')&&e.target.name==='body')e.target.setCustomValidity('');
  if(f?.id==='cpForm'){
   const values=Object.fromEntries(new FormData(f));
   draft.body=values.body;draft.topic=values.topic;
   if(values.book!==undefined)draft.book=values.book;
   f.querySelector('output').textContent=draft.body.length+' / 1800'
  }
  if(f?.id==='cpReply')drafts.set(thread,e.target.value)
 });
 document.addEventListener('change',e=>{
  if(e.target.form?.id!=='cpForm'||e.target.name!=='pick')return;
  const id=e.target.value,item=books().find(b=>b.bookId===id);
  draft={topic:draft.topic,body:draft.body,book:'',writer:'',manual:id==='other',...item};
  compose();
  dialog.querySelector(id==='other'?'input[name=book]':'textarea')?.focus()
 });
 document.addEventListener('submit',e=>{
  const f=e.target;
  if(!['cpForm','cpReply','cpReport'].includes(f.id))return;
  e.preventDefault();
  const values=Object.fromEntries(new FormData(f));
  if(f.id==='cpReport')return request({op:'report',id:f.dataset.target,reason:values.reason},'reported');
  if(!values.body.trim()){
   const t=f.querySelector('textarea');
   t.setCustomValidity('Escribe un mensaje antes de enviarlo.');t.reportValidity();return
  }
  if(f.id==='cpReply')return request({op:'comment',id:thread,body:values.body},'comment');
  draft.body=values.body;draft.topic=values.topic;if(values.book!==undefined)draft.book=values.book;review()
 });
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-cp]');if(!b)return;
  const {cp:a,cid:id}=b.dataset;
  if(a==='close')return dialog.close();
  if(busy)return;
  if(a==='passport'){dialog.close();return window.passportDesk?.open()}
  if(a==='invite')return invite();
  if(a==='issue')return request({op:'issue'},'invitation');
  if(a==='disableInvite')return modal('¿Desactivar este enlace?',`<p>La práctica seguirá siendo gratuita. El enlace dejará de contar nuevas aceptaciones.</p><div class="cpLinks">${btn('invite','Volver','cpSoft')}${btn('revoke','Desactivar','cpDanger',state.invitation.key)}</div>`);
  if(a==='revoke')return request({op:'revoke',code:id},'invitation');
  if(a==='accept')return request({op:'accept',code},'accepted');
  if(a==='copyInvite'||a==='sendInvite'){
   const t=dialog.querySelector('#cpInvitation');
   try{
    if(a==='sendInvite')await navigator.share({text:t.value});
    else{await navigator.clipboard.writeText(t.value);notice('Invitación copiada.')}
   }catch(err){if(err.name!=='AbortError'){t.focus();t.select();notice('Copia el texto seleccionado para enviar la invitación.')}}
   return
  }
  if(a==='publishAward'&&award)return request({op:'post',topic:'milestone',award,filter:'all',offset:0,thread:'',bookFilter:'',authorFilter:''},'posted');
  if(a==='shelf')return fromBook(id);
  if(a==='share')return begin(id,b.dataset.refSource);
  if(a==='book'||a==='clearBook'){
   const x=a==='book'?find(id):null;
   return request({bookFilter:x?.book||'',authorFilter:x?.writer||'',filter:'all',offset:0,thread:''},'page')
  }
  if(a==='detach'){
   draft={topic:draft.topic,body:draft.body,book:'',writer:''};
   return compose()
  }
  if(a==='excerpt'){
   const text=clubExcerpt(notebook(),draft);
   const next=[draft.body.trim(),text].filter(Boolean).join('\n\n');
   if(next.length>1800&&draft.body.trim())return notice('El texto supera los 1800 caracteres. Selecciona solo el fragmento que quieras compartir.');
   draft.body=next.slice(0,1800);compose();
   dialog.querySelector('textarea').focus();return
  }
  if(a==='edit')return compose();
  if(a==='publish'&&preview){
   return request({...preview,filter:'all',offset:0,thread:'',bookFilter:'',authorFilter:''},'posted')
  }
  if(a==='wall'){dialog.close();return visitClub()}
  if(a==='retry')return request({},'compose');
  if(a==='refresh')return request();
  if(a==='filter')return request({filter:id,offset:0,thread:''});
  if(a==='next'||a==='prev')return request({offset:Math.max(0,offset+(a==='next'?10:-10)),thread:''},'page');
  if(a==='person')return profile(id);
  if(a==='queue')return request({},'openQueue');
  if(a==='new'||a==='prompt'){
   const hit=bookFilter?match(bookFilter,authorFilter):null;
   startDraft(hit?.bookId||'',bookFilter?'feed:'+bookFilter:'',a==='prompt'?'applied':'idea');
   if(!hit&&bookFilter&&!draft.book){draft.manual=true;draft.book=bookFilter}
   return compose()
  }
  if(a==='thread')return request({thread:thread===id?'':id},thread===id?'':'comment');
  if(a==='inspire'||a==='try')return request({op:'react',kind:find(id).vote===a?'':a,id});
  if(a==='options'){
   const x=find(id);
   if(!x)return;
   return modal('Opciones',(x.mine?btn('remove','Eliminar mi mensaje','cpLine cpDanger',id):
    x.reported?'<p>Ya has enviado un aviso.</p>':btn('flag',icon('flag')+' Denunciar','cpLine',id))+
    (state.mod?btn('hide','Ocultar como moderador','cpLine',id):''))
  }
  if(a==='flag')return modal('Denunciar mensaje',`<form id="cpReport" data-target="${id}"><label>Motivo<select name="reason">${Object.entries(reasons).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><p>Solo el equipo de moderación verá el motivo.</p><button class="cpPrimary">Enviar aviso</button></form>`);
  if(a==='remove')return modal('¿Eliminar el mensaje?',(find(id).parent?'':'<p>También se eliminarán sus comentarios.</p>')+btn('delete','Sí, eliminar','cpDanger',id));
  if(a==='confirmSuspend')return modal('¿Suspender participación?','<p>Podrá leer y denunciar, pero no publicar, comentar ni reaccionar.</p>'+btn('suspend','Suspender','cpDanger',id));
  if(['hide','dismiss','restore','delete','allow','suspend'].includes(a))return request({op:a,id},a==='delete'?'':'queue')
 });
 return {share,bookLink,welcome,reviewAward,get busy(){return busy},render(){
  if(!busy&&!dialog.open)queueMicrotask(()=>request());
  return `<div id="cpRoom">${header()}${typeof window!=='undefined'&&window.sharedDesk?window.sharedDesk.link():''}<div role="status"></div><div class="cpContent">${feed()}</div></div>`
 }}
}
