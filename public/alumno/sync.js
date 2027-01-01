/* One revision per private notebook collection. Merge independent field edits only. */
function combineEdits(before,local,remote){
 const mixed={...remote},conflict=[];
 for(const k of Object.keys({...before,...local})){
  if(local[k]===before[k])continue;
  if(remote[k]!==before[k]&&remote[k]!==local[k]&&k!=='last')conflict.push(k);
  if(k in local)mixed[k]=local[k];else delete mixed[k];
 }
 return {mixed,conflict};
}
function studentSync(endpoint,renderChanged,status){
 let owner='',version=0,base={},delay,inFlight=false,queued=false,stopped=false,needsRender=false;
 let pending=false,attempts=0,stage='';
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const cacheKey=()=> 'll.criterio.draft.'+owner;
 const changed=()=>Object.keys({...base,...data}).some(k=>base[k]!==data[k]);
 const persist=()=>{
  pending=changed();
  try{
   if(pending)localStorage.setItem(cacheKey(),JSON.stringify({base,data}));
   else localStorage.removeItem(cacheKey());
  }catch{if(pending)status('Sin copia local','warn')}
 };
 const saveLater=(ms=650)=>{
  clearTimeout(delay);if(!owner||stopped)return;
  persist();if(pending)status('Guardando…','busy');
  delay=setTimeout(()=>run(),ms);
 };
 function receive(other){
  if(other.owner!==owner)throw Error('session');
  if(other.version===version)return;
  const {mixed,conflict}=combineEdits(base,data,other.data);
  for(const key of conflict){
    const value=val=>String(val??'En blanco').slice(0,200);
    if(!confirm('Se ha editado la misma respuesta en dos dispositivos.\n\nAquí · '+value(data[key])+'\n\nOtro dispositivo · '+value(other.data[key])+'\n\nAceptar conserva esta versión. Cancelar usa la del otro dispositivo.')){
      if(key in other.data)mixed[key]=other.data[key];else delete mixed[key];
    }
  }
  base=other.data;version=other.version;data=mixed;
  persist();needsRender=true;paint();
 }
 function paint(){
  if(document.querySelector?.('dialog[open]')||!needsRender||slot||document.activeElement?.matches('input,textarea,select')||$('settings').open)return;
  needsRender=false;renderChanged();
 }
 async function request(body){
  stage='cuenta';
  if(window.lectorAccount?.linked){
   stage=body?'guardado':'lectura';
   return window.lectorAccount.sync(body)
  }
  const token=await window.lectorAccount?.token();
  const auth=token?{Authorization:'Bearer '+token}:{};
  stage=body?'guardado':'lectura';
  const url=token?endpoint+'&scope=app&read='+Date.now():endpoint;
  const res=await fetch(url,{headers:auth,...(typeof AbortSignal==='undefined'?{}:{signal:AbortSignal.timeout(14000)}),cache:'no-store',credentials:'same-origin',...(body?{
   method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:JSON.stringify(body).length<24000
  }:{})});
  if([401,403].includes(res.status))throw Error('session');
  if(res.status===422||res.status===413)throw Error('size');
  if(!res.ok&&res.status!==409)throw Error('http '+res.status);
  const r=await res.json();
  return {r,collision:res.status===409};
 }
 function fail(e){
  if(e.message==='session'){stopped=true;status(window.lectorAccount?.uid?'Sesión caducada · vuelve a entrar':'Abre tu enlace de nuevo','warn')}
  else if(e.message==='size')status('Sin guardar · exporta tus notas','warn');
  else status(pending?'Cambios pendientes':'Sin conexión','warn');
  if(window.lectorAccount?.uid&&!stopped&&e.message!=='size')status('Reintentar · '+stage+' '+(e.message.startsWith('http')?e.message.slice(5):''),'warn');
 }
 async function run(refresh=false){
  if(stopped||!owner)return;
  if(inFlight){queued=true;return}
  inFlight=true;
  try{
   if(changed()){
    const snapshot={...data};
    const {r,collision}=await request({owner,version,data:snapshot});
    if(collision){
     const latest=r.retry?(await request()).r:r;
     if(latest.version===version){
      attempts++;status('Comprobando versión '+version+' · '+(r.retry?'copia':'sesión'),'warn');
      if(attempts<3){clearTimeout(delay);delay=setTimeout(()=>run(true),1200*attempts)}
      return
     }
     attempts=0;receive(latest)
    }
    else{
     if(r.owner!==owner)throw Error('session');
     const sessionSaved=Object.keys(snapshot).some(k=>k.includes('_session_')&&base[k]!==snapshot[k]);
     base=snapshot;version=r.version;persist();
     if(sessionSaved)window.sharedDesk?.saved()
    }
   }else if(refresh){receive((await request()).r)}
   if(changed())saveLater(300);else status('Sincronizado','ok');
  }catch(e){fail(e)}
  finally{inFlight=false;if(queued){queued=false;setTimeout(()=>run(true),120)}}
 }
 async function start(){
  const initial=(await request()).r;
  owner=initial.owner;
  if(!owner)throw Error('session');
  let draft;
  try{draft=JSON.parse(localStorage.getItem(cacheKey()))}catch{}
  if(draft?.data&&draft.base){
   data=draft.data;base=draft.base;version=-1;receive(initial)
  }else{
   data={...initial.data};base=initial.data;version=initial.version;
  }
  window.voiceNotebook=()=>stopped?'':'notebook:'+owner;
  window.queueSave=saveLater;
  if(changed())saveLater();else status('Sincronizado','ok');
  addEventListener('online',()=>run(true));
  addEventListener('offline',()=>status('Sin conexión','warn'));
  document.addEventListener('visibilitychange',()=>run(!document.hidden));
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  addEventListener('pagehide',()=>run());
  addEventListener('focus',()=>run(true));
  document.addEventListener('focusout',()=>setTimeout(paint,50));
  setInterval(()=>{if(!document.hidden){paint();run(true)}},document.body.dataset.host==='piloto'?18000:90000);
 }
 return {start,refresh:()=>run(true),async verified(){
  for(let i=0;inFlight&&i<80;i++)await pause(150);
  if(inFlight||stopped)throw Error('Pendiente de '+stage+'. Reintenta en unos segundos.');
  clearTimeout(delay);await run(true);
  if(changed()||stopped)throw Error('Hay cambios pendientes. Vuelve a intentarlo.');
  const {r}=await request();
  if(r.owner!==owner||r.version!==version||Object.keys({...r.data,...base}).some(k=>r.data[k]!==base[k]))throw Error('La biblioteca cambió en otro dispositivo. Vuelve a sincronizar.');
  return r.data
 },async finish(){
  clearTimeout(delay);await run();
  if(inFlight||changed())return false;
  stopped=true;return true;
 }};
}
