// Cada escena se puede leer completa sin activar la práctica interactiva.
// [Ámbito, momento, primer impulso, alternativa, señal observable]
export const stories = {
  'leer-mejor': {
    place: 'El faro', ink: '#092c2b', light: '#ffd394',
    title: ['Cierras el libro.', '¿Qué te queda?'],
    lead: 'Ayer subrayaste media página sobre cómo escuchar. Hoy tu hermana te cuenta que ha tenido un día horrible y ya estás dándole consejos.',
    invitation: 'Leer y recordar', teaser: 'Cuando un capítulo te suena, pero te cuesta explicarlo.',
    challenge: 'Una página a oscuras', guide: 'Lee esta escena una vez. Fíjate en qué hizo que el barco cambiara de rumbo. Luego oculta el texto y cuéntalo a tu manera.',
    tip: 'El detalle que buscas es el que explica el cambio. ¿Podrías usarlo en tu próxima conversación?',
    today: 'Antes de leer, escribe una pregunta. Cierra el libro y respóndela sin mirar. Mañana, antes de abrirlo, inténtalo otra vez.',
    cases: [
      ['En casa', 'Tu hermana deja las llaves de golpe.', 'Le das tres soluciones. A la segunda ya se ha ido a su cuarto.', 'Recuerdas una pregunta del capítulo y la pruebas. «¿Quieres que pensemos qué hacer o te apetece desahogarte?»', 'Sabrás qué necesita de ti antes de intervenir.'],
      ['Al estudiar', 'El tema te resulta familiar hasta que ves la hoja en blanco.', 'Lees otra vez tus marcas y pasas de tema.', 'Cierras los apuntes y dibujas de memoria las tres fases del proceso. Solo vuelves a la que no has podido conectar.', 'Ahora sabes qué parte te falta explicar sin ayuda.'],
      ['En el trabajo', 'Te toca enseñar a una compañera a tramitar un pedido.', 'Le reenvías el manual entero. Vuelve a llamarte al llegar a una devolución.', 'Buscas en el manual qué cambia si hay una devolución. Se lo explicas con un pedido de ayer y le dejas probar el siguiente.', 'Observa si puede distinguir sola cuándo toca seguir otro camino.']
    ]
  },
  'hablar-en-publico': {
    place: 'El teatro', ink: '#36131d', light: '#ffc384',
    title: ['Te dan la palabra.', '¿Por dónde empiezas?'],
    lead: 'Llevas una semana preparando la propuesta. Queda un minuto de reunión y alguien dice «Cuéntanos lo importante».',
    invitation: 'Ensayar mi inicio', teaser: 'Cuando tienes mucho que decir y solo un minuto para hacerlo.',
    challenge: 'El primer minuto', guide: 'Abre con la idea que quieres que recuerden. Añade una escena que la haga visible y termina pidiendo algo concreto.',
    tip: 'Si mañana alguien repite una sola frase de tu charla, ¿cuál te gustaría que fuera?',
    today: 'Pruébalo con alguien. Al terminar, pregunta qué se lleva de tu historia. Compara sus palabras con tu primera frase.',
    cases: [
      ['En una reunión', 'Necesitas que el equipo cambie una rutina.', 'Repasas doce diapositivas. Al acabar, todos miran el reloj.', '«Ayer tres clientes nos preguntaron dónde estaba su pedido. Propongo enviar un aviso al despachar cada paquete. ¿Lo probamos el viernes?»', 'El equipo puede decidir sobre una propuesta concreta.'],
      ['En clase', 'Tienes que explicar un concepto delante de treinta personas.', 'Lees la definición y tu público intenta copiarla.', 'Preguntas «¿Por qué una taza se enfría antes en la terraza?». Después explicas el concepto con las dos tazas delante.', 'Pide a alguien que prediga qué ocurriría con una tapa.'],
      ['En una celebración', 'Se levantan las copas y te toca hablar de tu amigo.', 'Enumeras todas sus cualidades y pierdes el hilo.', '«El día de mi mudanza, Dani llegó a las siete con café y una furgoneta. Yo todavía no le había pedido ayuda». Haces una pausa y brindas.', 'Una escena basta para que los demás entiendan qué admiras de él.']
    ]
  },
  vender: {
    place: 'El mercado', ink: '#302216', light: '#ffcb86',
    title: ['«Solo estoy mirando».', '¿Y ahora qué?'],
    lead: 'Alguien se detiene ante tus flores. Tienes treinta variedades, pero todavía no sabes para quién es el ramo. Tu primera pregunta puede ahorrarle una mala compra.',
    invitation: 'Atender el puesto', teaser: 'Cuando explicas todo lo que ofreces y aún no sabes qué hace falta.',
    challenge: 'Un ramo para el viaje', guide: 'Un ciclista se acerca al puesto. «Me gustan esas flores, pero no sé si me servirán». Prueba dos formas de atenderle y escucha qué te cuenta.',
    tip: '¿Qué has descubierto que podría hacerte cambiar tu recomendación, incluso si eso significa vender menos?',
    today: 'En tu próxima propuesta, pregunta qué necesita resolver la otra persona y qué límite tiene. Resume ambas cosas antes de hablar del precio.',
    cases: [
      ['Con un cliente', 'Te piden presupuesto para una web.', 'Ofreces quince páginas y un blog. El cliente dice que se lo pensará.', '«¿Qué te gustaría dejar de hacer a mano?». Pierde media tarde confirmando horas. Le enseñas cómo se reservaría una cita desde el móvil.', 'Podrá valorar si esa función justifica el coste para su negocio.'],
      ['En una entrevista', 'Te preguntan qué puedes aportar.', 'Recitas todos los programas que manejas.', 'Preguntas qué atasca al equipo y eliges un ejemplo de tu experiencia que resuelve un problema parecido.', 'La persona que entrevista puede relacionar tu experiencia con una tarea real.'],
      ['En tu barrio', 'Buscas voluntarios para abrir la biblioteca el sábado.', 'Pides «más compromiso» en el grupo de vecinos.', 'Preguntas qué frena a la gente. Algunos cuidan de sus hijos por la mañana. Ofreces turnos de una hora también por la tarde.', 'Comprueba si se cubre algún turno que antes quedaba vacío.']
    ]
  },
  comunicar: {
    place: 'El café', ink: '#191c39', light: '#ffcb93',
    title: ['Quieres decir que no.', 'Sin hacer daño.'],
    lead: 'Son las seis. Ya tienes el abrigo puesto y tu compañero te pide «un último favor». Si aceptas, vuelves a llegar tarde a casa.',
    invitation: 'Probar una respuesta', teaser: 'Cuando decir que sí te deja sin tiempo para lo que importa.',
    challenge: 'Cinco minutos más', guide: '«¿Puedes quedarte y terminar el informe? Lo necesitan hoy». Decide qué contestar. Puedes volver atrás y probar otra frase.',
    tip: '¿Qué parte de la petición puedes atender sin romper el compromiso que ya tenías?',
    today: 'Piensa en una conversación pendiente. Escribe el hecho que ambos habéis visto, tu límite y una pregunta que deje espacio a la otra persona.',
    cases: [
      ['En pareja', 'Es la tercera cena que se enfría esta semana.', '«Nunca te importa que esté esperando». La discusión se va a todas las veces que sí llegó a tiempo.', '«Hoy cené a las nueve. Me habría gustado esperarte. ¿Me avisas al salir del trabajo para que calcule la hora?»', 'Habéis concretado un gesto que podréis probar mañana.'],
      ['En el trabajo', 'Recibes una corrección delante del equipo.', 'Te justificas de inmediato. Nadie aclara qué hay que cambiar.', '«¿Te preocupa la cifra o cómo la he presentado?». Esperas la respuesta antes de defender tu trabajo.', 'Sales de la reunión sabiendo qué revisar.'],
      ['Con amigos', 'La escapada del grupo se sale de tu presupuesto.', 'Dejas de responder y los demás reservan sin ti.', '«Este mes puedo gastar 60 €. ¿Os encaja que vaya el sábado y vuelva a dormir a casa?»', 'El grupo conoce tu límite y puede contar contigo para una parte del plan.']
    ]
  },
  dinero: {
    place: 'La azotea', ink: '#142f2b', light: '#ffd691',
    title: ['«Son solo 12 euros».', '¿Cada cuánto?'],
    lead: 'Hace meses que no abres esa aplicación. Hoy aparece otro recibo. Al lado, en el calendario, sigue pendiente el viaje que querías hacer.',
    invitation: 'Hacer las cuentas', teaser: 'Cuando el precio mensual oculta lo que pagas por cada uso.',
    challenge: 'El precio de cada visita', guide: 'Imagina un taller que cobra una cuota mensual o una entrada por visita. Cambia las cifras para comparar las dos opciones durante un año.',
    tip: 'Si tuvieras que pagar hoy los doce meses juntos, ¿qué otras opciones querrías comparar?',
    today: 'Busca una cuota que pagas y cuenta cuántas veces la usaste el último mes. Apunta la fecha de renovación para decidir con tiempo.',
    cases: [
      ['Suscripciones', 'La prueba gratuita termina el jueves.', 'Te dices que te acordarás y el viernes descubres el primer cargo.', 'Apuntas un aviso para el miércoles con una pregunta. «¿Cuántas veces la he usado esta semana?»', 'Puedes decidir antes de que llegue la renovación.'],
      ['Compras', 'Dos tiendas enseñan precios distintos para la misma silla.', 'Eliges la de 70 € y al pagar aparecen 18 € de envío.', 'Comparas los 88 € con los 82 € de la otra tienda, que incluye la entrega. Compruebas también la devolución.', 'Ahora puedes comparar el mismo servicio y ver los 6 € de diferencia.'],
      ['En casa', 'Un recibo anual de 240 € coincide con las vacaciones.', 'Solo lo recuerdas el mes en que llega.', 'Escribes el mes de cobro en el calendario familiar. Repartido entre doce meses equivale a 20 € al mes.', 'El gasto ya se ve al hablar de los planes del año.']
    ]
  },
  'foco-y-habitos': {
    place: 'El sendero', ink: '#0e3027', light: '#ffe099',
    title: ['El lunes empiezas.', '¿Y el jueves?'],
    lead: 'Te propusiste leer media hora cada noche. Hoy llegas tarde, estás cansado y el móvil ya está en tu mano. ¿Dónde quedó el libro?',
    invitation: 'Diseñar mi rutina', teaser: 'Cuando el plan funciona solo en los días perfectos.',
    challenge: 'El paso que sí cabe', guide: 'Elige algo que ya haces cada día. Úsalo como señal para una acción tan pequeña que también te quepa en un jueves complicado.',
    tip: 'Si esta noche llegas una hora más tarde de lo previsto, ¿cuál es la versión más pequeña que aún harías?',
    today: 'Prepara el entorno esta noche. Durante tres días, anota si empezaste al ver tu señal. Si no ocurrió, cambia el lugar o el momento.',
    cases: [
      ['Al leer', 'El libro se queda en la estantería.', 'Programas otra alarma mientras el móvil sigue en la almohada.', 'Dejas el móvil cargando lejos de la cama y el libro abierto junto a la lámpara. Tu meta al acostarte es leer un párrafo.', 'Cuenta las noches que abriste el libro, aunque no terminaras la página.'],
      ['Al trabajar', 'Una notificación te saca del informe.', 'Saltas entre el chat y el documento sin recordar dónde ibas.', 'Antes de abrir el chat, dejas escrita la siguiente frase del informe. Al volver, completas ese único párrafo.', 'Comprueba si necesitas releer todo el documento para retomar el hilo.'],
      ['Al aprender', 'Llevas una semana sin practicar inglés.', 'Esperas encontrar una hora libre.', 'Después del café describes en inglés un objeto de la cocina. Dejas ese objeto junto a la taza para mañana.', 'El viernes intenta describir los objetos de la semana sin mirar.']
    ]
  },
  'pensar-como-cientifico': {
    place: 'El observatorio', ink: '#101c38', light: '#ffdb99',
    title: ['Suena convincente.', '¿Cómo lo sabes?'],
    lead: 'Ayer estudiaste con música y recordaste el doble. También dormiste dos horas más. ¿Qué tendrías que repetir para saber qué te ayudó?',
    invitation: 'Investigar el caso', teaser: 'Cuando dos cosas cambian a la vez y quieres saber cuál importa.',
    challenge: 'El misterio de la lista', guide: 'En este experimento imaginario, Leo quiere saber si recuerda más palabras con música. Examina su cuaderno y decide qué debería probar después.',
    tip: 'Antes de probar tu idea favorita, ¿qué resultado te haría cambiar de opinión?',
    today: 'Elige una pregunta que puedas comprobar. Anota tu predicción, cambia una sola cosa y registra también los resultados que te sorprendan.',
    cases: [
      ['En redes', 'Un gráfico parece demostrar que todo va a peor.', 'Lo compartes antes de mirar de dónde sale.', 'Buscas la fuente, lees qué mide el eje vertical y miras cómo cambia la tendencia si incluyes el año anterior.', 'Puedes explicar qué muestra el gráfico y qué queda fuera.'],
      ['En tu proyecto', 'Las ventas suben el día que cambiaste la portada.', 'Das por hecho que la foto nueva funciona.', 'Revisas las visitas. También enviaste un correo a toda tu lista. Planteas comparar las dos portadas en el mismo periodo con grupos similares.', 'La próxima comparación separará mejor el efecto de la foto del aumento de visitas.'],
      ['Al estudiar', 'Un amigo asegura que su método sirve para cualquier examen.', 'Cambias todos tus apuntes la víspera.', 'Ensayas con dos temas parecidos, dedicas el mismo tiempo a cada uno y te haces preguntas al día siguiente. Inviertes los métodos la próxima vez.', 'Podrás comparar aciertos en varias ocasiones antes de sacar conclusiones.']
    ]
  }
};
