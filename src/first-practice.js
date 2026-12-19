// La práctica funciona en memoria y no modifica el progreso de LectorApp.
const title = document.getElementById('ll-case');
const scene = document.getElementById('ll-scene');
const start = document.getElementById('ll-start');
const answers = document.getElementById('ll-answers');
const result = document.getElementById('ll-result');
const introduction = title.textContent;
function show(next, text) {
  scene.hidden = next !== start;
  for (const panel of [start, answers, result]) panel.hidden = panel !== next;
  title.textContent = text;
  title.focus({ preventScroll: true });
  const box = title.getBoundingClientRect();
  if (box.top < 96 || box.bottom > innerHeight) title.scrollIntoView({block:'center'});
}
start.hidden = false;
start.querySelector('button').onclick = () => show(answers, '¿Qué era azul?');
for (const button of answers.children) {
  button.onclick = () => show(result, button.hasAttribute('data-correct') ? '¡Sí, el cordón!' : 'Era el cordón.');
}
result.querySelector('button').onclick = () => show(start, introduction);
