import { gesture } from './peter-motion.js';
import { voiceButton, stopVoice } from './voice.js';
import { setupHomecoming } from './homecoming.js';
import './coast.css';
import { setupReader } from './reader.js';
import { gsap } from 'gsap';

export function setupCover(motion) {
  const root = document.querySelector('#inicio');
  const get = selector => root.querySelector(selector);
  const toggle = get('.dusk-motion');
  const dialog = document.querySelector('#dusk-reader');
  const scene = get('.dusk-scene');
  const book = get('.dusk-book');
  const volume = get('.dusk-volume');
  const paused = document.getElementById('motion-toggle');
  toggle.hidden = !paused;
  toggle.onclick = ()=>paused?.click();
  const hello = get('.dusk-hello');
  const reply = get('.dusk-hi');
  const welcome = setupHomecoming(root,dialog,motion);
  hello.hidden = false;
  let ctx, activity, greeting;
  function greet(open) {
    if(open) welcome.stop();
    greeting?.revert();
    hello.setAttribute('aria-expanded',String(open));
    if(open){
      const key=root.classList.contains('has-return')?'vuelta':'hola';
      reply.append(voiceButton('muelle',[key]));
    }else{
      stopVoice(reply);
      reply.querySelector('.p-voice')?.remove();
    }
    reply.hidden = !open;
    if (!open || motion.stopped) return;
    gesture(otter,'hello');
    greeting = gsap.context(()=>{
      gsap.timeline()
        .from(reply,{y:9,scale:.72,opacity:0,duration:.42,ease:'back.out(1.7)'},.12)
        .fromTo('.dusk-open svg',{rotation:-12},{rotation:12,repeat:3,yoyo:true,duration:.18},.35)
        .to('.dusk-open svg',{rotation:0,duration:.2});
    },root);
  }
  hello.onclick = ()=>greet(reply.hidden);
  const otter=get('.dusk-peter');
  const page=get('.dusk-turn');
  hello.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse' && !motion.stopped)gesture(otter,'near');
  });
  page.onclick=()=>{
    if(!reply.hidden)greet(false);
    gesture(otter,'turn');
  };
  otter.addEventListener('focusout',e=>{
    if(e.relatedTarget && !otter.contains(e.relatedTarget) && !reply.hidden)greet(false);
  });
  otter.addEventListener('keydown',e=>{ if(e.key==='Escape'){hello.focus();greet(false);} });
  document.addEventListener('pointerdown',e=>{
    if(!reply.hidden && !otter.contains(e.target))greet(false);
  });
  let inView = true;
  const sync = () => {
    activity?.paused(!inView || document.hidden || dialog.open);
    if(!inView && !reply.hidden)greet(false);
  };
  new IntersectionObserver(([entry])=>{ inView=entry.isIntersecting; sync(); }).observe(scene);
  document.addEventListener('visibilitychange',sync);
  dialog.addEventListener('close',sync);
  setupReader(motion,dialog,book,sync);
  function motionMode(stopped) {
    toggle.setAttribute('aria-pressed',String(stopped));
    toggle.setAttribute('aria-label',(stopped?'Activar':'Pausar')+' animaciones de la web');
    page.hidden=stopped;
    greeting?.revert();
    ctx?.revert();
    activity=null;
    if(stopped) return;
    ctx=gsap.context(()=>{
      // Render a complete still immediately. The lens, the cast and the type
      // settle at different rates, without an opaque loading screen.
      const enter = gsap.timeline({defaults:{ease:'power3.out'}});
      enter.from('.dusk-pan',{scale:1.074,duration:2.5,ease:'power2.out'})
        .from('.dusk-cast',{y:13,scale:.972,transformOrigin:'70% 86%',duration:1.56},0)
        .from('.chapter-copy h1 > *',{y:15,opacity:.76,duration:.95,stagger:.09},0)
        .from('.chapter-lead,.hero-actions',{y:11,opacity:.72,duration:.88,stagger:.07},.06)
        .from(volume,{rotationY:-42,rotationZ:4,duration:1.32},0)
        .fromTo('.dusk-jacket i',{xPercent:-125,x:0},{xPercent:135,duration:1.28,ease:'power2.inOut'},.45);
      activity=gsap.timeline({repeat:-1});
      activity.to('.dusk-peter .p-rig',{rotation:.8,transformOrigin:'58% 96%',y:-3,ease:'sine.inOut',yoyo:true,duration:2,repeat:7},0)
        .fromTo('.dusk-ray',{rotation:9,opacity:.08},{rotation:-12,opacity:.68,yoyo:true,repeat:3,duration:4,ease:'sine.inOut'},0)
        .fromTo('.dusk-lamp',{scale:.85,opacity:.75},{scale:1.22,opacity:1,repeat:7,yoyo:true,duration:2,ease:'sine.inOut'},0)
        .to('.dusk-gulls',{xPercent:37,yPercent:-19,duration:8,ease:'sine.inOut',yoyo:true,repeat:1},0)
        .to('.dusk-gulls path',{scaleY:.35,transformOrigin:'50% 100%',duration:.5,yoyo:true,repeat:29,stagger:.045,ease:'sine.inOut'},0)
        .to('.dusk-motes i',{x:14,y:-36,opacity:.05,stagger:.13,repeat:3,yoyo:true,ease:'sine.inOut',duration:3.4},0)
        .to('.dusk-water i',{opacity:.09,scaleX:.35,stagger:.085,duration:.75,repeat:19,yoyo:true,ease:'sine.inOut'},0)
        .fromTo('.dusk-open',{scale:.97},{scale:1.09,duration:.64,repeat:1,yoyo:true,ease:'sine.inOut'},2);
      sync();
      gsap.to('.dusk-peter .p-rig',{yPercent:6,ease:'none',scrollTrigger:{
        trigger:root,start:'top top',end:'bottom top',scrub:.6
      }});
      const move = gsap.quickTo('.dusk-peter .p-rig','x',{duration:.85,ease:'power2.out'});
      const sky = gsap.quickTo('.dusk-gulls','x',{duration:1.2,ease:'power2.out'});
      const turn = gsap.quickTo(volume,'rotationY',{duration:.52,ease:'power3.out'});
      const lift = gsap.quickTo(volume,'y',{duration:.52,ease:'power3.out'});
      function pointer(e) {
        if(e.pointerType!=='mouse'||dialog.open) return;
        const x=(e.clientX/innerWidth-.5)*2;
        move(x*6);
        sky(-x*16);
        const over=book.contains(e.target);
        turn(over?-8:-23+x*3);
        lift(over?-7:0);
      }
      function reset() {move(0);sky(0);turn(-23);lift(0);}
      root.addEventListener('pointermove',pointer);
      root.addEventListener('pointerleave',reset);
      return ()=>{root.removeEventListener('pointermove',pointer);root.removeEventListener('pointerleave',reset);};
    },root);
  }
  motion.onChange(motionMode);
  motionMode(motion.stopped);
  welcome.arrive();
}
