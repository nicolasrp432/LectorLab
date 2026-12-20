import { mailbox } from './mailbox.js';
import { setupPost, miniature } from './post.js';
import { prompts } from './data/peter-prompts.js';
import { gsap } from 'gsap';
import { stamp } from './club-seals.js';
import { homecoming, hideGreeting } from './peter-memory.js';
import { worldIds } from './passport-keys.js';
import './homecoming.css';

const clubCopy={
  challenge:['Reto pendiente','Retomar el reto','¿Has podido probar la idea que leímos?','¡Me lo contarás!'],
  question:['Pregunta pendiente','Responder','Dejamos una pregunta abierta. ¿La recuerdas?','¡Tú puedes!'],
  story:['Club de lectura','Seguir leyendo','Te guardé el sitio en nuestra última lectura.','¡Aquí está!'],
  saved:['De tu biblioteca','Leer con Peter','Guardaste este libro. ¿Leemos juntos la primera idea?','¡Buena elección!']
};

export function setupHomecoming(root,dialog,motion){
  const one=selector=>root.querySelector(selector);
  const card=one('.return-card'), primary=one('.return-main'), art=one('.return-cover');
  const stub=one('.return-stub'), seal=one('.return-mark');
  const button=one('.return-switch'), reply=one('.dusk-hi');
  const prelude=one('.hero-prelude').lastChild, lead=one('.chapter-lead');
  const first=one('h1 span'), second=one('h1 em');
  const original=[prelude.textContent,first.textContent,second.textContent,lead.innerHTML,reply.textContent];
  const books=new Map([...document.querySelectorAll('template[data-peter-book]')].map(t=>[t.dataset.peterBook,t]));
  const pages=JSON.parse(dialog.dataset.pages).length;
  const showLetter=setupPost(books,motion);
  const post=document.createElement('button');
  post.type='button';
  post.className='post-door';
  one('.dusk-scene').append(post);
  function updatePost(){
    const items=mailbox(books);
    const item=items.find(v=>v.unread && v.id!=='puerto')||items[0];
    post.dataset.unread=String(item.unread);
    post.innerHTML=miniature+(item.updated?'Nueva posdata':item.unread?'Carta de Peter':'Releer carta');
    post.onclick=()=>showLetter(item.id,post);
  }
  window.addEventListener('lectorlab:mail',updatePost);
  let state,hidden,arrival,signature;

  function ticket(next){
    const {step,id,page}=next;
    const book=books.get(id);
    primary.removeAttribute('data-resume');
    primary.removeAttribute('aria-haspopup');
    primary.removeAttribute('aria-controls');
    art.replaceChildren();
    if(book){
      art.append(book.content.cloneNode(true));
      primary.href='/habilidades/?lectura='+id;
      const [label,action,line,answer]=clubCopy[step];
      const prompt=step==='challenge' && prompts[id]?.[next.alternate?1:0];
      return [label,book.dataset.title,action,prompt||line,answer];
    }
    if(step==='sample'){
      const jacket=one('.dusk-jacket img').cloneNode();
      jacket.alt='';
      art.append(jacket);
      primary.href=one('.dusk-sample').getAttribute('href');
      primary.dataset.resume=page;
      primary.setAttribute('aria-haspopup','dialog');
      primary.setAttribute('aria-controls',dialog.id);
      return ['Muestra · Página '+page+' de '+pages,'Después de leer','Volver a la página '+page,
        page===pages?'Llegaste a la última página de la muestra. ¿La repasamos?':'Te dejé el libro abierto por donde ibas.','¡Aquí lo tienes!'];
    }
    const index=firstMissing();
    if(step!=='complete' && index>=0){
      const world=document.querySelector('.at-card[data-world="'+index+'"]');
      const img=world.querySelector('img').cloneNode();
      img.loading='eager';
      art.append(img);
      primary.href=index===0?'#reto':'/?mundo='+worldIds[index]+'#lectorapp';
      const text=state.seal?'Ganaste el sello «'+books.get(state.seal).dataset.stamp+'». ¿Probamos otro reto?':
        index===1?'Ya tienes el sello del faro. ¿Subimos al tren?':'Te espera otro sello en el mapa de Memo.';
      return ['Tu próximo reto',world.querySelector('figcaption strong').textContent,'Explorar con '+world.querySelector('figcaption span').textContent.slice(4),text,'¡Vamos juntos!'];
    }
    const complete=step==='complete';
    const img=one('.dusk-jacket img').cloneNode();
    img.alt='';art.append(img);
    primary.href=complete?'/pasaporte/':'/habilidades/#club';
    return [complete?'Pasaporte completo':'Los cinco mundos','Club de lectura',complete?'Abrir mi pasaporte':'Elegir una lectura',
      complete?'¡Has reunido los 23 sellos! ¿Qué idea sigues usando hoy?':'Has recorrido los cinco mundos. ¿Leemos juntos en el club?','¡Lo lograste!'];
  }
  function firstMissing(){
    return worldIds.findIndex((_,i)=>!state.worlds.includes(i));
  }
  function collection(){
    stub.hidden=!state.total;
    if(stub.hidden) return;
    if(state.seal) seal.innerHTML=stamp(state.seal);
    else {
      const prefix='atlas'+state.world+'-';
      const svg=document.querySelector('.at-card[data-world="'+state.world+'"] .at-medal svg');
      seal.innerHTML=svg.outerHTML.replaceAll(prefix,'peter-print-');
    }
    const text=state.total+(state.total===1?' sello':' sellos');
    stub.querySelector('b').textContent=text;
    stub.title='Ver mi pasaporte · '+text;
  }
  function render(){
    const active=!!state && !hidden;
    root.classList.toggle('has-return',active);
    button.hidden=!state;
    const label=active?'Ocultar saludo':'Mostrar saludo';
    button.setAttribute('aria-label',label+' personalizado');
    button.title=label+' personalizado en este navegador';
    button.querySelector('b').textContent=label;
    card.hidden=!active || !state.next;
    if(!active){
      art.replaceChildren();seal.replaceChildren();
      primary.removeAttribute('href');primary.removeAttribute('data-resume');
      one('.return-copy strong').textContent='';
      [prelude.textContent,first.textContent,second.textContent,lead.innerHTML,reply.textContent]=original;
      return;
    }
    const {days,next}=state;
    const hour=new Date().getHours();
    const hello=hour<6 || hour>=21?'Buenas noches':hour<13?'Buenos días':'Buenas tardes';
    prelude.textContent=' '+hello+' · Peter';
    [first.textContent,second.textContent]=days===1?['Qué bien','verte otra vez.']:
      days>=7?['Tu sitio','sigue aquí.']:days>1?['Volvemos','al puerto.']:['Hola','de nuevo.'];
    if(!next){
      lead.textContent=days===1?'Ayer pasaste por el puerto. Hoy te propongo un reto de memoria con Memo.':'¿Te apetece leer conmigo o probar un reto de memoria con Memo?';
      reply.textContent='¿Leemos juntos?';
      return;
    }
    const [tag,title,action,line,message]=ticket(next);
    one('.return-copy small').textContent=tag;
    one('.return-copy strong').textContent=title;
    one('.return-go b').textContent=action;
    lead.textContent=days===1 ? line : line.replace(' anoche','');
    reply.textContent=message;
    collection();
  }
  function stop(){
    arrival?.progress(1).kill();
    arrival=null;
  }
  function arrive(){
    if(!state || hidden || motion.stopped || scrollY>100 || document.hidden || dialog.open || location.hash && location.hash!=='#inicio') return;
    stop();
    const peter=one('.dusk-peter');
    const bubble=one('.return-hello');
    bubble.textContent=state.days===1?'¡Qué alegría!':
      state.days>=7?'¡Te guardé el sitio!':state.next?.step==='complete'?'¡23 sellos!':'¡Hola otra vez!';
    arrival=gsap.timeline({defaults:{ease:'power3.out'}});
    arrival.fromTo(peter,{rotation:0},{rotation:-3.2,y:-5,duration:.52,transformOrigin:'55% 97%',ease:'sine.inOut'},.32)
      .to(peter,{rotation:0,y:0,duration:.62,ease:'sine.inOut',clearProps:'transform'},.84)
      .fromTo(bubble,{opacity:0,y:8,scale:.88},{opacity:1,y:0,scale:1,duration:.46},.62)
      .to(bubble,{opacity:0,y:-4,duration:.42,ease:'sine.in'},3.1);
    if(!card.hidden){
      arrival.fromTo(card,{opacity:0,y:14,rotateX:-12},{opacity:1,y:0,rotateX:0,duration:.74,clearProps:'transform,opacity'},.18)
        .fromTo(art,{y:7,rotation:-9},{y:0,rotation:-4,duration:.62,clearProps:'transform'},.38);
      if(!stub.hidden) arrival.fromTo(seal,{opacity:0,scale:1.28,rotation:10},{opacity:1,scale:1,rotation:0,duration:.47,clearProps:'transform,opacity',ease:'back.out(1.25)'},.63);
    }
  }
  function refresh(){
    if(dialog.open || document.hidden) return;
    updatePost();
    const data=homecoming([...books.keys()],pages);
    const current=JSON.stringify(data);
    if(signature===current)return;
    signature=current;
    state=data;
    hidden=data?.hidden;
    stop();
    render();
  }
  button.onclick=()=>{
    stop();
    hidden=!hidden;
    hideGreeting(hidden);
    signature=null;
    render();
  };
  motion.onChange(stopped=>{if(stopped)stop();});
  addEventListener('pageshow',event=>{if(event.persisted)refresh();});
  addEventListener('storage',refresh);
  document.addEventListener('visibilitychange',refresh);
  dialog.addEventListener('close',refresh);
  for(const name of ['lectorlab:faro','lectorlab:stamp'])addEventListener(name,refresh);
  refresh();
  return {arrive,stop};
}
