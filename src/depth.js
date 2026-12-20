import { setupFaces } from './faces.js';
import './depth.css';

// Both plates have identical registration. The outer frame keeps the
// existing crop and lighting, the actor moves around his point of contact.
export function portrait(name,alt=''){
  return `<span class="p-scene p-${name}">
    <img class="p-back" src="/assets/planos/${name}.webp" loading="lazy" alt="">
    <img class="p-actor" src="/assets/planos/${name}-peter.webp" loading="lazy" alt="${alt}">
  </span>`;
}

export function depthMotion(motion){
  setupFaces(motion);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let x=0,y=0,frame;
  const draw=()=>{
    frame=0;
    if(document.hidden || reduced.matches || motion?.stopped)return;
    for(const node of document.querySelectorAll('.p-scene')){
      const r=node.getBoundingClientRect();
      if(!r.width || r.bottom<0 || r.top>innerHeight)continue;
      const scroll=Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight));
      node.style.setProperty('--look',(x*.9+scroll*.65).toFixed(2)+'deg');
      node.style.setProperty('--sway',(x*.38).toFixed(2)+'%');
      node.style.setProperty('--rise',(y*.26+scroll*.56).toFixed(2)+'%');
    }
  };
  const queue=()=>{if(!frame && !motion?.stopped && !reduced.matches)frame=requestAnimationFrame(draw);};
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    x=e.clientX/innerWidth*2-1;
    y=e.clientY/innerHeight*2-1;
    queue();
  },{passive:true});
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget){x=y=0;queue();}});
  document.addEventListener('scroll',queue,{passive:true,capture:true});
  window.addEventListener('resize',queue);
  motion?.onChange(queue);
}
