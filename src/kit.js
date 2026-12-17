import "./common.js";
import "./kit.css";
import { backup, downloadFile, emptyIdea } from "./learning-core.js";

const dialog = document.querySelector("#ddl-dialog");
function showPanel(id) {
  const panel = dialog.querySelector(`[data-view="${id}"]`);
  for (const view of dialog.querySelectorAll("[data-view]")) view.hidden = view !== panel;
  document.querySelector("#ddl-title").textContent = panel.dataset.title;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector("button[autofocus]").focus({ preventScroll: true });
}

for (const trigger of document.querySelectorAll("[data-panel]")) {
  trigger.addEventListener("click", () => showPanel(trigger.dataset.panel));
}
dialog.querySelector('a[href="#muestra"]').addEventListener("click", () => dialog.close());

// Solo el enlace de revisión muestra el simulador. Nunca desbloquea archivos de pago.
if (new URLSearchParams(location.search).get("demo") === "1") {
  document.querySelector("#ddl-demo").hidden = false;
}

const video = document.querySelector("#ddl-video");
const play = document.querySelector("#ddl-play");
if (video.querySelector("source")) {
  document.querySelector("#ddl-transcript").hidden = false;
  function fallback() {
    video.hidden = true;
    play.hidden = false;
    showPanel("intro");
  }
  play.addEventListener("click", () => {
    video.hidden = false;
    play.hidden = true;
    video.play().catch(fallback);
  });
  video.addEventListener("error", fallback);
  document.querySelector("#ddl-transcript").addEventListener("click", () => video.pause());
} else {
  play.addEventListener("click", () => showPanel("intro"));
}

const chapter = document.querySelector("#capitulo");
document.querySelector("#ddl-read").addEventListener("click", () => { chapter.open = true; });
function openChapter() {
  if (location.hash === "#capitulo") chapter.open = true;
}
openChapter();
window.addEventListener("hashchange", openChapter);

const sheet = document.querySelector(".ddl-sheet");
const answer = sheet.querySelector("textarea");
function step(index) {
  const panel = sheet.querySelector(`[data-step="${index}"]`);
  for (const item of sheet.querySelectorAll("[data-step]")) item.hidden = item !== panel;
  (panel.querySelector("textarea") || panel.querySelector("h3")).focus();
}
for (const button of sheet.querySelectorAll("[data-next]")) {
  button.addEventListener("click", () => step(button.dataset.next));
}
answer.addEventListener("input", () => answer.setCustomValidity(""));
sheet.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!answer.value.trim()) {
    answer.setCustomValidity("Escribe tu primera frase, aunque esté incompleta.");
    answer.reportValidity();
    return;
  }
  sheet.querySelector("#ddl-response").textContent = answer.value.trim();
  step(2);
});
sheet.querySelector("#ddl-export").addEventListener("click", () => {
  const idea = {
    ...emptyIdea(),
    title: "Empieza por la persona",
    source: "Después de leer · LectorLab",
    question: "¿Cómo explico en diez segundos a quién ayudo?",
    recall: answer.value.trim(),
    action: "Decir la frase en voz alta y preguntar qué problema cree que resuelvo.",
    cue: "Antes de mi próxima presentación",
  };
  downloadFile("Mi-frase-LectorLab.json", backup([idea]), "application/json");
});
