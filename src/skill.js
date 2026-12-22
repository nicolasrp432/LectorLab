import './common.js';
import './skill.css';

const work = document.querySelector('.sw-interactive');
const find = selector => work.querySelector(selector);
const fields = [...work.querySelectorAll('input[type=text]')];
const result = find('.sw-result');

function recall() {
  const hide = find('[data-hide]');
  const check = find('[data-check]');
  const passage = find('#sw-passage');
  const answer = find('textarea');
  const panel = find('[data-recall]');
  const note = find('[data-note]');
  answer.oninput = () => { note.textContent = ''; };
  const list = find('fieldset');
  function start() {
    passage.hidden = true;
    result.textContent = note.textContent = '';
    for (const box of list.querySelectorAll('input')) box.checked = false;
    hide.textContent = 'Volver a leer';
    hide.setAttribute('aria-expanded','false');
    panel.hidden = false;
    list.hidden = true;
    check.hidden = false;
    answer.focus();
  }
  function show() {
    passage.hidden = false;
    hide.setAttribute('aria-expanded','true');
    hide.textContent = 'Ocultar y recordar';
  }
  hide.onclick = () => {
    if (!passage.hidden) return start();
    show();
    panel.hidden = true;
  };
  check.onclick = () => {
    if (!answer.value.trim()) {
      note.textContent = 'Escribe al menos una idea para poder compararla.';
      answer.focus();
      return;
    }
    show();
    check.hidden = true;
    list.hidden = false;
    passage.focus({preventScroll:true});
    passage.scrollIntoView({block:'start'});
  };
  list.onchange = () => {
    const n = list.querySelectorAll(':checked').length;
    result.textContent = n+' de 3 ideas. '+(n===3?'En una frase, ¿por qué el parpadeo funcionó mejor que otra lámpara?':'Vuelve al detalle que falta e intenta conectarlo con el giro.');
  };
}
function speech() {
  const button = find('[data-clock]');
  const clock = find('time');
  let remaining = 60000, deadline, timer;
  function paint() {
    const seconds = Math.ceil(remaining/1000);
    clock.textContent = seconds === 60 ? '01:00' : '00:'+String(seconds).padStart(2,'0');
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    button.textContent = remaining ? 'Continuar ensayo' : 'Repetir ensayo';
    result.textContent = remaining ? 'Ensayo en pausa.' : 'Tiempo. ¿Llegaste a pedir algo concreto? Si te faltó tiempo, acorta el ejemplo.';
  }
  function tick() {
    remaining = Math.max(0,deadline-Date.now());
    paint();
    if (!remaining) stop();
  }
  button.onclick = () => {
    if (timer) { tick(); if (timer) stop(); return; }
    deadline = Date.now() + (remaining || 60000);
    button.textContent = 'Pausar';
    result.textContent = 'Ya puedes hablar.';
    timer = setInterval(tick,200);
    tick();
  };
  find('[data-reset]').onclick = () => {
    remaining = 60000;
    stop();
    paint();
    button.textContent = 'Iniciar ensayo';
    result.textContent = '';
  };
  window.addEventListener('pagehide',()=>{ if(timer) stop(); });
}

function choices() {
  const steps = [...work.querySelectorAll('fieldset')];
  for (const [index,step] of steps.entries()) {
    step.hidden = index > 0;
    for (const button of step.querySelectorAll('button')) {
      button.onclick = () => {
        for (const b of step.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b===button));
        step.querySelector('.sw-result').textContent = button.dataset.reply;
        const next = steps[index+1];
        if (!next) return;
        next.hidden = !button.hasAttribute('data-advance');
        next.querySelector('.sw-result').textContent = '';
        for (const b of next.querySelectorAll('button')) b.setAttribute('aria-pressed','false');
      };
    }
  }
}

function costs() {
  const inputs = [...work.querySelectorAll('input')];
  const totals = [...work.querySelectorAll('.sw-totals div')];
  const currency = new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'});
  const euros = cents => currency.format(cents/100);
  function update() {
    const valid = inputs.every(input=>input.validity.valid);
    const [monthly,price,count] = inputs.map(el=>el.valueAsNumber);
    const fee = Math.round(monthly*100);
    const annual = [fee*12, Math.round(price*100)*count*12];
    totals.forEach((box,i)=>{
      box.querySelector('b').textContent = valid ? euros(annual[i]) : '—';
      box.querySelector('span').style.width = (valid ? 100*annual[i]/Math.max(...annual,1) : 0)+'%';
    });
    if (!valid) {
      result.textContent = 'Usa importes de 0 a 100 000 € con hasta dos decimales y de 0 a 1 000 visitas enteras.';
      return;
    }
    const delta = annual[0]-annual[1];
    const visit = count ? 'Con la cuota, cada visita sale a '+euros(fee/count)+'. ' : 'Sin visitas, la cuota se sigue pagando. ';
    result.textContent = visit+(delta===0?'Las dos opciones cuestan lo mismo.':
      (delta>0?'Las entradas sueltas cuestan ':'La cuota cuesta ')+euros(Math.abs(delta))+' menos al año.');
  }
  work.oninput = update;
  update();
}

function habit() {
  const save = find('[data-download]');
  work.oninput = () => {
    result.textContent = '';
    save.hidden = true;
  };
  find('[data-plan]').onclick = () => {
    const empty = fields.find(f=>!f.value.trim());
    if(empty) {
      empty.focus();
      result.textContent = 'Completa los tres pasos para preparar tu plan.';
      return;
    }
    const [when,what,how] = fields.map(f=>f.value.trim().replace(/\.+$/,''));
    result.textContent = 'Después de '+when+', voy a '+what+'. Esta noche '+how+'.';
    save.hidden = false;
  };
  save.onclick = () => {
    const text = [result.textContent, '¿Empecé al ver la señal?', 'Día 1 □    Día 2 □    Día 3 □','¿Qué cambiaré?'].join('\n\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    a.download = 'LectorLab-mi-rutina.txt';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
}

const setup = {
  'leer-mejor':recall, 'hablar-en-publico':speech, vender:choices, comunicar:choices,
  dinero:costs, 'foco-y-habitos':habit, 'pensar-como-cientifico':choices
};
setup[work.closest('[data-skill]').dataset.skill]();
work.hidden = false;
