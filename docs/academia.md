# Academia de LectorLab

La página pública /academia/ presenta la ruta escrita, el ejercicio gratuito, los cuadernos y el pago del pack existente. El curso en vídeo se vende aparte y abre este mismo espacio con las clases completas.

El material de pago se mantiene fuera de Git y de public/. La ruta utiliza el acceso del pack Después de leer durante los 30 días de descarga desde el pago. El ZIP permite seguir sin conexión. El plazo de Premium comienza al activar el beneficio en LectorApp. El HTML descargado y los PDF son independientes. En la web, el espacio del alumno recibe la edición privada y guarda los datos por pedido en STUDENT_STATE.

## Preparar una edición privada

1. Guarda LectorLab-Academia-interactiva.html y LectorLab-10-cuadernos.zip juntos fuera del repositorio. Usa las dos descargas originales sin volver a comprimir.
2. Desde la raíz, ejecuta `node scripts/academy-assets.mjs /ruta/privada`. Comprueba los dos archivos y la política del script sin subir nada.
3. Ejecuta `npm run check`, `npm test` y `npm run build`. En el entorno de despliegue autorizado, confirma que Wrangler apunta al binding PACKS correcto. Para cargar los dos recursos privados usa `node scripts/academy-assets.mjs /ruta/privada --publish`. El último registro confirma la edición.
4. Activa ACADEMY_EDITION con valor criterio-v1 en el Worker solo después de comprobar el pack y el periodo de acceso comercial. Sin la variable y el registro, la web indica que la ruta está en preparación. Retirar la variable desactiva la ruta privada sin afectar a los pedidos.
5. Comprueba con un pedido autorizado la continuidad desde el correo, la apertura de una clase por su día, la copia sin conexión y el cierre de acceso al vencer el plazo. El servidor comprueba cada compra con Stripe.

La edición actual permite leer y practicar sin vídeos. Para próximas versiones usa el número de día como identificador de clase. Una edición con vídeos alojados fuera requiere revisar el origen permitido por la política de contenido, la protección de los medios y las sumas de los dos recursos.

## Espacio personal

El acceso web depende del pedido vigente. Al abrir el enlace de recuperación en otro dispositivo y volver a la Academia, se recupera el mismo espacio. El identificador se deriva de la referencia del pedido verificado. El navegador no elige la identidad. Cada lectura o escritura pasa por la validación del pedido y de la edición. No hay un inicio de sesión único con LectorApp.

La migración student-v1 registra StudentState en el Worker. Cada pedido tiene un objeto con transacciones y revisión propia. Al coincidir dos ediciones, el cliente combina las claves independientes y pide decidir cuando cambia la misma respuesta. Los cambios pendientes se guardan en este navegador hasta que se confirman. Las respuestas ya confirmadas se recuperan del servidor. El perfil permite exportar/importar el formato de la edición original. La caducidad impide el acceso y no borra el objeto.

Antes de publicar en la tienda se debe comprobar el binding, las condiciones de conservación y el acceso del comprador. La invitación del piloto en Vercel utiliza su propio almacén privado y no recibe pedidos, datos de Stripe ni credenciales de LectorApp.

Para reproducir el piloto desde la raíz usa `node scripts/academy-pilot/build.mjs /ruta/privada/LectorLab-Academia-interactiva.html /ruta/externa/piloto`. La carpeta resultante incluye el contenido completo. Se despliega desde una carpeta privada en el proyecto piloto, sin publicar la carpeta lib como contenido estático. La única raíz de recursos públicos es public/. Cada invitación privada de 32 caracteres aleatorios en base64url identifica un perfil. En AULA_INVITES solo se conservan los resúmenes SHA-256 de las invitaciones, separados por comas. La sesión dura 14 días. Al retirar una invitación hay que desplegar de nuevo la configuración. Los originales, los códigos y las respuestas nunca se suben al repositorio.

## Biblioteca personal

