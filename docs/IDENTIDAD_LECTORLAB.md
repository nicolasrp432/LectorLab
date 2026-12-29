# LectorLab · Identidad 2.0

Referencia de diseño y redacción para la web y las piezas nuevas. Revisión del 20 de diciembre de 2026. La edición impresa, la cubierta y el archivo de campañas conservan sus originales.

## Una frase para cada función

- **Portada** · Que se note lo que lees.
- **Método** · Una pregunta. Una idea. Una pequeña prueba.
- **Firma** · Lee. Aprende. Hazlo posible.
- **Nombre de la aplicación** · LectorApp, de LectorLab. Mantén LectorLab como marca principal.
- **Libro** · Después de leer. Cómo llevar una idea de la página a tu vida.

Empieza con una escena y una decisión que el lector pueda tomar. Un amigo cuenta que se quedó en blanco al hablar en clase. Antes de proponer una solución, Peter pregunta «¿Quieres que te escuche?». Escribe en segunda persona, con frases que se puedan decir en voz alta. Evita prometer resultados, testimonios ficticios y urgencia artificial.

## Tipografía

Las fuentes se sirven localmente. Los archivos en public/fonts incluyen las licencias. Para piezas digitales nuevas, la referencia es src/type.css y, para el titular principal, src/coast.css.

| Uso | Familia | Ajuste |
| --- | --- | --- |
| Primera línea | Bricolage Grotesque | Peso 610, opsz 88, wdth 90, espaciado −0,025 em |
| Segunda línea | Fraunces Italic | Peso 445, opsz 108, SOFT 48, WONK 1, espaciado −0,036 em |
| Secciones | Bricolage Grotesque | Peso 500–600, opsz 74, wdth 95, espaciado −0,018 em |
| Firma, navegación, botones y cuerpo | Space Grotesk | 700 en firma, 550–650 en botones, 400 en lectura |
| Relato en pantalla | Fraunces Regular | 18–23 px, interlineado 1,52 |
| Páginas del libro | Original editorial | Respetar la cubierta y sus tipos, incluida Lora en el interior |

Usa la cursiva para una frase breve que cambie la entonación. Deja los títulos informativos en una sola familia. Evita la compresión manual del texto. Revisa las letras de «Que se note», los signos de apertura y los acentos. En vídeo, combina Bricolage y Fraunces en portadas o Bricolage y Space Grotesk en subtítulos. Las composiciones anteriores con Instrument Serif pertenecen al archivo histórico.

## Color y formas

| Color | Papel en la composición |
| --- | --- |
| Papel #F5F3EA · tinta #121212 | Fondo y lectura |
| Verde #102920 · bosque #123E34 | Titular y sección LectorApp |
| Óxido #B92C20 · coral #F04432 | Cursiva destacada y acento gráfico respectivamente |
| Lima #D7FF3F | Acción principal con texto oscuro |
| Bosque #0E1A16 · cobre #E98A5B | Apertura de la serie clásica en redes |

Firma con ocho brazos vectoriales. Conservar «lectorlab» a 700 y el aire alrededor del símbolo. El marcapáginas apunta al método. El faro enlaza la cubierta del libro con la costa del mundo El despertar. Cada recurso tiene una función. Usa un solo acento por bloque de lectura.

## Peter y sus compañeros

Peter hace la pregunta humana. Parte de public/assets/peter-reading-cutout.webp y peter-friend-cutout.webp. Conserva proporciones, ojos, hocico, pelaje, patas, libro y expresión. Sin lengua, ropa nueva, inversión horizontal ni rasgos añadidos. El jersey y el cuaderno pertenecen al zorro. Evita deformar una imagen plana al animar.

Los guías geométricos de LectorApp se dibujan en scripts/site/lectorapp.mjs a partir de AppLectorJournal, components/quests/Guide.tsx. La costa procede de assets/quests/coast.jpg en esa aplicación. El atlas presenta a los guías de uno en uno. Durante la práctica interviene uno por turno.

- Focus, verde #A3C632, llama la atención sobre un detalle.
- Memo, rosa #E99B92, pide recordar sin mirar y devuelve la pista.
- Swift, naranja #F08D48, invita a ajustar el ritmo conservando la comprensión.

Los paisajes se pueden desplazar en profundidad. Respetar reducción de movimiento, pausa y navegación por teclado. El contenido debe ser legible sin animaciones.

## Recorrido y revisión

La portada ofrece una práctica gratuita de La caja del faro y acceso al libro. El ejercicio de muestra se ejecuta en memoria. Solo se conservan los sellos del pasaporte en el navegador. El acceso general a la aplicación lleva a su portada. El laboratorio del libro tiene su propio recorrido y no sincroniza este ejercicio. Usa «Leer la muestra gratis» en la campaña editorial. Presenta el pack digital de 9,90 € por separado de la edición física y de cualquier suscripción.

