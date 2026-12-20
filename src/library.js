import { voiceButton, stopVoice } from './voice.js';
import { sound } from './sound.js';
import { libraryKey as saveKey, rememberGoal } from './passport-keys.js';
import { motion } from './common.js';
import './library.css';
import { setupClub } from './club.js';
import { gsap } from 'gsap';

const room = document.querySelector('.library');
room.classList.add("ready");
const find = selector => room.querySelector(selector);
const volumes = [...room.querySelectorAll('.lib-volume')];
const byId = new Map(volumes.map(el=>[el.dataset.id,el]));
const choices = find('.lib-choices');
const goals = [...choices.querySelectorAll('[data-books]')];
const matches = goal => goal.dataset.books.split(' ').map(id=>byId.get(id));
const tip = find('.lib-tip');
const detail = find('.lib-detail');
const shelf = find('.lib-saved');
const pause = find('.lib-motion');
let saved = new Set(), temporary = false;
try {
  saved = new Set(JSON.parse(localStorage.getItem(saveKey) || '[]').filter(id=>byId.has(id)));
} catch { temporary = true; }

let goal, pick, current, readingOrder, illuminated;
let visible = true;
const paused = () => motion.stopped || document.hidden || !visible || !!find('dialog[open]');
function syncMotion(){
  const stopped = motion.stopped;
  pause.setAttribute('aria-label', stopped ? 'Activar animaciones' : 'Pausar animaciones');
  pause.querySelector('path').setAttribute('d', stopped ? 'M6 4l13 8-13 8z' : 'M8 5v14M16 5v14');
  room.classList.toggle('is-still',paused());
  if (stopped) gsap.getTweensOf(room.querySelectorAll('*')).forEach(t=>t.progress(1));
}
pause.onclick = ()=>document.getElementById('motion-toggle').click();
motion.onChange(syncMotion);
document.addEventListener('visibilitychange',syncMotion);
new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; syncMotion(); }).observe(room);
syncMotion();

function enter(el,from,duration=.4){
  if (motion.stopped) return;
  gsap.killTweensOf(el);
  gsap.fromTo(el,from,{opacity:1,y:0,x:0,scale:1,rotation:0,rotationY:0,duration,ease:'power3.out',clearProps:'transform,opacity'});
}
function open(dialog){
  dialog.showModal();
  dialog.scrollTop = 0;
  syncMotion();
  enter(dialog,{opacity:0,y:14,scale:.97},.28);
}
for (const modal of room.querySelectorAll('dialog')){
  modal.querySelector('.lib-x').onclick = ()=>modal.close();
  modal.onclose = syncMotion;
  modal.onclick = e=>{
    if (e.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) modal.close();
  };
}
function light(book){
  if (book === illuminated) return;
  illuminated?.classList.remove('lit');
  illuminated?.parentElement.classList.remove('lit');
  illuminated = book;
  if (!book) return;
  const row = book.parentElement;
  row.style.setProperty('--extent',row.scrollWidth/row.clientWidth*100+'%');
  row.style.setProperty('--beam', (book.offsetLeft+book.offsetWidth/2)/row.scrollWidth*100+'%');
  row.classList.add('lit');
  book.classList.add('lit');
}
new ResizeObserver(()=>{
  const previous = illuminated;
  light(null);
  light(previous);
}).observe(find('.lib-case'));
const zoom = find('.lib-zoom');
function reveal(book){
  const row = book.parentElement;
  const behavior = motion.stopped ? 'instant' : 'smooth';
  if(row.scrollWidth>row.clientWidth){
    row.scrollTo({left:book.offsetLeft+(book.offsetWidth-row.clientWidth)/2,behavior});
  }
  if(book.getBoundingClientRect().bottom > innerHeight && innerWidth<=800){
    book.scrollIntoView({block:'nearest',inline:'center',behavior});
  }
}
zoom.onclick = ()=>{
  const expanded=room.classList.toggle('expanded');
  zoom.setAttribute('aria-pressed',String(expanded));
  zoom.setAttribute('aria-label',expanded ? 'Reducir estantes' : 'Ampliar estantes');
  find('.lib-tools>span').textContent = expanded ? 'Desliza ↔' : 'Elige un libro';
  light(null);
  light(pick);
  if(pick) reveal(pick);
};
function recommend(book){
  pick = book;
  light(pick);
  room.classList.toggle('guided',!!pick);
  tip.hidden = !pick;
  if (!pick) return;
  reveal(pick);
  find('.lib-suggestion').textContent = pick.dataset.title+' →';
  enter(tip,{opacity:0,y:8},.38);
  enter(find('.lib-peter'),{rotation:-4,y:6},.65);
}
function choose(slug){
  goal = goals.find(g=>g.dataset.goal===slug);
  find('.lib-goal span').textContent = goal?.querySelector('span').textContent || '¿Qué quieres mejorar?';
  for (const g of goals) g.setAttribute('aria-pressed',String(g===goal));
  recommend(goal && matches(goal)[0]);
  if (location.protocol.startsWith('http')){
    const url = new URL(location.href);
    if(goal) url.searchParams.set('objetivo',slug);
    else url.searchParams.delete('objetivo');
    history.replaceState(history.state,'',url);
  }
}
find('.lib-goal').onclick = ()=>open(choices);
for (const button of choices.querySelectorAll('[data-goal]')){
  button.onclick = ()=>{ choices.close(); choose(button.dataset.goal); rememberGoal(goal?.dataset.goal); };
}
find('.lib-more').onclick = ()=>{
  const options = matches(goal);
  recommend(options[(options.indexOf(pick)+1)%options.length]);
};
find('.lib-suggestion').onclick = ()=>read(pick);
for(const book of volumes){
  book.setAttribute('aria-haspopup','dialog');
  book.onpointermove = e=>{ if(e.pointerType==='mouse' && !find('dialog[open]')) light(book); };
  book.onfocus = ()=>{ if(book.matches(':focus-visible')) light(book); };
  book.onblur = ()=>light(pick);
  book.onclick = e=>{
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    read(book);
  };
}
find('.lib-case').onpointerleave = ()=>light(pick);
detail.addEventListener('close',()=>light(pick));

