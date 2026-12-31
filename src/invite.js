import './common.js';
import './invite.css';

const get=id=>document.getElementById(id);
const join=get('inviteJoin'),info=get('inviteInfo'),duoJoin=get('inviteDuoJoin');
const original={href:join.href,label:join.textContent,info:info.textContent,title:document.title};
function routeInvitation(){
 const duo=location.hash.match(/^#(duo-[a-f0-9]{32})$/)?.[1];
 const token=location.hash.match(/^#([a-f0-9]{32})$/)?.[1];
 const incomplete=location.hash.startsWith('#duo-')&&!duo;
 // Only following the link and confirming inside the Club can start a challenge.
 for(const section of ['inviteCase','inviteContinue','inviteMember'])get(section).hidden=!!duo;
 get('inviteIncomplete').hidden=!incomplete;
 get('inviteDuo').hidden=!duo;
 document.title=duo?'Reto de 7 días entre amigos · Club de Peter':original.title;
 if(duo)duoJoin.href='https://lectorapp.space/aula?vista='+duo+'&entrada=1';
 else duoJoin.removeAttribute('href');
 join.href=token?'https://lectorapp.space/aula?vista=invita-'+token+'&entrada=1':original.href;
 join.textContent=token?'Ya soy miembro · Revisar invitación →':original.label;
 info.textContent=token?'Puedes aceptar dentro de la Academia. Si compras el pack, vuelve a este enlace después de activar tu acceso.':original.info
}
routeInvitation();
window.addEventListener('hashchange',routeInvitation);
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
