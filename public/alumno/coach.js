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
  const due=schedule().find(x=>x.date<=date(today())&&pool.includes(x.id));
  const rotation=pool.filter(id=>!prior.slice(0,3).some(x=>x.id===id));
  const candidates=rotation.length?rotation:pool;
  const seed=Math.floor(Date.parse(today())/86400000);
  const id=saved?.id||due?.id||candidates[seed%candidates.length];
  if(!id)return null;
  const n=saved?show(id,d,'card'):due?.n||(!source(id).trim()?entries(id,'ask')[0]:'');
  return {id,d,n,book:title(id),due:!!n&&!!val(id,'due_'+n)&&val(id,'due_'+n)<=today()}
 }
 function prompt(){
  const state=select();if(!state)return '';
  const count=show(state.id,state.d,'done')?3:show(state.id,state.d,'link')?2:show(state.id,state.d,'mark')?1:0;
  return `<button class="coachEntry" data-view="coach"><span class="coachIcon">${icon('progress',22)}</span><span><b>Entrenador personal</b><span>${count===3?'Ver mi reto de hoy':count?'Continuar · '+count+' de 3':state.due?'Repaso pendiente · 5 min':'Recordar, conectar y aplicar · 5 min'}</span></span>${icon('arrow',21)}</button>`
 }
 const btn=(action,text,main=true)=>`<button data-coach="${action}" class="${main?'primary':''}">${text}</button>`;
 let open=null;
 function render(){
  const state=select();open=state;
  const head=`<div class="statHead"><h1>Entrenador</h1><button data-view="library">${icon('library',18)} Biblioteca</button></div>`;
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
  let body='';
  if(step===0){
   body=`<small>${state.due?'Repaso programado':'Práctica libre'} · 1 min</small><h2>${E(question)}</h2>
   ${text('recall','Escribe una frase o responde en voz alta.','Sin consultar el libro')}
   <div id="coachShow">${btn('reveal','Comparar con mi apunte '+icon('down',16))}</div>
   <div id="coachAnswer" hidden><blockquote>${E(answer)}</blockquote><div class="coachBtns">${btn('again','Me costó',false)}${btn('pass','Lo recordé ✓')}</div></div>`
  }else if(step===1){
   const pair=pairs(id)[0],other=pair&&(pair.a.id===id?pair.b.id:pair.a.id),word=pair?.k||'';
   state.other=other||'';
   const cut=i=>`<div><b>${E(title(i))}</b><p>${E(excerpt(source(i),word)||answer)}</p></div>`;
   body=`<small>Contraste · 2 min</small><h2>${word?'Dos miradas sobre «'+E(pair.a.words.get(word).w.toLowerCase())+'»':other?'¿Se refuerzan o se contradicen?':'¿Dónde dejaría de funcionar?'}</h2>
   <div class="coachPair">${cut(id)}${other?cut(other):''}</div>${text('bridge','En mi caso…',other?'¿En qué situación elegirías una idea frente a la otra?':'Piensa en una excepción real.')}
   ${btn('link','Guardar conexión →')}`
  }else if(step===2){
   body=`<small>Experimento · 2 min</small><h2>¿Qué vas a probar hoy?</h2>
   <blockquote>${E(get('bridge'))}</blockquote>
   ${text('trial','Cuando termine de comer, explicaré una idea a alguien.','Cuando ocurra… haré…')}
   ${btn('finish','Guardar mi reto '+icon('check',16))}`
  }else{
   body=`<small>Sesión completa · 3 de 3</small><h2>Tu reto de hoy</h2><blockquote>${E(get('trial'))}</blockquote><p>Mañana podrás contar qué pasó.</p>
   <div class="coachBtns"><button data-lib="open" data-id="${id}">Abrir libro</button><button data-view="repeat">Mis repasos →</button></div>`
  }
  const follow=pending?`<section class="sheet coachFollow"><small>Reto del ${E(caption(pending.d))} · ${E(title(pending.id))}</small><h3>${E(show(pending.id,pending.d,'trial'))}</h3>
   <label>¿Qué pasó?<textarea id="outcome" rows="2" maxlength="1200" placeholder="Lo probé y…"></textarea></label>${btn('outcome','Guardar resultado')}</section>`:'';
  const logs=old.map(({id:i,d:t})=>`<details><summary>${E(caption(t))} · ${E(title(i))}</summary><small>${show(i,t,'mark')==='pass'?'Recordado':'Necesita práctica'}</small>${[['recall','Respuesta'],['bridge','Conexión'],['trial','Reto'],['outcome','Resultado']].map(([k,label])=>show(i,t,k)?`<p><b>${label}</b> · ${E(show(i,t,k))}</p>`:'').join('')}</details>`).join('');
  return head+`<div class="coachGrid"><div class="coachBook"><small>${E(caption(d))} · 5 min</small>${picture(id)}<h3>${E(book)}</h3><span>${E(val(id,'author'))}</span></div>
  <div class="sheet coachPanel">${bar}${body}</div></div>
  ${follow}<p id="coachError" role="alert"></p>${logs?`<details class="coachLog"><summary>Mi historial · ${old.length}</summary>${logs}</details>`:''}`
 }
 function act(action){
  if(!open||!guard())return;
  const {id,d,n,pending,other}=open;
  if(d!==day())return repaint();
  const get=k=>show(id,d,k),set=(k,v)=>put(id,field(d,k),v);
  const error=s=>{const el=$('coachError');el.textContent=s;el.scrollIntoView({block:'nearest'})};
  if(action==='reveal'){$('coachAnswer').hidden=false;$('coachShow').hidden=true;$('coachAnswer').scrollIntoView({block:'nearest'});return}
  if(action==='pass'||action==='again'){
   if(get('mark')||$('coachAnswer').hidden)return;
   set('mark',action);set('card',n||'');
   if(n&&val(id,'due_'+n)&&val(id,'due_'+n)<=today())gradeCard(id,n,action==='pass',get('recall'));
   else if(action==='again'&&!n){
    const token=uid();put(id,'ask_'+token,val(id,'question')||'¿Qué idea recuerdas de «'+title(id)+'»?');
    put(id,'answer_'+token,val(id,'take')||excerpt(source(id)));put(id,'due_'+token,at(1))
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
   put(id,'when_'+token,today());set('done',token)
  }else if(action==='outcome'&&pending){
   const {id:i,d:t}=pending,result=$('outcome').value.trim();
   if(!result)return error('Escribe qué ocurrió o qué cambiarías.');
   const token=show(i,t,'done');
   if(show(i,t,'outcome'))return;
   put(i,field(t,'outcome'),result);
   if(/^[a-z0-9]{32}$/.test(token)&&val(i,'note_'+token))put(i,'note_'+token,val(i,'note_'+token)+'\n\nResultado · '+result);
  }else return;
  save();repaint();scrollTo(0,0)
 }
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-coach]');if(b?.dataset.coach)act(b.dataset.coach)});
 return {render,prompt,select,act,history:record}
}
