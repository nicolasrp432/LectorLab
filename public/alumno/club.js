function peterClub(api){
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
 const filters={all:'Todo',idea:'Ideas',question:'Preguntas',applied:'Lo probé',mine:'Mías'};
 const reasons={spam:'Publicidad o spam',abuse:'Acoso o insultos',privacy:'Información privada',other:'Otro motivo'};
 const errors={invalid:'Revisa los campos antes de enviar.',slow:'Has enviado varios mensajes. Espera un minuto.',gone:'La conversación ya no está disponible. Actualiza el club.',suspended:'Tu participación está en pausa.',duplicate:'Ya recibimos este mensaje. Actualiza el club.',conflict:'Hay cambios recientes. Inténtalo otra vez.',capacity:'El club ha alcanzado su capacidad. Avisa al equipo.',inactive:'Abre el club desde la Academia con tu cuenta activa.',forbidden:'Esta acción requiere permisos de moderación.'};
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
  if(text)text.textContent=(draft.body||draft.book)?'Continuar mi borrador…':'Comparte una idea o pregunta…'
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
   <div class="cpFlex">${person(x.author,when(x.at))}${reply?'':`<span class="cpTopic ${x.topic}">${topics[x.topic]}</span>`}${circle('options','more','Opciones del mensaje',x.id)}</div>
   ${x.book?`<div class="cpBook">${icon('book',16)} ${esc(x.book)}</div>`:''}
   <p class="cpBody">${esc(x.body)}</p>
   <div class="cpActions">${vote('inspire','heart','Me inspira')+vote('try','check','Lo probaré')}
   ${reply?'':btn('thread',icon('chat')+(x.total||'<span>Comentar</span>'),'cpChat',x.id,'aria-expanded="'+open+'" aria-label="Comentarios · '+x.total+'"')}</div>
   ${!open||reply?'':`<div class="cpThread">${x.replies.map(row).join('')}${state.blocked?'':`<form id="cpReply"><textarea name="body" aria-label="Comentario" placeholder="Escribe un comentario…" rows="2" required maxlength="600">${esc(drafts.get(x.id)||'')}</textarea><button aria-label="Enviar comentario" class="cpPrimary">${icon('send')}</button></form>`}</div>`}
   </div>`
 }
 function feed(){
  if(!state)return failed?`<div class="cpCard"><p>${failed}</p>${btn('refresh','Reintentar','cpPrimary')}</div>`:wait();
  const s=state;
  const empty=filter==='all'&&!offset?`<div class="cpCard cpFirst"><span class="eyeline">Para romper el hielo</span><h2>¿Qué idea de un libro has llevado a tu vida?</h2><p>Cuenta qué probaste y qué pasó, aunque haya salido distinto de lo que esperabas.</p>${s.blocked?'':btn('prompt','Contar mi experiencia '+icon('next'),'cpSoft')}</div>`:`<div class="cpCard">Todavía no hay publicaciones aquí. ${btn('filter','Ver todo','cpSoft','all')}</div>`;
  return `<div class="cpGrid"><div class="cpMain">
   ${s.blocked?'<p class="cpCard">Tu participación está en pausa. Puedes seguir leyendo.</p>':btn('new',avatar(s.me)+'<span>'+(draft.body||draft.book?'Continuar mi borrador…':'Comparte una idea o pregunta…')+'</span><b>'+icon('pen')+'<span>Escribir</span></b>','cpComposer cpCard')}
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
 function compose(){
  modal('Nueva publicación',`<form id="cpForm" autocomplete="off">
   <div class="cpBy">${avatar(state.me)}<div><b>${esc(state.me.name)}</b><span>Visible para los miembros del club</span></div></div>
   <div class="cpPick">${Object.entries(topics).map(([k,v])=>`<label><input type="radio" name="topic" value="${k}" ${k===draft.topic?'checked':''}><span>${v}</span></label>`).join('')}</div>
   <label>Libro <span>· opcional</span><input name="book" maxlength="120" placeholder="Título del libro" value="${esc(draft.book)}"></label>
   <label>Tu mensaje<textarea name="body" rows="5" required maxlength="1800" placeholder="¿Qué te llevas de la lectura?">${esc(draft.body)}</textarea></label>
   <div class="cpFlex"><output>${draft.body.length} / 1800</output><button class="cpPrimary">Publicar ${icon('send')}</button></div></form>`)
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
  const payload={op:'list',filter,thread,offset,...change};
  const form=dialog.open?dialog.querySelector('form'):root()?.querySelector('#cpReply');
  const controls=[...(form?.elements||[])];
  controls.forEach(c=>c.disabled=true);
  root()?.setAttribute('aria-busy','true');
  notice('');
  try{
   let result=await api(payload);
   if(result?.error==='conflict')result=await api(payload);
   if(!result?.posts)throw Error(result?.error||'unavailable');
   state=result;failed='';
   filter=payload.filter;offset=payload.offset;thread=payload.thread;
   if(payload.op==='post')draft={topic:'idea',body:'',book:''};
   if(payload.op==='comment')drafts.delete(payload.id);
   if((after==='openQueue'&&root()&&state.mod)||(after==='queue'&&dialog.open&&state.mod))queue();
   else if(dialog.open)dialog.close();
   paint();
   if(after==='comment'){
    const field=document.querySelector('#cpReply textarea');
    if(field&&field.getBoundingClientRect().top<innerHeight-100)field.focus({preventScroll:true});
    else if(payload.op==='comment')field?.scrollIntoView({block:'center'})
   }
   if(after==='posted'){
    notice('Publicación compartida.');
    root()?.querySelector('.cpTools')?.scrollIntoView({block:'nearest'})
   }
   if(after==='reported')notice('Aviso enviado a moderación.');
   if(after==='page')root()?.querySelector('.cpTools')?.scrollIntoView({block:'start'});
  }catch(e){
   failed=errors[e.message]||'No se pudo actualizar el club. Revisa la conexión e inténtalo de nuevo.';
   if(!state)paint();else notice(failed)
  }finally{
   controls.forEach(c=>c.disabled=false);busy=false;root()?.removeAttribute('aria-busy')
  }
 }
 document.addEventListener('input',e=>{
  const f=e.target.form;
  if((f?.id==='cpForm'||f?.id==='cpReply')&&e.target.name==='body')e.target.setCustomValidity('');
  if(f?.id==='cpForm'){
   draft=Object.fromEntries(new FormData(f));
   f.querySelector('output').textContent=draft.body.length+' / 1800'
  }
  if(f?.id==='cpReply')drafts.set(thread,e.target.value)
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
  request({op:'post',...values,filter:'all',offset:0,thread:''},'posted')
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-cp]');if(!b)return;
  const {cp:a,cid:id}=b.dataset;
  if(a==='close')return dialog.close();
  if(busy)return;
  if(a==='refresh')return request();
  if(a==='filter')return request({filter:id,offset:0,thread:''});
  if(a==='next'||a==='prev')return request({offset:Math.max(0,offset+(a==='next'?10:-10)),thread:''},'page');
  if(a==='person')return profile(id);
  if(a==='queue')return request({},'openQueue');
  if(a==='new'||a==='prompt'){
   if(a==='prompt'&&!draft.body&&!draft.book)draft.topic='applied';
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
 return {render(){
  if(!busy&&!dialog.open)queueMicrotask(()=>request());
  return `<div id="cpRoom">${header()}<div role="status"></div><div class="cpContent">${feed()}</div></div>`
 }}
}