Al modificar tipografía, ejecutar npm run check, npm test, npm run build y npm run test:browser con Chromium. Comprobar la carga real de las familias, la cabecera en móvil, el texto del libro, la navegación sin JavaScript y la ausencia de desplazamiento lateral. Revisar la composición con títulos largos en castellano.

## Portada · El muelle al atardecer

La cubierta de *Después de leer* inspira el gran sol, la costa verde y el haz del faro. La escena se compone en el navegador. El archivo `public/assets/bermeo-ocaso.webp` es un fondo ilustrado. Peter conserva su silueta original y la edición del libro comparte la imagen de la tienda.

En escritorio el título ocupa la zona de sombra a la izquierda. En móvil vertical el muelle se sitúa sobre el título. En horizontal el texto y la ilustración vuelven a compartir fila. Mantén visibles el rostro de Peter, la cubierta y el faro. La primera línea usa marfil #FFF8E8 y la segunda, ámbar #FFCC87. Reserva el lima para entrar al reto.

- **Movimiento.** GSAP acerca la escena y acompaña la mirada con gaviotas, reflejos y luz. Evita cualquier fundido inicial desde negro. El control de pausa comparte la preferencia del pie de página. La secuencia ambiental se detiene al salir de vista, cambiar de pestaña o abrir el libro.
- **Lectura.** La cubierta y «Hojear el libro» abren la muestra pública. La cubierta gira sobre el lomo. Diez franjas articuladas simulan la curvatura de cada hoja. La página 1 es la cubierta. Las páginas 2 a 12 proceden de la muestra. En pantalla estrecha se presenta una página y en escritorio, dos. Las flechas, el gesto horizontal y la ampliación permiten leer sin salir de la portada.
- **Continuidad.** «Probar un reto gratis» mantiene el acceso a `#reto`. La última página de la muestra conduce a `#viaje`. La ficha del libro y el primer capítulo en texto siguen disponibles. Sin JavaScript la cubierta enlaza con la muestra en la ficha.
- **Mantenimiento.** El marcado está en `scripts/site/hero.mjs`, la escena en `src/coast.css` y `src/cover.js`, y el lector en `src/reader.css` y `src/reader.js`. Al cambiar la muestra conserva el orden de `kit.samplePages` y revisa el pliegue a mitad de giro.

## El método en el muelle

En la portada, al tocar a Peter, saluda e invita a leer. En `/#historia` cae la noche en Bermeo. Una pregunta, una idea subrayada y una conversación sustituyen la explicación del método. Cada plano contiene una frase del personaje y una decisión del visitante. Si ofrece un consejo puede volver a elegir. Cuando escucha, Peter cierra el libro y el zorro suelta el cuaderno. La escena no puntúa ni guarda respuestas.

El fondo `bermeo-noche.webp` y las cuatro poses `muelle-0.webp` a `muelle-3.webp` acompañan la ilustración original del libro abierto. Mantén las proporciones, el apoyo de las patas y la mirada entre ambos. La luz pasa del libro al amigo. La escena admite desplazamiento, botones y teclado. Al pausar el movimiento, los botones conservan toda la interacción. El texto y el enlace al libro se conservan sin JavaScript. El marcado vive en `scripts/site/story.mjs`, los planos y sus transiciones en `src/method.css` y `src/method.js`.

## Del libro al faro · Secuencia de la portada

En el menú, LectorApp lleva a `/#viaje`. La secuencia sigue la conversación entre Peter y el zorro. El botón «Probar un reto gratis» mantiene el acceso directo a `/#reto`. La presentación de la aplicación conserva `/#lectorapp` para los enlaces existentes.

1. **Abre el libro.** La cubierta de Después de leer conserva su diseño original. La tapa gira sobre el lomo y la primera hoja se curva. Las páginas proceden de la muestra pública.
2. **Sigue la luz.** El grabado del primer mundo ocupa las dos páginas. Al acercarse la cámara, la línea del pliegue desaparece y la costa llena el encuadre. Mantén el faro completo y el texto sobre papel claro.
3. **El despertar.** Memo sigue la ruta hasta el faro de Bermeo. La ruta vertical deja espacio al título en el centro. «Ir al reto» abre la práctica de la web. El botón «Abrir LectorApp» sigue llevando a la aplicación.

El desplazamiento natural controla la escena en ambos sentidos. La reproducción voluntaria se puede pausar, repetir e interrumpir. Al desactivar el movimiento o JavaScript se ofrece una composición estática con acceso al reto. El vídeo de presentación es independiente y la web no lo descarga para reproducir la transición.

Las plantillas están en `scripts/site/voyage.mjs`, la composición en `src/voyage.css` y la cámara en `src/voyage.js`. Al cambiar el alto de la cabecera, revisar la variable `--nav-h`, el anclaje y los botones en orientación horizontal.

## Del faro al primer recuerdo · La caja del faro