La vista Biblioteca abre una ficha por libro. Las claves bk_ se guardan por campo para reconciliar apuntes independientes. Se conservan las respuestas antiguas del curso. La primera lectura de la fase anterior se convierte en una ficha una sola vez. Las fichas de cuadernos con respuestas escritas permiten copiar esas respuestas a un libro sin vaciar el original. Archivar oculta el libro e interrumpe sus avisos. Recuperarlo conserva sus fechas.

El primer repaso se propone para mañana. Los intervalos posteriores son 2, 4 y 23 días desde el último acierto, equivalentes a los días 1, 3, 7 y 30 sin retrasos. Una dificultad retrasa el siguiente intento hasta mañana. Una práctica anticipada no cambia el calendario.

### Piloto de LectorApp

La sesión de invitación sigue separada de la sesión de cuenta. El inicio con correo y contraseña de LectorApp usa el cliente oficial en el navegador. La sesión dura en esa pestaña. En la primera conexión, el lector puede copiar el espacio de la invitación solo si la cuenta está vacía. La copia de origen no se elimina. Se debe mantener el enlace en privado.

La función del piloto comprueba la invitación y valida el usuario confirmado en Auth en cada petición de cuenta. Solo entonces selecciona la ruta privada de Blob derivada del identificador verificado. El perfil se lee desde profiles. El catálogo obtiene de library_items los libros de ese usuario con kind book. No se lee el texto del ejemplar. Los cambios de título, autor y avance se comparan antes de escribir. Una actualización concurrente impide sustituir la otra versión. La subida de avance automático se habilita expresamente por libro. Las portadas añadidas en la Academia permanecen en la ficha privada. Las portadas públicas compatibles de LectorApp se muestran por referencia. Las fichas nuevas enviadas a LectorApp tienen el prefijo ll_ y no contienen un ejemplar digital. La rama feat/biblioteca-academia de AppLectorJournal las distingue de los libros con texto y enlaza su ficha. No publicar la integración general sin esa adaptación del lector.

El piloto usa la variable EXPO_PUBLIC_SUPABASE_ANON_KEY del cliente público de LectorApp, la lista AULA_INVITES y el almacén privado anterior. Compilar la carpeta de salida con npm run build para generar account.js. Nunca introducir una clave de servicio. El límite del estado del piloto es de 3,4 MB, incluidas las miniaturas. La variante de tienda continúa vinculada al pedido y no activa la conexión al perfil del piloto.

Pruebas de biblioteca con node --test tests/library.mjs y regresión con npm test. La validación con una cuenta real debe incluir dos dispositivos, avance en ambas direcciones y cierre de sesión.

## Migración de libros

En Biblioteca, con una cuenta conectada, abrir Opciones de biblioteca → Importar libros. El formato lectorlab.books.v1 contiene books, una lista de fichas con identificador de origen, title, author, state, total, page, note, questions (pares de pregunta y respuesta) y los campos optativos del resumen. Usar una copia privada y excluir plantillas. Ningún libro o apunte de una persona debe guardarse en el repositorio ni en el despliegue.

La vista previa se calcula a partir de una lectura comprobada del almacenamiento del alumno y de la lista de libros de la cuenta autenticada. La confirmación contrasta de nuevo las dos versiones. Se añaden al catálogo únicamente metadatos de lectura, sin copiar el texto del libro, las respuestas ni la página de Notion. Un título ambiguo o con autor distinto interrumpe el proceso para revisión. Los identificadores son estables por cuenta y los datos previos prevalecen. Si falla el segundo guardado, se puede volver a importar el mismo archivo. Una comprobación posterior lee ambos almacenes antes de indicar que se ha verificado el resultado. Cuando falta el total de páginas, la Academia conserva la última página sin estimar un porcentaje.

## Panel y reproducción

La vista #progreso lee XP y nivel del perfil y cuenta los registros de training_events del propietario por día local. Los días activos corresponden al intervalo elegido. Las pruebas de comprensión y ritmo del curso conservan su propio criterio de validez. Los repasos puntuados siguen el calendario. Las tarjetas libres y la comparación de extractos trabajan en el navegador y no escriben respuestas sin intervención del lector.

