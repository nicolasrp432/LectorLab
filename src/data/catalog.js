/**
 * Fuente única de datos de LectorLab 2.0.
 * La usan el generador de páginas (Node, scripts/generate-pages.mjs) y el
 * navegador (filtros de la tienda). Sin dependencias: solo datos y helpers puros.
 *
 * ⚠️ Antes de publicar:
 *  - Rellenar AMAZON_TAG con el tag real de Amazon Afiliados (amazon.es).
 *  - Conectar checkout solo cuando producto, condiciones y entrega estén listos.
 *  - Verificar cada libro (título, edición en español, autor) antes de recomendarlo.
 */

import { STORE_ORIGIN } from './origins.js';

/** Tag de Amazon Afiliados. Vacío = enlaces normales, sin comisión ni aviso de afiliado. */
export const AMAZON_TAG = "";

export const SITE = {
  name: "LectorLab",
  url: STORE_ORIGIN,
  claim: "Lee. Aprende. Hazlo posible.",
  promise:
    "Te ayudamos a elegir qué leer, a leer mejor y a convertir lo leído en una habilidad.",
};

/* ------------------------------------------------------------------ */
/* Habilidades                                                         */
/* ------------------------------------------------------------------ */

export const skills = [
  {
    slug: "leer-mejor",
    num: "00",
    name: "Leer mejor",
    tag: "LA LLAVE MAESTRA",
    color: "lime",
    icon: "eye",
    hook: "La habilidad que acelera todas las demás.",
    short: "Lee con objetivo, entiende más rápido y recuerda lo que importa.",
    intro:
      "Antes de aprender a vender, hablar o negociar con libros, conviene aprender a leerlos. Leer con un propósito, saber qué saltar y recordar lo esencial convierte cada libro en una herramienta.",
    why: [
      "Elegir qué leer según lo que quieres aprender, no según la moda.",
      "Previsualizar un libro en minutos para decidir si merece tu tiempo.",
      "Recuperar lo leído sin mirar: la forma más útil de fijarlo.",
    ],
    exercise:
      "Antes de abrir tu próximo libro, escribe en una línea qué quieres sacar de él. Al terminar el capítulo, ciérralo y explica la idea principal sin mirar.",
    peter: "Yo antes subrayaba todo. Ahora primero me pregunto para qué leo.",
    books: ["como-leer-un-libro", "aprender-a-aprender", "enfocate"],
    gadgets: ["guia-lectura", "e-reader", "lampara", "luz-escritorio"],
  },
  {
    slug: "hablar-en-publico",
    num: "01",
    name: "Hablar en público",
    tag: "VOZ Y PRESENCIA",
    color: "red",
    icon: "mic",
    hook: "Del miedo escénico a una idea que se recuerda.",
    short: "Estructura una charla, cuenta historias y controla los nervios.",
    intro:
      "Los mejores oradores no nacieron sabiendo. Aprendieron estructuras, ensayaron y estudiaron a otros. Gran parte de ese oficio está escrito y se puede practicar desde mañana.",
    why: [
      "Construir una charla alrededor de una sola idea clara.",
      "Usar historias y ejemplos que la audiencia pueda ver.",
      "Ensayar con método para que los nervios jueguen a tu favor.",
    ],
    exercise:
      "Elige un tema que domines y resúmelo en 15 palabras. Grábate explicándolo durante un minuto y escucha qué sobra.",
    peter: "Mi primera charla duró 4 minutos. Tres fueron «eeeh».",
    books: ["charlas-ted", "hable-como-en-ted"],
    gadgets: ["temporizador", "notas-transparentes"],
  },
  {
    slug: "vender",
    num: "02",
    name: "Vender y persuadir",
    tag: "INFLUENCIA ÉTICA",
    color: "lime",
    icon: "chart",
    hook: "Vender es ayudar a alguien a decidir.",
    short: "Entiende por qué decimos que sí y comunica el valor de lo que ofreces.",
    intro:
      "Todos vendemos: una idea en una reunión, un proyecto a un cliente o a nosotros mismos en una entrevista. La psicología de la persuasión lleva décadas estudiándose y está al alcance de cualquier lector.",
    why: [
      "Reconocer los principios que hacen que alguien diga que sí.",
      "Escuchar antes de ofrecer: entender el problema del otro.",
      "Persuadir sin manipular: la diferencia está en la intención.",
    ],
    exercise:
      "Piensa en la última vez que alguien te convenció de algo. Anota qué hizo exactamente. ¿Qué principio reconoces?",
    peter: "Intenté venderle una idea a mi jefe. Ahora entiendo por qué no funcionó.",
    books: ["influencia", "vender-es-humano"],
    gadgets: ["notas-transparentes", "temporizador"],
  },
  {
    slug: "comunicar",
    num: "03",
    name: "Comunicar y negociar",
    tag: "CONVERSACIONES",
    color: "paper",
    icon: "chat",
    hook: "Lo que dices importa. Cómo lo dices, más.",
    short: "Conversaciones difíciles, escucha activa y acuerdos que funcionan.",
    intro:
      "Pedir un aumento, poner un límite o cerrar un acuerdo. Las conversaciones que más nos cuestan son las que más cambian nuestra vida, y hay libros enteros dedicados a hacerlas mejor.",
    why: [
      "Escuchar de verdad y hacer preguntas que abren la conversación.",
      "Mantener la calma cuando hay mucho en juego.",
      "Negociar buscando acuerdos, no ganadores.",
    ],
    exercise:
      "En tu próxima conversación importante, antes de responder, resume lo que te han dicho: «Entonces, lo que te preocupa es…».",
    peter: "Descubrí que callarme dos segundos más cambia toda la conversación.",
    books: ["rompe-la-barrera-del-no", "conversaciones-cruciales", "como-ganar-amigos"],
    gadgets: ["notas-transparentes"],
  },
  {
    slug: "dinero",
    num: "04",
    name: "Dinero con criterio",
    tag: "DECISIONES",
    color: "paper",
    icon: "coin",
    hook: "Tu relación con el dinero también se aprende.",
    short: "Piensa mejor tus decisiones de consumo, ahorro e inversión.",
    intro:
      "El dinero tiene más de psicología que de matemáticas. Leer sobre cómo decidimos te ayuda a entender tus impulsos y a construir un criterio propio. Contenido general, no asesoramiento financiero.",
    why: [
      "Separar lo que quieres de lo que quieres que vean.",
      "Entender el poder del tiempo y la paciencia.",
      "Construir reglas propias para decidir con calma.",
    ],
    exercise:
      "Piensa en una compra reciente. Si nadie pudiera enterarse de que la tienes, ¿la seguirías queriendo?",
    peter: "Compré unas zapatillas carísimas. Las uso para ir a por pan.",
    books: ["psicologia-del-dinero", "hombre-mas-rico-de-babilonia"],
    gadgets: ["notas-transparentes"],
  },
  {
    slug: "foco-y-habitos",
    num: "05",
    name: "Foco y hábitos",
    tag: "CONSTANCIA",
    color: "lime",
    icon: "bolt",
    hook: "Pequeños cambios, repetidos, cambian el juego.",
    short: "Diseña tu entorno, protege tu atención y construye constancia.",
    intro:
      "Ninguna habilidad se construye sin práctica, y la práctica depende de tus hábitos y tu atención. Estos libros explican cómo funcionan y cómo diseñar un entorno que te ayude.",
    why: [
      "Reducir el comienzo de un hábito a menos de dos minutos.",
      "Proteger bloques de concentración profunda.",
      "Entender el ciclo señal, rutina y recompensa.",
    ],
    exercise:
      "¿Dónde podrías dejar el libro esta noche para que empezar a leer mañana sea un poco más fácil?",
    peter: "Mi regla: una página. Si me apetece, sigo. Casi siempre sigo.",
    books: ["habitos-atomicos", "el-poder-de-tu-alter-ego", "enfocate", "el-poder-de-los-habitos"],
    gadgets: ["temporizador", "lampara", "atril"],
  },
  {
    slug: "pensar-como-cientifico",
    num: "06",
    name: "Pensar como un científico",
    tag: "HASTA LA LUNA",
    color: "red",
    icon: "rocket",
    hook: "Alguien escribió cómo llegar a la Luna. Puedes leerlo.",
    short: "Curiosidad, método y pensamiento crítico para resolver problemas grandes.",
    intro:
      "Cada cohete que ha despegado empezó en libros: física, matemáticas, errores documentados. Pensar como un científico es hacer buenas preguntas, ponerlas a prueba y cambiar de opinión cuando los datos lo piden.",
    why: [
      "Hacer preguntas que se puedan comprobar.",
      "Detectar afirmaciones sin pruebas, incluidas las propias.",
      "Aprender de los errores sin tomárselos como algo personal.",
    ],
    exercise:
      "Escribe algo que crees firmemente. Ahora anota qué tendría que pasar para que cambiaras de opinión.",
    peter: "Quería construir un cohete. Empecé por entender por qué vuelan.",
    books: ["el-mundo-y-sus-demonios", "feynman", "cosmos"],
    gadgets: ["atril", "lampara"],
  },
];

