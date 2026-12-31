// Playback starts only on demand. No audio is uploaded to the Academy or sent to its tutor.
function readingFocus(scope=document){
 let song,field,recognizer,consented=false,asked=false;
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 const svg=path=>`<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
 const note=svg('M9 17V5l12-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0');
 const mic=svg('M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6');
 // A single, gesture-activated audio context for the wheel, the bell and the mix.
 const storage='ll:focus:sound:1';
 const prefs={tick:true,bell:false,haptic:true,faro:38,sea:0};
 try{
  const saved=JSON.parse(localStorage.getItem(storage));
  for(const [k,v] of Object.entries(prefs)){
   const n=saved?.[k];
   if(typeof v===typeof n&&(typeof v==='boolean'||Number.isInteger(n)&&n>=0&&n<=100))prefs[k]=n
  }
 }catch{}
 const persist=()=>{try{localStorage.setItem(storage,JSON.stringify(prefs))}catch{}};
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)prefs.sea=0;
 const path='/assets/lectura/faro.mp3';
 let audio,panel,active=false,loading=false,resumable=false,issue='',lastClick=-100,lastPulse=-100;
 function unlock(){
  if(!Context)return;
  try{
   audio??=new Context({latencyHint:'interactive'});
   if(audio.state!=='running')audio.resume().catch(()=>{});
   return audio
  }catch{}
 }
 function prime(){if(prefs.tick||prefs.bell||active)unlock()}
 // Short synthetic detents, with a weightier spring every five divisions.
 const impulses={};
 function clickBuffer(ac,heavy){
  if(impulses[heavy])return impulses[heavy];
  const buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*.042),ac.sampleRate),x=buf.getChannelData(0);
  for(let i=0;i<x.length;i++){
   const t=i/ac.sampleRate,f=2*Math.PI*t*(heavy?860:1240);
   x[i]=Math.min(1,t*9000)*(.035*(Math.random()*2-1)*Math.exp(-t*630)+.032*Math.sin(2.42*f)*Math.exp(-t*430)+
    (heavy ? .058 : .036)*Math.sin(f)*Math.exp(-t*173))
  }
  return impulses[heavy]=buf
 }
 function detent(n,touch=false){
  const at=performance.now(),heavy=n%5===0;
  if(touch&&heavy&&prefs.haptic&&at-lastPulse>=90){
   lastPulse=at;
   try{window.navigator?.vibrate?.(8)}catch{}
  }
  if(!prefs.tick||at-lastClick<(heavy?21:34))return;
  lastClick=at;
  try{
   const ac=unlock();if(!ac||ac.state!=='running')return;
   const node=ac.createBufferSource();
   node.buffer=clickBuffer(ac,heavy);
   if(ac.createStereoPanner){
    const pan=ac.createStereoPanner();
    pan.pan.value=.28*Math.sin(n*Math.PI/30);node.connect(pan);pan.connect(ac.destination)
   }else node.connect(ac.destination);
   node.start()
  }catch{}
 }
 function bell(){
  if(!audio||!prefs.bell)return;
  try{
   const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
   osc.frequency.value=740;
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.065,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+1.12);
   osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+1.15)
  }catch{}
 }
 let faro,sea,track,waves,offset=0,pending;
 // Blend the tail into the opening in memory, then repeat from that point.
 function blend(buf){
  const width=Math.min(Math.floor(buf.sampleRate*1.6),Math.floor(buf.length/4));
  for(let ch=0;ch<buf.numberOfChannels;ch++){
   const x=buf.getChannelData(ch);
   for(let i=0;i<width;i++){
    const a=i/width*Math.PI/2,j=x.length-width+i;
    x[j]=x[j]*Math.cos(a)+x[i]*Math.sin(a)
   }
  }
  return {buf,start:width/buf.sampleRate}
 }
 function ocean(ac){
  // Stereo filtered noise with two slowly overlapping swells. No streaming.
  const rate=22050,buf=ac.createBuffer(2,rate*19,rate);
  for(let ch=0;ch<2;ch++){
   const x=buf.getChannelData(ch);
   let a=0,b=0,surge=0;
   for(let i=0;i<x.length;i++){
    if(i%128===0){
     const phase=i/x.length*Math.PI*2;
     surge=.47+.30*Math.sin(phase*2+ch*.18)+.14*Math.sin(phase*3+ch*.25)
    }
    a+=(.085+surge*.11)*((Math.random()*2-1)-a);
    b+=.026*(a-b);
    x[i]=(a-b)*surge*.44
   }
  }
  return blend(buf)
 }
 function ramp(node,n,speed=.08){
  const now=audio.currentTime;
  node.gain.gain.cancelScheduledValues(now);
  node.gain.gain.setTargetAtTime(n,now,speed)
 }
 function layer(source,volume,pos=0){
  const node=audio.createBufferSource(),gain=audio.createGain();
  node.buffer=source.buf;node.loop=true;node.loopStart=source.start;node.loopEnd=source.buf.duration;
  gain.gain.value=0;node.connect(gain);gain.connect(audio.destination);
  const started=audio.currentTime;
  const item={node,gain,source,started,pos};
  node.start(started,pos);ramp(item,volume,.28);
  return item
 }
 function stop(item,immediate=false){
  if(!item)return;
  ramp(item,0,.048);item.node.stop(audio.currentTime+(immediate?0:.28))
 }
 function mix(){
  if(!active)return;
  if(song){song.volume=prefs.faro/100;return}
  if(!audio)return;
  if(track)ramp(track,prefs.faro/100);
  else if(prefs.faro&&faro)track=layer(faro,prefs.faro/100,offset);
  if(waves)ramp(waves,prefs.sea/100);
  else if(prefs.sea)waves=layer(sea??=ocean(audio),prefs.sea/100)
 }
 function pause(restart=false,immediate=false){
  resumable=restart&&active;active=false;loading=false;
  song?.pause();
  if(track){
   const {pos,started,source}=track;
   offset=Math.max(0,pos+audio.currentTime-started);
   if(offset>=source.buf.duration)offset=source.start+(offset-source.start)%(source.buf.duration-source.start)
  }
  stop(track,immediate);stop(waves,immediate);track=waves=null;paint()
 }
 function fail(){
  issue='No se pudo iniciar el audio. Comprueba el sonido y la conexión.';
  pause()
 }
 async function start(){
  if(recognizer)abort();
  issue='';resumable=false;
  if(!prefs.faro&&!prefs.sea){
   if(!panel?.open)openMix();
   issue='Sube el volumen de una pista y pulsa reproducir.';paint();return
  }
  active=true;paint();
  try{
   const ac=!song&&unlock();
   if(!ac){
    song??=new Audio(path);song.loop=true;
    song.onpause=()=>{if(song.paused&&active){active=false;paint()}};
    mix();await song.play();return
   }
   if(ac.state!=='running'){
    // A suspended context must not look like playback after an interruption.
    await Promise.race([ac.resume(),new Promise(resolve=>setTimeout(resolve,2000))]);
    if(!active)return;
    if(ac.state!=='running')throw Error('suspended')
   }
   mix();
   if(prefs.faro&&!faro){
    loading=true;paint();
    pending??=fetch(path).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
     .then(raw=>ac.decodeAudioData(raw)).then(blend);
    faro=await pending;
    if(active)mix()
   }
  }catch(err){
   pending=null;
   if(active&&err.name!=='AbortError')fail()
  }finally{loading=false;paint()}
 }
 function resume(){prime();if(resumable)return start()}
 const sliders=svg('M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M10 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M12 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0');
 const playLabel=()=>active?'Pausar ambiente':'Reproducir ambiente';
 const musicButton=()=>`<button type="button" class="rlText" data-music aria-label="Música de concentración" title="${playLabel()}" aria-pressed="${active}">${note}</button>
  <button type="button" class="rlText" data-mix aria-label="Sonido del reloj y volumen" title="Sonido del reloj y volumen" aria-haspopup="dialog">${sliders}</button>`;
 function paint(){
  document.querySelectorAll('[data-music]').forEach(b=>{
   b.setAttribute('aria-pressed',String(active));b.title=playLabel();
   if(b.hasAttribute('data-play'))b.textContent=loading?'Cancelar carga':playLabel()
  });
  document.querySelectorAll('[data-rd-alert]').forEach(t=>{t.textContent=issue|| (loading?'Preparando el sonido…':'')});
  if(panel)for(const input of panel.querySelectorAll('[type=range]'))input.nextElementSibling.textContent=input.value+' %'
 }
 function openMix(){
  if(!panel){
   panel=document.createElement('dialog');panel.id='rdSound';
   panel.setAttribute('aria-labelledby','rdSoundTitle');document.body.appendChild(panel);
   panel.addEventListener('input',e=>{
    const f=e.target,key=f.name;
    if(f.type!=='range')return;
    prefs[key]=Number(f.value);issue='';persist();
    if(active){
     if(!prefs.faro&&!prefs.sea)pause();
     else if(prefs.faro&&!faro&&!loading&&!song)start();
     else mix()
    }
    paint()
   });
   panel.addEventListener('change',e=>{
    const f=e.target,key=f.name;
    if(f.type!=='checkbox')return;
    prefs[key]=f.checked;persist();
    if(!f.checked)return;
    const ac=unlock();
    if(key==='bell')bell();
    if(key==='tick'&&ac)detent(5);
    if(key==='haptic')try{window.navigator.vibrate(8)}catch{}
   })
  }
  const level=(key,label)=>`<label class="rdLevel">${label}<input type="range" min="0" max="100" step="1" name="${key}" value="${prefs[key]}" aria-label="Volumen de ${label}"><span></span></label>`;
  const toggle=(key,label)=>`<label class="rdCheck">${label}<input type="checkbox" name="${key}" ${prefs[key]?'checked':''}></label>`;
  panel.innerHTML=`<div class="rdSoundHead"><h2 id="rdSoundTitle">Sonido de lectura</h2><button type="button" aria-label="Cerrar sonido" data-mix-close>×</button></div>
   <div class="rdScene"><b>En el faro</b><button type="button" data-music data-play></button></div>
   <p role="status" data-rd-alert></p>
   ${level('faro','Música')}
   ${Context?level('sea','Oleaje'):'<p>Ajusta el volumen en tu dispositivo.</p>'}
   <div class="rdSoundOptions">
    ${Context?toggle('tick','Clic al girar')+toggle('bell','Aviso al terminar'):''}
    ${window.navigator?.vibrate?toggle('haptic','Vibración al girar'):''}
   </div>
   <button type="button" class="rdSoundDone" data-mix-close>Listo</button>`;
  paint();panel.showModal()
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-music]'))return active?pause():start();
  if(e.target.closest('[data-mix]'))return openMix();
  if(e.target.closest('[data-mix-close]'))panel.close()
 });
 const bar=document.createElement('div');bar.className='voiceBar';
 bar.innerHTML=`<button type="button">${mic}<span>Dictar</span></button><span aria-live="polite"></span>`;
 const btn=bar.querySelector('button'),status=bar.lastElementChild;
 const local=window.LectorVoice?.supportsLocalVoice();
 if(local && location.hash!=='#foco')window.LectorVoice.scheduleVoice();
 let localConsent=local&&window.LectorVoice.usedVoice(),preferLocal=!!local,mode;
 if(local&&Speech){
  mode=document.createElement('button');mode.type='button';
  mode.textContent='Local';mode.setAttribute('aria-label','Método de dictado. Cambiar al navegador');
  mode.onclick=()=>{
   if(recognizer)return;
   preferLocal=!preferLocal;asked=false;
   mode.textContent=preferLocal?'Local':'Navegador';
   mode.setAttribute('aria-label','Método de dictado. Cambiar a '+(preferLocal?'navegador':'local'));
   show(preferLocal?'El audio se procesa aquí.':'El navegador puede enviar audio a su servicio de voz.');
  };
  bar.insertBefore(mode,status)
 }
 const discard=local?document.createElement('button'):null;
 if(discard){
  discard.type='button';discard.textContent='Cancelar';discard.hidden=true;
  discard.onclick=()=>{abort();show('Dictado cancelado.')};
  bar.insertBefore(discard,status)
 }
 function show(message=''){
  btn.disabled=false;
  if(discard)discard.hidden=!recognizer||!preferLocal||!recognizer.live?.();
  if(mode)mode.hidden=!!recognizer;
  if(mode)mode.disabled=!!recognizer;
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
 function attach(target){
  if(!target||target===field||(scope!==document&&!scope.contains(target))||!target.matches('textarea:not([disabled]):not([readonly])'))return;
  remove();
  if(local&&preferLocal)window.LectorVoice.scheduleVoice();
  field=target;
  (field.closest('label')||field).after(bar)
 }
 document.addEventListener('focusin',e=>{
  if(bar.contains(e.target)||e.target===field||(scope!==document&&!scope.contains(e.target)))return;
  if(!e.target.matches('textarea:not([disabled]):not([readonly])')){
   if(field)abort();
   return
  }
  attach(e.target)
 });
 document.addEventListener('close',e=>{if(field&&e.target.contains(field))remove()},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()});
 window.addEventListener('pagehide',()=>{pause(false,true);remove()});
 btn.onclick=()=>{
  if(recognizer){try{recognizer.stop();if(recognizer&&!preferLocal)show('Terminando…')}catch{abort()}return}
  if(!field||!field.isConnected||field.readOnly||field.disabled)return remove();
  if(preferLocal){
   field.blur?.();
   if(!localConsent&&!asked){
    asked=true;
    show('Tu voz se procesa aquí. Hasta 90 s por toma. Toca Activar para empezar.');
    btn.querySelector('span').textContent='Activar';
    return
   }
   asked=false;localConsent=true;pause(false,true);
   const target=field;
   const session=window.LectorVoice.localVoice((phase,text,message)=>{
    if(recognizer!==control)return;
    if(!target.isConnected||target!==field||target.readOnly||target.disabled)return remove();
    if(phase!=='idle'){
     running=phase==='listening';
     show(phase==='listening'&&text?message+' · '+text.slice(-110):message);
     if(phase==='stopping')btn.disabled=true;
     if(phase==='starting')btn.querySelector('span').textContent='Cancelar';
     return
    }
    recognizer=null;
    if(!text)return show(message);
    const a=target.selectionStart,b=target.selectionEnd;
    const phrase=(a&&!/\s/.test(target.value[a-1])?' ':'')+text+
     (b<target.value.length&&/[^\s,.!?;:]/.test(target.value[b])?' ':'');
    if(target.maxLength>=0&&target.value.length+phrase.length-b+a>target.maxLength){
     show('No cabe en el campo. Copia la parte que quieras conservar.');
     const copy=document.createElement('textarea');
     copy.value=text;copy.readOnly=true;copy.setAttribute('aria-label','Texto dictado');
     status.append(copy);copy.select();return
    }
    target.setRangeText(phrase,a,b,'end');
    target.dispatchEvent(new Event('input',{bubbles:true}));
    show(message||'Revisa el texto.')
   });
   let running=false;
   const control=recognizer={live:()=>running,abort:session.cancel,stop:()=>{if(running)session.stop();else abort()}};
   void session.start();
   return
  }
  if(!Speech)return show('Usa el micrófono del teclado. Este navegador no admite el dictado directo.');
  if(!consented&&!asked){
   asked=true;
   show('Tu navegador puede enviar el audio a su servicio de voz. LectorLab solo recibe el texto. Pulsa Activar para empezar.');
   btn.querySelector('span').textContent='Activar';
   return
  }
  asked=false;consented=true;pause(false,true);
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
 return {attach,musicButton,pause,prime,detent,bell,resume,page(which){remove();if(which!=='coach'){if(panel?.open)panel.close();pause()}}}
}
