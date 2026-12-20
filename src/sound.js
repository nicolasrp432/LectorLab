import './sound.css';

const speakers=`<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="snd-off" d="m16 10 5 5m0-5-5 5"/><path class="snd-on" d="M15.7 8.6a5.2 5.2 0 0 1 0 6.8M18.5 5.7a9.3 9.3 0 0 1 0 12.6"/></svg>`;
const labels={harbor:'El puerto',desk:'El escritorio',lighthouse:'El faro',library:'La biblioteca',cabinet:'El gabinete',deck:'El barco',atlas:'Los cinco mundos',reading:'Lectura',quiet:'Estudio'};
const phases={alba:'Amanecer',dia:'Día',ocaso:'Atardecer',noche:'Noche'};
const pages={home:'harbor',passport:'deck',skills:'library',skill:'library',shop:'cabinet',kit:'desk'};
const sections=[
  ['reto','lighthouse'],['inicio','harbor'],['historia','desk'],['viaje','lighthouse'],
  ['lectorapp','atlas'],['estanteria','library'],['productos','cabinet'],['cohete','harbor']
];
const key='lectorlab.sound.v1';
function settings(){
  try{return JSON.parse(sessionStorage.getItem(key))||{};}catch{return {};}
}

let listener;
export function sound(name,direction=0){listener?.(name,direction);}

