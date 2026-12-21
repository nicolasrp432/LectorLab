import { STORE_ORIGIN } from './data/origins.js';
import { sound } from './sound.js';
import { mailbox, letterIds } from './mailbox.js';
import { setupPost, miniature } from './post.js';
import { motion } from './common.js';
import { gsap } from 'gsap';
import { club } from './data/club.js';
import { stamp } from './club-seals.js';
import { libraryKey, clubPrefix, goalKey, worldKeys, visitKey, rememberGoal } from './passport-keys.js';
import './passport.css';

const root = document.querySelector('.pp');
const one = s=>root.querySelector(s);
const all = s=>[...root.querySelectorAll(s)];
const tabs = all('[data-page-key]');
const content = one('.pp-content');
const goal = one('#pp-goal');
const pause = one('.pp-pause');
const volumes = new Map(all('[data-volume]').map(el=>[el.dataset.volume,el]));
const realms = all('[data-realm]');
const ids = [...volumes.keys()];
const pad = n=>String(n).padStart(2,'0');
const date = n=>new Date(n).toLocaleDateString('es-ES',{day:'numeric', month:'short',year:'numeric'});
const href = path=>location.protocol==='file:' ? STORE_ORIGIN+path : path;
const reading = id=>href('/habilidades/?lectura='+id);
const details = id=>href('/habilidades/?libro='+id);
const title = id=>volumes.get(id).dataset.title;
const cover = id=>volumes.get(id).innerHTML;
const tabFromURL = ()=>tabs.find(t=>t.dataset.pageKey===new URLSearchParams(location.search).get('pagina')) || tabs[0];
let tab = tabFromURL(), page = 0, index = 0, transition, visible=true;
let saved, journal, pending, won, worlds, collection, unavailable=false, malformed=false, sessionGoal;

const lights = gsap.timeline({paused:true,repeat:-1,yoyo:true})
  .to('.pp-lamp',{opacity:.95,scale:1.13,duration:1.35,repeat:3,yoyo:true,ease:'sine.inOut'},0)
  .to('.pp-beam',{rotation:-13,opacity:.85,duration:5.4,ease:'sine.inOut'},0)
  .to('.pp-glint',{opacity:.9,scale:1.45,duration:1.1,yoyo:true,repeat:1,ease:'sine.inOut'},1.8);
function syncMotion(){
  lights.paused(motion.stopped || document.hidden || !visible);
  if(motion.stopped) transition?.progress(1);
  pause.setAttribute('aria-label',motion.stopped?'Activar animaciones':'Pausar animaciones');
  pause.querySelector('path').setAttribute('d',motion.stopped?'M6 4l13 8-13 8z':'M8 5v14M16 5v14');
}
motion.onChange(syncMotion);
pause.onclick=()=>document.getElementById('motion-toggle').click();
document.addEventListener('visibilitychange',syncMotion);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncMotion();}).observe(root);

function get(key){
  try {return localStorage.getItem(key);}
  catch {unavailable=true;return null;}
}
function json(key){
  try {return JSON.parse(get(key));}
  catch {malformed=true;return null;}
}
// Only identifiers found in the editorial catalog are usable as links.
function load(){
  malformed=false;
  const list=json(libraryKey);
  saved=Array.isArray(list)?[...new Set(list.filter(id=>volumes.has(id)))].reverse():[];
  journal=new Map();
  for(const id of ids){
    const row=json(clubPrefix+id);
    if(!row || !['question','challenge','won'].includes(row.step)) continue;
    if(!Number.isFinite(row.date) || !Number.isFinite(new Date(row.date).valueOf())) continue;
    journal.set(id,row);
  }
  const byTime=[...journal.keys()].sort((a,b)=>journal.get(b).date-journal.get(a).date);
  pending=byTime.filter(id=>journal.get(id).step!=='won');
  won=byTime.filter(id=>journal.get(id).step==='won');
  worlds=realms.map((el,i)=>{
    const earned=get(worldKeys[i])==='1', data=el.dataset;
    const visited=earned || get(visitKey(data.realm))==='1';
    return {...data,earned,visited,art:el.innerHTML,link:href('/?mundo='+data.realm+(data.realm==='faro' && !earned?'#reto':'#lectorapp'))};
  });
  collection=won.length+worlds.filter(w=>w.earned).length;
  const slug=sessionGoal ?? get(goalKey);
  goal.value=[...goal.options].find(o=>o.value===slug)?.value || '';
}

