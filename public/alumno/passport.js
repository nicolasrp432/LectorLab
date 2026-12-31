// Read-only projection. Book titles and free text never enter the export model.
function transformationPassport(state,today,filter=''){
 const books=retentionReport(state,today);
 const scope=new Map(books.filter(b=>!filter||b.id===filter).map(b=>[b.id,b]));
 const events=[],day=retentionDay(today);
 const add=(id,date,kind,detail={})=>{
  if(typeof date==='string'&&retentionDay(date)<=day)
   events.push({id,date,kind,title:scope.get(id).title,...detail})
 };
 const notes=new Map();
 for(const k of Object.keys(state)){
  const m=k.match(/^bk_([a-z0-9]{6,40})_when_([a-z0-9]{32})$/);
  if(!m||!scope.has(m[1]))continue;
  const body=state['bk_'+m[1]+'_note_'+m[2]];
  if(typeof body!=='string'||!body.trim()||typeof state[k]!=='string'||!(retentionDay(state[k])<=day))continue;
  notes.set(m[1]+m[2],state[k]);
  add(m[1],state[k],'note',{body})
 }
 for(const {id,explain,apply,cards} of scope.values()){
  const get=k=>String(state['bk_'+id+'_'+k]??'');
  for(const row of explain)if(row.ok)add(id,row.date,'clear',{label:row.label,body:row.body});
  for(const row of apply)if(row.ok)add(id,row.date,'use',{label:row.label,body:row.body});
  for(const card of cards){
   for(const [date,grade] of retentionHistory(get,card.n,today)){
    const age=retentionDay(date)-retentionDay(card.start);
    if(age>=1&&['claro','pass'].includes(grade))add(id,date,'recall',{age,label:card.label,body:get('answer_'+card.n)})
   }
  }
  const w=retentionJSON(get('ideaWeek'));
  if(Array.isArray(w?.refs)&&w.refs.length===7&&w.refs.every(n=>typeof n==='string'&&/^[a-f0-9]{32}$/.test(n))){
   const dates=w.refs.map(n=>notes.get(id+n));
   if(dates.every((d,i)=>d&&(!i||d>dates[i-1]))&&dates[6]===w.day)add(id,w.day,'week')
  }
 }
 for(const r of readingSessions(state,today,[...scope.keys()]).rows)add(r.id,r.day,'read',{ms:r.ms});
 events.sort((a,b)=>a.date.localeCompare(b.date));
 const totals={note:0,clear:0,recall:0,use:0,read:0,week:0};
 for(const e of events)totals[e.kind]++;
 const stamps=[
  ['note','Primera idea','Guarda un apunte con fecha.','pen','Guardé mi primera idea.'],
  ['read','Con foco','Guarda una sesión con el reloj.','timer','Guardé mi primera sesión de lectura.'],
  ['clear','En mis palabras','Registra una explicación clara.','course','Expliqué una idea con mis palabras.'],
  ['recall','Una semana después','Acierta un repaso tras 7 días o más.','repeat','Recordé una idea después de una semana o más.',7],
  ['use','En la práctica','Registra algo que hiciste y su resultado.','check','Puse una idea en práctica y anoté el resultado.'],
  ['week','Siete pasos','Completa «Una idea en 7 días».','date','Completé el reto Una idea en 7 días.'],
  ['recall','A los 30 días','Acierta un repaso tras 30 días o más.','pin','Recordé una idea al menos 30 días después.',30]
 ].map(([kind,name,hint,icon,line,age])=>{
  const first=events.find(e=>e.kind===kind&&(!age||e.age>=age));
  return {kind,name,hint,icon,line,date:first?.date||''}
 });
 return {books,events:events.reverse(),totals,stamps}
}

function passportMonths(events,today,kind,offset){
 const [year,month]=today.split('-').map(Number);
 const months=new Map();
 for(let i=5;i>=0;i--){
  const key=new Date(Date.UTC(year,month-1-i+offset,1)).toISOString().slice(0,7);
  months.set(key,0)
 }
 for(const e of events){
  const key=e.date.slice(0,7);
  if(e.kind===kind&&months.has(key))months.set(key,months.get(key)+1)
 }
 return [...months]
}

