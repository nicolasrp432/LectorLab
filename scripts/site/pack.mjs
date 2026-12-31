import {kit} from '../../src/data/catalog.js';

const stages=[
 ['Leer','Una pregunta antes de abrir el libro','El viernes coordinas una reunión. Siempre se habla de los retrasos cuando ya es tarde. Lee diez minutos buscando una pregunta mejor.','Mi pregunta','¿Cómo consigo que el equipo avise a tiempo?'],
 ['Elegir','Una idea que puedes usar','Encuentras un consejo para romper el silencio. Cierra el libro y tradúcelo a tus palabras.','Mi apunte','Pedir un ejemplo concreto en vez de preguntar si hay dudas.'],
 ['Recordar','Inténtalo sin mirar','Antes de abrir la nota, intenta recordar tu idea. En el entrenador puedes comparar tu respuesta y decidir qué volver a repasar.','Repaso sin pistas','¿Qué preguntarías en vez de «alguna duda»?'],
 ['Preparar','Una prueba con fecha','Decide en qué momento harás la pregunta y cómo sabrás si sirvió.','Mi plan','El viernes, antes de terminar, pediré un obstáculo concreto y apuntaré lo que surja.'],
 ['Probar','Llévala a la reunión','Haz tu prueba. Anota qué pasó, incluso si no salió como esperabas.','Lo que ocurrió','Pregunté «Si tuviéramos que entregar hoy, ¿qué nos faltaría?». Nos faltaba el permiso del cliente.'],
 ['Ajustar','Cambia un detalle','Ya sabes dónde se atasca el trabajo. ¿Qué necesitas averiguar ahora?','Próxima vez','Preguntaré también quién va a pedir el permiso y cuándo.'],
 ['Contar','Vuelve a tu primera pregunta','Compara tus siete apuntes. Si puedes contar qué hiciste y qué cambió, tienes algo útil para compartir con otro lector.','Mi semana en una frase','Una pregunta concreta sacó a tiempo un problema que antes aparecía el día de la entrega.']
];
export function packPreview(){
 return `<section class="ideaWeek section-pad" id="semana" aria-labelledby="ideaTitle">
 <div class="iwIntro">
  <p class="eyebrow">EL RETO DEL PACK · 7 DÍAS</p>
  <h2 id="ideaTitle">Una idea.<br><em>Una semana.</em></h2>
  <p>Prueba el método con tu libro o empieza con el de Inés. Cada día tienes una tarea breve y un lugar donde guardar lo que pasó.</p>
  <div class="iwTools">
   <details open><summary>Leer con un propósito</summary><p>Elige un libro de tu biblioteca, escribe una pregunta y ajusta el reloj. Solo cuentan los minutos que guardas.</p></details>
   <details><summary>Recordar a tu ritmo</summary><p>Convierte un apunte en pregunta. Responde antes de mirar, compárate con tu nota y vuelve cuando toque repasar.</p></details>
   <details><summary>Mi pasaporte de transformación</summary><p>¿Qué queda de un libro un mes después? Consulta tus aciertos por mes y guarda qué hiciste con cada idea y cómo te fue.</p></details>
   <details><summary>Leer en compañía</summary><p>Comparte un sello en el Club de Peter, anima a otro lector o invita a un amigo. Tu perfil acompaña al logro y tus apuntes quedan en privado. <a href="/invita/">Probar la invitación →</a></p></details>
  </div>
 </div>
 <div class="iwDemo">
  <header><span>Un caso de ejemplo</span><strong id="iwCount">Día 1 de 7</strong></header>
  <div role="group" aria-label="Explorar los siete días" class="iwDays">${stages.map(([label],i)=>`<button type="button" aria-label="Día ${i+1} · ${label}" aria-pressed="${i===0}" data-iw="${i}">${i+1}</button>`).join('')}</div>
  <div class="iwCase" aria-live="polite">${stages.map(([,title,detail,label,note],i)=>`<article ${i?'hidden':''}>
    <h3>${title}</h3><p>${detail}</p>
    <div class="iwNote"><small>${label}</small><p>${note}</p></div>
    ${i===2?'<details><summary>Mostrar la idea</summary><p>Pide que imaginen la entrega de hoy y nombren un obstáculo.</p></details>':''}
   </article>`).join('')}</div>
  <footer><button type="button" id="iwAdvance">Día siguiente →</button><button type="button" id="iwInvite" aria-expanded="false" aria-controls="iwPublic">Invitar a leer</button></footer>
  <div hidden id="iwPublic"><p>Comparte solo la muestra pública. Tu invitación no incluye datos del pedido.</p><textarea aria-label="Invitación al reto" readonly rows="4">¿Probamos una idea de un libro durante una semana? El día 7 nos contamos qué pasó. Aquí tienes el primer capítulo gratis https://lectorlab.space/tienda/despues-de-leer/#adelanto</textarea><button type="button" id="iwCopy">Copiar invitación</button><span role="status"></span></div>
  <noscript><a href="#adelanto">Leer la muestra gratis</a></noscript>
 </div></section>
 <div class="iwStrip section-pad"><div><strong>Tu primera sesión</strong><span>Abre el capítulo 1, pon el reloj y guarda tu primera pregunta.</span></div><a class="btn btn-lime" data-buy="libro" href="#kit">Quiero el pack · ${kit.price} ↗</a></div>`
}
