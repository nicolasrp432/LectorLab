(()=>{
 const parents=['https://lectorapp.space','https://app-lector-journal.vercel.app'];
 let connected=false;
 const busy=document.getElementById('busy');
 function failed(error){
  busy.textContent=error.message==='inactive'?'Usa el correo verificado de tu compra para abrir el aula.':error.message==='session'?'Abre el aula con tu sesión de LectorApp.':'No se pudo abrir el aula. Comprueba tu conexión.';
  if(error.message==='inactive'){const a=document.createElement('a');a.textContent='Ver el curso';a.href='https://lectorlab.space/tienda/curso-lectura-rapida/';a.target='_top';busy.append(' ',a)}else{
   const button=document.createElement('button');button.textContent='Reintentar';button.onclick=()=>location.reload();busy.append(' ',button)
  }
 }
 setTimeout(()=>{if(!connected)failed(Error('session'))},15000);
 addEventListener('message',async event=>{
  if(connected||event.source!==parent||parent===window||!parents.includes(event.origin)||event.data!=='ll:room:1'||!event.ports[0])return;
  connected=true;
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
    course:info.course, watching:input=>call('course',input),
    club:info.club?input=>call('club',input):undefined,
    tutor:info.tutor?input=>call('tutor',input):undefined,
    linked:true,uid:info.uid,name:info.name,init:async()=>{},
    sync:async body=>{
     if(first&&!body){const r=first;first=null;return {r,collision:false}}
     return call('sync',body)
    },
    leave:()=>call('exit'),list:()=>call('list'),stats:()=>call('stats'),
    write:(...args)=>call('write',...args),addBooks:items=>call('addBooks',items)
   };
   await inject(null,info.script);
   if(typeof window.go!=='function')throw Error('edition');
   for(const name of ['sync','transfer','retention','habit-core','habits','routine','coach','library','player','studio','club','focus','circle','aula'])await inject(name)
  }catch(e){failed(e)}
 })
})();
