// One order timeline, independent of the private notebook attached to each account.
function coursePlayer(){
 const account=window.lectorAccount;
 const store=document.body.dataset.films==='1';
 const screenOnly=document.body.dataset.screen==='trial';
 const path='/api/pack/academia/'+(screenOnly?'ensayo/':'');
 const all=[0,...days];
 let practicing=null,state=account?.course,active=null,chosen=null,serial=0,queue=Promise.resolve(),failure=null;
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
   ${state?.trial?'<button type="button" class="mvWeb" data-screen-launch>Probar en la web ↗</button>':''}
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
  body.append(content);content.hidden=opening||practicing!==day;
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
  <div class="mvButtons">${opening?'':`<button type="button" id="mvTask" aria-expanded="${!content.hidden}" aria-controls="mvPractice">${content.hidden?'Practicar ↓':'Ocultar práctica ↑'}</button>`}
  ${nextDay===undefined?'<button data-view="progress">Mi progreso →</button>':btn(nextDay,opening?'Primera clase →':'Siguiente →')}</div>`);
  $('classroom').classList.add('movie');
  $('movieStatus').onclick=()=>{if(failure)send(failure)};
  $('mvWide').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String($('classroom').classList.toggle('cinema')));
  if(!opening)$('mvTask').onclick=e=>{
   content.hidden=!content.hidden;practicing=content.hidden?null:day;e.currentTarget.setAttribute('aria-expanded',String(!content.hidden));
   e.currentTarget.textContent=content.hidden?'Practicar ↓':'Ocultar práctica ↑';
   if(!content.hidden){active?.video.pause();content.scrollIntoView({block:'start'})}
  };
  if(screenOnly&&!opening){
   const b=$('mvTask');
   b.textContent='Practicar en la app';b.removeAttribute('aria-expanded');b.removeAttribute('aria-controls');
   b.onclick=async()=>{if(active)active.video.pause();await queue;location.assign('https://lectorapp.space/aula?vista=clase-'+day+'&entrada=1')}
  }
  if(state?.trial)content.insertAdjacentHTML('beforebegin','<button class="mvWeb" type="button" data-screen-launch>Probar en la web ↗</button>');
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
   const a=active={video:v,day,started:false,savedAt:Date.now(),stamp:-1};
   let rate=1,captions=false;
   try{rate=Number(localStorage.getItem('ll.speed'))||1;captions=localStorage.getItem('ll.cc')==='1'}catch{}
   if(![.75,1,1.25,1.5,1.75,2].includes(rate))rate=1;
   const cc=$('mvCC'),speed=$('mvRate');speed.value=String(rate);
   const apply=()=>{v.playbackRate=rate;track.track.mode=captions?'showing':'disabled';cc.setAttribute('aria-pressed',String(captions))};
   speed.onchange=()=>{rate=Number(speed.value);apply();try{localStorage.setItem('ll.speed',String(rate))}catch{}};
   cc.onclick=()=>{captions=!captions;apply();try{localStorage.setItem('ll.cc',captions?'1':'0')}catch{}};
   $('mvBack').onclick=()=>{if(a.started)v.currentTime=Math.max(0,v.currentTime-10)};
   apply();
   v.onloadedmetadata=()=>{if(resume&&v.duration>resume+1)v.currentTime=resume;apply()};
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
   form.method='post';form.target='_top';
   for(const name of ['body','signature']){
    const input=document.createElement('input');input.type='hidden';input.name=name;input.value=ticket[name];form.append(input)
   }
   document.body.append(form);form.submit();form.remove()
  }catch{launch.textContent='Reintentar en la web';launch.disabled=false}
 });
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-movie]');if(b)open(Number(b.dataset.movie))});
 document.addEventListener('input',e=>{
  const k=e.target.dataset.key;
  if(enabled()&&/^done(\d+)$/.test(k))send({day:Number(k.slice(4)),practice:!!e.target.checked})
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)persist(active)});
 window.addEventListener('pagehide',()=>persist(active));
 window.addEventListener('online',()=>{if(failure)send(failure)});
 return {enabled,banner,setup,open,catalog,mount,next,count,finish:async()=>{persist(active);await queue},leave:()=>{practicing=null;leave();$('classroom')?.classList.remove('cinema','movie')}}
}