/* ------------------------------------------------------------------ */
/* Productos                                                           */
/* ------------------------------------------------------------------ */

/** Texto de las fichas del curso. Cambiar a true al abrir la venta en el Worker (docs/ACTIVACION-PACKS.md). */
export const courseOpen = false;

/** Producto propio. El Worker decide si se puede comprar. */
export const course = {
  id: "curso-lectura-rapida",
  type: "course",
  slug: "curso-lectura-rapida", // Se conserva para no romper enlaces publicados.
  title: "Leer con criterio",
  kicker: "CURSO LECTORLAB · 01",
  skills: ["leer-mejor"],
  short:
    "Curso en vídeo con Peter. Empieza por crear el hábito y sigue con 21 clases para encontrar, comprender, recordar y poner a prueba lo que lees.",
  price: "39 €",
  priceNote: "Curso y Academia · pago único",
  status: courseOpen ? "Pago único" : "Próximamente · venta no abierta",
  checkoutUrl: "", // URL de Hotmart / Lemon Squeezy / Stripe
  peterNote: "Ninguna técnica funciona con el libro cerrado. Por eso empezamos por abrirlo.",
  opening: {
    title: "El hábito de abrirlo",
    text: "Una señal que ya tienes, una sola página y un camino despejado. Terminas la clase con tu plan escrito: «Cuando termine de…, leeré una página de…».",
  },
  // [módulo, qué se entrena, clases en orden]
  modules: [
    ["Conoce tu punto de partida", "Mide cómo lees hoy y elige cómo leer antes de abrir un capítulo.",
      ["Lo que queda al cerrar el libro", "La pregunta del jueves", "Un libro, tres encargos"]],
    ["Encuentra la respuesta", "Localiza un pasaje y comprueba el alcance de lo que afirma.",
      ["El índice también se equivoca", "La línea que me hizo volver", "El capítulo que iba a saltarme"]],
    ["Ajusta el ritmo", "Avanza por lo familiar y frena donde cambia el sentido.",
      ["Dónde poner el freno", "La palabra que cuesta diez segundos", "Una guía que puedes soltar"]],
    ["Desmonta una idea difícil", "Explica una relación, justifica un salto y evalúa una afirmación.",
      ["Cuando todas las palabras son fáciles", "El puente entre dos párrafos", "¿Qué otra cosa cambió?"]],
    ["Recuerda sin mirar", "Reconstruye una idea y corrígela sin depender del subrayado.",
      ["El mapa empieza en blanco", "Qué te queda mañana", "Treinta segundos antes del tren"]],
    ["Pon el libro a prueba", "Reconoce dónde funciona una idea y haz un intento pequeño.",
      ["¿Funcionaría en otro sitio?", "Una cita para probarlo", "Cuando la idea falla"]],
    ["Lee por tu cuenta", "Elige la estrategia en un texto nuevo y revisa tus pruebas.",
      ["Un texto que no elegiste", "La semana en que dejaste de mirar", "La segunda lectura"]],
  ],
  promises: [
    "Montar un plan de lectura que quepa en un mal día",
    "Encontrar la página que responde a tu pregunta y comprobar su límite",
    "Recordar una idea sin mirar y probarla en tu vida",
  ],
  limits:
    "Leer más rápido suele tener un coste en comprensión. Este curso no promete cifras de palabras por minuto: enseña a avanzar por lo conocido y a frenar donde cambia el sentido.",
  faq: [
    ["¿Qué necesito para empezar?", "Un libro de no ficción que te ayude con una decisión cercana, un segundo texto de otro tema y algo para escribir. Se puede hacer en papel."],
    ["¿Cuánto tiempo pide?", "Las 21 clases están pensadas para sesiones de 12 a 22 minutos, con la práctica incluida. Una semana después de la última, el día 28, hay un control de diez minutos."],
    ["¿Es un curso de lectura rápida?", "Trabaja el ritmo, pero no como una carrera. El módulo 3 te enseña a decidir cuándo acelerar y cuándo frenar."],
    ["¿En qué se diferencia del pack Después de leer?", "El pack de 9,90 € incluye el libro, los ejercicios escritos de la Academia durante 30 días y 30 días de LectorApp Premium. Las clases en vídeo solo están en el curso y en la oferta completa."],
    ["¿Hasta cuándo puedo ver las clases?", "Tu acceso a las clases y a la Academia no caduca. Entras desde el enlace privado que recibes por correo, también en otro dispositivo."],
    ["¿El curso incluye LectorApp Premium?", "El curso de 39 € no lo incluye. La oferta completa de 49 € añade 12 meses de Premium desde que los actives, sin renovación automática, y el pack Después de leer."],
  ],
};

