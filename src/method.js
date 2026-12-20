import './method.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function setupMethod(motion) {
  const section = document.querySelector('#historia');
  const get = selector => section.querySelector(selector);
  const frame = get('.night-frame');
  const lines = [...section.querySelectorAll('.night-lines article')];
  const steps = [...section.querySelectorAll('.night-steps button')];
  const words = get('.night-words');
  const dialogue = [words.textContent, 'Ayer subrayé esta frase…', 'Todos me estaban mirando.', 'Solo quería contártelo…', 'Sí. Me daba miedo que se rieran.'];
  let scene = -1, effect, ambience, observer, visible = false;
  const chapter = () => Math.min(scene, 2);
  const sync = () => ambience?.paused(!visible || document.hidden);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(frame);
  // The other poses start hidden. Decode them as the pier approaches.
  const warmup = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    frame.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
    warmup.disconnect();
  }, {rootMargin:'500px'});
  warmup.observe(frame);
  document.addEventListener('visibilitychange', sync);

  function show(next, byHand = false) {
    if (scene === next) return;
    const former = scene;
    scene = next;
    effect?.revert();
    frame.dataset.scene = next;
    lines.forEach((line, i) => { line.hidden = next !== i; });
    steps.forEach((button, i) => {
      if (chapter() === i) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    words.textContent = dialogue[next];
    const title = lines[next].querySelector('h3');
    if (byHand) {
      title.tabIndex = -1;
      title.focus({preventScroll:true});
    }
    if (motion.stopped || former === -1) return;
    effect = gsap.context(() => {
      const beat = gsap.timeline({defaults:{ease:'power3.out'}});
      beat.from(lines[next].children, {y:15,opacity:0,duration:.48,stagger:.07},0)
        .from(words, {scale:.88,y:7,opacity:0,duration:.44,ease:'back.out(1.45)'},.17)
        .from('.night-pan', {scale:1.04,duration:1.2,ease:'power2.out'},0);
      if (next === 1 || next === 4) {
        const destination = next === 1 ? {xPercent:90,yPercent:-340} : {xPercent:520,yPercent:-220};
        beat.fromTo('.night-spark', {opacity:0,scale:.4}, {opacity:1,scale:1.55,duration:.35,ease:'sine.out'},.16)
          .to('.night-spark',{...destination,rotation:135,duration:.94,ease:'power2.inOut'},.27)
          .to('.night-spark',{opacity:0,scale:.42,duration:.36},1);
      }
      if (next === 1) {
        beat.from('.night-duo',{scale:.93,rotation:-2,duration:.67},0);
      } else {
        const sign = next === 3 ? -1 : 1;
        beat.from('.otter',{rotation:-4*sign,xPercent:-3*sign,duration:.64},0)
          .from('.fox',{rotation:5*sign,xPercent:4*sign,duration:.73},.09);
        if (next === 4) beat.to('.otter',{rotation:3,y:3,duration:.24,yoyo:true,repeat:1,ease:'sine.inOut'},.69);
      }
    }, frame);
  }

  // The sticky stage tracks native scrolling. Clicking a chapter positions it
  // inside the same interval. No wheel/touch interception or forced snapping.
  function mode(stopped) {
    effect?.revert();
    ambience?.revert();
    observer?.kill();
    observer = ambience = null;
    section.classList.toggle('has-scroll', !stopped);
    if (stopped) return;
    ambience = gsap.timeline({repeat:-1,yoyo:true,defaults:{ease:'sine.inOut'}});
    ambience.to('.night-pan i',{opacity:.15,scale:.6,stagger:.24,duration:1.45},0)
      .to('.night-light',{opacity:.36,scale:1.4,duration:1.9,repeat:1,yoyo:true},0)
      .to('.otter .p-rig',{rotation:1.55,duration:2,repeat:1,yoyo:true},0)
      .to('.fox img',{rotation:-1.9,duration:1.78,repeat:1,yoyo:true},.28)
      .to('.night-duo',{rotation:.92,duration:2,repeat:1,yoyo:true},0);
    sync();
    function follow(self) {
      if (section.offsetHeight <= frame.offsetHeight) return;
      const index = Math.min(2, Math.floor(self.progress * 3));
      if (index !== chapter()) show(index);
    }
    observer = ScrollTrigger.create({
      trigger:section, start:()=>'top '+getComputedStyle(frame).top,
      end:()=>'+='+Math.max(1, section.offsetHeight - frame.offsetHeight),
      onUpdate:follow, onRefresh:follow
    });
  }
  section.addEventListener('click', event => {
    const button = event.target.closest('button[data-scene]');
    if (!button) return;
    const next = Number(button.dataset.scene);
    if (observer && section.offsetHeight > frame.offsetHeight && chapter() !== Math.min(next,2)) {
      const fraction = [0,.5,.82][Math.min(next,2)];
      scrollTo({top:observer.start + fraction*(observer.end-observer.start),behavior:'instant'});
    }
    show(next, true);
  });
  section.classList.add('is-ready');
  show(0);
  mode(motion.stopped);
  motion.onChange(mode);
}
