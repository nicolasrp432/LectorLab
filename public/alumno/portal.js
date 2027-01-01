(()=>{
 const parents=['https://lectorapp.space','https://app-lector-journal.vercel.app'];
 const web=new URLSearchParams(location.search).get('action')==='web';
 let partner=web?window.opener:null;
 let connected=false;
 const busy=document.getElementById('busy');
 function failed(error){
  busy.textContent=error.message==='inactive'?'Usa el correo verificado de tu compra para abrir el aula.':error.message==='session'?'Abre el aula con tu sesión de LectorApp.':'No se pudo abrir el aula. Comprueba tu conexión.';
  if(error.message==='inactive'){const a=document.createElement('a');a.textContent='Ver el pack';a.href='https://lectorlab.space/tienda/despues-de-leer/';a.target='_top';busy.append(' ',a)}else{
   const button=document.createElement('button');button.textContent='Reintentar';button.onclick=()=>location.reload();busy.append(' ',button)
  }
 }
 function welcome(){
  const view=/^#(espacio|formacion|clase-(?:[0-9]|1\d|2[01]|28)|habitos|pasaporte|duo(?:-[a-f0-9]{32})?|progreso|biblioteca|entrenador|club|salas)$/.test(location.hash)?location.hash.slice(1):'espacio';
  const href=parents[0]+'/aula?vista='+view+'&entrada=1';
  const mobile=matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  busy.className='webEntry';
  busy.innerHTML='<section><small>LECTORLAB &nbsp; / &nbsp; ACADEMIA</small><h1>Tu espacio de lectura</h1><p>Tu libro, el reloj y la próxima clase.</p><button class="primary">Continuar con LectorApp →</button><p class="webHint">Deja abierta la pestaña de LectorApp para sincronizar.</p><a target="_top" href="https://lectorapp.space/aula?vista=espacio&entrada=1">Abrir en LectorApp</a></section>';
  const direct=busy.querySelector('a');
  direct.href=href;
  if(view==='duo'||view.startsWith('duo-')){
   busy.querySelector('h1').textContent='Siete días entre amigos';
   busy.querySelector('p').textContent='Cada uno con su libro. Un sello para los dos.'
  }
  if(view==='pasaporte'){
   busy.querySelector('h1').textContent='Tu pasaporte de transformación';
   busy.querySelector('p').textContent='Tus lecturas, tus sellos y lo que llevaste a la práctica.'
  }
  if(mobile){
   busy.querySelector('button').remove();
   busy.querySelector('.webHint').remove();
   direct.className='primary';direct.textContent='Continuar con LectorApp →';
   direct.style.cssText='display:flex;justify-content:center;align-items:center;color:white;text-decoration:none;border-radius:14px;font-weight:600';
   return
  }
  busy.querySelector('button').onclick=()=>{
   partner=window.open('https://lectorapp.space/aula?vista=conectar&entrada=1','_blank');
   if(!partner){direct.click();return}
   busy.querySelector('.webHint').textContent='Conectando… También puedes abrir el aula en esta pestaña.';
   direct.textContent='Continuar aquí →'
  }
 }
 if(web)welcome();
 else setTimeout(()=>{if(!connected)failed(Error('session'))},15000);
 addEventListener('message',async event=>{
  if(connected||(web?!partner||event.source!==partner:event.source!==parent||parent===window)||!parents.includes(event.origin)||event.data!=='ll:room:1'||!event.ports[0])return;
  connected=true;
  busy.className='';busy.textContent='Abriendo tu espacio…';
  if(web)partner.postMessage('ll:connected',event.origin);
  const port=event.ports[0],pending=new Map();
  let seq=0;
  const call=(op,...args)=>new Promise((resolve,reject)=>{
   const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('timeout'))},30000);
   pending.set(id,{resolve,reject,timer});port.postMessage({id,op,args});
  });
  const inject=(src,content)=>new Promise((resolve,reject)=>{
   const el=document.createElement('script');
   if(src){el.src='/alumno/'+src+'.js';el.onload=resolve;el.onerror=()=>reject(Error('load'))}
   else el.textContent=content;
   document.body.append(el);
   if(!src)resolve()
  });
  port.onmessage=({data:r})=>{
   if(r.leave){document.getElementById('logout')?.click();return}
   const job=pending.get(r.id);if(!job)return;
   pending.delete(r.id);clearTimeout(job.timer);r.error?job.reject(Error(r.error)):job.resolve(r.value)
  };
  try{
   const info=await call('room');
   let first=info.initial;
   window.lectorAccount={
    voiceFiles:()=>call('voice-files-v1'),
    voiceDraft:request=>call('voice-draft-v1',request),
    course:info.course, watching:input=>call('course',input),
    club:info.club?input=>call('club',input):undefined,
    tutor:info.tutor?input=>call('tutor',input):undefined,
    linked:true,uid:info.uid,name:info.name,init:async()=>{},
    sync:async body=>{
     if(first&&!body){const r=first;first=null;return {r,collision:false}}
     const response=await call('sync',body);
     if(body&&!response.collision&&location.hash==='#foco'&&!web)parent.postMessage('ll:focus-saved',event.origin);
     return response
    },
    leave:()=>web?location.replace('https://lectorapp.space/'):call('exit'),list:()=>call('list'),stats:()=>call('stats'),
    write:(...args)=>call('write',...args),addBooks:items=>call('addBooks',items)
   };
   await inject(null,info.script);
   if(typeof window.go!=='function')throw Error('edition');
   // A missing dictation helper must not block access to the classroom.
   await inject('local-voice').catch(()=>{});
   for(const name of ['sync','transfer','retention','habit-core','habits','routine','coach','library','player','path','studio','club','focus','circle','weekly','passport','duo','aula'])await inject(name)
   if(web){
    const watch=setInterval(()=>{
     if(!partner.closed)return;
     clearInterval(watch);
     const notice=document.createElement('div');notice.className='lostLink';notice.setAttribute('role','alert');
     notice.textContent='Conexión cerrada. Copia las respuestas pendientes antes de volver a entrar. ';
     const back=document.createElement('button');back.textContent='Volver a conectar';back.onclick=()=>location.reload();
     notice.append(back);document.body.append(notice)
    },2000)
   }
  }catch(e){failed(e)}
 })
 if(web&&partner)partner.postMessage('ll:web-ready',parents[0]);
})();
