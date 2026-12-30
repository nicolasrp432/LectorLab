// Short, book-based practice. The original tests and notes stay in place.
(()=>{
 const steps={
 0:['Pon el libro a la vista. Elige un momento que ya se repita cada día.','¿Después de qué vas a abrirlo?','¿Qué leerás incluso en un día difícil?','Después de desayunar, leeré dos páginas en la mesa.','Deja marcada la página de mañana.'],
 1:['Cierra el último libro que leíste. Tómate 30 segundos sin mirar los apuntes.','¿Qué idea recuerdas, en tus palabras?','¿Cómo se vería en una situación tuya?','Me cuesta menos empezar si lo preparo antes. Esta noche dejaré el libro sobre la almohada.','Abre el libro. ¿Qué acertaste y qué detalle corregirías?'],
 2:['Piensa en una decisión de esta semana. Mira solo el índice.','¿Qué necesitas decidir y para cuándo?','¿Qué pregunta le harías al autor para decidirlo?','El jueves presento una propuesta. ¿Con qué ejemplo podría empezar?','Elige la sección que podría responderte y compruébalo.'],
 3:['Prueba tres formas de leer la misma página. Explora los títulos, busca un dato y explica una idea.','¿Qué encontraste de un vistazo?','¿Qué parte te exigió leer con calma y por qué?','Vi la fecha al instante. Tuve que detenerme para entender la causa.','Para tu próxima página, elige entre explorar, localizar y entender.'],
 4:['Busca una pregunta de tu plan en el índice. Comprueba el primer y el último párrafo de la sección elegida.','¿Qué título parecía tener la respuesta?','¿Qué pista te confirmó que era útil o te hizo cambiar de sección?','«Resultados» daba cifras. La explicación estaba en «Método».','Anota la página que realmente te sirvió.'],
 5:['Lee hasta que tengas ganas de volver atrás. Detente antes de releer.','¿En qué frase perdiste el hilo?','¿Qué palabra, relación o dato te faltaba?','Leí «ella volvió» y olvidé a cuál de las hermanas se refería.','Relee la mínima parte necesaria y reformula la frase.'],
 6:['Elige un capítulo que pensabas saltarte. Lee un subtítulo y un ejemplo.','¿Qué esperabas encontrar?','¿Qué aprendiste en esa muestra que cambia tu decisión?','Pensé que era teoría. Encontré el caso de una tienda como la mía.','Decide si seguir, guardar una página o pasar al siguiente capítulo.'],
 7:['Lee dos párrafos. Reduce el ritmo solo donde cambie la conclusión.','¿En qué palabra o condición frenaste?','¿Qué habrías entendido al pasar de largo?','«Salvo los viernes» cambia cuándo puedo recoger el pedido.','Vuelve a explicar la condición sin mirar.'],
 8:['Elige un término difícil. Deduce su significado por el contexto antes de buscarlo.','¿Qué crees que significa aquí?','¿Cómo quedaría la frase si sustituyes esa palabra?','Sustituí «mermó» por «disminuyó» y comprobé el sentido.','Contrasta tu versión con una definición fiable.'],
 9:['Lee un párrafo siguiendo la línea con el dedo y otro parecido sin ayuda.','¿En cuál perdiste menos veces la línea?','¿Qué idea recuerdas de cada párrafo?','El dedo me ayudó en las columnas. En el diálogo no lo necesité.','Conserva la guía solo si también entiendes lo leído.'],
 10:['Elige una frase que puedes leer pero te cuesta explicar. Sepárala en dos partes.','¿Quién hace qué en la primera parte?','¿Qué condición o consecuencia añade la segunda?','Las ventas subieron, pero el beneficio bajó porque aumentaron los costes.','Explica la relación sin repetir la frase.'],
 11:['Lee dos párrafos consecutivos y tapa el libro.','¿De qué trata cada uno en una frase?','¿Cómo los unirías con «porque», «sin embargo» o «por ejemplo»?','La ciudad puso más autobuses. Sin embargo, los viajes duraban lo mismo.','Abre el libro y verifica si el enlace respeta al autor.'],
 12:['Busca un resultado que el autor atribuya a una causa.','¿Qué cambió y a qué lo atribuye?','¿Qué otra cosa pudo influir al mismo tiempo?','Leí más al cambiar de silla, pero esa semana estaba de vacaciones.','¿Qué dato distinguiría las dos explicaciones?'],
 13:['Cierra el libro. Dibuja en un papel una idea central y dos ramas.','¿Qué idea pusiste en el centro y qué dos cosas conectaste?','Tras abrir el libro, ¿qué tres puntos usarás para corregirte mañana?','Sueño → atención → menos errores. Compruebo cada enlace en el capítulo.','Guarda las tres pistas. Mañana intenta recuperarlas antes de mirarlas.'],
 14:['Sin abrir el mapa de ayer, reconstruye las dos ramas.','¿Qué tres puntos recuerdas sin ayuda?','¿Cómo se relacionan?','Primero escribo lo que recuerdo. Si hay un hueco, lo marco con un signo de interrogación.','Contrasta con tu clave y cuenta cuántos puntos recuperaste.'],
 15:['Imagina que tu tren sale en 30 segundos. Explica una idea en voz alta.','¿Qué frase dirías primero?','¿Qué ejemplo cabe en el tiempo restante?','Preparar el entorno facilita empezar. Anoche dejé el libro en la cama.','Elimina un detalle y vuelve a explicarlo sin perder el sentido.'],
 16:['Recupera de memoria una regla del mapa. Llévala a otro ámbito.','¿Qué regla recuerdas?','¿Cómo la usarías en un contexto distinto?','Dejo el libro preparado para leer. Para correr, dejaré las zapatillas junto a la puerta.','Identifica una condición sin la cual esa regla fallaría.'],
 17:['Convierte una idea del libro en una cita de esta semana.','¿Qué señal te indicará que es el momento?','¿Qué harás y qué prueba quedará?','Al cerrar la reunión, enviaré un mensaje con el acuerdo y su fecha.','Fija la cita y define qué revisarás después.'],
 18:['Revisa la acción que programaste. Si sigue pendiente, haz la versión más pequeña posible.','¿Qué hiciste realmente y qué resultado observaste?','¿Qué cambiarías en el segundo intento?','Preparé el libro, pero me quedé con el móvil. Esta vez lo cargaré fuera.','Distingue lo que ocurrió de lo que esperabas.'],
 19:['Elige una página fuera de tu tema habitual o usa la prueba de esta clase.','¿Para qué vas a leerla y a qué ritmo?','Al cerrar el texto, ¿qué conclusión puedes justificar?','Busqué el plazo en una circular. Luego leí despacio las excepciones.','Localiza la frase que respalda tu conclusión.'],
 20:['Recupera sin pistas el mapa que hiciste hace una semana.','¿Qué puntos recuerdas todavía?','¿Cuál relacionas con algo que te haya pasado?','Recuerdo el ejemplo de la reunión, pero me falta la segunda condición.','Abre tu clave y convierte el hueco en una pregunta de repaso.'],
 21:['Repite la prueba con un texto nuevo en condiciones similares a las del inicio.','¿Cómo cambió tu comprensión respecto al primer intento?','¿Qué decisión de lectura mantendrías incluso si tardaras más?','Tardé un minuto más y pude explicar la excepción sin mirar.','Compara tiempo y aciertos en Progreso. Guarda la fecha para volver en siete días.'],
 28:['Sin repasar antes, vuelve al texto de la segunda prueba. Mantenlo cerrado.','¿Qué ideas y relaciones recuperas una semana después?','¿Dónde aplicarías una de ellas esta semana?','Separa lo que recuerdas de lo que estás deduciendo ahora.','Comprueba el original y programa un repaso solo de lo que te faltó.']
 };
 const ids=()=>Object.keys(data).flatMap(k=>k.match(/^bk_([a-z0-9]{6,40})_title$/)?.slice(1)||[]);
 const key=(n,i)=>'n'+n+'_'+i;
 const field=(n,i,q)=>`<label class="rpAnswer"><span>${E(q)}</span><textarea rows="2" maxlength="1800" data-key="${key(n,i)}" placeholder="Escribe aquí…">${E(data[key(n,i)]||'')}</textarea></label>`;
 function mount(n,host){
  const [task,q1,q2,sample,check]=steps[n];
  const more=document.createElement('details');more.className='rpMore';
  const timed=host.querySelector('#timed');
  more.innerHTML=`<summary>${timed?'Prueba de lectura y corrección':'Ejercicio completo y apuntes anteriores'}</summary>`;
  if(n)while(host.firstChild)more.append(host.firstChild);
  else host.replaceChildren();
  const linked=data[key(n,9)]||data.focusBook;
  const list=ids(),id=list.includes(linked)?linked:'';
  const done=more.querySelector('[data-key="done'+n+'"]');
  const next=days.find(k=>k>n);
  const related=n?books.flatMap(b=>b.pages.filter(q=>q.days.includes(n)).map(q=>`<button type="button" data-volume="${b.id}" data-leaf="${q.id}">${E(q.title)} ↗</button>`)).join(''):'';
  host.innerHTML=`<section class="rpGuide">
   <div class="rpLine"><small>PRÁCTICA GUIADA</small>${list.length?`<select aria-label="Libro de esta práctica" data-key="${key(n,9)}"><option value="">Sin elegir libro</option>${list.map(k=>`<option value="${k}" ${k===id?'selected':''}>${E(data['bk_'+k+'_title'])}</option>`).join('')}</select>`:'<button data-lib="new">+ Libro</button>'}</div>
   <p>${E(task)}</p>
   ${timed?'<button class="rpTimed">Hacer la prueba de lectura ↓</button>':''}
   ${field(n,6,q1)}
   <details class="rpExample"><summary>Ver un ejemplo</summary><p>${E(sample)}</p></details>
   <details class="rpSecond" ${data[key(n,6)]?'open':''}><summary>2 · Dar un paso más</summary>
   ${field(n,7,q2)}
   <div class="rpCheck">${E(check)}</div>
   ${[14,16,20].includes(n)?`<details><summary>Comparar con mi mapa</summary><p>${E(data.n13_7||data.n13_1||'Aún no has guardado tu mapa de la clase 13.')}</p></details>`:''}
   ${field(n,8,'¿Qué te llevas o qué corregirías?')}
   <div class="rpLine">${list.length?'<button class="rpSave">Copiar a apuntes</button>':''}
   ${done?`<button class="rpDone primary">${done.checked?'✓ Practicada':'Marcar práctica hecha'}</button>`:''}
   <button ${next?`data-day="${next}"`:'data-view="progress"'}>${next?'Siguiente →':'Ver progreso →'}</button></div><div role="status" class="rpMsg"></div></details>
   </section>${related?`<details class="rpFiles"><summary>Fichas de esta clase</summary>${related}</details>`:''}`;
  if(n)host.append(more);
  const $g=s=>host.querySelector(s),say=txt=>$g('.rpMsg').textContent=txt;
  if(timed){
   if(data['ended'+getTask(n)])more.open=true;
   $g('.rpTimed').onclick=()=>{more.open=true;timed.scrollIntoView({block:'start'})}
  }
  host.querySelector('select')?.addEventListener('change',e=>{data[key(n,9)]=e.target.value;save()});
  host.querySelector('.rpGuide').addEventListener('input',e=>{
   if(e.target.matches('textarea')&&data[key(n,9)]===undefined&&id){data[key(n,9)]=id;save()}
  });
  if(done){
   const b=$g('.rpDone');
   done.addEventListener('input',()=>b.textContent=done.checked?'✓ Practicada':'Marcar práctica hecha');
   b.onclick=()=>{
    if(!done.checked&&![6,7].every(i=>String(data[key(n,i)]||'').trim()))return say('Responde a las dos primeras preguntas antes de marcar la práctica.');
    done.checked=!done.checked;done.dispatchEvent(new Event('input',{bubbles:true}));say(done.checked?'Práctica registrada.':'Práctica pendiente.')
   }
  }
  if($g('.rpSave'))$g('.rpSave').onclick=()=>{
   const book=$g('select').value;
   if(!ids().includes(book))return say('Elige el libro arriba para guardar el apunte.');
   const content=[6,7,8].map(i=>String(data[key(n,i)]||'').trim()).filter(Boolean).join('\n\n');
   if(!content)return say('Escribe una respuesta primero.');
   const base='bk_'+book+'_';
   data[key(n,9)]=book;
   const note=crypto.randomUUID().replaceAll('-','');
   if(Object.keys(data).some(k=>k.startsWith(base+'note_')&&data[k]===content))return say('Ya tienes ese apunte en el libro.');
   data[base+'note_'+note]=content;data[base+'ref_'+note]=n?'Clase '+n:'Apertura';
   data[base+'when_'+note]=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
   save();say('Apunte añadido a tu libro.')
  };
 }
 window.readingPath={mount};
})();
