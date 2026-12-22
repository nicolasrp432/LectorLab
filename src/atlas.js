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
    current = next;
    // Keep every layer at its current position on rapid clicks, including reversals.
    sequence?.kill();
    const item = items[next], card = cards[next];
    const moving = !instant && !motion.stopped;
    const tl = sequence = gsap.timeline();
    const colors = {'--at-bg':item.dataset.bg,'--foil':item.dataset.foil};
    if (moving) tl.to(root,{...colors,duration:.64,ease:'sine.inOut'},0);
    else gsap.set(root,colors);
    root.dataset.index = next;
    refresh();
    find('.at-live').textContent = item.dataset.name+' · '+item.querySelector('.at-label').textContent;
    items.forEach((el,i)=>{
      const front = i===next;
      el.setAttribute('aria-hidden',String(!front));
      const target = {autoAlpha:front?1:0,x:front?0:-dir*14};
      if (!moving) gsap.set(el,target);
      else {
        if (front && !gsap.getProperty(el,'opacity')) gsap.set(el,{x:dir*14});
        tl.to(el,{...target,duration:front ? .36 : .2,ease:'sine.inOut'},front ? .16 : 0);
      }
    });
    // The deck tilts as a unit. The postcards never intersect in 3D space.
    cards.forEach((el,i)=>{
      const front = i===next;
      el.setAttribute('aria-hidden',String(!front));
      const target = {opacity:front?1:0,rotation:front?2:-dir*3,scale:front?1:.97,xPercent:front?0:-dir*6};
      if (!moving) {
        gsap.set(el,{...target,zIndex:front?3:1});
      } else if (front) {
        if (!gsap.getProperty(el,'opacity')) {
          gsap.set(el,{rotation:dir*6,scale:.965,xPercent:dir*10});
        }
        // Only lift the incoming layer when it is still transparent.
        if (gsap.getProperty(el,'opacity')<.01) {
          const order = [...cards].sort((a,b)=>a.style.zIndex-b.style.zIndex);
          order.forEach((other,j)=>other.style.zIndex=j+1);
          el.style.zIndex=size+1;
        }
        tl.to(el,{...target,duration:.56,ease:'power2.inOut'},0);
      } else {
        tl.to(el,{xPercent:target.xPercent,rotation:target.rotation,scale:target.scale,duration:.54,ease:'sine.inOut'},0);
        tl.to(el,{opacity:0,duration:.23,ease:'sine.inOut'},.33);
      }
    });
    // Restore any interrupted accent animation before reusing a postcard.
    gsap.set(root.querySelectorAll('.at-guide'),{y:0});
    if (!moving) return;
    const path = card.querySelector('.at-trail path');
    const dot = card.querySelector('.at-trail circle');
    const length = path.getTotalLength();
    dot.setAttribute('opacity','1');
    const progress = {value:0};
    tl.to(card.querySelector('.at-guide'),{y:-4,duration:.26,yoyo:true,repeat:1,ease:'sine.inOut'},.32)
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
