// Keys are flat so two devices may update different notes independently.
function readingLibrary({today,date,clock,icon,show,repaint,reviewItem,verified,finish}){
 const account=window.lectorAccount;
 const jump=location.hash.match(/^#ficha-(ll_[a-f0-9]{32})$/)?.[1];
 function openLinked(){
  if(!account?.uid||!jump)return false;
  const id=ids().find(i=>val(i,'remote')===jump);
  if(!id)return false;
  change(val(id,'state')==='Terminado'?2:0,id);
  history.replaceState(null,'',location.pathname+location.search+'#biblioteca');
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
 const change=(act,target='')=>{if(appState.startsWith('Importación verificada'))appState='';current=target;tab=act;attempt='';show()};
 const reset=()=>{current='';attempt='';query='';filter='Todos'};
 const modal=document.createElement('dialog');modal.id='book-modal';document.body.append(modal);
 function dialog(title,form,submit,handler){
  modal.innerHTML=`<button type="button" class="x" aria-label="Cerrar" data-lib="close">×</button><small>Biblioteca · LectorLab</small><h2>${title}</h2><form>${form}<p role="alert"></p><button class="primary">${submit} ${icon('arrow',16)}</button></form>`;
  modal.showModal();
  modal.querySelector('form').onsubmit=async e=>{
   e.preventDefault();const button=e.submitter||modal.querySelector('.primary'),form=e.currentTarget;
   const args=Object.fromEntries(new FormData(form));button.disabled=true;
   try{if(await handler(args)!==false)modal.close()}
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
  if(account.linked)return '<div class="appCard"><b>LectorApp · '+E(account.name)+'</b></div>';
  return `<div class="appCard"><b>${account.uid?'LectorApp · '+E(account.name):'Conecta tu perfil de LectorApp'}</b><p>${account.uid?'Tus apuntes están vinculados a tu cuenta. '+E(appState):'Recupera los libros y el avance de tu cuenta.'}</p>${account.uid?btn('leave','Salir de LectorApp'):btn('login','Conectar LectorApp')}</div>`;
 }
 const glyphs={
 plus:'M12 5v14M5 12h14', search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M4 5h2v2H4zM10 6h10M4 11h2v2H4zM10 12h10M4 17h2v2H4zM10 18h10',
 back:'m10 5-7 7 7 7M3 12h18',dots:'M4 12h.2M12 12h.2M20 12h.2',
 download:'M4 17v4h16v-4M12 3v12m-5-5 5 5 5-5',
 upload:'M4 17v4h16v-4M12 16V3m-5 5 5-5 5 5',
 filter:'M3 6h8m4 0h6M3 18h3m4 0h11M11 4v4h4V4zM6 16v4h4v-4z',
 notes:'M4 3h16v15l-4 3H4zM8 8h8M8 12h5M15 21v-5h5'
 };
 const ico=name=>glyphs[name]?`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='dots'?3.4:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]}"/></svg>`:icon(name,18);
 const compact=(act,label,img,v='',on=false)=>`<button type="button" class="sq${on?' chosen':''}" aria-label="${label}" title="${label}" data-lib="${act}" data-id="${v}">${ico(img)}</button>`;
 const more=(label,inside)=>`<details class="more"><summary aria-label="${label}" title="${label}">${ico('dots')}</summary><div class="fly">${inside}</div></details>`;
 const fold=(title,inside,open=false)=>`<details class="fold" ${open?'open':''}><summary>${title}${ico('down')}</summary><div>${inside}</div></details>`;
 const amount=id=>val(id,'page')&&!val(id,'total')?'Pág. '+number(val(id,'page')):pct(id)+' %';
 function tile(id){
  const n=entries(id,'note').length,state=val(id,'state'),done=state==='Terminado';
  return btn('open',`<span class="bookArt">${picture(id)}${done?'<span class="finishMark">'+ico('check')+'</span>':''}</span><span class="bookMeta"><strong>${E(val(id,'title'))}</strong><span>${E(val(id,'author'))}</span><span class="numbers">${E(state)}${n?`<span aria-label="${n} apunte${n===1?'':'s'}">${ico('notes')} ${n}</span>`:''}${state==='Leyendo'||state==='En pausa'?'<b>'+amount(id)+'</b>':''}</span>${state==='Leyendo'&&(!val(id,'page')||val(id,'total'))?meter(id):''}</span>`,id,'titleTile')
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
  const all=ids(),count=all.filter(i=>val(i,'state')!=='Archivado').length;
  const due=schedule().filter(r=>r.date<=date(today())).length;
  const controls=account?.uid?btn('account',ico('cloud')+E(account.name))+btn('import',ico('upload')+'Importar libros'):btn('account',ico('pen')+'Mi perfil');
  return `<div class="lib"><div class="libHead"><div><h1>Biblioteca <sup>${count}</sup></h1></div><div class="headButtons">
  ${due?`<button class="dueNow" data-view="repeat">${ico('repeat')} ${due} hoy</button>`:''}
  ${all.length?btn('new',ico('plus')+'Añadir','','primary'):account&&!account.uid?btn('login',ico('cloud')+'Conectar LectorApp','','appLink'):''}${account?.uid||all.length?more('Opciones de biblioteca',controls):''}</div></div>
  ${all.length&&account&&!account.uid?btn('login',icon('cloud',16)+'Conectar LectorApp','','appLink'):''}
  <p id="appStatus" role="status">${E(appState)}</p>
  ${coach?.prompt()||''}
  ${all.length?`<div class="libTools"><div class="libSearch">${ico('search')}<input id="findTitle" type="search" aria-label="Buscar en la biblioteca" placeholder="Título, autor o apunte" value="${E(query)}"></div><div class="libFilter">${ico('filter')}<select id="bookFilter" aria-label="Estado de lectura">${['Todos',...states].map(st=>`<option value="${st}" ${filter===st?'selected':''}>${st}</option>`).join('')}</select></div>
  <div class="viewOptions">${compact('style','Portadas','grid','grid',view==='grid')}${compact('style','Lista','list','list',view==='list')}</div></div>`:''}
  ${studyStrip()}<div id="titles">${results()}</div></div>`;
 }
 const input=(f,title,hint='',type='text',extra='')=>`<label>${title}<input type="${type}" data-key="${key(current,f)}" placeholder="${E(hint)}" value="${E(get(f))}" ${extra}></label>`;
 const area=(f,title,hint='',rows=3)=>`<label>${title}<textarea rows="${rows}" maxlength="30000" data-key="${key(current,f)}" placeholder="${E(hint)}">${E(get(f))}</textarea></label>`;
 const options=(f,label,list)=>`<label>${label}<select data-key="${key(current,f)}">${list.map(x=>`<option ${get(f)===x?'selected':''}>${x}</option>`).join('')}</select></label>`;
 function pace(){
  const total=number(get('total')),page=number(get('page')),end=date(get('end')),start=date(get('start'));
  if(get('state')==='Terminado')return 'Lectura terminada.';
  if(!total||!end)return total?'Elige la fecha objetivo para calcular tu ritmo.':end?'Añade el total de páginas para calcular tu ritmo.':'Añade el total y la fecha objetivo para calcular tu ritmo.';
  if(page>total)return 'Revisa la página actual. Supera la extensión del libro.';
  if(page===total||get('state')==='Terminado')return 'Lectura terminada. Escribe lo que recuerdas antes de volver a tus notas.';
  const days=Math.round((end-Math.max(date(today()),start||0))/86400000)+1;
  if(days<1)return 'Ajusta tu fecha objetivo para recalcular el plan.';
  const amount=Math.ceil((total-page)/days);
  return `${amount} pág./día · Próxima parada en la página ${Math.min(total,page+amount)}. Quedan ${days} días contando el último.`;
 }
 const course=(i,txt)=>`<button class="linkedLesson" data-volume="${i}">${icon('books',17)} ${txt} ${icon('arrow',15)}</button>`;
 function plan(){
  return `<h3>Mi plan</h3><div class="pair">${input('page','Página actual','0','number','min="0" max="99999"')}${input('total','Total de páginas','240','number','min="1" max="99999"')}</div>
  <div class="pair">${input('start','Inicio','','date')}${input('end','Fecha objetivo','','date')}</div>
  <p id="pace">${pace()}</p>
  ${input('question','¿Qué quiero resolver?','Una pregunta para guiar mi lectura')}
  ${fold('Intención y hábito',area('intent','¿Por qué ahora?','',2)+input('proof','¿Qué me indicará que me sirvió?')+input('routine','¿Cuándo y dónde voy a leer?')+input('area','Temas','Trabajo, escucha…'),!!get('intent')&&!get('page'))}
  ${fold('Cuadernos relacionados',course(3,'Antes de abrir un libro')+course(2,'Calendario de lectura'))}`;
 }
 function notes(){
  return `<div class="bar"><h3>Apuntes</h3>${btn('note',ico('plus')+'Apunte','','primary')}</div>`+
   (entries(current,'note').map(n=>`<div class="excerpt"><div class="bar"><small>${E(get('ref_'+n))} · ${E(get('when_'+n))}</small>${more('Opciones del apunte',btn('editNote',ico('pen')+'Editar',n)+btn('convert',ico('repeat')+'Crear pregunta',n)+(window.clubDesk?.share(current,'note_'+n,'Compartir en el Club')||'')+btn('delNote','Eliminar apunte',n))}</div><p>${E(get('note_'+n))}</p></div>`).join('')||'<p class="quiet">Añade una idea, una cita o una duda.</p>');
 }
 function summary(){
  return `<h3>Mi resumen</h3>
  ${get('question')?`<p class="rpCheck">${E(get('question'))}</p>`:''}
  ${input('take','1 · ¿Qué recuerdas sin abrir el libro?','La idea más importante en una frase')}
  ${area('summary','2 · ¿Cómo lo explicarías con un ejemplo?','Imagina que se lo cuentas a un amigo en 30 segundos.',4)}
  ${area('action','3 · ¿Qué vas a probar?','Cuándo, dónde y qué harás.',2)}
  ${fold('Ver un ejemplo','<p>Preparar el entorno facilita empezar. Cuando el libro está en la mesa, leo al desayunar. Hoy lo dejaré junto a la taza.</p>')}
  ${btn('sumCard',ico('repeat')+'Crear pregunta','','primary')}
  ${window.clubDesk?.share(current,'summary','Compartir en el Club')||''}
  ${fold('Revisar el resultado',area('result','¿Qué pasó?','',2))}
  ${fold('Valoración y relectura','<div class="pair">'+options('rating','Valoración',['Sin valorar','Imprescindible','Bueno','Correcto','Prescindible'])+options('reread','¿Volvería a leerlo?',['Por decidir','Sí, cada año','Más adelante','No hace falta','No lo terminé'])+'</div>'+input('finished','Terminado el','','date'))}`;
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
  if(attempt&&get('ask_'+attempt))return `<small>Recuerdo activo · ${number(get('step_'+attempt))+1} de 5</small><h3>${E(get('ask_'+attempt))}</h3>
  <label>Responde sin mirar<textarea data-voice="try:${current}:${attempt}" id="answerTry" rows="4" placeholder="Dilo en voz alta o escríbelo aquí."></textarea></label>
  ${btn('reveal','Comparar con mi respuesta','','primary')}<div id="answerPanel" hidden><p class="reference">${E(get('answer_'+attempt))}</p><p>¿Qué tal lo recordaste?</p>
  ${btn('again','Necesito practicar mañana')} ${btn('pass','Lo recordé','','primary')}</div>
  ${btn('tab','Volver sin puntuar','3')}`;
  return `<div class="bar"><h3>Mis preguntas</h3>${btn('question','＋ Pregunta','','primary')}</div>
  <p>Repasa a 1, 3, 7, 30 y 90 días. Si dudas, vuelve mañana. Si practicas antes de tiempo, tu calendario se mantiene.</p>
  ${schedule(current).map(reviewItem).join('')||'<p class="quiet">No hay preguntas pendientes.</p>'}
  ${entries(current,'ask').map(n=>`<details><summary>${E(get('ask_'+n))} · ${number(get('step_'+n))}/5</summary><p class="reference">${E(get('answer_'+n))}</p><p class="reference">${E(get('log_'+n))}</p>${btn('editQuestion','Editar',n)} ${btn('removeQuestion','Eliminar',n)}</details>`).join('')}`;
 }
 function detail(){
  const session=routine?.activeSession?.();
  const readingAction=session?(session.id===current?'Volver a mi sesión':'Volver al reloj'):'Leer ahora';
  const actions=`<button data-ret="open" data-ref="${current}">${ico('progress')}Ver progreso</button>`+btn('edit',ico('pen')+'Editar libro')+(active()!==current?btn('focus',ico('pin')+'Fijar lectura'):'')+btn('export',ico('download')+'Exportar ficha');
  const remote=get('remote');
  const share=account?.uid?`${btn('link',ico('cloud')+(remote?'Comparar avance':'Añadir a LectorApp'))}${remote?`<label class="autoOpt"><input type="checkbox" id="autoAdvance" data-key="${key(current,'auto')}" ${data[key(current,'auto')]===true?'checked':''}> Sincronizar avance</label><a class="openApp" rel="noopener noreferrer" target="_blank" href="https://lectorapp.space/libros">Ver en LectorApp ↗</a>`:''}`:'';
  return `<div class="lib"><div class="backline">${btn('back',ico('back')+'Volver a la biblioteca')}${more('Opciones del libro',actions+share)}</div>
  <div class="readingDesk"><aside class="sheet spine">${picture(current)}
  <div><h2>${E(get('title'))}</h2><p>${E(get('author'))}</p>
  <div class="shelfProgress">${meter(current)}<b id="bookPercent">${amount(current)}</b></div>
  ${options('state','Estado',states)}${session||get('state')!=='Archivado'?`<button type="button" class="rlRead primary" data-routine="open" data-value="${session?.id||current}" ${session?'title="'+E(session.title)+'"':''}>${icon('timer',17)} ${readingAction}</button>`:''}${window.clubDesk?.bookLink(current)||''}</div></aside>
  <div class="pages"><p id="appStatus" role="status">${E(appState)}</p><div class="pageTabs">${tabs.map((t,i)=>btn('tab',t,i,i===tab?'chosen':'')).join('')}</div>
  <section class="sheet leafPage">${[plan,notes,summary,practice][tab]()}</section>${studyStrip(current)}</div></div></div>`;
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
  dialog(n?'Editar apunte':'Nuevo apunte',`<label>Página o capítulo<input type="text" name="ref" maxlength="100" placeholder="Pág. 37 · Capítulo 2" value="${E(n?get('ref_'+n):'')}"></label><label>Mi apunte<textarea data-voice="note:${id}:${n||'new'}" rows="5" name="body" required maxlength="30000">${E(n?get('note_'+n):'')}</textarea></label>`,'Guardar apunte',a=>{
   if(!a.body.trim())throw Error('Escribe el apunte.');
   if(!n)n=uid();
   put(id,'note_'+n,a.body.trim());put(id,'ref_'+n,a.ref||'Apunte');put(id,'when_'+n,today());save();change(1,id)
  })
 }
 function question(n='',q='',answer=''){
  const id=current;
  dialog(n?'Editar pregunta':'Pregunta de repaso',`<label>Pregunta<input type="text" name="q" required maxlength="550" value="${E(n?get('ask_'+n):q)}"></label><label>Respuesta de referencia<textarea data-voice="ref:${id}:${n||'new'}" rows="5" name="a" maxlength="30000" required>${E(n?get('answer_'+n):answer)}</textarea></label>${n?'':`<label>Primer repaso<input type="date" name="due" required value="${at(1)}"></label>`}`,'Guardar pregunta',a=>{
   if(!a.q.trim()||!a.a.trim())throw Error('Completa ambos campos.');
   if(!n){n=uid();put(id,'due_'+n,a.due);put(id,'base_'+n,today())}
   else if(a.q.trim()!==val(id,'ask_'+n)||a.a.trim()!==val(id,'answer_'+n)){
    if(!confirm('El contenido ha cambiado. ¿Iniciar una nueva medición? La pregunta anterior conservará su historial y dejará de programar repasos.'))return false;
    put(id,'due_'+n,'');n=uid();put(id,'base_'+n,today());put(id,'due_'+n,at(1))
   }
   put(id,'ask_'+n,a.q.trim());put(id,'answer_'+n,a.a.trim());save();change(3,id)
  })
 }
 function gradeCard(id,n,pass,answer){
  window.retentionPanel?.record(id,n,pass?'pass':'again');
  const first=val(id,'base_'+n)===today()&&!number(val(id,'step_'+n));
  const step=Math.min(5,number(val(id,'step_'+n))+(pass&&!first?1:0));
  put(id,'step_'+n,step);
  put(id,'due_'+n,step===5?'':at(pass?[1,2,4,23,60][step]:1));
  put(id,'log_'+n,val(id,'log_'+n)+today()+' · '+(pass?'Recordado':'Practicar mañana')+' · '+answer.slice(0,2000)+'\n');
 }
 function grade(pass){
  if(!attempt||!get('due_'+attempt))return;
  if(date(get('due_'+attempt))>date(today())){alert('Práctica anticipada. Tu fecha de repaso se mantiene.');return change(3,current)}
  gradeCard(current,attempt,pass,$('answerTry').value);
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
   status(attention?'Revisa '+attention+' coincidencias o cambios en la ficha de cada libro.':'');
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
  if(jump&&account&&!account.uid){status('Conecta LectorApp para abrir tu ficha.');setTimeout(login,0)}
  if(account?.uid){
   if(!account.linked&&sessionStorage.getItem('ll.copyFromInvitation')===account.uid){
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
  <label>Apunte<textarea data-voice="page:${book}:${page}" name="body" rows="7" maxlength="30000" required>${E(body)}</textarea></label>`,'Guardar en apuntes',a=>{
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
 document.addEventListener('click',e=>{
  for(const d of document.querySelectorAll('details.more[open]'))if(!d.contains(e.target)||e.target.closest('button'))d.open=false
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('details.more[open]').forEach(d=>d.open=false)});

 function importBooks(){
  if(!account?.uid||busy)return alert('Abre tu cuenta y espera a que se sincronice la biblioteca.');
  let draft;
  dialog('Importar libros',`<div id="originData"><label>Archivo de LectorLab<input name="doc" type="file" accept=".json,application/json"></label><details class="fold"><summary>Pegar datos JSON ${ico('down')}</summary><label>Datos de la biblioteca<textarea rows="3" name="bundle" spellcheck="false"></textarea></label></details></div><div id="reviewImport"></div>`,'Revisar',async a=>{
   const button=modal.querySelector('.primary');
   if(busy)throw Error('Espera unos segundos.');
   busy=true;
   try{
    if(!draft){
     if(a.doc?.size>3200000)throw Error('Elige un archivo de menos de 3 MB.');
     let input;
     try{input=JSON.parse(a.doc?.size?await a.doc.text():a.bundle)}catch{throw Error('Selecciona el archivo de libros o pega sus datos.')}
     const base=await verified(),remote=await account.list();
     const plan=await planImport(input,base,remote,account.uid,at);
     draft={input,base,plan};
     $('originData').hidden=true;
     $('reviewImport').innerHTML=`<p>Destino · <b>${E(account.name)}</b></p><p>${plan.items.length} fichas · ${plan.add.length} altas en LectorApp · ${plan.questions} preguntas nuevas</p><p>Solo se añaden campos vacíos. Los apuntes permanecen en la Academia.</p><ol>${plan.items.map(x=>'<li>'+E(x.title)+'</li>').join('')}</ol>`;
     button.textContent='Confirmar importación';
     return false;
    }
    const base=await verified();
    if(JSON.stringify(base)!==JSON.stringify(draft.base))throw Error('Se guardaron otros cambios. Cierra y vuelve a revisar.');
    const plan=await planImport(draft.input,base,await account.list(),account.uid,at);
    if(JSON.stringify(plan)!==JSON.stringify(draft.plan))throw Error('La biblioteca ha cambiado. Cierra y revisa de nuevo.');
    if(plan.add.length)await account.addBooks(plan.add);
    if(Object.keys({...base,...data}).some(k=>data[k]!==base[k]))throw Error('Hay cambios simultáneos. Repite la importación para completar los apuntes.');
    data=plan.state;save();
    const [persisted,booksNow]=await Promise.all([verified(),account.list()]);
    if(plan.items.some(x=>!booksNow.some(r=>r.id===x.remote)||persisted[key(x.id,'remote')]!==x.remote))throw Error('No se pudo confirmar la copia. Reintenta sin duplicar libros.');
    status('Importación verificada · '+plan.items.length+' libros · '+plan.questions+' preguntas nuevas');
    reset();show()
   }finally{busy=false}
  });
 }

 // Build practice material on this device. Nothing is sent to an external model.
 const studyIds=()=>ids().filter(id=>val(id,'state')!=='Archivado');
 const source=id=>[val(id,'take'),val(id,'summary'),...entries(id,'note').map(n=>val(id,'note_'+n))].filter(Boolean).join('\n');
 function studyStrip(book){
  const pool=book?[book]:studyIds(),ready=pool.filter(id=>source(id)||entries(id,'ask').length);
  if(!ready.length)return '';
  return `<div class="labStrip">${btn('cards',ico('repeat')+'Tarjetas',book||'')}${studyIds().filter(id=>source(id)).length>1&&(!book||source(book))?btn('compare',ico('library')+'Conectar ideas',book||''):''}</div>`
 }
 function cards(book){
  const pool=book?[book]:studyIds(),deck=[];
  for(const id of pool){
   const push=(q,a)=>{if(a.trim()&&!deck.some(c=>c.id===id&&c.a===a))deck.push({id,q,a})};
   for(const n of entries(id,'ask'))push(val(id,'ask_'+n),val(id,'answer_'+n));
   push('¿Qué idea te llevaste de este libro?',val(id,'take')||val(id,'summary'));
   entries(id,'note').forEach((n,i)=>{
    const text=val(id,'note_'+n),ref=val(id,'ref_'+n);
    const line=text.split(/\n+|(?<=[.!?])\s+/).find(t=>t.length>36&&t.length<220&&!/https?:|@/.test(t));
    const term=line?.match(/\p{L}{6,}/gu)?.sort((a,b)=>b.length-a.length)[0];
    const hint=term?'Completa la idea · '+line.replaceAll(term,'______'):'¿Qué recuerdas de '+(ref&&!ref.startsWith('Notion')?ref:'tu apunte '+(i+1))+'?';
    push(hint,term?line+'\n\n'+text.replace(line,'').trim():text)
   })
  }
  if(!deck.length)return;
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  const total=deck.length;
  let remembered=0;
  modal.showModal();
  function draw(){
   const card=deck.shift();
   modal.innerHTML=`<button class="x" aria-label="Cerrar" data-lib="close">×</button><small>Práctica libre · ${total-deck.length} / ${total}</small>`;
   if(!card){
    modal.insertAdjacentHTML('beforeend',`<h2>${remembered} de ${total} recordadas</h2><p>Tu calendario de repasos sigue igual.</p>${btn('close','Terminar','','primary')}`);return
   }
   const {id,q,a}=card;
   modal.insertAdjacentHTML('beforeend',`<h2>${E(val(id,'title'))}</h2><button class="flash"><span>${E(q)}</span><small>Ver respuesta ↻</small></button>
    <div class="statHead" hidden><button class="retry">Otra vez</button><button class="ok primary">La recordé ✓</button></div><p><button class="skip">Saltar →</button></p>`);
   const flash=modal.querySelector('.flash');
   flash.focus();
   flash.onclick=()=>{
    const back=flash.classList.toggle('on');
    flash.innerHTML=back?`<small>Tu apunte · Volver ↻</small>${E(a)}`:`<span>${E(q)}</span><small>Ver respuesta ↻</small>`;
    flash.scrollTop=0;flash.nextElementSibling.hidden=!back;
   };
   modal.querySelector('.retry').onclick=()=>{deck.push(card);draw()};
   modal.querySelector('.ok').onclick=()=>{remembered++;draw()};
   modal.querySelector('.skip').onclick=draw;
   modal.scrollTop=0;
  }
  draw()
 }
 function rankedPairs(book){
  const stop=new Set('siempre sobre cuando ahora todos todas hasta entre donde desde porque estan hacer mucho puede persona personas tienen tienes podemos mismo tener ejemplo tener tambien veces mejor nuestra nuestro puedes estas hacia entonces tanto parte libro autor pagina notas apuntes resumen lectura ideas aprender titulo quiero respuesta pregunta notion informacion personal clave ejemplo importante capitulo libros fecha estado nuevo primera antes forma manera accion despues poder mismo misma otros otras tiene tiempo quien cada nunca deberia siendo hacer cosas hacer cualquier valoraciones valoracion revisitar original texto'.split(' '));
  const sources=studyIds().map(id=>({id,raw:source(id)})).filter(s=>s.raw);
  const index=new Map(),pairs=[];
  for(const s of sources){
   s.words=new Map();
   for(const [w] of s.raw.matchAll(/\p{L}{5,}/gu)){
    const k=normalize(w);
    if(stop.has(k))continue;
    if(!s.words.has(k))index.set(k,(index.get(k)||0)+1);
    s.words.set(k,{w,count:(s.words.get(k)?.count||0)+1})
   }
  }
  for(const [i,a] of sources.entries())for(const b of sources.slice(i+1)){
   if(book&&book!==a.id&&book!==b.id)continue;
   const matches=[...a.words.keys()].filter(k=>b.words.has(k)).map(k=>({k,rank:(1+Math.min(a.words.get(k).count,b.words.get(k).count))/index.get(k)})).sort((x,y)=>y.rank-x.rank);
   pairs.push({a,b,k:matches[0]?.k,rank:matches[0]?.rank||0})
  }
  return pairs.sort((a,b)=>b.rank-a.rank);
 }
 function compare(book){
  const pairs=rankedPairs(book);
  if(!pairs.length)return;
  let page=0;
  modal.showModal();
  function draw(){
   const {a,b,k}=pairs[page];
   const excerpt=s=>{
    const lines=s.raw.split(/\n+|(?<=[.!?])\s+/);
    const line=lines.find(l=>k&&normalize(l).includes(k))||lines[0];
    const start=Math.max(0,normalize(line).indexOf(k)-100);
    return `<div class="compare"><button>${E(val(s.id,'title'))} ↗</button><p class="pairNote">${start?'…':''}${E(line.slice(start,start+360))}${line.length>start+360?'…':''}</p></div>`
   };
   modal.innerHTML=`<button class="x" aria-label="Cerrar" data-lib="close">×</button><small>Conectar ideas · ${page+1} / ${pairs.length}</small><h2>${k?'En común · '+E(a.words.get(k).w.toLowerCase()):'Dos perspectivas'}</h2>${excerpt(a)+excerpt(b)}<p>¿En qué situación aplicarías una idea y descartarías la otra?</p>
   <div class="statHead">${pairs.length>1?'<button class="morePair">Otro par →</button>':''}<button class="primary">Crear repaso</button></div>`;
   modal.querySelectorAll('.compare button').forEach((el,i)=>el.onclick=()=>{modal.close();change(1,i?b.id:a.id)});
   const next=modal.querySelector('.morePair');
   if(next)next.onclick=()=>{page=(page+1)%pairs.length;draw()};
   modal.querySelector('.primary').onclick=()=>{
    modal.close();current=book||a.id;
    const other=current===a.id?b.id:a.id;
    change(3,current);
    question('','¿Cómo se relaciona '+val(current,'title')+' con '+val(other,'title')+(k?' en torno a «'+a.words.get(k).w.toLowerCase()+'»':'')+'?')
   };
   modal.scrollTop=0
  }
  draw()
 }

 const actions={
  cards,compare,summary:id=>change(2,id),plan:id=>change(0,id),import:importBooks,
  attach,
  new:()=>editor(''),edit:()=>editor(current),open:id=>change(val(id,'state')==='Terminado'?2:0,id),
  account:()=>document.querySelector('[data-profile]').click(),
  back:()=>change(0),tab:n=>change(+n,current),close:()=>modal.close(),
  style:mode=>{view=mode;show()},reset:()=>{reset();show()},
  focus:()=>{if(['Archivado','Pendiente','En pausa'].includes(get('state')))put(current,'state','Leyendo');focus(current);save();show()},
  note:()=>note(''),editNote:note,convert:n=>question('','',get('note_'+n)),sumCard:()=>question('',get('question'),get('take')||get('summary')),
  question:()=>question(),editQuestion:n=>question(n),
  delNote:n=>{if(confirm('¿Eliminar este apunte? Las preguntas creadas se conservarán.')){for(const f of ['note','ref','when'])delete data[key(current,f+'_'+n)];save();show()}},
  removeQuestion:n=>{if(confirm('¿Eliminar la pregunta y sus repasos?')){window.retentionPanel?.clear(current,n);for(const f of ['ask','answer','due','step','log'])delete data[key(current,f+'_'+n)];save();show()}},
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
  if(busy)return status('Hay otra sincronización en curso. Abre «Opciones del libro» y pulsa «Comparar avance» al terminar.');
  const progress=ratio(id);
  if(number(val(id,'page'))>number(val(id,'total'))||!number(val(id,'total'))&&progress!==1)return;
  busy=true;
  try{
   const previous=JSON.parse(val(id,'baseline'));
   if(!same({...previous,progress},meta(id)))throw Error();
   if(previous.progress===progress)return status('Avance al día.');
   const updated=await account.write(val(id,'remote'),{progress},previous);
   put(id,'baseline',JSON.stringify(shape(updated)));save();
   status(ratio(id)===updated.progress?'Avance actualizado en LectorApp.':'Queda un cambio. Abre «Opciones del libro» y pulsa «Comparar avance».')
  }catch{status('Compara el avance con «Comparar avance». Tu ficha se conserva.')}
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
  if($('bookPercent'))$('bookPercent').textContent=amount(current);
  const bar=document.querySelector('.spine .meter i');if(bar)bar.style.width=pct(current)+'%';
  if(get('remote')&&['total','page','state'].includes(f))status('Abre «Opciones del libro» y pulsa «Comparar avance» para enviar el avance.');
  save();
  if(f==='state')setTimeout(repaint,0);
 });
 if(typeof createRetention==='function')window.retentionPanel=createRetention({today,at,date,clock,val,put,picture,icon,uid,dialog,modal,entries});
 const routine=typeof readingRoutine==='function'?readingRoutine({today,at,date,clock,icon,ids,val,put,picture,uid,dialog,modal,gradeCard,advance,source}):null;
 if(routine)window.readingDesk=routine;
 const coach=typeof dailyCoach==='function'?dailyCoach({today,date,at,clock,icon,ids:studyIds,val,put,source,entries,pairs:rankedPairs,picture,schedule,gradeCard,uid,repaint}):null;
 return {ids,active,val,picture,dialog,selectBook:id=>{if(ids().includes(id)){focus(id);save()}},render,reset,accountCard,now,schedule,pull,start,coach,routine};
}
