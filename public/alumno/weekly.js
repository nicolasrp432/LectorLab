// Read-only weekly view over existing, dated evidence. No generated inferences.
function learningWeek(state,today,offset=0,filter=''){
 const calendar=habitModel(state,today);
 const start=habitDate(readingWeek(calendar).days[0].day,Math.min(0,offset)*7);
 const end=habitDate(start,6);
 const within=d=>d>=start&&d<=end&&d<=today&&!!habitDate(d);
 const books=retentionReport(state,today);
 const scope=books.filter(b=>!filter||b.id===filter);
 const rows={explain:[],recall:[],apply:[]},notes=[],byDay=new Map(),activity=new Map();
 function touch(id,d){
  if(d>(activity.get(id)||''))activity.set(id,d)
 }
 for(const [d,items] of calendar.rows){
  if(!within(d))continue;
  for(const item of items)if(!filter||item.id===filter){
   byDay.set(d,(byDay.get(d)||0)+item.ms);touch(item.id,d)
  }
 }
 for(const b of scope){
  const read=k=>String(state['bk_'+b.id+'_'+k]??'');
  function add(key,row){
   rows[key].push({...row,id:b.id,title:b.title});touch(b.id,row.date)
  }
  for(const item of b.apply)if(within(item.date))add('apply',item);
  // One explanation per question, using the most recent assessment in this week.
  const seen=new Set();
  for(const row of b.explain.filter(r=>within(r.date)).sort((a,b)=>b.date.localeCompare(a.date))){
   const key=row.origin||row.n;
   if(seen.has(key))continue;
   seen.add(key);add('explain',row)
  }
  for(const card of b.cards){
   const history=retentionHistory(read,card.n,today);
   const item=history.filter(([d])=>within(d)&&d>card.start).at(-1);
   if(!item)continue;
   const [date,level]=item;
   add('recall',{date,level,n:card.n,label:card.label,body:read('answer_'+card.n),
    age:retentionDay(date)-retentionDay(card.start),ai:!['pass','again'].includes(level),ok:level==='pass'||level==='claro'})
  }
 }
 const ids=new Map(scope.map(b=>[b.id,b]));
 for(const k of Object.keys(state)){
  const m=k.match(/^bk_([a-z0-9]{6,40})_when_([a-z0-9]{32})$/);
  if(!m||!ids.has(m[1])||!within(state[k]))continue;
  const id=m[1],body=String(state['bk_'+id+'_note_'+m[2]]||'').trim();
  if(body){notes.push({id,date:state[k],title:ids.get(id).title,body});touch(id,state[k])}
 }
 const totals={};
 for(const [key,list] of Object.entries(rows)){
  list.sort((a,b)=>b.date.localeCompare(a.date));
  totals[key]=list.filter(r=>r.ok).length
 }
 notes.sort((a,b)=>b.date.localeCompare(a.date));
 const order=[...activity].sort((a,b)=>b[1].localeCompare(a[1]));
 const focus=ids.get(filter)||ids.get(order.find(([id])=>ids.has(id))?.[0])||ids.get(state.focusBook)||scope[0];
 const due=scope.flatMap(b=>b.cards).filter(c=>c.due&&c.due<=today)
  .sort((a,b)=>a.due.localeCompare(b.due))[0];
 return {books,rows,totals,notes,focus,due,start,end,days:byDay.size,ms:[...byDay.values()].reduce((a,b)=>a+b,0)}
}