export function setupSound(header){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  const page=document.body.dataset.page;
  const nodes=page==='home'?sections.map(([id,room])=>[document.getElementById(id),room]).filter(([el])=>el):[];
  const saved=settings();
  let volume=Number.isInteger(saved.volume) && saved.volume>0 && saved.volume<=100?saved.volume:48;
  let wanted=false,active=false,failed=false,hidden=document.hidden;
  let ctx,engine,loading,clock,sleep,frame,plan,room,leaving;
  const picker=header.querySelector('.port-top');
  const menu=header.querySelector('.port-menu');
  const panel=document.createElement('div');
  panel.className='snd-panel';
  panel.innerHTML=`<div class="snd-copy"><strong>Ambiente sonoro</strong><span></span></div>
    <canvas class="snd-wave" width="640" height="72" aria-hidden="true"></canvas>
    <input type="range" min="0" max="100" step="1" aria-label="Volumen del ambiente">
    <span class="snd-value"></span>`;
  picker.after(panel);
  const slider=panel.querySelector('input');
  const status=panel.querySelector('.snd-copy span');
  const value=panel.querySelector('.snd-value');
  const button=document.createElement('button');
  button.type='button';
  button.className='snd-toggle';
  button.innerHTML=speakers;
  header.querySelector('.port-pass').before(button);
  panel.prepend(button.cloneNode(true));
  function remember(){
    try{sessionStorage.setItem(key,JSON.stringify({on:wanted,volume}));}catch{}
  }
  // Only draw the actual signal while Explore is visible. The sound itself
  // has no dependency on frames, scroll speed or the motion preference.
  const wave=panel.querySelector('canvas');
  const bins=new Uint8Array(512);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let visual;
  function waveform(){
    clearTimeout(visual);
    if(!menu.open || !wave.clientWidth || hidden)return;
    const g=wave.getContext('2d');
    if(!g)return;
    const moving=active && !reduce.matches && document.documentElement.dataset.motion!=='off';
    if(moving)engine.levels(bins);
    g.clearRect(0,0,640,72);
    g.fillStyle=active?'#ffde9e':'#f9d49678';
    for(let i=0;i<80;i++){
      const n=Math.abs(i-39.5);
      const power=moving?bins[Math.floor(2+n**1.26)]/216:Math.cos(n*.47)**2*.38;
      const h=1.6+Math.min(1,power**2)*(1-n/40)*33;
      g.fillRect(i*8+2,36-h,3,2*h);
    }
    if(moving)visual=setTimeout(waveform,66);
  }
  function paint(){
    waveform();
    const playing=active && wanted;
    const label=playing?'Silenciar ambiente':wanted?'Reanudar sonido':'Activar sonido';
    for(const node of document.querySelectorAll('.snd-toggle')){
      node.setAttribute('aria-pressed',String(playing));
      node.setAttribute('aria-label',label);
      node.title=label+' · '+labels[room];
    }
    const n=wanted?volume:0;
    slider.value=String(n);
    slider.style.setProperty('--level',n+'%');
    slider.setAttribute('aria-valuetext',n+' %');
    value.textContent=n+' %';
    status.textContent=failed?'Sonido no disponible':wanted && !playing?'Toca para reanudar':
      labels[room]+' · '+(phases[plan?.phase]||'');
  }
  function place(){
    frame=null;
    const modal=document.querySelector('dialog[open]');
    let next=pages[page]||'quiet';
    if(modal){
      if(modal.matches('.post'))next='desk';
      else if(modal.id==='at-window')next='atlas';
      else if(modal.id==='cabinet')next='cabinet';
      else next='reading';
      if(!modal.querySelector('.snd-toggle')){
        const extra=button.cloneNode(true);
        if(modal.matches('.post'))modal.querySelector('.post-stage').append(extra);
        else if(modal.id==='dusk-reader')modal.querySelector('.dusk-close').before(extra);
        else if(modal.id==='club')modal.append(extra);
      }
    }else if(nodes.length){
      const line=innerHeight*.44;
      next='quiet';
      for(const [el,id] of nodes){
        const {top,bottom}=el.getBoundingClientRect();
        if(top<=line && line<bottom){next=id;break;}
      }
    }
    if(room===next)return;
    room=next;
    header.dataset.soundRoom=room;
    if(engine && plan)engine.mix(room,plan.weights);
    paint();
  }
  const queue=()=>{if(!frame)frame=requestAnimationFrame(place);};
  if(nodes.length){
    window.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',queue);
  }
  const dialogs=new MutationObserver(records=>{
    if(records.some(r=>r.target.tagName==='DIALOG'))place();
  });
  dialogs.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  place();

  let speaking=false;
  function level(){return Math.pow(volume/100,1.35)*1.25*(speaking ? .22 : 1);}
  window.addEventListener('lectorlab:voice',event=>{
    speaking=event.detail;
    if(active)engine.volume(level(),speaking ? .055 : .34);
  });
  function prime(){
    if(!loading && wanted && !hidden && ctx?.state==='running'){
      loading=import('./harbor-audio.js').then(({createHarbor})=>{
        engine=createHarbor(ctx);
        sync();
      }).catch(()=>{loading=null;unavailable();});
    }
    sync();
  }
  function sync(){
    clearInterval(clock);
    clearTimeout(sleep);
    active=!!engine && ctx.state==='running' && !hidden && wanted;
    paint();
    if(!ctx)return;
    if(active && plan){
      engine.mix(room,plan.weights);
      engine.tick();
      clock=setInterval(engine.tick,310);
      engine.volume(level(),.27);
    }else{
      engine?.volume(0,.022);
      if(!wanted || hidden)sleep=setTimeout(()=>{
        if((!wanted || hidden) && ctx.state==='running')ctx.suspend().catch(()=>{});
      },160);
    }
  }
  function unavailable(){
    failed=true;
    wanted=false;
    remember();sync();
  }
  // Acquire the audio context in the tap itself, before the lazy import.
  // Some mobile browsers require another tap after a full document change.
  function enable(){
    place();
    wanted=true;failed=false;remember();
    try{
      if(!ctx){
        ctx=new Context({latencyHint:'playback'});
        ctx.onstatechange=prime;
      }
      if(ctx.state!=='running')ctx.resume().then(prime,()=>paint());
      prime();
    }catch{unavailable();}
  }
  function disable(){
    wanted=false;failed=false;remember();sync();
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('.snd-toggle')){
      if(active)disable();else enable();
    }
  });
  slider.oninput=()=>{
    if(slider.valueAsNumber===0)return disable();
    volume=slider.valueAsNumber;
    if(!active)return enable();
    remember();engine.volume(level());paint();
  };
  listener=(name,direction)=>{
    if(active && !hidden)engine.cue(name,direction);
  };

  function visibility(away){
    hidden=away;
    clearTimeout(leaving);
    if(!hidden){
      place();
      if(wanted && ctx?.state!=='running')return enable();
    }
    sync();
  }
  document.addEventListener('visibilitychange',()=>visibility(document.hidden));
  window.addEventListener('pagehide',()=>{
    visibility(true);
    ctx?.suspend().catch(()=>{});
  });
  window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    const pref=settings();
    if(typeof pref.on==='boolean'){
      wanted=pref.on;
      if(Number.isInteger(pref.volume)&&pref.volume>0&&pref.volume<=100)volume=pref.volume;
    }
    visibility(document.hidden);
  });
  // Fade down while the browser obtains the new document. Never intercept a
  // navigation, change history, or leave a cancelled link permanently muted.
  function depart(){
    if(!active)return;
    engine.volume(0,.025);
    clearTimeout(leaving);
    leaving=setTimeout(()=>{if(active)engine.volume(level(),.25);},1500);
  }
  if(window.navigation){
    window.navigation.addEventListener('navigate',e=>{
      if(!e.destination.sameDocument && !e.downloadRequest)depart();
    });
  }else window.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a || a.target || a.hasAttribute('download')||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(a.pathname!==location.pathname || a.search!==location.search)depart();
  });
  menu.addEventListener('toggle',()=>{if(menu.open)place();waveform();});
  reduce.addEventListener('change',waveform);
  window.addEventListener('lectorlab:faro',()=>sound('seal'));
  window.addEventListener('lectorlab:stamp',()=>{
    if(!document.querySelector('#club[open]'))sound('seal');
  });
  return next=>{
    const first=!plan;
    plan=next;
    if(engine)engine.mix(room,plan.weights);
    paint();
    if(first && saved.on===true && !hidden)enable();
  };
}