La lectura se presenta sobre el paisaje de Bermeo, antes del bloque de presentación de LectorApp. Mantén el acceso directo a `#reto` y la posibilidad de avanzar con el dedo o la rueda. «Abrir el libro» reproduce el viaje completo. Al llegar al faro manualmente, «Seguir a Memo» completa el último tramo. «Repetir el viaje» conserva el estado de la práctica. «Volver a leer» reinicia la pregunta.

- **Movimiento.** Hay un solo Memo en el viaje. La estela prolonga la línea punteada del mapa y se desvanece al aterrizar. La trayectoria se calcula desde la posición del faro hasta el hueco reservado en la hoja. Al retroceder, Memo vuelve a seguir el mapa. En horizontal con poca altura se posa a la izquierda del texto.
- **Lectura.** Mantén la escena visible hasta que la persona elija «Ocultar y recordar». El texto desaparece antes de mostrar las opciones. El color del cordón no se ilustra durante la pregunta.
- **Respuesta.** Memo mira las opciones y celebra el acierto con un salto breve. Ante un error se inclina y muestra la frase original. La respuesta se explica con texto y se puede repetir sin cuenta. La práctica no sincroniza datos con la app.
- **Accesibilidad.** Con el movimiento desactivado, Memo ya está junto al título. Sin JavaScript se puede comprobar la respuesta desplegando la pregunta. Conserva el orden de tabulación y el foco en el encabezado de cada paso.

La plantilla de la práctica y la silueta se mantienen en `scripts/site/lectorapp.mjs`. Los estados y las reacciones están en `src/first-practice.js` y `src/first-practice.css`. Verifica el vuelo y la llegada al redimensionar, el acceso directo, el regreso al mapa y los tres pasos a 320 × 568, 390 × 844, 844 × 390, 768 × 1024 y 1440 × 900.

## Del cordón azul al reloj del puerto · Recompensa de la muestra

El primer acierto revela una pista de «El reloj del puerto», el capítulo que sigue a «La caja del faro» en la costa de Bermeo. El cordón azul que el lector acaba de recordar une el faro con los barcos. Memo celebra la respuesta. El reloj aparece entre los dos mástiles cuando el cordón llega al muelle.

- **Invitación.** «Ir al muelle» cambia el punto de vista y el reloj desaparece. «Volver al museo» recupera la vista anterior. El lector puede comparar las dos escenas sin límite. La descripción de cada escena cambia con la imagen y deja abierta la pregunta.
- **Primer acierto.** La línea y el candado se animan una vez por carga de la página. Otro acierto vuelve a mostrar la pista completa. Al fallar, aparece la frase que contenía la respuesta y se ofrece volver a leer. Con movimiento reducido se muestra el mapa terminado.
- **Continuidad.** «Mi sello y mi ruta» abre la bienvenida de Memo. «Abrir mi ruta en LectorApp» enlaza a `https://app-lector-journal.vercel.app/ruta`. Conserva la apertura normal del navegador y la preferencia de movimiento. La pantalla de transición usa el libro y el papel de `components/quests/Opening.tsx` de la app. El enlace general «Abrir LectorApp» mantiene su destino original.
- **Alcance.** La web descubre un adelanto del paso 10. En la app, los visitantes nuevos empiezan por «Punto de partida». El avance de cada cuenta lo gestiona LectorApp. La web no entrega XP, envía respuestas ni adelanta pasos.

La ilustración y el símbolo de apertura están en `scripts/site/harbour.mjs`. Si cambia el orden de los retos en la aplicación, comprueba los títulos en `lib/coastChallenges.ts` y la numeración visible en `/ruta` antes de actualizar la nota del adelanto.

## El sello del faro · De LectorLab a LectorApp

Memo entrega el primer sello de Bermeo en LectorLab. Si el lector mira desde el muelle, Memo le recuerda que el reloj desaparece. Si sigue en el museo, recupera el detalle del cordón. Al volver, «Ver mi sello del faro» abre el recuerdo desde la portada o la lectura sin repetir la prueba.

- **Conservación.** Al acertar se escribe únicamente el valor `1` en la clave local `lectorlab.sello.faro.v1`. Pertenece al navegador y al origen de la web. Al borrar los datos del sitio se pierde. Cuando el guardado falla, el sello sigue disponible en la página abierta. Se puede descargar como PNG o, si falla la exportación, como SVG.
- **Entrada desde la presentación.** La portada de LectorApp recibe `utm_source=lectorlab`, `utm_medium=referral` y `utm_content=presentacion`.
- **Entrada desde Memo.** La ruta pública `/ruta` recibe `utm_source=lectorlab`, `utm_medium=referral`, `utm_campaign=del_libro_al_faro` y `utm_content=memo`. Se abre al pulsar el enlace, sin esperas. Cada enlace funciona por sí solo. La web no adjunta identificadores, datos del perfil, respuestas ni claves de sesión.
- **Límite entre productos.** Estas etiquetas identifican el acceso. Cualquiera puede copiar el enlace. No acreditan un acierto. La bienvenida actual vive en la web. No se asignan premios de cuenta, XP ni progreso en LectorApp.

