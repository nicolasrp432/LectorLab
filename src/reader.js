import { sound } from './sound.js';
import { bookmark } from './peter-memory.js';
import './reader.css';
import { gsap } from 'gsap';

// A board pivots as one piece. Each paper strip inherits the angle of
// the previous one so the free edge trails the binding during the turn.
function hinge(leaf,front,back,hard) {
  const count = hard ? 1 : 10;
  leaf.style.setProperty('--pieces',count);
  leaf.style.setProperty('--page-a','url("'+front+'")');
  leaf.style.setProperty('--page-b','url("'+back+'")');
  leaf.replaceChildren();
  let parent = leaf;
  const strips = Array.from({length:count},(_,i)=>{
    const part=document.createElement('i');
    part.style.setProperty('--front',100*i/Math.max(1,count-1)+'%');
    part.style.setProperty('--back',100*(count-i-1)/Math.max(1,count-1)+'%');
    part.append(document.createElement('b'),document.createElement('b'));
    parent.append(part);
    parent=part;
    return part;
  });
  leaf.hidden=false;
  return progress=>{
    const bend=Math.sin(progress*Math.PI);
    const delta=hard?0:4.7*bend;
    strips.forEach((s,i)=>{
      const angle=i===0?-180*progress-delta*4.5:delta;
      s.style.transform='rotateY('+angle+'deg)';
      s.style.setProperty('--shade',bend*(.22-.016*i));
    });
  };
}

