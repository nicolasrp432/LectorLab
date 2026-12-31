import { gesture } from './peter-motion.js';
import { voiceButton, stopVoice } from './voice.js';
import { sound } from './sound.js';
import { bookmark } from './peter-memory.js';
import { clubPrefix as prefix } from './passport-keys.js';
import { gsap } from 'gsap';
import { club } from './data/club.js';
import { stamp } from './club-seals.js';
import './club.css';

const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const number = n => String(n).padStart(2,'0');
const formatDate = date => new Date(date).toLocaleDateString('es-ES', {day:'2-digit', month:'short', year:'numeric'});

// One record per book, independent of bookmarks, accounts and LectorApp.
function journal(ids) {
  const entries = new Map();
  let temporary = false;
  function load(id) {
    try {
      const entry = JSON.parse(localStorage.getItem(prefix + id));
      if (entry?.step === 'won' && Number.isFinite(entry.date) && !Number.isNaN(new Date(entry.date).valueOf())) {
        entries.set(id, entry);
      } else if (['question','challenge'].includes(entry?.step)) entries.set(id, entry);
      else entries.delete(id);
    } catch { temporary = true; }
  }
  ids.forEach(load);
  return {
    load,
    get temporary() { return temporary; },
    get: id => entries.get(id) || {},
    set(id, step, alternate=false) {
      // Reviewing a reading never removes its stamp or resets its date.
      if (entries.get(id)?.step === 'won') return;
      const entry = {step, alternate, date:Date.now()};
      entries.set(id, entry);
      try { localStorage.setItem(prefix + id, JSON.stringify(entry)); }
      catch { temporary = true; }
    }
  };
}

