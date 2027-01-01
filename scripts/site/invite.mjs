import {kit, productUrl} from '../../src/data/catalog.js';
import {layout} from './ui.mjs';

export function invitePage(){
 const body=`<section class="invitePage">
  <div class="inviteArt">
   <div><p>Club de Peter &nbsp; / &nbsp; Invitación</p>
   <h1>¿Leemos<br><em>juntos?</em></h1></div>
   <img src="/assets/peter-reading-cutout.webp" width="370" height="463" alt="Peter leyendo">
  </div>
  <div class="inviteRead">
   <section id="inviteDuo" aria-labelledby="inviteDuoTitle" hidden>
    <small>Reto de 7 días · Club de Peter</small>
    <h2 id="inviteDuoTitle">Dos lectores, un sello compartido.</h2>
    <p>Cada uno elige su libro y una idea que quiera poner en práctica. El reto empieza cuando aceptas en el Club.</p>
    <ul class="inviteDuoSteps">
     <li><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/></svg>
      <div><strong>Avanzad a vuestro ritmo</strong>Completad los siete pasos en días distintos. Podéis hacer pausas.</div></li>
     <li><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/></svg>
      <div><strong>Tus notas son privadas</strong>Solo veréis el nombre de perfil y el avance de cada uno.</div></li>
     <li><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="9" r="6.5"/><path d="M8 14 6 22l6-3 6 3-2-8M9 9l2 2 4-4"/></svg>
      <div><strong>Una meta en común</strong>Cuando los dos terminéis, el sello aparecerá en ambos pasaportes.</div></li>
    </ul>
    <a class="inviteBtn" id="inviteDuoJoin" rel="noreferrer">Revisar invitación en el Club →</a>
    <p class="inviteHint">Ambos necesitáis acceso activo a la Academia.</p>
    <details>
     <summary>¿Aún no tienes acceso?</summary>
     <p>El pack incluye 30 días de Academia en vídeo con el Club de Peter. Si lo compras, vuelve a esta invitación tras activar tu acceso.</p>
     <a href="${productUrl(kit)}#semana">Ver el pack · ${kit.price} →</a>
    </details>
   </section>
   <p id="inviteIncomplete" hidden>El enlace del reto está incompleto. Pide a quien te invitó que vuelva a copiarlo desde el Club.</p>
   <div id="inviteCase">
    <small>Un minuto · Gratis y sin cuenta</small>
    <h2>¿Qué le preguntarías a Inés?</h2>
    <p>Inés lleva dos semanas sin abrir su libro. Lo guarda en la mochila para leer en el tren, pero al sentarse siempre saca el móvil.</p>
    <p>Quieres ayudarla a volver a leer. Elige una pregunta.</p>
    <div class="invitePaths"><button data-path="0">¿Cuántos libros quieres terminar este año?</button>
    <button data-path="1">¿Qué podrías dejar a mano antes de sentarte?</button></div>
    <div id="inviteResult" hidden tabindex="-1">
     <p></p><label for="inviteTry">¿Qué probarías tú mañana?</label>
     <textarea id="inviteTry" rows="2" maxlength="220" placeholder="Antes de subir al tren, abriré el libro por la página marcada."></textarea>
     <p class="inviteHint">Tu frase se queda aquí. Tú decides si la envías.</p>
     <button id="inviteReply" class="inviteBtn">Preparar respuesta →</button>
     <div id="inviteMessage" hidden><textarea readonly rows="4" aria-label="Vista previa del mensaje"></textarea>
     <div class="inviteRow"><button id="inviteCopy">Copiar texto</button><button id="inviteSend" hidden>Compartir</button></div>
     <span role="status"></span></div>
    </div>
   </div>
   <div class="inviteContinue" id="inviteContinue">
    <h3>Sigue con tu propio libro</h3>
    <p>El pack incluye el libro digital y 30 días de Academia en vídeo con biblioteca, pasaporte y Club.</p>
    <a class="inviteBtn" href="${productUrl(kit)}#semana">Ver el pack · ${kit.price} →</a>
    <a href="${productUrl(kit)}#adelanto">Leer 12 páginas gratis</a>
   </div>
   <div class="inviteMember" id="inviteMember">
    <a id="inviteJoin" href="/academia/aula/?cuenta=1#club" rel="noreferrer">Ya soy miembro · Abrir el Club →</a>
    <p id="inviteInfo">Entrar en el Club requiere acceso a la Academia.</p>
   </div>
  </div>
 </section>`;
 return {path:'invita/index.html',html:layout({title:'¿Leemos juntos? · Club de Peter',description:'Prueba una lectura de un minuto o descubre el reto de siete días entre amigos del Club de Peter.',entry:'/src/invite.js',path:'/invita/',page:'invite',body})}
}
