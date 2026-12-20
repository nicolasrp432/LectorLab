import { lightPlan } from './harbor-time.js';
import './harbor-light.css';

const key='lectorlab.light.v1';
const names={alba:'Amanecer',dia:'Día',ocaso:'Atardecer',noche:'Noche'};
function read(){
  try{return JSON.parse(sessionStorage.getItem(key));}catch{return null;}
}
function picture(layer){
  const image=new Image();
  image.alt='';
  image.fetchPriority=layer.weight>=.5?'high':'auto';
  image.src=layer.src;
  if(!layer.src.startsWith('/assets/planos/'))return image;
  const frame=document.createElement('span');
  frame.className='p-scene '+(document.body.dataset.page==='passport'?'p-deck':'p-shop');
  const actor=new Image();
  actor.alt='';
  actor.src=layer.src.replace('.webp','-peter.webp');
  actor.className='p-actor';
  image.className='p-back';
  frame.append(image,actor);
  return frame;
}

// Decode incoming layers before covering the old scene. The bottom image is
// always opaque so the backdrop never shows through the middle of a dissolve.
function landscape(container,still){
  let generation=0, fade, last='';
  return async (layers,apply)=>{
    const token=++generation;
    const id=JSON.stringify(layers);
    if(!container || !layers.length || last===id) return apply();
    const group=document.createElement('div');
    group.className='harbor-film';
    const frames=layers.map(picture);
    if(frames.length>1) frames[1].style.opacity=layers[1].weight;
    group.append(...frames);
    const first=!container.querySelector('.harbor-film');
    if(first) container.append(group);
    const result=await Promise.allSettled(frames.map(f=>f.decode?f.decode():Promise.all([...f.children].map(img=>img.decode()))));
    if(token!==generation) return;
    if(result.some(entry=>entry.status==='rejected')){
      const loaded=frames.find((_,i)=>result[i].status==='fulfilled');
      if(loaded){loaded.style.opacity=1;group.replaceChildren(loaded);}
      else if(first){
        group.replaceChildren();
        const fallback=document.createElement('template');
        fallback.innerHTML=container.querySelector('noscript').textContent;
        group.append(fallback.content);
        return apply();
      } else return;
    } else last=id;
    fade?.finish();
    apply();
    if(!first && !still() && group.animate){
      const old=container.querySelectorAll('.harbor-film');
      container.append(group);
      fade=group.animate([{opacity:0},{opacity:1}],{duration:1650,easing:'cubic-bezier(.42,0,.24,1)'});
      fade.onfinish=()=>old.forEach(frame=>frame.remove());
    } else container.replaceChildren(container.querySelector('noscript'),group);
  };
}

export function setupLight(still, motion, mix){
  const root=document.documentElement;
  const page=document.body.dataset.page;
  const narrow=matchMedia('(max-width: 700px)');
  const clocks=[...document.querySelectorAll('.harbor-clock')];
  const paint=landscape(document.querySelector('[data-landscape]'),still);
  let preview=read(),timer;
  const two=value=>String(value).padStart(2,'0');
  function tick(){
    clearTimeout(timer);
    if(document.hidden) return;
    const date=new Date();
    const plan=lightPlan(date,preview,page,narrow.matches);
    const {auto,phase,weights}=plan;
    if(auto && preview){
      preview=null;
      try{sessionStorage.removeItem(key);}catch{}
    }
    const time=two(date.getHours())+':'+two(date.getMinutes());
    for(const clock of clocks){
      clock.hidden=false;
      clock.dataset.phase=phase;
      clock.querySelector('select').value=auto?'auto':phase;
      clock.querySelector('b').textContent=auto?time:names[phase];
      clock.title=auto?'Luz del puerto · '+names[phase]+' · Hora local':'Vista previa · '+names[phase];
    }
    mix?.(plan);
    const apply=()=>{
      root.dataset.light=phase;
      if(weights.day || weights.dawn) root.style.setProperty('--day-map','url(/assets/luz/mapa.webp)');
      if(weights['sky-night']) root.style.setProperty('--moon-coast','url(/assets/luz/faro.webp)');
      for(const [name,value] of Object.entries(weights)) root.style.setProperty('--'+name,String(value));
    };
    if(!root.dataset.light) apply();
    paint(plan.layers,apply);
    const nextMinute=60000-(date.getTime()%60000);
    timer=setTimeout(tick,auto?nextMinute:Math.min(nextMinute,preview.until-date.getTime()));
  }
  for(const clock of clocks) clock.querySelector('select').onchange=event=>{
    const phase=event.target.value;
    preview=phase==='auto'?null:{phase,until:Date.now()+300000};
    try{
      if(preview) sessionStorage.setItem(key,JSON.stringify(preview));
      else sessionStorage.removeItem(key);
    }catch{ /* Preview remains usable even with browser storage disabled. */ }
    tick();
  };
  if(page==='shop') narrow.addEventListener('change',tick);
  motion?.onChange(stopped=>{
    if(stopped) for(const a of document.querySelector('[data-landscape]')?.getAnimations({subtree:true})||[]) if(a.effect?.getTiming().iterations!==Infinity)a.finish();
  });
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pagehide',()=>clearTimeout(timer));
  window.addEventListener('pageshow',e=>{if(e.persisted){preview=read();tick();}});
  tick();
}