### Para el equipo de LectorApp

Si se incorpora una recepción en la app, usar el conjunto de etiquetas de Memo para mostrar un saludo contextual una sola vez. Respetar el paso actual de cada cuenta y el inicio normal para visitantes nuevos. Con parámetros parciales o desconocidos, mantener la ruta normal. Para vincular el premio a una cuenta hará falta validar el canje por separado y evitar duplicados. No deducir altas ni retención a partir de clics de salida.

Las plantillas y el dibujo del sello están en `scripts/site/lighthouse.mjs`. La recuperación y la descarga se resuelven en `src/welcome.js`. Al revisar, probar teclado, movimiento reducido, almacenamiento bloqueado y regreso desde la aplicación.

## Atlas de los cinco mundos · Pasaporte de LectorLab

En `/#lectorapp`, Peter presenta cinco destinos con una pregunta por postal. Tras obtener el sello del faro, «Explorar los cinco mundos» abre el primer destino pendiente. La persona puede explorar en cualquier orden. Las tarjetas admiten desplazamiento horizontal con el dedo, botones de dirección, selección por sello, flechas de teclado, Inicio y Fin.

| Postal | Historia | Habilidad | Anfitrión de la postal | Sello local |
| --- | --- | --- | --- | --- |
| El despertar | La caja del faro | Memoria | Memo | El faro de Bermeo |
| El ritmo | El tren de las voces | Fluidez y comprensión | Swift | Billete de cobre |
| La concentración | La señal del bosque | Atención selectiva | Calm | Hoja de jade |
| Las conexiones | La biblioteca del puente | Asociación y memoria | Loci | Llave de tinta |
| El dominio | La noche del relevo | Lectura crítica | Boss | Estrella polar |

Los cinco paisajes corresponden a las entradas 1, 2, 3, 4 y 6 de `components/quests/worldKit.ts` en LectorApp. El valle tiene su propio acceso en la aplicación. La numeración del atlas es editorial. Loci es el invitado de la cuarta postal para explicar la asociación espacial. Dentro de la app ese capítulo lo guía Memo.

- **Movimiento.** La baraja usa GSAP con profundidad según el puntero, cambio de postal, mirada del guía, trazado de la ruta y estampado del sello. ScrollTrigger presenta el atlas una vez. Mantén el desplazamiento vertical nativo, el control de pausa y la alternativa estática.
- **Colección.** Cada acierto añade una sola marca local, incluso tras varios intentos. El pasaporte reutiliza la clave del faro y añade las variantes cobre, jade, tinta y polar. Si el almacenamiento está bloqueado, permite descargar el sello durante la visita. La descarga es una ilustración de 1200 × 1200 px, con SVG como alternativa.
- **Salida hacia LectorApp.** La portada mantiene el enlace de presentación. Tras reunir los cinco sellos, la invitación final abre la ruta pública con las etiquetas del faro y `utm_content=atlas`. La cuenta, los pasos, los logros y los XP de la aplicación permanecen independientes.

El contenido y las ilustraciones de las postales se editan en `scripts/site/atlas.mjs`. Los sellos comparten el marco de `scripts/site/lighthouse.mjs`. Los gestos, los retos y el pasaporte están en `src/atlas.js` y la composición en `src/atlas.css`. Los cuatro fondos adicionales de `public/assets/atlas` se sirven en WebP desde la web. El primero reutiliza la costa de la portada.

## El escritorio de Peter · Después de leer

La portada abre el mundo de Bermeo. La ficha de `/tienda/despues-de-leer/` muestra el interior del estudio, con el faro al otro lado de la ventana. Desde la sección de productos, «Explorar el libro» enlaza las dos escenas. La luz cálida acompaña la lectura. El verde oscuro enmarca la mesa y el lima identifica la acción principal.

- **Libro.** Peter invita a hojear la muestra gratuita. Usa la cubierta real y el mismo lector de la portada. Aquí, la última página lleva a las tarjetas. Conserva el PDF y la lectura en texto como alternativas.
- **Tarjetas.** Peter piensa mientras el lector intenta recuperar una idea. Las tres preguntas de demostración se basan en el capítulo público del teatro de Inés. El anverso plantea una sola pregunta y el reverso revela una respuesta. Las 36 tarjetas del producto permanecen en el pack.
- **Cuaderno.** Peter escribe. La persona se lleva una pregunta propia en un TXT con espacio para revisar lo ocurrido el séptimo día. Este ejemplo se genera en su navegador. El cuaderno de pago es un PDF rellenable.
- **Continuidad.** En las siguientes secciones usa un escenario, un gesto y una decisión por pantalla. Mantén visibles los controles con el movimiento desactivado. La ficha conserva los estados de compra y descarga determinados por el servidor.

La escena se construye en `scripts/site/studio.mjs`, `src/studio.css` y `src/studio.js`. Las tres poses de Peter y el fondo pertenecen a `public/assets/despues-de-leer/`. La vista previa del libro comparte `src/reader.js` con la portada.