Hay 22 introducciones visuales mudas. Se regeneran con Python 3.10+ y FFmpeg mediante `python3 scripts/academy-pilot/intros.py`. Solo contienen consignas originales de muestra. Cuando se publiquen las clases completas, se necesitará un origen protegido para la entrega de vídeo, subtítulos y la actualización de la duración del reproductor. No colocar contenido premium en public.

La ruta de invitación tiene su propio despliegue. El acceso desde LectorApp necesita la invitación en ese navegador y la sesión de la cuenta en esa pestaña. La integración con el pack de pago es independiente.


### Clases completas en vídeo

Las clases viven en un almacén R2 privado con el binding LESSONS, nunca en public/ ni en Git. El Worker las entrega en /api/pack/academia/clase/{día}.mp4, .vtt y .jpg después de comprobar la compra, también en cada petición parcial. El día 0 es la clase de apertura y se ofrece dentro del día 1. Sin el binding o sin el objeto clases/v1/lista.json, el aula mantiene las introducciones de 12 segundos. Si un vídeo falla, el reproductor vuelve a la introducción.

1. `node scripts/academy-films.mjs /ruta/privada` comprueba que están los 23 vídeos con subtítulos y portada, sin subir nada.
2. Crear el almacén y añadir el binding LESSONS en wrangler.jsonc. No añadirlo antes de crear el almacén, porque el despliegue fallaría.
3. `node scripts/academy-films.mjs /ruta/privada --publish nombre-del-almacen` sube los archivos y deja lista.json para el final.

Esta entrega cubre el aula de la tienda. El aula de LectorApp usa el proyecto de Vercel y necesita su propia entrega protegida.

### Quién ve los vídeos

El pack Después de leer abre la ruta escrita durante 30 días y mantiene las introducciones de 12 segundos. Las clases completas solo se abren con «Leer con criterio» (39 €) o «Leer con criterio · Completo» (49 €), sin caducidad. Ver «Vender el curso» en ACTIVACION-PACKS.md. Cada pedido tiene su propio espacio: quien ya practicaba con el pack puede llevar sus respuestas al curso con Guardar copia e Importar copia.

## Entrenador y acceso desde LectorApp web

En lectorapp.space/aula, LectorApp monta una vista aislada. El navegador de LectorApp conserva la sesión de Supabase y usa el SDK para las operaciones de libros y actividad. La comunicación con el aula utiliza un MessageChannel con un destino explícito y un conjunto cerrado de operaciones. El aula recibe el contenido autorizado, nunca la contraseña o los tokens. Los orígenes permitidos se enumeran en portal.js y scripts/academy-pilot/portal.js. Al cambiar de cuenta se desmonta la vista anterior.

El endpoint room verifica la sesión y exige que la cuenta ya disponga de un espacio privado creado por la vía autorizada. El portal no crea derechos comerciales, no lee la cookie de invitación y no permite crear el primer estado. La vista pública de entrada contiene solo el armazón y la política CSP valida el script de la edición. Las cuentas sin un espacio previo conservan las clases habituales de LectorApp. El acceso directo en otra pestaña al dominio antiguo conserva su autenticación separada.

El entrenador selecciona un repaso vencido o una lectura que tenga contenido. La práctica libre mantiene la agenda y crea una pregunta para mañana si el usuario indica dificultad con un apunte. Al terminar se guarda la conexión y el reto en una nota del libro. El siguiente día se ofrece registrar el resultado. Se usan fechas locales y los campos de libro de la copia privada. Ejecutar node --test tests/library.mjs antes de publicar.


## Tutor del entrenador en LectorApp web

Con la sesión vinculada, el entrenador ofrece una revisión opcional para cada paso. El puerto solo expone la operación tutor si LectorApp confirma que la admite. La app envía la consigna, la referencia seleccionada, la etapa y la respuesta a ai-coach. La función usa el cliente de IA y la cuota del tutor de LectorApp. El chat original sigue dando pistas sin evaluar.

