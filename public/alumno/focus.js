// Opt-in controls. No audio is uploaded to the Academy or sent to its tutor.
function readingFocus(){
 let song,field,recognizer,consented=false,asked=false;
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 const svg=path=>`<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
 const note=svg('M9 17V5l12-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0');
 const mic=svg('M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6');
 const musicButton=()=>`<button type="button" class="rlText" data-music aria-label="Música de concentración" title="Música de concentración" aria-pressed="${!!song&&!song.paused}">${note}</button>`;
 function paint(){
  document.querySelectorAll('[data-music]').forEach(b=>b.setAttribute('aria-pressed',String(!!song&&!song.paused)))
 }
 function pause(){song?.pause();paint()}
 document.addEventListener('click',async e=>{
  if(!e.target.closest('[data-music]'))return;
  if(song&&!song.paused)return pause();
  if(!song){
   song=new Audio('/assets/lectura/faro.mp3');song.loop=true;song.volume=.32;
   song.onpause=song.onplaying=paint
  }
  try{await song.play()}catch(err){if(err.name!=='AbortError')alert('No se pudo reproducir la música. Comprueba el sonido y la conexión.')}
  paint()
 });
 const bar=document.createElement('div');bar.className='voiceBar';
 bar.innerHTML=`<button type="button">${mic}<span>Dictar</span></button><span aria-live="polite"></span>`;
 const btn=bar.querySelector('button'),status=bar.lastElementChild;
 function show(message=''){
  btn.setAttribute('aria-pressed',String(!!recognizer));
  btn.querySelector('span').textContent=recognizer?'Detener':'Dictar';
  status.textContent=message
 }
 function abort(){
  const sr=recognizer;recognizer=null;asked=false;
  try{sr?.abort()}catch{}
  show()
 }
 function remove(){abort();field=null;bar.remove()}
 document.addEventListener('focusin',e=>{
  if(bar.contains(e.target)||e.target===field)return;
  if(!e.target.matches('textarea:not([disabled]):not([readonly])')){
   if(field)abort();
   return
  }
  remove();
  field=e.target;
  (field.closest('label')||field).after(bar)
 });
 document.addEventListener('close',e=>{if(field&&e.target.contains(field))remove()},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()});
 window.addEventListener('pagehide',()=>{pause();remove()});
 btn.onclick=()=>{
  if(recognizer){try{recognizer.stop();show('Terminando…')}catch{abort()}return}
  if(!field||!field.isConnected||field.readOnly||field.disabled)return remove();
  if(!Speech)return show('Usa el micrófono del teclado. Este navegador no admite el dictado directo.');
  if(!consented&&!asked){
   asked=true;
   show('Tu navegador puede enviar el audio a su servicio de voz. LectorLab solo recibe el texto. Pulsa Activar para empezar.');
   btn.querySelector('span').textContent='Activar';
   return
  }
  asked=false;consented=true;pause();
  const target=field;
  try{
   const sr=recognizer=new Speech();sr.lang='es-ES';sr.interimResults=true;sr.continuous=false;
   let text='',finalIndex=0;
   const complete=message=>{if(recognizer===sr){recognizer=null;show(message)}};
   sr.onresult=e=>{
    if(recognizer!==sr||!target.isConnected||target!==field||target.readOnly||target.disabled)return;
    for(let i=Math.max(e.resultIndex,finalIndex);i<e.results.length;i++){
     const line=e.results[i][0].transcript.trim();
     if(!e.results[i].isFinal){status.textContent=line;continue}
     finalIndex=i+1;
     const a=target.selectionStart,b=target.selectionEnd;
     const remaining=target.maxLength<0?Infinity:target.maxLength-target.value.length+b-a;
     const phrase=(a&&!/\s/.test(target.value[a-1])?' ':'')+line+(b<target.value.length&&/\w/.test(target.value[b])?' ':'');
     text=phrase.length>remaining?'Límite de caracteres alcanzado.':'Revisa el texto.';
     if(remaining>0&&line){
      target.setRangeText(phrase.slice(0,remaining),a,b,'end');
      target.dispatchEvent(new Event('input',{bubbles:true}))
     }
     status.textContent=text
    }
   };
   sr.onerror=e=>complete(['not-allowed','service-not-allowed'].includes(e.error)?'Permite el micrófono o usa el dictado del teclado.':'No se pudo escuchar. Prueba otra vez o dicta con el teclado.');
   sr.onend=()=>complete(text||'No se detectó voz.');
   sr.start();show('Escuchando…')
  }catch{recognizer=null;show('Usa el dictado del teclado en este dispositivo.')}
 };
 return {musicButton,pause,page(which){remove();if(which!=='coach')pause()}}
}
