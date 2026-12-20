import './first-practice.css';
import { markVisited } from './passport-keys.js';
import { motion } from './common.js';
import { setupWelcome } from './welcome.js';

// Only the souvenir is local. The sample never writes to the app.
const card = document.querySelector('.ll-case');
const title = document.getElementById('ll-case');
const scene = document.getElementById('ll-scene');
const start = document.getElementById('ll-start');
const answers = document.getElementById('ll-answers');
const result = document.getElementById('ll-result');
const introduction = title.textContent;
const memo = card.querySelector('.ll-guide');
const sparks = card.querySelector('.ll-sparks');
const anims = new Set();
const reward = result.querySelector('.ll-continue');
const { collect, appLink, closeWelcome } = setupWelcome(reward, motion);
const opening = document.querySelector('.ll-opening');
document.body.append(opening);
const harbour = result.querySelector('.ll-harbour');
const view = harbour.querySelector('.ll-view');
const caption = card.querySelector('#ll-caption');
const note = card.querySelector('.ll-destination');
let discovered = false;

function lookFrom(quay) {
  harbour.classList.toggle('at-quay', quay);
  harbour.querySelector('[role="status"]').textContent = quay
    ? 'Desde el muelle, el reloj desaparece. ¿Por qué?'
    : 'Desde el museo ves un reloj entre dos mástiles.';
  view.textContent = quay ? 'Volver al museo' : 'Ir al muelle';
}
view.addEventListener('click', () => lookFrom(!harbour.classList.contains('at-quay')));

function revealPort() {
  // Animate the cord once per visit. The unanimated SVG is the final state.
  if (discovered) return;
  discovered = true;
  const pop = [{opacity:0,transform:'scale(.42)'},{opacity:1,transform:'scale(1.12)',offset:.72},{transform:'scale(1)'}];
  animate(caption.lastElementChild, [{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],460,110);
  animate(harbour.querySelector('.port-beam'),[{transform:'rotate(-28deg)'},{transform:'rotate(0)'}],810,160);
  const cord = harbour.querySelector('.port-cord');
  animate(cord,[{strokeDashoffset:'1'},{strokeDashoffset:'0'}],1160,405);
  if (!motion.stopped && cord.animate) {
    const length = cord.getTotalLength();
    const points = Array.from({length:81},(_,i) => {
      const {x,y} = cord.getPointAtLength(length*i/80);
      return {opacity: i>77 ? 0 : 1, transform:`translate(${x}px,${y}px)`};
    });
    animate(harbour.querySelector('.port-tip'),points,1160,405);
    animate(harbour.querySelector('.port-lock'),[{opacity:1},{opacity:1,offset:.87},{opacity:0}],1190,240);
  }
  animate(harbour.querySelector('.port-pin'),pop,430,1320);
  animate(harbour.querySelector('.port-clock'),pop,560,1520);
}

function animate(el, frames, duration, delay = 0) {
  if (!el.animate || motion.stopped) return;
  const a = el.animate(frames, { duration, delay, easing:'cubic-bezier(.22,.68,.28,1)', fill:'backwards' });
  anims.add(a);
  a.onfinish = () => anims.delete(a);
}
function stop() {
  anims.forEach(a => a.cancel());
  anims.clear();
}
motion.onChange(stop);

function show(phase, text) {
  stop();
  const before = card.getBoundingClientRect().top;
  const next = phase === 'read' ? start : phase === 'ask' ? answers : result;
  const won = phase === 'win';
  card.dataset.phase = phase;
  caption.firstElementChild.hidden = won;
  caption.lastElementChild.hidden = !won;
  card.querySelector('.ll-skill').textContent = won ? 'Pista descubierta' : 'Memoria';
  card.querySelector('.ll-note').hidden = won;
  note.hidden = !won;
  harbour.hidden = !won;
  result.querySelector('blockquote').hidden = won;
  reward.hidden = !won;
  if (won) lookFrom(false);
  card.querySelector('.ll-count').textContent = (next === start ? 1 : next === answers ? 2 : 3) + ' de 3';
  scene.hidden = next !== start;
  for (const panel of [start, answers, result]) panel.hidden = panel !== next;
  title.textContent = text;
  if (won) title.setAttribute('aria-describedby','ll-caption');
  else title.removeAttribute('aria-describedby');
  title.focus({ preventScroll: true });
  const shift = before - card.getBoundingClientRect().top;
  if (Math.abs(shift)>1) animate(card,[{transform:`translateY(${shift}px)`},{transform:'translateY(0)'}],380);
  const box = title.getBoundingClientRect();
  if (box.top < 96 || box.bottom > innerHeight) title.scrollIntoView({block:'center'});
  // Remove the passage before animating any answers. Never leave a ghost of the clue.
  const enter = [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}];
  animate(title, enter, 280);
  if (!scene.hidden) animate(scene, enter, 320, 38);
  [...next.children].filter(el=>!el.hidden).forEach((el,i) => animate(el, enter, 310, 65+i*48));
  if (won) {
    revealPort();
    collect();
    animate(memo, ['scale(1)','scale(1.13,.83)','translateY(-28%) rotate(-9deg)','scale(1.07,.91)','scale(1)'].map(transform=>({transform})), 710);
    animate(sparks,[{opacity:0,transform:'scale(.42)'},{opacity:1,transform:'scale(1.25)'},{transform:'scale(1)'}],630,125);
  } else {
    animate(memo,[{transform:'rotate(0)'},{transform:'rotate(-10deg) scale(1.08,.92)'},{transform:'rotate(4deg)'},{}],520);
  }
}
start.hidden = false;
start.querySelector('button').onclick = () => {
  markVisited('faro');
  show('ask', '¿Qué era azul?');
};
for (const button of answers.children) {
  button.onclick = () => {
    const correct = button.hasAttribute('data-correct');
    result.querySelector('.ll-reason').textContent = correct
      ? 'Sigue el cordón azul hasta el puerto.'
      : 'La historia solo da el color de una cosa. Imagina el nudo antes de volver a leer.';
    show(correct ? 'win' : 'hint', correct ? '¡Sí, el cordón!' : 'Era el cordón.');
  };
}
result.querySelector('.ll-again').onclick = () => show('read', introduction);

// Let the browser follow the link immediately. Paint only while the app loads.
function clearOpening() {
  opening.hidden = true;
  opening.getAnimations?.({subtree:true}).forEach(a=>a.cancel());
}
appLink.addEventListener('click', event => {
  if (event.defaultPrevented || event.button || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;
  const {left,top,width,height} = appLink.getBoundingClientRect();
  closeWelcome();
  if (motion.stopped || !opening.animate) return;
  const origin = `${left+width/2}px ${top+height/2}px`;
  opening.hidden = false;
  const page = opening.animate([
    {clipPath:`circle(0 at ${origin})`,opacity:1},
    {clipPath:`circle(150vmax at ${origin})`,opacity:1,offset:.25},
    {opacity:1,offset:.88},{opacity:0}
  ],{duration:1700,easing:'linear'});
  opening.querySelector('svg').animate([{transform:'scaleX(.34) translateY(10px)'},{transform:'none'}],
    {duration:430,easing:'cubic-bezier(.16,.88,.25,1)'});
  page.onfinish = clearOpening;
});
motion.onChange(clearOpening);
window.addEventListener('pagehide',clearOpening);
window.addEventListener('pageshow',clearOpening);