export function setupClub({room, byId, open, detail, motion}) {
  const ids = [...byId.keys()];
  const state = journal(ids);
  const title = id => escape(byId.get(id).dataset.title);
  const completed = id => state.get(id).step === 'won';
  const total = () => ids.filter(completed).length;
  const entry = room.querySelector('.club-entry');
  const start = detail.querySelector('.club-start');
  const modal = room.querySelector('#club');
  const page = modal.querySelector('.club-page');
  const caption = modal.querySelector('.club-caption');
  const find = selector => modal.querySelector(selector);
  const pages = Math.ceil(ids.length/6);
  let index = 0, active, animation;

  function sync() {
    entry.querySelector('.club-count').textContent = total()+'/'+ids.length;
    for (const id of ids) byId.get(id).classList.toggle('has-stamp', completed(id));
  }
  function card(id) {
    const status = {question:'Seguir leyendo', challenge:'Retomar el reto', won:'Ver mi sello'};
    start.innerHTML = `<span class="club-preview">${stamp(id)}</span>
      <span><small>Retos gratis · ${escape(club[id].seal)}</small>
      <strong>${status[state.get(id).step] || 'Leer con Peter'} →</strong></span>`;
    start.onclick = () => { detail.close(); resume(id); };
  }
  function stop() {
    animation?.progress(1).kill();
    animation = null;
  }
  motion.onChange(stopped => { if (stopped) stop(); });
  modal.addEventListener('close', () => {
    stop();
    const url = new URL(location.href);
    if ((url.hash === '#club' || url.searchParams.has('lectura')) && url.protocol.startsWith('http')) {
      url.searchParams.delete('lectura');
      url.hash = '';
      history.replaceState(history.state,'',url);
    }
  });
  const note = () => state.temporary ? 'Solo en esta página. El navegador no permite guardar el progreso.' : 'Tu progreso se guarda en este navegador.';
  const mailLink = label => state.temporary ? '' :
    `<a class="club-pass" href="/pasaporte/?pagina=cartas&amp;carta=${active}">${label} ↗</a>`;
  const heading = text => `<h2 id="club-title" tabindex="-1">${text}</h2>`;
  const albumBtn = '<button class="club-album">Mi álbum</button>';
  function show(view, content, turn=1) {
    stop();
    modal.dataset.view = view;
    const isAlbum = view === 'album';
    caption.innerHTML = isAlbum
      ? '<span>Biblioteca del faro</span><strong>Retos gratis<br><em>de Peter</em></strong>'
      : `<span>Lectura ${number(ids.indexOf(active)+1)} / ${ids.length}</span><strong>${title(active)}</strong><small>${escape(byId.get(active).dataset.author)}</small>`;
    stopVoice(page);
    page.innerHTML = content;
    if (!modal.open) open(modal);
    modal.scrollTop = 0;
    find('#club-title').focus({preventScroll:true});
    const back = find('.club-album');
    if (back) back.onclick = () => album(index);
    if(view==='won' && motion.stopped)sound('seal');
    else if(view!=='won')sound('paper',turn);
    if (motion.stopped) return;
    animation = gsap.timeline({defaults:{ease:'power3.out'}});
    animation.fromTo(page.children,{x:turn*13,opacity:.35},{x:0,opacity:1,duration:.38,stagger:.028,clearProps:'transform,opacity'});
    if (isAlbum) animation.fromTo(page.querySelectorAll('.club-slot'),{y:12,opacity:.35},{y:0,opacity:1,duration:.38,stagger:.035,clearProps:'transform,opacity'},0);
    if (view === 'won') {
      // The card catches the lantern light before the print travels to the album.
      const source = find('.club-picture').getBoundingClientRect();
      const target = find('.club-imprint').getBoundingClientRect();
      const x = source.left + source.width * (innerWidth <= 690 ? .62 : .45) - target.left - target.width/2;
      const y = source.top + source.height*.84 - target.top - target.height/2;
      animation.call(()=>sound('seal'),[],.97);
      animation.fromTo(find('.club-picture img'),{filter:'brightness(1)'},{filter:'brightness(1.16)',duration:.2,yoyo:true,repeat:1,clearProps:'filter'},0);

      animation.fromTo(find('.club-prize'),{x,y,scale:.16,rotation:18,opacity:.25},{x:0,y:0,scale:1,rotation:-5,opacity:1,duration:.76,ease:'power3.inOut'},.05)
        .fromTo(find('.club-postmark'),{scale:2.6,opacity:0},{scale:1,opacity:1,duration:.17,ease:'power3.in'},.83)
        .fromTo(find('.club-imprint'),{y:4},{y:0,duration:.18},1);
    }
  }
  function album(n, turn=1) {
    index = (n+pages)%pages;
    const group = ids.slice(index*6,index*6+6);
    const pending = group.find(id=>state.get(id).step && !completed(id));
    const slots = group.map(id => {
      const status = state.get(id).step;
      const label = completed(id) ? 'Sellado' : status ? 'Continuar' : 'Leer';
      return `<button class="club-slot" data-id="${id}" data-step="${status || 'new'}">
        <span class="club-print">${stamp(id)}${status ? '<i aria-hidden="true">'+(completed(id) ? '✓' : '→')+'</i>' : ''}</span>
        <span class="club-book"><span class="visually-hidden">${label} · </span>${title(id)}</span></button>`;
    }).join('');
    show('album',`<div class="club-label">Colección del faro · ${total()} de ${ids.length}</div>
      ${heading(total()===ids.length ? '¡Álbum completo!' : 'Mi álbum de sellos')}
      ${pending ? `<button class="club-resume">Continuar · ${title(pending)} →</button>` :
        `<p class="club-intro">${total()===ids.length ? 'Abre cualquier sello para descargarlo o volver a leer.' : 'Elige un libro y cumple su reto para darle color al sello.'}</p>`}
      <div class="club-grid">${slots}</div>
      <div class="club-paging"><button class="club-back" aria-label="Página anterior">←</button>
        <span aria-live="polite">Estante ${number(index+1)} / ${number(pages)}</span>
        <button class="club-forward" aria-label="Página siguiente">→</button></div>
      <p class="club-disclosure"><a href="/pasaporte/">Mis sellos locales ↗</a> · <a href="/academia/aula/#club">Club privado ↗</a><br>${note()}</p>`, turn);
    if (pending) find('.club-resume').onclick = () => resume(pending);
    for(const slot of page.querySelectorAll('.club-slot')) slot.onclick = () => resume(slot.dataset.id);
    find('.club-back').onclick = () => album(index-1,-1);
    find('.club-forward').onclick = () => album(index+1);
  }
  function visit() {
    const pending = ids.filter(id=>state.get(id).step && !completed(id))
      .sort((a,b)=>state.get(b).date-state.get(a).date)[0];
    album(pending ? Math.floor(ids.indexOf(pending)/6) : index);
  }
  function resume(id) {
    if(!completed(id)) bookmark(id);
    active = id;
    index = Math.floor(ids.indexOf(id)/6);
    const views = {question, challenge, won};
    (views[state.get(id).step] || story)();
  }
  function progress(step) {
    const labels = ['La idea','Tu decisión','El reto'];
    return `<div class="club-top">${albumBtn}<span class="club-label">${step} / 3 · ${labels[step-1]}</span></div>
      <div class="club-rule" aria-hidden="true"><div style="width:${step/3*100}%"></div></div>`;
  }
  function story() {
    const item = club[active];
    show('story',`${progress(1)}
      ${heading(escape(item.idea))}
      <p class="club-story">${escape(item.scene)}</p>
      <button class="club-primary club-question">Pasar a la pregunta →</button>
      <p class="club-disclosure">Escena original de LectorLab inspirada en el libro.</p>`);
    find('.club-question').onclick = () => {
      if (!state.get(active).step) state.set(active,'question');
      question();
    };
  }
  function question() {
    const item = club[active];
    const order = Math.random() < .5 ? [0,1] : [1,0];
    show('question',`${progress(2)}${heading(escape(item.question))}
      <div class="club-options">${order.map(i=>`<button class="club-answer">${escape(item.answers[i])}</button>`).join('')}</div>
      <p class="club-feedback" role="status"></p><button class="club-revisit">← Volver a la escena</button>`);
    page.querySelectorAll('.club-answer').forEach((button,i)=>{
      button.onclick = () => {
        if(order[i]===0){
          state.set(active,'challenge',state.get(active).alternate);
          challenge();
        } else {
          button.classList.add('retry');
          find('.club-feedback').textContent = 'Pista de Peter · '+item.idea;
          if (!motion.stopped) gsap.fromTo(button,{x:-5},{x:0,duration:.38,ease:'elastic.out(1,.32)'});
        }
      };
    });
    find('.club-revisit').onclick = story;
  }
  function challenge(alt=state.get(active).alternate) {
    const item = club[active];
    const prompt = alt ? byId.get(active).dataset.action : item.challenge;
    show('challenge',`${progress(3)}${heading('Ahora te toca.')}
      <p class="club-why">${escape(item.why)}</p>
      <div class="club-challenge"><span class="club-label">Reto de Peter</span>
      <p>${escape(prompt)}</p><button class="club-swap">Cambiar de reto ↻</button></div>
      <div class="club-controls"><button class="club-primary club-complete">${completed(active) ? 'Ver mi sello' : 'Ya lo hice · Sellar'}</button>
        <button class="club-later">Volveré luego</button></div>
      <p class="club-disclosure"><a href="/pasaporte/?pagina=retos">Mis retos ↗</a>${state.temporary?'':' · '+mailLink('Carta de Peter')}<br>${note()}</p>`);
    find('.club-swap').onclick = () => { state.set(active,'challenge',!alt); challenge(!alt); };
    find('.club-complete').onclick = () => {
      const fresh=!completed(active);
      state.set(active,'won',alt);
      window.dispatchEvent(new Event('lectorlab:stamp'));
      sync();
      won();
      if(fresh && !motion.stopped)gesture(modal,'win');
    };
    find('.club-later').onclick = () => modal.close();
  }
  function won() {
    const item = club[active];
    show('won',`<div class="club-label">Sello ${number(ids.indexOf(active)+1)} · ${total()} de ${ids.length} conseguidos</div>
      <div class="club-imprint"><div class="club-prize">${stamp(active)}</div>
        <span class="club-postmark" aria-hidden="true">LECTORLAB<b>✳</b>${formatDate(state.get(active).date)}</span></div>
      ${heading(escape(item.seal))}
      <p class="club-won">${escape(item.idea)}</p>
      <div class="club-controls">${albumBtn}<button class="club-download">Descargar sello ↓</button></div>
      <button class="club-revisit">Volver a leer</button><a class="club-pass" href="/pasaporte/?pagina=sellos">Ver en mi pasaporte →</a>${mailLink('Leer la carta de Peter')}<p class="club-disclosure" role="status">${note()}</p>`);
    find('.club-won').after(voiceButton('muelle',['sello']));
    find('.club-revisit').onclick = story;
    find('.club-download').onclick = () => download(active, find('.club-prize svg'), find('.club-disclosure'));
  }
  entry.onclick = visit;
  window.addEventListener('hashchange',()=>{ if (location.hash==='#club') visit(); });
  window.addEventListener('storage',e=>{
    if (e.key && !e.key.startsWith(prefix)) return;
    ids.forEach(state.load);
    sync();
    if (modal.open && modal.dataset.view==='album') album(index);
  });
  sync();
  const reading = new URLSearchParams(location.search).get('lectura');
  if (byId.has(reading)) resume(reading);
  else if (location.hash==='#club') visit();
  return card;
}

// Rasterise only the original inline artwork. No tracking or network upload.
async function download(id, svg, notice) {
  const art = svg.cloneNode(true);
  art.removeAttribute('style');
  art.setAttribute('width','1200');
  art.setAttribute('height','1500');
  const xml = new XMLSerializer().serializeToString(art);
  const file = URL.createObjectURL(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}));
  try {
    const image = new Image();
    image.src = file;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width=1200;
    canvas.height=1500;
    canvas.getContext('2d').drawImage(image,0,0);
    const a = document.createElement('a');
    a.download = 'LectorLab-'+id+'.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  } catch {
    notice.textContent = 'No se pudo descargar el sello. Inténtalo de nuevo.';
  } finally { URL.revokeObjectURL(file); }
}
