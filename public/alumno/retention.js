// Calendar days, independent of DST. Reading progress and deadlines are never scores.
const retentionBands=[1,3,7,30,90];
function retentionDay(s){
 if(!/^\d{4}-\d\d-\d\d$/.test(s))return NaN;
 const t=Date.parse(s+'T00:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t/86400000:NaN
}
function retentionJSON(s){try{return JSON.parse(s)}catch{return null}}
function retentionHistory(get,n,today){
 const valid=d=>retentionDay(d)<=retentionDay(today);
 const first=new Map();
 function add(d,v){
  if(valid(d)&&!first.has(d)&&['pass','again','claro','parcial','reforzar'].includes(v))first.set(d,v)
 }
 const saved=retentionJSON(get('ret_'+n));
 if(Array.isArray(saved)){
  for(const item of saved)if(Array.isArray(item))add(...item)
 }else{
  const grades=new Map([['Recordado','pass'],['Practicar mañana','again'],['Tutor · Idea clara','claro'],['Tutor · Falta un matiz','parcial'],['Tutor · Reforzar','reforzar']]);
  for(const line of get('log_'+n).split('\n')){
   const m=line.match(/^(\d{4}-\d\d-\d\d) · (Recordado|Practicar mañana|Tutor · (?:Idea clara|Falta un matiz|Reforzar)) · /);
   if(m)add(m[1],grades.get(m[2]))
  }
 }
 return [...first].sort(([a],[b])=>a.localeCompare(b))
}
function retentionReport(state,today){
 const groups=new Map(),day=retentionDay(today);
 for(const key of Object.keys(state)){
  const m=key.match(/^bk_([a-z0-9]{6,40})_(.+)$/);
  if(!m)continue;
  if(!groups.has(m[1]))groups.set(m[1],new Map());
  groups.get(m[1]).set(m[2],String(state[key]??''))
 }
 const result=[];
 const valid=d=>retentionDay(d)<=day;
 const text=v=>typeof v==='string'&&v.trim();
 for(const [id,fields] of groups){
  const get=f=>fields.get(f)||'';
  if(!text(get('title'))||get('state')==='Archivado')continue;
  const book={id,title:get('title'),author:get('author'),explain:[],recall:[],apply:[],plans:[],cards:[]};
  const action=get('action').trim(),outcome=get('result').trim();
  // Checklists imported from Notion stay intact, even when individual items are confirmed.
  const tasks=action.split('\n').flatMap(line=>line.match(/^\s*(?:[-*•]\s*)?(?:\[[ xX]\]|☐|☑)\s*(.+)$/)?.[1]?.trim()||[]).filter(Boolean);
  if(tasks.length){
   for(const label of new Set(tasks))book.plans.push({key:'item',action:label,outcome:''})
  }else if(action||outcome)book.plans.push({key:'book',action,outcome});
  for(const [field,value] of fields){
   if(/^challenge_[a-z0-9]{32}$/.test(field)&&text(value))book.plans.push({key:field,action:value,outcome:''});
   const card=field.match(/^ask_([a-z0-9]{32})$/);
   if(card&&text(value)){
    const n=card[1],history=retentionHistory(get,n,today);
    const start=valid(get('base_'+n))?get('base_'+n):history[0]?.[0];
    const due=get('due_'+n);
    book.cards.push({id,n,label:value,start,due:Number.isFinite(retentionDay(due))?due:''});
    const seen=new Set();
    for(const [date,level] of history){
     const age=retentionDay(date)-retentionDay(start);
     const band=retentionBands.filter(b=>age>=b).at(-1);
     if(!band||seen.has(band))continue;
     seen.add(band);
     book.recall.push({label:value,date,age,band,ok:['pass','claro'].includes(level),ai:!['pass','again'].includes(level),level})
    }
   }
   const check=field.match(/^explain_([a-z0-9]{32})_(\d{4})(\d\d)(\d\d)$/);
   if(check){
    const row=retentionJSON(value),date=check.slice(2).join('-'),label=get('ask_'+check[1]);
    if(label&&valid(date)&&text(row?.answer)&&['claro','parcial','reforzar'].includes(row.level))
     book.explain.push({date,label,n:check[1],origin:row.origin,level:row.level,body:row.answer,ok:row.level==='claro',ai:false})
   }
   const coach=field.match(/^coach(\d{4})(\d\d)(\d\d)_(ai1|done)$/);
   if(coach){
    const date=coach.slice(1,4).join('-'),key=field.split('_')[0],read=k=>get(key+'_'+k);
    if(!valid(date))continue;
    if(coach[4]==='ai1'){
     const row=retentionJSON(value);
     if(!row?.aided&&text(row?.answer)&&row.answer===read('bridge').replace(/\s+/g,' ').trim()&&['claro','parcial','reforzar'].includes(row.level))
      book.explain.push({date,origin:key,reference:typeof row.reference==='string'?row.reference:'',label:row.practice||row.question||'Conexión de ideas',level:row.level,body:row.answer,ok:row.level==='claro',ai:true})
    }else if(value&&read('trial').trim()){
     const plan={key,action:read('trial').trim(),outcome:read('outcome').trim()};
     if(plan.outcome&&['yes','part','no'].includes(read('used'))&&valid(read('usedOn')))
      book.apply.push({date:read('usedOn'),label:plan.action,body:plan.outcome,level:read('used'),ok:read('used')==='yes'});
     else book.plans.push(plan)
    }
   }
   if(/^use_[a-z0-9]{32}$/.test(field)){
    const row=retentionJSON(value);
    if(valid(row?.date)&&text(row?.action)&&text(row?.outcome)&&['yes','part','no'].includes(row.level)){
     book.apply.push({date:row.date,label:row.action,body:row.outcome,level:row.level,ok:row.level==='yes'});
     if(row.item)book.plans=book.plans.filter(p=>p.key!=='item'||p.action!==row.action);
     if(row.fromBook&&action===row.action&&outcome===row.outcome)book.plans=book.plans.filter(p=>p.key!=='book')
    }
   }
  }
  result.push(book)
 }
 return result.sort((a,b)=>a.title.localeCompare(b.title,'es'))
}

function createRetention({val,put,today,at,clock,date,picture,icon,uid,dialog,modal,entries}){
 let selected='',overall=false,metric='';
 const measures={explain:'Comprensión',recall:'Recuerdo',apply:'Aplicación'};
 const sources={yes:'Lo hice',part:'En parte',no:'No lo hice',pass:'Recordado',again:'Practicar',claro:'Claro',parcial:'Parcial',reforzar:'Reforzar'};
 const captions={explain:'explicaciones claras',recall:'aciertos diferidos',apply:'acciones realizadas'};
 const glyph={explain:'course',recall:'repeat',apply:'check'};
 const count=a=>a.filter(r=>r.ok).length;
 const rate=a=>a.length?Math.round(count(a)*100/a.length)+'%':'—';
 const stamp=d=>clock(date(d));
 const button=(act,html,cl='',key='')=>`<button type="button" class="${cl}" data-ret="${act}" data-ref="${E(key)}">${html}</button>`;
 const compact=s=>s.length>95?s.slice(0,92)+'…':s;
 const switcher=()=>`<div class="retSwitch"><button data-ret="books" aria-pressed="${!overall}">Por libro</button><button data-ret="general" aria-pressed="${overall}">Academia y LectorApp</button></div><div id="perBook" ${overall?'hidden':''}></div>`;
 function record(id,n,grade){
  const get=f=>val(id,f),d=today(),history=retentionHistory(get,n,d);
  if(!(retentionDay(get('base_'+n))<=retentionDay(d)))put(id,'base_'+n,history[0]?.[0]||d);
  if(grade&&!history.some(([day])=>day===d))history.push([d,grade]);
  put(id,'ret_'+n,JSON.stringify(history))
 }
 function clear(id,n){
  const key='bk_'+id+'_';
  for(const field of ['base','ret','follow'])delete data[key+field+'_'+n];
  for(const k of Object.keys(data))if(k.startsWith(key+'explain_'+n+'_'))delete data[k]
 }
 function detail(rows,scope){
  if(!metric)return '';
  const queue=scope.flatMap(book=>{
   const title=scope.length>1?book.title+' · ':'';
   const entries=metric==='apply'?book.plans:book.cards.filter(c=>metric==='recall'?c.due:!book.explain.some(e=>e.label===c.label));
   return entries.map(item=>{
    const label=metric==='apply'?item.action||'Acción del libro':item.label;
    const when=metric==='recall'?stamp(item.due):metric==='apply'?'Por confirmar':'Por explicar';
    const task=metric==='apply'?'apply':'explain';
    const action=scope.length>1?button('pick','Ver libro →','',book.id):
     metric==='recall'?(item.due<=today()?`<button data-lib="try" data-id="${book.id}:${item.n}">Repasar →</button>`:''):
     button(task,metric==='apply'?'Confirmar':'Explicar','',metric==='apply'?String(book.plans.indexOf(item)):item.n);
    return `<article><small>${E(title+when)}</small><b>${E(label)}</b>${action}</article>`
   })
  });
  const items=rows[metric].slice().sort((a,b)=>b.date.localeCompare(a.date));
  return `<section class="rDetail statBox"><div class="rHead"><b>${measures[metric]} · ${items.length}</b>${button('detail','Cerrar ×','','')}</div>
   ${!items.length&&!queue.length?'<p>Aún no hay registros.</p>':''}
   ${items.map(r=>`<article><small>${E(stamp(r.date))} · ${r.ai?'Tutor IA':'Autoevaluación'}${r.age?' · Día '+r.age:''} · ${sources[r.level]}</small><b>${E(r.label)}</b>${r.body?`<p>${E(r.body)}</p>`:''}</article>`).join('')}
   ${queue.length?`<details ${items.length?'':'open'}><summary>Pendientes · ${queue.length}</summary>${queue.join('')}</details>`:''}
   </section>`
 }
 function chart(events){
  const labels=['1–2','3–6','7–29','30–89','90+'];
  return `<section class="statBox deep rChart"><div class="rHead"><h2>Retención</h2><span>Días desde el inicio</span></div>
   <div class="rBars">${retentionBands.map((band,i)=>{
    const rows=events.filter(r=>r.band===band);
    return `<div><b>${rate(rows)}</b><div class="rTrack"><i style="height:${rows.length?rate(rows):'0%'}"></i></div><strong>${labels[i]} d</strong><span>${rows.length?count(rows)+' de '+rows.length:'Sin datos'}</span></div>`
   }).join('')}</div>
   <details><summary>Cómo se mide</summary><p>Cada pregunta cuenta una vez por tramo, en su primer intento puntuado. El plazo empieza al crearla o, si se importó sin fecha, en su primera práctica registrada. El día inicial queda fuera. Cada tramo puede incluir preguntas distintas.</p><p>Pulsa una métrica para ver las respuestas y su origen. «En parte» cuenta como intento. Los retos pendientes quedan fuera del cálculo.</p></details></section>`
 }
 function draw(){
  const target=$('perBook');if(!target||target.hidden)return;
  const books=retentionReport(data,today()),one=books.find(b=>b.id===selected);
  if(!one)selected='';
  if(!books.length){target.innerHTML='<section class="statBox"><h2>Tu primera lectura</h2><p>Añade un libro para medir lo que aprendes.</p><button class="primary" data-lib="new">Añadir libro</button></section>';return}
  const scope=one?[one]:books;
  const group=k=>scope.flatMap(b=>b[k].map(r=>one?r:{...r,label:b.title+' · '+r.label}));
  const rows={explain:group('explain'),recall:group('recall'),apply:group('apply')};
  const next=scope.flatMap(b=>b.cards).filter(c=>c.due).sort((a,b)=>a.due.localeCompare(b.due))[0];
  const due=next&&next.due<=today();
  const focus=one||books.find(b=>b.id===next?.id)||books.find(b=>b.id===data.focusBook)||books.find(b=>val(b.id,'state')==='Leyendo')||books[0];
  const header=`<div class="rPicker">${one?picture(selected):icon('library',24)}<select id="rSelect" aria-label="Filtrar por libro"><option value="">Todos los libros · ${books.length}</option>${books.map(b=>`<option value="${b.id}" ${selected===b.id?'selected':''}>${E(b.title)}${b.author?' · '+E(b.author):''}</option>`).join('')}</select>${one?button('pick','Ver todos'):''}</div>`;
  const pending=scope.flatMap(b=>b.plans);
  const scheduled=scope.flatMap(b=>b.cards).filter(c=>c.due).length;
  const empty={explain:'Sin medir',recall:scheduled?scheduled+(scheduled===1?' repaso previsto':' repasos previstos'):'Sin medir',apply:pending.length?pending.length+' sin confirmar':'Sin medir'};
  const cards=Object.keys(measures).map(k=>{
   const a=rows[k];
   return `<button type="button" data-ret="detail" data-ref="${k}" aria-pressed="${k===metric}" class="rTile"><span>${icon(glyph[k],18)}${measures[k]}</span><b>${rate(a)}</b><small>${a.length?count(a)+' de '+a.length+' '+captions[k]:empty[k]}</small></button>`
  }).join('');
  const recent=one?.recall.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
  const actions=`<section class="statBox rNext"><h2>${due?'Repaso pendiente':next?'Próximo repaso':'Primer registro'}</h2>
   ${next?`<small>${E(stamp(next.due))} · ${E(val(next.id,'title'))}</small><p>${E(compact(next.label))}</p>${due?`<button class="primary" data-lib="try" data-id="${next.id}:${next.n}">Repasar ahora ${icon('arrow',16)}</button>`:''}`:
    `<p>${one?'Explica una idea con un ejemplo para programar su repaso.':'Elige un libro para empezar a medir tus avances.'}</p>`}
   ${one?button('explain',icon('course',18)+'Explicar una idea')+button('apply',icon('check',18)+'Registrar aplicación')+
    (pending.length&&one.apply.length?`<small>${pending.length} sin confirmar</small>`:''):
    button('pick',icon('library',18)+(next?'Ver progreso del libro':E(compact(focus.title)))+' →',due?'':'primary',focus.id)}
   ${recent?`<small>Último intento medido · día ${recent.age} · ${sources[recent.level]}</small>`:''}</section>`;
  const list=one?`<div class="rBottom"><button data-lib="open" data-id="${selected}">Abrir libro ${icon('arrow',16)}</button><small>Autoevaluación y revisiones guardadas · Sin coste de IA</small></div>`:
    `<section class="statBox rList"><div class="rHead"><b>Mis libros</b><span>Comprensión</span><span>Recuerdo</span><span>Aplicación</span></div>${books.map(b=>button('pick',`<span>${picture(b.id)}<b>${E(b.title)}</b></span>${Object.keys(measures).map(k=>`<span aria-label="${measures[k]} · ${rate(b[k])}">${rate(b[k])}</span>`).join('')}`,'',b.id)).join('')}</section>`;
  target.innerHTML=header+`<div class="rTiles">${cards}</div>`+detail(rows,scope)+`<div class="rGrid">${chart(rows.recall)}${actions}</div>`+(window.readingDesk?.stats(scope)||'')+list;
  $('rSelect').onchange=e=>pick(e.target.value)
 }
 function pick(id){selected=id;metric='';draw();$('rSelect')?.focus({preventScroll:true});scrollTo(0,0)}

 function explain(id,refId,weak,after){
  const read=k=>val(id,k),d=today(),key=n=>'explain_'+n+'_'+d.replaceAll('-','');
  const choices=entries(id,'ask').filter(n=>!read(key(n))&&read('answer_'+n).trim()).map(n=>({n,q:read('ask_'+n),ref:read('answer_'+n)}));
  const references=new Set(entries(id,'ask').map(n=>read('answer_'+n)));
  for(const [f,label] of [['take','Idea central'],['summary','Resumen'],...entries(id,'note').map((n,i)=>['note_'+n,read('ref_'+n)||'Apunte '+(i+1)])]){
   const ref=read(f).trim();
   if(ref&&!references.has(ref))
    choices.push({q:label+' · '+(read('question')||'¿Qué idea te llevas y cómo la explicarías?'),ref})
  }
  if(weak?.ai&&weak.reference)choices.unshift({q:weak.label,ref:weak.reference,origin:weak.origin});
  else if(after&&!refId){
   const last=Object.keys(data).filter(k=>k.startsWith('bk_'+id+'_session_')).map(k=>({item:retentionJSON(data[k]),n:k.split('_').at(-1)})).filter(r=>r.item?.day===d&&read('note_'+r.n)).sort((a,b)=>b.item.end-a.item.end)[0];
   const i=last?choices.findIndex(c=>c.ref===read('note_'+last.n)):-1;
   if(i>0)choices.unshift(...choices.splice(i,1))
  }
  let locked=null;
  dialog('Explica una idea',`<label>Pregunta<select class="rField" name="choice" id="rChoice">${choices.map((c,i)=>`<option value="${i}">${E(compact(c.q))}</option>`).join('')}<option value="new">Nueva pregunta</option></select></label>
   <div id="rCustom"><label>¿Qué quieres recordar?<input name="question" maxlength="400"></label></div><p id="rQuestion"></p>
   <label>Explícalo con un ejemplo, sin mirar<textarea data-voice="explain:${id}" id="rAnswer" name="answer" required maxlength="1200" rows="4"></textarea></label>
   <div id="rCompare" hidden><p id="rRef"></p><label>¿Coincide con la idea del libro?<select class="rField" name="level"><option value="">Elige una opción</option><option value="claro">Sí, la expliqué con un ejemplo</option><option value="parcial">Me faltó un matiz o un ejemplo</option><option value="reforzar">Necesito revisarla</option></select></label></div>`,'Comparar',a=>{
   if(!locked){
    const c=choices[a.choice],q=c?.q||a.question.trim(),answer=a.answer.trim();
    if(!q||!answer)throw Error('Escribe la pregunta y tu explicación.');
    locked={...c,q,answer};
    $('rChoice').disabled=true;$('rAnswer').readOnly=true;
    modal.querySelector('[name=question]').readOnly=true;
    $('rCompare').hidden=false;
    if(c)$('rRef').textContent=c.ref;
    else $('rRef').innerHTML='<label>Consulta el libro y anota la idea de referencia<textarea data-voice="reference:'+id+'" name="reference" rows="3" maxlength="2000" required></textarea></label>';
    modal.querySelector('.primary').textContent='Guardar evaluación';
    $('rCompare').scrollIntoView({block:'nearest'});
    return false
   }
   const ref=locked.ref||a.reference?.trim();
   if(!ref||!['claro','parcial','reforzar'].includes(a.level))throw Error('Compara tu respuesta y elige una opción.');
   const n=locked.n||uid();
   if(locked.n&&(read('answer_'+n)!==ref||read('ask_'+n)!==locked.q||read(key(n))))throw Error('La pregunta ha cambiado. Vuelve a abrirla.');
   if(!locked.n){put(id,'ask_'+n,locked.q.slice(0,550));put(id,'answer_'+n,ref)}
   record(id,n);
   if(!read('due_'+n)||read('due_'+n)<=today())put(id,'due_'+n,at(1));
   put(id,key(n),JSON.stringify({answer:locked.answer,level:a.level,origin:locked.origin||weak?.n===n&&weak.origin||undefined}));
   save();if(after)after();else{metric='explain';draw()}
  });
  const update=()=>{
   const c=choices[$('rChoice').value];$('rCustom').hidden=!!c;$('rQuestion').textContent=c?.q||''
  };
  const index=choices.findIndex(c=>c.n&&c.n===refId);
  if(index>=0)$('rChoice').value=String(index);
  $('rChoice').onchange=update;update()
 }
 function apply(id,index,retry,after){
  const plans=retentionReport(data,today()).find(b=>b.id===id).plans;
  dialog('Registrar aplicación',`${plans.length?`<label>Reto<select id="rPlan" name="plan" class="rField">${plans.map((p,i)=>`<option value="${i}">${E(compact(p.action)||'Acción del libro')}</option>`).join('')}<option value="new">Otra acción</option></select></label>`:''}
   <label>¿Qué te propusiste hacer?<textarea data-voice="action:${id}" id="rAction" name="action" rows="2" required maxlength="1200"></textarea></label>
   <label>¿Lo llevaste a la práctica?<select class="rField" name="level" required><option value="">Elige una opción</option><option value="yes">Sí, lo hice</option><option value="part">En parte</option><option value="no">No lo hice</option></select></label>
   <label>¿Qué pasó o qué te lo impidió?<textarea data-voice="outcome-plan:${id}" id="rOutcome" name="outcome" rows="3" required maxlength="1200"></textarea></label>`,'Guardar resultado',a=>{
   const p=plans[a.plan],action=a.action.trim(),outcome=a.outcome.trim(),level=a.level;
   if(!action||!outcome||!['yes','part','no'].includes(level))throw Error('Completa la acción y su resultado.');
   if(p?.key.startsWith('coach')){
    const prefix=p.key+'_';
    if(val(id,prefix+'used'))throw Error('Este reto ya está registrado.');
    put(id,prefix+'outcome',outcome);put(id,prefix+'used',level);put(id,prefix+'usedOn',today());
    const note='note_'+val(id,prefix+'done');
    if(!p.outcome&&val(id,note))put(id,note,val(id,note)+'\n\nResultado · '+outcome)
   }else{
    if(p?.key.startsWith('challenge_'))put(id,p.key,'');
    if(p?.key==='book'&&!p.action)put(id,'action',action);
    if(p?.key==='book'&&!p.outcome)put(id,'result',outcome);
    put(id,'use_'+uid(),JSON.stringify({action,outcome,level,date:today(),fromBook:p?.key==='book',item:p?.key==='item'}))
   }
   save();if(after)after();else{metric='apply';draw()}
  });
  if(index==='new'&&retry)$('rAction').value=retry;
  if(plans.length){
   const update=()=>{
    const p=plans[$('rPlan').value];
    $('rAction').value=p?.action||($('rPlan').value==='new'&&index==='new'?retry:'');$('rAction').readOnly=!!p?.action;
    $('rOutcome').value=p?.outcome||'';$('rOutcome').readOnly=!!p?.outcome
   };
   if(plans[index]||index==='new')$('rPlan').value=index;
   $('rPlan').onchange=update;update()
  }
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-ret]');if(!b?.dataset.ret||!guard())return;
  const {ret,ref}=b.dataset;
  if(ret==='open'){selected=ref;overall=false;metric='';go(0);scrollTo(0,0)}
  if(ret==='books'||ret==='general'){
   overall=ret==='general';$('overall').hidden=!overall;$('perBook').hidden=overall;
   for(const tab of document.querySelectorAll('.retSwitch button'))tab.setAttribute('aria-pressed',String(tab===b));
   if(!overall)draw()
  }
  if(ret==='pick')pick(ref);
  if(ret==='detail'){metric=metric===ref?'':ref;draw();document.querySelector(metric?'.rDetail button':'.rTile')?.focus({preventScroll:true})}
  if(selected&&ret==='explain')explain(selected,ref);
  if(selected&&ret==='apply')apply(selected,ref)
 });
 return {switcher,draw,record,clear,explain,apply,get overall(){return overall}}
}
