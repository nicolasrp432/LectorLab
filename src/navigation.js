import './navigation.css';
import { setupLight } from './harbor-light.js';
import { clubPrefix, worldKeys } from './passport-keys.js';

// Only persisted, earned seals count. A storage error is not an empty passport.
function countSeals(ids) {
  let total=0;
  try {
    for(const key of worldKeys) if(localStorage.getItem(key)==='1') total++;
    for(const id of ids){
      const value=localStorage.getItem(clubPrefix+id);
      if(!value) continue;
      try {
        const row=JSON.parse(value);
        if(row?.step==='won' && Number.isFinite(row.date) && Number.isFinite(new Date(row.date).valueOf())) total++;
      } catch { /* A damaged entry does not erase the other seals. */ }
    }
    return total;
  } catch { return null; }
}

export function setupNavigation(motion){
  const header=document.querySelector('.port');
  if(!header) return;
  const find=s=>header.querySelector(s);
  const menu=find('details'), trigger=find('summary'), chart=find('.port-chart');
  const closeButton=find('.port-close');
  const pass=find('.port-pass'), count=pass.querySelector('b');
  const ids=header.dataset.seals.split(' ');
  const still=()=>motion?.stopped ?? (document.documentElement.dataset.motion==='off' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(!motion) {
    try { if(sessionStorage.getItem('lectorlab-motion')==='off') document.documentElement.dataset.motion='off'; }
    catch { /* Storage is optional. */ }
  }
  setupLight(still, motion);
  function update(){
    const n=countSeals(ids);
    const previous=count.textContent;
    count.hidden=false;
    count.textContent=n===null?'–':String(n);
    const note=n===null?'No se puede consultar el progreso en este navegador':
      `${n} ${n===1?'sello conseguido':'sellos conseguidos'} de ${worldKeys.length+ids.length}`;
    pass.title=note;
    pass.setAttribute('aria-label','Mi pasaporte · '+note);
    if(previous && Number(previous)<n && !still()){
      count.animate?.([{transform:'scale(1)'},{transform:'scale(1.38) rotate(-8deg)'},{transform:'scale(1)'}],
        {duration:540,easing:'ease-out'});
    }
  }
  update();
  window.addEventListener('lectorlab:faro',update);
  window.addEventListener('lectorlab:stamp',update);
  window.addEventListener('storage',e=>{
    if(!e.key || e.key.startsWith(clubPrefix) || worldKeys.includes(e.key)) update();
  });
  const blocked=new Set();
  function unlock(){
    find('.port-depart')?.classList.remove('port-depart');
    for(const node of blocked) node.inert=false;
    blocked.clear();
  }
  function close(focus=false){
    menu.open=false;
    unlock();
    if(focus) trigger.focus({preventScroll:true});
  }
  closeButton.hidden=false;
  closeButton.onclick=()=>close(true);
  find('.port-shade').onclick=()=>close(true);
  menu.addEventListener('toggle',()=>{
    if(!menu.open) return unlock();
    chart.scrollTop=0;
    for(const el of document.querySelectorAll('body > main,body > footer,body > .skip')){
      if(!el.inert){el.inert=true;blocked.add(el);}
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.open){
      e.preventDefault();
      close(true);
    }
  });
  header.addEventListener('focusout',e=>{
    if(menu.open && e.relatedTarget && !header.contains(e.relatedTarget)) close();
  });
  window.addEventListener('pagehide',()=>close());
  window.addEventListener('pageswap',e=>{
    if(still()) e.viewTransition?.skipTransition();
  });
  window.addEventListener('pageshow',e=>{
    if(e.persisted){close();update();}
  });

  // Preserve native links, scroll restoration, modified clicks and browser history.
  header.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a || e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const samePage=a.pathname===location.pathname && a.search===location.search;
    if(menu.open && !samePage && !still() && 'onpageswap' in window){
      // Keep the selected illustration in the outgoing frame. No navigation timers.
      find('.port-depart')?.classList.remove('port-depart');
      if(a.classList.contains('port-place')) a.classList.add('port-depart');
      return;
    }
    if(menu.open) close();
    if(!samePage || !a.hash) return;
    const target=document.getElementById(a.hash.slice(1));
    if(!target || target.tagName==='DIALOG') return;
    if(!target.hasAttribute('tabindex')) target.tabIndex=-1;
    target.focus({preventScroll:true});
    if(!still()){
      const shine=document.createElement('div');
      shine.className='port-light';
      document.body.append(shine);
      shine.onanimationend=shine.onanimationcancel=()=>shine.remove();
      setTimeout(()=>shine.remove(),950);
    }
  });
  if(document.body.dataset.page==='home'){
    const stops=[['story','historia'],['app','viaje'],['faro','reto'],['app','lectorapp']]
      .map(([key,id])=>[key,document.getElementById(id)]).filter(([,el])=>el);
    const links=[...header.querySelectorAll('[data-stop]')];
    let last,queued=false;
    function locate(){
      queued=false;
      const line=innerHeight*.42;
      let active=scrollY<80?'home':'';
      for(const [key,el] of stops){
        const {top,bottom}=el.getBoundingClientRect();
        if(top<=line && bottom>line) active=key;
      }
      if(last===active) return;
      last=active;
      for(const a of links){
        if(a.dataset.stop===active) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      }
    }
    const queue=()=>{if(!queued){queued=true;requestAnimationFrame(locate);}};
    addEventListener('scroll',queue,{passive:true});
    addEventListener('resize',queue);
    addEventListener('pageshow',queue);
    locate();
  }
}