## La biblioteca de Peter

En `/habilidades/`, la noche cae sobre el faro. Peter señala las estanterías y, al elegir un objetivo, levanta la linterna. El ámbar guía hacia una lectura concreta y el lima marca la decisión del lector. Cada ficha lleva una recomendación breve escrita en la voz de Peter y una pequeña prueba original para hoy. Las cubiertas ilustradas llevan crédito de LectorLab para distinguirlas de las ediciones comerciales.

Los siete objetivos usan las selecciones del catálogo. La portada puede enlazar a una selección mediante `?objetivo=foco-y-habitos`. En móvil se pueden ampliar las baldas y deslizar cada una por separado. Los marcadores se guardan en el navegador. La biblioteca funciona independientemente de las cuentas de LectorApp.

## Club de lectura de Peter · El álbum del faro

La invitación de la portada abre `/habilidades/#club`. El álbum tiene tres páginas en el mismo orden que las baldas. En cada ficha, «Leer con Peter» da acceso a una escena breve escrita para el club. Acompaña al lector desde una idea a una decisión y luego a una acción cotidiana. La voz de Peter ofrece una pista al equivocarse y explica el porqué del acierto.

Cada libro tiene dos retos alternativos. El lector elige cuál hacer y confirma que lo ha realizado para recibir un sello ilustrado con fecha en el álbum. La ilustración se puede descargar en PNG. Releer conserva el sello y la fecha originales. Presenta estas escenas como creaciones de LectorLab y evita atribuirlas a los autores.

Los 18 motivos combinan el borde dentado del papel de un sello de correos con las tintas de las cubiertas. Al completar el reto, el sello viaja desde la mesa de Peter hasta el álbum y recibe el matasellos. Con movimiento reducido aparece directamente.

Los textos y las ilustraciones se mantienen en `src/data/club.js` y `src/club-seals.js`. Los identificadores coinciden con el catálogo de la biblioteca. Las preguntas, los retos pendientes y los sellos se conservan por libro en el navegador, bajo `lectorlab.club.v1.`. Si el almacenamiento está bloqueado, el progreso dura lo que dure esa página. Los sellos del club son independientes de las recompensas de LectorApp.

## Tienda · El gabinete de Peter

En `/tienda/`, la mañana entra por el ventanal del faro. Peter presenta cuatro objetos sobre el mostrador de nogal. Usa la escena vertical hasta 700 px y la panorámica en pantallas mayores. Conserva la cubierta original de Después de leer. El brillo y las motas de luz se detienen al salir de la escena, abrir una ficha o pausar el movimiento.

Los puntos de luz y los rótulos del mostrador abren las mismas fichas. El catálogo está siempre disponible y comparte las cubiertas con la biblioteca. Permite buscar por título, autor y tienda. Las ilustraciones son orientativas.

Para los productos de LectorLab, muestra la disponibilidad en la ficha de venta y conserva la comprobación de Stripe para el pack. Los productos externos llevan a la ficha concreta del vendedor, responsable de la compra y el envío. Indica el comercio, la edición y si es de segunda mano. Revisa los enlaces en `src/data/catalog.js` cuando cambien las existencias. Evita prometer precios, plazos o comisiones sin confirmar.

## Mi pasaporte · El barco de Peter

La entrada «Pasaporte» abre `/pasaporte/`. En cubierta, Peter ofrece un pasaporte verde con una rosa de los vientos dorada. La luz del faro y el farol acompañan el paso de página. En móvil, coloca el cuaderno bajo las manos de Peter. Conserva los controles de pausa y la preferencia de movimiento reducido.

- **Mi viaje** ofrece una lectura breve. Dentro del objetivo elegido se priorizan las preguntas y los retos pendientes más recientes, después los libros guardados y luego los demás libros. Las lecturas ya selladas se dejan para el final. «Que elija Peter» amplía la selección a toda la biblioteca.
- **Libros** abre la ficha de cada título guardado. Cuando todavía no hay ninguno, Peter sugiere por dónde empezar.
- **Retos** devuelve al lector a su pregunta o a su reto, incluida la variante que eligió. Un reto se completa con la confirmación del lector.
- **Mundos** distingue los lugares visitados de los retos superados. Abrir la actividad cuenta como visita. Un sello previo acredita la visita. Las visitas anteriores sin sello no se pueden reconstruir.
- **Sellos** reúne las 18 estampillas del club y las cinco insignias de los mundos. Cada una lleva a su página de descarga. Solo las estampillas del club tienen fecha.

Las claves comunes están en `src/passport-keys.js`. Las fichas y las lecturas guiadas admiten enlaces de la forma `/habilidades/?libro=cosmos` y `/habilidades/?lectura=cosmos`. El objetivo y las visitas se guardan en el navegador. Respeta las colecciones existentes sin migrarlas ni sobrescribirlas. No se envían a LectorApp, ni se solicita una cuenta. Si se bloquea el almacenamiento, informa de la limitación.

