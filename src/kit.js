import { motion } from "./common.js";
import "./kit.css";
import "./checkout.js";
import { setupStudio } from "./studio.js";
import { backup, downloadFile, emptyIdea } from "./learning-core.js";

setupStudio(motion);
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
if (video?.querySelector("source")) {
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
  play.hidden = false;
}

// Sin JavaScript la portada sigue siendo un enlace al PDF completo de muestra.
const viewer = document.querySelector(".ddl-preview");
const pages = JSON.parse(viewer.dataset.pages);
const preview = viewer.querySelector("#ddl-page");
const prev = viewer.querySelector("#ddl-prev");
const next = viewer.querySelector("#ddl-next");
const counter = viewer.querySelector("#ddl-count");
let currentPage = 0;
function turnPage(index) {
  currentPage = Math.max(0, Math.min(index, pages.length - 1));
  preview.src = `/assets/despues-de-leer/muestra-${currentPage + 1}.webp`;
  preview.alt = pages[currentPage];
  counter.textContent = `${currentPage + 1} / ${pages.length}`;
  prev.disabled = currentPage === 0;
  next.disabled = currentPage === pages.length - 1;
}
prev.addEventListener("click", () => turnPage(currentPage - 1));
next.addEventListener("click", () => turnPage(currentPage + 1));
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    turnPage(currentPage + (event.key === "ArrowRight" ? 1 : -1));
  }
});
let start = null;
preview.addEventListener("touchstart", event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
preview.addEventListener("touchend", event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) > 46 && Math.abs(dx) > 2 * Math.abs(dy)) {
    if (event.cancelable) event.preventDefault();
    turnPage(currentPage + (dx < 0 ? 1 : -1));
  }
  start = null;
}, { passive: false });
prev.disabled = true;
viewer.querySelector(".ddl-controls").hidden = false;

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