function weeklyRecap({today,date,icon,repaint}){
 const dlg=document.createElement('dialog');
 dlg.id='learningWeek';dlg.setAttribute('aria-labelledby','lwTitle');document.body.append(dlg);
 const names={explain:'Aprendí',recall:'Recordé',apply:'Apliqué'};
 function insight(list,extra){
  const hits=list.filter(r=>r.ok),n=hits.length;
  if(!n)return metric==='apply'?'Ya identificaste qué te frenó. ¿Qué cambiarías?':
    metric==='recall'?'Estas preguntas merecen otro intento.':'Prueba a contarlo con un ejemplo distinto.';
  if(metric==='recall'){
   const age=hits.reduce((max,r)=>Math.max(max,r.age),0);
   return 'Recuperaste una idea '+(age===1?'al día siguiente':age+' días después')+'.'+(extra?' Quedan '+extra+' para reforzar.':'')
  }
  if(metric==='explain')return 'Explicaste '+(n===1?'una idea':n+' ideas')+' con tus palabras.'+(extra?' Puedes afinar '+extra+' más.':'');
  return n===1?'Llevaste una idea del libro a la práctica.':'Pusiste en práctica '+n+' acciones de tus lecturas.'
 }
 const statuses={pass:'Recordado',claro:'Claro',yes:'Hecho',part:'En parte',no:'Sin realizar',again:'Para repasar',reforzar:'Para repasar',parcial:'Falta un matiz'};
 const stamp=d=>date(d).toLocaleDateString('es-ES',{day:'numeric',month:'short'});
 const abbr=(s,n)=>String(s).length>n?String(s).slice(0,n-1)+'…':String(s);
 let offset=0,filter='',metric='',report,limit=4;
 const trigger=()=>'<button class="lwOpen" type="button" data-week-open aria-haspopup="dialog">'+icon('progress',16)+'Resumen semanal'+icon('arrow',15)+'</button>';
 function entry(r){
  const lead=String(r.label||r.body);
  const result=r.level&&metric==='apply';
  const content=r.label&&r.body?r.body:lead.length>130?lead:'';
  const meta=[stamp(r.date),r.age?'Día '+r.age:'',r.ai?'Tutor':'',statuses[r.level]].filter(Boolean).join(' · ');
  const info=result&&content.length<=125?'<p>'+E(content)+'</p>':content?'<details><summary>'+(r.age?'Ver referencia':result?'Ver resultado':r.label?'Ver respuesta':'Leer apunte')+'</summary><p>'+E(content)+'</p></details>':'';
  return '<div class="lwItem"><div><strong>'+E(r.title)+'</strong><span>'+E(meta)+'</span></div><b>'+E(abbr(lead,130))+'</b>'+info+'</div>'
 }
 function next(){
  const {due,rows,books}=report;
  const item=rows[metric].find(r=>r.ok)||rows[metric][0]||(metric==='explain'&&report.notes[0]);
  const focus=books.find(b=>b.id===item?.id)||report.focus;
  if(!focus)return '<button class="lwNext" data-lib="new">Añadir mi primer libro '+icon('arrow')+'</button>';
  const id=focus.id,mark=nextRead(data,id);
  const action=(attrs,label,book=focus.title)=>'<button class="lwNext" '+attrs+'><span>'+label+'<small>'+E(abbr(book,48))+'</small></span>'+icon('arrow')+'</button>';
  if(metric==='recall'&&due)return action('data-lib="try" data-id="'+due.id+':'+due.n+'"','Repasar sin mirar',data['bk_'+due.id+'_title']);
  if(metric==='apply'&&(!report.totals.apply||focus.plans.length))return action('data-lw="record-use" data-book="'+id+'"',focus.plans.length?'Revisar mi reto':'Registrar una acción');
  if(metric==='explain'&&!report.totals.explain&&(report.notes.length||report.days||focus.cards.length||report.rows.explain.length))return action('data-lw="record-idea" data-book="'+id+'"','Explicar una idea');
  const prompt=metric==='apply'?'¿Qué haría distinto al volver a probar esta idea?':metric==='recall'?'¿Qué ejemplo nuevo se me ocurre para esta idea?':'¿Dónde puedo probar lo que aprendí?';
  const cue=item?.ok?abbr(prompt+' · '+item.label,160):'';
  return action('data-habit="mark" data-book="'+id+'" data-cue="'+E(cue)+'"',mark?'Mi próxima lectura · '+stamp(mark.day):'Preparar mi próxima lectura')
 }
 function draw(focusSelector){
  const now=today();
  report=learningWeek(data,now,offset,filter);
  if(filter&&!report.focus){filter='';report=learningWeek(data,now,offset)}
  const {start,end,rows,totals,notes,ms,days,books}=report;
  if(!metric)metric=['apply','recall','explain'].find(k=>totals[k])||['explain','recall','apply'].find(k=>rows[k].length)||'explain';
  const mins=ms&&ms<60000?'&lt;1':Math.floor(ms/60000);
  const list=rows[metric],extra=list.length-totals[metric];
  const active=window.readingDesk?.activeSession();
  const pending=!offset&&active?.reading&&(!filter||active.id===filter)?
   '<button class="rlPending" data-routine="open" data-value="'+active.id+'">'+icon('timer',17)+readingDuration(active.reading)+' sin guardar · Ir al reloj</button>':'';
  const range=stamp(start)+(start.slice(0,4)===end.slice(0,4)?'':' '+start.slice(0,4))+' – '+stamp(end)+' '+end.slice(0,4);
  const title=offset===0?'Esta semana':offset===-1?'Semana pasada':'Tu semana';
  const evidence=list.filter(r=>r.ok).concat(list.filter(r=>!r.ok));
  const help=metric==='explain'?'Cuando puedas explicar una idea, guárdala con un ejemplo.':metric==='recall'?'Vuelve otro día a responder una pregunta sin mirar.':'Prueba una idea del libro y registra qué pasó.';
  dlg.innerHTML='<header><div class="lwTop"><h2 id="lwTitle">Resumen semanal</h2><button aria-label="Cerrar resumen" data-lw="close">×</button></div>'+
   '<div class="lwDate"><button data-lw="prev" aria-label="Semana anterior" '+(offset<=-52?'disabled':'')+'>'+icon('arrow')+'</button><div aria-live="polite"><b>'+title+'</b><span>'+range+'</span></div><button data-lw="next" aria-label="Semana siguiente" '+(!offset?'disabled':'')+'>'+icon('arrow')+'</button></div>'+
   '<div class="lwTime">'+icon('timer',16)+mins+' min de lectura · '+days+(days===1?' día':' días')+'</div></header>'+
   '<div class="lwBody">'+pending+(books.length>1?'<select aria-label="Libro del resumen"><option value="">Todos los libros</option>'+books.map(b=>'<option value="'+b.id+'" '+(b.id===filter?'selected':'')+'>'+E(b.title)+'</option>').join('')+'</select>':'')+
   '<div class="lwStats" role="group" aria-label="Ver resultados">'+Object.keys(names).map(k=>'<button data-lw="'+k+'" aria-pressed="'+(k===metric)+'"><b>'+totals[k]+'</b>'+names[k]+'</button>').join('')+'</div>'+
   '<div class="lwList"><p role="status">'+(list.length?insight(list,extra):help)+'</p>'+
   evidence.slice(0,limit).map(entry).join('')+(evidence.length>limit?'<button data-lw="more">Ver más</button>':'')+
   (metric==='explain'&&notes.length?'<details class="lwNotes"><summary>Mis apuntes · '+notes.length+'</summary>'+notes.slice(0,limit).map(entry).join('')+(notes.length>limit?'<button data-lw="notes">Más apuntes</button>':'')+'</details>':'')+
   '</div><details class="lwInfo"><summary>Cómo se cuenta</summary><p>Usamos tus evaluaciones y las del tutor en libros activos. Cada pregunta cuenta una vez por semana según su última evaluación. Para recordar, tomamos el primer intento del último día de repaso, después de la fecha inicial. Solo sumamos acciones realizadas. Los minutos incluyen lecturas archivadas al ver todos los libros.</p></details></div>'+
   '<footer>'+next()+'</footer>';
  if(focusSelector){
   const el=dlg.querySelector(focusSelector+':not(:disabled)')||dlg.querySelector('[data-lw="close"]');
   el?.focus({preventScroll:true})
  }
 }
 function show(){
  draw();dlg.showModal();dlg.scrollTop=0
 }
 document.addEventListener('click',e=>{
  if(!e.target.closest('[data-week-open]')||!guard())return;
  offset=0;metric=filter='';limit=4;show()
 });
 dlg.addEventListener('change',e=>{
  if(e.target.matches('select')){filter=e.target.value;limit=4;metric='';draw('select')}
 });
 dlg.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const act=btn.dataset.lw;
  if(!act||act==='close'){dlg.close();return}
  if(act==='record-use'||act==='record-idea'){
   if(!guard())return;
   const id=btn.dataset.book;dlg.close();
   if(!data['bk_'+id+'_title']||data['bk_'+id+'_state']==='Archivado')return;
   const saved=()=>{repaint();offset=0;limit=4;show()};
   if(act==='record-use')window.retentionPanel.apply(id,0,'',saved);
   else window.retentionPanel.explain(id,'',null,saved);
   return
  }
  if(act==='more'||act==='notes')limit+=5;
  else{
   limit=4;
   if(act==='prev'||act==='next'){offset+=act==='prev'?-1:1;metric=''}
   else metric=act
  }
  const pos=act==='more'||act==='notes'?dlg.scrollTop:0;
  draw('[data-lw="'+act+'"]');
  if(act==='notes')dlg.querySelector('.lwNotes').open=true;
  dlg.scrollTop=pos
 });
 return {trigger}
}
