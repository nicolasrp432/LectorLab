import './studio.css';
import { gsap } from 'gsap';
import { setupReader } from './reader.js';
import { downloadFile } from './learning-core.js';

// Public examples drawn from the theatre scene in the free chapter.
const samples = [
  ['Recuerda', '¿Qué frenaba el montaje?', 'La puerta era demasiado pequeña para sacar el decorado.'],
  ['Cambia de caso', '¿Cómo cambiarías «¿Todo listo?»?', '«Si hoy tuviéramos que entregar el proyecto, ¿qué nos frenaría?»'],
  ['Pruébalo', '¿Qué dato cambiaría tu decisión?', 'Si el decorado no cabe, desmóntalo. Si faltan manos, pide ayuda.']
];

export function setupStudio(motion) {
  const root = document.querySelector('.studio');
  const get = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  const controls = all('.studio-switch button');
  const props = all('.studio-props > *');
  const peter = all('.studio-peter img');
  const copy = all('.studio-copy > div');
  const dialog = document.querySelector('#dusk-reader');
  const card = get('.studio-card');
  const paper = get('.studio-card-paper');
  const faces = all('.studio-face');
  const next = get('#studio-next');
  const skip = get('#studio-skip');
  const note = get('#studio-note');
  const question = get('#studio-question');
  const pause = get('.studio-motion');
  const toggle = document.querySelector('#motion-toggle');
  let active=0, index=0, reverse=false, visible=false;
  let ambient, entrance, change, flip;
  const sync = () => ambient?.paused(!visible || document.hidden || dialog.open);
  setupReader(motion,dialog,props[0],sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(root);
  dialog.addEventListener('close',sync);
  document.addEventListener('visibilitychange',sync);
  pause.hidden=!toggle;
  pause.onclick=()=>toggle?.click();
  get('.studio-switch').hidden=false;

  function choose(i) {
    if (i===active) return;
    change?.revert();
    entrance?.revert();
    const direction = i>active?1:-1;
    active=i;
    root.dataset.view=i;
    controls.forEach((button,j)=>{
      button.setAttribute('aria-pressed',String(i===j));
      props[j].hidden=peter[j].hidden=copy[j].hidden=i!==j;
    });
    if(motion.stopped) return;
    change=gsap.context(()=>{
      gsap.timeline({defaults:{ease:'power3.out'}})
        .from(props[i],{duration:.62,xPercent:18*direction,rotation:7*direction,scale:.91,opacity:.35},0)
        .from(peter[i].parentElement,{rotation:-5*direction,scale:.955,y:7,duration:.64},0)
        .from(copy[i].children,{y:10,opacity:0,duration:.38,stagger:.042},0)
        .from('.studio-window',{scale:1.034,duration:1.1},0);
    },root);
  }
  controls.forEach((button,i)=>{
    button.addEventListener('click',()=>choose(i));
    button.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const n=(i+(e.key==='ArrowRight'?1:-1)+controls.length)%controls.length;
      controls[n].focus({preventScroll:true});
      choose(n);
    });
  });
  const fromSample=()=>{
    choose(1);
    root.scrollIntoView({behavior:'instant'});
    controls[1].focus({preventScroll:true});
  };
  dialog.querySelectorAll('a[href="#tarjetas"]').forEach(link=>link.addEventListener('click',e=>{
    e.preventDefault();
    fromSample();
  }));
  function render(){
    faces[0].querySelector('small').textContent='LECTORLAB · 0'+(index+1)+' / 03';
    faces.forEach((face,i)=>{
      face.querySelector('strong').textContent=samples[index][i+1];
      face.setAttribute('aria-hidden',String(i!==Number(reverse)));
    });
    card.setAttribute('aria-pressed',String(reverse));
    next.textContent=reverse?'Ver pregunta':'Ver respuesta';
    skip.textContent=index===2?'Abrir cuaderno →':'Siguiente tarjeta →';
    get('#studio-count').textContent=samples[index][0]+' · '+(index+1)+' de 3 · '+(reverse?'Respuesta':'Pregunta');
  }
  function revealCard(){
    const rect=card.getBoundingClientRect();
    if(rect.top<80 || rect.bottom>innerHeight) {
      root.scrollIntoView({behavior:motion.stopped?'instant':'smooth'});
    }
  }
  function turn(){
    revealCard();
    reverse=!reverse;
    render();
    flip?.progress(1).kill();
    flip=gsap.to(paper,{rotationY:reverse?180:0,duration:motion.stopped?0:.61,ease:'power2.inOut'});
  }
  card.onclick=next.onclick=turn;
  skip.onclick=()=>{
    if(index===2){
      choose(2);
      controls[2].focus({preventScroll:true});
      index=0;
    }else { index++; revealCard(); }
    flip?.progress(1).kill();
    reverse=false;
    gsap.set(paper,{rotationY:0});
    render();
    if(active===1&&!motion.stopped){
      flip=gsap.fromTo(paper,{xPercent:15,rotation:7,opacity:.3},{xPercent:0,rotation:0,opacity:1,duration:.49,ease:'power3.out'});
    }
  };
  render();
  props[2].onclick=()=>question.focus();
  question.oninput=()=>{
    question.setCustomValidity('');
    note.querySelector('small').textContent='Descarga un TXT en tu dispositivo.';
  };
  note.onsubmit=e=>{
    e.preventDefault();
    if(!question.value.trim()){
      question.setCustomValidity('Escribe una pregunta para esta semana.');
      question.reportValidity();
      return;
    }
    downloadFile('Mi-pregunta-LectorLab.txt',[
      'Después de leer · LectorLab','Día 1 · Mi pregunta','',question.value.trim(),'',
      '¿Qué dato podría hacerme cambiar de opinión?','','¿Cuándo voy a probarlo?','','Día 7 · ¿Qué ocurrió?',''
    ].join('\n'));
    note.querySelector('small').textContent='Revisa tus descargas. Vuelve a tu pregunta en siete días.';
  };
  function animate(stopped) {
    pause.setAttribute('aria-pressed',String(stopped));
    pause.setAttribute('aria-label',(stopped?'Activar':'Pausar')+' animaciones');
    change?.revert();
    entrance?.revert();
    ambient?.revert();
    flip?.progress(1);
    ambient=null;
    if(stopped)return;
    ambient=gsap.timeline({repeat:-1,yoyo:true,defaults:{ease:'sine.inOut'}});
    ambient.to('.studio-window i',{x:14,y:-40,opacity:.08,duration:4,stagger:.16},0)
      .to('.studio-haze',{opacity:.52,scale:1.08,duration:3.2,repeat:1,yoyo:true},0)
      .to('.studio-peter',{rotation:1.45,duration:2.1,repeat:2,yoyo:true},0);
    sync();
  }
  motion.onChange(animate);
  animate(motion.stopped);
  if(location.hash==='#tarjetas')fromSample();
  else if(!motion.stopped)entrance=gsap.context(()=>{
    gsap.timeline({defaults:{ease:'power3.out'}})
      .from('.studio-window',{scale:1.07,duration:2.2},0)
      .from('.studio-binding',{rotationY:-46,rotationZ:6,y:12,duration:1.28},0)
      .from('.studio-copy',{y:15,opacity:.72,duration:.9},0)
      .from(peter[0].parentElement,{rotation:-4,y:9,duration:1},0)
      .fromTo('.studio-binding i',{xPercent:-125},{xPercent:145,duration:1.24,ease:'sine.inOut'},.45);
  },root);
}
