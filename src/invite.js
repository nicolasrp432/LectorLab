import './common.js';
import './invite.css';

const get=id=>document.getElementById(id);
const token=location.hash.match(/^#([a-f0-9]{32})$/)?.[1];
if(token){
 get('inviteJoin').href='https://lectorapp.space/aula?vista=invita-'+token+'&entrada=1';
 get('inviteJoin').textContent='Ya soy miembro · Revisar invitación →';
 get('inviteInfo').textContent='Puedes aceptar dentro de la Academia. Si compras el pack, vuelve a este enlace después de activar tu acceso.'
}
const result=get('inviteResult'),message=get('inviteMessage'),answer=get('inviteTry'),draft=message.querySelector('textarea'),status=message.querySelector('[role=status]');
const choices=[...document.querySelectorAll('[data-path]')];
for(const b of choices)b.onclick=()=>{
 choices.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
 result.hidden=false;
 result.querySelector('p').textContent=b.dataset.path==='1'?'Has encontrado el momento clave. Inés podría subir al tren con el libro abierto y el móvil en la mochila.':'La meta anual puede motivarla. Para ayudarla mañana, fíjate en lo primero que hace al sentarse. ¿Qué cambiarías en ese momento?';
 result.focus()
};
answer.oninput=()=>{message.hidden=true;answer.setCustomValidity('')};
get('inviteReply').onclick=()=>{
 if(!answer.value.trim()){answer.setCustomValidity('Escribe una acción para mañana.');answer.reportValidity();return}
 draft.value='Acepto el reto de lectura. '+answer.value.trim()+' ¿Y tú qué vas a probar?';
 message.hidden=false;status.textContent='';get('inviteSend').hidden=!navigator.share;
 draft.focus()
};
function select(){draft.focus();draft.select();status.textContent='Copia el texto seleccionado.'}
get('inviteCopy').onclick=async()=>{
 try{await navigator.clipboard.writeText(draft.value);status.textContent='Texto copiado.'}catch{select()}
};
get('inviteSend').onclick=async()=>{
 try{await navigator.share({text:draft.value})}catch(err){if(err.name!=='AbortError')select()}
};
