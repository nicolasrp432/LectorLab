import "./common.js";
import "./reading-lab.css";
import {chapterOne, parseReading} from "./data/reading.js";
import {emptyIdea, backup, markdown, calendar, downloadFile} from "./learning-core.js";

const el=id=>document.getElementById("rl-"+id);
const panels=[...document.querySelectorAll("[data-panel]")];
const steps=[...document.querySelectorAll(".rl-track li")];
const choices=[...el("choice").querySelectorAll("button")];
const feedback=[
  "Es posible, pero la escena no dice si alguien los leyó. Busca el dato que sí conocemos.",
  "Exacto. Sabemos que avisó. Aún falta averiguar qué ocurrió después.",
  "Raúl pide transporte, pero nadie ha confirmado una reserva. Prueba otra vez."
];
const labels=["Ocultar y recordar →","Contrastar mi respuesta →","Preparar mi prueba →","Crear mi ficha →"];
const fields=["recall","contrast","action","cue","date"];
let reading=chapterOne, step=0, idea=emptyIdea();
const hasQuiz=()=>reading.scene===chapterOne.scene;
const value=k=>el(k).value.trim();
function show(index){
  step=index;
  panels.forEach((panel,i)=>{
    panel.hidden=i!==step;
    panel.querySelectorAll("input,textarea").forEach(field=>field.disabled=panel.hidden);
  });
  steps.forEach((s,i)=>{
    s.classList.toggle("done",i<step);
    if(i===step)s.setAttribute("aria-current","step");
    else s.removeAttribute("aria-current");
  });
  el("prev").hidden=step===0;
  el("reset").hidden=step!==4;
  el("next").hidden=step===4;
  el("next").textContent=labels[step]||"";
  el("status").textContent="";
  document.querySelector(".rl-file").hidden=step!==0;
  if(step===2){
    el("written").textContent=value("recall");
    el("choice").hidden=!hasQuiz();
    const waiting=hasQuiz() && choices[1].getAttribute("aria-pressed")!=="true";
    el("comparison").hidden=waiting;
    el("contrast").disabled=waiting;
    el("next").disabled=waiting;
  }else el("next").disabled=false;
  if(step===4)summary();
  panels[step].querySelector("h2").focus({preventScroll:true});
  document.querySelector(".rl-track").scrollIntoView({block:"start",behavior:"instant"});
}
function loadReading(data){
  reading=data;
  idea=emptyIdea();
  el("form").reset();
  document.querySelectorAll(".rl details").forEach(d=>d.open=false);
  for(const name of ["title","scene","question","answer","task","lesson"])el(name).textContent=data[name];
  el("chapter").textContent="Capítulo "+data.number+" · Ficción · 3 min";
  el("prompt").textContent=data.question;
  el("original").textContent=data.scene;
  choices.forEach(b=>b.setAttribute("aria-pressed","false"));
  el("feedback").textContent="";
  show(0);
}
function summary(){
  Object.assign(idea,{title:reading.title,source:"Después de leer · Capítulo "+reading.number,
    stage:2,question:reading.question,...Object.fromEntries(fields.map(k=>[k,value(k)]))});
  el("result").replaceChildren();
  const names=["Tu respuesta","Tu matiz","Tu prueba","Cuándo y dónde","Revisión"];
  fields.forEach((k,i)=>{
    if(!idea[k])return;
    const label=document.createElement("dt"), text=document.createElement("dd");
    label.textContent=names[i];
    text.textContent=k==="date"?idea.date.split("-").reverse().join("/"):idea[k];
    el("result").append(label,text);
  });
  el("calendar").hidden=!idea.date;
}
choices.forEach((b,i)=>b.addEventListener("click",()=>{
  choices.forEach(button=>button.setAttribute("aria-pressed",String(button===b)));
  el("feedback").textContent=feedback[i];
  el("comparison").hidden=el("contrast").disabled=el("next").disabled=i!==1;
}));
el("form").addEventListener("submit",event=>{
  event.preventDefault();
  if(step===4 || el("next").disabled)return;
  for(const field of panels[step].querySelectorAll("[required]")){
    if(!field.value.trim()){
      el("status").textContent="Escribe una frase antes de continuar.";
      field.focus();
      return;
    }
  }
  show(step+1);
});
el("prev").onclick=()=>show(step-1);
el("reset").onclick=()=>{if(confirm("¿Empezar de nuevo? Descarga primero las notas que quieras conservar."))loadReading(chapterOne);};
el("open").onclick=()=>el("file").click();
el("file").onchange=async event=>{
  const file=event.target.files[0];
  if(!file)return;
  try{
    if(file.size>100000 || !/\.txt$/i.test(file.name))throw Error("Elige un TXT del pack de menos de 100 kB.");
    const data=parseReading(await file.text());
    if(fields.some(value)&&!confirm("¿Sustituir la sesión actual por otra lectura?"))return;
    loadReading(data);
  }catch(e){el("status").textContent=e.message;}
  finally{event.target.value="";}
};
el("notes").onclick=()=>downloadFile("LectorLab-prueba.md",markdown([idea]));
el("json").onclick=()=>downloadFile("LectorLab-prueba.json",backup([idea]),"application/json");
el("calendar").onclick=()=>downloadFile("LectorLab-revision.ics",calendar(idea),"text/calendar");
el("board").onclick=()=>{
  try{
    sessionStorage.setItem("lectorlab-reading-v1",backup([idea]));
    location.assign("/laboratorio/mesa/?desde=libro");
  }catch{el("status").textContent="Tu navegador bloquea el almacenamiento. Descarga una copia JSON para conservar tu ficha.";}
};
el("prompt").textContent=reading.question;
el("original").textContent=reading.scene;
for(const name of ["answer","task","lesson"])el(name).textContent=reading[name];
panels.slice(1).forEach(panel=>panel.querySelectorAll("input,textarea").forEach(field=>field.disabled=true));
