import { voiceButton, ending } from './voice.js';
import { portrait } from './depth.js';
import { sound } from './sound.js';
import { gsap } from 'gsap';
import { stamp } from './club-seals.js';
import { collectLetter, mailbox } from './mailbox.js';
import './post.css';

export const miniature='<span class="post-mini" aria-hidden="true"><i></i></span>';
const wax=`<svg viewBox="0 0 120 120" class="post-wax" aria-hidden="true">
 <defs>
  <linearGradient id="post-rim" x2=".28" y2="1"><stop stop-color="#ffac69"/><stop offset=".14" stop-color="#d6451b"/><stop offset=".38" stop-color="#9d180c"/><stop offset=".7" stop-color="#691009"/><stop offset=".93" stop-color="#dc4820"/><stop offset="1" stop-color="#700b07"/></linearGradient>
  <radialGradient id="post-red" cx=".35" cy=".2" r=".83"><stop stop-color="#ef5d2f"/><stop offset=".5" stop-color="#c3210e"/><stop offset=".95" stop-color="#8b0d06"/><stop offset="1" stop-color="#ec5427"/></radialGradient>
  <path id="post-rose" d="M60 25 65 51 84 36 69 55 95 60 69 65 84 84 65 69 60 95 55 69 36 84 51 65 25 60 51 55 36 36 55 51Z"/>
 </defs>
 <path fill="url(#post-rim)" stroke="#740e08" stroke-width="1.5" d="M8 63Q1 44 14 33C18 27 16 21 29 16Q36 6 50 9Q64 2 76 8C92 9 91 18 105 27Q119 40 112 57C112 70 119 79 103 91Q98 109 79 108Q66 118 48 111C39 112 26 110 20 99Q5 90 8 77Z"/>
 <circle cx="60" cy="61" r="46" fill="#6a0a04" stroke="#f8713c" stroke-width="2"/>
 <circle cx="60" cy="60" r="43" fill="url(#post-red)"/>
 <circle cx="60" cy="60" r="38" stroke="#ffac5c" stroke-width="2" stroke-dasharray="1 4" fill="none"/>
 <use href="#post-rose" y="2" fill="#720c05" stroke="#740c04" stroke-width="2"/>
 <use href="#post-rose" fill="#ffbf64" stroke="#ffe292" stroke-width=".6"/><circle cx="60" cy="60" r="4" fill="#9d1c09"/>
 <path d="M16 43Q29 10 69 11M44 106Q94 118 107 69" fill="none" stroke="#ff9963" stroke-width="2" opacity=".8"/>
</svg>`;
const autograph=`<svg class="post-sign" aria-label="Peter" role="img" viewBox="0 0 160 64" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">
 <path d="M12 43 Q22 22 35 14 Q24 24 13 55 M6 29 C0 19 43 -2 50 13 C55 24 22 36 22 30 Q24 28 27 29"/>
 <path d="M32 43 C63 30 49 26 43 34 S39 55 58 38 L84 5 Q42 64 72 43 C102 20 76 30 76 43 Q77 55 101 31 L93 46 Q105 26 112 30 C108 41 125 35 136 29 M52 26 Q89 23 99 19"/>
 <path d="M26 57 Q79 48 152 48"/>
</svg>`;
const envelope=`<span class="post-pack" aria-hidden="true">
 <span class="post-back"></span>
 <span class="post-slip"><i>✴</i> LECTORLAB</span>
 <span class="post-pocket"><i></i><b></b><em></em></span>
 <span class="post-flap"><i></i><b></b></span>${wax}
 <span class="post-address">Para ti</span>
 <span class="post-origin">BERMEO &nbsp; · &nbsp; BIZKAIA</span>
</span>`;
const archive='/pasaporte/?pagina=cartas';
const closeIcon='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';