- Límite adicional de tres solicitudes diarias por usuario en ventanas UTC. Usa consume_ai_quota y después lectorlab_tutor_access. La primera reserva también se consume si la segunda falla o el proveedor no responde. Se interrumpe la operación si falla un contador. El ejemplo opcional cuenta.
- Una petición explícita por paso, sin reintentos automáticos. Máximos de 280 caracteres de consigna, 800 de referencia, 700 de respuesta y 280 tokens de salida. El resultado se guarda en el estado privado de la jornada. La demostración solo se conserva en memoria.
- La sugerencia del tutor se confirma antes de mover el repaso de recuerdo. Reforzar, parcial y claro proponen 1, 2 y 3 días. Los aciertos posteriores amplían el plazo a 7 y 30 días. Una revisión sin suficiente contexto, con pista o con respuesta editada queda como orientación. Los pasos de conexión y aplicación pueden añadir una pregunta de refuerzo al guardar el reto.
- Para deshabilitar el acceso en la interfaz basta con retirar la propiedad tutor de la apertura del canal en LectorApp. La práctica manual sigue disponible. El backend se despliega desde supabase/functions/ai-coach en el repositorio de LectorApp con los mismos secretos que ai-chat.

La valoración se basa en los extractos elegidos. El modelo no comprueba el libro completo ni observa la ejecución de un reto en la vida real. No interpretar la recomendación de intervalo como una probabilidad de retención.


## Retención por libro

En Progreso, Por libro reúne las lecturas sin archivar. Academia y LectorApp mantiene las pruebas del curso y la actividad de la cuenta. Las métricas se calculan al mostrar el panel en el navegador. El estado se guarda en la misma copia privada sincronizada de Academia. El cálculo y la autoevaluación no solicitan revisiones al tutor.

- Comprensión. Fracción de explicaciones claras entre las valoradas, con ejemplos autoevaluados o conexiones evaluadas por el tutor. Se omiten las revisiones inciertas, asistidas o cuyo texto se ha modificado. Una autoevaluación por pregunta y día.
- Recuerdo. Primer resultado por pregunta y tramo de edad en días naturales (1–2, 3–6, 7–29, 30–89 y 90 en adelante). El origen es la creación de la pregunta o el primer registro fiable disponible para preguntas importadas. Se cuentan aciertos manuales o valoraciones claras aceptadas del tutor. Las repeticiones dentro de un tramo se conservan en el historial sin aumentar la muestra. Los tramos pueden incluir preguntas diferentes y práctica intermedia. Es una tasa observada durante el entrenamiento, no una curva de olvido experimental.
- Aplicación. Acciones declaradas como realizadas entre las que tienen una confirmación explícita y un resultado escrito. «En parte» y «No lo hice» entran en el denominador. Una intención o un plan aprobado por el tutor quedan pendientes.
- El agregado pondera por registros. Sin observaciones se muestra un guion. Los calendarios manuales incorporan una quinta prueba a los 90 días cuando se mantiene el ritmo previsto. Los intentos fallidos vuelven al día siguiente. El tutor puede adaptar los intervalos a 1, 2, 3, 7, 30 o 60 días.
- Los campos privados base_, ret_, explain_, use_ y los estados de aplicación del entrenador son compatibles con la copia JSON existente. Los registros antiguos de repaso se leen por las etiquetas de fecha y resultado y se convierten al formato estructurado al guardar la siguiente práctica.

Pruebas con fechas simuladas y cuentas aisladas mediante `node --test tests/library.mjs tests/retention.mjs`.


## Rutina de lectura y temporizador

En LectorApp se abre desde /aula?vista=entrenador. También se llega desde la biblioteca, la ficha del libro, Mi espacio y Progreso. El libro con temporizador activo tiene prioridad. El lector puede elegir cualquier lectura sin archivar cuando termina o descarta la sesión.