export function setupReader(motion,dialog,book,sync) {
  if(typeof dialog.showModal!=='function')return;
  const pages=JSON.parse(dialog.dataset.pages);
  const find=s=>dialog.querySelector('.dusk-'+s);
  const desk=find('desk'),spread=find('spread'),left=find('left'),right=find('right');
  const leaf=find('leaf'),back=find('back'),forward=find('forward'),zoom=find('zoom');
  const end=find('end'),count=find('count'),sail=find('sail');
  const narrow=matchMedia('(max-width:680px) and (orientation:portrait)');
  const total=pages.length;
  const single=()=>narrow.matches||large;
  let large=false, page=2, animation, start, closing=false;
  const align=n=>single()?n:n-n%2;
  const source=n=>pages[n-1].src;
  function paint(slot,n){
    const img=slot.querySelector('img');
    img.hidden=n>total;
    if(n<=total) {
      img.alt=pages[n-1].title;
      img.src=source(n);
    }
    if(slot===right)end.hidden=n<=total;
  }
  function finish(){
    animation?.progress(1);
    animation=null;
  }
  function render(){
    desk.classList.toggle('is-single',single());
    desk.classList.toggle('is-large',large);
    page=align(page);
    paint(left,page);
    paint(right,single()?page:page+1);
    left.style.visibility='';
    leaf.hidden=true;
    leaf.replaceChildren();
    desk.scrollTop=desk.scrollLeft=0;
    count.textContent=(single()||page===total?page:page+'–'+(page+1))+' de '+total;
    back.disabled=page===2;
    forward.disabled=page===total;
    zoom.textContent=large?'Reducir':'Ampliar';
    zoom.setAttribute('aria-pressed',String(large));
    sail.hidden=!(page===total&&single());
    find('detail').hidden=!sail.hidden;
    // Fetch only the next sheet, never the whole sample on page load.
    const next=page+(single()?1:2);
    for(let i=next;i<next+(single()?1:2)&&i<=total;i++) {
      const img=new Image();
      img.src=source(i);
    }
  }
  function turn(direction){
    if(!dialog.open||closing)return;
    finish();
    const from=page;
    const target=from+direction*(single()?1:2);
    if(target<2||target>total)return;
    sound('paper',direction);
    page=target;
    bookmark('sample',page);
    if(motion.stopped||large){ render();return; }
    const a=direction>0?from:target,b=direction>0?target:from;
    const draw=hinge(leaf,source(single()?a:a+1),source(b),false);
    if(single())paint(right,b);
    else {paint(left,a);paint(right,b+1);}
    const state={t:direction>0?0:1};
    draw(state.t);
    animation=gsap.to(state,{t:1-state.t,duration:.64,ease:'power2.inOut',onUpdate:()=>draw(state.t),onComplete:render});
  }
  function open(e){
    if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button||e.defaultPrevented)return;
    if(e.currentTarget.classList.contains('return-main') && !e.currentTarget.dataset.resume)return;
    e.preventDefault();
    openPage(Number(e.currentTarget.dataset.resume));
  }
  function openPage(requested){
    if(dialog.open)return;
    const origin=book.getBoundingClientRect();
    dialog.showModal();
    sound('paper',1);
    sync();
    large=false;
    page=Number.isInteger(requested)&&requested>=2&&requested<=total ? requested : 2;
    render();
    if(motion.stopped)return;
    const target=right.getBoundingClientRect();
    const draw=hinge(leaf,source(1),source(page),true);
    draw(0);
    left.style.visibility='hidden';
    const state={t:0};
    book.style.opacity='0';
    animation=gsap.timeline({onComplete:render});
    animation.fromTo(find('veil'),{opacity:0},{opacity:1,duration:.47,ease:'sine.out'})
      .fromTo(find('bar'),{opacity:0},{opacity:1,duration:.25},.22)
      .fromTo(spread,{
      x:origin.left+origin.width/2-target.left-target.width/2,
      y:origin.top+origin.height/2-target.top-target.height/2,
      scale:origin.height/target.height,rotationY:-23,rotationZ:1
    },{x:0,y:0,scale:1,rotationY:0,rotationZ:0,duration:.69,ease:'power3.inOut',clearProps:'transform'},0)
      .to(state,{t:1,duration:.86,ease:'power2.inOut',onUpdate:()=>draw(state.t)},.4)
      .fromTo(find('controls'),{opacity:0,y:9},{opacity:1,y:0,duration:.35,clearProps:'opacity,transform'},.64);
  }
  function close() {
    if(closing)return;
    if(motion.stopped||large){dialog.close();return;}
    finish();
    closing=true;
    const origin=book.getBoundingClientRect();
    const target=right.getBoundingClientRect();
    const draw=hinge(leaf,source(1),source(page),true);
    draw(1);
    left.style.visibility='hidden';
    const state={t:1};
    animation=gsap.timeline({onComplete:()=>{
      book.style.opacity='';
      dialog.close();
    }});
    animation.to(state,{t:0,duration:.48,ease:'power2.inOut',onUpdate:()=>draw(state.t)})
      .to([find('controls'),find('bar')],{opacity:0,duration:.19},0)
      .to(spread,{
        x:origin.left+origin.width/2-target.left-target.width/2,
        y:origin.top+origin.height/2-target.top-target.height/2,
        scale:origin.height/target.height,rotationY:-23,rotationZ:1,
        duration:.49,ease:'power3.inOut'
      },.25)
      .to(find('veil'),{opacity:0,duration:.34},.4);
  }
  document.querySelectorAll('[data-browse], .return-main').forEach(a=>{
    if(a.hasAttribute('data-browse')){
      a.setAttribute('aria-haspopup','dialog');
      a.setAttribute('aria-controls',dialog.id);
    }
    a.addEventListener('click',open);
  });
  const url=new URL(location.href);
  const targetPage=Number(url.searchParams.get('muestra'));
  if(url.pathname==='/' && Number.isInteger(targetPage) && targetPage>=2 && targetPage<=total){
    url.searchParams.delete('muestra');
    history.replaceState(history.state,'',url);
    openPage(targetPage);
  }
  back.onclick=()=>turn(-1);
  forward.onclick=()=>turn(1);
  zoom.onclick=()=>{
    if(closing)return;
    finish();
    large=!large;
    render();
    if(large)desk.focus({preventScroll:true});
  };
  find('close').onclick=close;
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>dialog.close()));
  dialog.addEventListener('close',()=>{
    animation?.kill();
    animation=null;
    closing=false;
    start=null;
    book.style.opacity='';
    gsap.set([find('bar'),find('controls'),find('veil'),spread],{clearProps:'opacity,transform'});
    leaf.hidden=true;
    leaf.replaceChildren();
    left.style.visibility='';
  });
  dialog.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||large&&e.target===desk)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      if(!e.repeat)turn(e.key==='ArrowRight'?1:-1);
    }
  });
  desk.onpointerdown=e=>{
    if(large||!e.isPrimary||e.button!==0||e.target.closest('a'))return;
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
    desk.setPointerCapture(e.pointerId);
  };
  desk.onpointerup=e=>{
    if(start?.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.25)turn(dx<0?1:-1);
    start=null;
  };
  desk.onpointercancel=()=>{start=null;};
  narrow.addEventListener('change',()=>{ if(dialog.open){finish();render();} });
  motion.onChange(stopped=>{if(stopped)finish();});
  addEventListener('pagehide',()=>{ if(dialog.open)dialog.close(); });
}