// Export only fixed labels, a month and counts. Never export events or user text.
function passportCard(report,index){
 if(index==='duo')return report.sharedCard||null;
 if(index===report.stamps.length&&report.events.length){
  const {use,clear,recall,note,read}=report.totals;
  const line=[[use,'aplicación','aplicaciones'],[recall,'acierto diferido','aciertos diferidos'],[clear,'explicación clara','explicaciones claras'],[note,'apunte','apuntes'],[read,'sesión de lectura','sesiones de lectura']]
   .filter(([n])=>n>0).slice(0,3).map(([n,one,many])=>n+' '+(n===1?one:many)).join('  ·  ');
  return {name:'Mi recorrido',line,month:report.events[0].date.slice(0,7),count:0,balance:true}
 }
 const s=report.stamps[index];
 if(!s?.date)return null;
 return {name:s.name,line:s.line,month:s.date.slice(0,7),count:report.totals.use}
}

function passportArtwork(canvas,card,withCount){
 canvas.width=1080;canvas.height=1350;
 const g=canvas.getContext('2d');
 const grad=g.createLinearGradient(0,0,1080,1350);
 grad.addColorStop(0,'#234f40');grad.addColorStop(.58,'#113428');grad.addColorStop(1,'#0c201c');
 g.fillStyle=grad;g.fillRect(0,0,1080,1350);
 const gold='#ffc08a',paper='#fff6df';
 g.strokeStyle=gold;g.lineWidth=2;g.strokeRect(44,44,992,1262);
 function label(text,y,font,color=paper){
  g.font=font;g.textAlign='center';g.fillStyle=color;g.fillText(text,540,y,900)
 }
 label('LECTORLAB   /   PASAPORTE',145,'bold 34px sans-serif',gold);
 g.save();g.translate(540,422);
 for(const r of [176,187,209]){
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()
 }
 for(let i=0;i<60;i++){
  g.rotate(Math.PI/30);g.fillStyle=gold;g.fillRect(-2,-204,4,i%5?7:15)
 }
 if(card.shared){
  g.lineWidth=7;g.strokeStyle=gold;
  g.beginPath();g.moveTo(-113,-67);g.quadraticCurveTo(-51,-88,0,-52);g.quadraticCurveTo(51,-88,113,-67);
  g.lineTo(113,64);g.quadraticCurveTo(51,46,0,81);g.quadraticCurveTo(-51,46,-113,64);g.closePath();g.stroke();
  g.beginPath();g.moveTo(0,-52);g.lineTo(0,81);g.stroke();
  for(const sign of [-1,1])for(const offset of [-30,1,32]){
   g.beginPath();g.moveTo(24*sign,offset);g.quadraticCurveTo(52*sign,offset-15,87*sign,offset-9);g.stroke()
  }
  g.beginPath();g.moveTo(0,-151);g.lineTo(9,-121);g.lineTo(37,-113);g.lineTo(9,-105);g.lineTo(0,-76);g.lineTo(-9,-105);g.lineTo(-37,-113);g.lineTo(-9,-121);g.closePath();g.fill();
 }else{
 for(let i=0;i<8;i++){
  g.beginPath();g.moveTo(-28,0);g.lineTo(0,i%2?-87:-148);g.lineTo(28,0);g.closePath();g.stroke();
  g.beginPath();g.moveTo(-28,0);g.lineTo(0,i%2?-87:-148);g.lineTo(0,0);g.fill();g.rotate(Math.PI/4)
 }
 g.beginPath();g.arc(0,0,16,0,Math.PI*2);g.fillStyle=paper;g.fill();
 }
 g.restore();
 const month=new Date(card.month+'-01T12:00:00Z').toLocaleDateString('es-ES',{month:'long',year:'numeric',timeZone:'UTC'});
 label((card.balance?'HASTA ':'')+month.toUpperCase(),714,'bold 32px sans-serif',gold);
 label(card.name,843,'italic 94px Georgia, serif');
 const words=card.line.split(' ');let line='',y=936;
 if(card.balance){
  for(const item of card.line.split('  ·  ')){label(item,y,'48px sans-serif');y+=72}
  words.length=0
 }
 g.font='44px sans-serif';
 for(const word of words){
  if(g.measureText(line+' '+word).width>840){label(line,y,'44px sans-serif');line='';y+=58}
  line=(line+' '+word).trim()
 }
 label(line,y,'44px sans-serif');
 if(withCount)label(card.count+(card.count===1?' aplicación registrada':' aplicaciones registradas'),1110,'bold 38px sans-serif',gold);
 label('lectorlab.space',1234,'36px sans-serif',paper)
}

