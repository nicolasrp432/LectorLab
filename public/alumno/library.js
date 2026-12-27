// Keys are flat so two devices may update different notes independently.
function readingLibrary({today,date,clock,icon,show,repaint,reviewItem,finish}){
 const account=window.lectorAccount;
 const jump=location.hash.match(/^#ficha-(ll_[a-f0-9]{32})$/)?.[1];
 function openLinked(){
  if(!account?.uid||!jump)return false;
  const id=ids().find(i=>val(i,'remote')===jump);
  if(!id)return false;
  change(val(id,'state')==='Terminado'?2:0,id);
  history.replaceState(null,'',location.pathname+'#biblioteca');
  return true;
 }

 const uid=()=>crypto.randomUUID().replaceAll('-','');
 const key=(id,field)=>'bk_'+id+'_'+field;
 const val=(id,f)=>String(data[key(id,f)]??'');
 const put=(id,f,v)=>{data[key(id,f)]=String(v)};
 const ids=()=>Object.keys(data).flatMap(k=>k.match(/^bk_([a-z0-9]{6,40})_title$/)?.slice(1)||[]);
 const entries=(id,type)=>Object.keys(data).filter(k=>k.startsWith(key(id,type+'_'))&&/_[a-z0-9]{32}$/.test(k)&&data[k]).map(k=>k.split('_').at(-1)).reverse();
 const states=['Pendiente','Leyendo','En pausa','Terminado','Archivado'];
 const tabs=['Plan','Apuntes','Resumen','Repasos'];
 const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
 const number=v=>Math.min(99999,Math.max(0,Math.floor(+v||0)));
 const ratio=id=>val(id,'state')==='Terminado'?1:Math.min(1,Math.max(0,Number(val(id,'progress'))||0));
 const pct=id=>Math.round(100*ratio(id));
 const active=()=>ids().find(i=>i===data.focusBook&&val(i,'state')!=='Archivado')||ids().find(i=>val(i,'state')==='Leyendo');
 const stamp=d=>[d.getFullYear(),fmt(d.getMonth()+1),fmt(d.getDate())].join('-');
 const at=n=>stamp(date(today(),n));
 let jumped=false,current='',tab=0,query='',filter='Todos',view='grid',attempt='',busy=false,appState='',lastPull=0;
 const get=f=>val(current,f);
 const btn=(act,label,value='',cl='')=>`<button type="button" class="${cl}" data-lib="${act}" data-id="${E(value)}">${label}</button>`;
 const change=(act,target='')=>{current=target;tab=act;attempt='';show()};
 const reset=()=>{current='';attempt='';query='';filter='Todos'};
 const modal=document.createElement('dialog');modal.id='book-modal';document.body.append(modal);
 function dialog(title,form,submit,handler){
  modal.innerHTML=`<button type="button" class="x" aria-label="Cerrar" data-lib="close">×</button><small>Biblioteca · LectorLab</small><h2>${title}</h2><form>${form}<p role="alert"></p><button class="primary">${submit} ${icon('arrow',16)}</button></form>`;
  modal.showModal();
  modal.querySelector('form').onsubmit=async e=>{
   e.preventDefault();const button=e.submitter||modal.querySelector('.primary'),form=e.currentTarget;
   const args=Object.fromEntries(new FormData(form));button.disabled=true;
   try{await handler(args);modal.close()}
   catch(err){form.querySelector('[role=alert]').textContent=err.message||'Vuelve a intentarlo.'}
   finally{button.disabled=false}
  };
 }
 function focus(id){
  data.focusBook=id;data.reading=val(id,'title');data.question=val(id,'question');
 }
 window.migrateBook=()=>{
  if(data.reading&&!ids().length){
   const id='legacy01';put(id,'title',data.reading);put(id,'question',data.question||'');put(id,'state','Leyendo');focus(id);save()
  }
 };
 function picture(id){
  const cover=val(id,'cover')||val(id,'remoteCover');
  const img=/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(cover)||/^https:\/\/(?:bxrofvzuvjxefpjcplof\.supabase\.co\/storage\/v1\/object\/public\/covers\/|covers\.openlibrary\.org\/b\/)/.test(cover);
  return `<span aria-hidden="true" class="binding tone${id.charCodeAt(3)%5}"><span>${E(val(id,'title'))}</span><i></i><small>${E(val(id,'author')||'LectorLab')}</small>${img?`<img loading="lazy" src="${E(cover)}" alt="" referrerpolicy="no-referrer">`:''}</span>`;
 }
 document.addEventListener('error',e=>{if(e.target.closest?.('.binding'))e.target.remove()},true);
 const meter=id=>`<span class="meter"><i style="width:${pct(id)}%"></i></span>`;
 function now(){
  const id=active();
  return id?`<section class="sheet readingNow"><div><small>Mi lectura · ${pct(id)} %</small><h3>${E(val(id,'title'))}</h3><p>${E(val(id,'question')||val(id,'author'))}</p>${btn('open','Continuar '+icon('arrow',15),id)}</div>${picture(id)}</section>`:
  `<section class="sheet bookNow"><div><p class="eyeline">Mi biblioteca</p><h3>¿Qué estás leyendo?</h3><p>Elige una pregunta que quieras resolver.</p>${btn('new',icon('pen',15)+'Añadir libro')}</div><img src="/assets/peter-reading-cutout.webp" alt="Peter"></section>`;
 }
 function accountCard(){
  if(!account)return '';
  return `<div class="appCard"><b>${account.uid?'LectorApp · '+E(account.name):'Conecta tu perfil de LectorApp'}</b><p>${account.uid?'Tus apuntes están vinculados a tu cuenta. '+E(appState):'Recupera los libros y el avance de tu cuenta.'}</p>${account.uid?btn('leave','Salir de LectorApp'):btn('login','Conectar LectorApp')}</div>`;
 }
 function tile(id){
  const notes=entries(id,'note').length;
  return btn('open',`<span class="bookArt">${picture(id)}</span><span class="bookMeta"><small>${E(val(id,'state'))} · ${pct(id)} %</small><strong>${E(val(id,'title'))}</strong><span>${E(val(id,'author'))}</span>${meter(id)}<span>${E(val(id,'take')||val(id,'question')||val(id,'area')||'Prepara tu plan')}</span><span class="sourceTag">${notes} apunte${notes===1?'':'s'} ${val(id,'remote')?' · LectorApp':''}</span></span>`,id,'titleTile')
 }
 function matches(){
  const term=normalize(query);
  return ids().filter(id=>(filter==='Todos'?val(id,'state')!=='Archivado':filter===val(id,'state'))&&(!term||Object.keys(data).some(k=>k.startsWith(key(id,''))&&!/cover|remote|baseline/i.test(k)&&normalize(String(data[k])).includes(term)))).sort((a,b)=>Number(b===active())-Number(a===active())||val(b,'touched').localeCompare(val(a,'touched')));
 }
 function results(){
  const list=matches();
  if(!ids().length)return `<section class="emptyLibrary"><div><small>Tu primera lectura</small><h2>¿Qué te gustaría aprender?</h2><p>Elige un libro. Decide qué pregunta quieres responder y cuánto tiempo le dedicarás.</p>${btn('new','Añadir mi primer libro '+icon('arrow',16),'','cta')}</div><img src="/assets/peter-reading-cutout.webp" alt="Peter con un libro"></section>`;
  return list.length?`<div class="volumes ${view}">${list.map(tile).join('')}</div>`:`<p class="sheet">No hay coincidencias. ${btn('reset','Ver mis libros')}</p>`;
 }
 function shelf(){
  const all=ids(),count=st=>all.filter(i=>val(i,'state')===st).length;
  const due=schedule().filter(r=>r.date<=date(today())).length;
  return `<div class="lib"><div class="welcome"><div><small>Mis lecturas · ${all.length-count('Archivado')} libro${all.length-count('Archivado')===1?'':'s'}</small><h1>Mi biblioteca</h1></div>${btn('new','＋ Añadir libro','','primary')}</div>
  <div class="libStats"><span><b>${count('Leyendo')}</b> en lectura</span><span><b>${count('Terminado')}</b> terminados</span><button data-view="repeat">${icon('repeat',17)} ${due} repaso${due===1?'':'s'} hoy</button>
  ${account?btn(account.uid?'account':'login',icon('cloud',18)+(account.uid?'LectorApp · '+E(account.name):'Conectar LectorApp'),'','appLink'):''}</div>
  <div id="appStatus" role="status">${E(appState)}</div>
  ${all.length?`<div class="libTools"><input id="findTitle" type="search" aria-label="Buscar en la biblioteca" placeholder="Buscar por título, autor, idea o apunte…" value="${E(query)}"><select id="bookFilter" aria-label="Estado de lectura">${['Todos',...states].map(st=>`<option value="${st}" ${filter===st?'selected':''}>${st==='Todos'?'Todos los estados':st}</option>`).join('')}</select>${btn('style',view==='grid'?'Lista':'Portadas')}</div>`:''}
  <div id="titles">${results()}</div></div>`;
 }
 const input=(f,title,hint='',type='text',extra='')=>`<label>${title}<input type="${type}" data-key="${key(current,f)}" placeholder="${E(hint)}" value="${E(get(f))}" ${extra}></label>`;
 const area=(f,title,hint='',rows=3)=>`<label>${title}<textarea rows="${rows}" maxlength="30000" data-key="${key(current,f)}" placeholder="${E(hint)}">${E(get(f))}</textarea></label>`;
 const options=(f,label,list)=>`<label>${label}<select data-key="${key(current,f)}">${list.map(x=>`<option ${get(f)===x?'selected':''}>${x}</option>`).join('')}</select></label>`;
 function pace(){
  const total=number(get('total')),page=number(get('page')),end=date(get('end')),start=date(get('start'));
  if(!total||!end)return 'Indica las páginas y tu fecha objetivo para calcular un ritmo diario.';
  if(page>total)return 'Revisa la página actual. Supera la extensión del libro.';
  if(page===total||get('state')==='Terminado')return 'Lectura terminada. Escribe lo que recuerdas antes de volver a tus notas.';
  const days=Math.round((end-Math.max(date(today()),start||0))/86400000)+1;
  if(days<1)return 'Ajusta tu fecha objetivo para recalcular el plan.';
  const amount=Math.ceil((total-page)/days);
  return `${amount} pág./día · Próxima parada en la página ${Math.min(total,page+amount)}. Quedan ${days} días contando el último.`;
 }
 const course=(i,txt)=>`<button class="linkedLesson" data-volume="${i}">${icon('books',17)} ${txt} ${icon('arrow',15)}</button>`;
 function plan(){
  return `<h3>Antes de abrir el libro</h3>${area('intent','¿Para qué lo lees ahora?','Quiero preparar una conversación que llevo semanas evitando.',2)}
  ${input('question','¿Qué quieres poder responder?','¿Cómo empiezo sin poner a la otra persona a la defensiva?')}
  ${input('proof','¿Cómo sabrás si te sirvió?','Probaré una apertura distinta en la próxima reunión.')}
  <div class="pair">${input('start','Empiezo el','','date')}${input('end','Quiero terminar el','','date')}</div>
  <div class="pair">${input('total','Páginas del libro','240','number','min="1" max="99999"')}${input('page','Última página leída','0','number','min="0" max="99999"')}</div>
  <p id="pace">${pace()}</p>${input('routine','¿Cuándo y dónde leerás?','Después del café, 20 minutos en el sofá.')}
  ${input('area','Tema o etiquetas','Comunicación, trabajo, escucha') }
  ${course(3,'Preparar mis preguntas antes de leer')} ${course(2,'Abrir el calendario del hábito')}`;
 }
 function notes(){
  return `<div class="bar"><h3>Mis apuntes</h3>${btn('note','＋ Apunte','','primary')}</div><p>Guarda lo que quieres volver a encontrar y anota dónde lo leíste.</p>`+
   (entries(current,'note').map(n=>`<div class="excerpt"><small>${E(get('ref_'+n))} · ${E(get('when_'+n))}</small><p>${E(get('note_'+n))}</p><div>${btn('convert','Crear pregunta',n)}${btn('editNote','Editar',n)}${btn('delNote','Eliminar',n)}</div></div>`).join('')||'<p class="quiet">Puedes empezar por una idea, una cita o una duda.</p>')+
   course(6,'Abrir el mapa de memoria');
 }
 function summary(){
  return `<h3>Lo que me llevo</h3><p>${E(get('question')||'Cierra el libro. ¿Qué explicarías a alguien que no lo ha leído?')}</p>
  ${input('take','Aprendizaje clave en una frase','Lo que cambió mi manera de pensar…')}
  ${area('summary','Resumen en mis palabras','Explica la idea, un ejemplo y dónde dejaría de funcionar.',7)}
  ${area('action','Una idea que voy a aplicar','En mi próxima reunión voy a…',2)}
  ${area('result','¿Qué pasó al probarla?','Lo que observé y qué cambiaría.',2)}
  <div class="pair">${options('rating','Valoración',['Sin valorar','Imprescindible','Bueno','Correcto','Prescindible'])}${options('reread','¿Volvería a leerlo?',['Por decidir','Sí, cada año','Más adelante','No hace falta','No lo terminé'])}</div>
  ${input('finished','Terminado el','','date')}
  ${btn('sumCard','Convertir en pregunta de repaso','','primary')}`;
 }
 function schedule(only){
  const out=[];
  for(const id of only?[only]:ids()){
   if(val(id,'state')==='Archivado')continue;
   for(const n of entries(id,'ask')){
    const next=val(id,'due_'+n);
    if(!next||!date(next))continue;
    out.push({book:true,id,n,title:val(id,'title')+' · '+val(id,'ask_'+n),date:date(next),go:`data-lib="try" data-id="${id}:${n}"`})
   }
  }
  return out.sort((a,b)=>a.date-b.date);
 }
 function practice(){
  if(attempt&&get('ask_'+attempt))return `<small>Recuerdo activo · ${number(get('step_'+attempt))+1} de 4</small><h3>${E(get('ask_'+attempt))}</h3>
  <label>Responde sin mirar<textarea id="answerTry" rows="4" placeholder="Dilo en voz alta o escríbelo aquí."></textarea></label>
  ${btn('reveal','Comparar con mi respuesta','','primary')}<div id="answerPanel" hidden><p class="reference">${E(get('answer_'+attempt))}</p><p>¿Qué tal lo recordaste?</p>
  ${btn('again','Necesito practicar mañana')} ${btn('pass','Lo recordé','','primary')}</div>
  ${btn('tab','Volver sin puntuar','3')}`;
  return `<div class="bar"><h3>Mis preguntas</h3>${btn('question','＋ Pregunta','','primary')}</div>
  <p>Repasa a 1, 3, 7 y 30 días. Si dudas, vuelve mañana. Si practicas antes de tiempo, tu calendario se mantiene.</p>
  ${schedule(current).map(reviewItem).join('')||'<p class="quiet">No hay preguntas pendientes.</p>'}
  ${entries(current,'ask').map(n=>`<details><summary>${E(get('ask_'+n))} · ${number(get('step_'+n))}/4</summary><p class="reference">${E(get('answer_'+n))}</p><p class="reference">${E(get('log_'+n))}</p>${btn('editQuestion','Editar',n)} ${btn('removeQuestion','Eliminar',n)}</details>`).join('')}`;
 }
 function detail(){
  return `<div class="lib"><div class="welcome backline">${btn('back','← Mi biblioteca')}${btn('export','Exportar ficha')}</div>
  <div class="readingDesk"><aside class="sheet spine">${picture(current)}
  <div><small id="bookPercent">${pct(current)} % leído</small><h2>${E(get('title'))}</h2><p>${E(get('author'))}</p>${meter(current)}
  ${options('state','Estado',states)}
  <div class="bookActions">${btn('edit','Editar libro')}${active()!==current?btn('focus','Libro actual'):''}</div></div>
  <div class="appActions">${account?.uid&&get('remote')?`<label class="autoOpt"><input type="checkbox" id="autoAdvance" data-key="${key(current,'auto')}" ${data[key(current,'auto')]===true?'checked':''}> Enviar mi avance automáticamente a LectorApp</label>`:''}${account?.uid?btn('link',icon('cloud',16)+(get('remote')?'Actualizar en LectorApp':'Añadir a LectorApp')):''}<p id="appStatus">${E(appState)}</p>${account?.uid&&get('remote')?'<a class="openApp" rel="noopener noreferrer" target="_blank" href="https://lectorapp.space/libros">Ver biblioteca en LectorApp ↗</a>':''}</div></aside>
  <div class="pages"><div class="pageTabs">${tabs.map((t,i)=>btn('tab',t,i,i===tab?'chosen':'')).join('')}</div>
  <section class="sheet leafPage">${[plan,notes,summary,practice][tab]()}</section></div></div></div>`;
 }
 const render=()=>ids().includes(current)?detail():shelf();
 function editor(id){
  const old=!!id;
  dialog(old?'Editar libro':'Añadir libro',`<label>Título<input name="title" type="text" required maxlength="200" value="${E(val(id,'title'))}" autofocus></label>
  <label>Autor<input name="author" type="text" maxlength="160" value="${E(val(id,'author'))}"></label>
  <label>Portada opcional<input name="image" type="file" accept="image/jpeg,image/png,image/webp"></label>
  ${val(id,'cover')?'<label><input type="checkbox" name="clear"> Quitar imagen subida</label>':''}
  ${old?'':'<label><input type="checkbox" name="now" checked> Es mi lectura actual</label>'}`,old?'Guardar cambios':'Crear mi plan',async a=>{
   if(!a.title.trim())throw Error('Escribe un título.');
   const image=a.image?.size?await shrink(a.image):'';
   if(image&&new TextEncoder().encode(JSON.stringify(data)).length+image.length>(account?3250000:590000))throw Error('No queda espacio para esta imagen. Guarda el libro sin portada.');
   if(!old)id=uid();
   put(id,'title',a.title.trim());put(id,'author',a.author.trim());put(id,'touched',today());
   if(image||a.clear)put(id,'cover',image);
   if(!old){put(id,'state',a.now?'Leyendo':'Pendiente');if(a.now)put(id,'start',today())}
   if(a.now||active()===id)focus(id);
   save();change(old?tab:0,id);
  })
 }
 async function shrink(file){
  if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>12000000)throw Error('Elige un JPG, PNG o WebP de hasta 12 MB.');
  const bitmap=await createImageBitmap(file).catch(()=>null);
  if(!bitmap)throw Error('No pudimos leer esa portada.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  for(const w of [320,240,160,100]){
   canvas.width=w;canvas.height=w*1.5;
   const scale=Math.max(w/bitmap.width,canvas.height/bitmap.height);
   ctx.drawImage(bitmap,(w-bitmap.width*scale)/2,(canvas.height-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale);
   const url=canvas.toDataURL('image/webp',.78);
   if(url.length<28000){bitmap.close();return url}
  }
  bitmap.close();throw Error('Usa una imagen más pequeña.')
 }
 function note(n){
  const id=current;
  dialog(n?'Editar apunte':'Nuevo apunte',`<label>Página o capítulo<input type="text" name="ref" maxlength="100" placeholder="Pág. 37 · Capítulo 2" value="${E(n?get('ref_'+n):'')}"></label><label>Mi apunte<textarea rows="5" name="body" required maxlength="30000">${E(n?get('note_'+n):'')}</textarea></label>`,'Guardar apunte',a=>{
   if(!a.body.trim())throw Error('Escribe el apunte.');
   if(!n)n=uid();
   put(id,'note_'+n,a.body.trim());put(id,'ref_'+n,a.ref||'Apunte');put(id,'when_'+n,today());save();change(1,id)
  })
 }
 function question(n='',q='',answer=''){
  const id=current;
  dialog(n?'Editar pregunta':'Pregunta de repaso',`<label>Pregunta<input type="text" name="q" required maxlength="550" value="${E(n?get('ask_'+n):q)}"></label><label>Respuesta de referencia<textarea rows="5" name="a" maxlength="30000" required>${E(n?get('answer_'+n):answer)}</textarea></label>${n?'':`<label>Primer repaso<input type="date" name="due" required value="${at(1)}"></label>`}`,'Guardar pregunta',a=>{
   if(!a.q.trim()||!a.a.trim())throw Error('Completa ambos campos.');
   if(!n){n=uid();put(id,'due_'+n,a.due)}
   put(id,'ask_'+n,a.q.trim());put(id,'answer_'+n,a.a.trim());save();change(3,id)
  })
 }
 function grade(pass){
  if(!attempt||!get('due_'+attempt))return;
  if(date(get('due_'+attempt))>date(today())){alert('Práctica anticipada. Tu fecha de repaso se mantiene.');return change(3,current)}
  const step=Math.min(4,number(get('step_'+attempt))+(pass?1:0));
  put(current,'step_'+attempt,step);
  put(current,'due_'+attempt,step===4?'':at(pass?[1,2,4,23][step]:1));
  put(current,'log_'+attempt,get('log_'+attempt)+today()+' · '+(pass?'Recordado':'Practicar mañana')+' · '+$('answerTry').value.slice(0,2000)+'\n');
  save();change(3,current)
 }
 function lines(id){
  const parts=[val(id,'title'),val(id,'author'),val(id,'state')+' · '+pct(id)+' %'];
  for(const [f,label] of Object.entries({area:'Tema',start:'Inicio',end:'Objetivo',page:'Página',total:'Páginas',routine:'Rutina',intent:'Intención',question:'Pregunta',proof:'Criterio',take:'Aprendizaje',summary:'Resumen',action:'Acción',result:'Resultado',rating:'Valoración',reread:'Relectura',finished:'Terminado'})){
   if(val(id,f))parts.push(label+' · '+val(id,f))
  }
  for(const n of entries(id,'note'))parts.push(val(id,'when_'+n)+' · '+val(id,'ref_'+n),val(id,'note_'+n));
  for(const n of entries(id,'ask'))parts.push(val(id,'ask_'+n),val(id,'answer_'+n),val(id,'log_'+n),'Próximo repaso · '+(val(id,'due_'+n)||'Completado'));
  return parts;
 }
 window.bookLines=out=>ids().forEach(id=>out.push('','MI BIBLIOTECA',...lines(id)));
 function status(s){appState=s;if($('appStatus'))$('appStatus').textContent=s}
 const shape=row=>({title:row.title,author:row.author,progress:row.progress});
 const meta=id=>({title:val(id,'title'),author:val(id,'author')||null,progress:ratio(id)});
 const same=(a,b)=>a.title===b.title&&(a.author||'')===(b.author||'')&&Math.abs(a.progress-b.progress)<.000001;
 function receive(id,row){
  const m=shape(row),state=val(id,'state');
  put(id,'title',m.title);put(id,'author',m.author||'');put(id,'progress',m.progress);
  if(number(val(id,'total')))put(id,'page',Math.round(m.progress*number(val(id,'total'))));
  if(!['Archivado','En pausa'].includes(state))put(id,'state',m.progress>=1?'Terminado':m.progress>0||state==='Leyendo'?'Leyendo':'Pendiente');
  put(id,'remote',row.id);put(id,'remoteCover',row.cover_url||'');put(id,'baseline',JSON.stringify(m));
  if(active()===id)focus(id)
 }
 async function localId(remote){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(remote));
  return Array.from(new Uint8Array(hash).slice(0,16),v=>v.toString(16).padStart(2,'0')).join('');
 }
 async function pull(force=false){
  if(!account?.uid||busy||modal.open||(!force&&Date.now()-lastPull<4500))return;
  busy=true;
  try{
   const rows=await account.list();
   if(modal.open||document.activeElement?.matches('input,textarea,select'))return;
   const before=JSON.stringify(data);let attention=0;
   for(const row of rows){
    let id=ids().find(i=>val(i,'remote')===row.id);
    if(!id){
     const similar=ids().filter(i=>!val(i,'remote')&&normalize(val(i,'title'))===normalize(row.title));
     if(similar.length){attention++;continue}
     id=await localId(row.id);
     if(ids().includes(id)){attention++;continue}
    }else{
     let previous;
     try{previous=JSON.parse(val(id,'baseline'))}catch{}
     if(previous&&same(meta(id),row)&&!same(meta(id),previous)){put(id,'baseline',JSON.stringify(shape(row)));continue}
     if(!previous||!same(meta(id),previous)){attention++;continue}
     if(same(previous,row)&&val(id,'remoteCover')===(row.cover_url||''))continue;
    }
    receive(id,row)
   }
   attention+=ids().filter(i=>val(i,'remote')&&!rows.some(r=>r.id===val(i,'remote'))).length;
   lastPull=Date.now();
   status(attention?'Revisa '+attention+' coincidencias o cambios en la ficha de cada libro.':'Biblioteca de LectorApp actualizada.');
   if(JSON.stringify(data)!==before){save();if(!slot&&!$('settings').open)repaint()}
   if(!jumped&&jump)jumped=openLinked();
  }catch{status('No pudimos actualizar LectorApp. Tus fichas se conservan.')}
  finally{busy=false}
 }
 async function link(){
  if(!account?.uid||busy)return;
  const id=current;busy=true;status('Comparando las dos bibliotecas…');
  try{
   const rows=await account.list(),local=meta(id),rid=val(id,'remote');
   const found=rows.filter(r=>rid?r.id===rid:normalize(r.title)===normalize(local.title));
   if(found.length>1)throw Error('Hay varios libros con ese título. Diferencia los títulos antes de enlazarlos.');
   const existing=found[0];
   if(rid&&!existing)throw Error('No encontramos el original en LectorApp. Conservamos tu ficha aquí.');
   let row=existing;
   if(existing&&!same(local,existing)){
    const message=`LectorApp · ${existing.title} · ${existing.author||''} · ${Math.round(existing.progress*100)} %\nAcademia · ${local.title} · ${local.author||''} · ${Math.round(local.progress*100)} %\n\n¿Actualizar título, autor y avance en LectorApp con los de la Academia?`;
    if(confirm(message))row=await account.write(existing.id,local,existing);
    else if(!confirm('¿Usar los datos de LectorApp en esta ficha y conservar tus apuntes?'))return status('Sin cambios en LectorApp.');
   }else if(!existing){
    if(!confirm('¿Añadir título, autor y avance a LectorApp? Tus apuntes y tu imagen subida se mantienen en la Academia.'))return status('Sin cambios en LectorApp.');
    row=await account.write('ll_'+uid(),local);
   }
   if(same(local,meta(id)))receive(id,row);
   else{put(id,'remote',row.id);put(id,'baseline',JSON.stringify(shape(row)))}
   save();status('Libro vinculado a LectorApp.');repaint()
  }catch(e){status(e.message==='conflict'?'El libro cambió. Vuelve a comparar las versiones.':e.message||'No se pudo vincular.')}
  finally{busy=false}
 }
 async function login(){
  if(!account||!guard())return;
  $('settings').close();
  dialog('Conecta LectorApp',`<p>Usa tu cuenta de LectorApp con correo y contraseña. Tus libros y tu perfil aparecerán aquí. Para abrir este espacio en otro dispositivo, vuelve a identificarte.</p><label>Correo de LectorApp<input name="email" type="email" autocomplete="username" required></label><label>Contraseña<input name="password" type="password" autocomplete="current-password" required></label><label class="copyOpt"><input type="checkbox" name="copy"> Copiar mis fichas y progreso de esta invitación si mi espacio de cuenta está vacío.</label><p>La invitación conservará el original. Nunca copiamos tu contraseña a la Academia.</p>`,'Entrar con LectorApp',async a=>{
   const access=await account.login(a.email,a.password).catch(()=>false);
   if(access===false)throw Error('No pudimos iniciar sesión. Revisa tu correo y contraseña de LectorApp.');
   if(!await finish()){await account.leave();throw Error('Guarda tus cambios pendientes antes de conectar.')}
   if(a.copy)sessionStorage.setItem('ll.copyFromInvitation',access);
   history.replaceState(null,'',location.pathname+(jump?'#ficha-'+jump:'#biblioteca'));location.reload()
  })
 }
 async function start(){
  if(jump&&!account?.uid)status('Para abrir tu ficha, conecta tu cuenta de LectorApp.');
  if(account?.uid){
   if(sessionStorage.getItem('ll.copyFromInvitation')===account.uid){
    sessionStorage.removeItem('ll.copyFromInvitation');
    if(!Object.keys(data).length){
     const res=await fetch('/api/aula?action=sync',{cache:'no-store'});
     if(!res.ok)throw Error('copy');
     data=(await res.json()).data;save()
    }else alert('Tu cuenta ya tenía datos. Se han conservado sin sustituirlos.')
   }
   if(account.name&&data.reader!==account.name){data.reader=account.name;save()}
  }
  window.migrateBook()
 }
 function attach(){
  if(!opened)return;
  const [book,page]=opened,exercise=books[book-1].pages[page-1];
  const body=exercise.fields.map((q,i)=>{
   const response=String(data[keyOf(book,page)+'r'+i]||'').trim();
   return response?q+'\n'+response:''
  }).filter(Boolean).join('\n\n');
  if(!body)return alert('Escribe primero una respuesta en esta ficha.');
  const available=ids().filter(i=>val(i,'state')!=='Archivado');
  dialog('Guardar en un libro',`<p>Se guardará una copia editable. La ficha original seguirá en tu cuaderno.</p>
  ${available.length?`<label>Libro<select name="book">${available.map(i=>`<option value="${i}" ${active()===i?'selected':''}>${E(val(i,'title'))}</option>`).join('')}</select></label>`:'<label>Título del libro<input type="text" name="title" maxlength="200" required></label>'}
  <label>Apunte<textarea name="body" rows="7" maxlength="30000" required>${E(body)}</textarea></label>`,'Guardar en apuntes',a=>{
   let id=a.book;
   if(!id){
    if(!a.title?.trim())throw Error('Indica el título del libro.');
    id=uid();put(id,'title',a.title.trim());put(id,'state','Leyendo');put(id,'start',today());focus(id)
   }
   const n=uid();
   put(id,'note_'+n,a.body);put(id,'ref_'+n,'Cuaderno '+fmt(book)+' · '+exercise.title);
   put(id,'when_'+n,today());save();change(1,id)
  })
 }
 const actions={
  attach,
  new:()=>editor(''),edit:()=>editor(current),open:id=>change(val(id,'state')==='Terminado'?2:0,id),
  account:()=>document.querySelector('[data-profile]').click(),
  back:()=>change(0),tab:n=>change(+n,current),close:()=>modal.close(),
  style:()=>{view=view==='grid'?'list':'grid';show()},reset:()=>{reset();show()},
  focus:()=>{if(['Archivado','Pendiente','En pausa'].includes(get('state')))put(current,'state','Leyendo');focus(current);save();show()},
  note:()=>note(''),editNote:note,convert:n=>question('','',get('note_'+n)),sumCard:()=>question('',get('question'),get('take')||get('summary')),
  question:()=>question(),editQuestion:n=>question(n),
  delNote:n=>{if(confirm('¿Eliminar este apunte? Las preguntas creadas se conservarán.')){for(const f of ['note','ref','when'])delete data[key(current,f+'_'+n)];save();show()}},
  removeQuestion:n=>{if(confirm('¿Eliminar la pregunta y sus repasos?')){for(const f of ['ask','answer','due','step','log'])delete data[key(current,f+'_'+n)];save();show()}},
  try:target=>{[current,attempt]=target.split(':');tab=3;show()},
  reveal:()=>{$('answerPanel').hidden=false;$('answerPanel').scrollIntoView({block:'nearest'})},
  pass:()=>grade(true),again:()=>grade(false),link,login,
  leave:async()=>{if(!await finish())return alert('Guarda antes los cambios pendientes.');await account.leave();location.reload()},
  export:()=>download('Ficha-LectorLab.txt',lines(current).join('\n\n'),'text/plain')
 };
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-lib]');
  if(b&&Object.hasOwn(actions,b.dataset.lib)&&guard())actions[b.dataset.lib](b.dataset.id)
 });
 // Only manual page edits while connected can trigger an automatic update.
 // A JSON restore, a background read or an edit on another device cannot publish.
 async function advance(id){
  if(!account?.uid||!val(id,'remote')||data[key(id,'auto')]!==true)return;
  if(busy)return status('Hay otra sincronización en curso. Pulsa «Actualizar en LectorApp» al terminar.');
  const progress=ratio(id);
  if(number(val(id,'page'))>number(val(id,'total'))||!number(val(id,'total'))&&progress!==1)return;
  busy=true;
  try{
   const previous=JSON.parse(val(id,'baseline'));
   if(!same({...previous,progress},meta(id)))throw Error();
   if(previous.progress===progress)return status('Avance al día.');
   const updated=await account.write(val(id,'remote'),{progress},previous);
   put(id,'baseline',JSON.stringify(shape(updated)));save();
   status(ratio(id)===updated.progress?'Avance actualizado en LectorApp.':'Queda un cambio. Pulsa «Actualizar en LectorApp».')
  }catch{status('Compara el avance con «Actualizar en LectorApp». Tu ficha se conserva.')}
  finally{busy=false}
 }
 document.addEventListener('change',e=>{
  if(current&&['page','total','state','auto'].some(f=>e.target.dataset.key===key(current,f)))advance(current);
 });
 document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='findTitle'||el.id==='bookFilter'){
   if(el.id==='findTitle')query=el.value;else filter=el.value;
   $('titles').innerHTML=results();return
  }
  const k=el.dataset.key;
  if(!current||!k?.startsWith(key(current,'')))return;
  const f=k.slice(key(current,'').length);
  put(current,'touched',today());
  if(f==='state'){
   if(get('state')==='Terminado'){if(!get('finished'))put(current,'finished',today());if(number(get('total')))put(current,'page',get('total'));put(current,'progress',1)}
   else if(get('state')==='Leyendo'&&!get('start'))put(current,'start',today());
   if(get('state')==='Archivado'&&data.focusBook===current)focus('');
   if(get('state')==='Leyendo')focus(current);
  }
  if(f==='total'||f==='page'){
   if(f==='total'&&!get('page')&&get('progress'))put(current,'page',Math.round(number(get('total'))*ratio(current)));
   if(number(get('total')))put(current,'progress',Math.min(1,number(get('page'))/number(get('total'))));
  }
  if(active()===current)focus(current);
  if($('pace'))$('pace').textContent=pace();
  if($('bookPercent'))$('bookPercent').textContent=pct(current)+' % leído';
  const bar=document.querySelector('.spine .meter i');if(bar)bar.style.width=pct(current)+'%';
  if(get('remote')&&['total','page','state'].includes(f))status('Pulsa «Actualizar en LectorApp» para enviar el avance.');
  save();
  if(f==='state')setTimeout(repaint,0);
 });
 return {render,reset,accountCard,now,schedule,pull,start};
}