El plan usa el historial completo de cada pregunta. Solo propone recuperación si ha llegado su fecha y hay referencia. Prioriza fallos recientes, dificultad repetida y retraso. El gráfico de Progreso sigue contando el primer intento por tramo. Un repaso posterior correcto puede cambiar la siguiente tarea sin reescribir lo que ocurrió en ese tramo. La rutina recupera explicaciones parciales o por reforzar y retos pendientes o incompletos. Los cuatro pasos reflejan actividades realizadas. Registrar un resultado negativo completa la actividad de seguimiento sin sumar un acierto. La práctica guiada mantiene la consulta opcional al tutor y su límite existente. El plan, reloj y estadísticas funcionan sin llamadas al modelo.

Los modos 25/5 y 50/10 ofrecen 15 minutos de descanso cada cuatro bloques. También hay duración personalizada de 1 a 180 minutos y cronómetro libre con límite de 12 horas por bloque. Los bloques y descansos requieren inicio manual. El aviso sonoro opcional depende del navegador y puede retrasarse si la pestaña queda suspendida. Los cambios de estado se guardan en readingRun dentro de la ficha privada. La pantalla calcula la diferencia de tiempos sin escribir cada segundo. Los descansos y las pausas se excluyen. La fecha del registro es el día local de cierre y el tiempo del cronómetro libre sigue corriendo si se cierra la pestaña sin pausar. El marcador de página respeta la opción de sincronización automática del libro. Las sesiones finalizadas se guardan como session_ seguido del identificador de sesión. El informe de los siete días incluye hoy y los seis días naturales anteriores.

Validar con `node --test tests/library.mjs tests/retention.mjs tests/routine.mjs` y el empaquetado privado.

Los libros terminados conservan su avance con un marcador de relectura independiente (revisitPage).

## Hábitos de lectura

La ruta de LectorApp es /aula?vista=habitos. El entrenador, Progreso, Mi espacio y Repasos también abren el calendario. El cliente y la función autenticada de acceso usan el mismo cálculo de habit-core.js. El resumen de LectorApp se limita a minutos, objetivo, racha y número de repasos pendientes. Se solicita al enfocar la pantalla con la fecha local. Los apuntes permanecen en la copia privada.

Se suman los milisegundos de sesiones guardadas por fecha local de cierre y los registros manuales. Una entrada manual por libro y fecha, editable, excluye el tiempo medido con reloj. Se conservan las sesiones históricas de libros archivados. Un día cuenta si alcanza su objetivo. La racha sigue vigente durante el día siguiente y se rompe tras un día completo sin cumplir. El objetivo inicial es de 15 minutos. Cada cambio queda fechado en habitGoalAAAAMMDD. Los días anteriores mantienen el objetivo que les correspondía.

Avisos en el aula a las 10 para repasos y a las 19 para lectura por defecto, editables por separado. Se agrupan si coinciden. Al posponer o silenciar, se sincroniza también la preferencia. No se muestran durante la lectura, prácticas ni clases. La exportación opcional iCalendar es una copia de 30 días con horas locales y alarmas. No se actualiza al cambiar el plan. El canal de notificaciones push general de LectorApp es independiente y se mantiene intacto. Ninguna de estas operaciones llama al tutor.

Pruebas con `node --test tests/habits.mjs tests/routine.mjs tests/retention.mjs tests/library.mjs`.


## Club de Peter

La entrada web en LectorApp es /aula?vista=club. El puente de la Academia envía acciones cerradas mediante POST a la función del aula. Cada solicitud verifica la sesión de LectorApp, la pertenencia al aula y el perfil del autor. El formulario permite escribir un título manual o asociar el mensaje a una ficha o sesión. El club no consulta el tutor.

El muro muestra diez publicaciones por página. Se actualiza al entrar, al cambiar de filtro, al actuar o al pulsar Actualizar. Los borradores duran mientras el aula siga abierta. Al entrar o participar se actualizan el nombre y la foto pública de LectorApp de los autores. Cada persona puede quitar su mensaje y cambiar o retirar su reacción.

