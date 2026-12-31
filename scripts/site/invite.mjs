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
   <div class="inviteContinue">
    <h3>Sigue con tu propio libro</h3>
    <p>El pack incluye el libro digital y 30 días de Academia escrita con biblioteca, pasaporte y Club.</p>
    <a class="inviteBtn" href="${productUrl(kit)}#semana">Ver el pack · ${kit.price} →</a>
    <a href="${productUrl(kit)}#adelanto">Leer 12 páginas gratis</a>
   </div>
   <div class="inviteMember">
    <a id="inviteJoin" href="/academia/aula/#club" rel="noreferrer">Ya soy miembro · Abrir el Club →</a>
    <p id="inviteInfo">Entrar en el Club requiere acceso a la Academia.</p>
   </div>
  </div>
 </section>`;
 return {path:'invita/index.html',html:layout({title:'¿Leemos juntos? · Club de Peter',description:'Comparte una práctica de lectura de un minuto. Gratis y sin cuenta.',entry:'/src/invite.js',path:'/invita/',page:'invite',body})}
}