## Navegación · El puerto de Bermeo

La barra verde flotante acompaña al lector desde la portada hasta las herramientas del laboratorio. El logotipo vuelve al inicio. «Explorar» abre la carta de destinos. En móvil conserva el acceso al pasaporte, su contador y el botón «Explorar» aunque los enlaces secundarios pasen al mapa.

| Lugar | Qué encuentra el lector | Destino |
| --- | --- | --- |
| La biblioteca | Libros y recomendaciones de Peter | `/habilidades/` |
| El gabinete | La tienda | `/tienda/` |
| El barco | Mi pasaporte | `/pasaporte/` |
| El faro | El primer reto de Memo | `/#reto` |

La ventana de la biblioteca, la fachada del gabinete, las velas del barco y el haz del faro son las referencias visuales de cada destino. Conserva el orden de las cuatro ilustraciones en `public/assets/navegacion/puerto.webp`. En vertical se organizan en dos columnas. La ubicación se señala con «Estás aquí» y un borde dorado. El método, el libro, el club, el laboratorio y LectorApp tienen accesos directos en el mapa.

Cada enlace funciona con la navegación del navegador. Si admite transiciones entre documentos, la ilustración elegida se amplía al dar paso a la nueva escena. La barra permanece sobre el cambio de plano. Al reducir el movimiento o pausarlo, la navegación es directa. El menú se puede cerrar con Escape, el botón de cierre, «Explorar» o tocando el fondo.

El contador representa únicamente los sellos guardados en este navegador. Suma el club y los cinco mundos y se actualiza al conseguir un sello, volver a la página o cambiar la colección en otra pestaña. Una raya indica que el navegador impide consultarlos. Los XP y la cuenta de LectorApp son independientes.

## La luz del puerto

La portada, la carta de destinos, la biblioteca, el gabinete, el barco y el reto del faro siguen el reloj local del lector. Bermeo es el escenario. Los horarios son una decisión artística y no dependen de la ubicación ni de la fecha astronómica. La historia de Peter junto al zorro conserva su noche propia.

| Transición local | Señales en el muelle |
| --- | --- |
| 05:30 – 06:40 | La bruma rosada va cubriendo las estrellas y se apaga el haz. |
| 07:35 – 09:15 | La luz se aclara sobre el acantilado y aparecen reflejos turquesa. |
| 16:30 – 18:20 | El cielo se vuelve cobre y las ventanas recogen la luz baja. |
| 19:20 – 21:00 | Se enciende el faro. La luna se refleja en el agua y las gaviotas se retiran. |

Entre franjas se mantiene la escena. El reloj de la portada y el de «Explorar» permiten probar cualquiera de los cuatro ambientes en la pestaña actual. La vista previa se cancela al elegir «Automática» o a los cinco minutos. No modifica el pasaporte ni se comparte con LectorApp.

Conservar la linterna del muelle en el 92,1 % del ancho y el 29,2 % del alto. La luz afecta al paisaje y a los reflejos. El papel de lectura, las cubiertas, los sellos y los controles conservan sus colores. En el gabinete hay dos encuadres con el mismo límite de 700 px que los objetos interactivos.

La función lightPlan de src/harbor-time.js determina qué imagen anticipar y qué mezcla utilizar. Cargar solo las capas necesarias para cada escena, esperar a que estén listas antes del fundido y respetar la pausa y el movimiento reducido. Las imágenes de respaldo permiten seguir leyendo sin JavaScript.

## Cuando Peter reconoce al lector

La primera visita conserva la invitación «Que se note lo que lees». Al volver, Peter saluda según la hora local y el tiempo que ha pasado. Cuenta una visita nueva cuando cambia el día local o han pasado al menos treinta minutos desde la última visita registrada. Cambiar de sección dentro de la misma visita conserva el saludo. Tras una semana o más, «Tu sitio sigue aquí» invita a volver sin reproches.

El billete del muelle propone una sola acción. Da prioridad a la última lectura abierta en el club, a la pregunta o reto pendiente más reciente o a la página que se pasó en la muestra de *Después de leer*. Una lectura guardada se ofrece como invitación a empezar. Si ya hay sellos y no quedan lecturas pendientes, Peter indica el siguiente mundo por explorar. El talón del billete abre los sellos del pasaporte.

Los 18 libros tienen dos preguntas de bienvenida cada uno. Al editar un reto, revisar también su pregunta y la alternativa en src/data/peter-prompts.js. Preguntar por un detalle reconocible del reto, sin asumir que el lector lo ha cumplido. Solo el lector confirma la acción en el club.

Peter se inclina, aparece el billete y el sello se posa sobre el papel. El gesto se hace una vez al entrar por la portada. El contenido debe entenderse con la animación en pausa, con movimiento reducido y sin el bocadillo de Peter.