function picks(){
  const target=goal.selectedOptions[0].dataset.books?.split(' ') || [];
  const related=all('option[data-books]').filter(o=>o.dataset.books.split(' ').includes(saved[0] || won[0]))
    .flatMap(o=>o.dataset.books.split(' '));
  const order=[...new Set([...pending,...saved,...related,'como-leer-un-libro',...ids])];
  const options=target.length ? [...new Set([...pending,...saved,...target])].filter(id=>target.includes(id)) : order;
  return [...options.filter(id=>!won.includes(id)), ...options.filter(id=>won.includes(id))];
}
const countLink=(key,n,label)=>`<button data-jump="${key}"><strong>${pad(n)}</strong>${label}</button>`;
function voyage(){
  const choices=picks();
  index=(index+choices.length)%choices.length;
  const id=choices[index], item=club[id], entry=journal.get(id);
  const challenge=entry?.step==='challenge', question=entry?.step==='question', done=entry?.step==='won';
  const label=challenge?'Tu reto pendiente':question?'Tu pregunta pendiente':done?'Ya tienes este sello':saved.includes(id)?'De tus libros guardados':'Peter te recomienda';
  const copy=challenge?(entry.alternate?volumes.get(id).dataset.alt:item.challenge):question?item.question:item.idea+'.';
  const action=challenge?'Retomar el reto':question?'Continuar lectura':done?'Ver mi sello':'Leer con Peter';
  return `<div class="pp-feature">
    <a class="pp-cover" href="${details(id)}" aria-label="Ficha de ${title(id)}">${cover(id)}</a>
    <div class="pp-copy"><p class="pp-kicker">${label}</p>
      <h2>${title(id)}</h2><p class="pp-author">${volumes.get(id).dataset.author}</p>
      <p class="pp-idea">${copy}</p>
    </div>
    <div class="pp-actions"><a class="pp-main" href="${reading(id)}">${action}<span aria-hidden="true">→</span></a>
    <button class="pp-switch" data-cycle>Otro libro ↻</button></div>
  </div>
  <div class="pp-counts">${countLink('libros',saved.length,'Guardados')}${countLink('retos',pending.length,'Pendientes')}${countLink('sellos',collection,'Sellos')}</div>`;
}
function paginate(list,size,render){
  const total=Math.ceil(list.length/size);
  page=Math.min(page,Math.max(0,total-1));
  return `<div class="pp-grid">${list.slice(page*size,(page+1)*size).map(render).join('')}</div>
    ${total>1?`<div class="pp-pager"><button data-turn="-1" aria-label="Página anterior" ${page?'':'disabled'}>←</button>
    <span>${page+1} / ${total}</span><button data-turn="1" aria-label="Página siguiente" ${page+1===total?'disabled':''}>→</button></div>`:''}`;
}
const heading=(label,number)=>`<div class="pp-line"><h2>${label}</h2><span>${number}</span></div>`;
function books(){
  const list=saved.length?saved:picks().slice(0,3);
  return heading('Mis libros',saved.length)+
    (saved.length?'':'<p class="pp-tip">Elige un libro y pulsa «Guardar» en su ficha. Aquí tienes algunas ideas.</p>')+
    paginate(list,3,id=>`<a href="${details(id)}">${cover(id)}<strong>${title(id)}</strong></a>`)+
    `<a class="pp-link" href="${href('/habilidades/'+(goal.value?'?objetivo='+goal.value:''))}">Explorar la biblioteca →</a>`;
}
function tasks(){
  const list=pending.length?pending:picks().filter(id=>!won.includes(id)).slice(0,2);
  return heading('Retos pendientes',pending.length)+(pending.length?'':`<p class="pp-tip">${won.length===ids.length?'¡Has completado las 18 lecturas del club!':'Estás al día. ¿Empezamos una lectura breve?'}</p>`)+
    paginate(list,3,id=>`<a href="${reading(id)}">${cover(id)}<span><small>${journal.get(id)?.step==='challenge'?'Aplicar la idea':journal.has(id)?'Responder la pregunta':'Leer con Peter'}</small><strong>${title(id)}</strong></span>→</a>`)+
    `<a class="pp-link" href="${href('/habilidades/#club')}">Ir al club de lectura →</a>`;
}
function atlas(){
  const seen=worlds.filter(w=>w.visited).length;
  return heading('Los cinco mundos',seen+' / 5 visitados')+`<div class="pp-routes">${worlds.map(w=>`<a href="${w.link}">
    <i><img alt="" src="${w.img}"></i><span><strong>${w.title}</strong><small>${w.skill}</small></span>
    <b>${w.earned?'Ver sello':w.visited?'Retomar':'Explorar'} ↗</b></a>`).join('')}</div>`;
}
function seals(){
  const entries=[...won.map(id=>({art:stamp(id),name:club[id].seal,link:reading(id),info:date(journal.get(id).date)})),
    ...worlds.filter(w=>w.earned).map(w=>({art:w.art,name:w.label,link:w.link,info:w.title}))];
  const preview=entries.length?entries:[...picks().slice(0,2).map(id=>({art:stamp(id),name:club[id].seal,link:reading(id),info:'Leer con Peter'})),
    {art:worlds[0].art,name:worlds[0].label,link:worlds[0].link,info:'Visitar el faro'}];
  return heading('Mis sellos',collection+' / '+(ids.length+worlds.length))+
    (entries.length?'':'<p class="pp-tip">Elige el primer sello que quieres conseguir. Completa su reto para guardarlo aquí.</p>')+
    paginate(preview,6,s=>`<a href="${s.link}"><span class="pp-art" aria-hidden="true">${s.art}</span><strong>${s.name}</strong><small>${s.info}</small></a>`)+
    `<a class="pp-link" href="${href('/habilidades/#club')}">Álbum del club →</a>`;
}
const showLetter=setupPost(volumes,motion,id=>{
  const items=mailbox(volumes);
  page=Math.max(0,Math.floor(items.findIndex(item=>item.id===id)/3));
  render();
  one('[data-letter="'+id+'"]')?.focus({preventScroll:true});
});
function correspondence(){
  const items=mailbox(volumes);
  const collected=items.filter(item=>item.opened).length;
  return heading('Cartas de Peter',collected+' / '+letterIds.length)+
    '<p class="pp-tip">Abre un sobre para guardar la carta. Cada lectura trae una nueva y cada reto cambia su posdata.</p>'+
    paginate(items,3,item=>`<button data-letter="${item.id}" data-unread="${item.unread}">
      ${miniature}<span><small>${item.updated?'Nueva posdata':item.opened?'Guardada · '+date(item.opened):'Sin abrir'} · N.º ${item.number}</small>
      <strong>${item.subject}</strong>${item.book}</span><b aria-hidden="true">↗</b></button>`)+
    '<a class="pp-link" href="/habilidades/">Elegir otra lectura →</a>';
}
const panels={viaje:voyage,libros:books,retos:tasks,mundos:atlas,sellos:seals,cartas:correspondence};
function render(direction=0){
  transition?.progress(1).kill();
  const key=tab.dataset.pageKey;
  one('[data-page-key="cartas"]').dataset.new=String(mailbox(volumes).some(v=>v.unread));
  for(const t of tabs) {
    if(t===tab) t.setAttribute('aria-current','page');
    else t.removeAttribute('aria-current');
  }
  one('.pp-goal').hidden=key!=='viaje';
  content.dataset.section=key;
  content.innerHTML=panels[key]();
  one('.pp-number').textContent='Pág. '+pad(tabs.indexOf(tab)+1);
  one('.pp-note').textContent=unavailable?'El navegador ha bloqueado el guardado. Tus cambios son temporales.':
    malformed?'Algunos datos no se han podido leer. Tus registros originales se conservan.':'Tu progreso se guarda solo en este navegador.';
  one('.pp-live').textContent=tab.textContent+' · '+one('.pp-content h2').textContent+(page?' · página '+(page+1):'');
  if(direction && !motion.stopped){
    transition=gsap.timeline({defaults:{ease:'power3.out'}});
    transition.fromTo(content,{opacity:.47,x:direction*15,rotationY:direction*8},{opacity:1,x:0,rotationY:0,duration:.48,clearProps:'transform,opacity'},0);
    const art=content.querySelectorAll('.pp-cover,.pp-grid a,.pp-routes a');
    if(art.length) transition.fromTo(art,{y:9,opacity:.35},{y:0,opacity:1,duration:.37,stagger:.042,clearProps:'transform,opacity'},.04);
  }
}
function go(next){
  const dir=Math.sign(tabs.indexOf(next)-tabs.indexOf(tab));
  if(dir)sound('paper',dir);
  tab=next;
  index=page=0;
  if(location.protocol.startsWith('http')){
    const url=new URL(location.href);
    if(tab===tabs[0]) url.searchParams.delete('pagina');
    else url.searchParams.set('pagina',tab.dataset.pageKey);
    history.replaceState(history.state,'',url);
  }
  render(dir);
  tab.focus({preventScroll:true});
}
tabs.forEach(t=>t.onclick=()=>go(t));
goal.onchange=()=>{
  sessionGoal=goal.value;
  if(!rememberGoal(sessionGoal)) unavailable=true;
  index=0;
  render(1);
};
content.onclick=e=>{
  const button=e.target.closest('button');
  if(!button) return;
  const {jump,turn,letter}=button.dataset;
  if(letter)return showLetter(letter,button);
  if(jump) return go(tabs.find(t=>t.dataset.pageKey===jump));
  if(turn){page+=Number(turn);sound('paper',Number(turn));}
  else index++;
  render(Number(turn)||1);
  const next=turn?one('[data-turn="'+turn+'"]'):one('[data-cycle]');
  (next?.disabled ? one('[data-turn]:enabled') : next)?.focus({preventScroll:true});
};
function refresh(){
  load();
  render();
}
window.addEventListener('pageshow',e=>{if(e.persisted){sessionGoal=undefined;refresh();}});
window.addEventListener('storage',e=>{
  if(e.key && (!e.key.startsWith('lectorlab.') || e.key==='lectorlab.peter.visit.v1')) return;
  if(!e.key || e.key===goalKey) sessionGoal=undefined;
  refresh();
});
for(const el of [pause,one('.pp-tabs'),one('.pp-foot')]) el.hidden=false;
refresh();
syncMotion();

if(tab.dataset.pageKey==='cartas'){
  const url=new URL(location.href);
  const id=url.searchParams.get('carta');
  if(id && mailbox(volumes).some(item=>item.id===id)){
    showLetter(id,tab);
    url.searchParams.delete('carta');
    history.replaceState(history.state,'',url);
  }
}