La variable de servidor CLUB_MODERATORS contiene identificadores del club autorizados separados por comas. Si está vacía nadie puede moderar. La asignación requiere aprobación del responsable del proyecto y un nuevo despliegue. Los avisos permanecen privados en espera de revisión. Ocultar conserva el contenido y retira el hilo del muro. Se puede restaurar. La suspensión impide publicar, comentar y reaccionar. La persona todavía puede leer, denunciar y eliminar sus aportaciones.

La fase piloto utiliza un objeto privado separado en club/v1/peter.json con control de versión, escritura condicional, un reintento de conflicto y las últimas 500 acciones de moderación. Los datos personales de lectura se almacenan aparte. El límite preventivo para nuevas contribuciones es de 3,4 MB. Antes de abrir a gran escala, migrar a almacenamiento por filas con paginación en servidor. No hay suscripciones en tiempo real.

Validación local con `node --test tests/club.mjs tests/habits.mjs tests/routine.mjs tests/retention.mjs tests/library.mjs`.


### Publicaciones desde la biblioteca y el entrenador

Cada ficha tiene un acceso a las conversaciones del libro. El filtro agrupa los títulos sin distinguir mayúsculas, tildes o puntuación. Cuando hay autor en ambos registros exige también una coincidencia de autor. Los títulos introducidos manualmente sin autor pueden agrupar obras homónimas. Si hay varias fichas candidatas se evita elegir una automáticamente.

Se puede iniciar una publicación desde un apunte, el resumen, el bloque de lectura guardado más reciente de hoy, el historial de lectura o una sesión completada del entrenador. Los registros manuales de minutos no cuentan como sesiones del entrenador. Los borradores se mantienen en memoria y se separan por contexto. Cerrar el aula o recargar descarta los borradores. El apunte solo se copia mediante una acción explícita. El editor permite quitar el vínculo, editar y previsualizar antes de publicar.

El servidor contrasta las referencias de libro y sesión con la copia sincronizada de la cuenta que publica. Si no coinciden hay que sincronizar antes de reintentar. El Club conserva el título y el autor en el momento de publicar. Las referencias internas del vínculo solo se devuelven al autor. Los demás lectores ven el contenido confirmado, el perfil del autor y, si procede, el distintivo del entrenador. No se envían automáticamente páginas, duraciones, respuestas, puntuaciones ni comentarios del tutor. Las publicaciones ya enviadas no cambian al editar el apunte original.

## Club de Peter · lectura en grupo

La ruta de LectorApp `/aula?vista=salas` abre la Academia vinculada. El reloj usa la hora de la API. Faro comienza a la hora en punto y a la media, con 25 minutos de lectura. Bahía comienza cada hora y dura 50 minutos. En ambos casos el final del bloque es común. Una pausa personal detiene el cómputo, aunque el grupo siga leyendo. El cierre requiere guardar la sesión para contar el tiempo real. El calendario guarda reservas privadas por instante UTC y muestra la hora local. Su exportación de 30 días es una copia con alarma cinco minutos antes de cada sala.

La participación en el reto es voluntaria cada semana de Madrid. La API calcula los minutos a partir de las sesiones guardadas en el cuaderno autenticado, incluidas las individuales. Descuenta entradas manuales y duplicados. Es una métrica de acompañamiento basada en el registro personal, sin premios ni clasificación. Al salir se retira la aportación. Las actualizaciones llegan al guardar, entrar al Club de lectura o consultar el reto. Los datos de presencia se consideran caducados tras 105 segundos sin actividad o al terminar el bloque. Las escrituras del objeto privado `club/v1/circle.json` usan control de versión y los bloqueos del Club también afectan al acceso a salas. La respuesta solo entrega agregados y el propio recuento.

El reproductor usa una pieza original en bucle y se carga bajo demanda. El dictado en español depende del reconocimiento de voz del navegador y de su permiso para el origen del aula. El botón permite revisar y editar el texto antes de enviarlo. La Academia no almacena el audio. El proveedor de voz del navegador puede procesarlo en su servicio.

Pruebas con `node --test tests/{circle,club,habits,routine,library,retention}.mjs`.
