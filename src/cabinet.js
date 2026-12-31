import { sound } from './sound.js';
import { motion } from './common.js';
import { gsap } from 'gsap';
import './cabinet.css';

const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const modal = one('#cabinet');
const sheets = all('.cab-sheet');
const pause = one('.cab-pause');
const spots = all('[data-spot]');
const stage = one('.cab-stage');
let current = 0;
let opener;
let animation;
let onScreen = true;
const daylight = gsap.timeline({ paused:true, repeat:-1, yoyo:true })
  .to('.cab-sun', {opacity:.78, scale:1.2, ease:'sine.inOut', duration:6},0)
  .to('.cab-light',{opacity:.92, ease:'sine.inOut', duration:3, repeat:1, yoyo:true},0)
  .to('.cab-motes i',{x:18, y:-36, opacity:.84, stagger:.16, duration:3.28, ease:'sine.inOut'},0);

function syncMotion() {
  const freeze = motion.stopped || !onScreen || document.hidden || modal.open;
  stage.classList.toggle('still', freeze);
  daylight.paused(freeze);
  if(motion.stopped) animation?.progress(1);
  pause.setAttribute('aria-label',motion.stopped ? 'Activar animaciones' : 'Pausar animaciones');
  pause.querySelector('path').setAttribute('d',motion.stopped ? 'M6 4l13 8-13 8z' : 'M8 5v14M16 5v14');
}
pause.hidden = false;
pause.onclick = () => one('#motion-toggle').click();
motion.onChange(syncMotion);
document.addEventListener('visibilitychange',syncMotion);
new IntersectionObserver(([entry])=>{ onScreen=entry.isIntersecting; syncMotion(); }).observe(stage);
syncMotion();

function present(n, step=0){
  animation?.progress(1).kill();
  current=(n+sheets.length)%sheets.length;
  const sheet=sheets[current];
  sheets.forEach(el=>{el.hidden=el!==sheet;});
  modal.setAttribute('aria-labelledby','cab-title-'+current);
  one('.cab-pager span').textContent='0'+(current+1)+' / 0'+sheets.length;
  sound(step?'paper':'creak',Math.sign(step));
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  if(!step) sheet.querySelector('h2').focus({preventScroll:true});
  syncMotion();
  if (motion.stopped) return;
  animation=gsap.timeline({defaults:{ease:'power3.out'}});
  if(!step) animation.fromTo(modal,{opacity:.2,y:16,scale:.96},
    {opacity:1,y:0,scale:1,duration:.32,clearProps:'transform,opacity'},0);
  animation.fromTo(sheet.querySelector('.cab-closeup'),{opacity:.5,scale:1.08},
    {opacity:1,scale:1,duration:.65,clearProps:'transform,opacity'},0)
    .fromTo(sheet.querySelectorAll('.cab-info > *'),{opacity:.25,x:step*14,y:step?0:8},
    {opacity:1,y:0,x:0,duration:.35,stagger:.035,clearProps:'transform,opacity'},0);
}

for(const link of spots) {
  link.setAttribute('aria-haspopup','dialog');
  const index=Number(link.dataset.spot);
  const highlight=()=>{stage.dataset.active=index;};
  const clear=()=>{delete stage.dataset.active;};
  link.addEventListener('pointerenter',highlight);
  link.addEventListener('pointerleave',clear);
  link.addEventListener('focus',highlight);
  link.addEventListener('blur',clear);
  link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey) return;
    e.preventDefault();
    opener=link;
    present(index);
  });
}
one('.cab-prev').onclick=()=>present(current-1,-1);
one('.cab-next').onclick=()=>present(current+1,1);
one('.cab-close').onclick=()=>modal.close();
modal.onkeydown=e=>{
  if(e.key==='ArrowRight') present(current+1,1);
  if(e.key==='ArrowLeft') present(current-1,-1);
};
modal.onclick=e=>{
  if(e.target!==modal) return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) modal.close();
};
modal.onclose=()=>{
  animation?.progress(1);
  syncMotion();
  opener?.focus({preventScroll:true});
  delete stage.dataset.active;
};

// Catalog filters share the existing category and skill URLs. Free text stays local.
const choices=all('.trio-head button');
choices.forEach(button=>button.onclick=()=>{
  for(const item of choices) {
    item.setAttribute('aria-pressed',String(item===button));
    document.getElementById(item.getAttribute('aria-controls')).hidden=item!==button;
  }
});
const use=one('#accessory-use');
const uses={
  noche:['lampara','e-reader','luz-escritorio'],
  mesa:['atril','luz-escritorio','temporizador'],
  estudio:['notas-transparentes','guia-lectura','atril','temporizador'],
};
const filters=all('[data-filter-type]');
const select=one('#filter-skill');
const search=one('#cab-query');
const params=new URLSearchParams(location.search);
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const cards=all('#product-grid .product-card,.featured-course').map(el=>({
  el, content:clean(el.textContent), container:el.closest('.shop-featured') || el,
}));
let type=filters.find(b=>b.dataset.filterType===params.get('tipo'))?.dataset.filterType || 'all';
if([...select.options].some(o=>o.value===params.get('habilidad'))) select.value=params.get('habilidad');

if(type==='gadget' && Object.hasOwn(uses,params.get('uso'))) use.value=params.get('uso');
function apply(updateUrl=true) {
  one('#accessory-filter').hidden=type!=='gadget';
  if(type!=='gadget')use.value='all';
  const keys=clean(search.value).split(/\s+/);
  const skill=select.value;
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filterType===type)));
  let visible=0;
  cards.forEach(({el,content,container})=>{
    const category=el.classList.contains('product-card--kit')?'kit':el.dataset.type;
    const match=(type==='all'||type===category) &&
      (use.value==='all'||uses[use.value].includes(el.dataset.product)) &&
      (skill==='all'||el.dataset.skills.split(' ').includes(skill)) && keys.every(k=>content.includes(k));
    container.hidden=!match;
    if(match) visible++;
  });
  one('#filter-count').textContent=visible===1?'1 producto':visible+' productos';
  one('#filter-empty').hidden=visible>0;
  if(updateUrl && location.protocol.startsWith('http')){
    const url=new URL(location.href);
    for(const [key,value] of [['tipo',type],['habilidad',skill],['uso',use.value]]){
      if(value==='all') url.searchParams.delete(key);
      else url.searchParams.set(key,value);
    }
    history.replaceState(history.state,'',url);
  }
}
function reset(category){
  type=category;
  use.value='all';
  select.value='all';
  search.value='';
  apply();
}
filters.forEach(b=>b.onclick=()=>{type=b.dataset.filterType;apply();});
select.onchange=use.onchange=()=>apply();
search.oninput=()=>apply(false);
one('#filter-reset').onclick=()=>{reset('all');search.focus();};
for(const link of all('[data-accessories]')){
  link.onclick=()=>{
    opener=null;
    modal.close();
    reset('gadget');
    one('[data-filter-type="gadget"]').focus({preventScroll:true});
  };
}
apply(false);
if (!location.hash && (type !== 'all' || select.value !== 'all') &&
    performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  one('#catalogo').scrollIntoView({behavior:'instant'});
}
