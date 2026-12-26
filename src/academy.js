import './common.js';
import './academy.css';

const choices = document.querySelectorAll('[data-choice]');
choices.forEach(button => button.addEventListener('click', () => {
  choices.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  document.getElementById('ac-feedback').textContent = button.dataset.choice === 'rule'
    ? 'Exacto. Las 19.00 son la hora de cierre. El límite para conseguir un pase es anterior. Prueba a buscar una excepción en tu próxima lectura.'
    : 'La puerta sigue abierta. Vuelve al aviso y busca qué plazo se aplica a una primera visita. Puedes intentarlo otra vez.';
}));