La bienvenida reutiliza los datos locales del pasaporte y del club. Añade dos marcas de tiempo, un único marcador de lectura y la preferencia de visibilidad en este navegador. El botón del ojo oculta la bienvenida sin borrar el progreso. Si el almacenamiento está bloqueado, se mantiene la portada inicial. Estos datos se quedan en la web de LectorLab y no se envían a LectorApp.

## Cartas de Peter

Cada carta comienza con una anécdota breve de Peter en el puerto. El relato se conserva. La posdata acompaña la pregunta, el reto elegido o el sello que el lector ha confirmado. Si el lector cambia de reto, cambia también la pregunta de Peter. Nunca atribuirle una respuesta que no ha dado.

Hay veinte cartas coleccionables. Una de bienvenida está disponible desde la primera visita al pasaporte. Otra recuerda la página de la muestra de *Después de leer*. Cada uno de los dieciocho libros del club entrega una carta al iniciar la lectura guiada. Guardar un libro en la estantería no cuenta como leerlo. Al cambiar una actividad aparece «Nueva posdata» y se conserva la fecha de la primera apertura. Los sellos y las cartas tienen recuentos independientes.

La portada muestra un sobre junto a Peter cuando el saludo personalizado está activo. El club enlaza a la carta de la lectura en curso. En el pasaporte, «Cartas» permite leerlas de nuevo. El lacre rojo señala lo que queda por leer y el verde identifica lo guardado. Acompañar siempre el color con una etiqueta.

La escena del escritorio usa el retrato de Peter a la izquierda en horizontal y arriba en vertical. Al tocar el sobre, deslizar hacia arriba o pulsar Intro, se levanta el lacre, gira la solapa, sale el papel y Peter firma en tinta. Con movimiento reducido se abre directamente. Cerrar el sobre antes de que termine de abrirse deja la carta pendiente.

Los datos se guardan en este navegador. Por lectura se recuerda la entrega y, tras la primera apertura, la fecha, la versión de la posdata y la página cuando corresponda. Si falla el guardado, se avisa al lector. Los textos son originales y viven en src/data/letters.js. No se piden datos personales ni se envía la actividad a LectorApp.

## El sonido del puerto

La primera visita empieza en silencio. El altavoz de la barra activa el ambiente y permite silenciarlo con un toque. En «Explorar» se ajusta el volumen y se identifica la escena. El nivel y la elección de escuchar se guardan en la sesión de la pestaña. Si el navegador requiere otro gesto al cargar una página, el control indica «Reanudar sonido».

El sonido comparte el reloj local del paisaje y sus vistas previas de cinco minutos. Al cambiar de hora o de estancia, fundir las capas de agua, viento y vida del puerto. El mar queda en segundo plano al entrar en la biblioteca y se recoge aún más al leer. Reservar los sonidos cercanos para acciones concretas, como pasar página, abrir el lacre o imprimir un sello. Evitar música de fondo y avisos que compitan con el texto.

La mezcla se genera en el dispositivo con Web Audio. El motor se carga al activar el sonido y se suspende al silenciarlo u ocultar la pestaña. La navegación entre documentos atenúa la salida y da entrada gradual a la nueva escena. Mantener el control de sonido independiente del movimiento y ofrecer las mismas pistas visuales en silencio.

## La voz de Peter

Peter habla de tú, como un amigo que se sienta a leer contigo junto al mar. Su voz es joven y cálida, con curiosidad y una sonrisa discreta. Empieza por una imagen concreta. Deja respirar la última pregunta. Cuando el lector vuelve, Peter le reserva un sitio. Cuando consigue un sello, recuerda la acción que lo hizo posible. Nunca regaña al lector por haberse ausentado.

La voz interactiva de Peter es Christian (ElevenLabs, español de Colombia, modelo Eleven v4). Saluda con una sonrisa y celebra los sellos con entusiasmo. Cuenta las cartas con calma, pregunta con curiosidad y recomienda libros como en una conversación. Evita exagerar la entonación. Revisa los nombres propios y los números de página.

Para las actualizaciones, graba solo las frases nuevas. Reutiliza las invitaciones y felicitaciones comunes a varias posdatas. Comprueba los cortes en las pausas, escucha las uniones y actualiza la versión de los MP3 en la URL de reproducción y en su prueba de navegador junto con el índice. La síntesis se hace durante la producción de los audios. Escucharlos en la web no consume créditos de ElevenLabs.

«Escuchar a Peter» aparece al saludarlo en el muelle, al abrir una carta, en la ficha de cada libro y al recoger un sello del club. El lector decide cuándo escuchar y cuándo parar. Nunca iniciar la voz al cargar una página, abrir el sobre o pasar el puntero. Bajar el ambiente durante la narración y devolverlo gradualmente al terminar. Mantener la lectura en silencio disponible en todo momento.

Las grabaciones se sirven desde la propia web. Cada archivo de libro contiene la historia y sus variantes. El índice de voz guarda el inicio y la duración de cada fragmento en milisegundos. La página combina el relato con una sola posdata según el progreso local. Al cambiar una carta, pregunta o recomendación, actualizar sus fragmentos y el índice juntos.

