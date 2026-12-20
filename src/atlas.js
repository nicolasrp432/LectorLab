import { gesture as peterGesture } from './peter-motion.js';
import './atlas.css';
import { gsap } from 'gsap';
import { worldIds, worldKeys as keys, markVisited } from './passport-keys.js';
import { downloadSeal } from './welcome.js';

function saved(i) {
  try { return localStorage.getItem(keys[i]) === '1'; }
  catch { return false; }
}

export function setupAtlas(motion) {
  const root = document.querySelector('.atlas');
  if (!root || !window.HTMLDialogElement?.prototype.showModal) return;
  const find = s=>root.querySelector(s);
  const items = [...root.querySelectorAll('.at-copy article')];
  const cards = [...root.querySelectorAll('.at-card')];
  const stops = [...root.querySelectorAll('.at-stops button')];
  const seals = cards.map(card=>card.querySelector('.ll-seal'));
  const stage = find('.at-stage'), deck = find('.at-deck');
  const dialog = find('dialog'), body = find('.at-body');
  const play = find('.at-play'), book = find('.at-book');
  const count = ()=>earned.filter(Boolean).length;
  const earned = items.map((_,i)=>saved(i));
  const size = items.length;
  const wrap = gsap.utils.wrap(0,size);
  function nextMissing(from=0) {
    for(let n=0;n<size;n++) if (!earned[wrap(from+n)]) return wrap(from+n);
    return 0;
  }
  const requested = worldIds.indexOf(new URLSearchParams(location.search).get('mundo'));
  let current = requested < 0 ? nextMissing() : requested, sequence, gesture, entrance;

  // Images keep the five standalone SVG definitions in separate namespaces.
  const stamps = seals.map(svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg)));
  stops.forEach((stop,i)=>{
    const image = new Image();
    image.alt = '';
    image.src = stamps[i];
    stop.firstElementChild.append(image);
    stop.onclick = ()=>show(i);
  });
  root.classList.add('at-active');
  for (const element of [book,play,find('.at-nav')]) element.hidden = false;
  function refresh() {
    book.querySelector('span').textContent = count()+'/'+size;
    const [before,after] = items[0].querySelectorAll('.at-quote p');
    before.hidden = earned[0];
    after.hidden = !earned[0];
    stops.forEach((el,i)=>{
      el.classList.toggle('is-earned',earned[i]);
      el.setAttribute('aria-label',items[i].dataset.name+(earned[i]?', sello conseguido':''));
      el.setAttribute('aria-pressed',String(i===current));
    });
    play.firstChild.nodeValue = earned[current] ? 'Ver mi sello ' : 'Probar el reto ';
  }
  function show(index,instant=false) {
    const next = wrap(index);
    if (!instant && next===current) return;
    const dir = wrap(next-current)<=size/2 ? 1 : -1;
    const old = current;
    current = next;
    sequence?.progress(1).kill();
    const item = items[next], card = cards[next];
    items.forEach(el=>{el.hidden = el!==item;});
    root.style.setProperty('--at-bg',item.dataset.bg);
    root.style.setProperty('--foil',item.dataset.foil);
    root.dataset.index = next;
    refresh();
    find('.at-live').textContent = item.dataset.name+' · '+item.querySelector('.at-label').innerText;
    const moving = !instant && !motion.stopped;
    const tl = sequence = gsap.timeline();
    cards.forEach((el,i)=>{
      const front = i===next, side = i===wrap(next-1)?-1:i===wrap(next+1)?1:0;
      const pose = {rotation:front?2:side*8,scale:front?1:.94,xPercent:side*7,yPercent:front?0:-2,
        rotationY:0, opacity:front||side?1:0};
      el.setAttribute('aria-hidden',String(!front));
      el.style.zIndex = front?4:i===old?3:side?2:1;
      if (!moving) gsap.set(el,pose);
      else if (front) tl.fromTo(el,{rotation:dir*9,rotationY:dir*18,xPercent:dir*25,yPercent:3,scale:.91,opacity:0},
        {...pose,duration:.72,ease:'power3.out'},0);
      else tl.to(el,{...pose,duration:.55,ease:'power3.out'},0);
    });
    if (!moving) {
      gsap.set(item.children,{clearProps:'opacity,transform'});
      return;
    }
    const path = card.querySelector('.at-trail path');
    const dot = card.querySelector('.at-trail circle');
    const length = path.getTotalLength();
    dot.setAttribute('opacity','1');
    const progress = {value:0};
    tl.fromTo(item.children,{opacity:0,y:14},{opacity:1,y:0,duration:.48,stagger:.07,ease:'power3.out',clearProps:'opacity,transform'},0)
      .fromTo(card.querySelector('.at-guide'),{scale:.68,y:15},{scale:1,y:0,duration:.64,ease:'back.out(2)'},.14)
      .fromTo(card.querySelector('.ll-eyes'),{x:-dir*6},{x:0,duration:.65,ease:'power2.inOut'},.24)
      .fromTo(card.querySelector('.ll-eyes'),{scaleY:1},{scaleY:.05,transformOrigin:'50% 50%',duration:.075,yoyo:true,repeat:1},.87)
      .fromTo(card.querySelector('.at-medal'),{scale:1.55,rotation:20,opacity:0},{scale:1,rotation:-9,opacity:1,duration:.48,ease:'back.out(2)'},.32)
      .to(progress,{value:1,duration:1.12,ease:'power2.inOut',onUpdate(){
        const pt=path.getPointAtLength(length*progress.value);
        dot.setAttribute('cx',pt.x);
        dot.setAttribute('cy',pt.y);
      }},.05);
  }

  show(current,true);
  find('.at-prev').onclick=()=>show(current-1);
  find('.at-next').onclick=()=>show(current+1);
  find('.at-nav').addEventListener('keydown',e=>{
    const jump = {ArrowRight:current+1,ArrowLeft:current-1,Home:0,End:size-1}[e.key];
    if (jump===undefined) return;
    e.preventDefault();
    show(jump);
    stops[current].focus({preventScroll:true});
  });
  const reset = ()=> {
    gesture=null;
    gsap.to(deck,{x:0,rotationY:0,rotationX:0,duration:motion.stopped?0:.45,overwrite:true});
  };
  stage.onpointerdown = e=>{
    if (!e.isPrimary || e.button!==0) return;
    stage.setPointerCapture(e.pointerId);
    gesture={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  stage.onpointermove = e=>{
    if (motion.stopped || !e.isPrimary) return;
    if (gesture) {
      const dx = gsap.utils.clamp(-90,90,e.clientX-gesture.x);
      gsap.to(deck,{x:dx*.46,rotationY:dx*.09,duration:.14,overwrite:true});
    } else if (e.pointerType==='mouse') {
      const rect = stage.getBoundingClientRect();
      gsap.to(deck,{rotationY:((e.clientX-rect.left)/rect.width-.5)*12,
        rotationX:(.5-(e.clientY-rect.top)/rect.height)*10,duration:.45,overwrite:true});
    }
  };
  stage.onpointerup = e=>{
    if (gesture?.id!==e.pointerId) return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.3) show(current+(dx<0?1:-1));
    reset();
  };
  stage.onpointercancel=reset;
  stage.onpointerleave=()=>{if (!gesture) reset();};
  if (!motion.stopped) {
    entrance=gsap.from(stage,{y:32,opacity:0,duration:.9,ease:'power3.out',clearProps:'opacity,transform',
      scrollTrigger:{trigger:root,start:'top 85%',once:true}});
  }
  motion.onChange(stopped=>{
    if (stopped) {
      sequence?.progress(1);
      entrance?.progress(1);
      entrance?.scrollTrigger?.kill();
      reset();
    }
  });

  function panel(title,content) {
    body.innerHTML='<h3 tabindex="-1" id="at-title">'+title+'</h3>'+content;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    body.firstElementChild.focus({preventScroll:true});
  }
  function storageNote() {
    return earned.some((v,i)=>v && !saved(i)) ?
      'El navegador no ha guardado todos los sellos. Descárgalos antes de salir.' :
      'Colección de LectorLab en este navegador. No cambia tu progreso en la app.';
  }
  function passport(){
    panel('Mi pasaporte',`<p>${count()===size?'¡Completaste los cinco mundos!':count()+' de '+size+' sellos conseguidos'}</p>
      <div class="at-list">${items.map((item,i)=>`<button type="button" class="${earned[i]?'is-earned':''}">
        <img alt="" src="${stamps[i]}"><span><strong>${item.dataset.stamp}</strong>${item.dataset.name}</span>
        <b>${earned[i]?'Ver sello':'Explorar'} →</b></button>`).join('')}</div>
      <a class="btn" href="/pasaporte/?pagina=mundos">Mi pasaporte de lectura →</a>
      <small>${storageNote()}</small>`);
    body.querySelectorAll('.at-list button').forEach((el,i)=>el.onclick=()=>{
      show(i);
      if (earned[i]) receipt(i);
      else {dialog.close(); play.focus({preventScroll:true});}
    });
  }
  function receipt(i,why='') {
    const done = count()===size;
    const route = new URL(document.querySelector('.ll-enter').href);
    route.searchParams.set('utm_content','atlas');
    const title = items[i].dataset.stamp;
    panel(title,`<div class="p-medal"><div class="p-prize" aria-hidden="true"><img src="/assets/biblioteca/peter-0.webp" width="625" height="625" alt=""></div><img class="at-won" src="${stamps[i]}" alt=""></div>
      <p>${why || 'Sello conseguido en '+items[i].dataset.name+'.'}</p>
      <strong>${done?'¡Pasaporte completo!':count()+' de '+size+' sellos'}</strong>
      ${done?'<a class="btn" href="'+route+'" referrerpolicy="no-referrer">Abrir LectorApp ↗</a>':'<button type="button" class="btn at-onward">Siguiente reto →</button>'}
      <button type="button" class="at-save">Descargar mi sello</button>
      <a class="at-save-pass" href="/pasaporte/?pagina=sellos">Ver en mi pasaporte →</a>
      <small>${storageNote()}</small>`);
    const onward = body.querySelector('.at-onward');
    if(onward) onward.onclick=()=>{
      dialog.close();
      show(nextMissing(i+1));
      play.focus({preventScroll:true});
    };
    find('.at-save').onclick=()=>downloadSeal(seals[i],i?'LectorLab-'+title.replaceAll(' ','-'):undefined);
    if(why && !motion.stopped)peterGesture(find('.p-prize'),'win');
    if (!motion.stopped) gsap.from(find('.at-won'),{scale:1.42,rotation:-22,opacity:0,ease:'back.out(2)',duration:.52});
  }
  function challenge(i) {
    if (earned[i]) return receipt(i);
    markVisited(worldIds[i]);
    if (i===0) {
      const retry=document.querySelector('.ll-case[data-phase=hint] .ll-again');
      retry?.click();
      const dock=document.querySelector('#reto');
      dock.querySelector('#ll-case').focus({preventScroll:true});
      dock.scrollIntoView({block:'start',behavior:motion.stopped?'instant':'smooth'});
      return;
    }
    panel(cards[i].querySelector('strong').innerText,'');
    body.append(items[i].querySelector('template').content.cloneNode(true));
    const text=find('.at-text'), question=find('.at-question'), choices=find('.at-options'), help=find('.at-help');
    const hide = i===1 || i===3;
    const ready = document.createElement('button');
    ready.type='button';
    ready.className='btn';
    ready.textContent='Ocultar y recordar →';
    if (hide) {
      text.after(ready);
      question.hidden=choices.hidden=true;
      ready.onclick=()=>{
        text.hidden=ready.hidden=true;
        question.hidden=choices.hidden=false;
        choices.firstElementChild.focus();
      };
    }
    for (const button of choices.children) button.onclick=()=>{
      if (!button.hasAttribute('data-right')) {
        help.textContent=help.dataset.hint;
        if (hide) {
          question.hidden=choices.hidden=true;
          text.hidden=ready.hidden=false;
          ready.focus();
        }
        return;
      }
      earned[i]=true;
      try { localStorage.setItem(keys[i],'1'); } catch { /* Export still works. */ }
      window.dispatchEvent(new Event('lectorlab:stamp'));
      refresh();
      receipt(i,help.dataset.why);
    };
  }
  play.onclick=()=>challenge(current);
  document.querySelector('.ll-atlas-link').addEventListener('click',()=>{
    show(nextMissing(),true);
    root.focus({preventScroll:true});
  });
  if (requested === 0 && location.hash === '#reto') {
    markVisited(worldIds[0]);
  }
  if (requested >= 0 && location.hash === '#lectorapp') {
    requestAnimationFrame(()=>{
      root.scrollIntoView({block:'start',behavior:'instant'});
      challenge(requested);
    });
  }
  book.onclick=passport;
  find('.at-close').onclick=()=>dialog.close();
  window.addEventListener('lectorlab:faro',()=>{
    earned[0]=true;
    show(nextMissing(),true);
  });
  window.addEventListener('storage',e=>{
    if (e.key===null || keys.includes(e.key)) {
      keys.forEach((key,i)=>{ if(e.key===null || e.key===key) earned[i]=saved(i); });
      refresh();
      if (dialog.open) passport();
    }
  });
}
