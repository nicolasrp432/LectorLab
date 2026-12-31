import './pack.css';
const panel=document.querySelector('.iwDemo');
if(panel){
 const days=[...panel.querySelectorAll('[data-iw]')];
 const cases=[...panel.querySelectorAll('.iwCase article')];
 const next=panel.querySelector('#iwAdvance');
 let current=0;
 const choose=i=>{
  current=i;
  days.forEach((day,n)=>{day.setAttribute('aria-pressed',String(i===n));cases[n].hidden=n!==i});
  panel.querySelector('#iwCount').textContent='Día '+(i+1)+' de 7';
  next.textContent=i===6?'Volver al día 1 ↺':'Día siguiente →';
 };
 days.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));
 next.addEventListener('click',()=>choose((current+1)%7));
 const invite=panel.querySelector('#iwInvite'),box=panel.querySelector('#iwPublic');
 invite.onclick=()=>{
  box.hidden=!box.hidden;
  invite.setAttribute('aria-expanded',String(!box.hidden));
  if(!box.hidden)box.scrollIntoView({block:'nearest'});
 };
 box.querySelector('button').onclick=async()=>{
  const text=box.querySelector('textarea'),status=box.querySelector('[role=status]');
  try{await navigator.clipboard.writeText(text.value);status.textContent='Copiada'}
  catch{text.focus();text.select();status.textContent='Copia el texto seleccionado.'}
 };
}