/** Todo junto. Los cuadernos «Lee y hazlo tuyo» se venden aparte. */
export const complete = {
  id: "leer-con-criterio-completo", type: "bundle", slug: "leer-con-criterio-completo",
  title: "Leer con criterio · Completo", price: "49 €", priceNote: "Todo incluido · pago único",
  status: "Pago único", checkoutUrl: "", skills: ["leer-mejor"],
  short: "Las clases en vídeo, la Academia, el pack Después de leer y 12 meses de LectorApp Premium en un solo pago.",
  includes: [
    ["23 clases en vídeo", "El hábito de abrirlo, 21 clases con Peter y la prueba del día 28. Con subtítulos y sin caducidad."],
    ["Academia de LectorLab", "Ejercicios, cuadernos y tu progreso, en el mismo espacio que las clases. Sin caducidad."],
    ["Después de leer", "Libro ilustrado, cuaderno y 36 tarjetas para descargar. Practica con el reto «Una idea en 7 días» en tu biblioteca."],
    ["12 meses de LectorApp Premium", "Desde que los actives con tu correo de compra. Terminan solos, sin renovación automática."],
  ],
};

/** Libro propio. La edición de venta y sus descargas se mantienen fuera del sitio público. */
export const kit = {
  id: "despues-de-leer", slug: "despues-de-leer", type: "kit",
  title: "Después de leer", author: "LectorLab",
  price: "9,90 €", bundlePrice: "48,90 €", status: "Pago único", checkoutUrl: "",
  image: "/assets/despues-de-leer/portada.webp",
  short: "Pon una idea a prueba en 7 días. Libro ilustrado, 36 tarjetas, cuaderno y 30 días de Academia con biblioteca y repasos. Incluye 30 días de LectorApp Premium.",
  sample: "/downloads/despues-de-leer-muestra.pdf",
  lab: "/laboratorio/despues-de-leer/",
  samplePages: [
    "Portada de la muestra gratuita", "Una página, una prueba", "El margen de las ocho",
    "Una pregunta con fecha", "Del tema a la escena", "Lo que el rojo dejaba fuera",
    "El valor de una pregunta", "Las llaves de la sala", "La pregunta que llegó tarde",
    "Antes de volver a grabar", "La puerta de atrás",
    "Ahora te toca abrir la puerta.",
  ],
  training: [
    { title: "LectorApp Premium", detail: "30 días desde que lo actives, sin renovación automática. Entrena la atención, el ritmo y la memoria con tu propia cuenta." },
    { title: "Academia de Lectura", detail: "30 días desde la compra. Sigue la ruta escrita, usa el reloj y guarda tus ideas, repasos y avances en tu biblioteca. Incluye el Club de Peter." },
  ],
  contents: [
    {
      title: "Libro ilustrado de 128 páginas", format: "PDF",
      detail: "Doce capítulos combinan escenas de ficción, historias documentadas y modelos mentales. Encontrarás 12 retos profesionales, 12 casos para practicar en el laboratorio, cuatro escenas en el teatro de Inés y un proyecto final. Incluye cuatro mapas visuales y fuentes enlazadas.",
    },
    {
      title: "Cuaderno de siete días", format: "PDF rellenable",
      detail: "Elige un problema, ensaya una respuesta y anota qué ocurrió. Puedes rellenar el cuaderno en pantalla o imprimirlo. Una semana después, vuelve a la última hoja y comprueba qué recuerdas.",
    },
    {
      title: "36 tarjetas interactivas", format: "HTML",
      detail: "Por cada capítulo, recuerda una idea, resuelve otro caso y prepara una prueba propia. Practica sin conexión en el navegador, marca lo que quieras repetir y guarda tu sesión en un archivo.",
    },
    {
      title: "12 lecturas para la web y LectorApp", format: "TXT",
      detail: "Abre el TXT de tu capítulo en el laboratorio web para practicar su caso o llévalo a la biblioteca de LectorApp. Las lecturas están adaptadas para practicar en el lector, sin las imágenes del PDF.",
    },
    {
      title: "12 propuestas para Mi laboratorio", format: "JSON",
      detail: "Lleva las doce propuestas al tablero de ideas de la web. Cada una incluye una pregunta, una acción y un momento para probarla. Exporta antes tus notas actuales, ya que la importación sustituye el tablero.",
    },
    {
      title: "Las 36 tarjetas para Anki", format: "TSV",
      detail: "Si ya repasas con Anki, importa las mismas 36 tarjetas con su pregunta y respuesta. Así podrás repasarlas junto a tus otros mazos.",
    },
  ],
  skills: ["leer-mejor", "comunicar", "hablar-en-publico", "foco-y-habitos"],
  week: "/laboratorio/?ruta=despues-de-leer#laboratorio",
  video: {
    src: "/assets/despues-de-leer/el-cordon-azul-720.mp4",
    mobile: "/assets/despues-de-leer/el-cordon-azul-480.mp4",
    captions: "/assets/despues-de-leer/el-cordon-azul.vtt",
    poster: "/assets/despues-de-leer/el-cordon-azul.webp",
    thumbnail: "/assets/despues-de-leer/peter-muelle.webp",
  },
};