export function setupPost(volumes,motion,onClose){
  const dialog=document.createElement('dialog');
  dialog.className='post';
  dialog.setAttribute('aria-labelledby','post-label');
  document.body.append(dialog);
  const el=sel=>dialog.querySelector('.post-'+sel);
  let timeline,room,opener,letter,phase;
  function show(id,source){
    if(dialog.open) return;
    letter=mailbox(volumes).find(v=>v.id===id);
    if(!letter)return;
    opener=source;
    phase='sealed';
    dialog.dataset.phase=phase;
    const {book,number,subject,body,ps,step}=letter;
    const inAlbum=!!onClose;
    const destination=id==='puerto'?'/habilidades/':id==='sample'?'/?muestra='+(letter.page||2):'/habilidades/?lectura='+id;
    const action=id==='puerto'?'Elegir un libro':id==='sample'?'Volver a la página '+(letter.page||2):step==='challenge'?'Retomar el reto':step==='won'?'Ver mi sello':step==='question'?'Responder':'Seguir leyendo';
    dialog.innerHTML=`<div class="post-stage">
      <div class="post-view" aria-hidden="true">${portrait('carta')}<i></i></div>
      <button class="post-close" type="button" aria-label="Cerrar la carta">${closeIcon}</button>
      <div class="post-desk">
        <div class="post-intro">
          <div class="post-eyebrow">Desde el faro &nbsp; · &nbsp; N.º ${number}</div>
          <h2 id="post-label">Una carta <em>de Peter</em></h2>
          <p>${book}</p>
        </div>
        <button class="post-open" type="button" autofocus>
          ${envelope}<span class="post-sparks" aria-hidden="true">${"<i></i>".repeat(16)}</span><span class="post-prompt">Abrir el sobre <span aria-hidden="true">↗</span></span>
        </button>
        <div class="post-read" hidden>
          <article class="post-page" tabindex="-1" aria-labelledby="post-subject">
            <div class="post-head"><div>Bermeo &nbsp; · &nbsp; Carta ${number}<strong>${book}</strong></div>
            <div class="post-ink" aria-hidden="true">${stamp(id)||'<span>✴</span>'}<i>BERMEO<br>✴<br>PUERTO</i></div></div>
            <h2 id="post-subject">${subject}</h2>
            <p>${body}</p>
            <p class="post-ps"><b>P. D.</b> ${ps}</p>
            <div class="post-end">${autograph}</div>
          </article>
          <div class="post-actions">
            <a href="${destination}">${action} →</a>
            ${inAlbum?'<button type="button" class="post-file">Mis cartas</button>':'<a class="post-file" href="'+archive+'">Mis cartas</a>'}
          </div>
          <div class="post-status" role="status"></div>
        </div>
      </div>
    </div>`;
    el('end').prepend(voiceButton(id,['body',ending(letter)]));
    dialog.showModal();
    dialog.scrollTop=0;
    el('open').focus({preventScroll:true});
    el('close').onclick=()=>dialog.close();
    el('open').onclick=unfold;
    let touch;
    el('open').ontouchstart=e=>{touch=e.touches.length===1 ? e.touches[0] : null;};
    el('open').ontouchend=e=>{
      if(!touch || e.touches.length)return;
      const end=e.changedTouches[0],dy=touch.clientY-end.clientY;
      if(dy>42 && dy>Math.abs(end.clientX-touch.clientX)*1.3)unfold();
      touch=null;
    };
    if(inAlbum)el('file').onclick=()=>dialog.close();
    if(motion.stopped)return;
    room=gsap.timeline({defaults:{ease:'power3.out'}})
      .from(el('view'),{scale:1.07,duration:1.9})
      .from(el('intro'),{opacity:0,y:-10,duration:.52},0)
      .from(el('pack'),{y:68,rotation:10,rotationX:36,opacity:0,duration:.95,ease:'back.out(1.13)'},.04)
      .from(el('prompt'),{y:10,opacity:0,duration:.46},.5);
  }
  function finish(){
    if(phase!=='opening')return;
    phase='read';
    dialog.dataset.phase=phase;
    el('open').hidden=true;
    el('intro').hidden=true;
    dialog.setAttribute('aria-labelledby','post-subject');
    el('page').focus({preventScroll:true});
    el('status').textContent=collectLetter(letter)?'Guardada en tu pasaporte':'El navegador no ha permitido guardar la carta.';
  }
  function unfold(){
    if(phase!=='sealed')return;
    phase='opening';
    dialog.dataset.phase=phase;
    room?.progress(1);
    el('read').hidden=false;
    el('read').inert=true;
    const reveal=()=>{el('read').inert=false;finish();};
    if(motion.stopped){sound('paper');return reveal();}
    const pack=el('pack'), slip=el('slip'), paper=el('page');
    const page=paper.getBoundingClientRect(), start=slip.getBoundingClientRect();
    const dy=Math.min(start.height*.69,innerHeight*.19);
    const spark=el('sparks').children;
    const signature=paper.querySelectorAll('.post-sign path');
    signature.forEach(path=>gsap.set(path,{strokeDasharray:path.getTotalLength(),strokeDashoffset:path.getTotalLength()}));
    // The seal lifts first. The flap crosses the fold edge-on. Pull the sheet
    // above the pocket before revealing the text and signing in ink.
    timeline=gsap.timeline({defaults:{ease:'power2.inOut'},onComplete:reveal})
      .call(()=>sound('wax'),[],.18)
      .call(()=>sound('paper',-1),[],.82)
      .call(()=>sound('nib',1),[],1.99)
      .to(el('prompt'),{opacity:0,y:8,duration:.22},0)
      .to(el('intro'),{opacity:0,y:-20,duration:.36},.1)
      .to(el('wax'),{scale:.91,duration:.12},0)
      .to(el('wax'),{scale:1.24,rotation:-17,y:-12,duration:.22},.12)
      .to(el('wax'),{y:85,x:32,rotation:24,opacity:0,duration:.42},.32)
      .fromTo(spark,{opacity:0,scale:.1},{opacity:1,scale:i=>i%3===0?1.18:.75,duration:.19,stagger:.009},.26)
      .to(spark,{x:i=>Math.cos(i*2.4)*start.width*(.21+i*.024),y:i=>Math.sin(i*2.4)*start.height*.65-54,rotation:90,duration:1,ease:'power2.out'},.26)
      .to(spark,{opacity:0,duration:.42,stagger:.014},.63)
      .to(el('address'),{opacity:0,duration:.22},.2)
      .to(pack,{y:dy*.36,rotation:0,duration:.68},.1)
      .to(el('flap'),{rotationX:180,duration:.76},.34)
      .set(el('flap'),{zIndex:0},.72)
      .to(slip,{y:-dy*1.22,duration:.56},.82)
      .to(pack,{y:dy*1.87,duration:.5},1.34)
      .to(slip,{y:-dy*2.73,duration:.5},1.34)
      .to(pack,{opacity:0,duration:.33},1.37)
      .fromTo(paper,{opacity:0,y:start.top+start.height/2-page.top-page.height/2-dy*.86,scaleX:start.width/page.width,scaleY:start.height/page.height,rotation:-2},
        {opacity:1,y:0,scaleX:1,scaleY:1,rotation:0,duration:.79,clearProps:'transform,opacity'},1.25)
      .from(paper.children,{opacity:0,y:8,duration:.42,stagger:.07,ease:'power2.out'},1.55)
      .to(signature,{strokeDashoffset:0,duration:.47,stagger:.17,ease:'power1.out'},1.99)
      .from([el('actions'),el('status')],{opacity:0,y:6,duration:.3},2.12);
  }
  window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close();});
  const settle=()=>{room?.progress(1);timeline?.progress(1);};
  motion.onChange(stopped=>{if(stopped)settle();});
  window.addEventListener('resize',()=>{if(dialog.open && phase==='opening')settle();});
  dialog.addEventListener('close',()=>{
    timeline?.kill();room?.kill();timeline=room=null;
    dialog.setAttribute('aria-labelledby','post-label');
    dialog.replaceChildren();
    if(phase==='read' && onClose){onClose(letter.id);opener=null;}
    if(opener?.isConnected)opener.focus({preventScroll:true});
    window.dispatchEvent(new Event('lectorlab:mail'));
  });
  return show;
}
