/** Home: a scroll-led story. All chapters remain readable without animation. */
import { motion } from './common.js';
import './narrative.css';
import { setupCover } from './cover.js';
import { setupMethod } from './method.js';
import './first-practice.js';
import { setupAtlas } from './atlas.js';
import { setupVoyage } from './voyage.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { animate, hover } from 'motion';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
setupVoyage(motion);
setupAtlas(motion);
setupCover(motion);
setupMethod(motion);
let context;
let removeHover = () => {};
const feedback = new Map();
function buildMotion(stopped) {
  removeHover();
  feedback.forEach(animation => animation.cancel());
  feedback.clear();
  context?.revert();
  context = null;
  document.querySelectorAll('.path-card').forEach(el => el.style.removeProperty('transform'));
  if (stopped) return;
  context = gsap.context(() => {
    const path = document.getElementById("rocket-path");
    const pathLength = path.getTotalLength();
    const flight = { trigger: '.rocket-stage', start: 'top 75%', end: 'bottom 40%', scrub: .65, invalidateOnRefresh: true };
    gsap.set('#rocket', { opacity: 1 });
    gsap.fromTo('#rocket',
      { motionPath: { path, align: path, alignOrigin: [.5, .5], autoRotate: 90, start: 0, end: 0 } },
      { motionPath: { path, align: path, alignOrigin: [.5, .5], autoRotate: 90, start: 0, end: 1 }, ease: 'none', scrollTrigger: flight });
    gsap.fromTo(path, { strokeDasharray: pathLength, strokeDashoffset: pathLength },
      { strokeDashoffset: 0, ease: 'none', scrollTrigger: { ...flight } });
  });
  const run = (el, y) => {
    if (motion.stopped) return;
    feedback.get(el)?.stop();
    const animation = animate(el, { y }, { type: 'spring', stiffness: 240, damping: 24 });
    feedback.set(el, animation);
  };
  removeHover = hover('.path-card', el => {
    run(el, -5);
    return () => run(el, 0);
  });
}
motion.onChange(buildMotion);
buildMotion(motion.stopped);
document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener('pagehide', () => { removeHover(); feedback.forEach(a => a.cancel()); context?.revert(); });

addEventListener('pageshow', event => { if (event.persisted) buildMotion(motion.stopped); });