export const notebooks = {
  id: "cuadernos-lectorlab", type: "notebook", slug: "cuadernos-lectorlab",
  title: "Lee y hazlo tuyo", subtitle: "El pack de cuadernos LectorLab",
  price: "19 €", priceNote: "Precio del pack · pago único", checkoutUrl: "",
  status: "Contenido preparado", skills: ["leer-mejor", "foco-y-habitos"],
  short: "Lee y hazlo tuyo te ayuda a probar una idea. Vuelve al libro te acompaña cuando cuesta retomar la lectura.",
  includes: [
    ["Lee y hazlo tuyo", "19 páginas de práctica. Formula tu pregunta, explica lo que recuerdas y contrástalo con el texto."],
    ["Vuelve al libro", "14 páginas de práctica. Elige una señal para empezar a leer y prepara un regreso para los días difíciles."],
    ["Mi laboratorio", "Versión local del laboratorio gratuito: tablero, revisiones y exportaciones. También puedes usar la herramienta web sin comprar el pack."],
    ["Empieza y vuelve", "Guía de inicio en diez minutos y plantillas Markdown para importar en Notion o abrir en Obsidian."]
  ],
};

export const books = [
  { id: "el-poder-de-tu-alter-ego", image: "/assets/products/alter-ego.webp", title: "El poder de tu alter ego", author: "Todd Herman", isbn: "9791387662356", sourceUrl: "https://www.edicionesurano.com/el-poder-de-tu-alter-ego", buyUrl: "https://www.casadellibro.com/libro-el-poder-de-tu-alter-ego/9791387662356/17958450", retailer: "Casa del Libro", note: "Una lectura para explorar cómo te preparas ante un reto. El libro elegido para nuestro piloto de lectura aplicada." },
  { id: "como-leer-un-libro", buyUrl: "https://www.todocoleccion.net/libros-segunda-mano-ensayo/como-leer-un-libro-mortimer-j-adler-charles-van-doren-guia-para-una-lectura-inteligente~x714736885", retailer: "todocoleccion", title: "Cómo leer un libro", author: "Mortimer J. Adler y Charles Van Doren", note: "Una guía para pasar de una primera ojeada a una lectura en profundidad. Ejemplar de segunda mano." },
  { id: "aprender-a-aprender", buyUrl: "https://www.casadellibro.com/libro-aprender-a-aprender/9788491117445/12318892", retailer: "Casa del Libro", title: "Aprender a aprender", author: "Barbara Oakley y Terrence Sejnowski", note: "Cómo funciona el cerebro cuando aprende y técnicas sencillas para estudiar mejor." },
  { id: "enfocate", buyUrl: "https://www.casadellibro.com/libro-centrate-deep-work/9788411000512/12657283", retailer: "Casa del Libro", title: "Enfócate", author: "Cal Newport", note: "Cómo entrenar la concentración profunda. En España encontrarás esta obra como Céntrate (Deep Work)." },
  { id: "charlas-ted", buyUrl: "https://www.casadellibro.com/libro-charlas-ted/9788498753899/3057884", retailer: "Casa del Libro", title: "Charlas TED", author: "Chris Anderson", note: "La guía oficial de TED: cómo construir una charla alrededor de una idea." },
  { id: "hable-como-en-ted", buyUrl: "https://www.casadellibro.com/libro-hable-como-en-ted/9788416029808/3049443", retailer: "Casa del Libro", title: "Hable como en TED", author: "Carmine Gallo", note: "Análisis de cientos de charlas para entender qué las hace memorables." },
  { id: "influencia", buyUrl: "https://www.casadellibro.com/libro-influencia-la-psicologia-de-persuasion/9788491396901/12778909", retailer: "Casa del Libro", title: "Influencia", author: "Robert B. Cialdini", note: "Los principios de la persuasión explicados con experimentos y ejemplos reales." },
  { id: "vender-es-humano", buyUrl: "https://www.planetadelibros.com/libro-vender-es-humano/87478", retailer: "Planeta de Libros", title: "Vender es humano", author: "Daniel H. Pink", note: "Por qué todos vendemos algo y cómo hacerlo con honestidad." },
  { id: "rompe-la-barrera-del-no", buyUrl: "https://www.casadellibro.com/libro-rompe-la-barrera-del-no/9788416029747/4073102", retailer: "Casa del Libro", title: "Rompe la barrera del no", author: "Chris Voss", note: "Técnicas de negociación de un exnegociador del FBI, aplicables al día a día." },
  { id: "conversaciones-cruciales", buyUrl: "https://www.casadellibro.com/libro-conversaciones-cruciales-3-ed-revisada/9788416997589/13052941", retailer: "Casa del Libro", title: "Conversaciones cruciales", author: "Kerry Patterson y otros", note: "Herramientas para hablar cuando hay mucho en juego y las emociones suben." },
  { id: "como-ganar-amigos", image: "/assets/products/como-ganar-amigos.webp", isbn: "9788411723985", buyUrl: "https://www.casadellibro.com/libro-como-ganar-amigos-e-influir-sobre-las-personas/9788411723985/17972184", retailer: "Casa del Libro", title: "Cómo ganar amigos e influir sobre las personas", author: "Dale Carnegie", note: "Un clásico sobre trato humano que sigue vigente casi un siglo después." },
  { id: "psicologia-del-dinero", buyUrl: "https://www.casadellibro.com/libro-la-psicologia-del-dinero/9788408246121/12381585", retailer: "Casa del Libro", title: "La psicología del dinero", author: "Morgan Housel", note: "Historias cortas sobre cómo el comportamiento pesa más que el conocimiento financiero." },
  { id: "hombre-mas-rico-de-babilonia", buyUrl: "https://www.casadellibro.com/libro-el-hombre-mas-rico-de-babilonia/9788491115700/11391624", retailer: "Casa del Libro", title: "El hombre más rico de Babilonia", author: "George S. Clason", note: "Parábolas sencillas sobre ahorro y paciencia. Ideal para empezar." },
  { id: "habitos-atomicos", image: "/assets/products/habitos-atomicos.webp", isbn: "9788418118036", sourceUrl: "https://www.planetadelibros.com/libro-habitos-atomicos/310441", buyUrl: "https://www.planetadelibros.com/libro-habitos-atomicos/310441", retailer: "la editorial", title: "Hábitos atómicos", author: "James Clear", note: "Cambios pequeños, sistema claro: cómo se construyen y se rompen los hábitos." },
  { id: "el-poder-de-los-habitos", buyUrl: "https://www.casadellibro.com/libro-el-poder-de-los-habitos/9788417664138/9072337", retailer: "Casa del Libro", title: "El poder de los hábitos", author: "Charles Duhigg", note: "El ciclo señal, rutina y recompensa, contado con casos de personas y empresas." },
  { id: "el-mundo-y-sus-demonios", buyUrl: "https://www.casadellibro.com/libro-el-mundo-y-sus-demonios/9788491999225/18275457", retailer: "Casa del Libro", title: "El mundo y sus demonios", author: "Carl Sagan", note: "La ciencia como una vela en la oscuridad: pensamiento crítico para todos." },
  { id: "feynman", buyUrl: "https://www.casadellibro.com/libro-esta-usted-de-broma-sr-feynman/9788491042792/2894896", retailer: "Casa del Libro", title: "¿Está usted de broma, Sr. Feynman?", author: "Richard P. Feynman", note: "Las aventuras de un Nobel de Física curioso por todo. Contagia ganas de entender." },
  { id: "cosmos", buyUrl: "https://www.casadellibro.com/libro-cosmos/9788408053040/978634", retailer: "Casa del Libro", title: "Cosmos", author: "Carl Sagan", note: "Un viaje por la historia de la ciencia y nuestro lugar en el universo." },
].map((b) => ({ ...b, type: "book" }));