function bookmarks(){
  find('.lib-list b').textContent = saved.size;
  volumes.forEach(el=>el.classList.toggle('marked',saved.has(el.dataset.id)));
  if (!current) return;
  const on = saved.has(current.dataset.id);
  find('.lib-save span').textContent = on ? 'Guardado' : 'Guardar';
  find('.lib-save').setAttribute('aria-pressed',String(on));
  find('.lib-status').textContent = on ? (temporary ? 'Guardado solo hasta cerrar esta página.' : 'Guardado en este navegador.') : '';
}
find('.lib-save').onclick = ()=>{
  const id = current.dataset.id;
  if(saved.has(id)) saved.delete(id);
  else saved.add(id);
  try { localStorage.setItem(saveKey,JSON.stringify([...saved])); }
  catch { temporary = true; }
  bookmarks();
};
find('.lib-list').onclick = ()=>{
  shelf.querySelector('p').textContent = !saved.size ? 'Abre un libro y pulsa «Guardar» para encontrarlo aquí.' :
    (temporary ? 'Solo en esta página.' : 'En este navegador.');
  const buttons = [...saved].map(id=>{
    const button = document.createElement('button');
    button.textContent = byId.get(id).dataset.title+' →';
    button.onclick = ()=>{ shelf.close(); read(byId.get(id)); };
    return button;
  });
  shelf.querySelector('div').replaceChildren(...buttons);
  open(shelf);
};

function read(book, direction=0){
  current = book;
  light(book);
  const data = book.dataset;
  const withinGoal = goal && matches(goal).includes(book);
  const route = withinGoal ? goal : goals.find(g=>matches(g).includes(book));
  if(!direction) readingOrder = withinGoal ? matches(goal) : volumes;
  const art = find('.lib-art');
  art.replaceChildren(book.firstElementChild.cloneNode(true));
  if (book.querySelector('.lib-print')){
    const credit=document.createElement('small');
    credit.textContent='Ilustración de LectorLab';
    art.append(credit);
  }
  find('.lib-tag').textContent = route.querySelector('span').textContent;
  find('#lib-name').textContent = data.title;
  find('.lib-author').textContent = data.author;
  stopVoice(find('.lib-detail'));
  find('.lib-detail .p-voice')?.remove();
  find('.lib-note').textContent = data.note;
  find('.lib-audio').append(voiceButton(data.id,['tip']));
  clubCard(data.id);
  find('.lib-practice').href = route.dataset.route;
  const shop = find('.lib-shop');
  shop.href = data.shop;
  shop.rel = (data.affiliate==='true' ? 'sponsored ' : '')+'noopener noreferrer';
  const edition = data.id === 'enfocate' ? 'Céntrate ' :
    data.id === 'como-leer-un-libro' ? 'de segunda mano ' : '';
  shop.textContent = (data.retailer ? 'Ver '+edition+'en '+data.retailer : 'Buscar en Amazon')+(data.affiliate==='true' ? ' (afiliado)' : '')+' ↗';
  bookmarks();
  sound('paper',Math.sign(direction||0));
  if (!detail.open) open(detail);
  detail.scrollTop = 0;
  const origin = book.getBoundingClientRect();
  const destination = art.getBoundingClientRect();
  const lift = !direction && origin.top>0 && origin.bottom<innerHeight;
  enter(art, {
    scale: lift ? Math.min(1,origin.width/destination.width) : .89,
    rotationY:direction*24 || -20,
    x:lift ? (origin.x-destination.x)*.24 : direction*18,
    y:lift ? (origin.y-destination.y)*.24 : 0,
    opacity:.65,
  },.52);
}
function turn(step){
  const n = readingOrder.length;
  read(readingOrder[(readingOrder.indexOf(current)+step+n)%n],step);
}
find('.lib-next').onclick = ()=>turn(1);
find('.lib-prev').onclick = ()=>turn(-1);
detail.onkeydown = e=>{
  if(e.key==='ArrowRight') turn(1);
  if(e.key==='ArrowLeft') turn(-1);
};
const clubCard = setupClub({room, byId, open, detail, motion});
bookmarks();
const params = new URLSearchParams(location.search);
choose(params.get('objetivo'));
const linkedBook = byId.get(params.get('libro'));
if (linkedBook && !find('dialog[open]')) read(linkedBook);
detail.addEventListener('close', ()=>{
  if (linkedBook && location.protocol.startsWith('http')) {
    const url = new URL(location.href);
    url.searchParams.delete('libro');
    history.replaceState(history.state,'',url);
  }
});
if(!motion.stopped){
  gsap.from('.lib-volume',{y:6,opacity:.6,stagger:.027,duration:.65,ease:'power2.out',clearProps:'transform,opacity'});
}
