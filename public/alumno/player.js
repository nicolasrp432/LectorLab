// One order timeline, independent of the private notebook attached to each account.
function coursePlayer(){
 const account=window.lectorAccount;
 const store=document.body.dataset.films==='1';
 const screenOnly=document.body.dataset.screen==='trial';
 const path='/api/pack/academia/'+(screenOnly?'ensayo/':'');
 const all=[0,...days];
 let state=account?.course,active=null,chosen=null,serial=0,queue=Promise.resolve(),failure=null;
 const title=d=>d===0?'El hábito de abrirlo':lessons.find(x=>x.day===d)?.title||'';
 const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 const row=d=>state?.items?.[d]||{};
 const label=d=>d===0?'Apertura':d===28?'Control · Día 28':'Clase '+d;
 const btn=(d,txt,cls='')=>`<button type="button" class="${cls}" data-movie="${d}">${txt}</button>`;
 const message=text=>{if($('movieStatus'))$('movieStatus').textContent=text};
 const enabled=()=>!!state?.available;
 async function ask(input){
  if(!store)return account.watching(input);
  const post=input.op==='save';
  const response=await fetch(path+'avance',{method:post?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',
   ...(post?{keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(input.change)}:{})});
  if(!response.ok&&response.status!==409)throw Error('offline');
  return {...await response.json(),available:true,conflict:response.status===409}
 }
 function merge(next){
  if(!next?.available)throw Error('access');
  state=next;
  for(const d of days)if(typeof row(d).practice==='boolean')data['done'+d]=row(d).practice
 }
 async function setup(){
  if(!store&&!enabled())return;
  try{merge(store?await ask({op:'state'}):state)}catch{state={available:store&&!screenOnly,error:true}}
 }
 function send(change){
  const task=async()=>{
   try{
    const revision=change.revision??row(change.day).revision??0;
    change={...change,revision};
    const result=await ask({op:'save',change:{...change,revision}});
    merge(result);
    if(result.conflict){
     if(active?.day===change.day){active.stale=true;active.video.pause()}
     message('Otro dispositivo avanzó. Reabre la clase.');
     return
    }
    if(failure?.day===change.day)failure=null;
    if(active?.day===change.day)message(failure?'Sin guardar · Reintentar':'Guardado');
    if(!active&&document.body.dataset.view==='course'&&$('home')?.querySelector('.mvCatalog')){
     const opened=[...$('home').querySelectorAll('details')].map(e=>e.open);
     $('home').innerHTML=catalog();$('home').querySelectorAll('details').forEach((el,i)=>el.open=opened[i])
    }
   }catch{
    failure=change;message('Sin guardar · Reintentar')
   }
  };
  queue=queue.then(task);return queue
 }
 let report='',checking=false;
 async function checkMedia(){
  if(!state?.trial||store||checking)return;
  checking=true;
  const show=txt=>{report=txt;if($('rpReport'))$('rpReport').textContent=txt};
  const failed=[];let total=0;
  try{
   for(let group=0;group<4;group++){
    show('Comprobando… '+total+'/23');
    const r=await ask({op:'check',group});
    if(!Array.isArray(r?.failed))throw Error('check');
    failed.push(...r.failed);total+=r.checked;
    if(group===3)show((total-failed.length)+'/23 vídeos accesibles'+(failed.length?' · Revisar '+failed.join(', '):'')+(r.web?' · Web disponible':' · Revisar web')+(r.same?(r.hasProgress?' · Avance coincidente':' · Sin avance todavía'):' · Revisar avance'))
   }
  }catch{show('No se pudo completar la comprobación. Vuelve a intentarlo.')}
  finally{checking=false}
 }
 document.addEventListener('click',e=>{if(e.target.closest('[data-verify]'))checkMedia()});
 const next=()=>{
  const d=state?.last;
  return all.includes(d)&&!row(d).ended?d:all.find(k=>!row(k).ended)??0
 };
 const count=()=>all.filter(d=>row(d).ended).length;
 function tile(d){
  const v=row(d);
  return btn(d,`<span class="mvIndex">${v.ended?'✓':String(all.indexOf(d)+1).padStart(2,'0')}</span><span>${E(title(d))}</span><small>${v.ended?'Vista':v.seconds?time(v.seconds):'▷'}</small>`,'mvLesson'+(v.ended?' watched':''))
 }
 function banner(){
  const d=next(),watched=count();
  return `<section class="mvHero"><small>Leer con criterio · ${watched} de 23</small>
   <h1>${E(title(d))}</h1>${btn(d,(watched===23?'Volver a ver':row(d).seconds?'Continuar en '+time(row(d).seconds):'Ver clase')+'  ▶')}
   ${state?.trial?'<button type="button" class="mvWeb" data-verify>Comprobar las 23 clases</button><span role="status" id="rpReport">'+E(report)+'</span>':''}
   <progress value="${watched}" max="23" aria-label="Clases vistas"></progress></section>`
 }
 function catalog(){
  const d=next();
  const groups=[[0,...days.slice(0,3)],...modules.slice(1).map((_,i)=>days.slice((i+1)*3,(i+2)*3)),[28]];
  return `<div class="mvCatalog">${banner()}<div class="mvGrid">${groups.map((list,i)=>`${i===0||i===4?'<div class="mvStack">':''}<details class="unit" ${list.includes(d)?'open':''}><summary><span>${String(i+1).padStart(2,'0')}</span><strong>${E(modules[i]?.[0]||'Control final')}</strong><small>${list.filter(k=>row(k).ended).length}/${list.length}</small></summary>${list.map(tile).join('')}</details>${i===3||i===7?'</div>':''}`).join('')}</div></div>`
 }
 function persist(a,ended=false){
  if(!a||a.stale||!a.started)return;
  const {video:v,day}=a;
  if(!Number.isFinite(v.duration)||v.duration<1)return;
  const seconds=Math.min(v.currentTime,v.duration),stamp=Math.floor(seconds);
  if(!ended&&stamp===a.stamp)return;
  a.stamp=stamp;a.savedAt=Date.now();
  send({day,seconds,duration:v.duration,ended})
 }
 function leave(){
  if(active){persist(active);active.video.pause();active=null}
  serial++
 }
 function open(day){
  if(!enabled()||!all.includes(day)||!guard())return;
  chosen=day;go(day||1);chosen=null;scrollTo(0,0)
 }
 async function mount(n,host){
  leave();
  const seq=serial,day=chosen??n;
  const nextDay=all[all.indexOf(day)+1],opening=day===0;
  const body=$('body'),heading=body.querySelector('h2');
  if(!heading)return;
  heading.textContent=title(day);heading.className='mvTitle';
  const content=document.createElement('div');content.className='mvPractice';content.id='mvPractice';
  while(heading.nextSibling)content.append(heading.nextSibling);
  body.append(content);content.hidden=screenOnly;
  if(!screenOnly)window.readingPath?.mount(day,content);
  const note=content.querySelector('p.note');if(note)note.hidden=true;
  const eyebrow=body.querySelector('small');if(eyebrow)eyebrow.hidden=true;
  body.insertBefore(host,heading);
  host.className='mvStage';
  host.innerHTML=`<div class="mvHead"><button data-view="course">☰ &nbsp; Clases</button><span>${label(day)} · ${all.indexOf(day)+1}/23</span><button type="button" id="mvWide" aria-pressed="false" aria-label="Ampliar reproductor">⛶</button></div>
  <div class="theater"><div class="mvLoad" role="status">Preparando clase…</div></div>`;
  heading.insertAdjacentHTML('afterend',`<div class="mvUnder"><button type="button" id="movieStatus" aria-live="polite"></button><div class="mvSpeed">
  <button type="button" id="mvBack" aria-label="Retroceder diez segundos">↶ 10 s</button>
  <select id="mvRate" aria-label="Velocidad de reproducción">${[.75,1,1.25,1.5,1.75,2].map(x=>`<option value="${x}" ${x===1?'selected':''}>${x}×</option>`).join('')}</select>
  <button type="button" id="mvCC" aria-label="Subtítulos en español" aria-pressed="false">CC</button></div></div>
  <div class="mvButtons">${opening?'':`<button type="button" id="mvTask" aria-expanded="${!content.hidden}" aria-controls="mvPractice">Practicar ↓</button>`}
  ${nextDay===undefined?'<button data-view="progress">Mi progreso →</button>':btn(nextDay,opening?'Primera clase →':'Siguiente →')}</div>`);
  $('classroom').classList.add('movie');
  $('movieStatus').onclick=()=>{if(failure)send(failure)};
  $('mvWide').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String($('classroom').classList.toggle('cinema')));
  if(!opening)$('mvTask').onclick=()=>{
   active?.video.pause();content.scrollIntoView({block:'start'});
   content.querySelector('textarea')?.focus({preventScroll:true})
  };
  if(screenOnly&&!opening){
   const b=$('mvTask');
   b.textContent='Practicar en la app';b.removeAttribute('aria-expanded');b.removeAttribute('aria-controls');
   b.onclick=async()=>{if(active)active.video.pause();await queue;location.assign('https://lectorapp.space/aula?vista=clase-'+day+'&entrada=1')}
  }
  if(state?.trial&&!screenOnly)content.insertAdjacentHTML('afterend','<details class="rpFiles"><summary>Probar en lectorlab.space</summary><button type="button" data-screen-launch>Solo reproductor web ↗</button></details>');
  const screen=host.querySelector('.theater');
  const error=()=>{
   if(seq!==serial||!host.isConnected)return;
   screen.innerHTML='<div class="mvLoad">No se pudo abrir la clase.'+btn(day,'Reintentar')+'</div>';
  };
  try{
   await queue;
   if(seq!==serial)return;
   const access=store?await ask({op:'state'}):await ask({op:'play',day});
   if(!store&&!access?.pass)throw Error('access');
   if(seq!==serial||!host.isConnected)return;
   if(access?.items)merge(access);
   const src=ext=>store?path+'clase/'+day+'.'+ext:'https://lectorlab.space'+path+'video/'+day+'.'+ext+'?pass='+encodeURIComponent(access.pass);
   const v=document.createElement('video');v.playsInline=true;v.preload='none';
   if(!store)v.crossOrigin='anonymous';
   v.setAttribute('aria-label',title(day));v.setAttribute('controlslist','nodownload');
   let cover;
   if(store)v.poster=src('jpg');
   else{
    // Fetch posters in CORS mode too. Native poster requests may omit Origin.
    cover=document.createElement('img');cover.crossOrigin='anonymous';cover.alt='';cover.className='mvPoster';cover.src=src('jpg');
    cover.onerror=()=>cover.remove();v.addEventListener('playing',()=>cover.remove(),{once:true});

   }
   const track=document.createElement('track');
   Object.assign(track,{kind:'captions',srclang:'es',label:'Español',src:src('vtt')});
   v.append(track);v.src=src('mp4');
   const start=document.createElement('button');start.className='playCover film';start.type='button';
   const resume=row(day).ended?0:row(day).seconds||0;
   start.setAttribute('aria-label','Reproducir '+title(day));
   start.innerHTML=`<span>${resume?'Retomar · '+time(resume):row(day).ended?'Volver a ver':'Reproducir'}</span><i>▶</i>`;
   screen.replaceChildren(v,start);if(cover)v.after(cover);
   const a=active={video:v,day,resume,started:false,savedAt:Date.now(),stamp:-1};
   let rate=1,captions=false;
   try{rate=Number(localStorage.getItem('ll.speed'))||1;captions=localStorage.getItem('ll.cc')==='1'}catch{}
   if(![.75,1,1.25,1.5,1.75,2].includes(rate))rate=1;
   const cc=$('mvCC'),speed=$('mvRate');speed.value=String(rate);
   const apply=()=>{v.playbackRate=rate;track.track.mode=captions?'showing':'disabled';cc.setAttribute('aria-pressed',String(captions))};
   speed.onchange=()=>{rate=Number(speed.value);apply();try{localStorage.setItem('ll.speed',String(rate))}catch{}};
   cc.onclick=()=>{captions=!captions;apply();try{localStorage.setItem('ll.cc',captions?'1':'0')}catch{}};
   $('mvBack').onclick=()=>{if(a.started)v.currentTime=Math.max(0,v.currentTime-10)};
   apply();
   v.onloadedmetadata=()=>{if(a.resume&&v.duration>a.resume+1)v.currentTime=a.resume;apply()};
   start.onclick=()=>{v.controls=true;start.hidden=true;v.play().catch(()=>{if(!v.error)start.hidden=false})};
   v.onplaying=()=>{if(a.stale){v.pause();return}a.started=true;start.hidden=true;v.controls=true};
   v.ontimeupdate=()=>{if(!v.paused&&Date.now()-a.savedAt>20000)persist(a)};
   v.onpause=()=>{if(!v.ended)persist(a)};
   v.onended=()=>{persist(a,true);if(active===a)message('Clase vista')};
   v.onerror=error;
   message(failure?'Sin guardar · Reintentar':resume?'Guardado en '+time(resume):row(day).ended?'Clase vista':'')
  }catch{error()}
 }
 document.addEventListener('click',async e=>{
  const launch=e.target.closest('button[data-screen-launch]');
  if(!launch||!state?.trial||store||!guard())return;
  launch.disabled=true;launch.textContent='Abriendo…';
  try{
   if(active){persist(active);active.video.pause()}
   await queue;
   if(failure||active?.stale)throw Error('save');
   await window.flushPractice?.();
   const ticket=await ask({op:'screen'});
   if(!ticket?.body||!ticket.signature)throw Error('access');
   const form=document.createElement('form');
   form.action='https://lectorlab.space/api/pack/academia/ensayo/entrar';
   form.method='post';form.target='_blank';form.rel='noopener';
   for(const name of ['body','signature']){
    const input=document.createElement('input');input.type='hidden';input.name=name;input.value=ticket[name];form.append(input)
   }
   const button=document.createElement('button');button.textContent='Continuar al reproductor ↗';
   form.append(button);launch.after(form);launch.hidden=true;
   form.onsubmit=()=>{setTimeout(()=>{form.remove();launch.hidden=false;launch.disabled=false;launch.textContent='Solo reproductor web ↗'},1000)};
   setTimeout(()=>{if(form.isConnected){form.remove();launch.hidden=false;launch.disabled=false;launch.textContent='Solicitar acceso otra vez'}},40000)
  }catch{launch.textContent='Reintentar en la web';launch.disabled=false}
 });
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-movie]');if(b)open(Number(b.dataset.movie))});
 document.addEventListener('input',e=>{
  const k=e.target.dataset.key;
  if(enabled()&&/^done(\d+)$/.test(k))send({day:Number(k.slice(4)),practice:!!e.target.checked})
 });
 // Refresh the playhead on a tab switch without interrupting playback or
 // silently overwriting a newer position with a paused tab's old time.
 // The parent tab may get focus before its embedded frame. A manual visit
 // to Ruta is also a refresh boundary, even inside a background iframe.
 let refreshEpoch=-1;
 async function refreshWatch(force=false){
  if(!enabled()||failure||document.hidden&&force!==true||refreshEpoch===serial)return;
  const epoch=refreshEpoch=serial;
  try{await readLatest()}finally{if(refreshEpoch===epoch)refreshEpoch=-1}
 }
 async function readLatest(){
  await queue;
  const before=state,serialAtStart=serial,task=queue;
  try{
   const fresh=await ask({op:'state'});
   if(!fresh?.available||before!==state||serialAtStart!==serial||task!==queue||failure)return;
   if(JSON.stringify(before.items)===JSON.stringify(fresh.items))return;
   const a=active;
   if(a&&row(a.day).revision!==fresh.items?.[a.day]?.revision){
    if(!a.video.paused){a.stale=true;a.video.pause();message('Avance en otro dispositivo · Reabre la clase');return}
    a.stale=true;
    const updated=fresh.items?.[a.day];
    if(updated){
     a.resume=updated.ended?0:updated.seconds||0;
     if(a.video.readyState&&a.video.duration>a.resume)a.video.currentTime=a.resume;
     const cover=document.querySelector('.mvStage .playCover span');
     if(cover)cover.textContent=a.resume?'Retomar · '+time(a.resume):'Reproducir';
     a.stamp=a.resume;a.started=false;a.stale=false;
     message(a.resume?'Retomar en '+time(a.resume):'Progreso actualizado')
    }
   }
   merge(fresh);
   if(a){
    const done=document.querySelector('[data-key="done'+a.day+'"]');
    if(done&&typeof row(a.day).practice==='boolean'){
     done.checked=row(a.day).practice;
     const b=document.querySelector('.rpDone');if(b)b.textContent=done.checked?'✓ Practicada':'Marcar práctica hecha'
    }
   }else if(document.body.dataset.view==='course'&&$('home')?.querySelector('.mvCatalog')){
    const root=$('home'),groups=[...root.querySelectorAll('details')].map(e=>e.open);
    const focus=document.activeElement,was=focus?.dataset?.movie;
    root.innerHTML=catalog();
    root.querySelectorAll('details').forEach((el,i)=>el.open=groups[i]);
    if(was!==undefined)root.querySelector('[data-movie="'+Number(was)+'"]')?.focus({preventScroll:true})
   }
   else if(document.body.dataset.view==='home'&&!document.activeElement?.matches('input,select,textarea'))window.panel?.('home')
  }catch{message('No se pudo consultar el avance')}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)persist(active);else refreshWatch()});
 window.addEventListener('focus',refreshWatch);
 window.addEventListener('pagehide',()=>persist(active));
 window.addEventListener('online',()=>{if(failure)send(failure)});
 return {enabled,banner,setup,open,catalog,refreshCatalog:()=>refreshWatch(true),mount,next,count,finish:async()=>{persist(active);await queue},leave:()=>{leave();$('classroom')?.classList.remove('cinema','movie')}}
}