/** Accesorios. La ficha externa tiene prioridad sobre la búsqueda de reserva. */
export const gadgets = [
  { id: "luz-escritorio", buyUrl: "https://www.leroymerlin.es/productos/lampara-de-banquero-con-interruptor-de-cadena-pantalla-verde-base-redonda-vintage-vidrio-31-x-22-5-x-18-5-cm-e27-40-w-efecto-laton-relaxdays-84668755.html", retailer: "Leroy Merlin", title: "Lámpara de banquero", query: "lámpara banquero verde", image: "/assets/gabinete/vertical.webp", note: "Una pantalla verde con interruptor de cadena para iluminar tu escritorio. Comprueba las medidas y la bombilla antes de elegirla." },
  { id: "e-reader", buyUrl: "https://www.pccomponentes.com/libro-electronico-amazon-kindle-paperwhite-7-wifi-6-8-16-gb-negro", retailer: "PcComponentes", title: "Kindle Paperwhite", query: "kindle paperwhite", illustration: true, image: "/assets/products/e-reader.webp", note: "Pantalla de tinta electrónica, sin reflejos y con cientos de libros en el bolsillo." },
  { id: "lampara", title: "Glocusent Original · luz de lectura", query: "Glocusent Original luz lectura cuello", buyUrl: "https://glocusent.com/es/collections/glocusent-top-sellers/products/glocusent-eyecaring-led-neck-reading-light-gray", retailer: "Glocusent", illustration: true, image: "/assets/products/lampara.webp", note: "Luz cálida donde la necesitas, sin molestar a quien duerme al lado." },
  { id: "atril", buyUrl: "https://www.leroymerlin.es/productos/atril-madera-bambu-32x24-cm-excellent-86622810.html", retailer: "Leroy Merlin", title: "Atril para libros", query: "atril para libros madera", image: "/assets/products/atril.webp", note: "Un soporte de bambú para mantener el libro abierto mientras tomas notas." },
  { id: "temporizador", buyUrl: "https://www.leroymerlin.es/productos/temporizador-pomodoro-cube-con-led-blanco-5-10-25-50-minutos-con-tiempo-personalizable-temporizador-visual-digital-silencioso-audible-recargab-77041943.html", retailer: "Leroy Merlin", title: "Temporizador de enfoque", query: "temporizador cubo pomodoro", image: "/assets/products/temporizador.webp", note: "Bloques de lectura de 25 minutos sin tocar el móvil." },
  { id: "notas-transparentes", buyUrl: "https://www.imosver.com/es/papeleria/bloc-50-notas-adhesivas-translucidas-75x75-transparentes-0010421834", retailer: "Imosver", title: "Notas adhesivas transparentes", query: "notas adhesivas transparentes", image: "/assets/products/notas.webp", note: "Anota sobre la página sin escribir en el libro. Perfectas para libros prestados." },
  { id: "guia-lectura", buyUrl: "https://activitea.es/producto/ventana-de-lectura-guia-visual-para-seguir-el-texto/", retailer: "Activitea", title: "Ventana de lectura", query: "regla guia de lectura", image: "/assets/products/guia.webp", note: "Una ventana deslizante para seguir el texto línea a línea." },
].map((g) => ({ ...g, type: "gadget" }));

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export const isAffiliate = () => AMAZON_TAG.trim().length > 0;

export function amazonUrl(query) {
  const url = new URL("https://www.amazon.es/s");
  url.searchParams.set("k", query);
  if (isAffiliate()) url.searchParams.set("tag", AMAZON_TAG.trim());
  return url.toString();
}

export function productUrl(item) {
  if (["course", "bundle", "notebook", "kit"].includes(item.type)) return `/tienda/${item.slug}/`;
  if (item.buyUrl) return item.buyUrl;
  if (item.type === "book") return amazonUrl(`${item.title} ${item.author.split(" y ")[0]}`);
  return amazonUrl(item.query);
}

const byId = new Map([...books, ...gadgets, course, complete, notebooks, kit].map((p) => [p.id, p]));
export const getProduct = (id) => byId.get(id);
export const getSkill = (slug) => skills.find((s) => s.slug === slug);

/** Habilidades a las que pertenece un producto (derivado de las listas de cada habilidad). */
export function skillsOf(id) {
  if (id === kit.id) return kit.skills;
  if (id === course.id) return course.skills;
  if (id === complete.id) return complete.skills;
  if (id === notebooks.id) return notebooks.skills;
  return skills.filter((s) => s.books.includes(id) || s.gadgets.includes(id)).map((s) => s.slug);
}