## Profundidad en las ilustraciones

Conservar la cara, el color y el pelaje de Peter. Preparar una placa limpia de la escena y una capa transparente del personaje con sus accesorios. Entregar ambas con el mismo tamaño, encuadre y punto de apoyo. Mantener el contacto de la pluma con la mesa y el de las patas con el barco. El movimiento de la cubierta admite un vaivén mayor que el del escritorio. Evitar que las lámparas y los libros de la tienda se desplacen con Peter.

El puntero y el desplazamiento cambian el ángulo de forma progresiva. En pantallas táctiles la escena también respira sin pedir que el lector incline el dispositivo. Si se pausa la animación o se solicita movimiento reducido, conservar la composición estática y todos los controles de voz.

## Expresiones de Peter

En la portada, Peter conserva la mirada de su retrato. En otras escenas, los ojos se anticipan al gesto. Mientras escribe, conserva la inclinación de la cabeza y la atención al papel. Los parpadeos tienen un cierre breve y una apertura más lenta. Deja espacio entre ellos, especialmente cuando el lector está moviendo el puntero.

Cada pose conserva su ilustración original. Al añadir una, registrar en `src/peter-features.js` el centro, los dos radios y la inclinación de cada ojo, junto con el centro y el radio del iris. Para las poses que hablan, marcar también la unión del hocico bajo la nariz, el ángulo y la amplitud. Usar píxeles de la placa original y comprobar el encuadre vertical y horizontal. Mantener el brillo de los ojos, el pelo, las vibrisas y las proporciones. La misma mirada acompaña las dos capas de luz durante un fundido.

El gesto de la boca sigue la intensidad, el timbre y los silencios del audio que ha elegido el lector. Mantenerlo pequeño y evitar dientes humanos. Comprobar el saludo, la recomendación, el sello y la lectura completa de la carta con su posdata. Una pausa devuelve el hocico al reposo. El lector puede escuchar la voz con la ilustración quieta.

## Lenguaje corporal de Peter

En la portada, mantener el retrato original del muelle. Conservar el parpadeo y la voz voluntaria. No reproyectar el rostro, dirigir las pupilas hacia el libro ni doblar el cuello. El saludo puede inclinar brevemente la figura completa sin alterar sus proporciones.

La hoja se mueve solo al tocar el libro de Peter o activar «Pasar página con Peter» con el teclado. La cubierta de «Después de leer» abre la muestra. El lomo fija el eje, el papel se curva y el borde exterior termina el movimiento sobre la otra pila.

En los cinco mundos, Peter señala el sello nuevo y asiente. En el club acompaña el golpe del tampón con la cabeza y la pata, manteniendo el otro apoyo en la mesa. Reservar la reacción corporal para el primer logro. Consultar el álbum conserva el sello.

Para una nueva postura, medir el volumen de la cabeza, el hocico, la base del cuello y la articulación del brazo sobre la misma ilustración que los ojos. Comprobar la silueta y los puntos de contacto en móvil y escritorio. Con movimiento reducido se mantiene la ilustración original y la escucha voluntaria. Si WebGL no está disponible, se conservan los ojos, la voz, el giro de página y una inclinación más sencilla.

## El encuentro en el puerto

Al abrir el libro, el grabado de la costa se convierte en el muelle de noche. Peter sostiene el farol por la anilla. La mirada se adelanta al brazo. Memo sube hacia él, se inclina y sonríe. Peter responde con una inclinación breve antes de que Memo lleve la luz hasta la ruta de «El despertar». Conservar las pausas entre pregunta y respuesta. Ningún texto nuevo interrumpe el encuentro.

La escena se controla mediante el desplazamiento o «Abrir el libro». La luz y los gestos deben detenerse y retroceder juntos. En vertical hay que dejar aire alrededor de Memo cuando sube y separar la sonrisa de la pata de Peter. Esperar al paso de Memo para componer el título. Usar una única figura de Memo hasta el primer ejercicio. Con movimiento reducido se conserva el acceso directo al reto.

## Cuadernos y curso

Las cubiertas impresas y las fichas comparten el papel marfil, los títulos de Bricolage Grotesque, la cursiva Fraunces y un arco abierto al mar. Usar los SVG de `public/assets/cuadernos/` en inicio, gabinete y fichas. El ocaso identifica «Lee y hazlo tuyo», la noche «Vuelve al libro» y el alba el «Cuaderno de siete días». Este último acompaña exclusivamente a «Después de leer». Las cubiertas se pueden mostrar en la web. Los interiores se distribuyen por separado.

El curso «Leer con criterio» (antes «Lectura estratégica») se identifica por el faro nocturno sobre azul profundo. Mantener el mismo título en la caja, el visor tridimensional y el temario, y reservar los tonos cítricos para acciones puntuales. Los libros recomendados conservan los grabados de la biblioteca en las fichas de habilidades y en el catálogo.
