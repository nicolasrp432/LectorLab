import './first-practice.css';
import { motion } from './common.js';

// A self-contained sample. No answers or progress are stored.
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
  const next = phase === 'read' ? start : phase === 'ask' ? answers : result;
  card.dataset.phase = phase;
  card.querySelector('.ll-count').textContent = (next === start ? 1 : next === answers ? 2 : 3) + ' de 3';
  scene.hidden = next !== start;
  for (const panel of [start, answers, result]) panel.hidden = panel !== next;
  title.textContent = text;
  title.focus({ preventScroll: true });
  const box = title.getBoundingClientRect();
  if (box.top < 96 || box.bottom > innerHeight) title.scrollIntoView({block:'center'});
  // Remove the passage before animating any answers. Never leave a ghost of the clue.
  const enter = [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}];
  animate(title, enter, 280);
  if (!scene.hidden) animate(scene, enter, 320, 38);
  [...next.children].forEach((el,i) => animate(el, enter, 310, 65+i*48));
  if (phase === 'win') {
    animate(memo, ['scale(1)','scale(1.13,.83)','translateY(-28%) rotate(-9deg)','scale(1.07,.91)','scale(1)'].map(transform=>({transform})), 710);
    animate(sparks,[{opacity:0,transform:'scale(.42)'},{opacity:1,transform:'scale(1.25)'},{transform:'scale(1)'}],630,125);
  } else {
    animate(memo,[{transform:'rotate(0)'},{transform:'rotate(-10deg) scale(1.08,.92)'},{transform:'rotate(4deg)'},{}],520);
  }
}
start.hidden = false;
start.querySelector('button').onclick = () => show('ask', '¿Qué era azul?');
for (const button of answers.children) {
  button.onclick = () => {
    const correct = button.hasAttribute('data-correct');
    result.querySelector('.ll-reason').textContent = correct
      ? 'Recordaste el color y también a qué pertenecía. Así aparecía en la historia.'
      : 'La historia solo da el color de una cosa. Imagina el nudo antes de volver a leer.';
    show(correct ? 'win' : 'hint', correct ? '¡Sí, el cordón!' : 'Era el cordón.');
  };
}
result.querySelector('button').onclick = () => show('read', introduction);