function createPassport({today,icon,repaint,visit}){
 const dlg=document.createElement('dialog');
 dlg.id='tpDesk';dlg.setAttribute('aria-labelledby','tpTitle');document.body.append(dlg);
 const q=s=>dlg.querySelector(s);
 const keys={use:'Aplicaciones',recall:'Aciertos diferidos',clear:'Explicaciones claras',note:'Apuntes',read:'Sesiones de lectura',week:'Retos de 7 días'};
 const stampDate=d=>new Date(d+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'});
 const monthName=key=>new Date(key+'-01T12:00:00').toLocaleDateString('es-ES',{month:'short'});
 const options=(items,selected)=>items.map(([v,label])=>`<option value="${v}" ${selected===v?'selected':''}>${E(label)}</option>`).join('');
 const seal=`<svg class="tpSeal" viewBox="-110 -110 220 220" aria-hidden="true" fill="none" stroke="currentColor">
  <circle r="105"/><circle r="94" stroke-width="8" stroke-dasharray="1 3.92"/><circle r="85"/>
  ${Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45})"><path d="M-11 0 0 -${i%2?42:73} 11 0"/><path fill="currentColor" d="M0 0V-${i%2?42:73}L11 0Z"/></g>`).join('')}<circle r="7" fill="#163a31"/></svg>`;
 let report,filter='',metric='',offset=0,limit=4,stamp=-1,position=0,training='',shareFile=null;
 let current=0;
 function trigger(menu=false){
  return `<button type="button" class="${menu?'':'tpLaunch'}" data-passport>${icon('pin')} ${menu?'Mi pasaporte':'Pasaporte de transformación'} <span>→</span></button>`
 }
 let pair=null;
 function shared(){
  if(!window.duoDesk)return '';
  const win=pair?.win;
  return `<button type="button" class="duoBanner" ${win?'data-tp="pair" data-index="duo"':'data-duo="open"'}>${window.duoDesk.seal}<span><b>${win?'A dos voces':'Reto entre amigos'}</b><span>${win?'Sello compartido · '+stampDate(win.date):pair?.stage==='active'?'Tú '+pair.steps+'/7 · '+E(pair.name)+' '+pair.other+'/7':pair?.stage==='waiting'?'Esperando a tu amigo':'Descubre el sello compartido'}</span></span>${icon('arrow',17)}</button>`
 }
 function open(id='',prize=null){
  pair=prize?{win:prize}:null;
  filter=id;offset=0;limit=4;metric='';stamp=-1;training='';position=0;
  refresh();dlg.showModal();dlg.scrollTop=0;
  const account=window.lectorAccount,session=++current;
  if(prize)preview('duo');
  if(window.duoDesk&&!prize)window.duoDesk.load().then(p=>{
   if(current!==session||!dlg.open||!p)return;
   pair=p;
   if(p.win)report.sharedCard={...p.win.card,shared:true};
   const node=q('.tpPair');if(node)node.innerHTML=shared()
  }).catch(()=>{});
  if(!account?.uid||!account.stats)return;
  Promise.resolve().then(()=>account.stats()).then(({times})=>{
   if(current!==session||!dlg.open||!Array.isArray(times))return;
   const start=new Date(today()+'T00:00:00');start.setDate(start.getDate()-29);
   const count=times.filter(t=>Number.isFinite(t)&&t>=+start&&t<=Date.now()).length;
   training='LectorApp · '+count+(count===1?' ejercicio':' ejercicios')+' en los últimos 30 días';
   const node=q('.tpTraining');if(node&&!filter)node.textContent=training
  }).catch(()=>{})
 }
 function refresh(){
  report=transformationPassport(data,today(),filter);
  if(filter&&!report.books.some(b=>b.id===filter)){filter='';report=transformationPassport(data,today())}
  if(pair?.win)report.sharedCard={...pair.win.card,shared:true};
  metric=Object.keys(keys).find(k=>report.totals[k])||'use';
  draw()
 }
 function toolbar(title,preview=false){
  return `<div class="tpTools">${preview?'<button data-tp="back" aria-label="Volver al pasaporte">←</button>':''}<h2 id="tpTitle">${title}</h2><button aria-label="Cerrar pasaporte" data-tp="close">×</button></div>`
 }
 function chart(){
  const months=passportMonths(report.events,today(),metric,offset);
  const max=Math.max(1,...months.map(m=>m[1]));
  const start=months[0][0],end=months.at(-1)[0];
  const stamp=key=>monthName(key)+' '+key.slice(0,4);
  return `<div class="tpRow"><h3>Evolución</h3><select aria-label="Medida de evolución" id="tpMetric">${options(Object.entries({use:'Aplicaciones',recall:'Aciertos',clear:'Explicaciones',note:'Apuntes',read:'Sesiones',week:'Retos'}),metric)}</select></div>
   <div class="tpBars" role="list" aria-label="${keys[metric]} por mes">
   ${months.map(([key,n])=>`<div role="listitem" aria-label="${stamp(key)}, ${n}"><b>${n}</b><i style="height:${n?Math.max(6,Math.round(n/max*74)):2}px"></i>${monthName(key)}</div>`).join('')}
   </div><div class="tpRow tpPeriod"><button data-tp="prev" aria-label="Seis meses anteriores" ${report.events.some(e=>e.date.slice(0,7)<start)?'':'disabled'}>←</button>
    <span aria-live="polite">${stamp(start)} – ${stamp(end)}</span>
    <button data-tp="next" aria-label="Seis meses siguientes" ${offset>=0?'disabled':''}>→</button></div>`
 }
 function journal(){
  const rows=report.events.filter(e=>e.kind===metric);
  return `<div class="tpRow"><h3>${keys[metric]} · ${rows.length}</h3><small>Privado</small></div>
  ${rows.slice(0,limit).map(r=>{
   const note=r.kind==='recall'?' · Tras '+r.age+(r.age===1?' día':' días'):r.ms?' · '+(r.ms<60000?'<1':Math.round(r.ms/60000))+' min':'';
   const heading=`<small>${stampDate(r.date)}${note}</small><b>${E(r.title)}</b>`;
   return r.body||r.label?`<details><summary>${heading}</summary>${r.label?'<strong>'+E(String(r.label))+'</strong>':''}<p>${E(r.body||'')}</p></details>`:`<div class="tpEntry">${heading}</div>`
  }).join('')||'<p>'+({use:'¿Qué probaste y qué pasó? Guarda el resultado para volver a él.',recall:'Los aciertos cuentan a partir del día siguiente.',clear:'Aquí verás las ideas que explicaste con claridad.',read:'Guarda una sesión con el reloj para verla aquí.',note:'Guarda una idea en la ficha de tu libro.',week:'Desde Hoy puedes iniciar «Una idea en 7 días».'})[metric]+'</p>'}
  ${rows.length>limit?'<button class="tpFull" data-tp="more">Ver más</button>':''}`
 }
 function draw(focus){
  const pos=dlg.scrollTop;
  const {books,totals,stamps}=report,earned=stamps.filter(s=>s.date);
  const book=books.find(b=>b.id===filter)||books.find(b=>b.id===data.focusBook)||books[0];
  const next=stamps.find(s=>!s.date);
  dlg.innerHTML=toolbar('Pasaporte de transformación')+`<div class="tpPad">
   <div class="tpCover">${seal}<div class="tpKicker">LectorLab &nbsp; / &nbsp; ${earned.length} de ${stamps.length} sellos individuales</div>
    <div class="tpHero">Mi recorrido</div>
    <select aria-label="Filtrar por libro" id="tpBook">${options([['','Todos mis libros'],...books.map(b=>[b.id,b.title])],filter)}</select>
    <div class="tpStats">${['clear','recall','use'].map((k,i)=>`<button data-tp="metric" data-type="${k}" aria-pressed="${metric===k}"><b>${totals[k]}</b>${['Explicaciones claras','Aciertos diferidos','Aplicaciones'][i]}</button>`).join('')}</div>
   </div>
   <div class="tpTraining">${filter?'':training}</div>
   <div class="tpGrid"><div>
    <div class="tpPanel">${chart()}</div>
    <div class="tpPanel tpLog">${journal()}</div>
   </div><div>
    <div class="tpPanel"><div class="tpRow"><h3>Mis sellos</h3>${report.events.length?'<button class="tpPrimary" data-tp="share">Compartir logro</button>':''}</div>
     <div class="tpStamps">${stamps.map((s,i)=>`<button data-tp="stamp" data-index="${i}" aria-label="${s.name} · ${s.date?stampDate(s.date)+'. Ver tarjeta':s.hint}" aria-disabled="${!s.date}" ${s.date?'':'disabled'}><span>${icon(s.icon,23)}</span>${s.name}</button>`).join('')}</div>
     <div class="tpPair">${shared()}</div>
     ${next?`<p><b>Siguiente sello · ${next.name}</b><br>${next.hint}</p>`:'<p>Has reunido todos los sellos de este recorrido.</p>'}
     <details><summary>Cómo se consiguen</summary>${stamps.map(s=>`<p><b>${s.name}</b> · ${s.date?stampDate(s.date):s.hint}</p>`).join('')}<p>Los totales incluyen registros con fecha de libros sin archivar. Cada acierto corresponde a una tarjeta y un día de repaso posterior al inicio.</p></details>
    </div>
    <div class="tpPanel">${book?`<small>${E(book.title)}</small><button class="tpPrimary tpFull" data-tp="use" data-id="${book.id}">Registrar una aplicación</button>`:'<button class="tpPrimary tpFull" data-tp="library">Añadir mi primer libro</button>'}</div>
   </div></div></div>`;
  if(focus)q(focus)?.focus({preventScroll:true});
  dlg.scrollTop=pos
 }

 function preview(index){
  const card=passportCard(report,index);if(!card)return;
  if(stamp<0)position=dlg.scrollTop;
  stamp=index;
  dlg.innerHTML=toolbar('Vista previa',true)+`<div class="tpPad tpPreview">
   <canvas role="img" aria-label="${card.name}. ${card.line}"></canvas>
   <div><h3>Tu tarjeta</h3>
   <select id="tpStamp" aria-label="Logro para compartir">${options([...(report.sharedCard?[['duo','A dos voces · Compartido']]:[]),...(report.events.length?[[report.stamps.length,'Mi recorrido · Balance']]:[]),...report.stamps.map((s,i)=>[i,s.name]).filter(([i])=>report.stamps[i].date)],index)}</select>
   <p>La imagen no incluye tu nombre, libros ni respuestas.</p>
   ${card.count?'<label><input id="tpCount" type="checkbox"> Mostrar número de aplicaciones</label>':''}
   ${window.clubDesk?.reviewAward?'<button class="tpPrimary tpFull" data-tp="club">Vista previa en el Club</button>':''}
   <button class="tpPrimary tpFull" data-tp="send" hidden>Compartir imagen</button>
   <a class="tpFull" download="LectorLab-pasaporte.png">Descargar PNG</a>
   <button class="tpFull" data-tp="copy">Copiar texto</button>
   <textarea aria-label="Texto del logro" rows="4" readonly hidden></textarea>
   <p role="status"></p></div></div>`;
  renderCard(card);q('#tpStamp').focus({preventScroll:true});dlg.scrollTop=0
 }
 function renderCard(card){
  const canvas=q('canvas'),withCount=!!q('#tpCount')?.checked;
  passportArtwork(canvas,card,withCount);
  canvas.setAttribute('aria-label',card.name+' · '+card.month+'. '+card.line+(withCount?' Aplicaciones registradas: '+card.count:''));
  q('textarea').value=canvas.getAttribute('aria-label')+' · LectorLab · https://lectorlab.space/';
  q('[role=status]').textContent='';
  const a=q('a'),send=q('[data-tp=send]');
  shareFile=null;send.hidden=true;
  const png=canvas.toDataURL('image/png');a.href=png;
  if(!navigator.share||!navigator.canShare||!window.File)return;
  canvas.toBlob(blob=>{
   if(!blob||q('canvas')!==canvas||a.href!==png)return;
   try{
    const file=new File([blob],a.download,{type:'image/png'});
    if(navigator.canShare({files:[file]})){shareFile=file;send.hidden=false}
   }catch{}
  },'image/png')
 }
 dlg.addEventListener('change',e=>{
  if(e.target.id==='tpStamp')preview(e.target.value==='duo'?'duo':+e.target.value);
  if(e.target.id==='tpCount')renderCard(passportCard(report,stamp));
  if(e.target.id==='tpBook'){filter=e.target.value;offset=0;limit=4;refresh();q('#tpBook').focus();dlg.scrollTop=0}
  if(e.target.id==='tpMetric'){metric=e.target.value;limit=4;draw('#tpMetric')}
 });
 dlg.addEventListener('close',()=>{if(!dlg.open){current++;shareFile=null;report=null;dlg.replaceChildren()}});
 dlg.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-tp]');if(!b)return;
  const {tp,type,index,id}=b.dataset;
  if(tp==='close')return dlg.close();
  if(tp==='back'){
   shareFile=null;const focus=stamp===report.stamps.length?'[data-tp=share]':'[data-index="'+stamp+'"]';stamp=-1;draw(focus);dlg.scrollTop=position;return
  }
  if(tp==='pair')return preview('duo');
  if(tp==='stamp')return preview(+index);
  if(tp==='share')return preview(report.stamps.reduce((best,s,i)=>s.date>(report.stamps[best]?.date||'')?i:best,-1));
  if(tp==='club'){
   if(window.clubDesk.busy){q('[role=status]').textContent='Espera a que se actualice el Club.';return}
   const card=passportCard(report,stamp),showCount=!!q('#tpCount')?.checked;
   const expected={name:card.name,line:card.line,month:card.month};
   if(showCount&&card.count)expected.count=card.count;
   dlg.close();window.clubDesk.reviewAward({index:stamp,filter,day:today(),showCount,expected});return
  }
  if(tp==='send'){
   if(!shareFile)return;
   const node=q('[role=status]');
   try{await navigator.share({files:[shareFile]})}
   catch(err){if(err.name!=='AbortError')node.textContent='Descarga la imagen y compártela desde tu dispositivo.'}
   return
  }
  if(tp==='copy'){
   const t=q('textarea'),node=q('[role=status]');
   try{await navigator.clipboard.writeText(t.value);node.textContent='Texto copiado.'}
   catch{t.hidden=false;t.focus();t.select();node.textContent='Copia el texto seleccionado.'}
   return
  }
  if(tp==='library'){dlg.close();visit('library');return}
  if(tp==='use'){
   if(!guard())return;
   if(!data['bk_'+id+'_title']||data['bk_'+id+'_state']==='Archivado'){refresh();return}
   dlg.close();
   window.retentionPanel.apply(id,0,'',()=>{repaint();open(id)});
   return
  }
  if(tp==='more')limit+=5;
  if(tp==='prev'||tp==='next')offset+=tp==='prev'?-6:6;
  if(tp==='metric'){metric=type;limit=4}
  draw(type?'[data-type="'+type+'"]':'[data-tp="'+tp+'"]')
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-passport]');if(!b)return;
  b.closest('dialog')?.close();open(b.dataset.passport)
 });
 return {open,trigger}
}
